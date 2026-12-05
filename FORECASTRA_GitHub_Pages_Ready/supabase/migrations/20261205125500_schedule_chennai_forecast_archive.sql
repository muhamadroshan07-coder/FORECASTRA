-- Refresh the fixed Chennai reference forecast every six hours.
-- Vault values are read at execution time; no API key is stored in source control.

select cron.schedule(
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
