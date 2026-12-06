# FORECASTRA — Official Sources and Data Readiness

Last reviewed: 6 December 2026

## Product rules

- No Google sign-in gate is required. The public workspace loads without an authenticated user session.
- Supabase remains the data and Edge Function backend. Keep service-role keys, provider tokens and ingestion keys in Supabase Edge Function secrets only; never place them in `docs/config.js` or browser JavaScript.
- A missing feed, empty table, stale cache, API failure or unknown validity is a data-coverage state — never convert it into a disaster warning or an all-clear.
- FORECASTRA displays government-issued warnings; it does not issue or replace them. Original CAP wording must be preserved without rewriting, and every bulletin must show its issuing sender, area, issue time, expiry/validity and source link.

## Official warning sources

| Authority | Official portal / feed | Current integration state |
|---|---|---|
| NDMA SACHET | https://sachet.ndma.gov.in/ | All-India CAP/RSS and Tamil Nadu CAP/RSS ingestion functions exist. The SACHET CAP document is the original government bulletin. |
| India Meteorological Department (IMD) | https://mausam.imd.gov.in/ and https://api.imd.gov.in/public/api_reference.html | Official portal linked. IMD API documentation includes district/subdivision warnings, nowcasts, rainfall and marine bulletins. Direct IMD API ingestion is not yet configured. |
| Central Water Commission (CWC) | https://ffs.india-water.gov.in/ | Official Flood Forecasting portal linked. Direct CWC data ingestion is not yet configured. |
| INCOIS | https://tsunami.incois.gov.in/TEWS/ | Official Indian Tsunami Early Warning System linked. Direct bulletin ingestion is not yet configured. |
| Forest Survey of India (FSI) | https://fsi.nic.in/ | Official portal available; no direct FSI warning ingestion configured. |

SACHET is NDMA's CAP-based public warning portal and disseminates alerts from warning-generating agencies. A SACHET CAP link is therefore a genuine official bulletin source, while the agency portal link provides the original authority context. Do not label a general portal home page as the exact bulletin.

## Data coverage observed in Supabase

These are database counts observed during this review, not claims that every dataset is live or complete.

| Dataset / table | Rows | Coverage / limitation |
|---|---:|---|
| `official_alerts` | 102 | NDMA SACHET CAP records. Last stored ingestion was 6 Dec 2026 07:00 UTC in the reviewed snapshot; freshness must be checked at runtime. |
| `historical_weather` | 2,508 | 1 Jan 2020–12 Nov 2026; daily Chennai reference-point archive, not global climate coverage. |
| `river_water_levels_raw` | 98,196 | Imported station records; preserve station, agency and quality-review flags. |
| `cyclone_events` | 1,861 | Historical cyclone event summaries. |
| `cyclone_track_points` | 62,910 | Historical track points. |
| `india_flood_inventory` | 6,876 | Historical flood inventory; current coverage ends 12 Sep 2023 in the catalog. |
| `modis_thermal_daily` | 68 | 4 Nov–31 Dec 2015; day/night QC fields are null. Charts convert source Kelvin to °C but remain exploratory, not QA-screened. |
| `modis_vegetation_summary_stats` | 1,228 | 614 16-day composite dates from 18 Feb 2000–16 Oct 2026 across NDVI/EVI; product QA-pass percentages are populated, but tile/location identity conflicts with companion pixel metadata (Oak Ridge warning). The app intentionally suppresses both vegetation and QA charts while this conflict flag remains. Do not interpret as Chennai or use as local evidence until the source granule, tile geometry and companion pixel metadata are reconciled. |
| `modis_ndvi_pixels` | 81 | 1 Nov 2015 only; not a current vegetation time series. |
| `modis_vegetation_16day` | 0 | No pixel-level 16-day archive rows. |
| `historical_climate_observations` | 0 | GISTEMP global monthly observations have not been ingested. |
| `psmsl_observations` | 12 | Station identity remains unverified; do not use as a Chennai sea-level trend. |

## Remaining ingestion work

1. **NASA GISTEMP v4:** the existing `forecastra-historical-data` Edge Function has a source-verification path and an ingestion path protected by `HISTORICAL_INGEST_KEY`. The observations table currently has zero rows. Configure the secret privately in Supabase before running the protected ingestion.
2. **NASA GPM IMERG:** catalogued, but no IMERG archive is currently populated. NASA Earthdata authentication and a validated product/region/time-window ingestion workflow are required.
3. **Sentinel-1 / Sentinel-2:** catalogue entries exist, but there are no verified acquisition records or ingested assets. Build the Copernicus Data Space catalogue/download workflow before displaying these as available imagery.
4. **Direct IMD / CWC / INCOIS feeds:** official portals are linked, but only the NDMA SACHET CAP path is currently ingested for warnings. Add direct feeds only after their access method, terms, response schema and attribution fields are verified.
5. **MODIS vegetation and thermal:** resolve spatial provenance and QC metadata before using imported summaries as local evidence.
6. **PSMSL:** confirm the station identifier and metadata before computing sea-level trends.
7. **Global rainfall and climate:** do not describe the Chennai daily weather archive as global. Populate GPM/ERA5/GISTEMP or another validated global dataset before presenting global time-series statistics.

## Flood page interpretation and completeness

- The rainfall/wind display is descriptive weather context only. It does not calculate a weighted flood score, flood probability, flood depth, or a low/moderate/high flood class.
- Previous 24-hour precipitation is an Open-Meteo gridded recent-weather estimate; next 72-hour precipitation is a forecast-grid accumulation; the peak wind context covers the next 120 hours. These are not local rain-gauge readings.
- Hourly precipitation and wind windows are displayed as numeric totals/extrema only when all expected hourly values are present (24/24, 72/72 and 120/120). Null or blank values are not coerced to zero; incomplete windows are withheld and accompanied by valid-hour coverage counts.
- Elevation is displayed as geographic context only and is not part of a flood calculation.
- Flood-model validation remains NOT DEMONSTRATED: there are no geocoded historical flood events or held-out Model A / Model B event scores in the audited database snapshot. This page must not be used as an operational flood warning or decision tool.

## Warning acceptance checks

- Source host must be an approved government/official authority domain.
- Preserve the source's exact original message and instruction text.
- Validate CAP `status`, `msgType`, issue time, onset and expiry.
- Show only active, expiry-verified records as current forecast warnings. Show expired/cancelled records only in history; keep unknown validity visibly unverified.
- Match affected area to the selected district/state where possible. If the area cannot be matched, do not silently claim local relevance.
- A successful empty feed means “no matching bulletin found in this feed,” not “no hazard.”
- A failed/stale feed means “official feed not verified,” not “no warning.”
- Keep model thresholds and forecast indicators separate from government warnings.


## Targeted thermal / NOAA / IMERG re-audit — 6 December 2026

- **MODIS Terra/Aqua thermal archive:** 68 rows, dated 4 November–31 December 2015. The stored `lst_day` / `lst_night` values are physical Kelvin summaries (approximately 285–308 K), not raw uint16 digital numbers; the app converts K to °C once and does not multiply by the product's 0.02 scale factor again. All 68 day QC and all 68 night QC fields are null. Original file metadata says the values are means of valid sampled pixels for tile H25V07, not a complete raster. The chart is explicitly exploratory and not QA-screened; the table preserves original units and missing QC.
- **NOAA GHCNh Chennai station:** 343 stored fixed-station reports in the reviewed snapshot, from 25 November–2 December 2026. All 343 have raw source code 413 METAR values, while accepted temperature, wind and humidity columns are empty and source quality flags are null. The source-specific QC allowlist is intentionally unchanged; no raw METAR value is promoted into verification columns. The Data Laboratory now renders a bounded raw-context series through the server-side Edge Function, with UTC times and explicit QC warnings. This is not live weather or forecast verification.
- **NASA GPM IMERG:** catalogue key `nasa-gpm-imerg` is `auth_required`; `last_verified_at` and `last_ingested_at` are null. No IMERG observation table or ingested IMERG file was present. The global time-series chart stays empty until genuine V07B files are imported. The separate Chennai chart is derived from NASA POWER daily precipitation and is not IMERG. IMERG has Early (minimum about 4 h), Late (minimum about 12 h; commonly about 14 h processing) and Final (about 3.5 months) runs; preserve run/version and distinguish rate (mm h⁻¹) from accumulation (mm).
- **Remaining prerequisite:** configure an authorised NASA Earthdata credential in Supabase Edge Function secrets, then implement and test a named IMERG run/region/file parser before claiming GPM data coverage.


## Environmental Intelligence Lab implementation — 6 December 2026

The intelligence workspace adds the following pages while preserving the main weather, rainfall, flood, cyclone, ocean, thermal and research sections:

- Data Trust Centre / Missing-Data Monitor: reads the Supabase historical dataset catalogue and live row counts through the server-side `forecastra-intelligence-hub` function. Catalogue status is not conflated with successful ingestion or independent validation.
- Weather Radar: RainViewer past radar frames only, with attribution. It does not request future nowcast frames or label radar reflectivity as station rainfall.
- Ensemble Forecasting: compares Open-Meteo ECMWF IFS 0.25°, NCEP GFS Global and DWD ICON Global output when each model endpoint responds. Model spread is a simple disagreement range, not a calibrated probability or confidence interval.
- Weather Station Network: reuses the station-readiness endpoint and raw NOAA GHCNh report series. Raw reports are not treated as QC-eligible observations unless the configured source-specific rules accept them.
- Flood Inundation Mapping: shows imported India Flood Inventory geocoded event locations and district summaries. This is not a satellite-derived flood boundary or live inundation layer.
- Landslide Susceptibility Screening: shows rainfall forecast context and explicitly reports missing terrain, soil, geology, land-cover and independently labelled landslide data. It does not calculate susceptibility probability.
- River Intelligence: bounded query of stored Tamil Nadu raw water-level records with timestamps and source review flags. No generic danger threshold is inferred.
- Multi-Hazard Interaction: documents the evidence chain to support research; no calibrated cascading-hazard predictor is claimed.
- Forecast Validation Centre: reports stored forecast vintages, matched verification pairs, and model comparison coverage. MAE/RMSE and hazard classification metrics remain withheld when no accepted pairs/scores exist.
- Infrastructure Intelligence / Environmental Digital Twin: displays nearby waterway/water-body source vertices and drainage inventory counts using server-side access. Vertices are not connected into inferred river or drainage networks; road, bridge and population layers remain unconnected.
- What-If Scenario Lab: performs transparent rainfall-total arithmetic only. It does not estimate flood/landslide probability or operational risk.
- Interactive Timeline: groups the stored NASA POWER Chennai reference series into monthly temperature means and precipitation totals.
- Scientific Reports: adds a report workspace for dated evidence snapshots, methodology notes, source details and caveats.

### Data guardrails retained

- GPM IMERG remains unavailable until authenticated product ingestion is completed and verified. No IMERG values or graphs are fabricated.
- The 68-row MODIS LST archive remains identified as sampled tile-level summary data with missing QC fields; it is not promoted to full-area thermal coverage.
- Forecast validation result tables were empty at implementation time; the interface therefore reports validation as not yet evaluated.
- The 6,876-row India Flood Inventory is historical event inventory data. Point markers do not represent a flood footprint.
- NOAA raw station reports remain separate from QC-eligible numeric observations.
- Supabase service-role access is confined to the server-side Edge Function; no secret key is added to browser JavaScript.

## New research-tab Supabase archives — 6 December 2026

The following persistence layer was added for the newer research workspaces:

| Table | Purpose | Verified records in the first test |
|---|---|---:|
| `global_hazard_events` | Deduplicated GDACS / USGS event archive with source ID, issue time, location, source URL and raw source payload | 496 |
| `global_hazard_feed_checks` | Per-source retrieval success/failure, time window, record count and error metadata | 7 |
| `weather_radar_frames` | RainViewer past-frame metadata and tile paths; imagery itself remains hosted by RainViewer | 13 |
| `ensemble_forecast_runs` | Per-model 48-hour hourly summaries, ensemble member counts, coordinates and retrieval metadata | 3 |

All four tables have RLS enabled. Browser roles receive read-only access; Edge Functions write using server-side credentials. The ensemble test saved three distinct model runs for the Chennai reference point: ECMWF IFS Ensemble (50 members), NCEP GEFS (30) and DWD ICON Global EPS (39), each with 48 hourly summary points. These are model outputs, not observations or calibrated probabilities.

RainViewer's current frame paths use hashed identifiers (for example, `/v2/radar/<hash>`), not numeric frame IDs. The app and archive function now accept the provider's hash format. Thirteen past-frame metadata records were successfully stored; image tiles continue to be served by RainViewer.

The first GDACS/USGS archive attempt returned Supabase Edge Runtime HTTP 546 (`WORKER_RESOURCE_LIMIT`). The function was then changed to fetch sources sequentially with bounded per-source result counts. The subsequent test stored 496 records and seven source checks: GDACS earthquake (100), flood (38), tropical cyclone (8), wildfire (100), USGS earthquakes (250), and successful empty GDACS drought (0). The GDACS volcano request failed with `SyntaxError: Unexpected end of JSON input`; its feed is marked unavailable rather than treated as an all-clear. Re-check source freshness on each refresh.

## Remaining new-tab data gaps

- **Forecast Validation:** `forecast_verification_results`, `model_comparison_runs` and `model_comparison_event_scores` are still empty in this audit. Do not report accuracy metrics until valid, time-matched reference observations and held-out event labels are ingested.
- **Landslide Screening:** no spatially matched soil, geology, validated terrain raster or geocoded landslide outcome archive is connected. The 3×3 elevation request is only a local terrain sample.
- **Climate Analytics:** `historical_climate_observations` remains empty; the available daily historical weather archive is the Chennai reference point, not global climate coverage.
- **MODIS vegetation:** the pixel-level 16-day table remains empty and the existing summary series remains under spatial-provenance review. Do not use it as Chennai-local evidence.
- **Traffic Impact:** live provider responses and route calculations are not yet stored as a long-term, quality-controlled traffic observation archive.
- **Infrastructure / Digital Twin:** imported drainage, waterway and water-body features are available, but structural condition, connected network topology, surveyed drainage capacity and population exposure are not present.

No synthetic observations were inserted to fill these gaps.
