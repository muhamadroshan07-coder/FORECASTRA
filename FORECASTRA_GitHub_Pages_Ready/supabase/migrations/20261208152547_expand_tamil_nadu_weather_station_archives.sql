select cron.schedule(
  'forecastra-forecast-archive-coimbatore',
  '45 */6 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-forecast-archive',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object(
        'lat',11.0300,
        'lon',77.0434,
        'locationName','Coimbatore International Airport, Tamil Nadu, India',
        'scope','scheduled'
      ),
      timeout_milliseconds := 30000
    );
  $job$
);
select cron.schedule(
  'forecastra-forecast-archive-madurai',
  '0 */6 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-forecast-archive',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object(
        'lat',9.8345,
        'lon',78.0934,
        'locationName','Madurai Airport, Tamil Nadu, India',
        'scope','scheduled'
      ),
      timeout_milliseconds := 30000
    );
  $job$
);
select cron.schedule(
  'forecastra-forecast-archive-tiruchirappalli',
  '5 */6 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-forecast-archive',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object(
        'lat',10.7654,
        'lon',78.7097,
        'locationName','Tiruchirappalli International Airport, Tamil Nadu, India',
        'scope','scheduled'
      ),
      timeout_milliseconds := 30000
    );
  $job$
);
select cron.schedule(
  'forecastra-live-metar-coimbatore',
  '5,35 * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-live-metar',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'Origin','https://muhamadroshan07-coder.github.io',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object('action','latest','stationId','VOCB'),
      timeout_milliseconds := 30000
    );
  $job$
);
select cron.schedule(
  'forecastra-live-metar-madurai',
  '10,40 * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-live-metar',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'Origin','https://muhamadroshan07-coder.github.io',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object('action','latest','stationId','VOMD'),
      timeout_milliseconds := 30000
    );
  $job$
);
select cron.schedule(
  'forecastra-live-metar-tiruchirappalli',
  '15,45 * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='project_url')
        || '/functions/v1/forecastra-live-metar',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'Origin','https://muhamadroshan07-coder.github.io',
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='forecastra_publishable_key')
      ),
      body := jsonb_build_object('action','latest','stationId','VOTR'),
      timeout_milliseconds := 30000
    );
  $job$
);
