package com.smartagri.service;

import com.smartagri.model.SensorReading;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@Slf4j
public class SensorService {

    public static final String DEFAULT_DEVICE_ID = "ESP32_FARM_1";

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.kafka.topics.sensor-events:iot-sensor-events-topic}")
    private String sensorTopic;

    // Per-device isolated sensor readings: deviceId -> (sensorId -> SensorReading)
    private final Map<String, Map<String, SensorReading>> deviceReadings = new ConcurrentHashMap<>();
    // Per-device history: deviceId -> (sensorId -> history list)
    private final Map<String, Map<String, List<Map<String, Object>>>> deviceHistory = new ConcurrentHashMap<>();
    // Per-device last ping timestamp: deviceId -> Instant
    private final Map<String, Instant> deviceLastPing = new ConcurrentHashMap<>();
    // Per-device live status: deviceId -> Boolean
    private final Map<String, Boolean> deviceLiveStatus = new ConcurrentHashMap<>();

    // Irrigation status per device
    private final Map<String, Boolean> zone1IrrigationMap = new ConcurrentHashMap<>();
    private final Map<String, Boolean> zone2IrrigationMap = new ConcurrentHashMap<>();
    private final Map<String, Integer> zone1MoistureTargetMap = new ConcurrentHashMap<>();
    private final Map<String, Integer> zone2MoistureTargetMap = new ConcurrentHashMap<>();

    public SensorService(Optional<KafkaTemplate<String, Object>> kafkaTemplateOpt) {
        this.kafkaTemplate = kafkaTemplateOpt.orElse(null);
        // Pre-initialize Farm 1
        initializeDevice(DEFAULT_DEVICE_ID);
    }

    private synchronized Map<String, SensorReading> initializeDevice(String rawDeviceId) {
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;

        if (deviceReadings.containsKey(deviceId)) {
            return deviceReadings.get(deviceId);
        }

        Map<String, SensorReading> readings = new ConcurrentHashMap<>();
        Map<String, List<Map<String, Object>>> history = new ConcurrentHashMap<>();

        // By default, newly registered devices are strictly OFFLINE (values = 0)
        // Only Farm 1 has baseline initial values when idle
        boolean isFarm1 = DEFAULT_DEVICE_ID.equalsIgnoreCase(deviceId);
        double initialSoil = isFarm1 ? 58.5 : 0.0;
        double initialTemp = isFarm1 ? 26.4 : 0.0;
        double initialHum = isFarm1 ? 62.0 : 0.0;
        double initialLight = isFarm1 ? 45000.0 : 0.0;
        double initialRain = 0.0;
        double initialWater = isFarm1 ? 85.0 : 0.0;
        double initialPressure = isFarm1 ? 1013.2 : 0.0;

        registerSensor(readings, history, deviceId, "soilMoisture", "Soil Moisture", initialSoil, "%", "Capacitive Soil Moisture Sensor", 30.0, 80.0);
        registerSensor(readings, history, deviceId, "temperature", "Air Temperature", initialTemp, "°C", "DHT22 / DHT11 Sensor", 15.0, 35.0);
        registerSensor(readings, history, deviceId, "humidity", "Air Humidity", initialHum, "%", "DHT22 / DHT11 Sensor", 40.0, 85.0);
        registerSensor(readings, history, deviceId, "lightIntensity", "Light Intensity", initialLight, "lux", "LDR Sensor Module", 5000.0, 80000.0);
        registerSensor(readings, history, deviceId, "rainfall", "Rain Detection", initialRain, "%", "Rain Sensor Board", 0.0, 60.0);
        registerSensor(readings, history, deviceId, "waterLevel", "Water Level", initialWater, "%", "Water Level Float Sensor", 20.0, 95.0);
        registerSensor(readings, history, deviceId, "pressure", "Atmospheric Pressure", initialPressure, "hPa", "BMP280 Sensor", 990.0, 1030.0);

        deviceReadings.put(deviceId, readings);
        deviceHistory.put(deviceId, history);
        deviceLiveStatus.put(deviceId, false);

        zone1IrrigationMap.put(deviceId, isFarm1);
        zone2IrrigationMap.put(deviceId, false);
        zone1MoistureTargetMap.put(deviceId, 65);
        zone2MoistureTargetMap.put(deviceId, 50);

        log.info("Initialized isolated IoT device partition for: {}", deviceId);
        return readings;
    }

    private void registerSensor(Map<String, SensorReading> readings,
                                Map<String, List<Map<String, Object>>> history,
                                String deviceId, String id, String name, double initialVal,
                                String unit, String module, double low, double high) {
        SensorReading reading = SensorReading.builder()
                .sensorId(id)
                .name(name)
                .value(initialVal)
                .unit(unit)
                .module(module)
                .minThreshold(low)
                .maxThreshold(high)
                .status(initialVal > 0 ? "NORMAL" : "OFFLINE")
                .source(initialVal > 0 ? "INITIAL" : "AWAITING_SIGNAL")
                .hardwareId(deviceId)
                .timestamp(Instant.now())
                .build();

        readings.put(id, reading);
        history.put(id, new CopyOnWriteArrayList<>());
        if (initialVal > 0) {
            appendHistory(history, id, initialVal);
        }
    }

    private void appendHistory(Map<String, List<Map<String, Object>>> history, String id, double val) {
        List<Map<String, Object>> hist = history.get(id);
        if (hist != null) {
            Map<String, Object> pt = new HashMap<>();
            pt.put("time", String.format("%tT", new Date()));
            pt.put("value", Math.round(val * 100.0) / 100.0);
            hist.add(pt);
            if (hist.size() > 30) {
                hist.remove(0);
            }
        }
    }

    @Scheduled(fixedRate = 3000)
    public void generateOrMaintainReadings() {
        Instant now = Instant.now();

        // Check timeout per device: if no telemetry received in 30s, mark device as OFFLINE
        deviceLastPing.forEach((deviceId, lastPing) -> {
            boolean isLive = deviceLiveStatus.getOrDefault(deviceId, false);
            if (isLive && lastPing != null && now.isAfter(lastPing.plusSeconds(30))) {
                deviceLiveStatus.put(deviceId, false);
                log.info("No hardware telemetry for [{}] in 30s. Station marked OFFLINE.", deviceId);
            }
        });

        // Publish default Farm 1 to Kafka if needed
        if (kafkaTemplate != null && deviceReadings.containsKey(DEFAULT_DEVICE_ID)) {
            try {
                kafkaTemplate.send(sensorTopic, getSummaryPayload(DEFAULT_DEVICE_ID));
            } catch (Exception e) {
                log.debug("Kafka send skipped: {}", e.getMessage());
            }
        }
    }

    private String computeStatus(double val, double low, double high) {
        if (val < low) return "WARNING_LOW";
        if (val > high) return "WARNING_HIGH";
        return "NORMAL";
    }

    /**
     * Hardware Ingestion Endpoint
     * Ingests telemetry strictly for the device specified in the payload.
     */
    public void ingestHardwareTelemetry(Map<String, Object> payload) {
        String rawDeviceId = String.valueOf(payload.getOrDefault(
                "deviceId",
                payload.getOrDefault("hardwareId", DEFAULT_DEVICE_ID)
        ));
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;

        this.deviceLastPing.put(deviceId, Instant.now());
        this.deviceLiveStatus.put(deviceId, true);

        Map<String, SensorReading> readings = initializeDevice(deviceId);
        Map<String, List<Map<String, Object>>> history = deviceHistory.get(deviceId);

        payload.forEach((key, val) -> {
            if (readings.containsKey(key)) {
                try {
                    double numVal = Double.parseDouble(String.valueOf(val));
                    SensorReading r = readings.get(key);
                    r.setValue(numVal);
                    r.setSource("LIVE_HARDWARE");
                    r.setHardwareId(deviceId);
                    r.setTimestamp(Instant.now());
                    r.setStatus(computeStatus(numVal, r.getMinThreshold(), r.getMaxThreshold()));
                    if (history != null) {
                        appendHistory(history, key, numVal);
                    }
                } catch (Exception ignored) {}
            }
        });

        log.info("Live hardware telemetry recorded for device [{}]", deviceId);
    }

    /**
     * Returns sensor readings isolated for the given deviceId.
     * New farmers with no active hardware receive 0 values (OFFLINE state).
     */
    public Map<String, Object> getAllSensors(String rawDeviceId) {
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;

        Map<String, SensorReading> readings = initializeDevice(deviceId);
        boolean isLive = deviceLiveStatus.getOrDefault(deviceId, false);
        Instant lastPing = deviceLastPing.get(deviceId);

        Map<String, Object> response = new HashMap<>();
        Map<String, Double> valuesMap = new HashMap<>();

        readings.forEach((k, v) -> {
            // If hardware is not live and this is NOT Farm 1, readings are strictly 0.0
            if (!isLive && !DEFAULT_DEVICE_ID.equalsIgnoreCase(deviceId)) {
                valuesMap.put(k, 0.0);
            } else {
                valuesMap.put(k, v.getValue());
            }
        });

        response.put("deviceId", deviceId);
        response.put("isHardwareLive", isLive);
        response.put("lastHardwarePing", lastPing);
        response.put("readings", valuesMap);
        response.put("sensors", new ArrayList<>(readings.values()));
        return response;
    }

    public Map<String, Object> getAllSensors() {
        return getAllSensors(DEFAULT_DEVICE_ID);
    }

    public Map<String, Double> getSummaryPayload(String deviceId) {
        Map<String, Double> summary = new HashMap<>();
        Map<String, SensorReading> readings = deviceReadings.getOrDefault(deviceId, Collections.emptyMap());
        readings.forEach((k, v) -> summary.put(k, v.getValue()));
        return summary;
    }

    public SensorReading getSensor(String deviceId, String id) {
        Map<String, SensorReading> readings = initializeDevice(deviceId);
        return readings.get(id);
    }

    public SensorReading getSensor(String id) {
        return getSensor(DEFAULT_DEVICE_ID, id);
    }

    public Map<String, List<Map<String, Object>>> getHistory(String rawDeviceId) {
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;
        initializeDevice(deviceId);
        return deviceHistory.getOrDefault(deviceId, Collections.emptyMap());
    }

    public Map<String, List<Map<String, Object>>> getHistory() {
        return getHistory(DEFAULT_DEVICE_ID);
    }

    public List<Map<String, Object>> getAlerts(String rawDeviceId) {
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;
        Map<String, SensorReading> readings = initializeDevice(deviceId);

        List<Map<String, Object>> alerts = new ArrayList<>();
        readings.forEach((id, r) -> {
            if (!"NORMAL".equals(r.getStatus()) && !"OFFLINE".equals(r.getStatus())) {
                Map<String, Object> alert = new HashMap<>();
                alert.put("sensorId", id);
                alert.put("name", r.getName());
                alert.put("value", r.getValue());
                alert.put("unit", r.getUnit());
                alert.put("status", r.getStatus());
                alert.put("message", String.format("%s is currently %.1f %s (Threshold: %.1f - %.1f %s)",
                        r.getName(), r.getValue(), r.getUnit(), r.getMinThreshold(), r.getMaxThreshold(), r.getUnit()));
                alert.put("timestamp", r.getTimestamp());
                alerts.add(alert);
            }
        });
        return alerts;
    }

    public List<Map<String, Object>> getAlerts() {
        return getAlerts(DEFAULT_DEVICE_ID);
    }

    public void setHardwareLive(String deviceId, boolean live) {
        String id = (deviceId != null && !deviceId.isBlank()) ? deviceId.trim().toUpperCase() : DEFAULT_DEVICE_ID;
        this.deviceLiveStatus.put(id, live);
        if (live) {
            this.deviceLastPing.put(id, Instant.now());
        }
    }

    public void setHardwareLive(boolean live) {
        setHardwareLive(DEFAULT_DEVICE_ID, live);
    }

    public boolean isHardwareLive(String deviceId) {
        String id = (deviceId != null && !deviceId.isBlank()) ? deviceId.trim().toUpperCase() : DEFAULT_DEVICE_ID;
        return this.deviceLiveStatus.getOrDefault(id, false);
    }

    public boolean isHardwareLive() {
        return isHardwareLive(DEFAULT_DEVICE_ID);
    }

    public Map<String, Object> getIrrigationStatus(String rawDeviceId) {
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;
        Map<String, SensorReading> readings = initializeDevice(deviceId);

        Map<String, Object> status = new HashMap<>();
        status.put("zone1Active", zone1IrrigationMap.getOrDefault(deviceId, false));
        status.put("zone2Active", zone2IrrigationMap.getOrDefault(deviceId, false));
        status.put("zone1MoistureTarget", zone1MoistureTargetMap.getOrDefault(deviceId, 65));
        status.put("zone2MoistureTarget", zone2MoistureTargetMap.getOrDefault(deviceId, 50));
        SensorReading water = readings.get("waterLevel");
        status.put("waterLevel", water != null ? water.getValue() : 0.0);
        status.put("mode", "AUTOMATED");
        return status;
    }

    public Map<String, Object> getIrrigationStatus() {
        return getIrrigationStatus(DEFAULT_DEVICE_ID);
    }

    public void toggleIrrigation(String rawDeviceId, int zone, boolean state) {
        String deviceId = (rawDeviceId != null && !rawDeviceId.isBlank())
                ? rawDeviceId.trim().toUpperCase()
                : DEFAULT_DEVICE_ID;
        if (zone == 1) zone1IrrigationMap.put(deviceId, state);
        if (zone == 2) zone2IrrigationMap.put(deviceId, state);
    }

    public void toggleIrrigation(int zone, boolean state) {
        toggleIrrigation(DEFAULT_DEVICE_ID, zone, state);
    }
}
