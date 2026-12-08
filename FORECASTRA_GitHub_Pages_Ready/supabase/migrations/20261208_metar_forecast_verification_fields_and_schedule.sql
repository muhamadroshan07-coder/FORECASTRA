alter table public.forecast_verification_results
  add column if not exists forecast_lead_hours integer,
  add column if not exists forecast_generated_at timestamptz,
  add column if not exists forecast_valid_at timestamptz;

create index if not exists idx_forecast_verification_provider_lead_verified
  on public.forecast_verification_results (reference_provider, forecast_lead_hours, verified_at desc);

do $$
declare
  v_job_id bigint;
begin
  for v_job_id in
    select jobid from cron.job
    where jobname = 'forecastra-live-metar-auto-verify'
  loop
    perform cron.unschedule(v_job_id);
  end loop;

  perform cron.schedule(
    'forecastra-live-metar-auto-verify',
    '*/30 * * * *',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
          || '/functions/v1/forecastra-live-metar',
        body := jsonb_build_object('action','latest'),
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'Origin','https://muhamadroshan07-coder.github.io',
          'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
        ),
        timeout_milliseconds := 30000
      );
    $job$
  );
end
$$;