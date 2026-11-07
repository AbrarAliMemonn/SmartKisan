package com.smartagri.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/crops")
public class CropGuideController {

    private final List<Map<String, Object>> cropGuides = new CopyOnWriteArrayList<>();

    public CropGuideController() {
        initDefaultCrops();
    }

    private void initDefaultCrops() {
        cropGuides.add(createCrop(1, "Rice", "Kharif (June-Oct)", "High", "20-35°C", "Clay loam", "120-150 days", "🌾"));
        cropGuides.add(createCrop(2, "Wheat", "Rabi (Nov-Apr)", "Medium", "15-25°C", "Loamy", "100-120 days", "🌾"));
        cropGuides.add(createCrop(3, "Maize", "Kharif (June-Oct)", "Medium", "21-27°C", "Well-drained loam", "90-110 days", "🌽"));
        cropGuides.add(createCrop(4, "Cotton", "Kharif (May-June)", "Low-Medium", "20-30°C", "Black soil", "150-180 days", "🌿"));
    }

    private Map<String, Object> createCrop(int id, String name, String season, String waterRequirement,
                                           String tempRange, String soilType, String duration, String image) {
        Map<String, Object> crop = new LinkedHashMap<>();
        crop.put("id", id);
        crop.put("name", name);
        crop.put("season", season);
        crop.put("waterRequirement", waterRequirement);
        crop.put("tempRange", tempRange);
        crop.put("soilType", soilType);
        crop.put("duration", duration);
        crop.put("image", image);
        return crop;
    }

    @GetMapping("/guides")
    public ResponseEntity<?> getCropGuides() {
        return ResponseEntity.ok(cropGuides);
    }

    @PostMapping("/guides")
    public ResponseEntity<?> addCrop(@RequestBody Map<String, Object> body) {
        int nextId = cropGuides.stream()
                .mapToInt(c -> {
                    Object idObj = c.get("id");
                    if (idObj instanceof Number) return ((Number) idObj).intValue();
                    try { return Integer.parseInt(idObj.toString()); } catch (Exception e) { return 0; }
                })
                .max().orElse(0) + 1;

        Map<String, Object> newCrop = new LinkedHashMap<>();
        newCrop.put("id", nextId);
        newCrop.put("name", body.getOrDefault("name", "New Crop"));
        newCrop.put("season", body.getOrDefault("season", "Kharif"));
        
        String water = body.containsKey("waterRequirement") ? String.valueOf(body.get("waterRequirement"))
                     : body.containsKey("waterReq") ? String.valueOf(body.get("waterReq")) : "Medium";
        newCrop.put("waterRequirement", water);
        
        newCrop.put("tempRange", body.getOrDefault("tempRange", "20-30°C"));
        newCrop.put("soilType", body.getOrDefault("soilType", "Loamy soil"));
        newCrop.put("duration", body.getOrDefault("duration", "100-120 days"));
        newCrop.put("image", body.getOrDefault("image", "🌱"));

        cropGuides.add(newCrop);
        return ResponseEntity.ok(newCrop);
    }

    @PutMapping("/guides/{id}")
    public ResponseEntity<?> updateCrop(@PathVariable int id, @RequestBody Map<String, Object> body) {
        for (int i = 0; i < cropGuides.size(); i++) {
            Map<String, Object> c = cropGuides.get(i);
            int cropId = 0;
            if (c.get("id") instanceof Number) {
                cropId = ((Number) c.get("id")).intValue();
            } else {
                try { cropId = Integer.parseInt(c.get("id").toString()); } catch (Exception ignored) {}
            }
            if (cropId == id) {
                Map<String, Object> updated = new LinkedHashMap<>(c);
                updated.putAll(body);
                updated.put("id", id);
                if (!updated.containsKey("waterRequirement") && updated.containsKey("waterReq")) {
                    updated.put("waterRequirement", updated.get("waterReq"));
                }
                cropGuides.set(i, updated);
                return ResponseEntity.ok(updated);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/guides/{id}")
    public ResponseEntity<?> deleteCrop(@PathVariable int id) {
        cropGuides.removeIf(c -> {
            int cropId = 0;
            if (c.get("id") instanceof Number) {
                cropId = ((Number) c.get("id")).intValue();
            } else {
                try { cropId = Integer.parseInt(c.get("id").toString()); } catch (Exception ignored) {}
            }
            return cropId == id;
        });
        return ResponseEntity.ok(Map.of("message", "Crop deleted successfully", "id", id));
    }

    @GetMapping("/status")
    public ResponseEntity<?> getFieldStatus() {
        return ResponseEntity.ok(List.of(
                Map.of("field", "Zone 1 - Wheat Field", "stage", "Tillering Stage", "healthScore", 94, "soilStatus", "Optimal"),
                Map.of("field", "Zone 2 - Rice Nursery", "stage", "Transplanting", "healthScore", 88, "soilStatus", "Requires Water Inflow"),
                Map.of("field", "Zone 3 - Cotton Field", "stage", "Vegetative Growth", "healthScore", 96, "soilStatus", "Optimal")
        ));
    }
}
