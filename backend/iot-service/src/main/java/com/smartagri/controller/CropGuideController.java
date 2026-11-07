package com.smartagri.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/crops")
public class CropGuideController {

    private static Map<String, String> createCrop(
            String id, String crop, String name, String urduName,
            String category, String season, String seasonType, String duration,
            String waterRequirement, String optimalMoisture, String optimalTemp,
            String soil, String soilType, String npkRatio, String irrigationRounds,
            String sowingMethod, String fertilizerSchedule, String commonDiseases,
            String harvestingTips, String image
    ) {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("crop", crop);
        m.put("name", name);
        m.put("urduName", urduName);
        m.put("category", category);
        m.put("season", season);
        m.put("seasonType", seasonType);
        m.put("duration", duration);
        m.put("waterRequirement", waterRequirement);
        m.put("optimalMoisture", optimalMoisture);
        m.put("optimalTemp", optimalTemp);
        m.put("soil", soil);
        m.put("soilType", soilType);
        m.put("npkRatio", npkRatio);
        m.put("irrigationRounds", irrigationRounds);
        m.put("sowingMethod", sowingMethod);
        m.put("fertilizerSchedule", fertilizerSchedule);
        m.put("commonDiseases", commonDiseases);
        m.put("harvestingTips", harvestingTips);
        m.put("image", image);
        return m;
    }

    @GetMapping("/guides")
    public ResponseEntity<?> getCropGuides() {
        return ResponseEntity.ok(List.of(
                createCrop(
                        "wheat",
                        "Wheat (Gandum)",
                        "Wheat (Gandum)",
                        "گندم",
                        "Cereal Grain",
                        "Rabi (Nov - Apr)",
                        "Rabi",
                        "110 - 130 days",
                        "Medium",
                        "50% - 65%",
                        "15°C - 25°C",
                        "Loamy, Clay Loam (pH 6.0 - 7.5)",
                        "Loamy, Clay Loam (pH 6.0 - 7.5)",
                        "120:60:60 kg/ha (2 bags Urea, 1.5 bags DAP, 1 bag SOP / acre)",
                        "4 - 5 critical waterings (Crown root @ 22d, Tillering @ 45d, Flowering @ 75d, Milking @ 95d)",
                        "Seed drill sowing (40-50 kg/acre), 20-22 cm row distance",
                        "Full DAP + Potash + 1/3 Urea at sowing; 1/3 Urea with 1st watering; 1/3 Urea at booting",
                        "Yellow Rust, Brown Rust, Loose Smut, Aphids (Sust Tela)",
                        "Harvest when grain moisture drops below 12% and stems turn completely golden brown",
                        "🌾"
                ),
                createCrop(
                        "rice",
                        "Rice (Basmati / IRRI)",
                        "Rice (Basmati / IRRI)",
                        "چاول",
                        "Cereal Grain",
                        "Kharif (May - Nov)",
                        "Kharif",
                        "120 - 145 days",
                        "High",
                        "75% - 90%",
                        "25°C - 35°C",
                        "Heavy clayey, Puddled silt with hardpan",
                        "Heavy clayey, Puddled silt with hardpan",
                        "100:50:50 kg/ha (1.5 bags DAP, 2 bags Urea, 1 bag SOP / acre)",
                        "Continuous standing ponding (2-3 inches) through vegetative phase; drain 12 days prior to harvest",
                        "Nursery raising in May; transplant 25-30 day seedlings (2 per hill, 20x20 cm spacing)",
                        "Full DAP + SOP at puddling; Urea split into 3 doses (transplanting, 25 DAT, 45 DAT); Zinc 33% at 20 DAT",
                        "Bacterial Leaf Blight, Stem Borer, Leaf Folder, Brown Plant Hopper",
                        "Harvest when 85% panicles turn golden straw color at 20-22% grain moisture",
                        "🌾"
                ),
                createCrop(
                        "cotton",
                        "Cotton (Kapas / Phutti)",
                        "Cotton (Kapas / Phutti)",
                        "کپاس",
                        "Cash Crop",
                        "Kharif (Apr - Nov)",
                        "Kharif",
                        "150 - 180 days",
                        "Medium",
                        "45% - 60%",
                        "28°C - 38°C",
                        "Deep alluvial loam with good internal drainage",
                        "Deep alluvial loam with good internal drainage",
                        "150:60:60 kg/ha (3 bags Urea, 1.5 bags DAP, 1 bag SOP / acre)",
                        "6 - 8 irrigations; 1st at 30-35 days, avoid waterlogging during squaring and boll formation",
                        "Ridge planting; delinted seed 6-8 kg/acre; 75 cm ridge spacing, 22 cm plant distance",
                        "All DAP & SOP at sowing; Urea in 3 splits (squaring, peak flowering, boll fill)",
                        "Whitefly (Safed Makhi), Pink Bollworm (Gulabi Sundi), Jassid, CLCuV",
                        "Manual picking in bright dry weather when bolls open cleanly; keep free of dust and moisture",
                        "🌿"
                ),
                createCrop(
                        "sugarcane",
                        "Sugarcane (Kamand)",
                        "Sugarcane (Kamand)",
                        "گنا",
                        "Cash Crop",
                        "Annual (Spring / Autumn)",
                        "Annual",
                        "300 - 365 days",
                        "High",
                        "60% - 75%",
                        "24°C - 35°C",
                        "Heavy loam with deep fertile profile",
                        "Heavy loam with deep fertile profile",
                        "200:100:100 kg/ha (4 bags Urea, 2.5 bags DAP, 2 bags SOP / acre)",
                        "16 - 20 irrigations; 7-10 day interval in peak summer, 15-20 days in winter",
                        "Trench planting (3.5-4 ft trenches); 35,000-40,000 sets per acre covered with 2 inches soil",
                        "Full DAP + Potash + 1/4 Urea at sowing; remaining Urea in 3 splits up to mid-June; earthing up @ 90d",
                        "Red Rot (Surkh Sarhan), Top Borer, Gurdaspur Borer, Pyrilla",
                        "Harvest mature cane flush with ground level when Brix reaches 18-20%; crush within 24 hours",
                        "🎋"
                ),
                createCrop(
                        "maize",
                        "Maize (Makki)",
                        "Maize (Makki)",
                        "مکئی",
                        "Cereal Grain",
                        "Kharif & Spring",
                        "Kharif",
                        "90 - 115 days",
                        "Medium",
                        "55% - 70%",
                        "21°C - 32°C",
                        "Deep, well-aerated fertile loam",
                        "Deep, well-aerated fertile loam",
                        "120:80:60 kg/ha (2.5 bags Urea, 2 bags DAP, 1 bag SOP / acre)",
                        "6 - 8 waterings; critical at Knee-high, Tasseling, Silking, and Grain filling",
                        "Ridge sowing with tractor planter (8-10 kg seed/acre); 65 cm ridge, 18 cm plant spacing",
                        "Full DAP & SOP + 1/3 Urea at sowing; 1/3 Urea at knee-high; 1/3 Urea before tasseling",
                        "Fall Armyworm (FAW), Shoot Fly, Stem Borer, Downy Mildew",
                        "Harvest when husk leaves turn parchment brown and black grain layer forms at grain base",
                        "🌽"
                ),
                createCrop(
                        "chickpea",
                        "Chickpea / Gram (Chana)",
                        "Chickpea / Gram (Chana)",
                        "چنا",
                        "Pulse / Legume",
                        "Rabi (Oct - Apr)",
                        "Rabi",
                        "120 - 140 days",
                        "Low",
                        "35% - 50%",
                        "15°C - 25°C",
                        "Sandy loam to light loamy soils (Thal barani tract)",
                        "Sandy loam to light loamy soils (Thal barani tract)",
                        "30:60:30 kg/ha (1 bag DAP, 0.5 bag SOP / acre; fixes own nitrogen)",
                        "1 - 2 irrigations in canal zones (Barani needs none); critical at pre-flowering and pod filling",
                        "Deep drill sowing in moisture bed (30-35 kg/acre); 30 cm row spacing",
                        "Full DAP + Potash at sowing; avoid surplus nitrogen to prevent excessive vegetative growth",
                        "Gram Blight (Ascochyta), Fusarium Wilt, Pod Borer (Helicoverpa armigera)",
                        "Reap in early morning dew to avoid pod shatter; dry under sun and thresh cleanly",
                        "🫘"
                ),
                createCrop(
                        "mustard",
                        "Mustard & Canola (Sarson)",
                        "Mustard & Canola (Sarson)",
                        "سرسوں",
                        "Oilseed",
                        "Rabi (Oct - Mar)",
                        "Rabi",
                        "100 - 120 days",
                        "Low-Medium",
                        "40% - 55%",
                        "12°C - 25°C",
                        "Loamy to sandy loam soils",
                        "Loamy to sandy loam soils",
                        "80:50:30 kg/ha + 20 kg Elemental Sulphur",
                        "2 - 3 irrigations; 1st at 25-30 days (flowering start), 2nd at pod filling",
                        "Seed drill in rows (1.5-2 kg/acre); shallow planting 2-3 cm deep",
                        "Full P, K and Sulphur + 1/2 N at sowing; remaining 1/2 N at 1st watering",
                        "Mustard Aphid (Maaho), White Rust, Alternaria Blight",
                        "Harvest in morning when 75% pods turn yellow-brown to prevent shattering",
                        "🌻"
                ),
                createCrop(
                        "sunflower",
                        "Sunflower (Surajmukhi)",
                        "Sunflower (Surajmukhi)",
                        "سورج مکھی",
                        "Oilseed",
                        "Annual (Spring / Autumn)",
                        "Annual",
                        "95 - 110 days",
                        "Medium",
                        "45% - 60%",
                        "20°C - 32°C",
                        "Well-drained deep loamy soil with neutral pH",
                        "Well-drained deep loamy soil with neutral pH",
                        "90:60:40 kg/ha (2 bags Urea, 1.5 bags DAP, 1 bag SOP / acre)",
                        "4 - 5 irrigations; critical at Bud initiation, Anthesis (flowering), and Seed fill",
                        "Ridge planting with hand dibbling (2-2.5 kg/acre); 70 cm ridge, 20 cm seed spacing",
                        "Full DAP + Potash at sowing; Urea split in 2 doses (1st irrigation & button stage)",
                        "Head Rot (Rhizopus), Armyworm, Green Semilooper, Bird damage",
                        "Harvest when back of sunflower head turns lemon-yellow and florets drop off cleanly",
                        "☀️"
                )
        ));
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
