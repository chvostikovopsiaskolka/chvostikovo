-- Exact function definition rollback only. No data migration.
begin;
do $guard$
declare detail_def text; detail_hash text;
begin
  select pg_get_functiondef(oid),md5(prosrc) into detail_def,detail_hash from pg_proc
    where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure;
  if detail_hash is distinct from '77fecf6952ca2587dd8c2d165f6b8fdf'
    or not exists(select 1 from pg_proc where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure
      and prosecdef and proconfig=array['search_path=""'] and pg_get_userbyid(proowner)='postgres'
      and proacl::text='{postgres=X/postgres,service_role=X/postgres}')
    or has_function_privilege('anon','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute')
    or has_function_privilege('authenticated','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute')
    or not has_function_privilege('service_role','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute') then
    raise exception 'Unexpected single-vaccine pending-proof baseline.';
  end if;
  if position($delta$    'pending_proof_path', (select case when count(*)=1 then min(o.name) else null end
      from public.portal_vaccination_review_events_v234 e
      join storage.objects o on o.bucket_id='vaccination-proof-photos'
       and o.name=format('dogs/%s/passport-drafts/%s/%s.jpg',e.dog_id,e.vaccination_type,e.passport_upload_id)
       and o.archived_at is null and not coalesce(o.is_delete_marker,false)
       and o.created_at<=e.created_at and o.created_at>=e.created_at-interval '24 hours'
      where e.dog_id=p_dog_id and e.vaccination_type=p_type and e.passport_submitted_by=p_user_id
        and e.passport_upload_id is not null and e.review_status='pending' and e.passport_decision is null),
$delta$ in detail_def)=0 then raise exception 'Missing pending-proof block.';end if;
  execute replace(detail_def,$delta$    'pending_proof_path', (select case when count(*)=1 then min(o.name) else null end
      from public.portal_vaccination_review_events_v234 e
      join storage.objects o on o.bucket_id='vaccination-proof-photos'
       and o.name=format('dogs/%s/passport-drafts/%s/%s.jpg',e.dog_id,e.vaccination_type,e.passport_upload_id)
       and o.archived_at is null and not coalesce(o.is_delete_marker,false)
       and o.created_at<=e.created_at and o.created_at>=e.created_at-interval '24 hours'
      where e.dog_id=p_dog_id and e.vaccination_type=p_type and e.passport_submitted_by=p_user_id
        and e.passport_upload_id is not null and e.review_status='pending' and e.passport_decision is null),
$delta$,'');
  if (select md5(prosrc) from pg_proc where oid='public.portal_passport_vaccine_detail(uuid,bigint,text)'::regprocedure) is distinct from '31c79b3323eef84d0c1fa261d679b04d' then raise exception 'Unexpected pending-proof rollback.';end if;
end $guard$;
commit;
