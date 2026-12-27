-- Disable PASSPORT_VACCINE_L4_PILOT_ENABLED first. Do not remove actual
-- proposals, decisions, proofs or medical history; leave the extension in
-- place if it has been used. Ordinary L4 records do not prevent rollback.
begin;
lock table public.portal_vaccination_review_events_v234, public.vaccination_proofs in access exclusive mode;
do $$
declare
  proof_check text;
  review_check text;
  detail_def text;
  detail_hash text;
begin
  if exists (select 1 from public.portal_vaccination_review_events_v234
      where vaccination_type='lepto_l4' and passport_upload_id is not null)
    or exists (select 1 from public.vaccination_proofs where passport_vaccination_type='lepto_l4') then
    raise exception 'L4 pilot data exists. Keep the extension and turn off the feature.';
  end if;
  select pg_get_constraintdef(oid) into proof_check from pg_constraint
    where conrelid='public.vaccination_proofs'::regclass
      and conname='vaccination_proofs_passport_vaccination_type_check' and contype='c' and convalidated;
  select pg_get_constraintdef(oid) into review_check from pg_constraint
    where conrelid='public.portal_vaccination_review_events_v234'::regclass
      and conname='passport_review_fields' and contype='c' and convalidated;
  select pg_get_functiondef(oid),md5(prosrc) into detail_def,detail_hash from pg_proc
    where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure;
  if md5(regexp_replace(proof_check,'[[:space:]]+','','g')) is distinct from 'd9d599f5c6ae6c321f8252821f3a3a94'
    or md5(regexp_replace(review_check,'[[:space:]]+','','g')) is distinct from '017bb8a337750762bc63f72725e4726c'
    or detail_hash is distinct from '31c79b3323eef84d0c1fa261d679b04d'
    or not exists(select 1 from pg_proc where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure
      and prosecdef and proconfig=array['search_path=""'])
    or has_function_privilege('anon','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute')
    or has_function_privilege('authenticated','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute')
    or not has_function_privilege('service_role','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute') then
    raise exception 'Unexpected L4 pilot baseline. Leave L4 disabled and verify source metadata.';
  end if;
  execute 'alter table public.vaccination_proofs drop constraint vaccination_proofs_passport_vaccination_type_check, '
    || 'add constraint vaccination_proofs_passport_vaccination_type_check '
    || replace(proof_check,', ''lepto_l4''::text','');
  execute 'alter table public.portal_vaccination_review_events_v234 drop constraint passport_review_fields, '
    || 'add constraint passport_review_fields '
    || replace(review_check,', ''lepto_l4''::text','');
  execute replace(detail_def,'''rabies'',''infectious'',''kennel_cough'',''lepto_l4''','''rabies'',''infectious'',''kennel_cough''');
end $$;
commit;
