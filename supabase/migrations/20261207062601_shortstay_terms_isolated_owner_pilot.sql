-- Isolated one-recipient pilot. Existing public terms, customers and dogs are not written.
-- Public-schema wrappers are executable by the server service role only.
BEGIN;
CREATE TABLE private.shortstay_terms_pilot (
  token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash)=32),
  issued_by uuid NOT NULL,
  issued_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL CHECK (expires_at>issued_at),
  revoked_at timestamptz,
  accepted_at timestamptz,
  version text NOT NULL CHECK (version='PILOT-1')
);
ALTER TABLE private.shortstay_terms_pilot ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.shortstay_terms_pilot FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.shortstay_terms_pilot_issue(p_staff uuid,p_email text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $f$
DECLARE v_now timestamptz:=clock_timestamp(); v_token text;
BEGIN
  IF p_email IS DISTINCT FROM 'bellaris.digital@gmail.com' OR p_staff IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.staff s WHERE s.user_id=p_staff AND s.active AND s.role='owner'
  ) THEN RAISE EXCEPTION 'pilot_not_allowed' USING ERRCODE='42501'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('chvostikovo-shortstay-terms-pilot-1',0));
  IF EXISTS(SELECT 1 FROM private.shortstay_terms_pilot WHERE accepted_at IS NOT NULL) THEN
    RAISE EXCEPTION 'pilot_already_confirmed' USING ERRCODE='23505';
  END IF;
  IF EXISTS(SELECT 1 FROM private.shortstay_terms_pilot WHERE issued_at>v_now-interval '60 seconds') THEN
    RAISE EXCEPTION 'pilot_retry_later' USING ERRCODE='55000';
  END IF;
  UPDATE private.shortstay_terms_pilot SET revoked_at=v_now WHERE revoked_at IS NULL;
  v_token:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  INSERT INTO private.shortstay_terms_pilot(token_hash,issued_by,issued_at,expires_at,version)
  VALUES (sha256(convert_to(v_token,'UTF8')),p_staff,v_now,v_now+interval '48 hours','PILOT-1');
  RETURN jsonb_build_object('token',v_token,'expires_at',v_now+interval '48 hours');
END
$f$;
REVOKE ALL ON FUNCTION public.shortstay_terms_pilot_issue(uuid,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.shortstay_terms_pilot_issue(uuid,text) TO service_role;

CREATE FUNCTION public.shortstay_terms_pilot_open(p_token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=''
AS $f$
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM private.shortstay_terms_pilot
    WHERE token_hash=sha256(convert_to(p_token,'UTF8')) AND revoked_at IS NULL
      AND accepted_at IS NULL AND expires_at>statement_timestamp()) THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('dog_name','Argo (ukážka)','version','PILOT-1',
    'title','Podmienky škôlky (test)',
    'body','Toto je test potvrdenia na ukážkovom zázname. Potvrdením nevzniká prihláška do škôlky ani rezervácia.');
END
$f$;
REVOKE ALL ON FUNCTION public.shortstay_terms_pilot_open(text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.shortstay_terms_pilot_open(text) TO service_role;

CREATE FUNCTION public.shortstay_terms_pilot_accept(p_token text,p_version text,p_confirmed boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $f$
DECLARE v_accepted timestamptz;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' OR p_version IS DISTINCT FROM 'PILOT-1'
    OR p_confirmed IS DISTINCT FROM true THEN RETURN NULL; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('chvostikovo-shortstay-terms-pilot-1',0));
  UPDATE private.shortstay_terms_pilot SET accepted_at=clock_timestamp()
  WHERE token_hash=sha256(convert_to(p_token,'UTF8')) AND revoked_at IS NULL
    AND accepted_at IS NULL AND expires_at>clock_timestamp() AND version=p_version
  RETURNING accepted_at INTO v_accepted;
  IF v_accepted IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('dog_name','Argo (ukážka)','version',p_version,'accepted_at',v_accepted);
END
$f$;
REVOKE ALL ON FUNCTION public.shortstay_terms_pilot_accept(text,text,boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.shortstay_terms_pilot_accept(text,text,boolean) TO service_role;

CREATE FUNCTION public.shortstay_terms_pilot_status(p_staff uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=''
AS $f$
DECLARE v_row private.shortstay_terms_pilot%rowtype;
BEGIN
  IF p_staff IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.staff s WHERE s.user_id=p_staff AND s.active AND s.role='owner'
  ) THEN RAISE EXCEPTION 'pilot_not_allowed' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_row FROM private.shortstay_terms_pilot
   WHERE issued_by=p_staff AND revoked_at IS NULL ORDER BY issued_at DESC LIMIT 1;
  RETURN jsonb_build_object('dog_name','Argo (ukážka)','version','PILOT-1','issued_at',v_row.issued_at,
    'expires_at',v_row.expires_at,'accepted_at',v_row.accepted_at);
END
$f$;
REVOKE ALL ON FUNCTION public.shortstay_terms_pilot_status(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.shortstay_terms_pilot_status(uuid) TO service_role;
COMMIT;
