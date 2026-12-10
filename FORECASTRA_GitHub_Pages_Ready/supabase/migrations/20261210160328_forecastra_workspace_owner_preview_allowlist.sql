-- Keep the free owner-preview email allowlist in a non-exposed schema.
-- The allowlisted address is inserted separately in the private database and
-- is intentionally not committed to this public repository.

create table if not exists app_private.forecastra_workspace_preview_allowlist (
  email text primary key
    check (email = lower(btrim(email)) and email ~ '^[^@[:space:]]+@gmail[.]com$'),
  created_at timestamptz not null default now()
);

comment on table app_private.forecastra_workspace_preview_allowlist is
  'Private owner-preview allowlist for Student Plus and College workspaces. Access is checked against a verified Google-authenticated email.';

alter table app_private.forecastra_workspace_preview_allowlist enable row level security;

revoke all on table app_private.forecastra_workspace_preview_allowlist from public, anon, authenticated;
grant usage on schema app_private to authenticated;
grant select on table app_private.forecastra_workspace_preview_allowlist to authenticated;

drop policy if exists "Google account can read its own preview allowlist row"
  on app_private.forecastra_workspace_preview_allowlist;

create policy "Google account can read its own preview allowlist row"
  on app_private.forecastra_workspace_preview_allowlist
  for select
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.jwt() -> 'app_metadata' ->> 'provider') = 'google'
    and lower(email) = lower((select auth.jwt() ->> 'email'))
  );

create or replace function public.has_forecastra_owner_preview()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    (select auth.uid()) is not null
    and (select auth.jwt() -> 'app_metadata' ->> 'provider') = 'google'
    and exists (
      select 1
      from app_private.forecastra_workspace_preview_allowlist as allowlist
      where lower(allowlist.email) = lower((select auth.jwt() ->> 'email'))
    );
$function$;

revoke all on function public.has_forecastra_owner_preview() from public, anon, authenticated;
grant execute on function public.has_forecastra_owner_preview() to authenticated;
