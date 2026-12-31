-- REVIEW-ONLY DRAFT: no automatic DDL application or activation. Keep both switches OFF.
-- DRAFT ONLY: no activation; ... config remains hard-off.
DO $$ BEGIN
 IF current_user <> 'postgres' THEN RAISE EXCEPTION 'Expected postgres migration role'; END IF;
 IF (SELECT count(*) FROM private.vet_hours_suggestions_config_v1 WHERE singleton AND NOT enabled) <> 1 OR (SELECT count(*) FROM private.vet_hours_suggestions_config_v1) <> 1 THEN RAISE EXCEPTION 'Vet hours not hard-off'; END IF;
 IF EXISTS(SELECT 1 FROM private.vet_hours_suggestion_v1) THEN RAISE EXCEPTION 'Unexpected existing suggestions'; END IF;
 IF (SELECT count(*) FROM private.passport_extras_pilot_binding_v1 b JOIN private.gradebook_pilot_scope_v1 g ON g.dog_id=b.dog_id AND g.recipient_user_id=b.user_id WHERE b.singleton AND b.enabled AND b.writes_enabled AND g.enabled AND private.vet_hours_owner_v1(b.user_id,b.dog_id)) <> 1 OR (SELECT count(*) FROM private.gradebook_pilot_scope_v1 WHERE enabled) <> 1 OR (SELECT count(*) FROM private.passport_extras_pilot_binding_v1) <> 1 THEN RAISE EXCEPTION 'Unexpected pilot scope'; END IF;
 IF (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private' AND p.proname IN ('vet_hours_owner_v1','vet_hours_purge_v1') AND pg_get_userbyid(p.proowner)='postgres' AND p.proacl::text='{postgres=X/postgres}') <> 2 THEN RAISE EXCEPTION 'Unexpected private function privileges'; END IF;
 IF EXISTS(SELECT 1 FROM cron.job WHERE jobname='vet-hours-suggestions-purge-v1' OR command LIKE '%vet_hours_purge_v1%') THEN RAISE EXCEPTION 'Unexpected existing retention job'; END IF;
END $$;

CREATE OR REPLACE FUNCTION private.vet_hours_owner_v1(p_user_id uuid, p_dog_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 SELECT p_user_id IS NOT NULL AND private.passport_vet_appointment_owner_v1(p_user_id,p_dog_id) AND NOT EXISTS(SELECT 1 FROM private.customer_access_controls_v336 WHERE user_id=p_user_id AND blocked) AND EXISTS(SELECT 1 FROM private.passport_extras_pilot_binding_v1 b WHERE b.singleton AND b.user_id=p_user_id AND b.dog_id=p_dog_id)
$function$;

CREATE OR REPLACE FUNCTION public.portal_vet_hours_state_v1(p_user_id uuid, p_dog_id bigint, p_clinic_id text, p_action text, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE row_data private.vet_hours_suggestion_v1%ROWTYPE;
BEGIN
 IF NOT private.vet_hours_owner_v1(p_user_id,p_dog_id) THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
 IF p_action='capability' THEN RETURN jsonb_build_object('enabled',coalesce((SELECT c.enabled AND b.enabled AND b.writes_enabled FROM private.vet_hours_suggestions_config_v1 c CROSS JOIN private.passport_extras_pilot_binding_v1 b WHERE c.singleton AND b.singleton AND b.user_id=p_user_id AND b.dog_id=p_dog_id),false));
 ELSIF p_action='get' THEN
   RETURN coalesce((SELECT jsonb_build_object('id',id,'status',status,'revision',revision) FROM private.vet_hours_suggestion_v1 WHERE owner_user_id=p_user_id AND clinic_id=p_clinic_id ORDER BY created_at DESC,id DESC LIMIT 1),'null'::jsonb);
 ELSIF p_action='withdraw' THEN
   SELECT * INTO row_data FROM private.vet_hours_suggestion_v1 WHERE owner_user_id=p_user_id AND clinic_id=p_clinic_id AND id=p_id FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
   IF row_data.status='pending' THEN UPDATE private.vet_hours_suggestion_v1 SET status='withdrawn',revision=revision+1,resolved_at=now() WHERE id=row_data.id RETURNING * INTO row_data;
   ELSIF row_data.status<>'withdrawn' THEN RAISE EXCEPTION 'Suggestion already reviewed' USING ERRCODE='40001';END IF;
   RETURN jsonb_build_object('id',row_data.id,'status',row_data.status,'revision',row_data.revision);
 ELSE RAISE EXCEPTION 'Invalid action' USING ERRCODE='22023';END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.portal_vet_hours_submit_v1(p_user_id uuid, p_dog_id bigint, p_clinic_id text, p_operation_id uuid, p_weekly jsonb, p_emergency text, p_emergency_hours text, p_note text, p_source_kind text, p_source_url text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE enabled boolean; eligible boolean; weekly_data jsonb; row_data private.vet_hours_suggestion_v1%ROWTYPE; emergency_text text:=btrim(coalesce(p_emergency_hours,''));note_text text:=btrim(coalesce(p_note,''));
BEGIN
 IF NOT private.vet_hours_owner_v1(p_user_id,p_dog_id) THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
 SELECT c.enabled AND b.enabled AND b.writes_enabled INTO enabled FROM private.vet_hours_suggestions_config_v1 c CROSS JOIN private.passport_extras_pilot_binding_v1 b WHERE c.singleton AND b.singleton AND b.user_id=p_user_id AND b.dog_id=p_dog_id FOR SHARE OF c,b;
 IF enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
 IF p_operation_id IS NULL OR p_clinic_id IS NULL OR char_length(p_clinic_id)>64 OR p_emergency IS NULL OR p_emergency NOT IN ('yes','no','unknown') OR char_length(emergency_text)>120 OR (p_emergency<>'yes' AND emergency_text<>'') OR char_length(note_text)>500 OR p_source_kind IS NULL OR p_source_kind NOT IN ('official','phone','personal') OR NOT private.vet_hours_safe_url_v1(p_source_url) OR (p_source_kind='official' AND p_source_url IS NULL) THEN RAISE EXCEPTION 'Invalid suggestion' USING ERRCODE='22023';END IF;
 weekly_data:=private.vet_hours_weekly_v1(p_weekly);
 -- Serialize operations by owner; do not lock another owner's row or public clinic contact.
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vet-hours:'||p_user_id::text,0));
 IF NOT private.vet_hours_owner_v1(p_user_id,p_dog_id) THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
 SELECT * INTO row_data FROM private.vet_hours_suggestion_v1 WHERE owner_user_id=p_user_id AND operation_id=p_operation_id;
 IF FOUND THEN
   IF row_data.clinic_id IS DISTINCT FROM p_clinic_id OR row_data.weekly IS DISTINCT FROM weekly_data OR row_data.emergency IS DISTINCT FROM p_emergency OR row_data.emergency_hours IS DISTINCT FROM emergency_text OR row_data.note IS DISTINCT FROM note_text OR row_data.source_kind IS DISTINCT FROM p_source_kind OR row_data.source_url IS DISTINCT FROM p_source_url THEN RAISE EXCEPTION 'Operation already used for a different suggestion' USING ERRCODE='22023';END IF;
   RETURN jsonb_build_object('id',row_data.id,'status',row_data.status,'revision',row_data.revision);
 END IF;
 SELECT can_suggest INTO eligible FROM private.vet_hours_clinic_v1 WHERE clinic_id=p_clinic_id FOR SHARE;
 IF eligible IS DISTINCT FROM true THEN RAISE EXCEPTION 'Clinic hours are not open for suggestions' USING ERRCODE='22023';END IF;
 IF NOT private.consume_request_limit_v336('rpc_user',md5('vet_hours:'||p_user_id::text)) THEN RAISE EXCEPTION 'Too many requests' USING ERRCODE='P0001';END IF;
 IF (SELECT count(*) FROM private.vet_hours_suggestion_v1 WHERE owner_user_id=p_user_id AND created_at>=now()-interval '24 hours')>=20 THEN RAISE EXCEPTION 'Too many suggestions today' USING ERRCODE='P0001';END IF;
 IF EXISTS(SELECT 1 FROM private.vet_hours_suggestion_v1 WHERE owner_user_id=p_user_id AND clinic_id=p_clinic_id AND status='pending') THEN RAISE EXCEPTION 'A pending suggestion already exists' USING ERRCODE='23505';END IF;
 INSERT INTO private.vet_hours_suggestion_v1(owner_user_id,operation_id,clinic_id,weekly,emergency,emergency_hours,note,source_kind,source_url) VALUES(p_user_id,p_operation_id,p_clinic_id,weekly_data,p_emergency,emergency_text,note_text,p_source_kind,p_source_url) RETURNING * INTO row_data;
 RETURN jsonb_build_object('id',row_data.id,'status',row_data.status,'revision',row_data.revision);
END $function$;

-- This is the only scheduled job; existing helper is scoped to private suggestion records.
SELECT cron.schedule('vet-hours-suggestions-purge-v1','20 3 * * *','SELECT private.vet_hours_purge_v1();');
DO $$ BEGIN
 IF (SELECT count(*) FROM cron.job WHERE jobname='vet-hours-suggestions-purge-v1' AND schedule='20 3 * * *' AND command='SELECT private.vet_hours_purge_v1();' AND username='postgres' AND active) <> 1 THEN RAISE EXCEPTION 'Retention job not configured as reviewed'; END IF;
 IF (SELECT count(*) FROM private.vet_hours_suggestions_config_v1 WHERE singleton AND NOT enabled) <> 1 THEN RAISE EXCEPTION 'Unexpected activation'; END IF;
END $$;
