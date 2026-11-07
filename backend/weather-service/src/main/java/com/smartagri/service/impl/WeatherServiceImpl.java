package com.smartagri.service.impl;

import com.smartagri.dto.response.ForecastDayResponse;
import com.smartagri.dto.response.WeatherResponse;
import com.smartagri.exception.BadRequestException;
import com.smartagri.service.WeatherService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Live Weather Service backed by Open-Meteo (100% free, no API key needed).
 * Features live geocoding, current weather, and 7-day daily forecast.
 */
@Service
@Slf4j
public class WeatherServiceImpl implements WeatherService {

    private final RestClient geocodingClient = RestClient.builder()
            .baseUrl("https://geocoding-api.open-meteo.com/v1")
            .build();

    private final RestClient forecastClient = RestClient.builder()
            .baseUrl("https://api.open-meteo.com/v1")
            .build();

    // Cache to prevent hammering external API for identical requests within 5 minutes
    private final Map<String, CacheEntry<WeatherResponse>> currentWeatherCache = new ConcurrentHashMap<>();
    private final Map<String, CacheEntry<List<ForecastDayResponse>>> forecastCache = new ConcurrentHashMap<>();
    private static final long CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

    // Pakistani agricultural and major city coordinates map for instant zero-latency resolution
    private static final Map<String, double[]> PAK_CITIES = new HashMap<>();

    static {
        PAK_CITIES.put("lahore", new double[]{31.5204, 74.3587});
        PAK_CITIES.put("karachi", new double[]{24.8607, 67.0011});
        PAK_CITIES.put("islamabad", new double[]{33.6844, 73.0479});
        PAK_CITIES.put("rawalpindi", new double[]{33.5651, 73.0169});
        PAK_CITIES.put("faisalabad", new double[]{31.4504, 73.1350});
        PAK_CITIES.put("multan", new double[]{30.1575, 71.5249});
        PAK_CITIES.put("hyderabad", new double[]{25.3960, 68.3578});
        PAK_CITIES.put("peshawar", new double[]{34.0151, 71.5249});
        PAK_CITIES.put("quetta", new double[]{30.1798, 66.9750});
        PAK_CITIES.put("gujranwala", new double[]{32.1877, 74.1945});
        PAK_CITIES.put("sialkot", new double[]{32.4945, 74.5229});
        PAK_CITIES.put("bahawalpur", new double[]{29.3544, 71.6911});
        PAK_CITIES.put("sargodha", new double[]{32.0836, 72.6711});
        PAK_CITIES.put("sukkur", new double[]{27.7052, 68.8574});
        PAK_CITIES.put("larkana", new double[]{27.5590, 68.2120});
        PAK_CITIES.put("mirpur khas", new double[]{25.5276, 69.0125});
        PAK_CITIES.put("badin", new double[]{24.6560, 68.8370});
        PAK_CITIES.put("tando bago", new double[]{24.7731, 68.9667});
        PAK_CITIES.put("rahim yar khan", new double[]{28.4202, 70.2952});
        PAK_CITIES.put("abbottabad", new double[]{34.1688, 73.2215});
        PAK_CITIES.put("mardan", new double[]{34.1989, 72.0450});
        PAK_CITIES.put("sheikhupura", new double[]{31.7131, 73.9783});
        PAK_CITIES.put("jhang", new double[]{31.2781, 72.3317});
    }

    private static class CacheEntry<T> {
        final T data;
        final long timestamp;

        CacheEntry(T data) {
            this.data = data;
            this.timestamp = System.currentTimeMillis();
        }

        boolean isExpired() {
            return (System.currentTimeMillis() - timestamp) > CACHE_TTL_MS;
        }
    }

    @Override
    public WeatherResponse getCurrentWeather(String location) {
        if (!StringUtils.hasText(location)) {
            throw new BadRequestException("location query parameter is required");
        }

        String normalizedKey = location.trim().toLowerCase();
        CacheEntry<WeatherResponse> cached = currentWeatherCache.get(normalizedKey);
        if (cached != null && !cached.isExpired()) {
            return cached.data;
        }

        try {
            double[] coords = resolveCoordinates(location);
            WeatherResponse response = fetchLiveCurrentFromOpenMeteo(location, coords[0], coords[1]);
            currentWeatherCache.put(normalizedKey, new CacheEntry<>(response));
            return response;
        } catch (Exception e) {
            log.error("Failed to fetch live weather from Open-Meteo for {}: {}", location, e.getMessage());
            // Fallback to reasonable estimates if external network is unavailable
            return fallbackCurrent(location);
        }
    }

    @Override
    public List<ForecastDayResponse> getForecast(String location) {
        if (!StringUtils.hasText(location)) {
            throw new BadRequestException("location query parameter is required");
        }

        String normalizedKey = location.trim().toLowerCase();
        CacheEntry<List<ForecastDayResponse>> cached = forecastCache.get(normalizedKey);
        if (cached != null && !cached.isExpired()) {
            return cached.data;
        }

        try {
            double[] coords = resolveCoordinates(location);
            List<ForecastDayResponse> forecast = fetchLiveForecastFromOpenMeteo(coords[0], coords[1]);
            forecastCache.put(normalizedKey, new CacheEntry<>(forecast));
            return forecast;
        } catch (Exception e) {
            log.error("Failed to fetch live forecast from Open-Meteo for {}: {}", location, e.getMessage());
            return fallbackForecast();
        }
    }

    /**
     * Resolves location name to [latitude, longitude].
     * Checks fast dictionary first, then Open-Meteo Geocoding API.
     */
    private double[] resolveCoordinates(String location) {
        String clean = location.trim();
        // Check if user entered "lat,lon"
        if (clean.contains(",")) {
            String[] parts = clean.split(",");
            try {
                double lat = Double.parseDouble(parts[0].trim());
                double lon = Double.parseDouble(parts[1].trim());
                return new double[]{lat, lon};
            } catch (NumberFormatException ignored) {
                // Not numeric, treat as city name (e.g. "Hyderabad, Pakistan")
                clean = parts[0].trim();
            }
        }

        String key = clean.toLowerCase();
        if (PAK_CITIES.containsKey(key)) {
            return PAK_CITIES.get(key);
        }

        final String queryCity = clean;
        // Live Geocoding via Open-Meteo
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> geoResponse = geocodingClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/search")
                            .queryParam("name", queryCity)
                            .queryParam("count", 1)
                            .queryParam("language", "en")
                            .queryParam("format", "json")
                            .build())
                    .retrieve()
                    .body(Map.class);

            if (geoResponse != null && geoResponse.containsKey("results")) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> results = (List<Map<String, Object>>) geoResponse.get("results");
                if (!results.isEmpty()) {
                    Map<String, Object> first = results.get(0);
                    double lat = ((Number) first.get("latitude")).doubleValue();
                    double lon = ((Number) first.get("longitude")).doubleValue();
                    return new double[]{lat, lon};
                }
            }
        } catch (Exception e) {
            log.warn("Geocoding failed for {}: {}", clean, e.getMessage());
        }

        // Default to Hyderabad / Sindh center
        return new double[]{25.3960, 68.3578};
    }

    @SuppressWarnings("unchecked")
    private WeatherResponse fetchLiveCurrentFromOpenMeteo(String location, double lat, double lon) {
        Map<String, Object> body = forecastClient.get()
                .uri(uriBuilder -> uriBuilder.path("/forecast")
                        .queryParam("latitude", lat)
                        .queryParam("longitude", lon)
                        .queryParam("current", "temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,weather_code")
                        .queryParam("timezone", "auto")
                        .build())
                .retrieve()
                .body(Map.class);

        if (body == null || !body.containsKey("current")) {
            throw new IllegalStateException("Open-Meteo returned empty current weather response");
        }

        Map<String, Object> current = (Map<String, Object>) body.get("current");
        double temp = ((Number) current.get("temperature_2m")).doubleValue();
        int humidity = ((Number) current.get("relative_humidity_2m")).intValue();
        double pressure = ((Number) current.get("surface_pressure")).doubleValue();
        double windSpeed = ((Number) current.get("wind_speed_10m")).doubleValue();
        int weatherCode = ((Number) current.get("weather_code")).intValue();

        String condition = mapWeatherCodeToCondition(weatherCode);

        // Approximate UV index between 1 and 8 depending on time of day
        int hour = java.time.LocalTime.now().getHour();
        int uv = (hour >= 10 && hour <= 16) ? 7 : (hour >= 7 && hour <= 18 ? 3 : 0);

        return WeatherResponse.builder()
                .location(capitalizeWords(location))
                .temp(roundOneDecimal(temp))
                .condition(condition)
                .humidity(humidity)
                .windSpeed(roundOneDecimal(windSpeed))
                .pressure(roundOneDecimal(pressure))
                .uvIndex(uv)
                .build();
    }

    @SuppressWarnings("unchecked")
    private List<ForecastDayResponse> fetchLiveForecastFromOpenMeteo(double lat, double lon) {
        Map<String, Object> body = forecastClient.get()
                .uri(uriBuilder -> uriBuilder.path("/forecast")
                        .queryParam("latitude", lat)
                        .queryParam("longitude", lon)
                        .queryParam("daily", "weather_code,temperature_2m_max,temperature_2m_min")
                        .queryParam("timezone", "auto")
                        .queryParam("forecast_days", 7)
                        .build())
                .retrieve()
                .body(Map.class);

        if (body == null || !body.containsKey("daily")) {
            throw new IllegalStateException("Open-Meteo returned empty daily forecast response");
        }

        Map<String, Object> daily = (Map<String, Object>) body.get("daily");
        List<String> dates = (List<String>) daily.get("time");
        List<Number> maxTemps = (List<Number>) daily.get("temperature_2m_max");
        List<Number> minTemps = (List<Number>) daily.get("temperature_2m_min");
        List<Number> weatherCodes = (List<Number>) daily.get("weather_code");

        List<ForecastDayResponse> forecastList = new ArrayList<>();
        int count = Math.min(dates.size(), 7);

        for (int i = 0; i < count; i++) {
            LocalDate date = LocalDate.parse(dates.get(i));
            String dayLabel = (i == 0) ? "Today" : date.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);

            double maxT = maxTemps.get(i).doubleValue();
            double minT = minTemps.get(i).doubleValue();
            double avgT = roundOneDecimal((maxT + minT) / 2.0);

            int code = weatherCodes.get(i).intValue();
            String cond = mapWeatherCodeToCondition(code);

            forecastList.add(ForecastDayResponse.builder()
                    .day(dayLabel)
                    .temp(avgT)
                    .condition(cond)
                    .build());
        }

        return forecastList;
    }

    /**
     * Maps WMO Weather Interpretation Codes to human readable conditions.
     */
    private String mapWeatherCodeToCondition(int code) {
        return switch (code) {
            case 0 -> "Sunny";
            case 1 -> "Mainly Clear";
            case 2 -> "Partly Cloudy";
            case 3 -> "Cloudy";
            case 45, 48 -> "Foggy";
            case 51, 53, 55 -> "Drizzle";
            case 56, 57 -> "Freezing Drizzle";
            case 61, 63, 65 -> "Rainy";
            case 66, 67 -> "Freezing Rain";
            case 71, 73, 75, 77 -> "Snowy";
            case 80, 81, 82 -> "Rain Showers";
            case 85, 86 -> "Snow Showers";
            case 95, 96, 99 -> "Thunderstorm";
            default -> "Partly Cloudy";
        };
    }

    private double roundOneDecimal(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private String capitalizeWords(String str) {
        if (!StringUtils.hasText(str)) return str;
        String[] words = str.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (!w.isEmpty()) {
                sb.append(Character.toUpperCase(w.charAt(0)))
                        .append(w.substring(1).toLowerCase())
                        .append(" ");
            }
        }
        return sb.toString().trim();
    }

    private WeatherResponse fallbackCurrent(String location) {
        return WeatherResponse.builder()
                .location(capitalizeWords(location))
                .temp(28.0)
                .condition("Sunny")
                .humidity(50)
                .windSpeed(12.0)
                .pressure(1012.0)
                .uvIndex(5)
                .build();
    }

    private List<ForecastDayResponse> fallbackForecast() {
        String[] days = {"Today", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
        List<ForecastDayResponse> list = new ArrayList<>();
        for (String d : days) {
            list.add(ForecastDayResponse.builder()
                    .day(d)
                    .temp(27.5)
                    .condition("Sunny")
                    .build());
        }
        return list;
    }
}
