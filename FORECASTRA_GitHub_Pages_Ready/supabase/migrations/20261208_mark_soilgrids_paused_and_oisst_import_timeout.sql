do $$
declare v_job_id bigint;
begin
  for v_job_id in
    select jobid from cron.job
    where jobname = 'forecastra-soilgrids-tamilnadu-weekly'
  loop
    perform cron.unschedule(v_job_id);
  end loop;
end
$$;

update public.historical_dataset_catalog
set status='unavailable',
    integration_status='provider_rest_api_temporarily_paused',
    quality_notes=concat_ws(' ', nullif(quality_notes,''), 'ISRIC documents that the SoilGrids REST API v2.0 has been temporarily paused. No SoilGrids reference samples are stored in FORECASTRA. WCS/WebDAV alternatives need a separate raster extraction and provenance workflow.'),
    metadata=coalesce(metadata,'{}'::jsonb) || jsonb_build_object(
      'integration_status','provider_rest_api_temporarily_paused',
      'checked_at',now(),
      'records_stored',0,
      'last_attempt_status','provider_timeout',
      'last_attempt_note','REST API v2.0 is documented by ISRIC as temporarily paused; the request timed out and returned no samples.',
      'official_status_url','https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_02.html',
      'stable_alternatives',jsonb_build_array('WCS','WebDAV'),
      'scheduled_rest_ingest_disabled',true
    ),
    updated_at=now()
where dataset_key='isric-soilgrids-v2';

update public.historical_dataset_catalog
set status='catalogued',
    integration_status='ingest_failed_timeout',
    quality_notes=concat_ws(' ', nullif(quality_notes,''), 'NOAA OISST ERDDAP metadata is published, but the FORECASTRA ingest request timed out before any rows were written. Keep this series unavailable in charts until a bounded backfill completes and is verified.'),
    metadata=coalesce(metadata,'{}'::jsonb) || jsonb_build_object(
      'integration_status','ingest_failed_timeout',
      'checked_at',now(),
      'records_stored',0,
      'last_attempt_status','timeout',
      'last_attempt_note','ERDDAP point-series request exceeded the edge function request budget; no data rows were verified.',
      'scheduled_ingest','weekly ingest_all action; retry pending a bounded request test'
    ),
    updated_at=now()
where dataset_key='noaa-oisst-v2-1';