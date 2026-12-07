-- Synthetic candidate. Production prerequisites are recorded in docs/passport-single-vaccine-pilot.md.
begin;

do $$
begin
  if not exists (
    select 1 from pg_attribute where attrelid='public.portal_vaccination_review_events_v234'::regclass
      and attname='new_valid_until' and not attnotnull and not attisdropped
  ) or not exists (
    select 1 from pg_constraint c join pg_index i on i.indexrelid=c.conindid
      where c.conrelid='public.portal_vaccination_review_events_v234'::regclass and c.contype='u'
        and pg_get_constraintdef(c.oid)='UNIQUE (dog_id, vaccination_type, new_valid_until)'
        and not i.indnullsnotdistinct
  ) then raise exception 'Unexpected vaccination review key. Check the baseline before enabling the pilot.'; end if;
end;
$$;

alter table public.vaccination_proofs add column passport_vaccination_type text
  check (passport_vaccination_type in ('rabies','infectious','kennel_cough'));

alter table public.portal_vaccination_review_events_v234
  add column passport_upload_id uuid unique,
  add column passport_submitted_by uuid,
  add column passport_proposed_until date,
  add column passport_baseline_token text,
  add column passport_decision text,
  add constraint passport_review_fields check (
    (passport_upload_id is null and passport_submitted_by is null and passport_proposed_until is null
     and passport_baseline_token is null and passport_decision is null)
    or (passport_upload_id is not null and passport_submitted_by is not null and passport_proposed_until is not null and passport_baseline_token is not null
        and new_valid_until is null and vaccination_type in ('rabies','infectious','kennel_cough')
        and ((review_status='pending' and passport_decision is null)
             or (review_status='reviewed' and passport_decision is not null and passport_decision in ('approved','rejected'))))
  );
create unique index passport_pending_review_per_type on public.portal_vaccination_review_events_v234
  (dog_id, vaccination_type) where passport_upload_id is not null and review_status = 'pending';

alter table public.vaccination_proofs add column passport_review_event_id bigint unique
  references public.portal_vaccination_review_events_v234(id);
alter table public.vaccination_proofs add constraint passport_approved_proof_scope
  check ((passport_vaccination_type is null or is_current is false)
    and (passport_review_event_id is null or passport_vaccination_type is not null));
create unique index passport_verified_proof_per_type on public.vaccination_proofs
  (dog_id, passport_vaccination_type) where passport_review_event_id is null and passport_vaccination_type is not null;

-- An approved passport document stays out of the shared gallery and cannot be
-- mistaken for fresh evidence in a later, unrelated bulk update.
create function private.passport_vaccine_baseline(p_dog_id bigint, p_type text)
returns text language sql stable set search_path='' as $$
  select encode(sha256(convert_to(coalesce(string_agg(to_jsonb(v)::text || ':' || v.xmin::text, '|' order by to_jsonb(v)::text,v.xmin::text),'') || ':' ||
    coalesce((select to_jsonb(s)::text || ':' || s.xmin::text from private.vaccination_state_v234 s
      where s.dog_id=p_dog_id and s.vaccination_type=p_type),''),'UTF8')),'hex')
  from public.vaccinations v where v.dog_id=p_dog_id and v.vaccination_type=p_type;
$$;
revoke all on function private.passport_vaccine_baseline(bigint,text) from public,anon,authenticated;

create function public.portal_passport_vaccine_detail(p_user_id uuid, p_dog_id bigint, p_type text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_type is null or p_type not in ('rabies','infectious','kennel_cough') or not exists (
    select 1 from public.dogs d
    join public.customer_owner_links l on l.owner_id=d.owner_id
    join public.customer_profiles p on p.user_id=l.user_id
    join auth.users u on u.id=p.user_id
    where d.id=p_dog_id and d.active and p.status='active' and u.email_confirmed_at is not null
      and l.user_id=p_user_id and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
  ) then raise exception 'Táto úprava nie je dostupná.'; end if;

  return jsonb_build_object(
    'proof_path', coalesce((select p.storage_path from public.vaccination_proofs p
      join private.vaccination_state_v234 s on s.dog_id=p.dog_id and s.vaccination_type=p.passport_vaccination_type and s.date_proof_id=p.id
      where p.dog_id=p_dog_id and p.passport_vaccination_type=p_type and p.passport_review_event_id is not null),
      (select storage_path from public.vaccination_proofs
        where dog_id=p_dog_id and is_current is false and passport_review_event_id is null and passport_vaccination_type=p_type)),
    'pending_until', (select passport_proposed_until from public.portal_vaccination_review_events_v234
      where dog_id=p_dog_id and vaccination_type=p_type and passport_submitted_by=p_user_id
        and passport_upload_id is not null and review_status='pending')
  );
end;
$$;

create function public.portal_submit_passport_vaccine(
  p_user_id uuid, p_dog_id bigint, p_type text, p_upload_id uuid,
  p_valid_until date, p_previous_valid_until date
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  previous_date date;
  replay public.portal_vaccination_review_events_v234%rowtype;
begin
  -- Serialize with the legacy save RPC and keep authorization in the write transaction.
  perform 1 from public.dogs where id=p_dog_id for update;
  perform 1 from public.customer_owner_links l join public.dogs d on d.owner_id=l.owner_id
    where l.user_id=p_user_id and d.id=p_dog_id for share of l;
  perform 1 from public.customer_profiles where user_id=p_user_id for share;
  perform 1 from auth.users where id=p_user_id for share;
  perform public.portal_passport_vaccine_detail(p_user_id,p_dog_id,p_type);

  select * into replay from public.portal_vaccination_review_events_v234 where passport_upload_id=p_upload_id;
  if found then
    if replay.dog_id=p_dog_id and replay.vaccination_type=p_type and replay.passport_submitted_by=p_user_id
       and replay.passport_proposed_until=p_valid_until
       and replay.previous_valid_until is not distinct from p_previous_valid_until and replay.review_status='pending'
    then return jsonb_build_object('pending_until',replay.passport_proposed_until); end if;
    raise exception 'Tento doklad už bol použitý.';
  end if;

  select max(valid_until) into previous_date from public.vaccinations where dog_id=p_dog_id and vaccination_type=p_type;
  if previous_date is distinct from p_previous_valid_until then raise exception 'Platnosť sa zmenila. Obnovte prehľad.'; end if;
  if p_valid_until is null or p_valid_until<'0001-01-01'::date or p_valid_until>'9999-12-31'::date
     or p_valid_until<(now() at time zone 'Europe/Bratislava')::date
     or p_valid_until is not distinct from previous_date then raise exception 'Zadajte nový platný dátum.'; end if;
  if not exists (
    select 1 from storage.objects where bucket_id='vaccination-proof-photos'
      and name=format('dogs/%s/passport-drafts/%s/%s.jpg',p_dog_id,p_type,p_upload_id)
      and created_at>=now()-interval '24 hours'
  ) then raise exception 'Nahrajte novú fotografiu pre toto očkovanie.'; end if;

  -- NULL avoids a collision with the existing legacy key and its ON CONFLICT target.
  -- The independent proposal date is displayed only for this discriminator.
  insert into public.portal_vaccination_review_events_v234
    (dog_id,vaccination_type,previous_valid_until,new_valid_until,passport_upload_id,passport_submitted_by,passport_proposed_until,passport_baseline_token)
  values (p_dog_id,p_type,previous_date,null,p_upload_id,p_user_id,p_valid_until,private.passport_vaccine_baseline(p_dog_id,p_type));
  return jsonb_build_object('pending_until',p_valid_until);
end;
$$;

revoke all on function public.portal_passport_vaccine_detail(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.portal_submit_passport_vaccine(uuid,bigint,text,uuid,date,date) from public,anon,authenticated;
grant execute on function public.portal_passport_vaccine_detail(uuid,bigint,text) to service_role;
grant execute on function public.portal_submit_passport_vaccine(uuid,bigint,text,uuid,date,date) to service_role;
commit;
