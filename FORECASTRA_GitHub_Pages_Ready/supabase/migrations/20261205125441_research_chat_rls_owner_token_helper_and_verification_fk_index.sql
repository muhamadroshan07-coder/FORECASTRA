-- Move request-header owner-token evaluation behind a stable helper function.
-- app_private is not exposed through PostgREST; only the RLS policies call it.

CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.forecastra_owner_token()
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
  SELECT COALESCE(
    NULLIF(current_setting('request.headers', true), '')::jsonb
      ->> 'x-forecastra-session-token',
    ''
  );
$function$;

REVOKE ALL ON FUNCTION app_private.forecastra_owner_token() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.forecastra_owner_token() TO anon, authenticated;

DROP POLICY IF EXISTS "browser token can access own research sessions"
  ON public.research_chat_sessions;
CREATE POLICY "browser token can access own research sessions"
  ON public.research_chat_sessions
  FOR ALL
  TO anon
  USING (owner_token = (SELECT app_private.forecastra_owner_token()))
  WITH CHECK (owner_token = (SELECT app_private.forecastra_owner_token()));

DROP POLICY IF EXISTS "browser token can insert own research messages"
  ON public.research_chat_messages;
CREATE POLICY "browser token can insert own research messages"
  ON public.research_chat_messages
  FOR INSERT
  TO anon
  WITH CHECK (
    owner_token = (SELECT app_private.forecastra_owner_token())
    AND EXISTS (
      SELECT 1
      FROM public.research_chat_sessions s
      WHERE s.id = research_chat_messages.session_id
        AND s.owner_token = research_chat_messages.owner_token
    )
  );

DROP POLICY IF EXISTS "browser token can read own research messages"
  ON public.research_chat_messages;
CREATE POLICY "browser token can read own research messages"
  ON public.research_chat_messages
  FOR SELECT
  TO anon
  USING (
    owner_token = (SELECT app_private.forecastra_owner_token())
    AND EXISTS (
      SELECT 1
      FROM public.research_chat_sessions s
      WHERE s.id = research_chat_messages.session_id
        AND s.owner_token = research_chat_messages.owner_token
    )
  );

CREATE INDEX IF NOT EXISTS forecast_verification_observation_id_idx
  ON public.forecast_verification_results (observation_id);
