-- Panoramax India metadata index.
-- The weekly importer reads the official Panoramax federated GeoParquet export.
-- Original imagery remains at the contributor's Panoramax instance.
CREATE TABLE IF NOT EXISTS forecastra_archive.panoramax_india_captures (
  picture_id text PRIMARY KEY,
  collection_id text,
  latitude double precision NOT NULL CHECK (latitude BETWEEN 6.0 AND 38.0),
  longitude double precision NOT NULL CHECK (longitude BETWEEN 68.0 AND 98.0),
  geom geography(Point, 4326) NOT NULL,
  captured_at timestamptz,
  uploaded_at timestamptz,
  updated_at timestamptz,
  license text,
  field_of_view_deg double precision,
  is_full_sphere boolean NOT NULL DEFAULT false,
  horizontal_pixel_density integer,
  horizontal_accuracy_m double precision,
  heading_deg double precision,
  camera_manufacturer text,
  camera_model text,
  focal_length_mm double precision,
  original_file_bytes bigint,
  original_file_name text,
  assets jsonb NOT NULL DEFAULT '{}'::jsonb,
  providers jsonb NOT NULL DEFAULT '[]'::jsonb,
  instance jsonb NOT NULL DEFAULT '{}'::jsonb,
  stac_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_catalog text NOT NULL DEFAULT 'Panoramax federated GeoParquet',
  indexed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT panoramax_india_fov_valid CHECK (
    field_of_view_deg IS NULL OR (field_of_view_deg >= 0 AND field_of_view_deg <= 360)
  )
);
CREATE INDEX IF NOT EXISTS panoramax_india_captures_geom_gix
  ON forecastra_archive.panoramax_india_captures USING gist (geom);
CREATE INDEX IF NOT EXISTS panoramax_india_captures_360_time_idx
  ON forecastra_archive.panoramax_india_captures (is_full_sphere, captured_at DESC);
CREATE INDEX IF NOT EXISTS panoramax_india_captures_license_idx
  ON forecastra_archive.panoramax_india_captures (license);
CREATE INDEX IF NOT EXISTS panoramax_india_captures_collection_idx
  ON forecastra_archive.panoramax_india_captures (collection_id);
COMMENT ON TABLE forecastra_archive.panoramax_india_captures IS
  'India-only metadata index from official Panoramax federated GeoParquet export. Original photographs remain hosted by their Panoramax instances. Assets and licences are retained as source metadata.';
