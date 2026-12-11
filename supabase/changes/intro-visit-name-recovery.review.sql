-- Review only. Deploy after approval, isolated SQL test, and checked release.
-- Keeps old open tabs and old form recovery semantics compatible.
BEGIN;
SET LOCAL lock_timeout = '3s';
CREATE OR REPLACE FUNCTION private.resolve_web_recovery_v273()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  UPDATE public.web_form_recoveries_v273 r
  SET resolved_submission_id = new.id, recovery_payload = '{}'::jsonb
  WHERE r.resolved_submission_id IS NULL AND r.form_type = new.form_type
    AND r.phone = new.phone AND r.created_at >= now() - interval '24 hours'
    AND (
      lower(btrim(r.owner_name)) = lower(btrim(new.owner_name))
      OR (
        r.owner_name IS NULL AND new.owner_name IS NULL
        AND new.raw_payload->>'lead_variant' = 'intro_visit'
        AND r.recovery_payload->>'lead_variant' = 'intro_visit'
        AND (
          (new.raw_payload->>'intro_visit_identity' = 'dog_name'
           AND r.recovery_payload->>'intro_visit_identity' = 'dog_name'
           AND nullif(lower(btrim(r.recovery_payload->>'dog_name')), '') = nullif(lower(btrim(new.dog_name)), ''))
          OR (coalesce(new.raw_payload->>'intro_visit_identity','') <> 'dog_name'
           AND coalesce(r.recovery_payload->>'intro_visit_identity','') <> 'dog_name'
           AND lower(btrim(r.recovery_payload->>'dog_breed')) = lower(btrim(new.dog_breed)))
        )
      )
    );
  RETURN new;
END $$;
COMMIT;
