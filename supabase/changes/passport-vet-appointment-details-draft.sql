-- Candidate only. Independent from 30-minute follow-up; no scheduling or notification writes during installation.
begin;
create table private.passport_vet_details_config_v1 (
 singleton boolean primary key default true check(singleton), enabled boolean not null default false,
 pilot_user_id uuid references auth.users(id) on delete cascade, pilot_dog_id bigint references public.dogs(id) on delete cascade,
 check(not enabled or (pilot_user_id is not null and pilot_dog_id is not null))
);
insert into private.passport_vet_details_config_v1(singleton) values(true);
create table private.passport_vet_appointment_details_v1 (
 dog_id bigint primary key references private.passport_vet_appointment_v1(dog_id) on delete cascade,
 recipient_user_id uuid not null references auth.users(id) on delete cascade,
 appointment_id uuid not null, appointment_revision integer not null check(appointment_revision>0),
 vaccination_type text check(vaccination_type in ('rabies','infectious','kennel_cough')),
 other_reason text check(char_length(other_reason) between 1 and 200 and other_reason=btrim(other_reason) and other_reason !~ '[[:cntrl:]]'),
 check((vaccination_type is not null and other_reason is null) or (vaccination_type is null and other_reason is not null))
);
alter table private.passport_vet_details_config_v1 enable row level security;
alter table private.passport_vet_appointment_details_v1 enable row level security;
revoke all on private.passport_vet_details_config_v1,private.passport_vet_appointment_details_v1 from public,anon,authenticated;
create function public.portal_passport_vet_details_capability_v1(p_user uuid,p_dog bigint)
returns boolean language sql stable security definer set search_path='' as $$
 select private.passport_vet_appointment_owner_v1(p_user,p_dog) and exists(select from private.passport_vet_details_config_v1 c where c.enabled and c.pilot_user_id=p_user and c.pilot_dog_id=p_dog)
$$;
revoke all on function public.portal_passport_vet_details_capability_v1(uuid,bigint) from public,anon,authenticated;
grant execute on function public.portal_passport_vet_details_capability_v1(uuid,bigint) to service_role;
-- V1 updates invalidate old exact metadata and remove sensitive stale reasons, including when a legacy client edits/cancels.
create function private.passport_vet_details_retire_v1()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.revision is distinct from old.revision or new.appointment_id is distinct from old.appointment_id or new.recipient_user_id is distinct from old.recipient_user_id or new.status<>'planned' then
 delete from private.passport_vet_appointment_details_v1 where dog_id=old.dog_id;
 end if;
 return new;
end $$;
revoke all on function private.passport_vet_details_retire_v1() from public,anon,authenticated;
create trigger passport_vet_details_retire_v1 after update on private.passport_vet_appointment_v1 for each row execute function private.passport_vet_details_retire_v1();
create function public.portal_passport_vet_appointment_details_v1(p_user_id uuid,p_dog_id bigint,p_action text,
 p_appointment_id uuid default null,p_expected_revision integer default null,p_scheduled_on date default null,
 p_scheduled_time time default null,p_purpose text default null,p_vaccination_type text default null,p_other_reason text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a jsonb; previous private.passport_vet_appointment_v1%rowtype; detail private.passport_vet_appointment_details_v1%rowtype;
 reason text; old_revision int; stamp timestamptz:=clock_timestamp();
begin
 if not public.portal_passport_vet_details_capability_v1(p_user_id,p_dog_id) then raise exception 'Appointment unavailable' using errcode='42501';end if;
 if p_action='save' then
  reason:=nullif(btrim(p_other_reason),'');
  if p_purpose is null or p_purpose not in ('vaccination','other') or
   (p_purpose='vaccination' and (p_vaccination_type is null or p_vaccination_type not in ('rabies','infectious','kennel_cough') or reason is not null)) or
   (p_purpose='other' and p_vaccination_type is not null) or
   (p_other_reason is not null and (char_length(p_other_reason)>200 or p_other_reason~'[[:cntrl:]]'))
   then raise exception 'Invalid appointment details' using errcode='22023';end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('passport-vet-appointment:'||p_dog_id::text,0));
 -- Revalidate after the same serialization boundary used by V1.
 if not public.portal_passport_vet_details_capability_v1(p_user_id,p_dog_id) then raise exception 'Appointment unavailable' using errcode='42501';end if;
 select * into previous from private.passport_vet_appointment_v1 where dog_id=p_dog_id and recipient_user_id=p_user_id for update;
 select * into detail from private.passport_vet_appointment_details_v1 where dog_id=p_dog_id and recipient_user_id=p_user_id and appointment_id=previous.appointment_id and appointment_revision=previous.revision;
 old_revision:=previous.revision;
 a:=public.portal_passport_vet_appointment_v1(p_user_id,p_dog_id,p_action,p_appointment_id,p_expected_revision,p_scheduled_on,p_scheduled_time,p_purpose);
 if a is null then return null;end if;
 if p_action='save' and (a->>'revision')::int=old_revision and (detail.vaccination_type is distinct from p_vaccination_type or detail.other_reason is distinct from reason) then
  if old_revision is distinct from p_expected_revision then raise exception 'Appointment changed' using errcode='40001';end if;
  update private.passport_vet_appointment_v1 set revision=revision+1 where dog_id=p_dog_id returning revision into previous.revision;
  update public.portal_notifications set visible_until=(stamp at time zone 'Europe/Bratislava')::date-1,read_at=coalesce(read_at,stamp) where recipient_user_id=p_user_id and event_key like 'vet-appointment:'||p_appointment_id::text||':'||old_revision::text||':%';
  a:=jsonb_set(a,'{revision}',to_jsonb(previous.revision));
 end if;
 if p_action='save' then
  if p_vaccination_type is not null or reason is not null then
   insert into private.passport_vet_appointment_details_v1 values(p_dog_id,p_user_id,(a->>'appointment_id')::uuid,(a->>'revision')::int,p_vaccination_type,reason)
   on conflict(dog_id) do update set recipient_user_id=excluded.recipient_user_id,appointment_id=excluded.appointment_id,appointment_revision=excluded.appointment_revision,vaccination_type=excluded.vaccination_type,other_reason=excluded.other_reason;
  else delete from private.passport_vet_appointment_details_v1 where dog_id=p_dog_id and recipient_user_id=p_user_id;end if;
 elsif p_action='cancel' then delete from private.passport_vet_appointment_details_v1 where dog_id=p_dog_id and recipient_user_id=p_user_id;end if;
 select * into detail from private.passport_vet_appointment_details_v1 where dog_id=p_dog_id and recipient_user_id=p_user_id and appointment_id=(a->>'appointment_id')::uuid and appointment_revision=(a->>'revision')::int;
 return a||jsonb_build_object('vaccination_type',detail.vaccination_type,'other_reason',detail.other_reason);
end $$;
revoke all on function public.portal_passport_vet_appointment_details_v1(uuid,bigint,text,uuid,integer,date,time,text,text,text) from public,anon,authenticated;
grant execute on function public.portal_passport_vet_appointment_details_v1(uuid,bigint,text,uuid,integer,date,time,text,text,text) to service_role;
-- No client vaccine kind, date, revision or URL trusted; generic old notices resolve to existing generic screen.
create function public.portal_passport_vet_notice_details_v1(p_user uuid,p_dog bigint,p_notice bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare n public.portal_notifications%rowtype; a private.passport_vet_appointment_v1%rowtype; k text; local_now timestamp:=clock_timestamp() at time zone 'Europe/Bratislava';
begin
 if not public.portal_passport_vet_details_capability_v1(p_user,p_dog) then return null;end if;
 select * into n from public.portal_notifications where id=p_notice and recipient_user_id=p_user and entity_type='dog' and entity_id=p_dog and visible_from<=local_now::date and visible_until>=local_now::date;
 if not found or n.notification_type not in ('vet_appointment_before','vet_appointment_vaccination') then return null;end if;
 if not public.portal_vet_appointment_push_current_v1(p_user,p_dog,n.event_key) then return null;end if;
 select * into a from private.passport_vet_appointment_v1 where dog_id=p_dog and recipient_user_id=p_user and status='planned';
 if not found then return null;end if;
 if n.notification_type='vet_appointment_before' and n.event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':before' and a.scheduled_on=local_now::date+1 and local_now::time>=time '08:00' then
  return jsonb_build_object('route','appointment','vaccination_type',null);
 elsif n.notification_type='vet_appointment_vaccination' and n.event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':vaccination' and a.purpose='vaccination' and a.scheduled_on=local_now::date and local_now>=a.scheduled_on+a.scheduled_time then
  select d.vaccination_type into k from private.passport_vet_appointment_details_v1 d where d.dog_id=p_dog and d.recipient_user_id=p_user and d.appointment_id=a.appointment_id and d.appointment_revision=a.revision;
  return jsonb_build_object('route','vaccines','vaccination_type',k);
 end if;
 return null;
end $$;
revoke all on function public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint) from public,anon,authenticated;
grant execute on function public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint) to service_role;
commit;
