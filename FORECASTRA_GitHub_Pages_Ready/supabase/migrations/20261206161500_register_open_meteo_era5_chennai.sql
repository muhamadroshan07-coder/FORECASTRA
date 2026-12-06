-- Register the independent ERA5 daily reanalysis series ingested by forecastra-open-climate-ingest.

insert into public.historical_dataset_catalog (
  dataset_key, provider, title, description, product_id, data_type,
  spatial_coverage, temporal_start, temporal_resolution, variables, units,
  license_name, license_url, citation, source_url, access_url, access_method,
  requires_auth, status, metadata, updated_at
) values (
  'open-meteo-era5-chennai-daily',
  'Open-Meteo / ECMWF',
  'ERA5 daily reanalysis at Chennai reference grid cell',
  'Daily temperature, precipitation and maximum wind aggregates from ECMWF ERA5 accessed through the Open-Meteo Historical Weather API. This is a reanalysis grid estimate, not a ground-station measurement.',
  'ERA5',
  'daily_reanalysis',
  'Nearest ERA5 0.25-degree grid cell to the FORECASTRA Chennai reference coordinate (13.082 N, 80.271 E)',
  '2020-01-01',
  'daily',
  '["temperature_2m_mean","temperature_2m_max","temperature_2m_min","precipitation_sum","wind_speed_10m_max"]'::jsonb,
  '{"temperature_2m_mean":"°C","temperature_2m_max":"°C","temperature_2m_min":"°C","precipitation_sum":"mm","wind_speed_10m_max":"km/h"}'::jsonb,
  'Open-Meteo terms / ECMWF ERA5 dataset terms',
  'https://open-meteo.com/en/features',
  'Hersbach et al. (2020), The ERA5 global reanalysis, Quarterly Journal of the Royal Meteorological Society; Open-Meteo Historical Weather API',
  'https://open-meteo.com/en/docs/historical-weather-api',
  'https://archive-api.open-meteo.com/v1/archive',
  'public_https_json',
  false,
  'catalogued',
  '{"model":"ERA5","source":"Open-Meteo Historical Weather API","spatial_resolution":"0.25 degree (~25 km)","temporal_resolution":"daily","planned_start":"2020-01-01","publication_delay_days":5,"note":"Separate reanalysis series for source comparison; do not average it with NASA POWER or treat either as a station observation."}'::jsonb,
  now()
)
on conflict (dataset_key) do update set
  provider=excluded.provider,
  title=excluded.title,
  description=excluded.description,
  product_id=excluded.product_id,
  data_type=excluded.data_type,
  spatial_coverage=excluded.spatial_coverage,
  temporal_start=excluded.temporal_start,
  temporal_resolution=excluded.temporal_resolution,
  variables=excluded.variables,
  units=excluded.units,
  citation=excluded.citation,
  source_url=excluded.source_url,
  access_url=excluded.access_url,
  access_method=excluded.access_method,
  requires_auth=excluded.requires_auth,
  metadata=excluded.metadata,
  updated_at=now();
