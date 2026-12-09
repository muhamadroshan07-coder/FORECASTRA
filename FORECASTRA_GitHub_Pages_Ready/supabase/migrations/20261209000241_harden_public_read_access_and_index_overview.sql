-- FORECASTRA browser access hardening and Overview query indexes.
-- All existing public tables already have RLS enabled; re-assert it here.
DO $$
DECLARE item record;
BEGIN
  FOR item IN
    SELECT n.nspname, c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relkind IN ('r','p')
  LOOP
    EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', item.nspname, item.relname);
  END LOOP;
END
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Remove browser-side write privileges from all public tables and views.
-- Edge Functions use the server-side service_role; they are unaffected.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Restore read-only access to the exact public archive sources queried by docs/app.js.
GRANT SELECT ON TABLE
  public.cyclone_track_points,
  public.district_flood_impact,
  public.district_flooded_area,
  public.ghcnd_daily_observations,
  public.historical_climate_observations,
  public.historical_dataset_catalog,
  public.historical_weather,
  public.marine_model_observations,
  public.modis_thermal_daily,
  public.modis_vegetation_summary_stats,
  public.official_alerts,
  public.population_exposure_context,
  public.psmsl_observations,
  public.river_water_levels_raw,
  public.soilgrids_reference_samples,
  public.weather_radar_frames
TO anon, authenticated;

-- The monthly view is security_invoker=true; keep its base table and view read-only.
GRANT SELECT ON TABLE public.ghcnd_chennai_monthly_summary TO anon, authenticated;

-- Research AI history remains accessible only through its existing owner-token RLS policies.
GRANT SELECT, INSERT, UPDATE ON TABLE public.research_chat_sessions TO anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.research_chat_messages TO anon, authenticated;

-- Support the Overview's bounded coordinate + latest-time station query and alert filtering.
CREATE INDEX IF NOT EXISTS idx_river_water_levels_overview_coordinates_time
  ON public.river_water_levels_raw (latitude, longitude, observed_at_local DESC)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_official_alerts_active_issued_at
  ON public.official_alerts (issued_at DESC)
  WHERE alert_status='active';
