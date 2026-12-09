# FORECASTRA — Live Data Quality and Performance Audit

Audit date: 9 December 2026  
Supabase project: `jmwvpdpefpwybmgrywnt`  
Repository head before this performance pass: `89fdadf438a628e5645d8194cc86370b351f7e51`

This audit uses live SQL aggregate queries and Supabase Edge Function logs. Counts describe stored records at review time. A row count is not a measure of scientific accuracy.

## Verified data coverage

| Dataset | Live audit result | Interpretation / action |
|---|---:|---|
| Chennai NASA POWER daily archive | 16,772 rows; one point; 1981-01-01 to 2026-12-02 | Gridded Chennai reference-point history, not a station network or India-wide coverage. |
| Historical climate archive | 290,799 rows across four dataset keys | NASA GISTEMP global anomaly: 1,762 monthly rows through 2026-10; NASA POWER Chennai daily: 171,467 variable-date rows to 2026-12-02; ERA5: 12,628 rows to 2026-11-30; ERA5-Land: 104,942 rows to 2026-11-30. Keep global anomaly distinct from local gridded daily series. |
| GHCN-Daily Madras Minambakkam | 44,285 rows; 1901-01-01 to 2025-08-24 | One station only and old at review date. Refresh through the current available archive. 366 rows have no populated temperature/precipitation field; 6 rows have quality flags. |
| AviationWeather.gov METAR | 135 rows across VOMM, VOCB, VOMD and VOTR in the live-observation query | Four fixed airport sites, not neighbourhood coverage. Latest report observed 2026-12-09 08:10 UTC. Only values actually reported by METAR are retained; precipitation is not inferred. |
| NOAA GHCNh raw reports | 493 rows | None met the configured source-specific QC acceptance rule for numeric forecast verification. Keep raw records for audit, not skill scoring. |
| Forecast verification | 277 forecast/observation pair rows | VOMM: 160 pairs / 20 distinct METAR observation times; VOCB: 41 / 17; VOMD: 39 / 18; VOTR: 37 / 19. Median match time: 0 minutes. Pairs reuse a smaller number of station reports; they are not 277 independent weather observations. Temperature and wind are present; precipitation pairs are absent. |
| Flood event inventory | 6,876 records; 0 source-coordinate pairs; date coverage 1967-07-02 to 2023-09-12; 20 missing start dates | Not suitable for event-point maps or point-level flood evaluation. Do not replace missing event coordinates with district centroids. |
| River water-level archive | 98,196 rows across 4 stations; latest stored observation 2026-11-12 23:00 | All rows carry a quality-review flag in the live audit. No validated discharge series is established. Show source values as context, not a flood danger threshold or live river network. |
| Drainage infrastructure | 10,256 mapped features | Geometry inventory only. Current properties do not prove capacity, condition, blockage, invert level, flow or hydraulic performance. |
| MODIS thermal | 68 daily rows; 2015-11-04 to 2015-12-31 | All rows are missing both daily QC fields in the current table. Keep out of current thermal-condition claims until re-ingested with QA. |
| MODIS NDVI pixels | 81 pixels; one date (2015-11-01), one tile and one product | Historical single-day sample, not current vegetation monitoring. |
| Official CAP alerts | 132 stored rows; 7 met the CAP Actual + future-expiry active rule; 125 expired | Show issuer, issue time, expiry and feed freshness. A failed/empty feed must never appear as an all-clear. |
| Global hazard event archive | 1,121 rows | Global event records are not a substitute for local official warning feeds. |
| Weather radar frames | 13 rows; last fetch 2026-12-06 15:04 UTC | Stale at review time. Mark stale until a new frame is fetched. |
| DFSI / SoilGrids sample tables | 0 / 0 rows | No usable observations in the live tables. A catalogue entry or file reference is not ingested data. |
| Ingestion audit | 4 rows; latest completion 2026-12-09 04:15 UTC | Audit history is sparse. Continue recording success, partial, skipped and failed outcomes for each import. |
| NOAA OISST | No rows; latest recorded attempt failed | ERDDAP mirror timed out. Do not substitute another sea-surface temperature product and label it OISST. |

## Verified slow paths from Edge Function logs

Reviewed 24-hour log window / deployed versions:

| Function | Requests | Average | P95 | Maximum | Finding |
|---|---:|---:|---:|---:|---|
| `forecastra-multihazard` v16 | 13 | 18.5 s | 47.8 s | 61.2 s | Six GDACS hazard classes and USGS were fetched sequentially. A slow source delayed later sources. |
| `forecastra-india-warnings` v7 | 334 | 7.3 s | 11.2 s | 18.6 s | RSS retrieval fans out to individual CAP links; repeated detail fetches added avoidable upstream work. |
| `forecastra-open-climate-ingest` v30 | 3 | 33.9 s | 85.6 s | 94.7 s | NOAA OISST ERDDAP read approached the Edge Function execution ceiling and returned HTTP 502. |
| `forecastra-intelligence-hub` v11 | 19 | 0.43 s | 2.1 s | 3.0 s | Database status/context calls were comparatively fast; optional Overpass lookup had a 15-second deadline. |

## Improvements included in this pass

1. Multi-hazard providers are called concurrently with an 8-second per-source timeout.
2. When a global event source fails, FORECASTRA can use that source's previously stored events for the requested period. These are labelled cached snapshots with a last-seen time and are not re-saved as newly observed.
3. USGS historical queries now use the requested date range instead of always querying the current-month feed.
4. SACHET CAP XML fetched within the last 10 minutes is reused; older or missing details use the existing ETag refresh and stale-fallback path. Provenance distinguishes fresh fetch, warm cache and stale fallback.
5. NOAA OISST metadata and data requests now have a 12-second source-specific deadline. OISST remains isolated from other imports and unavailable until the provider returns valid records.
6. The Overpass infrastructure lookup has an 8-second network deadline and shorter query-side timeout. Database-backed waterway context can still be returned if the map provider is unavailable.
7. The Overview can display a recent saved forecast while refreshing. Elevation is a background enrichment and no longer gates weather rendering.
8. The Intelligence Hub status response now carries live data-quality counts and latest timestamps for key observation, warning, satellite, archive and ingestion groups.

## Scientific limitations that must remain visible

- Flood-model accuracy remains not evaluated until independently geolocated event labels and held-out predictions exist. Current flood inventory coordinate coverage is zero.
- Weather skill claims must account for repeated forecast vintages against a much smaller count of independent station observation times.
- River level rows with source review flags must not be converted into discharge or flood-danger thresholds.
- A single-date NDVI sample and 2015 QC-incomplete thermal data are not current satellite monitoring.
- Empty DFSI and SoilGrids tables and unavailable OISST remain explicit gaps. No synthetic or copied substitute records have been added.

## Next evidence-building priorities

1. Refresh NOAA GHCN-Daily through its current available archive and accept only values passing documented source QC.
2. Obtain a source-audited, independently geolocated flood-event dataset or event polygons; preserve source identifiers and coordinate uncertainty.
3. Re-ingest satellite scenes with acquisition date, product version, pixel geolocation and QA bits; exclude invalid pixels.
4. Restore OISST only after the independent ERDDAP endpoint passes short metadata and data smoke tests.
5. Expand weather verification across independent report times and seasons. Add precipitation scoring only when trustworthy observed precipitation references exist.
