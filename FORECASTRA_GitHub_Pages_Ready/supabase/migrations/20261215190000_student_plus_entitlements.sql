-- Server-verified Student Plus entitlements.
-- Checkout is not enabled yet; an authorised backend/admin process must create
-- an active entitlement row after confirming a subscription.
create table if not exists app_private.forecastra_student_plus_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'active'
    check (status in ('active','cancelled','expired','revoked')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);

comment on table app_private.forecastra_student_plus_entitlements is
  'Private server-managed Student Plus subscriptions. Never accept entitlement changes from browser clients.';

alter table app_private.forecastra_student_plus_entitlements enable row level security;
revoke all on table app_private.forecastra_student_plus_entitlements from public, anon, authenticated;
grant usage on schema app_private to authenticated;

create or replace function public.has_forecastra_student_plus_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select auth.uid()) is not null
    and (
      coalesce(public.has_forecastra_owner_preview(), false)
      or exists (
        select 1
        from app_private.forecastra_student_plus_entitlements as entitlement
        where entitlement.user_id = (select auth.uid())
          and entitlement.status = 'active'
          and entitlement.starts_at <= now()
          and (entitlement.ends_at is null or entitlement.ends_at > now())
      )
    );
$function$;

revoke all on function public.has_forecastra_student_plus_access() from public, anon;
grant execute on function public.has_forecastra_student_plus_access() to authenticated;
