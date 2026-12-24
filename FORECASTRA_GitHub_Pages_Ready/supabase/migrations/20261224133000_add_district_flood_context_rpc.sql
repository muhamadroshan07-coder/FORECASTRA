-- Point-selected district context from existing aggregate and event archives.
-- District summaries remain administrative context: the source period for the
-- aggregate tables is unspecified and India flood events are not geocoded.
create or replace function public.forecastra_district_flood_context(
  p_district_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_district text;
  v_result jsonb;
begin
  v_district := trim(coalesce(p_district_name, ''));
  if length(v_district) < 2 or length(v_district) > 100 then
    raise exception 'District name must contain between 2 and 100 characters';
  end if;

  select jsonb_build_object(
    'district_name', v_district,
    'flooded_area_summary', coalesce((
      select jsonb_agg(jsonb_build_object(
        'percent_flooded_area', f."Percent_Flooded_Area",
        'permanent_water_percent', f."Parmanent_Water",
        'corrected_percent_flooded_area', f."Corrected_Percent_Flooded_Area",
        'source', f.import_source,
        'imported_at', f.created_at,
        'time_period', 'Not specified in the source table'
      ) order by f.created_at desc)
      from public.district_flooded_area f
      where lower(trim(f."Dist_Name")) = lower(v_district)
    ), '[]'::jsonb),
    'flood_impact_summary', coalesce((
      select jsonb_agg(jsonb_build_object(
        'mean_flood_duration', f."Mean_Flood_Duration",
        'duration_unit', 'Not specified by the source',
        'population_reference', f."Population",
        'source', f.import_source,
        'imported_at', f.created_at,
        'time_period', 'Not specified in the source table'
      ) order by f.created_at desc)
      from public.district_flood_impact f
      where lower(trim(f."Dist_Name")) = lower(v_district)
    ), '[]'::jsonb),
    'historical_events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'start_date', e.start_date,
        'end_date', e.end_date,
        'main_cause', e.main_cause,
        'severity', e.severity,
        'source', e.event_source,
        'geocoded', (e.latitude is not null and e.longitude is not null),
        'location_text', e.location
      ) order by e.start_date desc)
      from (
        select i.start_date, i.end_date, i.main_cause, i.severity,
          i.event_source, i.latitude, i.longitude, i.location
        from public.india_flood_inventory i
        where exists (
          select 1
          from unnest(string_to_array(coalesce(i.districts, ''), ',')) as district_item
          where lower(trim(district_item)) = lower(v_district)
        )
        order by i.start_date desc nulls last
        limit 12
      ) e
    ), '[]'::jsonb),
    'event_inventory_total', (
      select count(*)
      from public.india_flood_inventory i
      where exists (
        select 1
        from unnest(string_to_array(coalesce(i.districts, ''), ',')) as district_item
        where lower(trim(district_item)) = lower(v_district)
      )
    ),
    'geocoded_event_count', (
      select count(*)
      from public.india_flood_inventory i
      where i.latitude is not null and i.longitude is not null
        and exists (
          select 1
          from unnest(string_to_array(coalesce(i.districts, ''), ',')) as district_item
          where lower(trim(district_item)) = lower(v_district)
        )
    ),
    'interpretation', 'District-level historical context only. Aggregate flooded-area and impact summaries have no confirmed source period in the table schema. Event inventory rows are district-referenced, not necessarily coordinate-matched to the selected point.',
    'limitations', jsonb_build_array(
      'District summaries are not a prediction for this neighbourhood or street.',
      'The aggregate source period and duration units are not confirmed in the table metadata.',
      'District-referenced event records without coordinates cannot be mapped to a precise location or used as point-level flood labels.'
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.forecastra_district_flood_context(text) from public;
grant execute on function public.forecastra_district_flood_context(text) to anon, authenticated;
