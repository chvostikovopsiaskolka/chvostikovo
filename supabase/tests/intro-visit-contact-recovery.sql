-- Run only on an isolated database fixture with the recovery candidate applied.
-- The surrounding transaction keeps all synthetic rows and outbox entries local.
BEGIN;
DO $test$
DECLARE
  lead_id bigint;
  named_id bigint;
  matching_id uuid := '00000000-0000-4000-8000-000000000001';
  other_breed_id uuid := '00000000-0000-4000-8000-000000000002';
  named_recovery_id uuid := '00000000-0000-4000-8000-000000000003';
  token text := repeat('a', 64);
  first_phone text := '+421000000001';
  new_phone text := '+421000000002';
  correction jsonb;
BEGIN
  INSERT INTO public.web_form_recoveries_v273
    (attempt_id, form_type, owner_name, phone, source_ref, error_stage, recovery_payload)
  VALUES
    (matching_id, 'lead', NULL, first_phone, '/', 'received', '{"lead_variant":"intro_visit","dog_breed":"labrador"}'),
    (other_breed_id, 'lead', NULL, first_phone, '/', 'received', '{"lead_variant":"intro_visit","dog_breed":"collie"}'),
    (named_recovery_id, 'lead', 'Fixture Named', first_phone, '/', 'received', '{}');

  INSERT INTO public.web_form_submissions
    (form_type, phone, dog_breed, consent, interest_reason, raw_payload)
  VALUES
    ('lead', first_phone, 'Labrador', true, 'EN · I just want more information',
     jsonb_build_object('lead_variant','intro_visit','_phone_edit_hash',token))
  RETURNING id INTO lead_id;

  IF NOT EXISTS (SELECT 1 FROM public.web_form_recoveries_v273
    WHERE attempt_id=matching_id AND resolved_submission_id=lead_id AND recovery_payload='{}') THEN
    RAISE EXCEPTION 'Anonymous recovery did not resolve and clear its data';
  END IF;
  IF EXISTS (SELECT 1 FROM public.web_form_recoveries_v273
    WHERE attempt_id IN (other_breed_id,named_recovery_id) AND resolved_submission_id IS NOT NULL) THEN
    RAISE EXCEPTION 'A different contact or breed was incorrectly resolved';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.web_form_sms_outbox
    WHERE submission_id=lead_id AND owner_name IS NULL AND language='en'
      AND available_at>=now()+interval '1 minute 59 seconds') THEN
    RAISE EXCEPTION 'Anonymous lead did not inherit the correct SMS language and delay';
  END IF;

  correction := public.correct_web_lead_phone_once(lead_id,token,new_phone);
  IF correction IS DISTINCT FROM '{"ok":true,"sms_queued":true}'::jsonb OR NOT EXISTS (
    SELECT 1 FROM public.web_form_submissions s JOIN public.web_form_sms_outbox o ON o.submission_id=s.id
    WHERE s.id=lead_id AND s.phone=new_phone AND o.phone=new_phone
      AND s.owner_name IS NULL AND o.available_at>=s.created_at+interval '2 minutes'
  ) THEN
    RAISE EXCEPTION 'Correction changed the record or lost the original SMS delay';
  END IF;
  IF public.correct_web_lead_phone_once(lead_id,token,first_phone) IS DISTINCT FROM '{"ok":false}'::jsonb THEN
    RAISE EXCEPTION 'Correction token was reusable';
  END IF;
  IF (SELECT count(*) FROM public.web_form_sms_outbox WHERE submission_id=lead_id) <> 1 THEN
    RAISE EXCEPTION 'Correction duplicated the outbox entry';
  END IF;

  INSERT INTO public.web_form_submissions (form_type,owner_name,phone,consent,raw_payload)
  VALUES ('lead','fixture named',first_phone,true,'{}') RETURNING id INTO named_id;
  IF NOT EXISTS (SELECT 1 FROM public.web_form_recoveries_v273
    WHERE attempt_id=named_recovery_id AND resolved_submission_id=named_id) THEN
    RAISE EXCEPTION 'Legacy named recovery no longer resolves';
  END IF;

  BEGIN
    INSERT INTO public.web_form_recoveries_v273
      (attempt_id,form_type,phone,source_ref,error_stage,recovery_payload)
    VALUES ('00000000-0000-4000-8000-000000000004','application',first_phone,'/','received','{}');
    RAISE EXCEPTION 'Application recovery accepted a missing owner';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END;
$test$;
ROLLBACK;
