-- Add a co-located Open-Meteo archive for the Chennai GHCNh reference station.
-- NOAA GHCNh is a delayed archive, so ingestion runs once daily rather than pretending to be real-time.
-- All cron credentials are read from Vault at execution time.

CREATE INDEX IF NOT EXISTS forecast_verification_results_reference_provider_idx
  ON public.forecast_verification_results (reference_provider, verified_at DESC);

COMMENT ON TABLE public.forecast_verification_results IS
  'Archived weather-forecast verification against documented source-specific quality-screened station observations or clearly labelled provider comparisons. These records verify weather variables only; they are not flood-event labels or Model A/Model B evaluation results.';

COMMENT ON COLUMN public.live_observations.raw_data IS
  'Original provider payload and per-variable provenance. For NOAA GHCNh this retains raw values, report types, measurement codes, quality codes and source codes even when a value is excluded from numeric validation fields.';

SELECT cron.schedule(
  'forecastra-forecast-archive-chennai-airport',
  '30 */6 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-forecast-archive',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object(
        'lat',12.9944,
        'lon',80.1805,
        'locationName','Chennai International Airport, Tamil Nadu, India',
        'scope','scheduled'
      ),
      timeout_milliseconds := 30000
    ) as request_id;
  $job$
);

SELECT cron.schedule(
  'forecastra-noaa-ghcnh-collect-chennai',
  '45 3 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-noaa-ghcnh-station',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object('action','ingest'),
      timeout_milliseconds := 60000
    ) as request_id;
  $job$
);

