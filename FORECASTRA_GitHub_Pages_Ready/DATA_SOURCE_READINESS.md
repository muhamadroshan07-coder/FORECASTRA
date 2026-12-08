# FORECASTRA — Official Sources and Data Readiness

Last reviewed: 8 December 2026

## Product rules

- No Google sign-in gate is required. The public workspace loads without an authenticated user session.
- Supabase remains the data and Edge Function backend. Keep service-role keys, provider tokens and ingestion keys in Supabase Edge Function secrets only; never place them in `docs/config.js` or browser JavaScript.
- A missing feed, empty table, stale cache, API failure or unknown validity is a data-coverage state — never convert it into a disaster warning or an all-clear.
- FORECASTRA displays government-issued warnings; it does not issue or replace them. Original CAP wording must be preserved without rewriting, and every bulletin must show its issuing sender, area, issue time, expiry/validity and source link.

## Current verified state — 8 December 2026

This section supersedes older point-in-time row counts and implementation notes further below. It reports live database contents checked on 8 December 2026; a successful deployment is not the same as scientific validation.

### Live data inventory

| Dataset / table | Current rows | Interpretation |
|---|---:|---|
| `official_alerts` | 132 | NDMA SACHET CAP bulletins. Feed ingestion is active; each bulletin still needs its own issue/expiry and affected-area interpretation. |
| `historical_weather` | 16,772 | NASA POWER historical daily series; gridded reference-point data, not a local rain-gauge archive. |
| `historical_climate_observations` | 290,799 | NASA POWER, ERA5-Land, ERA5 and GISTEMP series. NOAA OISST currently contributes 0 rows. |
| `ghcnd_daily_observations` | 44,285 | Historical Madras Minambakkam records from one station; coverage ends 24 Aug 2025. |
| `live_observations` | 502 | 493 raw NOAA GHCNh reports plus 9 fixed-station AviationWeather.gov METAR rows. Three new airport stations were smoke-tested on 8 Dec; raw NOAA values without accepted source-specific QC are not score-eligible. |
| `forecast_predictions` | 1,440 | Stored Open-Meteo forecast vintages across Chennai, Chennai Airport, Porur and three newly added Tamil Nadu airport reference points; these are forecasts, not observations. |
| `forecast_archive_runs` | 30 | Forecast retrieval/archive runs; the three new airport points each passed a 48-hour archive smoke test on 8 Dec. |
| `forecast_verification_results` | 24 | Same-station VOMM METAR comparisons across 24 forecast vintages and 3 independent station observation times. The new airport stations have not yet accumulated matched verification pairs. |
| `india_flood_inventory` | 6,876 | Historical event records; 6,856 parseable dates and 0 verified latitude/longitude pairs. |
| `model_comparison_runs` / `model_comparison_event_scores` | 0 / 0 | No flood-model comparison experiment or event-level score exists. |
| `river_water_levels_raw` | 98,196 | Four Tamil Nadu SW-GW station series; 98,196 unique station/timestamp pairs, no duplicate pair rows, but all readings carry review flags and no discharge values. |
| `drainage_infrastructure` | 10,256 | Mapped inventory features, not verified capacity, condition, blockage or flow measurements. |
| `soilgrids_reference_samples` | 0 | No SoilGrids values stored; ISRIC has temporarily paused its REST API v2.0. |
| `modis_thermal_daily` / `modis_thermal_statistics` | 68 / 520 | Old sampled thermal records with missing QC metadata; not a current QA-screened thermal series. |
| `modis_vegetation_summary_stats` | 1,228 | Spatial provenance remains unresolved; local NDVI/EVI interpretation stays disabled. |
| `district_flooded_area` / `district_flood_impact` | 732 / 732 | District-level summaries, not geolocated event footprints or satellite-derived inundation polygons. |
| `dataset_ingestion_runs` | 3 | Historical audit coverage remains incomplete, but the new climate-ingestion wrapper now records each attempted import, including skipped, partial and failed runs. Smoke test: one recent-ingestion skip and one OISST timeout were both recorded. |
| `push_subscriptions` / push events / deliveries | 0 / 0 / 0 | The notification pipeline has no registered browser subscriptions and no demonstrated deliveries. |

### Validation results — weather and flood must stay separate

**Weather forecast verification is running, but its sample is still a pilot.** The current VOMM comparison table contains 24 archived Open-Meteo forecast vintages matched to 3 distinct AviationWeather.gov METAR observation times at Chennai Airport. Forecast valid times are within 30 minutes of the observation and the forecast vintages were generated before the observation. The comparisons span 1–48 hour lead times. Twenty-four forecast vintages matched to only three independent station reports must not be presented as 24 independent weather observations.

For these 24 VOMM vintage comparisons only: temperature bias = −0.842 °C, MAE = 0.842 °C, RMSE = 0.913 °C; wind-speed bias = −1.163 km/h, MAE = 1.539 km/h, RMSE = 2.105 km/h. The METAR does not report a measured precipitation total in this integration, so precipitation verification is not calculated. These figures describe one airport station and do not validate flood predictions.

**Tamil Nadu station-network expansion — smoke-tested 8 Dec 2026.** The server-side METAR collector now supports Chennai (VOMM), Coimbatore (VOCB), Madurai (VOMD) and Tiruchirappalli (VOTR). The three newly added stations each returned a valid report at 15:00 UTC on 8 Dec and were stored separately with their configured airport coordinates. The forecast archive also stored 48 future hourly Open-Meteo values for each of those three locations. Recurring METAR collection and six-hour forecast archive jobs are now active for all three. These are integration smoke tests, not a validation sample: the three new stations each have only one stored report so far, and their forecast/observation pairs have not yet been matched for verification. Chennai VOMM retains its separate 24-vintage / 3-observation pilot sample.

**Flood prediction validation remains NOT EVALUATED.** The 6,876-event inventory currently has 0 verified coordinate pairs; there are 0 Model A/Model B comparison runs and 0 event-score rows. No flood accuracy, precision, recall, false-alarm rate, flood lead-time score or probability calibration may be claimed. Coordinates must come from source-backed event records or independently verified event polygons; district centroids must not be substituted for event locations. Bulk geocoding through a shared public geocoding service is not being used as a shortcut; use a permitted, auditable dataset or a properly licensed/hosted geocoding workflow.

### Security and public no-login architecture

- The privileged `public.forecastra_location_drainage_context` RPC is no longer executable by `PUBLIC`, `anon` or `authenticated`; only `service_role` can execute it.
- The privileged `public.forecastra_location_drainage_context` RPC can be executed only by `service_role`. The public browser now calls `forecastra-drainage-context`; that endpoint validates the GitHub Pages origin and publishable key, caps the request body, bounds latitude/longitude/radius, applies a durable edge-IP quota and keeps service-role access server-side. A Chennai smoke test returned HTTP 200 and 82 nearby inventory features.
- Public no-login Edge Function calls are protected with the publishable API key and appropriate origin rules. The audited source/AI/archive routes now use durable quotas where they can trigger expensive upstream reads or writes; the push scanner also requires its dedicated private cron secret. Local-development origins are retained only for the Google Routes function's explicit allowlist.
- Deployed protection updates cover Research AI, weather cross-check, Visual Crossing, historical catalogue/GISTEMP verification, forecast archive, NOAA station status/import, climate ingestion, drainage context, multi-hazard, cyclone, ocean, SACHET All-India/Tamil feeds, intelligence cache/hub, traffic routing and push actions. Body-size, coordinate, date-range and action checks remain in place where applicable.
- Supabase security/performance/health advisor returned no warning-level issues in the 8 Dec review. Informational RLS-enabled/no-policy findings on internal tables are intentional; do not solve them by adding broad public read policies.
- Smoke checks on 8 Dec: historical catalogue HTTP 200; NASA GISTEMP source verification HTTP 200 (source reachable, not a new ingestion); NOAA validation status HTTP 200; intelligence status HTTP 200; Tamil SACHET HTTP 200; All-India SACHET HTTP 200; push public-key configuration HTTP 200; invalid Visual Crossing-source coordinates correctly rejected HTTP 400.
- The Forecast Validation Centre reads the current readiness endpoint and shows stored weather metrics, distinct observation counts and lead-time breakdowns. It keeps flood-model validation separate and lists blockers instead of showing blank charts or fabricated scores.
- Dataset Laboratory summaries are saved locally in the browser (up to 20 summaries). They are not uploaded to an account or shared with Supabase; this preserves the public no-login design.
- METAR verification is scheduled every 30 minutes. The NOAA GHCNh strict source-specific QC policy is unchanged.
- **Ingestion audit is being repaired:** the climate-ingestion Edge Function v30 now routes each importer through a common audit wrapper and records success, partial, failure and skipped outcomes with the result payload. On 8 Dec, a recent-ingestion skip for ERA5-Land and a failed NOAA OISST attempt were both written to the audit table. The table contains 3 rows at this review, so older imports still have no complete historical audit trail; future jobs must continue to populate it.
- **Push delivery remains unproven:** the settings endpoint returns its public VAPID configuration, but `push_subscriptions`, push events and deliveries are all zero. Browser permission and subscription registration are still required before notifications can be described as working end-to-end.

### Provider availability and retry policy

- **NOAA OISST remains unavailable in the current import path:** the explicit bounded retry again timed out on 8 Dec before saving any rows. The new ingestion audit captured the failure. Keep OISST isolated from the weekly all-source batch so one slow mirror cannot delay all other imports; no OISST coverage is claimed.
- **River observation quality clarification:** the 98,196 raw rows contain 98,196 unique `(station, observed_at_local)` pairs, so this audit found no duplicate station/timestamp rows. The flags do not mean that database rows are duplicates. They indicate that discharge is unavailable (57,929 rows), an unchanged level persisted across a 24-plus-read sequence (19,805 rows), or a level-equals-mean-sea-level review flag is present (20,462 rows, including records that also have a same-level-run flag). The latest stored reading is 12 Nov 2026. Treat these as station-level context with review flags, not a verified discharge or danger-level network.
- **Drainage inventory:** the 10,256 mapped line features all have geometries, but the current properties contain none of the checked hydraulic attributes (capacity, flow, condition, blockage, diameter or similar). It remains a mapped inventory, not a hydraulic model.
- **Official warning snapshot:** 132 SACHET bulletins are stored; 9 were unexpired and 123 expired at the latest check on 8 Dec. There was no unexpired IMD-Chennai-sender bulletin in this snapshot. This is feed coverage only, not evidence that no local hazard or warning exists.
- **Station-network coverage:** the four fixed airport METAR locations now have collector and archive paths. Only Chennai VOMM has a small multi-report verification sample; the three new stations are still building independent observation histories.


- **SoilGrids:** ISRIC's official documentation says the SoilGrids REST API v2.0 has been temporarily paused. The failed request produced no rows, so the catalogue is marked unavailable and the recurring REST retry is disabled. WCS/WebDAV are the documented alternatives, but a proper raster extraction, coordinate transformation, units and provenance workflow is still needed before adding values.
- **NOAA OISST:** the ERDDAP source is catalogued, but the FORECASTRA point-series import timed out before writing any rows. The series remains at 0 records. OISST has been removed from the all-in-one weekly ingestion batch so one slow source cannot block other imports; its explicit import action remains available for a later bounded retry.
- **NASA GPM IMERG:** still requires authorised NASA Earthdata access and a tested product/run parser.
- **Sentinel-1 / Sentinel-2:** source catalogue entries are not proof of ingested acquisitions or flood boundaries. No verified assets or inundation polygons are currently present.
- **Direct IMD / CWC / INCOIS feeds:** official portals are linked, but direct ingestion remains unconfigured. The NDMA SACHET CAP feed is the active official-warning integration.
- A source registered in the catalogue must not be labelled “available” until records, date range, units, spatial coverage and provenance are checked after ingestion.

## Official warning sources

| Authority | Official portal / feed | Current integration state |
|---|---|---|
| NDMA SACHET | https://sachet.ndma.gov.in/ | All-India CAP/RSS and Tamil Nadu CAP/RSS ingestion functions exist. The SACHET CAP document is the original government bulletin. |
| India Meteorological Department (IMD) | https://mausam.imd.gov.in/ and https://api.imd.gov.in/public/api_reference.html | Official portal linked. IMD API documentation includes district/subdivision warnings, nowcasts, rainfall and marine bulletins. Direct IMD API ingestion is not yet configured. |
| Central Water Commission (CWC) | https://ffs.india-water.gov.in/ | Official Flood Forecasting portal linked. Direct CWC data ingestion is not yet configured. |
| INCOIS | https://tsunami.incois.gov.in/TEWS/ | Official Indian Tsunami Early Warning System linked. Direct bulletin ingestion is not yet configured. |
| Forest Survey of India (FSI) | https://fsi.nic.in/ | Official portal available; no direct FSI warning ingestion configured. |

SACHET is NDMA's CAP-based public warning portal and disseminates alerts from warning-generating agencies. A SACHET CAP link is therefore a genuine official bulletin source, while the agency portal link provides the original authority context. Do not label a general portal home page as the exact bulletin.

## Historical data coverage snapshot — 6 December 2026

The following table is retained as an earlier audit snapshot. It is not the current live count; use the 8 December verified-state section above for current rows.

| Dataset / table | Rows | Coverage / limitation |
|---|---:|---|
| `official_alerts` | 102 | NDMA SACHET CAP records. Last stored ingestion was 6 Dec 2026 07:00 UTC in the reviewed snapshot; freshness must be checked at runtime. |
| `historical_weather` | 16,772 | 1 Jan 1981–2 Dec 2026; NASA POWER gridded/derived Chennai reference-point archive, not a rain-gauge or global local-observation series. All 16,772 rows had non-null mean temperature and precipitation in this review. |
| `river_water_levels_raw` | 98,196 | Imported station records; preserve station, agency and quality-review flags. |
| `cyclone_events` | 1,861 | Historical cyclone event summaries. |
| `cyclone_track_points` | 62,910 | Historical track points. |
| `india_flood_inventory` | 6,876 | Historical flood inventory; current coverage ends 12 Sep 2023 in the catalog. |
| `modis_thermal_daily` | 68 | 4 Nov–31 Dec 2015; day/night QC fields are null. Charts convert source Kelvin to °C but remain exploratory, not QA-screened. |
| `modis_vegetation_summary_stats` | 1,228 | 614 16-day composite dates from 18 Feb 2000–16 Oct 2026 across NDVI/EVI; product QA-pass percentages are populated, but tile/location identity conflicts with companion pixel metadata (Oak Ridge warning). The app intentionally suppresses both vegetation and QA charts while this conflict flag remains. Do not interpret as Chennai or use as local evidence until the source granule, tile geometry and companion pixel metadata are reconciled. |
| `modis_ndvi_pixels` | 81 | 1 Nov 2015 only; not a current vegetation time series. |
| `modis_vegetation_16day` | 0 | No pixel-level 16-day archive rows. |
| `historical_climate_observations` | 1,762 | NASA GISTEMP v4 global monthly land–ocean temperature anomalies, Jan 1880–Oct 2026, relative to the 1951–1980 baseline. This is a global aggregate, not a Chennai-local series. |
| `psmsl_observations` | 1,307 total (1,295 station 205; 12 unidentified legacy) | Verified PSMSL Chennai station 205 monthly RLR series: Jan 1916–Nov 2023; 817 numeric rows, 478 missing-month rows and 76 attention-flagged rows. RLR is a relative station datum, not absolute sea-surface height or a real-time tsunami warning. The 12 unidentified legacy rows remain separate and excluded. |

## Remaining ingestion work

2. **NASA GPM IMERG:** catalogued, but no IMERG archive is currently populated. NASA Earthdata authentication and a validated product/region/time-window ingestion workflow are required.
3. **Sentinel-1 / Sentinel-2:** catalogue entries exist, but there are no verified acquisition records or ingested assets. Build the Copernicus Data Space catalogue/download workflow before displaying these as available imagery.
4. **Direct IMD / CWC / INCOIS feeds:** official portals are linked, but only the NDMA SACHET CAP path is currently ingested for warnings. Add direct feeds only after their access method, terms, response schema and attribution fields are verified.
5. **MODIS vegetation and thermal:** resolve spatial provenance and QC metadata before using imported summaries as local evidence.
6. **PSMSL:** Chennai station 205 is now identified and ingested. Retain its RLR datum, missing-month gaps and attention flags; never merge the 12 unidentified legacy rows or describe this archive as real-time tsunami monitoring.
7. **Global rainfall and climate:** GISTEMP v4 now supplies a global monthly temperature-anomaly series, but no GPM IMERG rainfall series is ingested. Do not describe the Chennai NASA POWER grid as global or equate the global anomaly series with Chennai temperature.

## Flood page interpretation and completeness

- The Flood Intelligence page calculates a preliminary 0–100 rainfall-trigger screening index using an experimental weighted combination of a 24-hour rainfall component (75%) and an hourly rainfall-burst component (25%). It is a heuristic screening index, not a flood probability, calibrated forecast, flood depth or street-level inundation product. Its class bands are not validated against held-out flood events.
- Previous 24-hour precipitation is an Open-Meteo gridded recent-weather estimate; next 72-hour precipitation is a forecast-grid accumulation; the peak wind context covers the next 120 hours. These are not local rain-gauge readings.
- Hourly precipitation and wind windows are displayed as numeric totals/extrema only when all expected hourly values are present (24/24, 72/72 and 120/120). Null or blank values are not coerced to zero; incomplete windows are withheld and accompanied by valid-hour coverage counts.
- Elevation is displayed as geographic context only and is not part of the screening score. Modelled soil-moisture context is not a field probe. The current heuristic does not route runoff through a catchment or use verified drainage capacity, river danger levels, tide/surge or local flood-depth observations.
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
- **NOAA GHCNh Chennai station:** this was a 6 December snapshot of raw reports; the 8 December live audit contains 493 NOAA GHCNh reports in `live_observations`, still distinct from fixed-station AviationWeather.gov METAR. The source-specific QC allowlist is unchanged; raw values without accepted quality codes are not promoted into numeric forecast verification. The separate METAR workflow can verify forecast temperature and wind only when a fixed-station report and same-station archived forecast match.
- **NASA GPM IMERG:** catalogue key `nasa-gpm-imerg` is `auth_required`; `last_verified_at` and `last_ingested_at` are null. No IMERG observation table or ingested IMERG file was present. The global time-series chart stays empty until genuine V07B files are imported. The separate Chennai chart is derived from NASA POWER daily precipitation and is not IMERG. IMERG has Early (minimum about 4 h), Late (minimum about 12 h; commonly about 14 h processing) and Final (about 3.5 months) runs; preserve run/version and distinguish rate (mm h⁻¹) from accumulation (mm).
- **Remaining prerequisite:** configure an authorised NASA Earthdata credential in Supabase Edge Function secrets, then implement and test a named IMERG run/region/file parser before claiming GPM data coverage.
- **SoilGrids:** ISRIC's REST API v2.0 is currently documented as temporarily paused. FORECASTRA has no SoilGrids rows. The automatic retry is disabled pending a WCS/WebDAV-based extraction workflow.


## Environmental Intelligence Lab implementation — 6 December 2026

The intelligence workspace adds the following pages while preserving the main weather, rainfall, flood, cyclone, ocean, thermal and research sections:

- Data Trust Centre / Missing-Data Monitor: reads the Supabase historical dataset catalogue and live row counts through the server-side `forecastra-intelligence-hub` function. Catalogue status is not conflated with successful ingestion or independent validation.
- Weather Radar: RainViewer past radar frames only, with attribution. It does not request future nowcast frames or label radar reflectivity as station rainfall.
- Ensemble Forecasting: compares Open-Meteo ECMWF IFS 0.25°, NCEP GFS Global and DWD ICON Global output when each model endpoint responds. Model spread is a simple disagreement range, not a calibrated probability or confidence interval.
- Weather Station Network: reuses the station-readiness endpoint and raw NOAA GHCNh report series. Raw reports are not treated as QC-eligible observations unless the configured source-specific rules accept them.
- Flood Inundation Mapping: reads the 6,876-row India Flood Inventory and district summaries, but the current inventory has zero rows with both latitude and longitude populated. Do not expect map markers until source-backed coordinates are added; this is not a satellite-derived flood boundary or live inundation layer.
- Landslide Susceptibility Screening: shows rainfall forecast context and explicitly reports missing terrain, soil, geology, land-cover and independently labelled landslide data. It does not calculate susceptibility probability.
- River Intelligence: bounded query of stored Tamil Nadu raw water-level records with timestamps and source review flags. No generic danger threshold is inferred.
- Multi-Hazard Interaction: documents the evidence chain to support research; no calibrated cascading-hazard predictor is claimed.
- Forecast Validation Centre: calculates weather-variable bias/MAE/RMSE from stored time-matched comparisons, shows unique observation times and forecast lead hours, and adds a sample-size warning. The current pilot has 16 forecast-vintage matches from two VOMM observation times. Flood metrics remain NOT EVALUATED until geocoded independent event labels and held-out Model A/Model B scores exist.
- Infrastructure Intelligence / Environmental Digital Twin: displays nearby waterway/water-body source vertices and drainage inventory counts using server-side access. Vertices are not connected into inferred river or drainage networks; road, bridge and population layers remain unconnected.
- What-If Scenario Lab: performs transparent rainfall-total arithmetic only. It does not estimate flood/landslide probability or operational risk.
- Interactive Timeline: groups the stored NASA POWER Chennai reference series into monthly temperature means and precipitation totals.
- Scientific Reports: adds a report workspace for dated evidence snapshots, methodology notes, source details and caveats.

### Data guardrails retained

- GPM IMERG remains unavailable until authenticated product ingestion is completed and verified. No IMERG values or graphs are fabricated.
- The 68-row MODIS LST archive remains identified as sampled tile-level summary data with missing QC fields; it is not promoted to full-area thermal coverage.
- This 6 December historical snapshot had no accepted forecast-verification pairs. The 8 December update records 8 forecast-vintage matches to one VOMM METAR observation time for weather-only pilot metrics. Flood-model validation remains not evaluated: there are still 0 geocoded flood events, 0 comparison runs and 0 event-score rows. Do not use weather-station scores as flood-model validation.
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

- **Forecast Validation:** 480 forecast predictions and 10 archive runs are stored, but `forecast_verification_results`, `model_comparison_runs` and `model_comparison_event_scores` remain empty. Do not report accuracy metrics until valid, time-matched reference observations and held-out event labels are ingested.
- **Landslide Screening:** no spatially matched soil, geology, validated terrain raster or geocoded landslide outcome archive is connected. The 3×3 elevation request is only a local terrain sample.
- **Climate Analytics:** the archive now contains 16,772 daily NASA POWER Chennai-grid rows (1981–2 Dec 2026) and 1,762 monthly NASA GISTEMP global anomaly rows (1880–Oct 2026). They are distinct spatial products; neither is a homogeneous Chennai station record, and GISTEMP is not local rainfall data.
- **MODIS vegetation:** the pixel-level 16-day table remains empty and the 1,228-row summary series remains under spatial-provenance review. Do not use it as Chennai-local evidence.
- **Traffic Impact:** live provider responses and route calculations are not yet stored as a long-term, quality-controlled traffic observation archive.
- **Infrastructure / Digital Twin:** imported drainage, waterway and water-body features are available, but structural condition, connected network topology, surveyed drainage capacity and population exposure are not present.

No synthetic observations were inserted to fill these gaps.


## Categorised environmental source registry and expanded archives — 6 December 2026

A categorised source registry is now stored in historical_dataset_catalog and displayed in the Data Laboratory. The registry contains **46 source records across 15 research topics**. Each record now includes category, subcategory, hazard domain, scientific data role, integration state, priority, licence-review state, quality notes and topic tags. Data Laboratory filters by topic and integration state.

The expanded source list covers population exposure, historical landslide events, surface-water history, land cover, soil properties, catchments and rivers, terrain, bathymetry, river-flow forecasts, active fire, burned area, satellite land-surface temperature, soil moisture, climate projections, official warnings, earthquake events, infrastructure, and modelled air quality.

### Verified new archive: WorldPop population exposure

The WorldPop Global2 R2025A catchment API import completed successfully:

- 1,280 ring rows stored.
- 20 named Tamil Nadu reference-city centres.
- 16 annual years (2015–2030).
- Four radius bands per point/year: 0–1, 1–3, 3–5 and 5–10 km.
- 960 estimate rows for 2015–2026 and 320 projection rows for 2027–2030.
- The ingestion audit row reports 1,280 upserts, zero failed annual requests, zero missing points and zero missing rings.

The row values are 100 m modelled population-grid aggregates around approximate city-centre points. They are not administrative city/district totals or person-level data.

### SoilGrids sample archive: importer deployed, first import not verified

A dedicated soilgrids_reference_samples table and a rate-limited importer were deployed for ISRIC SoilGrids v2.0. The first configuration requests 13 soil properties across six depth layers at five Tamil Nadu reference points. The request has not yet appeared in the Edge Function log stream or the ingestion audit, and the current table count is zero. Do not report SoilGrids as ingested until its records and audit row are confirmed.

### Source inventory and evidence rules

The complete source list, per-table row counts, archive coverage, source status and next research priorities are documented in DATASET_CATALOGUE.md. This file distinguishes genuinely stored records from source products that are only registered, require credentials, or need geographic / raster processing.

The total source-registry count must not be presented as 46 imported datasets. Only 17 records currently have an available/in-archive or integrated state; access-required and catalog-only products remain clearly marked. A source portal link is not the same as a working direct API integration.

No artificial observations were generated to increase row counts. Each dataset retains its own spatial support, period, units, licence and quality limitations.


### Additional precipitation and satellite flood-reference sources — 6 December 2026

The catalogue has been expanded to **49 registered sources across 15 topics**, including three additional rainfall / flood-reference products:

- **CHIRPS v2.0 daily precipitation:** 0.05-degree satellite and station-blended daily rainfall product from 1981. The catalogue stores the source/product and access route; no CHIRPS raster or daily point time series is yet imported.
- **GPCC precipitation analysis:** gauge-based global monthly and daily products. The Full Data, Monitoring and First Guess variants have different station networks, temporal coverage, grids and latency; preserve them separately. No GPCC raster series is yet imported.
- **Global Flood Database v1:** 913 MODIS-mapped flood events from 2000–2018 at 250 m, with flood extent, duration and cloud/permanent-water quality bands. The dataset is registered; regional raster extraction and local event-matching are still required.

The new products extend the research references for rainfall extremes, drought monitoring and held-out flood-event validation. They are source-catalogue entries only and are not added to the verified row counts until a data pipeline stores and validates their records.


## December 8, 2026 — NOAA OISST ingestion wiring

- Enabled the existing NOAA OISST v2.1 importer through the `ingest_noaa_oisst` action in `forecastra-open-climate-ingest`.
- Added NOAA OISST to the existing weekly `ingest_all` schedule. It remains a separate dataset key and is stored in `historical_climate_observations` under region `chennai_nearshore_cell_13.125_80.375`, variable `sea_surface_temperature`, units °C.
- Connected the Ocean & Sea Level archive chart to the stored OISST series. Missing values remain gaps; the chart labels the 0.25° grid cell and gridded-analysis provenance.
- OISST is not a tide gauge, coastal buoy observation, tsunami warning or flood forecast. The NOAA source mirror and first ingestion still require a successful runtime check.
- Existing database audit at the time of this change: 290,799 climate-observation rows across NASA POWER, ERA5, ERA5-Land and NASA GISTEMP; 1,307 PSMSL monthly rows; 132 official alert records; 6,876 India flood inventory rows, with zero rows containing both latitude and longitude; zero accepted forecast-verification pairs; zero model-comparison runs; zero SoilGrids reference samples.
- Next high-priority data gaps: geocoded historical flood-event evidence, independent forecast verification pairs, GPM IMERG precipitation, Sentinel-1 flood scenes, and a verified India river-gauge feed. GPM/ESA access and product terms must be checked before import; do not label a catalogue record as ingested data.
