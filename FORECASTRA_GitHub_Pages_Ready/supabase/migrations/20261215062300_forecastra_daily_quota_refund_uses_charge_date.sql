-- Return the database-selected usage date with each quota charge so a failed
-- request that crosses midnight can refund the exact date it consumed.
CREATE OR REPLACE FUNCTION public.consume_forecastra_daily_usage(p_usage_key_hash text,p_is_advanced_graph boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  v_reset_at timestamptz;
  v_ai_used integer := 0;
  v_graph_used integer := 0;
BEGIN
  IF p_usage_key_hash IS NULL OR p_usage_key_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid usage key'; END IF;
  v_reset_at := ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Kolkata');
  INSERT INTO app_private.forecastra_daily_usage(usage_key_hash,usage_date,feature,request_count,updated_at)
  VALUES (p_usage_key_hash,v_today,'research_ai',0,now()),(p_usage_key_hash,v_today,'advanced_graph',0,now())
  ON CONFLICT (usage_key_hash,usage_date,feature) DO NOTHING;
  SELECT request_count INTO v_ai_used FROM app_private.forecastra_daily_usage
   WHERE usage_key_hash=p_usage_key_hash AND usage_date=v_today AND feature='research_ai' FOR UPDATE;
  SELECT request_count INTO v_graph_used FROM app_private.forecastra_daily_usage
   WHERE usage_key_hash=p_usage_key_hash AND usage_date=v_today AND feature='advanced_graph' FOR UPDATE;
  IF v_ai_used>=10 THEN
    RETURN jsonb_build_object('allowed',false,'reason','research_ai','usage_date',v_today,
      'research_ai',jsonb_build_object('used',v_ai_used,'limit',10,'remaining',0),
      'advanced_graphs',jsonb_build_object('used',v_graph_used,'limit',3,'remaining',GREATEST(0,3-v_graph_used)),
      'simple_charts',jsonb_build_object('unlimited',true),'resets_at',v_reset_at,'timezone','Asia/Kolkata');
  END IF;
  IF p_is_advanced_graph AND v_graph_used>=3 THEN
    RETURN jsonb_build_object('allowed',false,'reason','advanced_graphs','usage_date',v_today,
      'research_ai',jsonb_build_object('used',v_ai_used,'limit',10,'remaining',GREATEST(0,10-v_ai_used)),
      'advanced_graphs',jsonb_build_object('used',v_graph_used,'limit',3,'remaining',0),
      'simple_charts',jsonb_build_object('unlimited',true),'resets_at',v_reset_at,'timezone','Asia/Kolkata');
  END IF;
  UPDATE app_private.forecastra_daily_usage SET request_count=request_count+1,updated_at=now()
   WHERE usage_key_hash=p_usage_key_hash AND usage_date=v_today AND feature='research_ai';
  v_ai_used:=v_ai_used+1;
  IF p_is_advanced_graph THEN
    UPDATE app_private.forecastra_daily_usage SET request_count=request_count+1,updated_at=now()
     WHERE usage_key_hash=p_usage_key_hash AND usage_date=v_today AND feature='advanced_graph';
    v_graph_used:=v_graph_used+1;
  END IF;
  RETURN jsonb_build_object('allowed',true,'usage_date',v_today,
    'research_ai',jsonb_build_object('used',v_ai_used,'limit',10,'remaining',GREATEST(0,10-v_ai_used)),
    'advanced_graphs',jsonb_build_object('used',v_graph_used,'limit',3,'remaining',GREATEST(0,3-v_graph_used)),
    'simple_charts',jsonb_build_object('unlimited',true),'resets_at',v_reset_at,'timezone','Asia/Kolkata');
END;
$function$;

DROP FUNCTION IF EXISTS public.release_forecastra_daily_usage(text,boolean);

CREATE FUNCTION public.release_forecastra_daily_usage(
  p_usage_key_hash text,
  p_is_advanced_graph boolean,
  p_usage_date date
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
  IF p_usage_key_hash IS NULL OR p_usage_key_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid usage key'; END IF;
  IF p_usage_date IS NULL THEN RAISE EXCEPTION 'Usage date is required'; END IF;
  UPDATE app_private.forecastra_daily_usage SET request_count=GREATEST(0,request_count-1),updated_at=now()
   WHERE usage_key_hash=p_usage_key_hash AND usage_date=p_usage_date AND feature='research_ai';
  IF p_is_advanced_graph THEN
    UPDATE app_private.forecastra_daily_usage SET request_count=GREATEST(0,request_count-1),updated_at=now()
     WHERE usage_key_hash=p_usage_key_hash AND usage_date=p_usage_date AND feature='advanced_graph';
  END IF;
  RETURN public.get_forecastra_daily_usage(p_usage_key_hash);
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_forecastra_daily_usage(text,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.release_forecastra_daily_usage(text,boolean,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consume_forecastra_daily_usage(text,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_forecastra_daily_usage(text,boolean,date) TO service_role;
