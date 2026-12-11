-- Isolated PostgreSQL fixture only; never execute against production.
BEGIN;
DO $test$
DECLARE
  target_id bigint;
  name_match uuid := 'b0000000-0000-4000-8000-000000000001';
  other_dog uuid := 'b0000000-0000-4000-8000-000000000002';
  old_breed uuid := 'b0000000-0000-4000-8000-000000000003';
  other_phone uuid := 'b0000000-0000-4000-8000-000000000004';
  phone_fixture text := '+421900000271';
BEGIN
  INSERT INTO public.web_form_recoveries_v273
    (attempt_id, form_type, owner_name, phone, source_ref, error_stage, recovery_payload)
  VALUES
    (name_match, 'lead', NULL, phone_fixture, '/', 'received', '{"lead_variant":"intro_visit","intro_visit_identity":"dog_name","dog_name":" Bodka "}'),
    (other_dog, 'lead', NULL, phone_fixture, '/', 'received', '{"lead_variant":"intro_visit","intro_visit_identity":"dog_name","dog_name":"Iris"}'),
    (old_breed, 'lead', NULL, phone_fixture, '/', 'received', '{"lead_variant":"intro_visit","dog_breed":"Bodka"}'),
    (other_phone, 'lead', NULL, '+421900000272', '/', 'received', '{"lead_variant":"intro_visit","intro_visit_identity":"dog_name","dog_name":"Bodka"}');
  INSERT INTO public.web_form_submissions(form_type, phone, dog_name, consent, interest_reason, raw_payload)
  VALUES ('lead', phone_fixture, 'BODKA', true, 'Chcem sa informovať o škôlke',
      '{"lead_variant":"intro_visit","intro_visit_identity":"dog_name"}')
  RETURNING id INTO target_id;
  IF NOT EXISTS (SELECT 1 FROM public.web_form_recoveries_v273 WHERE attempt_id=name_match AND resolved_submission_id=target_id AND recovery_payload='{}') THEN
    RAISE EXCEPTION 'A matching dog name and phone must resolve the recovery';
  END IF;
  IF EXISTS (SELECT 1 FROM public.web_form_recoveries_v273 WHERE attempt_id IN (other_dog, old_breed, other_phone) AND resolved_submission_id IS NOT NULL) THEN
    RAISE EXCEPTION 'A different dog, identity strategy or phone must not resolve the recovery';
  END IF;
END;
$test$;
ROLLBACK;
