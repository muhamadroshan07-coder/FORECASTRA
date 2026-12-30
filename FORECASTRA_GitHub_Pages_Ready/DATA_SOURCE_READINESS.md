# FORECASTRA — Official Sources and Data Readiness

Last reviewed: 30 December 2026

## Product rules

- No Google sign-in gate is required. The public workspace loads without an authenticated user session.
- Supabase remains the data and Edge Function backend. Keep service-role keys, provider tokens and ingestion keys in Supabase Edge Function secrets only; never place them in `docs/config.js` or browser JavaScript.
- A missing feed, empty table, stale cache, API failure or unknown validity is a data-coverage state — never convert it into a disaster warning or an all-clear.
- FORECASTRA displays government-issued warnings; it does not issue or replace them. Original CAP wording must be preserved without rewriting, and every bulletin must show its issuing sender, area, issue time, expiry/validity and source link.

## Latest live verification — 30 December 2026

This snapshot supersedes the older 9 December figures below wherever counts overlap. It was checked against the live Supabase project on 30 December 2026. Counts describe stored records and validated query conditions, not geographic completeness or scientific skill.

### Current archive and service status

| Dataset / check | Live result | Interpretation and remaining gap |
|---|---:|---|
| official_alerts | 1,246 total; 28 current CAP Actual + active + non-expired | 21 distinct issuer-supplied affected-area strings; latest stored ingestion: 2026-12-30 07:50:06 UTC. These labels are not a complete map of all warning coverage, and absence from the list is not an all-clear. Expired rows are retained for history and not shown as active. |
| historical_weather | 16,772 rows | NASA POWER daily gridded estimates at one Chennai reference coordinate, 1981-01-01 to 2026-12-02. Not a Tamil Nadu rain-gauge network. |
| forecast_verification_results | 15,759 pairs / 2,135 distinct observation IDs | Current pairs contain temperature and wind errors, but zero precipitation-error pairs. The stored fixed-station METAR/accepted NOAA live rows do not contain precipitation. GHCN-Daily has 36,948 precipitation rows at Madras Minambakkam through 24 Aug 2025, while the stored forecast archive begins 5 Dec 2026; these periods do not overlap. Do not calculate precipitation skill by pairing unrelated dates. |
| india_flood_inventory | 6,876 dated events / 0 verified coordinate pairs | Event source coordinates are missing. Do not assign district centroids or approximate points to create a false geospatial validation set. |
| model_comparison_runs / model_comparison_event_scores | 0 / 0 | No baseline-vs-enhanced flood experiment, event-level scores, held-out test, or flood-skill estimate exists. |
| drainage_infrastructure | 10,256 geometries | All 10,256 rows have source STATUS and numeric width/depth/length attributes; 9,429 source STATUS labels are `Good`, 824 are `Bad`, and 3 are other values. 1,892 rows have a non-empty OBSTACLES attribute. The archive was imported 14 Nov 2026; it has no construction/survey dates. These are GIS source attributes, not current field inspections, measured hydraulic capacity, verified blockage, or live flow. |
| soilgrids_reference_samples | 0 | ISRIC REST API v2 is paused. The catalog now records WCS/WebDAV as alternatives; a bounded WCS raster-subset and GeoTIFF sampling pipeline is not implemented. |
| modis_vegetation_16day | 0 | No vegetation time series. The 81 modis_ndvi_pixels rows are a single historical date (2015-11-01), not current monitoring. |
| dfsi | 0 | No drought/flood composite index is stored; a source catalogue entry is not a calculated dataset. |
| dataset_ingestion_runs | 46 audit rows; 20 success; 4 failed; 22 skipped | Latest completion: 2026-12-30 07:51:42 UTC. A scheduled/import audit entry is not proof that data was inserted; inspect the per-dataset status and upsert count. |
| OISST archive | 0 rows | The 2026-12-30 retry returned HTTP 404 for an unavailable NCEI dataset ID, then the corrected annual rclone request timed out. A monthly-chunk importer has since been deployed in `forecastra-open-climate-ingest` v38, but the new monthly action has not yet been run successfully. A seven-day source test returned valid SST rows for the Chennai nearshore cell (13.125 N, 80.375 E); source reachability is not proof of ingestion. The public ingestion request limit was reached during the failed tests, so the importer must be retried after the quota resets. |
| Marine model archive | 2,016 records upserted on 2026-12-30 | Model archive/forecast data, not direct buoy or tide-gauge observations. |
| ERA5 daily archive | 12,740 rows upserted on 2026-12-28 | The latest successful weekly archive job is dated 28 Dec; preserve model/reanalysis semantics and source date coverage. |

### Source and ingestion corrections

- The live catalogue now contains 51 registered sources across 15 topics. NRSC / Bhuvan National Hydrology Project hydrology products are registered as portal-access-only; programmatic access, terms and downloads have not been verified, and no Bhuvan rows are ingested.

- CHIRPS: the live catalogue now marks chirps-v2-daily-rainfall as superseded and registers chirps-v3-daily-rainfall. CHIRPS v3 is available from the UCSB Climate Hazards Center in preliminary and final products. Its daily rnl and sat variants allocate pentadal totals using ERA5 and IMERG Late V07 respectively; daily values are derived time-disaggregations, not independent daily station measurements. No CHIRPS v3 pixels or point series have yet been ingested into FORECASTRA. Prefer pentad/monthly totals where scientifically appropriate and retain product variant/release provenance. Official notes: https://www.chc.ucsb.edu/data/chirps3.
- SoilGrids: the live catalogue now records the official REST API pause and WCS/WebDAV alternatives. No SoilGrids samples are stored. WCS supports spatial subsets through GetCapabilities, DescribeCoverage and GetCoverage; this is a future raster workflow, not a working import today. REST status: https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_02.html. WCS docs: https://docs.isric.org/globaldata/soilgrids/wcs.html.
- Official warnings: official_alerts is the live SACHET table consumed for current-warning logic. The generic alerts table being empty is not proof that the SACHET path is empty; expiry and CAP status must be filtered explicitly.
- OISST: the NOAA OISST import previously timed out before writing data. No OISST rows are claimed. It remains isolated from the weekly ingest_all batch so a slow source cannot block unrelated imports.
- Schedules: the weekly climate batch is scheduled Mondays at 04:10 UTC, while the marine-model ingestion is scheduled daily at 04:15 UTC. Cron schedule execution is not proof that every individual data source succeeded; consult the per-dataset ingestion audit.

### Security and operational checks — 30 December

- Supabase health and performance advisor checks returned no warning-level issues in this audit.
- RLS audit found browser-write policies only on the private research chat tables: session operations are constrained by the per-browser owner token, and message inserts require the matching owner token and matching session. No broad anonymous insert/update/delete policy was found in the inspected public and storage policy set.
- The privileged forecastra_location_drainage_context RPC is executable only by service_role and postgres; browser access goes through its guarded Edge Function.
- One security-advisor warning remains on public.has_forecastra_student_plus_access(): it is SECURITY DEFINER, but takes no caller-supplied user ID, requires auth.uid(), uses an empty search path, and is executable only by authenticated, postgres and service_role. It is intentionally limited to returning the caller's own entitlement state. Keep under review; do not grant it to anon or broaden access to silence the warning.
- Internal RLS-enabled tables with no browser policies remain fail-closed. Do not add broad public policies to make empty tables visible.
- Public no-login API calls still need quotas and bounded inputs. A publishable key and Origin allowlist are not user authentication and do not prevent every non-browser client or distributed abuse pattern.


### 30 December follow-up — alert UI and ingestion

- The app already reads NDMA SACHET bulletins from `official_alerts`; the generic `alerts` table is not the official CAP source. The Notifications, Disaster Monitoring and warning views now display the latest saved ingestion time, freshness state and issuer-supplied affected-area names. The coverage note explicitly says those labels are not a complete geographic warning map.
- Current live alert query: 1,246 SACHET rows, 28 CAP Actual + active + future-expiry records, 21 distinct affected-area strings, latest `ingested_at` 2026-12-30 07:50:06 UTC.
- The previous browser SoilGrids REST action has been removed and its control disabled. The REST API is paused; the WCS raster sampling workflow remains unimplemented. Table remains at 0 rows.
- The ingestion Edge Function `forecastra-open-climate-ingest` is active at version 38. The NOAA OISST importer is now monthly-chunked (3 concurrent months, 15-second bounded requests, partial-month audit support) and uses the source `oisst_rclone` whose metadata and seven-day Chennai-cell sample returned HTTP 200.
- **OISST is still not ingested.** The first new action test used an unavailable NCEI dataset ID and returned HTTP 404; the annual rclone request timed out. Both wrote 0 records. The monthly version was deployed after those attempts, but the public ingestion request quota had already been consumed by the failed tests. The next valid retry must occur after the configured per-IP limit resets, and must be checked against `historical_climate_observations` plus `dataset_ingestion_runs` before the catalogue is marked ingested.
- GitHub Pages workflow #1486 passed all validation, live Chennai Neon archive smoke test and deployment steps.

### Current scientific status

Weather verification is a growing pilot, not an all-India accuracy claim. The 15,751 matched forecast-vintage pairs are associated with 2,134 distinct observation IDs; repeated vintages reuse some observations. No precipitation pairs exist, so rainfall MAE/RMSE, wet-day hit rate and extreme-rainfall skill must remain unreported.

**Flood prediction validation remains NOT EVALUATED.** The event inventory lacks source-backed coordinates, and there are zero model-comparison runs and zero event-level score rows. No flood accuracy, precision, recall, false-alarm rate, lead-time score or probability calibration may be claimed.

**Infrastructure evidence is incomplete.** Mapped drainage geometries do not reveal verified capacity, blockage, condition, connectivity or operational flow. Do not convert these line features into hydraulic performance or road-closure certainty without additional observations.

## Historical baseline snapshot — 9 December 2026



This section is preserved as a historical point-in-time record. It is superseded by the 30 December live verification above wherever counts or service states overlap. The counts below describe the 9 December snapshot, not current live totals.

### Live data inventory

| Dataset / table | Current rows | Interpretation |
|---|---:|---|
| `official_alerts` | 132 | NDMA SACHET CAP bulletins; 7 met the CAP Actual + future-expiry active rule and 125 were expired at the live check. A current feed check is still needed before treating any bulletin as current. |
| `historical_weather` | 16,772 | NASA POWER daily gridded history at one Chennai reference point, 1981-01-01 to 2026-12-02; not a local rain-gauge archive. |
| `historical_climate_observations` | 290,799 | Exact live rows across NASA GISTEMP global monthly anomaly, NASA POWER Chennai daily estimates, ERA5 and ERA5-Land. OISST contributes 0 rows. |
| `ghcnd_daily_observations` | 44,285 | NOAA GHCN-Daily Madras Minambakkam station; 1901-01-01 to 2025-08-24. One historical station, not a live network. |
| `live_observations` | 629 | 493 raw NOAA GHCNh reports plus 136 AviationWeather.gov METAR rows from VOMM, VOCB, VOMD and VOTR. GHCNh raw values did not pass the configured numeric QC acceptance rule; METAR is airport-point coverage. |
| `forecast_predictions` | 2,640 | Stored Open-Meteo forecast vintages; forecasts, not observations. |
| `forecast_archive_runs` | 55 | Forecast archive retrieval runs across configured Tamil Nadu reference points. |
| `forecast_verification_results` | 371 | 200 VOMM pairs / 25 distinct reports; 57 VOCB / 21; 56 VOMD / 23; 58 VOTR / 25. These are repeated forecast vintages against 94 distinct station reports, not 371 independent weather observations. No precipitation pairs exist. |
| `india_flood_inventory` | 6,876 | Historical events dated 1967-07-02 to 2023-09-12; 20 rows lack start dates and 0 events have both source latitude and longitude. |
| `model_comparison_runs` / `model_comparison_event_scores` | 0 / 0 | No flood-model experiment or event-level score exists. |
| `river_water_levels_raw` | 98,196 | Four stations, 2021-12-15 to 2026-11-12. All 98,196 rows carry a quality-review flag and have no discharge value; do not treat them as verified flow or danger thresholds. |
| `drainage_infrastructure` | 10,256 | Mapped geometry inventory, not verified capacity, condition, blockage or flow measurements. |
| `soilgrids_reference_samples` / `dfsi` | 0 / 0 | No source values are stored in either table; do not present catalogue entries as ingested evidence. |
| `modis_thermal_daily` / `modis_thermal_statistics` | 68 / 520 | Thermal daily rows run 2015-11-04 to 2015-12-31; all 68 lack both daily QC fields. Not a current QA-screened thermal series. |
| `modis_ndvi_pixels` / `modis_vegetation_16day` | 81 / 0 | The 81 pixels are all from 2015-11-01; this is a single-day historical sample, not current vegetation monitoring. |
| `modis_vegetation_summary_stats` | 1,228 | Spatial provenance remains unresolved; do not treat these summaries as validated local NDVI/EVI coverage. |
| `district_flooded_area` / `district_flood_impact` | 732 / 732 | District-level summaries, not geolocated event footprints or satellite-derived inundation polygons. |
| `cyclone_events` / `cyclone_track_points` | 1,861 / 62,910 | Historical best-track records; these are not current storm forecasts. |
| `global_hazard_events` | 1,121 | Global event archive; not a substitute for local official warning feeds. |
| `population_exposure_context` | 1,360 | Modelled population exposure context; not a direct population census or live occupancy measurement. |
| `weather_radar_frames` | 13 | Latest stored frame time is 2026-12-06 15:00 UTC and latest retrieval 15:04 UTC; stale at the 9 Dec review. |
| `dataset_ingestion_runs` | 4 | Audit now records success, skipped and failed outcomes. Latest run completed 2026-12-09 04:15 UTC and was a freshness-window skip, not a new data import. |
| `push_subscriptions` / push events / deliveries | 0 / 0 / 0 | No registered browser subscriptions or demonstrated end-to-end push deliveries. |

### Validation results — weather and flood must stay separate

**Weather verification has expanded to four fixed airport stations, but remains a pilot.** The later 9 December live SQL re-check contains 371 forecast-vintage/observation pairs linked to 94 distinct METAR observation IDs: VOMM has 200 pairs / 25 reports, VOCB 57 / 21, VOMD 56 / 23 and VOTR 58 / 25. Several forecast vintages are matched to the same station report, so 371 pairs are not 371 independent observations. No precipitation error values are recorded in any of the 371 pairs.

For the current stored pairs, forecast-minus-observation metrics are:

| Station | Temp bias °C | Temp MAE °C | Temp RMSE °C | Wind bias km/h | Wind MAE km/h | Wind RMSE km/h |
|---|---:|---:|---:|---:|---:|---:|
| VOMM · Chennai | -0.484 | 0.736 | 0.898 | -0.636 | 2.656 | 3.265 |
| VOCB · Coimbatore | -0.253 | 0.646 | 0.830 | 1.481 | 2.343 | 2.860 |
| VOMD · Madurai | -1.857 | 1.857 | 1.920 | 1.477 | 4.418 | 5.294 |
| VOTR · Tiruchirappalli | -1.236 | 1.243 | 1.366 | 0.712 | 2.938 | 4.150 |

These statistics were recalculated from all 371 currently stored matched pairs. They are descriptive pilot results for the stored matching procedure and repeated forecast vintages; they do not establish seasonal, regional or all-India forecast skill. No precipitation verification is calculated.

**Tamil Nadu station-network status — 9 Dec 2026.** METAR storage contains 37 VOMM, 34 VOCB, 31 VOMD and 34 VOTR reports. The latest stored reports at the check were 08:00 UTC for VOMM, VOCB and VOMD and 07:30 UTC for VOTR on 9 Dec. These are fixed airport observations, not neighbourhood coverage. NOAA GHCNh raw reports remain excluded from score calculations unless source-specific QC is satisfied.

**Flood prediction validation remains NOT EVALUATED.** The 6,876-event inventory currently has 0 verified coordinate pairs; there are 0 Model A/Model B comparison runs and 0 event-score rows. No flood accuracy, precision, recall, false-alarm rate, flood lead-time score or probability calibration may be claimed. Coordinates must come from source-backed event records or independently verified event polygons; district centroids must not be substituted for event locations.

### Security and public no-login architecture

- The privileged `public.forecastra_location_drainage_context` RPC is no longer executable by `PUBLIC`, `anon` or `authenticated`; only `service_role` can execute it.
- The privileged `public.forecastra_location_drainage_context` RPC can be executed only by `service_role`. The public browser now calls `forecastra-drainage-context`; that endpoint validates the GitHub Pages origin and publishable key, caps the request body, bounds latitude/longitude/radius, applies a durable edge-IP quota and keeps service-role access server-side. A Chennai smoke test returned HTTP 200 and 82 nearby inventory features.
- Public no-login Edge Function calls are protected with the publishable API key and appropriate origin rules. The audited source/AI/archive routes now use durable quotas where they can trigger expensive upstream reads or writes; the push scanner also requires its dedicated private cron secret. Local-development origins are retained only for the Google Routes function's explicit allowlist.
- Deployed protection updates cover Research AI, weather cross-check, Visual Crossing, historical catalogue/GISTEMP verification, forecast archive, NOAA station status/import, climate ingestion, drainage context, multi-hazard, cyclone, ocean, SACHET All-India/Tamil feeds, intelligence cache/hub, traffic routing and push actions. Body-size, coordinate, date-range and action checks remain in place where applicable.
- Supabase security/performance/health advisor returned no warning-level issues in the 9 Dec review; security, performance and health checks completed. Informational RLS-enabled/no-policy findings on internal tables are intentional; do not solve them by adding broad public read policies.
- Smoke checks on 8 Dec: historical catalogue HTTP 200; NASA GISTEMP source verification HTTP 200 (source reachable, not a new ingestion); NOAA validation status HTTP 200; intelligence status HTTP 200; Tamil SACHET HTTP 200; All-India SACHET HTTP 200; push public-key configuration HTTP 200; invalid Visual Crossing-source coordinates correctly rejected HTTP 400.
- The Forecast Validation Centre reads the current readiness endpoint and shows stored weather metrics, distinct observation counts and lead-time breakdowns. It keeps flood-model validation separate and lists blockers instead of showing blank charts or fabricated scores.
- Dataset Laboratory summaries are saved locally in the browser (up to 20 summaries). They are not uploaded to an account or shared with Supabase; this preserves the public no-login design.
- METAR verification is scheduled every 30 minutes. The NOAA GHCNh strict source-specific QC policy is unchanged.
- **Ingestion audit:** climate-ingestion Edge Function v31 routes importers through a common audit wrapper and records success, partial, failure and skipped outcomes. The live audit table contains 4 rows; the latest run on 9 Dec was a freshness-window skip for the marine model, while the 8 Dec NOAA OISST attempt failed before writing data. Older imports still lack a complete historical audit trail; future jobs must continue to populate it.
- **Push delivery remains unproven:** the settings endpoint returns its public VAPID configuration, but `push_subscriptions`, push events and deliveries are all zero. Browser permission and subscription registration are still required before notifications can be described as working end-to-end.

### Provider availability and retry policy

- **NOAA OISST remains unavailable in the current import path:** the explicit bounded retry again timed out on 8 Dec before saving any rows. The new ingestion audit captured the failure. Keep OISST isolated from the weekly all-source batch so one slow mirror cannot delay all other imports; no OISST coverage is claimed.
- **River observation quality clarification:** the 98,196 raw rows contain 98,196 unique `(station, observed_at_local)` pairs, so this audit found no duplicate station/timestamp rows. The flags do not mean that database rows are duplicates. They indicate that discharge is unavailable (57,929 rows), an unchanged level persisted across a 24-plus-read sequence (19,805 rows), or a level-equals-mean-sea-level review flag is present (20,462 rows, including records that also have a same-level-run flag). The latest stored reading is 12 Nov 2026. Treat these as station-level context with review flags, not a verified discharge or danger-level network.
- **Drainage inventory:** the 10,256 mapped line features all have geometries, but the current properties contain none of the checked hydraulic attributes (capacity, flow, condition, blockage, diameter or similar). It remains a mapped inventory, not a hydraulic model.
- **Official warning snapshot:** 132 SACHET bulletins are stored; 7 met the CAP Actual + future-expiry active rule and 125 were expired at the 9 Dec live check. This is feed coverage only, not evidence that no local hazard or warning exists.
- **Station-network coverage:** all four fixed airport METAR locations have stored report histories and verification pairs. Current verification comprises 285 forecast-vintage pairs across 75 distinct station reports; the sample remains small and pair rows are not independent.


- **SoilGrids:** no SoilGrids reference samples are stored in the live database. Recheck the official access path before retrying; a usable workflow still needs raster extraction, coordinate transformation, depth, units, product version and provenance before values can be added.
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


### 30 Dec 2026 live re-audit and interface correction

- The selected-location drainage SQL RPC returns its data under `drainage_inventory`, not at the JSON root. The previous page renderer read the wrong shape and consequently showed false zero/unavailable counts. The client now reads the nested object, uses the RPC's `total_in_radius`, `status_good`, `status_bad`, and `water_flow_yes/no` fields, and displays source width/depth by nearby segment.
- The UI checks `within_dataset_extent`; an out-of-extent location is not displayed as a zero-drain location.
- The UI displays the inventory import date separately from a field-survey date and labels `STATUS`, `WATER_FLOW`, width and depth as source GIS attributes. No current hydraulic capacity or field-verified blockage is claimed.
- The national flood inventory remains 6,876 dated IMD rows, 6,816 with district-list strings, no event coordinates and no event source IDs. Several records list multiple districts/states; no centroid coordinates have been assigned.
- The precipitation verification hold remains: 15,759 existing pairs / 2,135 observation IDs, zero precipitation pairs; no matching historic forecast vintage overlaps the stored GHCN-Daily precipitation period.
