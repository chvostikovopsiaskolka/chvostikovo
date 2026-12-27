-- Narrow extension of the existing single-vaccine pilot; no new records or
-- changes to the ordinary/bulk vaccination gate. Keep the L4 Edge switch off
-- until an independently approved release validates the actual metadata.
begin;
lock table public.portal_vaccination_review_events_v234, public.vaccination_proofs in access exclusive mode;
do $$
declare
  proof_check text;
  review_check text;
  detail_def text;
  detail_hash text;
begin
  select pg_get_constraintdef(oid) into proof_check from pg_constraint
    where conrelid='public.vaccination_proofs'::regclass
      and conname='vaccination_proofs_passport_vaccination_type_check' and contype='c' and convalidated;
  select pg_get_constraintdef(oid) into review_check from pg_constraint
    where conrelid='public.portal_vaccination_review_events_v234'::regclass
      and conname='passport_review_fields' and contype='c' and convalidated;
  select pg_get_functiondef(oid),md5(prosrc) into detail_def,detail_hash from pg_proc
    where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure;
  if md5(regexp_replace(proof_check,'[[:space:]]+','','g')) is distinct from '6b910fca6efa998346ba5b15347ddb4d'
    or md5(regexp_replace(review_check,'[[:space:]]+','','g')) is distinct from '94bf8b7a978e12b659fbe8aac2dc4304'
    or detail_hash is distinct from '5c3dafd0862ce4aba40d94008a64de19'
    or not exists(select 1 from pg_proc where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure
      and prosecdef and proconfig=array['search_path=""'])
    or has_function_privilege('anon','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute')
    or has_function_privilege('authenticated','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute')
    or not has_function_privilege('service_role','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute') then
    raise exception 'Unexpected single-vaccine pilot baseline. Leave L4 disabled and verify source metadata.';
  end if;

  -- Keep the existing CHECK definitions, replacing only the three-type list.
  execute 'alter table public.vaccination_proofs drop constraint vaccination_proofs_passport_vaccination_type_check, '
    || 'add constraint vaccination_proofs_passport_vaccination_type_check '
    || replace(proof_check,'''kennel_cough''::text','''kennel_cough''::text, ''lepto_l4''::text');
  execute 'alter table public.portal_vaccination_review_events_v234 drop constraint passport_review_fields, '
    || 'add constraint passport_review_fields '
    || replace(review_check,'''kennel_cough''::text','''kennel_cough''::text, ''lepto_l4''::text');
  -- CREATE OR REPLACE retains owner and grants. Only widen the existing type
  -- list; the linked account, active dog and allowed-dog checks stay intact.
  execute replace(detail_def,'''rabies'',''infectious'',''kennel_cough''','''rabies'',''infectious'',''kennel_cough'',''lepto_l4''');
end $$;
commit;
