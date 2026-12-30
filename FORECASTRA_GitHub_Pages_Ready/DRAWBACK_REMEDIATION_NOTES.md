# FORECASTRA — Drawback Remediation Notes

Review date: 30 December 2026  
Repository: `muhamadroshan07-coder/FORECASTRA`

This note distinguishes code that already exists from limitations that remain. A source file or configured endpoint is not proof of a successful live request, complete data coverage or scientific validation.

## 1. Research AI discoverability and cross-module reasoning

**Correction:** Research AI already has a dedicated workspace, chat history, prompt examples and a server-side Groq → OpenRouter routing path. The former description that the assistant was simply "not prominent" was incomplete.

**Changes in this commit:** The Overview now has a prominent Research AI entry point. The first-run sidebar defaults to essential pages, while specialist research pages remain available through a toggle. Research AI now requests relevant flood-inventory, river, infrastructure, cyclone, multi-hazard, ocean/tsunami, air-quality, traffic, historical-weather and source-registry evidence when the question calls for it. Results are cached briefly and labelled by retrieval state.

**Remaining limitation:** The assistant only receives values returned by successful source requests or modules already loaded in the session. It must report a module as unavailable or not loaded rather than inventing data.

## 2. Weather-provider redundancy

**Correction:** WeatherAPI and OpenWeather cross-check functions already exist. They provide optional current-condition comparisons; they are not automatic forecast failover providers. Open-Meteo remains the primary forecast source.

**Remaining limitation:** Different providers may use different observation, interpolation and model methods. A current-condition cross-check cannot replace an hourly/daily forecast or prove forecast accuracy. Provider credentials and successful responses must be checked at runtime.

## 3. Historical weather analytics

**Correction:** The Visual Crossing Edge Function and browser integration already exist. The integration requires the server-side `VISUAL_CROSSING_KEY` secret and supports recent daily history requests.

**Changes in this commit:** Research AI can request a recent Visual Crossing history series when a question explicitly asks for historical weather or the past 30 days.

**Remaining limitation:** Recent daily history is not a long-term climate normal, a homogeneous station record or a forecast-verification dataset. The app must show unavailable when the secret/provider is not configured or the call fails.

## 4. Public AI security and abuse resistance

**Correction:** Public no-login access already has server-side provider keys, origin checks, request-size limits and a durable per-network rate limit. The public publishable key is not user authentication, and browser Origin checks do not stop non-browser clients from making requests.

**Remaining limitation:** No-login public access cannot guarantee protection against distributed abuse or all cost spikes. Keep the durable quota, monitor usage, and configure provider-side spending limits and alerts. Never move provider credentials into browser files.

## 5. User experience complexity

**30 December interface correction:** First-time visitors now see exactly five primary destinations — Home, Forecast, Hazards, Explore and Research AI. The remaining specialist and account routes are retained inside one collapsed **All modules** disclosure; no routes were deleted. The old supplemental 360° script that added worldwide provider shortcuts is no longer loaded, preserving the India-only public imagery path. Research AI remains directly accessible from the primary navigation.

**Remaining limitation:** The specialist screens still contain technical terms. Each should continue to add plain-language explanations, units, provenance and clear "not available" states.

## 6. Reliability and scientific verification

**Correction:** A live endpoint, a stored row count or a successful deployment is not a scientific accuracy result.

The latest readiness snapshot in the repository (8 December 2026) reports:
- Weather verification is a pilot: 24 Chennai Airport forecast-vintage comparisons but only 3 distinct METAR observation times. This is not broad India-wide forecast validation.
- Flood prediction validation remains **NOT EVALUATED**: 6,876 historical flood inventory rows, zero verified event-coordinate pairs, and zero Model A/Model B comparison runs or event-level score rows.
- River-level records contain quality-review flags and do not provide discharge values.
- Mapped drainage features do not establish hydraulic capacity, condition or blockage.

**Changes in this commit:** A GitHub Actions integrity workflow checks browser JavaScript syntax and verifies that the main integration/security/scientific guardrails remain present.

**Remaining limitation:** Static integrity tests do not replace live API smoke tests, independent station matching, event geolocation, held-out evaluation, calibration or field validation. Do not claim a validated flood probability until the required event-level experiment exists.

## Recommended order of further scientific work

1. Build a source-audited, independently geolocated flood-event evaluation set. Keep location, event date, observation source and uncertainty traceable.
2. Run pre-registered Model A / Model B comparisons on held-out events, then report precision, recall, false-alarm rate, lead time and calibration only when supported.
3. Expand weather verification across stations, variables, lead times and seasons. Keep forecast vintages separate from observations.
4. Continue improving module-specific plain-language explanations and provider health reporting.

## 7. Live re-audit and repairs — 30 December 2026

### Implemented in ux-redesign

- Simplified primary navigation to five plain-language destinations and retained the other modules under a collapsed All modules disclosure. Student Plus module tags remain explicit.
- Removed the legacy supplemental 360° provider script from the live HTML. The app's public imagery search remains restricted to its India-filtered Panoramax index and India location gate; the retired script is no longer allowed to add global provider shortcuts or unverified panorama candidates.
- Fixed the uploaded-weather-report AI flow. The prompt is now declared before it is used, extracted document text is included in the AI context with a bounded size, and the document is identified as user-uploaded without implying publisher or current-validity verification.
- Added regression tests for the five-item navigation, hidden legacy 360 script, Plus-tier route tags and report-AI prompt/text handling.
- Updated the source registry: CHIRPS v2 is superseded by a new CHIRPS v3 record; SoilGrids now records the paused REST API and the WCS/WebDAV alternatives; NRSC/Bhuvan National Hydrology Project is catalogued as portal-access-only. These sources remain registered, not ingested.
- GitHub Pages workflow #1466 completed successfully on ux-redesign; JavaScript/integrity checks and the live Chennai Neon archive smoke test passed.

### Current blockers — do not hide or fabricate

- 6,876 historic flood inventory events still have zero verified source coordinate pairs; model comparison remains empty (0 runs / 0 event-score rows).
- 10,256 drainage geometries do not include verified hydraulic capacity, condition, blockage or flow measurements.
- Forecast verification has 15,751 matched pairs but only 2,134 distinct observation IDs and zero precipitation pairs. This is not a precipitation skill score or all-India accuracy claim.
- CHIRPS v3 is registered but no project records have been ingested. SoilGrids has zero samples; its REST API is paused and WCS raster sampling remains to be built. NRSC/Bhuvan has no imported rows or verified programmatic API; its spatial flood-forecast coverage is basin-specific (Godavari/Tapi), not Tamil Nadu.
- MODIS vegetation time-series table and DFSI table remain empty; 81 NDVI pixels are from one historical date, not a current trend.
- NOAA OISST failed before inserting rows; source-specific bounded retry is still needed.
- Browser push delivery is not proven until a real opt-in subscription and successful test delivery are recorded.
- A scoped security-advisor warning remains on the authenticated-only Student Plus entitlement helper. The inspected owner-scoped RPC and RLS policies were not broadened; continue periodic review.

### Next engineering sequence

1. Assemble a source-backed geospatial flood-event evaluation set; preserve location uncertainty and event-date provenance.
2. Run a pre-registered and held-out comparison of the rainfall/elevation/drainage baseline against the enhanced model only after event locations, rainfall coverage and outcome labels have been verified.
3. Build CHIRPS v3 raster clipping/sampling with preliminary/final and rnl/sat variants stored separately; then match with gauges at compatible times.
4. Implement SoilGrids WCS spatial subsets with CRS, depth, units and QC provenance; keep soil-derived infiltration estimates explicitly modelled and locally calibrated.
5. Add current, independently sourced drainage-condition/capacity observations before claiming hydraulic capability.
6. Establish precipitation forecast verification, complete push subscription/delivery testing, and keep each source's freshness status visible in the interface.

## 8. Alert coverage and ingestion follow-up — 30 December 2026

- Confirmed that official bulletin screens already read the dedicated `official_alerts` table, not the empty generic `alerts` table. The app now displays latest stored `ingested_at`, a freshness label, the number of current CAP Actual / active / non-expired records, and the distinct area labels supplied in those bulletins. It warns that these names do not form a complete map and that missing labels are not an all-clear.
- Latest live SACHET query: 1,246 total rows, 28 current active CAP Actual records, 21 distinct affected-area strings; latest stored ingestion 2026-12-30 07:50:06 UTC.
- Disabled the old SoilGrids browser import control that called an unsupported public action and attempted the paused REST API. No SoilGrids rows were added. The next implementation must use ISRIC WCS / GeoTIFF extraction, not the paused REST API.
- Rebuilt NOAA OISST ingestion around bounded monthly `oisst_rclone` queries, up to three concurrent month requests, source-published time_coverage_end and partial-month preservation. Active Supabase Edge Function v38 contains this design. The seven-day NOAA source test succeeded, but the annual import timed out before the monthly implementation was deployed; an earlier invalid NCEI ID attempt returned HTTP 404. Both attempts inserted 0 rows.
- The monthly retry has not yet been verified against the database because the two failed public ingestion tests consumed the Edge Function's configured two-request quota for the per-IP window. Do not label OISST ingested until the quota resets, a monthly run completes, and database rows plus audit counts are verified.
- Updated regression checks for bounded monthly OISST behaviour. GitHub Pages workflow #1486 passed frontend validation, live Neon archive smoke test and Pages deployment.


## 30 December 2026 — live data audit and drainage renderer defect

A live read-only Supabase audit identified a UI mapping defect in the selected-location drainage panel. `forecastra_location_drainage_context` returns a top-level `drainage_inventory` object containing `total_in_radius`, `status_good`, `status_bad`, `water_flow_yes`, `water_flow_no`, `within_dataset_extent`, `latest_import_at`, and `sample_features`. The previous renderer expected flattened fields (`feature_count`, `status_not_good`, `obstacle_flagged`) and top-level `sample_features`, which do not exist in that response. It could therefore show misleading zero counts even with nearby source records. The client renderer now reads the nested contract, displays source-reported drain type, width and depth, status and flow attributes, and checks the dataset extent before presenting counts. The import timestamp is not labelled as a survey date.

The drainage archive has 10,256 geometries and source attributes on all rows. 9,429 carry `STATUS=Good`, 824 `STATUS=Bad`, 3 carry another status value; all have numeric source dimensions; 1,892 have a non-empty `OBSTACLES` attribute. These attributes were imported on 14 Nov 2026. No construction/survey date or measured hydraulic capacity is available. Source attributes must not be presented as current inspections or verified hydraulic performance.

The latest precipitation audit found 15,759 existing forecast-verification pairs (2,135 unique observation IDs), all with temperature error and wind error but zero precipitation error. The stored 36,948 GHCN-Daily precipitation rows for Madras Minambakkam end on 24 Aug 2025, whereas the archived forecasts begin 5 Dec 2026. No forecast/observation date overlap exists. No precipitation score was fabricated. The 6,876 IMD flood inventory still has zero source-backed coordinate pairs and zero event source IDs; 6,816 rows have district lists, but multiple districts/states in one row do not define one location. The model-comparison tables remain empty until a validated, held-out event dataset exists.

CHIRPS v3, SoilGrids WCS, MODIS vegetation pixel time-series, DFSI, and NOAA OISST remain un-ingested or unverified; source catalogue entries and deployed importer code are not counted as stored observations. The NOAA OISST v38 monthly importer remains subject to the configured per-IP request limit; do not bypass that limit.
