-- Extend point-level context with mapped waterways, archived river gauges,
-- actual dataset extents, and flood-inventory geocoding readiness.
-- All returned layers are supporting evidence; none is a live drain-capacity
-- measurement or a calibrated flood-depth model.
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

  with
  drainage_bounds as (
    select
      min(ST_XMin(Box3D(geom))) as min_lon,
      max(ST_XMax(Box3D(geom))) as max_lon,
      min(ST_YMin(Box3D(geom))) as min_lat,
      max(ST_YMax(Box3D(geom))) as max_lat,
      max(imported_at) as imported_at
    from public.drainage_infrastructure
    where geom is not null
  ),
  waterway_bounds as (
    select
      min(ST_XMin(Box3D(geom))) as min_lon,
      max(ST_XMax(Box3D(geom))) as max_lon,
      min(ST_YMin(Box3D(geom))) as min_lat,
      max(ST_YMax(Box3D(geom))) as max_lat
    from public.waterway_vertices
    where geom is not null
  ),
  waterbody_bounds as (
    select
      min(ST_XMin(Box3D(geom))) as min_lon,
      max(ST_XMax(Box3D(geom))) as max_lon,
      min(ST_YMin(Box3D(geom))) as min_lat,
      max(ST_YMax(Box3D(geom))) as max_lat
    from public.water_feature_vertices
    where geom is not null
  ),
  drainage_nearby as (
    select
      id,
      properties,
      source_file,
      imported_at,
      ST_Distance(geom::geography, v_point) as distance_m
    from public.drainage_infrastructure
    where geom is not null
      and ST_DWithin(geom::geography, v_point, p_radius_m)
  ),
  waterways_nearby as (
    select
      coalesce(feature_id, 'source-row:' || source_row_number::text) as feature_key,
      max(feature_id) as feature_id,
      max(waterway_type) as waterway_type,
      max(name) as name,
      min(ST_Distance(geom::geography, v_point)) as distance_m
    from public.waterway_vertices
    where geom is not null
      and ST_DWithin(geom::geography, v_point, p_radius_m)
    group by coalesce(feature_id, 'source-row:' || source_row_number::text)
  ),
  waterbodies_nearby as (
    select
      coalesce(feature_id, 'source-row:' || source_row_number::text) as feature_key,
      max(feature_id) as feature_id,
      max("natural") as natural,
      max(water) as water,
      max(name) as name,
      min(ST_Distance(geom::geography, v_point)) as distance_m
    from public.water_feature_vertices
    where geom is not null
      and ST_DWithin(geom::geography, v_point, p_radius_m)
    group by coalesce(feature_id, 'source-row:' || source_row_number::text)
  ),
  nearest_gauges as (
    select distinct on (station, agency, latitude, longitude)
      station,
      agency,
      district,
      river,
      observed_at_local,
      water_level_m,
      quality_review_flags,
      discharge_data_available,
      level_equals_mean_sea_level,
      latitude,
      longitude,
      ST_Distance(geom::geography, v_point) as distance_m,
      round((
        extract(epoch from (now() - (observed_at_local at time zone 'Asia/Kolkata'))) / 3600
      )::numeric, 1) as age_hours
    from public.river_water_levels_raw
    where geom is not null
      and station is not null
      and observed_at_local is not null
      and ST_DWithin(geom::geography, v_point, 30000)
    order by station, agency, latitude, longitude, observed_at_local desc
  ),
  flood_inventory_summary as (
    select
      count(*) as total_records,
      count(*) filter(where latitude is not null and longitude is not null) as geocoded_records,
      max(created_at) as latest_import_at
    from public.india_flood_inventory
  )
  select jsonb_build_object(
    'radius_m', p_radius_m,
    'query_point', jsonb_build_object('latitude', p_lat, 'longitude', p_lon),
    'drainage_inventory', (
      select jsonb_build_object(
        'total_in_radius', n.total_count,
        'status_bad', n.status_bad,
        'status_good', n.status_good,
        'water_flow_no', n.water_flow_no,
        'water_flow_yes', n.water_flow_yes,
        'within_dataset_extent', coalesce(
          p_lon between b.min_lon and b.max_lon and p_lat between b.min_lat and b.max_lat,
          false
        ),
        'dataset_bounds', jsonb_build_object(
          'min_lat', b.min_lat, 'max_lat', b.max_lat,
          'min_lon', b.min_lon, 'max_lon', b.max_lon
        ),
        'latest_import_at', b.imported_at,
        'sample_features', coalesce((
          select jsonb_agg(jsonb_build_object(
            'street', s.properties->>'ST_NAME',
            'location', s.properties->>'LOCATION',
            'status', s.properties->>'STATUS',
            'water_flow', s.properties->>'WATER_FLOW',
            'drain_type', s.properties->>'DRAIN_TYPE',
            'width_m', s.properties->>'DRAIN_WID',
            'depth_m', s.properties->>'DRAIN_DEP',
            'distance_m', round(s.distance_m::numeric, 1),
            'source_file', s.source_file,
            'imported_at', s.imported_at
          ) order by s.distance_m)
          from (select * from drainage_nearby order by distance_m limit 8) s
        ), '[]'::jsonb),
        'interpretation', 'Mapped drainage inventory only. STATUS and WATER_FLOW are source attributes, not current sensor readings or verified hydraulic capacity. A mapped feature does not prove present operation.'
      )
      from (
        select
          count(*)::integer as total_count,
          count(*) filter(where upper(trim(coalesce(properties->>'STATUS','')))='BAD')::integer as status_bad,
          count(*) filter(where upper(trim(coalesce(properties->>'STATUS','')))='GOOD')::integer as status_good,
          count(*) filter(where upper(trim(coalesce(properties->>'WATER_FLOW','')))='NO')::integer as water_flow_no,
          count(*) filter(where upper(trim(coalesce(properties->>'WATER_FLOW','')))='YES')::integer as water_flow_yes
        from drainage_nearby
      ) n
      cross join drainage_bounds b
    ),
    'mapped_waterways', (
      select jsonb_build_object(
        'feature_count_in_radius', (select count(*) from waterways_nearby),
        'within_dataset_extent', coalesce(
          p_lon between b.min_lon and b.max_lon and p_lat between b.min_lat and b.max_lat,
          false
        ),
        'dataset_bounds', jsonb_build_object(
          'min_lat', b.min_lat, 'max_lat', b.max_lat,
          'min_lon', b.min_lon, 'max_lon', b.max_lon
        ),
        'nearest_features', coalesce((
          select jsonb_agg(jsonb_build_object(
            'feature_id', q.feature_id,
            'type', q.waterway_type,
            'name', q.name,
            'distance_m', round(q.distance_m::numeric, 1)
          ) order by q.distance_m)
          from (select * from waterways_nearby order by distance_m limit 6) q
        ), '[]'::jsonb),
        'interpretation', 'OpenStreetMap-derived mapped waterway vertices grouped by feature. These are map features, not a verified flow gauge, stream discharge or flood channel capacity.'
      )
      from waterway_bounds b
    ),
    'mapped_waterbodies', (
      select jsonb_build_object(
        'feature_count_in_radius', (select count(*) from waterbodies_nearby),
        'within_dataset_extent', coalesce(
          p_lon between b.min_lon and b.max_lon and p_lat between b.min_lat and b.max_lat,
          false
        ),
        'dataset_bounds', jsonb_build_object(
          'min_lat', b.min_lat, 'max_lat', b.max_lat,
          'min_lon', b.min_lon, 'max_lon', b.max_lon
        ),
        'nearest_features', coalesce((
          select jsonb_agg(jsonb_build_object(
            'feature_id', q.feature_id,
            'natural', q.natural,
            'water', q.water,
            'name', q.name,
            'distance_m', round(q.distance_m::numeric, 1)
          ) order by q.distance_m)
          from (select * from waterbodies_nearby order by distance_m limit 6) q
        ), '[]'::jsonb),
        'interpretation', 'Mapped water-body features only. Their presence does not establish current water level, connectivity or flood influence.'
      )
      from waterbody_bounds b
    ),
    'archived_river_gauges', (
      select jsonb_build_object(
        'search_radius_m', 30000,
        'station_count', (select count(*) from nearest_gauges),
        'nearest_stations', coalesce((
          select jsonb_agg(jsonb_build_object(
            'station', q.station,
            'agency', q.agency,
            'district', q.district,
            'river', q.river,
            'observed_at_local', q.observed_at_local,
            'age_hours', q.age_hours,
            'water_level_m', q.water_level_m,
            'distance_m', round(q.distance_m::numeric, 1),
            'quality_review_flags', q.quality_review_flags,
            'discharge_data_available', q.discharge_data_available,
            'level_equals_mean_sea_level', q.level_equals_mean_sea_level
          ) order by q.distance_m)
          from (select * from nearest_gauges order by distance_m limit 5) q
        ), '[]'::jsonb),
        'interpretation', 'Archived station readings are not necessarily live. Check observation age, gauge datum and quality flags. Water level alone does not establish discharge or a flood threshold.'
      )
    ),
    'historical_flood_inventory', (
      select jsonb_build_object(
        'total_records', total_records,
        'geocoded_records', geocoded_records,
        'point_match_available', geocoded_records > 0,
        'latest_import_at', latest_import_at,
        'interpretation', case when geocoded_records = 0
          then 'The current inventory has no coordinates, so events cannot be matched to this point or used as local training labels.'
          else 'Only records with validated coordinates can be spatially matched; district-only records must remain administrative context.'
        end
      )
      from flood_inventory_summary
    ),
    'limitations', jsonb_build_array(
      'The drainage and waterway datasets cover only their returned geographic extents; extent membership is not proof of complete coverage.',
      'Mapped infrastructure attributes are not live flow, blockage or hydraulic-capacity observations.',
      'Archived river levels may be stale and may have unresolved gauge-datum or quality flags.',
      'The historical flood inventory is not point-matchable while its coordinates are missing.',
      'Terrain flow routing is a separate 90 m DEM proxy and is not a complete catchment model.'
    )
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function public.forecastra_location_drainage_context(double precision,double precision,integer) from public;
grant execute on function public.forecastra_location_drainage_context(double precision,double precision,integer) to anon, authenticated;
