-- Refresh the NASA POWER daily archive, NASA GISTEMP monthly index and PSMSL Chennai station 205 monthly archive.

do $$
declare
  existing_job_id bigint;
begin
  select jobid into existing_job_id
  from cron.job
  where jobname='forecastra-open-climate-ingest-weekly'
  limit 1;

  if existing_job_id is not null then
    perform cron.unschedule(existing_job_id);
  end if;

  perform cron.schedule(
    'forecastra-open-climate-ingest-weekly',
    '10 4 * * 1',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
          || '/functions/v1/forecastra-open-climate-ingest',
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
        ),
        body := jsonb_build_object('action','ingest_all'),
        timeout_milliseconds := 90000
      ) as request_id;
    $job$
  );
end $$;
