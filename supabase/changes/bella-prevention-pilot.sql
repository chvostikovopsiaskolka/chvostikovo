-- Additive pilot; no changes to vaccination, review, or booking relations.
begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('passport-prevention-pilot','passport-prevention-pilot',false,1258291,array['image/jpeg']);

create table private.passport_prevention_pilot (
 dog_id bigint not null references public.dogs(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('deworming','external_parasites')),
 valid_until date not null check (valid_until between date '1900-01-01' and date '9999-12-31'),
 photo_path text unique,
 updated_at timestamptz not null default now(),
 primary key (dog_id,user_id,kind),
 check (photo_path is null or photo_path ~
  ('^dogs/' || dog_id || '/' || user_id || '/' || kind || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$'))
);
alter table private.passport_prevention_pilot enable row level security;
revoke all on private.passport_prevention_pilot from public,anon,authenticated,service_role;

create function private.passport_prevention_assert_owner(p_user_id uuid,p_dog_id bigint)
returns void language plpgsql security invoker set search_path='' as $$
begin
  perform 1 from public.dogs d
  join public.customer_owner_links l on l.owner_id=d.owner_id
  join public.customer_profiles p on p.user_id=l.user_id
  join auth.users u on u.id=p.user_id
  where d.id=p_dog_id and d.active and p.status='active' and u.email_confirmed_at is not null
    and l.user_id=p_user_id and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
  for share of d,l,p,u;
  if not found then raise exception 'Prevencia nie je pre tento účet dostupná.'; end if;
end;
$$;
revoke all on function private.passport_prevention_assert_owner(uuid,bigint) from public,anon,authenticated,service_role;

-- The authenticated Edge function pins the exact account and dog with existing
-- pilot identity configuration. The service-only SQL guard checks owner consent scope again.
create function public.portal_passport_prevention_detail(p_user_id uuid,p_dog_id bigint,p_kind text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare record_row private.passport_prevention_pilot%rowtype;
begin
  if p_kind is null or p_kind not in ('deworming','external_parasites')
    then raise exception 'Neplatný typ prevencie.'; end if;
  perform private.passport_prevention_assert_owner(p_user_id,p_dog_id);
  select * into record_row from private.passport_prevention_pilot
    where dog_id=p_dog_id and user_id=p_user_id and kind=p_kind;
  return jsonb_build_object('valid_until',record_row.valid_until,'photo_path',record_row.photo_path,'updated_at',record_row.updated_at);
end;
$$;

create function public.portal_save_passport_prevention(p_user_id uuid,p_dog_id bigint,p_kind text,p_valid_until date,p_photo_path text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare previous_photo text; saved private.passport_prevention_pilot%rowtype;
begin
  if p_kind is null or p_kind not in ('deworming','external_parasites')
     or p_valid_until is null or p_valid_until not between date '1900-01-01' and date '9999-12-31'
    then raise exception 'Skontrolujte typ a dátum prevencie.'; end if;
  perform private.passport_prevention_assert_owner(p_user_id,p_dog_id);
  perform pg_advisory_xact_lock(hashtextextended('passport-prevention:'||p_dog_id||':'||p_user_id||':'||p_kind,0));
  select photo_path into previous_photo from private.passport_prevention_pilot
    where dog_id=p_dog_id and user_id=p_user_id and kind=p_kind for update;
  if p_photo_path is not null and
     (p_photo_path !~ ('^dogs/'||p_dog_id||'/'||p_user_id||'/'||p_kind||'/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$')
       or not exists(select 1 from storage.objects where bucket_id='passport-prevention-pilot' and name=p_photo_path))
    then raise exception 'Fotografia nepatrí k tomuto záznamu.'; end if;
  insert into private.passport_prevention_pilot as record (dog_id,user_id,kind,valid_until,photo_path)
    values (p_dog_id,p_user_id,p_kind,p_valid_until,p_photo_path)
  on conflict (dog_id,user_id,kind) do update set
    valid_until=excluded.valid_until,photo_path=coalesce(excluded.photo_path,record.photo_path),
    updated_at=case when record.valid_until is distinct from excluded.valid_until
                     or (excluded.photo_path is not null and record.photo_path is distinct from excluded.photo_path)
                    then clock_timestamp() else record.updated_at end
  returning * into saved;
  return jsonb_build_object('valid_until',saved.valid_until,'photo_path',saved.photo_path,'updated_at',saved.updated_at,
    'replaced_photo_path',case when saved.photo_path is distinct from previous_photo then previous_photo end);
end;
$$;
revoke all on function public.portal_passport_prevention_detail(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.portal_save_passport_prevention(uuid,bigint,text,date,text) from public,anon,authenticated;
grant execute on function public.portal_passport_prevention_detail(uuid,bigint,text) to service_role;
grant execute on function public.portal_save_passport_prevention(uuid,bigint,text,date,text) to service_role;
-- This dedicated bucket is not directly readable/writable by clients, even if
-- another older Storage policy uses a broad permissive condition.
create policy passport_prevention_pilot_no_clients on storage.objects
 as restrictive for all to anon,authenticated
 using (bucket_id <> 'passport-prevention-pilot')
 with check (bucket_id <> 'passport-prevention-pilot');
commit;
