-- Stable upsert keys and public read access for the additional climate / sea-level archives.
-- The corresponding datasets are ingested by forecastra-open-climate-ingest.
create unique index if not exists historical_weather_source_date_point_uidx
  on public.historical_weather (observation_date, source_dataset, latitude, longitude);

create unique index if not exists historical_climate_observations_source_region_variable_time_uidx
  on public.historical_climate_observations (dataset_key, region_key, variable, observed_at);

create index if not exists historical_climate_observations_region_variable_time_idx
  on public.historical_climate_observations (region_key, variable, observed_at);

create unique index if not exists psmsl_observations_station_month_uidx
  on public.psmsl_observations (station_id, observation_month);

create index if not exists psmsl_observations_station_month_lookup_idx
  on public.psmsl_observations (station_id, observation_month);

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public'
      and tablename='psmsl_observations'
      and policyname='Public can read PSMSL tide-gauge observations'
  ) then
    create policy "Public can read PSMSL tide-gauge observations"
      on public.psmsl_observations for select to anon, authenticated using (true);
  end if;
end $$;

comment on table public.psmsl_observations is
  'Public PSMSL monthly relative sea-level records. Station identity must be verified before local display; missing source months are retained as NULL values where provided. These are not tsunami warnings or real-time measurements.';

insert into public.historical_dataset_catalog (
  dataset_key, provider, title, description, product_id, data_type,
  spatial_coverage, temporal_start, temporal_resolution, variables, units,
  license_name, license_url, citation, source_url, access_url, access_method,
  requires_auth, status, metadata, updated_at
) values
(
  'psmsl-chennai-205','Permanent Service for Mean Sea Level (PSMSL)',
  'Chennai tide-gauge monthly relative sea level (station 205)',
  'Quality-controlled monthly RLR sea-level series for the identified Chennai tide gauge. This is a historical coastal indicator, not an operational tsunami sensor.',
  'PSMSL RLR monthly station 205','monthly_gauge_observation',
  'Chennai tide gauge, 13.1 N, 80.3 E','1916-01-01','monthly',
  '["relative_sea_level"]'::jsonb,
  '{"relative_sea_level":"mm RLR"}'::jsonb,
  'PSMSL data policy','https://psmsl.org/data/obtaining/',
  'PSMSL station 205, Chennai; accessed 2026-12-06',
  'https://psmsl.org/data/obtaining/stations/205.php',
  'https://psmsl.org/data/obtaining/rlr.monthly.data/205.rlrdata',
  'public_https_text',false,'catalogued',
  '{"station_id":"205","station_latitude":13.1,"station_longitude":80.3,"reported_completeness_percent":63,"provider_time_span":"1916–2023","note":"RLR monthly values in mm; preserve missing months and attention flags. Not real-time and not a tsunami warning feed."}'::jsonb,
  now()
),
(
  'nasa-gistemp-v4','NASA GISS','GISTEMP v4 global land-ocean temperature anomalies',
  'Monthly global land-ocean temperature-index anomalies relative to the 1951–1980 baseline. Global aggregate, not a Chennai/local air-temperature series.',
  'GLB.Ts+dSST.csv','monthly_global_climate_index','Global land-ocean aggregate',
  '1880-01-01','monthly',
  '["global_mean_surface_temperature_anomaly"]'::jsonb,
  '{"global_mean_surface_temperature_anomaly":"degree_Celsius_anomaly"}'::jsonb,
  'NASA GISS data use policy','https://data.giss.nasa.gov/gistemp/',
  'GISTEMP Team, 2026: GISS Surface Temperature Analysis, version 4',
  'https://data.giss.nasa.gov/gistemp/data_v4.html',
  'https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv',
  'public_https_csv',false,'catalogued',
  '{"version":"GISTEMP v4","baseline":"1951-1980","source_kind":"global land-ocean temperature anomaly estimate","note":"This is a global monthly index; not a local Chennai or station temperature series."}'::jsonb,
  now()
)
on conflict (dataset_key) do update set
  provider=excluded.provider,title=excluded.title,description=excluded.description,
  product_id=excluded.product_id,data_type=excluded.data_type,
  spatial_coverage=excluded.spatial_coverage,temporal_start=excluded.temporal_start,
  temporal_resolution=excluded.temporal_resolution,variables=excluded.variables,
  units=excluded.units,citation=excluded.citation,source_url=excluded.source_url,
  access_url=excluded.access_url,access_method=excluded.access_method,
  requires_auth=excluded.requires_auth,metadata=excluded.metadata,updated_at=now();

update public.historical_dataset_catalog
set status='error',
    metadata=metadata || jsonb_build_object(
      'note','This earlier 12-row PSMSL-format import has no station ID. It is retained for audit only and must not be combined with the identified Chennai station 205 series.',
      'replacement_dataset_key','psmsl-chennai-205'
    ),
    updated_at=now()
where dataset_key='psmsl-sea-level-unverified';
