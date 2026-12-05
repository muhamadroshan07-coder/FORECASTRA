-- Move pg_net out of the exposed public schema into extensions.
-- The extension is non-relocatable in this project, so recreate it only after
-- confirming its request queue is empty; preserve the two existing cron jobs.
DO $migration$
BEGIN
  IF (SELECT count(*) FROM net.http_request_queue) <> 0 THEN
    RAISE EXCEPTION 'pg_net request queue is not empty; refusing to replace the extension.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='forecastra-india-official-warning-refresh') THEN
    RAISE EXCEPTION 'Official warning refresh job is missing; refusing to change pg_net.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='forecastra-forecast-archive-chennai') THEN
    RAISE EXCEPTION 'Forecast archive job is missing; refusing to change pg_net.';
  END IF;
END
$migration$;

SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname IN (
  'forecastra-india-official-warning-refresh',
  'forecastra-forecast-archive-chennai'
);

DROP EXTENSION pg_net;
CREATE EXTENSION pg_net WITH SCHEMA extensions;

SELECT cron.schedule(
  'forecastra-india-official-warning-refresh',
  '*/5 * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-india-warnings',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object('trigger','scheduled','scope','india'),
      timeout_milliseconds := 20000
    ) as request_id;
  $job$
);

SELECT cron.schedule(
  'forecastra-forecast-archive-chennai',
  '15 */6 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-forecast-archive',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object(
        'lat',13.0827,
        'lon',80.2707,
        'locationName','Chennai, Tamil Nadu, India',
        'scope','scheduled'
      ),
      timeout_milliseconds := 30000
    ) as request_id;
  $job$
);
