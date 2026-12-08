do $$
declare
  v_job_id bigint;
begin
  for v_job_id in
    select jobid from cron.job
    where jobname = 'forecastra-soilgrids-tamilnadu-weekly'
  loop
    perform cron.unschedule(v_job_id);
  end loop;

  perform cron.schedule(
    'forecastra-soilgrids-tamilnadu-weekly',
    '30 5 * * 1',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
          || '/functions/v1/forecastra-open-climate-ingest',
        body := jsonb_build_object('action','ingest_soilgrids_tn_samples'),
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'Origin','https://muhamadroshan07-coder.github.io',
          'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
        ),
        timeout_milliseconds := 120000
      );
    $job$
  );
end
$$;