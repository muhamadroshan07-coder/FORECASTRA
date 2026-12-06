-- Monthly aggregates for the NOAA GHCN-Daily Chennai station; retain daily source rows.

create or replace view public.ghcnd_chennai_monthly_summary
with (security_invoker = true)
as
select
  station_id,
  station_name,
  date_trunc('month',observation_date)::date as observation_month,
  count(*) as daily_records,
  count(tavg_c) as days_with_average_temperature,
  count(tmax_c) as days_with_maximum_temperature,
  count(tmin_c) as days_with_minimum_temperature,
  count(precipitation_mm) as days_with_precipitation,
  avg(tavg_c) as mean_daily_average_temperature_c,
  avg(tmax_c) as mean_daily_maximum_temperature_c,
  avg(tmin_c) as mean_daily_minimum_temperature_c,
  sum(precipitation_mm) as monthly_precipitation_mm
from public.ghcnd_daily_observations
where station_id='IN020040900'
group by station_id,station_name,date_trunc('month',observation_date)::date;

grant select on public.ghcnd_daily_observations to anon, authenticated;
grant select on public.ghcnd_chennai_monthly_summary to anon, authenticated;

update public.historical_dataset_catalog
set status='available',
    temporal_start='1901-01-01',
    temporal_end='2025-08-24',
    last_ingested_at=now(),
    metadata=coalesce(metadata,'{}'::jsonb) || jsonb_build_object(
      'record_count',44285,
      'daily_station_dates',44285,
      'numeric_value_counts',jsonb_build_object(
        'PRCP',36948,'TAVG',19734,'TMAX',15978,'TMIN',14369
      ),
      'quality_flagged_rows',6,
      'first_available_date','1901-01-01',
      'last_available_date','2025-08-24',
      'last_verified_database_import','2026-12-06',
      'note','Direct NOAA NCEI GHCN-Daily station values for Madras Minambakkam. 44,285 daily station-date rows are stored. Element coverage is different; numeric columns exclude non-empty quality flags and trace precipitation is preserved as a flag/raw source record rather than converted to zero.'
    ),
    updated_at=now()
where dataset_key='noaa-ghcnd-madras-minambakkam';
