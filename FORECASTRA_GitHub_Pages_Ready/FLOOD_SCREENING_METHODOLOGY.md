# FORECASTRA — Preliminary Flood Screening Method

## Purpose and status

The first implementation produces a **rainfall-driven flood-screening index** for the selected weather-grid coordinate. It is an experimental screening indicator for rainfall pressure. It is **not** a calibrated flood probability, a flood-depth estimate, a street-level inundation forecast, or an official warning.

The score is intentionally narrower than a complete flood-risk model. River, drainage, terrain, coastal, and historical event records remain supporting evidence and are not converted into numerical contributions until their spatial and measurement limitations are resolved.

## Inputs

The live Open-Meteo request supplies hourly precipitation and modelled soil-moisture fields. The hourly request covers the preceding 168 hours and the next 168 hours.

The score uses:

- The complete previous 24-hour gridded precipitation total.
- The largest complete rolling 24-hour precipitation total within the next 72 forecast hours.
- The largest forecast hourly precipitation amount within the next 72 hours.

The page also displays, but does not directly weight:

- Preceding 72-hour precipitation accumulation.
- Modelled soil moisture at 0–7 cm and 7–28 cm.
- The separate next-72-hour precipitation total, 120-hour peak wind context, and point elevation.

An incomplete required rainfall window causes the index to be withheld. Missing values are not changed to zero.

## Calculation

Let:

- `R24` = the larger of the previous 24-hour total and the maximum rolling 24-hour forecast total in the next 72 hours.
- `H1` = the maximum forecast hourly precipitation amount in the next 72 hours.
- `S24` = the linearly interpolated 0–100 rainfall-amount component.
- `S1` = the linearly interpolated 0–100 hourly-burst component.

The 24-hour component uses these interpolation anchors:

| 24-hour rainfall (mm) | Component score |
|---:|---:|
| 0 | 0 |
| 15.6 | 15 |
| 64.5 | 35 |
| 115.6 | 65 |
| 204.5 or more | 100 |

The hourly-burst component uses:

| Maximum hourly rainfall (mm) | Component score |
|---:|---:|
| 0 | 0 |
| 10 | 20 |
| 20 | 45 |
| 30 | 65 |
| 50 | 85 |
| 100 or more | 100 |

The preliminary index is:

`Flood Screening Index = round(0.75 × S24 + 0.25 × S1)`

The display bands are internal experimental bands, not official IMD categories:

| Index | Display class |
|---:|---|
| 0–19 | Low |
| 20–39 | Guarded |
| 40–59 | Elevated |
| 60–79 | High |
| 80–100 | Very High |

The rainfall amount reference points are aligned to IMD 24-hour rainfall terminology; the hourly points refer to IMD hourly spell-intensity bands. Those are **weather-intensity references, not flood thresholds**. The 75/25 weighting and display bands are provisional design choices, not statistically fitted coefficients.

## Limitations

The first score does not include:

- Catchment boundaries, upstream contributing area, flow direction, flow accumulation, or channel routing.
- Calibrated local elevation/depression susceptibility or a 2D inundation calculation.
- Soil type, infiltration capacity, imperviousness, or drainage capacity/blockage.
- River station warning/danger levels, discharge thresholds, or a verified real-time gauge-to-location hydraulic relationship.
- Coastal tide, surge, outfall backwater, or compound coastal-river-rainfall effects.
- Geocoded historical flood polygons or location-matched observed flood depths.

Modelled soil moisture is shown as context but is not treated as a universal saturation percentage because soil texture and local field-capacity information are not yet integrated.

## Required next model phase

To progress from a rainfall-trigger index to a defensible local flood-risk model, add and validate:

1. Catchment-scale terrain conditioning from a suitable DEM, including hydrologically corrected flow direction and accumulation.
2. Land-cover/imperviousness and soil hydraulic properties.
3. Storm-water drain, culvert, outfall, and river-network topology with defensible capacity/condition attributes.
4. Quality-controlled rainfall observations and satellite rainfall estimates, plus archived forecast vintages.
5. River-stage and discharge series with station-specific gauge datums and official warning/danger levels.
6. Coastal water-level/tide and surge inputs for coastal locations.
7. Geocoded flood-event extents/depths and non-event periods, followed by independent hindcast validation.

Validation should report event detection, missed events, false alarms, lead time, and uncertainty by location and season. Do not describe this first screening index as a flood probability until such calibration and validation has been completed.

## Source documentation

- Open-Meteo Weather Forecast API: https://open-meteo.com/en/docs
- IMD *SOP for Weather Forecasting and Warning*: https://mausam.imd.gov.in/imd_latest/contents/pdf/forecasting_sop.pdf
- Central Water Commission flood forecast portal: https://ffs.india-water.gov.in/
- Chennai Flood Forecasting and Decision Support System overview: https://www.chennaifloodmonitor.tn.gov.in/Master/AboutUs


## Waterlogging assessment panel — experimental implementation

The Waterlogging workspace now adds a separate **runoff-pressure screening index** and an on-demand AI interpretation. It uses the selected 1–12 hour rainfall window and the deterministic water-balance result; it does not silently replace the underlying water-balance model.

The 0–100 screening index is a provisional, rule-based dashboard aid. Its component weights are:

- Selected-window rainfall total: 30%.
- Peak hourly rainfall: 25%.
- Peak retained water-equivalent depth in the selected balance scenario: 30%.
- Complete preceding 24-hour rainfall total: 15%.

Each component is mapped to 0–100 with piecewise-linear anchors in `docs/waterlogging-assessment.js`. If a complete preceding 24-hour rainfall window is unavailable, that component is omitted and the remaining weights are renormalised. The display bands (0–19 Low, 20–39 Moderate, 40–59 Elevated, 60–79 High, 80–100 Very High) are experimental interface labels only. They have not been fitted to observed flood events, independently validated, or calibrated to local impacts. The index is **not** a flood probability, official alert, measured street-water level, or road-safety determination.

Open-Meteo soil-moisture values and point elevation may be shown as supporting context when present. They are not scored: soil-moisture interpretation needs local soil properties and field-capacity calibration, while one elevation value cannot describe a road gradient or drainage path. A user-entered rainfall case is explicitly labelled as a scenario, not a forecast.

The **Generate AI assessment** action sends the structured calculation, index components and data gaps to the existing secure `forecastra-ai` Edge Function for a natural-language interpretation. The local screening panel updates without an AI call; if the AI provider or network is unavailable, the deterministic result remains visible. The model is instructed not to invent drain conditions, catchment routing, water observations, flood probabilities, or safety conclusions.

Evidence still required for a local waterlogging model includes mapped and capacity-rated drains/inlets, hydrologically conditioned terrain and road cross-sections, upstream catchment connectivity, quality-controlled rainfall observations, and geolocated flood observations/depths for independent hindcast validation.


## Local spatial evidence and district-history context

The Waterlogging workspace now retrieves supporting evidence for the selected coordinate. These layers are displayed separately from the 0–100 rainfall/runoff screening index and are included in the AI context only for interpretation.

### Terrain proxy

The client samples a 17 × 17 elevation grid around the selected point, with 90 m spacing (about 1.44 km across). It requests the 289 Copernicus DEM GLO-90 elevations from the Open-Meteo Elevation API in batches of no more than 100 points, then computes a local D8 steepest-downhill routing proxy and a relative contributing-cell count. The API documents the Copernicus DEM 2021 GLO-90 90 m source and the 100-coordinate request limit: https://open-meteo.com/en/docs/elevation-api.

This is **not** a hydrologically conditioned catchment. It uses a clipped window, does not fill depressions, and does not include surveyed road crowns, kerbs, building barriers, drains, culverts, channel capacities or verified upstream boundaries. A 90 m elevation grid cannot resolve a street cross-section. The routing proxy is displayed as terrain context and is not added to the experimental index.

### Drainage and water-network inventory

The point-context service checks mapped drainage features within 1 km, mapped waterway and water-body features within 1 km, and archived river-gauge stations within 30 km. Every inventory result is accompanied by its source extent and a coverage flag. A count of zero is interpreted as **no matching records in the returned inventory**, not as proof that no real-world feature exists.

The current drainage infrastructure import contains 10,256 geocoded features from one Chennai-area source file, imported on 14 November 2026. Its spatial extent is limited to the Chennai region; it is not a nationwide drain register. STATUS and WATER_FLOW are imported inspection fields, not current telemetry, hydraulic capacity or a live blockage check. The mapped waterways and water-body layers have their own separate geographic extents and are not treated as discharge measurements.

Archived river records are shown with station identity, distance, observation time, age and quality flags. They are not called current merely because a row exists. Water level alone does not establish discharge or a flood-danger threshold.

### District-level historical context

Where reverse geocoding explicitly resolves an administrative district, the app can show the imported IIT Delhi district flooded-area summary and matching district-referenced event rows. The aggregate flooded-area source period and the mean-duration unit are not specified in the imported table metadata. These values therefore remain labelled as district context, not a date-specific trend or a prediction for the selected neighbourhood.

The India Flood Inventory currently has 6,876 records, but zero rows with latitude/longitude in the imported table. District-referenced event records can be displayed with their dates and source, but cannot be placed on the selected street or used as coordinate-matched local training labels. The district aggregate and event records are not included in the 0–100 score.

### Validation still required

A calibrated local flood assessment still needs hydrologically corrected terrain extending to the true upstream catchment, surveyed road and drain geometry, capacity and condition records, time-aligned rainfall observations, water-level or depth measurements collected by responsible agencies, and georeferenced flood extents with non-event periods. Any field data collection must be carried out by authorised personnel using safe methods; nobody should enter or approach floodwater to obtain a measurement. Independent hindcast validation is required before describing an output as flood probability or a street-depth forecast.
