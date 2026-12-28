# Chennai Flood Archive — FORECASTRA integration

## Architecture

- Source archive: Neon project `dry-brook-26420010`, branch `br-withered-band-bk1nfgxi`, database `neondb`.
- Source table: `forecastra_archive.chennai_flood_features` (11,500 features / 9 datasets).
- Spatial search: PostGIS `geog` column with a GiST index. Original KML GeoJSON remains in `geometry_geojson`; the indexed spatial copy is normalised to 2D.
- Public browser: calls the Supabase Edge Function `forecastra-chennai-flood-archive`; it never connects directly to Neon.
- Neon credential: dedicated `forecastra_archive_reader` role with read-only access to `forecastra_archive_api.chennai_flood_features` only.

## Required Supabase secret

Set the production Edge Function secret named `NEON_DATABASE_URL` to a Neon connection URI for:

- Project: `dry-brook-26420010`
- Branch: `br-withered-band-bk1nfgxi`
- Database: `neondb`
- Role: `forecastra_archive_reader`

Use the Neon Console **Connect** dialog to select that exact branch, database and role, then copy its connection URI. Reset the reader role password in the Neon Console first if you need a fresh credential. Add the URI as the value of `NEON_DATABASE_URL` under the Supabase project's Edge Function Secrets. Do not commit this URI or place it in `docs/config.js`.

Supabase project: `jmwvpdpefpwybmgrywnt`.

## API

Function: `forecastra-chennai-flood-archive`

- POST JSON: `{ "lat": 13.0827, "lon": 80.2707, "radius_m": 2000, "limit": 100 }`
- Radius: 250–10,000 metres.
- Result limit: 1–200 features.
- Optional filter: a dataset ID from the nine imported datasets.
- Response includes archive totals, counts by nearby dataset, nearest matching GeoJSON features, distances, and interpretation caveats.
- Requests use the existing FORECASTRA publishable-key check, strict origin allowlist, and server-side IP request limit.

## Display interpretation

This is a historical KML archive. Polygon classes and return-period layers are the source datasets' archived classifications/scenarios. They are not live flood observations, current inundation boundaries, measured street depths, or a calibrated probability for the selected coordinate.

## Deployment branch

The Chennai Neon archive integration is merged into `ux-redesign`. GitHub Pages is configured to publish this branch through the repository's Pages workflow. The `main` application code remains unchanged. The browser reaches Neon only through the Supabase Edge Function; Neon credentials are never placed in frontend files.
