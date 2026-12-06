-- Bounded, read-only drainage inventory context for a user-selected map coordinate.
-- This returns nearby mapped assets only; it is not a hydraulic or flood model.
create or replace function public.forecastra_location_drainage_context(
  p_lat double precision,
  p_lon double precision,
  p_radius_m integer default 1000
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_point geography;
  v_result jsonb;
begin
  if p_lat is null or p_lon is null
     or p_lat < -90 or p_lat > 90
     or p_lon < -180 or p_lon > 180 then
    raise exception 'Invalid latitude or longitude';
  end if;

  if p_radius_m is null or p_radius_m < 100 or p_radius_m > 2000 then
    raise exception 'Radius must be between 100 and 2000 metres';
  end if;

  v_point := ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography;

  with nearby as (
    select properties, ST_Distance(geom::geography, v_point) as distance_m
    from public.drainage_infrastructure
    where geom is not null
      and ST_DWithin(geom::geography, v_point, p_radius_m)
  )
  select jsonb_build_object(
    'radius_m', p_radius_m,
    'feature_count', count(*),
    'water_flow_yes', count(*) filter (where upper(coalesce(properties->>'WATER_FLOW','')) = 'YES'),
    'obstacle_flagged', count(*) filter (
      where nullif(trim(coalesce(properties->>'OBSTACLE','')), '') is not null
        and upper(trim(properties->>'OBSTACLE')) not in ('NA','NO','NONE')
    ),
    'status_not_good', count(*) filter (
      where nullif(trim(coalesce(properties->>'STATUS','')), '') is not null
        and upper(trim(properties->>'STATUS')) not in ('GOOD','NA')
    ),
    'sample_features', coalesce((
      select jsonb_agg(jsonb_build_object(
        'street', s.properties->>'ST_NAME',
        'location', s.properties->>'LOCATION',
        'status', s.properties->>'STATUS',
        'water_flow', s.properties->>'WATER_FLOW',
        'obstacle', s.properties->>'OBSTACLE',
        'drain_type', s.properties->>'DRAIN_TYPE',
        'width_m', s.properties->>'DRAIN_WID',
        'depth_m', s.properties->>'DRAIN_DEP',
        'distance_m', round(s.distance_m::numeric, 1)
      ) order by s.distance_m)
      from (select * from nearby order by distance_m limit 8) s
    ), '[]'::jsonb),
    'interpretation',
      'Mapped drainage inventory proximity only. This does not measure current flow, blockage, capacity, maintenance condition, or flood-prevention performance.'
  )
  into v_result
  from nearby;

  return v_result;
end;
$$;

revoke all on function public.forecastra_location_drainage_context(double precision,double precision,integer) from public;
grant execute on function public.forecastra_location_drainage_context(double precision,double precision,integer) to anon, authenticated;
