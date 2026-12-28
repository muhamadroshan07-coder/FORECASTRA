-- Both privileged spatial context RPCs are called only by the rate-limited
-- forecastra-drainage-context Edge Function using SUPABASE_SERVICE_ROLE_KEY.
-- Keep them unavailable through the public PostgREST RPC surface.
revoke all on function public.forecastra_location_drainage_context(double precision, double precision, integer) from public, anon, authenticated;
grant execute on function public.forecastra_location_drainage_context(double precision, double precision, integer) to service_role;

revoke all on function public.forecastra_district_flood_context(text) from public, anon, authenticated;
grant execute on function public.forecastra_district_flood_context(text) to service_role;
