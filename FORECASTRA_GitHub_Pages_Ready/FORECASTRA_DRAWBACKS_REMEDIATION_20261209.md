# FORECASTRA — verified drawback remediation
**Review date:** 9 December 2026  
**Scope:** Public GitHub main branch, live Supabase database, and the six-drawback review.  
**Purpose:** Separate completed code fixes from improvements that require new verified evidence, private provider configuration, or user testing.

## Executive status

The graphs had a frontend visibility defect: chart canvases were marked hidden when the SVG fallback was drawn, but stylesheet rules forced those canvases back to `display:block`. This could leave a blank canvas occupying the chart panel and obscure the fallback. The chart renderer now explicitly hides fallback/empty canvases, restores normal display when Chart.js succeeds, allows Research AI inline graphs to use the same SVG fallback, and draws a dot for a single valid sample. Cache-busting versions were also updated.

The code fix has been committed. The integrity workflow passed. The Pages deployment was still pending at the time of this review, and a live browser graph smoke test has not yet been completed. Do not claim that the live website has already passed that test.

## Latest database cross-check

A late 9 December read-only SQL check returned:

| Check | Current value |
|---|---:|
| Stored forecast predictions | 2,640 |
| Forecast archive runs | 55 |
| Forecast / observation match rows | 371 |
| Distinct METAR observation IDs in those matches | 94 |
| India historical flood inventory records | 6,876 |
| Flood inventory records with both latitude and longitude | 0 |
| Flood model comparison runs | 0 |
| Flood event-score rows | 0 |
| Historical weather rows | 16,772 |
| Historical climate observation rows | 290,799 |

The 371 forecast matches are repeated forecast vintages against 94 actual airport observations, not 371 independent observations. The four fixed-station breakdown is: Chennai VOMM 200 matches / 25 observations; Coimbatore VOCB 57 / 21; Madurai VOMD 56 / 23; Tiruchirappalli VOTR 58 / 25. No precipitation error values exist in any of these 371 pairs.

### Recalculated weather pilot metrics

Forecast-minus-observation metrics recalculated across the currently stored match rows:

| Station | Temperature bias °C | Temperature MAE °C | Temperature RMSE °C | Wind bias km/h | Wind MAE km/h | Wind RMSE km/h |
|---|---:|---:|---:|---:|---:|---:|
| Chennai · VOMM | -0.484 | 0.736 | 0.898 | -0.636 | 2.656 | 3.265 |
| Coimbatore · VOCB | -0.253 | 0.646 | 0.830 | 1.481 | 2.343 | 2.860 |
| Madurai · VOMD | -1.857 | 1.857 | 1.920 | 1.477 | 4.418 | 5.294 |
| Tiruchirappalli · VOTR | -1.236 | 1.243 | 1.366 | 0.712 | 2.938 | 4.150 |

These are descriptive pilot statistics. They do not establish all-season, neighbourhood, state-wide or national forecast skill. Rainfall verification remains unavailable.

## The six drawbacks — verified status

### 1. Flood screening is not a validated flood-prediction model
**Status: NOT RESOLVED — scientifically blocked by missing validation evidence.**

The current live database still has 6,876 flood inventory rows but zero source-verified coordinate pairs, zero model comparison runs and zero event-level scores. The rainfall-led score must remain labelled **preliminary rainfall-driven flood screening**. It must not be presented as flood probability, calibrated prediction, depth, street-level inundation or an operational warning.

**What is needed:** source-traceable event locations or independently verified flood polygons, a clear event/target definition, independent holdout events, and an evaluation report including false alarms, missed events, lead time and calibration where measurable. Do not fill missing locations with district centroids or fabricate event records.

### 2. Weather forecast verification is still a pilot
**Status: IMPROVED, BUT NOT RESOLVED.**

The database now contains 371 match rows across four fixed airport stations, linked to 94 distinct METAR observation IDs. There are no precipitation-scoring pairs. The latest station metrics are recorded above and in the readiness file. Repeated forecast vintages matched to the same observation must not be counted as independent observations.

**What is needed:** a longer multi-season sample, additional quality-controlled reference stations, independent time-based evaluation, and separate rainfall verification using suitable rain-gauge references.

### 3. Weather-source redundancy and historical coverage are incomplete
**Status: PARTIALLY IMPLEMENTED; provider coverage remains limited.**

Open-Meteo is the primary selected-location forecast source. WeatherAPI and OpenWeather are current-condition cross-checks, not automatic forecast failover. Visual Crossing has a frontend call and a Supabase Edge Function, but the private `VISUAL_CROSSING_KEY` and successful live history retrieval cannot be confirmed from public repository code. The NOAA OISST import currently has no stored rows; GPM IMERG is not ingested; direct IMD/CWC/INCOIS ingestion is not configured. Older MODIS samples have quality-control or spatial-provenance limitations.

**What is needed:** verify each provider at runtime and label its state precisely (configured, reachable, data retrieved, quality checked, or unavailable). Implement true forecast failover only after a compatible provider, units, timestamps and error behaviour have been tested. Keep catalogued-only products separate from ingested datasets.

### 4. Research AI does not yet retrieve every module on every question
**Status: PARTIALLY IMPLEMENTED — materially better than the original criticism.**

Research AI already has a question-aware cross-module evidence builder. It can request relevant flood inventory, river, infrastructure, cyclone, global hazard, ocean/tsunami, Visual Crossing, air-quality, traffic and dataset-registry evidence, while also providing selected-location weather and currently loaded module context. It returns which evidence was queried and which modules were merely loaded.

This is selective on-demand retrieval, not proof that every dataset and every page is fully connected on every turn. Querying every module for every question would add unnecessary latency and cost.

**What is needed:** continue adding module adapters where they add relevant evidence; show a user-visible evidence-used summary and the retrieval timestamp, source, coverage and quality limits. Clearly identify modules that were not queried or are unavailable.

### 5. The interface can be complex for first-time users
**Status: PARTIALLY ADDRESSED; user testing is still required.**

The app already has a **Use simple navigation** option and a top-bar **Ask Research AI** entry point on every page. Specialist research tools remain available. The existence of these controls does not prove that first-time users can complete common tasks easily.

**What is needed:** run short task-based tests with first-time users, measure whether they can find weather, flood and cyclone information, and simplify labels/workflows where the tests show difficulty. Do not remove useful advanced tools solely to make the menu shorter.

### 6. Public no-login access has residual abuse and cost risk
**Status: BASIC SAFEGUARDS IMPLEMENTED; RESIDUAL RISK REMAINS.**

The AI Edge Function checks the allowed website origin and publishable API key, applies a durable limit of 12 requests per IP/network per hour, rejects request bodies over 48 KB, and keeps Groq/OpenRouter provider credentials in server-side secrets. This is meaningful protection, but it is not user authentication or a guarantee against abuse. Shared networks can affect legitimate users; changing networks can reduce the effectiveness of IP-based controls.

**What is needed:** provider-side spending limits and alerts, a daily budget cap, concurrency controls, abuse monitoring and a tested emergency disable procedure. The public repository cannot confirm provider-account billing controls. Keep provider secrets out of browser code and preserve the intended no-login experience.

## Code and deployment notes

- Graph rendering fix: `docs/app.js` and `docs/styles.css`.
- Updated cache-busting versions: `docs/index.html`.
- Latest readiness counts and recalculated pilot metrics: `DATA_SOURCE_READINESS.md`.
- The GitHub integrity workflow passed for the readiness-update commit. The GitHub Pages deployment was pending at the last status check.
- A live browser smoke test of Overview, Weather, Climate Analytics, Historical Explorer, and Research AI is still required after Pages finishes deploying.

## Honest project positioning

FORECASTRA is a multi-module environmental intelligence and research prototype that connects selected-location forecasts, historical environmental archives, selected official warning records, geospatial context and AI-assisted evidence exploration. It provides preliminary hazard screening and research support. Weather verification is a limited airport-station pilot; flood-model performance has not been evaluated. It is not an official emergency warning service.

No synthetic observations, fabricated flood coordinates or unsupported accuracy claims were added to address these limitations.
