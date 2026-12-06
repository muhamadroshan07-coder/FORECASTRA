-- Correct the source fields returned by the ERA5-Land import and schedule marine model refreshes daily.

update public.historical_dataset_catalog
set metadata = coalesce(metadata,'{}'::jsonb) || jsonb_build_object(
  'record_count',104942,
  'numeric_variable_days',104942,
  'missing_variable_days',2,
  'first_available_date','1991-01-01',
  'last_available_date','2026-11-30',
  'variables',jsonb_build_array(
    'temperature_2m_mean','temperature_2m_max','temperature_2m_min',
    'soil_moisture_0_to_7cm_mean','soil_moisture_7_to_28cm_mean',
    'soil_moisture_28_to_100cm_mean','soil_moisture_0_to_100cm_mean',
    'soil_temperature_0_to_7cm_mean'
  ),
  'variables_not_returned_by_selected_product',jsonb_build_array(
    'precipitation_sum','wind_speed_10m_max','wind_gusts_10m_max',
    'et0_fao_evapotranspiration'
  ),
  'note','ERA5-Land gridded daily estimates. Eight numeric variables were stored. Precipitation, wind, gust and ET0 were not returned by the selected API product request and are not included in this dataset.'
), temporal_start='1991-01-01', temporal_end='2026-11-30',
status='available',updated_at=now()
where dataset_key='open-meteo-era5-land-chennai-daily';

do $$
declare existing_job_id bigint;
begin
  select jobid into existing_job_id
  from cron.job where jobname='forecastra-marine-model-daily' limit 1;
  if existing_job_id is not null then
    perform cron.unschedule(existing_job_id);
  end if;
  perform cron.schedule(
    'forecastra-marine-model-daily',
    '15 4 * * *',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
          || '/functions/v1/forecastra-open-climate-ingest',
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
        ),
        body := jsonb_build_object('action','ingest_marine_model'),
        timeout_milliseconds := 90000
      ) as request_id;
    $job$
  );
end $$;
