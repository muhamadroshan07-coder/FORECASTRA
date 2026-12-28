#!/usr/bin/env python3
"""Weekly India-only Panoramax metadata sync using the official GeoParquet export.

Images are not downloaded. The index retains capture coordinates, dates, licence,
camera metadata, contributor/instance metadata, and source asset references.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import duckdb

REPO_ROOT = Path(__file__).resolve().parents[1]
CONFIG_PATH = REPO_ROOT / "FORECASTRA_GitHub_Pages_Ready" / "docs" / "config.js"
PARQUET_URL = "https://api.panoramax.xyz/data/geoparquet/panoramax.parquet"
NATURAL_EARTH_URL = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/"
    "master/geojson/ne_50m_admin_0_countries.geojson"
)
BATCH_SIZE = 100
REQUEST_TIMEOUT_SECONDS = 90


def config_value(source: str, key: str) -> str:
    match = re.search(r"\\b" + re.escape(key) + r"\\s*:\\s*'([^']+)'", source)
    if not match:
        raise RuntimeError(f"Missing browser configuration field: {key}")
    return match.group(1)


def iso_value(value):
    if value is None:
        return None
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (int, float, str, bool)):
        return value
    return str(value)


def json_value(value):
    if value is None:
        return None
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return value
    return value


def fetch_india_boundary():
    request = Request(NATURAL_EARTH_URL, headers={"User-Agent": "FORECASTRA-India-Panoramax-Index/1.0"})
    try:
        with urlopen(request, timeout=45) as response:
            countries = json.loads(response.read())
    except (HTTPError, URLError, TimeoutError) as exc:
        raise RuntimeError(f"Could not download the Natural Earth country boundary: {exc}") from exc

    for feature in countries.get("features", []):
        properties = feature.get("properties") or {}
        if properties.get("ADMIN") == "India" or properties.get("NAME_EN") == "India":
            geometry = feature.get("geometry")
            if geometry and geometry.get("type") in {"Polygon", "MultiPolygon"}:
                return geometry
    raise RuntimeError("The India country polygon was not present in the Natural Earth file.")


def post_batch(endpoint: str, public_key: str, github_oidc_token: str, batch: list[dict]) -> int:
    body = json.dumps({"action": "ingest", "batch": batch}, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    request = Request(
        endpoint,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "apikey": public_key,
            "Authorization": f"Bearer {public_key}",
            "x-forecastra-github-oidc": github_oidc_token,
        },
    )
    try:
        with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            payload = json.loads(response.read())
    except HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:700]
        raise RuntimeError(f"Catalogue ingest returned HTTP {exc.code}: {detail}") from exc
    except (URLError, TimeoutError) as exc:
        raise RuntimeError(f"Catalogue ingest request failed: {exc}") from exc
    if not payload.get("ok"):
        raise RuntimeError(f"Catalogue ingest failed: {payload.get('error', 'unknown error')}")
    return int(payload.get("upserted", 0))


def main():
    if not CONFIG_PATH.exists():
        raise RuntimeError(f"Cannot find FORECASTRA config at {CONFIG_PATH}")
    config = CONFIG_PATH.read_text(encoding="utf-8")
    supabase_url = config_value(config, "supabaseUrl").rstrip("/")
    publishable_key = config_value(config, "supabaseAnonKey")
    github_oidc_token = os.environ.get("GITHUB_OIDC_TOKEN", "")
    if not github_oidc_token:
        raise RuntimeError("GITHUB_OIDC_TOKEN was not issued to this workflow.")
    endpoint = supabase_url + "/functions/v1/forecastra-panoramax-india-catalogue"

    boundary = fetch_india_boundary()
    boundary_json = json.dumps(boundary, separators=(",", ":"))

    connection = duckdb.connect(database=":memory:")
    connection.execute("SET memory_limit='3GB'")
    connection.execute("SET threads=2")
    connection.execute("INSTALL httpfs")
    connection.execute("LOAD httpfs")
    connection.execute("INSTALL spatial")
    connection.execute("LOAD spatial")
    connection.execute(
        "CREATE TEMP TABLE india_boundary AS "
        "SELECT ST_GeomFromGeoJSON(?::VARCHAR) AS geom",
        [boundary_json],
    )

    # Bounding-box predicate enables Parquet row-group pruning; ST_Intersects then
    # clips the results to India's actual Natural Earth country polygon.
    query = f"""
      SELECT
        id AS picture_id,
        collection AS collection_id,
        ST_X(ST_GeomFromWKB(geometry))::DOUBLE AS longitude,
        ST_Y(ST_GeomFromWKB(geometry))::DOUBLE AS latitude,
        CAST(datetime AS VARCHAR) AS captured_at,
        CAST(created AS VARCHAR) AS uploaded_at,
        CAST(updated AS VARCHAR) AS updated_at,
        license,
        "panoramax:horizontal_pixel_density" AS horizontal_pixel_density,
        "quality:horizontal_accuracy" AS horizontal_accuracy_m,
        "view:azimuth" AS heading_deg,
        ("pers:interior_orientation").field_of_view AS field_of_view_deg,
        ("pers:interior_orientation").camera_manufacturer AS camera_manufacturer,
        ("pers:interior_orientation").camera_model AS camera_model,
        ("pers:interior_orientation").focal_length AS focal_length_mm,
        "original_file:size" AS original_file_bytes,
        "original_file:name" AS original_file_name,
        to_json(assets) AS assets_json,
        to_json(providers) AS providers_json,
        to_json(instance) AS instance_json,
        to_json(links) AS stac_links_json
      FROM read_parquet('{PARQUET_URL}')
      WHERE bbox.xmin <= 97.8
        AND bbox.xmax >= 68.0
        AND bbox.ymin <= 37.8
        AND bbox.ymax >= 6.0
        AND ST_Intersects(
          (SELECT geom FROM india_boundary),
          ST_GeomFromWKB(geometry)
        )
    """
    print("Querying the official weekly Panoramax GeoParquet export for India…", flush=True)
    cursor = connection.execute(query)
    columns = [description[0] for description in cursor.description]
    scanned = 0
    upserted = 0
    batch: list[dict] = []
    last_report = time.monotonic()

    while True:
        rows = cursor.fetchmany(500)
        if not rows:
            break
        for values in rows:
            row = dict(zip(columns, values))
            record = {
                "picture_id": str(row["picture_id"]),
                "collection_id": row["collection_id"],
                "latitude": iso_value(row["latitude"]),
                "longitude": iso_value(row["longitude"]),
                "captured_at": iso_value(row["captured_at"]),
                "uploaded_at": iso_value(row["uploaded_at"]),
                "updated_at": iso_value(row["updated_at"]),
                "license": row["license"],
                "horizontal_pixel_density": iso_value(row["horizontal_pixel_density"]),
                "horizontal_accuracy_m": iso_value(row["horizontal_accuracy_m"]),
                "heading_deg": iso_value(row["heading_deg"]),
                "field_of_view_deg": iso_value(row["field_of_view_deg"]),
                "camera_manufacturer": row["camera_manufacturer"],
                "camera_model": row["camera_model"],
                "focal_length_mm": iso_value(row["focal_length_mm"]),
                "original_file_bytes": iso_value(row["original_file_bytes"]),
                "original_file_name": row["original_file_name"],
                "assets": json_value(row["assets_json"]) or {},
                "providers": json_value(row["providers_json"]) or [],
                "instance": json_value(row["instance_json"]) or {},
                "stac_links": json_value(row["stac_links_json"]) or [],
            }
            batch.append(record)
            scanned += 1
            if len(batch) >= BATCH_SIZE:
                upserted += post_batch(endpoint, publishable_key, github_oidc_token, batch)
                batch.clear()
        if time.monotonic() - last_report >= 5:
            print(f"Read {scanned:,} India records; indexed {upserted:,}…", flush=True)
            last_report = time.monotonic()

    if batch:
        upserted += post_batch(endpoint, publishable_key, github_oidc_token, batch)

    connection.close()
    print(
        f"Panoramax India metadata sync complete. Records read: {scanned:,}; "
        f"rows upserted: {upserted:,}. Original images were not downloaded.",
        flush=True,
    )
    if scanned == 0:
        raise RuntimeError("The official export returned zero records for India's country boundary.")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr, flush=True)
        raise
