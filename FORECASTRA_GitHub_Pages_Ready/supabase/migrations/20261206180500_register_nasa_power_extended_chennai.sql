-- Register the supplementary NASA POWER meteorological, solar, and land-surface parameter series.

insert into public.historical_dataset_catalog (
  dataset_key,provider,title,description,product_id,data_type,spatial_coverage,
  temporal_start,temporal_resolution,variables,units,license_name,license_url,
  citation,source_url,access_url,access_method,requires_auth,status,metadata,updated_at
) values (
  'nasa-power-chennai-extended-daily',
  'NASA Langley Research Center / POWER',
  'NASA POWER extended daily meteorological, solar and land-surface indicators · Chennai',
  'Supplementary NASA POWER daily values for dew point, surface pressure, wind speed extrema and direction, surface shortwave and longwave radiation, land evaporation, evapotranspiration energy flux, soil wetness fractions and specific humidity. This is gridded/derived point data, not a station record.',
  'NASA POWER Daily Point API · extended parameters',
  'daily_gridded_environmental_estimate',
  'NASA POWER grid point near Chennai (13.082 N, 80.271 E)',
  '1981-01-01',
  'daily',
  '["T2MDEW","PS","WS10M_MAX","WS10M_MIN","WD10M","ALLSKY_SFC_SW_DWN","ALLSKY_SFC_LW_DWN","EVPTRNS","EVLAND","GWETTOP","GWETROOT","GWETPROF","QV2M"]'::jsonb,
  '{"T2MDEW":"°C","PS":"kPa","WS10M_MAX":"m/s","WS10M_MIN":"m/s","WD10M":"degrees","ALLSKY_SFC_SW_DWN":"MJ/m²/day","ALLSKY_SFC_LW_DWN":"MJ/m²/day","EVPTRNS":"MJ/m²/day","EVLAND":"mm/day","GWETTOP":"dimensionless","GWETROOT":"dimensionless","GWETPROF":"dimensionless","QV2M":"g/kg"}'::jsonb,
  'NASA POWER data policy',
  'https://power.larc.nasa.gov/docs/faqs/data/',
  'NASA POWER Daily API; parameter definitions and units from NASA POWER Parameter Dictionary',
  'https://power.larc.nasa.gov/docs/services/api/temporal/daily/',
  'https://power.larc.nasa.gov/api/temporal/daily/point',
  'public_https_json',
  false,
  'catalogued',
  '{"latitude":13.082,"longitude":80.271,"planned_start":"1981-01-01","source_time_standard":"UTC","parameter_count":13,"note":"These supplemental parameter series are separate from the base NASA POWER historical_weather table. Source values retain provider units; surface soil wetness fractions are model estimates, not local soil-probe measurements. Missing fill values are omitted, not converted to zero."}'::jsonb,
  now()
)
on conflict (dataset_key) do update set
 provider=excluded.provider,title=excluded.title,description=excluded.description,
 product_id=excluded.product_id,data_type=excluded.data_type,spatial_coverage=excluded.spatial_coverage,
 temporal_start=excluded.temporal_start,temporal_resolution=excluded.temporal_resolution,
 variables=excluded.variables,units=excluded.units,citation=excluded.citation,
 source_url=excluded.source_url,access_url=excluded.access_url,access_method=excluded.access_method,
 requires_auth=excluded.requires_auth,metadata=excluded.metadata,updated_at=now();
