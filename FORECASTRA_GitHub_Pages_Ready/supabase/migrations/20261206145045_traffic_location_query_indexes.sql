-- Speed up selected-location spatial context lookups used by Traffic Impact and 3D Earth.
create index if not exists idx_river_water_levels_raw_latitude
  on public.river_water_levels_raw (latitude);
create index if not exists idx_river_water_levels_raw_longitude
  on public.river_water_levels_raw (longitude);
create index if not exists idx_cyclone_track_points_latitude
  on public.cyclone_track_points (latitude);
create index if not exists idx_cyclone_track_points_longitude
  on public.cyclone_track_points (longitude);

-- Keep push-delivery lookup by subscription efficient.
create index if not exists idx_hazard_push_deliveries_subscription_id
  on public.hazard_push_deliveries (subscription_id);

analyze public.river_water_levels_raw;
analyze public.cyclone_track_points;
