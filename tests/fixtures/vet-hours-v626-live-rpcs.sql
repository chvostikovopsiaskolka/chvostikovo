CREATE OR REPLACE FUNCTION private.vet_hours_owner_v1(p_user_id uuid, p_dog_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 SELECT p_user_id IS NOT NULL AND private.passport_vet_appointment_owner_v1(p_user_id,p_dog_id) AND NOT EXISTS(SELECT 1 FROM private.customer_access_controls_v336 WHERE user_id=p_user_id AND blocked)
$function$;

CREATE OR REPLACE FUNCTION private.vet_hours_purge_v1()
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE removed bigint;
BEGIN DELETE FROM private.vet_hours_suggestion_v1 WHERE coalesce(resolved_at,created_at)<now()-interval '90 days';GET DIAGNOSTICS removed=ROW_COUNT;RETURN removed;END $function$;

CREATE OR REPLACE FUNCTION private.vet_hours_safe_url_v1(p_url text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 SELECT p_url IS NULL OR (char_length(p_url)<=500 AND p_url ~ '^https://[A-Za-z0-9][A-Za-z0-9.-]*[.][A-Za-z]{2,63}(:443)?(/[^[:space:]?#]*)?$')
$function$;

CREATE OR REPLACE FUNCTION private.vet_hours_weekly_v1(p_weekly jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
DECLARE d jsonb;v jsonb;seen int[]:=ARRAY[]::int[];k int;known boolean:=false;last_end text; start_at text;end_at text;
BEGIN
 IF jsonb_typeof(p_weekly) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid weekly schedule' USING ERRCODE='22023';END IF;
 IF jsonb_array_length(p_weekly)<>7 THEN RAISE EXCEPTION 'Seven weekdays required' USING ERRCODE='22023';END IF;
 FOR d IN SELECT value FROM jsonb_array_elements(p_weekly) LOOP
   IF jsonb_typeof(d) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid weekday' USING ERRCODE='22023';END IF;
   IF (SELECT count(*) FROM jsonb_object_keys(d))<>3 OR NOT (d ?& ARRAY['day','state','intervals']) OR jsonb_typeof(d->'day') IS DISTINCT FROM 'number' OR NOT coalesce(d->>'day' ~ '^[1-7]$',false) OR coalesce(d->>'state','') NOT IN ('open','closed','unknown') OR jsonb_typeof(d->'intervals') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid weekday' USING ERRCODE='22023';END IF;
   k:=(d->>'day')::int;IF k=ANY(seen) THEN RAISE EXCEPTION 'Duplicate weekday' USING ERRCODE='22023';END IF;seen:=array_append(seen,k);
   IF (d->>'state'='open' AND (jsonb_array_length(d->'intervals')<1 OR jsonb_array_length(d->'intervals')>3)) OR (d->>'state'<>'open' AND jsonb_array_length(d->'intervals')<>0) THEN RAISE EXCEPTION 'Invalid intervals' USING ERRCODE='22023';END IF;
   known:=known OR d->>'state'<>'unknown';last_end:='';
   FOR v IN SELECT value FROM jsonb_array_elements(d->'intervals') LOOP
     IF jsonb_typeof(v) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid interval' USING ERRCODE='22023';END IF;
     IF jsonb_array_length(v)<>2 OR jsonb_typeof(v->0) IS DISTINCT FROM 'string' OR jsonb_typeof(v->1) IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'Invalid interval' USING ERRCODE='22023';END IF;
     start_at:=v->>0;end_at:=v->>1;
     IF start_at !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR end_at !~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$' OR start_at>=end_at OR last_end>start_at THEN RAISE EXCEPTION 'Invalid or overlapping time interval' USING ERRCODE='22023';END IF;
     last_end:=end_at;
   END LOOP;
 END LOOP;
 IF NOT known THEN RAISE EXCEPTION 'Provide known hours or closed day' USING ERRCODE='22023';END IF;
 RETURN (SELECT jsonb_agg(value ORDER BY (value->>'day')::int) FROM jsonb_array_elements(p_weekly));
END $function$;

CREATE OR REPLACE FUNCTION public.admin_vet_hours_list_v1(p_status text DEFAULT 'pending'::text, p_limit integer DEFAULT 50)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE actor uuid:=auth.uid();
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.staff WHERE user_id=actor AND active) THEN RAISE EXCEPTION 'Staff only' USING ERRCODE='42501';END IF;
 IF p_status IS NULL OR p_status NOT IN ('pending','accepted','rejected') OR p_limit IS NULL OR p_limit<1 OR p_limit>100 THEN RAISE EXCEPTION 'Invalid status or limit' USING ERRCODE='22023';END IF;
 RETURN coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.created_at,x.id) FROM (SELECT s.id,s.clinic_id,c.clinic_name,c.clinic_address,s.weekly,s.emergency,s.emergency_hours,s.note,s.source_kind,s.source_url,s.status,s.revision,s.created_at,s.resolved_at,s.verification_kind,s.verification_url,s.review_note FROM private.vet_hours_suggestion_v1 s JOIN private.vet_hours_clinic_v1 c USING(clinic_id) WHERE s.status=p_status ORDER BY s.created_at,s.id LIMIT p_limit)x),'[]'::jsonb);
END $function$;

CREATE OR REPLACE FUNCTION public.admin_vet_hours_review_v1(p_id uuid, p_expected_revision integer, p_decision text, p_verification_kind text, p_verification_url text, p_review_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE actor uuid:=auth.uid(); row_data private.vet_hours_suggestion_v1%ROWTYPE;
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.staff WHERE user_id=actor AND active) THEN RAISE EXCEPTION 'Staff only' USING ERRCODE='42501';END IF;
 IF p_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision<1 OR p_decision IS NULL OR p_decision NOT IN ('accepted','rejected') OR char_length(coalesce(p_review_note,''))>200 OR (p_decision='accepted' AND (p_verification_kind IS NULL OR p_verification_kind NOT IN ('official','phone') OR NOT private.vet_hours_safe_url_v1(p_verification_url) OR (p_verification_kind='official' AND p_verification_url IS NULL))) OR (p_decision='rejected' AND (p_verification_kind IS NOT NULL OR p_verification_url IS NOT NULL)) THEN RAISE EXCEPTION 'Invalid review' USING ERRCODE='22023';END IF;
 SELECT * INTO row_data FROM private.vet_hours_suggestion_v1 WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
 IF row_data.status=p_decision AND row_data.revision=p_expected_revision+1 AND row_data.reviewer_user_id=actor AND row_data.verification_kind IS NOT DISTINCT FROM p_verification_kind AND row_data.verification_url IS NOT DISTINCT FROM p_verification_url AND row_data.review_note IS NOT DISTINCT FROM p_review_note THEN RETURN jsonb_build_object('id',row_data.id,'status',row_data.status,'revision',row_data.revision);END IF;
 IF row_data.status<>'pending' OR row_data.revision<>p_expected_revision THEN RAISE EXCEPTION 'Suggestion changed' USING ERRCODE='40001';END IF;
 -- "accepted" is a reviewed private record, never a published directory or changed clinic contact.
 UPDATE private.vet_hours_suggestion_v1 SET status=p_decision,revision=revision+1,reviewer_user_id=actor,verification_kind=p_verification_kind,verification_url=p_verification_url,review_note=p_review_note,resolved_at=now() WHERE id=p_id RETURNING * INTO row_data;
 RETURN jsonb_build_object('id',row_data.id,'status',row_data.status,'revision',row_data.revision);
END $function$;

CREATE OR REPLACE FUNCTION public.portal_vet_hours_state_v1(p_user_id uuid, p_dog_id bigint, p_clinic_id text, p_action text, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE row_data private.vet_hours_suggestion_v1%ROWTYPE;
BEGIN
 IF NOT private.vet_hours_owner_v1(p_user_id,p_dog_id) THEN RAISE EXCEPTION 'Suggestion unavailable' USING ERRCODE='42501';END IF;
 IF p_action='capability' THEN RETURN jsonb_build_object('enabled',coalesce((SELECT enabled FROM private.vet_hours_suggestions_config_v1 WHERE singleton),false));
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
 SELECT c.enabled INTO enabled FROM private.vet_hours_suggestions_config_v1 c WHERE singleton FOR SHARE;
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
