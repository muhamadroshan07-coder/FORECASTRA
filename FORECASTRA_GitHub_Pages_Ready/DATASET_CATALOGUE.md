# FORECASTRA — Categorised Environmental Dataset Catalogue

Last verified: **30 December 2026**

## Verified update — 30 December 2026

The live Supabase registry now contains **51 source records across 15 topic categories**. The updated counts are:

| Registry measure | Live result |
|---|---:|
| Registered source records | 51 |
| Topic categories | 15 |
| Rows marked available | 17 |
| Records with an available/in-archive or integrated integration_status | 16 |
| Records whose integration state is authentication-related | 12 |

A status of available in the source registry is not an assurance of recent data or local completeness. The 30 December update adds a new CHIRPS v3 product record and corrects the SoilGrids access method; both remain **not ingested**.

### CHIRPS transition

- chirps-v2-daily-rainfall is marked superseded_by_chirps_v3; no CHIRPS v2 time series is stored.
- chirps-v3-daily-rainfall is registered with the UCSB CHC product metadata, CC BY 4.0 citation, preliminary/final release distinction, and both daily methods (rnl / ERA5 and sat / IMERG Late V07).
- CHIRPS v3 daily values distribute a pentadal total over days using the chosen timing input. Keep the source variant explicit; the two daily products do not represent independent daily station observations.
- **Stored CHIRPS v3 records: 0.** A basin/city raster extraction pipeline, product-versioned file manifest, QC handling and point/polygon sampling remain to be implemented.

### SoilGrids access correction

- ISRIC's SoilGrids REST API v2.0 is officially paused. The old REST importer must remain disabled and must not be described as an operational ingestion pipeline.
- The catalogue now points to the official WCS spatial-subset service and WebDAV bulk raster access.
- **Stored SoilGrids samples: 0.** A WCS GetCapabilities / DescribeCoverage / GetCoverage workflow, coordinate/CRS validation, GeoTIFF sampling, depth/unit mapping and provenance checks remain outstanding.
- SoilGrids outputs are modelled 250 m predictions, not field or laboratory soil samples; hydraulic parameterisation requires separate validation.

Official references: https://www.chc.ucsb.edu/data/chirps3 ; https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_02.html ; https://docs.isric.org/globaldata/soilgrids/wcs.html.

### NRSC / Bhuvan National Hydrology Project

- Added the official Bhuvan-NHP hydrology portfolio as a catalogued source. NRSC lists country-scale runoff, evapotranspiration and soil-moisture products, plus spatial flood early-warning products for the Godavari and Tapi basins.
- The Bhuvan portal describes visualization, query and download access; FORECASTRA has not verified a programmatic API, bulk-use terms or actual file retrieval.
- **FORECASTRA records ingested: 0.** Keep the Godavari/Tapi flood-forecast geography separate from national-scale hydrology products; do not imply Tamil Nadu basin coverage.
- Official portal: https://bhuvan.nrsc.gov.in/nhp/about-portal.

## Purpose

This catalogue records each environmental, climate, hydrology, ocean, earth-observation, hazard, infrastructure and warning source considered by FORECASTRA. It is designed to make the project auditable for research review: every entry separates the source's product coverage from the data actually stored by the project.

**Important status distinction**

- **In archive / integrated** means a current FORECASTRA table or live app/API path is confirmed.
- **Catalogue only / registered** means the source, product, access method and intended use are recorded, but rows have not been imported.
- **Credentials / permission required** means a provider account, API key, licence acceptance or authorised access is needed.
- **Processing required** means raw rasters, vectors, model outputs or event records still need extraction, geographic clipping, unit harmonisation, quality screening or validation.

A source listed in this file is not automatically ingested, locally complete, or suitable for every analysis. Do not use row count as a substitute for evidence quality.

## Current registry snapshot

Supabase historical_dataset_catalog contains **50 source records across 15 topic categories** as of 30 December 2026. The dated update above is authoritative for the current registry counts.

| Registry measure | Verified count |
|---|---:|
| Registered source records | 50 |
| Scientific topic categories | 15 |
| Catalogue status marked available | 17 |
| Records with authentication-related integration states | 12 |
| Records with an available/in-archive or integrated integration_status | 16 |

These counts describe catalogue and integration status; they are not counts of complete national datasets. The Data Laboratory loads the registry directly from Supabase and supports topic and integration-state filters.

## Topic classification

| Topic category | Registered sources |
|---|---:|
| Air Quality | 2 |
| Climate Change & Extremes | 1 |
| Cyclones & Severe Weather | 1 |
| Drought & Soil Moisture | 2 |
| Earth Observation | 3 |
| Earthquakes & Volcanoes | 1 |
| Floods & Hydrology | 13 |
| Geospatial & Reference Data | 1 |
| Heat & Climate Extremes | 2 |
| Landslides & Geohazards | 1 |
| Oceans & Coastal Hazards | 6 |
| Official Warnings | 4 |
| Population & Exposure | 1 |
| Weather & Climate | 8 |
| Wildfire & Thermal | 2 |

## Newly added source coverage

The expanded registry adds sources and products that broaden research beyond weather charts:

| Research area | Newly registered dataset / source | Intended use | Integration state |
|---|---|---|---|
| Population exposure | WorldPop Global2 R2025A | Radial population exposure around reference centres | **1,280 rows ingested** |
| Rainfall / drought | CHIRPS v2.0 daily precipitation | 0.05° satellite/station-blended rainfall since 1981 | Catalogue only; raster / time-series extraction required |
| Gauge rainfall analysis | GPCC V2025 / monitoring products | Global monthly and daily precipitation analyses with product-specific grids and periods | Catalogue only; product-specific extraction required |
| Flood validation | Global Flood Database v1 (MODIS) | 913 mapped events (2000–2018), 250 m extents and duration layers | Earth Engine access / raster processing required |
| Landslides | NASA Global Landslide Catalog | Reported event inventory and trigger context | Catalogue only; one-time export / reporting bias |
| Surface water | JRC Global Surface Water | Long-term occurrence, seasonality and water transitions | Catalogue only; raster extraction required |
| Land cover | ESA WorldCover 2020 / 2021 | Built-up, vegetation, wetland and water context | Catalogue only; raster clipping required |
| Soil properties | ISRIC SoilGrids v2.0 | Texture, bulk density, pH, carbon and water-retention proxies | Table + importer deployed; **0 records confirmed yet** |
| Catchments / rivers | HydroSHEDS / HydroBASINS / HydroRIVERS | Catchment boundaries, flow direction and river network context | Catalogue only; GIS processing required |
| Terrain | Copernicus DEM GLO-90 | Regional terrain and elevation context | Catalogue only; hydrologic conditioning required |
| Coastal terrain | GEBCO_2026 | Regional bathymetry / topography | Catalogue only; not street-scale |
| River forecasts | Copernicus GloFAS forecast and historical products | Modelled river discharge and runoff context | Product access required; not locally calibrated |
| Wildfire | NASA FIRMS | Active-fire / thermal-anomaly detections | MAP_KEY required |
| Burned area | MODIS MCD64A1 | Historical burned-area mapping | Earthdata access / raster processing required |
| Heat | MODIS MOD11A2 / MYD11A2 | 8-day land-surface-temperature composites | Earthdata access / QC processing required |
| Soil wetness | NASA SMAP and GLDAS | Satellite/model soil-moisture and runoff context | Earthdata access required |
| Future climate | NASA NEX-GDDP-CMIP6 | Multi-model historical and SSP scenario projections | Catalogue only; model/scenario processing required |
| Official weather | IMD official API and warning products | District warnings, nowcasts, rainfall and related products | Official portal catalogued; authorised API access not configured |
| Official river warnings | CWC flood forecasts / advisories | Station/reach-specific river warnings | Official portal catalogued; structured ingestion not connected |
| Official ocean warnings | INCOIS | Tsunami / coastal-ocean bulletins | Official portal catalogued; direct bulletin ingestion not connected |
| Earthquakes | USGS ComCat | Global earthquake event catalogue | Existing GDACS / USGS archive |
| Multi-hazard | GDACS | Global hazard event and alert context | Existing archive |
| Infrastructure | OpenStreetMap | Roads, bridges, waterways, drainage and land-use context | Existing OSM-derived context tables; not field inspection |
| Air quality | Open-Meteo / CAMS global | Modelled hourly pollutant fields | Live API path; no persistent historical archive |

## Confirmed archived data volumes

The following are exact row counts queried from the current Supabase project on 6 December 2026. They are table counts, not deduplicated people, independent events, or fully valid measurements.

| Table / dataset | Current rows | Coverage / notes |
|---|---:|---|
| `historical_weather` | 16,772 | NASA POWER daily Chennai reference-grid weather, 1981-01-01 to 2026-12-02 |
| `historical_climate_observations` | 290,799 | Mixed variable rows from four separate products; see breakdown below |
| `ghcnd_daily_observations` | 44,285 | NOAA GHCN-Daily · MADRAS MINAMBAKKAM station IN020040900; quality flags retained |
| `river_water_levels_raw` | 98,196 | Tamil Nadu raw station water-level records; source flags and time limitations retained |
| `drainage_infrastructure` | 10,256 | Mapped drainage features; not measured capacity or live inspections |
| `india_flood_inventory` | 6,876 | Event inventory; **0 rows have both latitude and longitude** |
| `global_hazard_events` | 525 | GDACS / USGS archived event records; feed checks and source freshness remain important |
| `cyclone_track_points` | 62,910 | NOAA IBTrACS track points, multi-agency best-track archive |
| `psmsl_observations` | 1,307 | 1,295 identified Chennai PSMSL station 205 rows plus 12 unverified legacy rows; use only station 205 for local analysis |
| `weather_radar_frames` | 13 | RainViewer past-frame metadata; image tiles remain externally hosted |
| `forecast_predictions` | 480 | Stored forecast values; not independent validation |
| `forecast_archive_runs` | 10 | Forecast vintages |
| `forecast_verification_results` | 0 | No accepted verification pairs yet |
| `ensemble_forecast_runs` | 3 | ECMWF IFS Ensemble (50 members), NCEP GEFS (30), DWD ICON Global EPS (39); each contains 48 hourly summary points |
| `marine_model_observations` | 2,016 | Open-Meteo marine model recent archive and forecast; not buoy observations |
| `modis_vegetation_summary_stats` | 1,228 | Imported summary statistics with unresolved spatial provenance; **not to be presented as Chennai-local** |
| `population_exposure_context` | **1,280** | WorldPop annual population rings, 20 Tamil Nadu reference centres, 2015–2030 |
| `soilgrids_reference_samples` | **0** | Schema and importer are deployed; first import not yet confirmed |

### What is inside the 290,799 historical climate rows?

| Dataset key | Rows | Variables | Time coverage |
|---|---:|---:|---|
| `nasa-power-chennai-extended-daily` | 171,467 | 13 | 1981-01-01 to 2026-12-02 |
| `open-meteo-era5-land-chennai-daily` | 104,942 | 8 | 1991-01-01 to 2026-11-30 |
| `open-meteo-era5-chennai-daily` | 12,628 | 5 | 2020-01-01 to 2026-11-30 |
| `nasa-gistemp-v4` | 1,762 | 1 | 1880-01-01 to 2026-10-01 |

These are not one homogeneous time series. NASA POWER and ERA5 / ERA5-Land are gridded or model-derived products, NOAA GHCN-Daily is a station observation series, and GISTEMP is a global land-ocean temperature anomaly index. Preserve dataset key, source variable, spatial support, unit and time standard when comparing them.

## Additional rainfall and historical flood-reference products

- **CHIRPS v2.0:** daily 0.05° rainfall blends satellite infrared information with station observations. The current Google Earth Engine catalogue reports 1981-01-01 to 2026-09-30 availability; preserve product version and exact archive end date when extracting. This is a gridded estimate, not a point rain-gauge observation. <https://developers.google.com/earth-engine/datasets/catalog/UCSB-CHG_CHIRPS_DAILY>
- **GPCC:** the registry includes the Full Data V2025 monthly product, near-current Monitoring product and First Guess products. The product versions use different station populations, grid resolutions and latency; they must be separate series rather than merged. <https://www.psl.noaa.gov/data/gridded/data.gpcc.html>
- **Global Flood Database v1:** 913 MODIS-mapped flood events for 2000–2018, with maximum flood extent, inundation duration, permanent-water and cloud-observation quality bands at 250 m. It is an event subset, not a complete flood catalogue. The Earth Engine product is catalogued but no regional raster has been imported into FORECASTRA yet. <https://developers.google.com/earth-engine/datasets/catalog/GLOBAL_FLOOD_DB_MODIS_EVENTS_V1>

## WorldPop population exposure archive — first successful import

The WorldPop Global2 R2025A public catchment API was successfully queried for 20 Tamil Nadu reference-city centres and 16 annual products (2015–2030). Four distance bands were stored at each centre: 0–1 km, 1–3 km, 3–5 km and 5–10 km.

| Measure | Verified result |
|---|---:|
| Stored ring records | **1,280** |
| Reference centres | 20 |
| Years | 16 (2015–2030) |
| Radial bands per centre/year | 4 |
| 2015–2026 estimate rows | 960 |
| 2027–2030 projection rows | 320 |
| Failed years / missing points / missing rings | 0 / 0 / 0 |

The ingestion audit row confirms success and 1,280 upserts. Values are 100 m modelled population-grid aggregates around approximate city-centre coordinates. A 10 km radial ring is **not** an administrative city or district total. Projection years remain separate from estimates. No person-level records are stored.

Source: [WorldPop API v3](https://api.worldpop.org/v3/about) and [WorldPop Global2 R2025A](https://www.worldpop.org/). Licence recorded as CC BY 4.0. DOI: 10.5258/SOTON/WP00839.

## SoilGrids pipeline status

A dedicated archive table and importer are deployed for ISRIC SoilGrids v2.0. The first reference-point request set is configured for five named Tamil Nadu locations, 13 soil property codes, six depth intervals and up to three reported statistics (median, mean and uncertainty). The importer spaces API requests by at least 15 seconds to respect the service's public rate limit.

**Current confirmed row count: zero.** The request has not appeared in the Edge Function logs or ingestion-audit table, so no imported soil rows are claimed yet. The Data Laboratory includes an Import / refresh action. SoilGrids values, when acquired, are model predictions at roughly 250 m, not soil-probe or laboratory measurements.

Source: [ISRIC SoilGrids](https://soilgrids.org/) and [SoilGrids REST API v2 documentation](https://rest.isric.org/soilgrids/v2.0/docs).

## Existing source and modelling limitations

- **Flood event geocoding:** 6,876 historic events exist, but no event row has both latitude and longitude. They must not be plotted as point events or used as local spatial flood labels until source-backed coordinates are added.
- **River thresholds:** the 98,196 river-level rows do not by themselves provide verified gauge-specific warning/danger levels, gauge datum harmonisation or discharge thresholds. Never apply one generic threshold to every station.
- **Drainage:** 10,256 mapped features indicate inventory presence, not hydraulic capacity, verified flow, blockage, condition or maintenance.
- **Forecast validation:** 480 forecast predictions and 10 archive runs are stored, but the accepted verification-pair table is empty. MAE/RMSE, probability skill, POD/FAR and event detection results must remain withheld until time-matched held-out reference data exist.
- **MODIS vegetation:** the pixel-level 16-day table remains empty and the 1,228 summary series has conflicting tile metadata / unresolved spatial identity. Do not use it as a local vegetation trend.
- **MODIS thermal:** the existing 68-row daily tile archive has incomplete quality-control fields and limited dates. This is not full Chennai thermal coverage.
- **GPM IMERG:** the source is catalogued but no verified IMERG acquisition archive is populated; NASA Earthdata access and a product-version-aware parser are required.
- **Ocean:** 2,016 marine rows are model archive / forecast, not tide-gauge or buoy measurements. Chennai PSMSL station 205 is historical monthly relative sea level through November 2023; its RLR datum is not absolute sea height or a live tsunami alert.
- **Official alerts:** SACHET is connected for CAP bulletins. IMD, CWC and INCOIS portal links are catalogued, but direct structured ingestion is not connected in this deployment.
- **Air quality:** CAMS model fields should not be described as local regulatory-monitoring-station readings. The current app path is not a persistent historical archive.
- **Climate projections:** NEX-GDDP-CMIP6 and similar SSP products are scenarios, not weather forecasts. Keep GCM, SSP, ensemble and historical/future experiments explicit.

## Research expansion priorities

The next evidence additions with the highest relevance to flood, landslide and climate research are:

1. **GPM IMERG / CHIRPS rainfall:** acquire a versioned, quality-controlled precipitation archive and compare it with NOAA station and NASA POWER / ERA5 rainfall at matched times.
2. **Terrain and catchments:** clip Copernicus DEM / HydroSHEDS layers to Tamil Nadu and derive hydrologically conditioned flow direction, accumulation and catchment boundaries.
3. **Land cover and soil:** acquire ESA WorldCover and SoilGrids data for the selected basins; document spatial resolution and convert soil properties only through explicit, validated pedotransfer methods.
4. **Historical water extents:** extract JRC Global Surface Water and Sentinel-1 flood imagery for known event dates; keep cloud / radar / water classification uncertainty.
5. **River forecasts:** connect GloFAS and CWC station data only after river reach and official gauge datum / danger levels are matched.
6. **Landslide events:** import the NASA Global Landslide Catalog and other authoritative event inventories with location/date quality filters; account for reporting bias and incomplete geocoding.
7. **Population exposure:** expand WorldPop coverage from the existing 20 reference centres to verified district-centre / catchment coordinates, and keep radial totals separate from administrative population figures.
8. **Model evaluation:** build a time-safe event set with positive and non-event periods, then evaluate baseline and enhanced models on unseen events with uncertainty intervals.

## Ingestion and safety policy

- Never generate, geocode or interpolate an event location without retaining the source and method.
- Never convert a missing value to zero.
- Retain product version, provider, retrieval time, valid time, coordinates, spatial resolution, units, licence and QC fields.
- Distinguish observed, satellite-retrieved, reanalysis, forecast, projection, modelled, and official-warning records.
- Only claim an archive is populated after checking actual Supabase rows and the ingestion audit.
- A larger dataset is useful only when its provenance, scope, units, quality and intended scientific role remain clear.
