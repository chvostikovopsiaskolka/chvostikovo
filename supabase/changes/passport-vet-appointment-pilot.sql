-- Bellin pilot only. Candidate: no scheduler installation or notification enqueue here.
begin;
create table private.passport_vet_appointment_v1 (
  dog_id bigint primary key references public.dogs(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  appointment_id uuid not null unique,
  revision integer not null check (revision>0),
  scheduled_on date not null,
  scheduled_time time(0) not null,
  purpose text not null check (purpose in ('vaccination','other')),
  clinic_name text not null check (char_length(btrim(clinic_name)) between 1 and 150),
  status text not null check(status in ('planned','cancelled'))
);
alter table private.passport_vet_appointment_v1 enable row level security;
revoke all on private.passport_vet_appointment_v1 from public,anon,authenticated;

create function private.passport_vet_appointment_owner_v1(p_user_id uuid,p_dog_id bigint)
returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.dogs d join public.customer_owner_links l on l.owner_id=d.owner_id
join public.customer_profiles p on p.user_id=l.user_id join auth.users u on u.id=p.user_id
where d.id=p_dog_id and d.active and p.status='active' and u.email_confirmed_at is not null
and l.user_id=p_user_id and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids)))
$$;
revoke all on function private.passport_vet_appointment_owner_v1(uuid,bigint) from public,anon,authenticated;
create function public.portal_passport_vet_appointment_v1(p_user_id uuid,p_dog_id bigint,p_action text,
  p_appointment_id uuid default null,p_expected_revision integer default null,p_scheduled_on date default null,
  p_scheduled_time time default null,p_purpose text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a private.passport_vet_appointment_v1%rowtype; local_now timestamp:=clock_timestamp() at time zone 'Europe/Bratislava';
  clinic text; old_id uuid; old_revision integer;
begin
  if not private.passport_vet_appointment_owner_v1(p_user_id,p_dog_id) then raise exception 'Termín nie je dostupný.' using errcode='42501';end if;
  if p_action not in ('get','save','cancel') or p_action is null then raise exception 'Skontrolujte dátum a čas termínu.' using errcode='22023';end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('passport-vet-appointment:'||p_dog_id::text,0));
  select * into a from private.passport_vet_appointment_v1 where dog_id=p_dog_id for update;
  if a.dog_id is not null and a.recipient_user_id<>p_user_id then raise exception 'Termín nie je dostupný.' using errcode='42501';end if;
  if p_action='get' then return case when a.dog_id is null then null else (to_jsonb(a)-'recipient_user_id')||jsonb_build_object('scheduled_time',left(a.scheduled_time::text,5)) end;end if;
  if p_appointment_id is null or p_expected_revision is null then raise exception 'Skontrolujte dátum a čas termínu.' using errcode='22023';end if;
  -- Same request after a lost response returns the existing result; changed requests require exact revision.
  if a.appointment_id=p_appointment_id and ((p_action='cancel' and a.status='cancelled') or
      (p_action='save' and a.status='planned' and a.scheduled_on=p_scheduled_on and a.scheduled_time=p_scheduled_time and a.purpose=p_purpose)) then
    return (to_jsonb(a)-'recipient_user_id')||jsonb_build_object('scheduled_time',left(a.scheduled_time::text,5));
  end if;
  if coalesce(a.revision,0)<>p_expected_revision then raise exception 'Termín sa zmenil. Znova otvorte preukaz.' using errcode='40001';end if;
  old_id:=a.appointment_id;old_revision:=a.revision;
  if p_action='cancel' then
    if a.appointment_id is distinct from p_appointment_id or a.status is distinct from 'planned' then raise exception 'Termín sa zmenil. Znova otvorte preukaz.' using errcode='40001';end if;
    update private.passport_vet_appointment_v1 set status='cancelled',revision=revision+1 where dog_id=p_dog_id returning * into a;
  else
    if p_scheduled_on is null or p_scheduled_time is null or p_purpose is null or p_purpose not in ('vaccination','other') or
       p_scheduled_on<local_now::date or p_scheduled_on>local_now::date+366 or p_scheduled_on+p_scheduled_time<=local_now or
       extract(second from p_scheduled_time)<>0 or ((p_scheduled_on+p_scheduled_time) at time zone 'Europe/Bratislava') at time zone 'Europe/Bratislava'<>p_scheduled_on+p_scheduled_time then
       raise exception 'Skontrolujte dátum a čas termínu.' using errcode='22023';end if;
    if a.status='planned' and a.scheduled_on>=local_now::date and a.appointment_id is distinct from p_appointment_id then raise exception 'Termín sa zmenil. Znova otvorte preukaz.' using errcode='40001';end if;
    if a.status='cancelled' and a.appointment_id=p_appointment_id then raise exception 'Termín sa zmenil. Znova otvorte preukaz.' using errcode='40001';end if;
    select clinic_name into clinic from private.passport_vet_contact where dog_id=p_dog_id;
    if clinic is null then raise exception 'Najprv pridajte svojho veterinára.' using errcode='22023';end if;
    insert into private.passport_vet_appointment_v1(dog_id,recipient_user_id,appointment_id,revision,scheduled_on,scheduled_time,purpose,clinic_name,status)
    values(p_dog_id,p_user_id,p_appointment_id,coalesce(a.revision,0)+1,p_scheduled_on,p_scheduled_time,p_purpose,clinic,'planned')
    on conflict(dog_id) do update set appointment_id=excluded.appointment_id,revision=excluded.revision,scheduled_on=excluded.scheduled_on,
      scheduled_time=excluded.scheduled_time,purpose=excluded.purpose,clinic_name=excluded.clinic_name,status='planned' returning * into a;
  end if;
  -- Expire old in-app notices, preserve dedupe ledger; no operational writes outside this feature.
  if old_id is not null then update public.portal_notifications n set visible_until=local_now::date-1,read_at=coalesce(n.read_at,clock_timestamp())
    where n.recipient_user_id=p_user_id and n.event_key like 'vet-appointment:'||old_id::text||':'||old_revision::text||':%';end if;
  return (to_jsonb(a)-'recipient_user_id')||jsonb_build_object('scheduled_time',left(a.scheduled_time::text,5));
end $$;
revoke all on function public.portal_passport_vet_appointment_v1(uuid,bigint,text,uuid,integer,date,time,text) from public,anon,authenticated;
grant execute on function public.portal_passport_vet_appointment_v1(uuid,bigint,text,uuid,integer,date,time,text) to service_role;

-- Only insert after explicitly enabling the separate cron on a verified environment.
create function private.enqueue_vet_appointment_v1(p_now timestamptz default clock_timestamp())
returns integer language plpgsql security definer set search_path='' as $$
declare local_now timestamp:=p_now at time zone 'Europe/Bratislava'; inserted integer;
begin
  if p_now is null then return 0;end if;
  with eligible as (
    select a.* from private.passport_vet_appointment_v1 a
    where a.status='planned' and private.passport_vet_appointment_owner_v1(a.recipient_user_id,a.dog_id)
      and ((a.scheduled_on=local_now::date+1 and local_now::time>=time '08:00') or
           (a.scheduled_on=local_now::date and a.purpose='vaccination' and local_now>=a.scheduled_on+a.scheduled_time))
    for update of a
  ), notices as (
    select a.*,case when a.scheduled_on=local_now::date+1 then 'before' else 'vaccination' end as stage from eligible a
  ) insert into public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,visible_until,push_title,push_body)
  select recipient_user_id,case stage when 'before' then 'vet_appointment_before' else 'vet_appointment_vaccination' end,
    case stage when 'before' then 'Zajtra máte termín u veterinára' else 'Aktualizujte očkovania po návšteve' end,
    case stage when 'before' then 'Dohodnutý termín je zajtra o '||left(scheduled_time::text,5)||'.' else 'Ak ste boli na očkovaní, doplňte novú platnosť a fotografiu v preukaze psíka.' end,
    'dog',dog_id,'vet-appointment:'||appointment_id||':'||revision||':'||stage,local_now::date,local_now::date,
    'Chvostíkovo','Máte pripomienku k preukazu psíka.'
    from notices n where not exists(select from public.portal_notifications old where old.recipient_user_id=n.recipient_user_id and
      old.event_key like 'vet-appointment:'||n.appointment_id::text||':%:'||n.stage and old.visible_from=local_now::date)
  on conflict(recipient_user_id,event_key) where event_key is not null do nothing;
  get diagnostics inserted=row_count;return inserted;
end $$;
revoke all on function private.enqueue_vet_appointment_v1(timestamptz) from public,anon,authenticated;
-- Recheck exact event and active owner before queued webhook delivery; generic push text remains unchanged.
create function public.portal_vet_appointment_push_current_v1(p_user_id uuid,p_dog_id bigint,p_event_key text)
returns boolean language sql stable security definer set search_path='' as $$
select exists(select from private.passport_vet_appointment_v1 a where a.dog_id=p_dog_id and a.recipient_user_id=p_user_id and a.status='planned'
  and private.passport_vet_appointment_owner_v1(p_user_id,p_dog_id) and (
   p_event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':before' and a.scheduled_on=(clock_timestamp() at time zone 'Europe/Bratislava')::date+1 or
   p_event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':vaccination' and a.purpose='vaccination' and a.scheduled_on=(clock_timestamp() at time zone 'Europe/Bratislava')::date))
$$;
revoke all on function public.portal_vet_appointment_push_current_v1(uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.portal_vet_appointment_push_current_v1(uuid,bigint,text) to service_role;
commit;
