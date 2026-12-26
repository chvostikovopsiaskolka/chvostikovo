-- CANDIDATE ONLY. No binding, flag, cron, push, existing data or storage change on install.
begin;
create table private.passport_prevention_config_v2 (
 singleton boolean primary key default true check(singleton), enabled boolean not null default false,
 reminders_enabled boolean not null default false,
 pilot_user_id uuid references auth.users(id) on delete cascade, pilot_dog_id bigint references public.dogs(id) on delete cascade,
 check(not enabled or (pilot_user_id is not null and pilot_dog_id is not null)), check(not reminders_enabled or enabled));
insert into private.passport_prevention_config_v2(singleton) values(true);
create table private.passport_prevention_details_v2 (
 dog_id bigint not null, entry_id uuid not null, recipient_user_id uuid not null references auth.users(id) on delete cascade,
 revision integer not null check(revision>0), last_operation_id uuid not null,
 next_reminder date check(next_reminder between date '1900-01-01' and date '2199-12-31'),
 -- Bounded sanitized JPEG stored atomically with the record. No public object or signed URL.
 photo_data bytea check(octet_length(photo_data) between 5 and 1258291),
 primary key(dog_id,entry_id), unique(recipient_user_id,last_operation_id),
 foreign key(dog_id,entry_id) references private.passport_extras_pilot_prevention_v1(dog_id,entry_id) on delete cascade);
alter table private.passport_prevention_config_v2 enable row level security;
alter table private.passport_prevention_details_v2 enable row level security;
revoke all on private.passport_prevention_config_v2, private.passport_prevention_details_v2 from public,anon,authenticated,service_role;
create function private.passport_prevention_scope_v2(p_user uuid,p_dog bigint)
returns boolean language sql stable set search_path='' as $$
 select exists(select from private.passport_prevention_config_v2 c join private.passport_extras_pilot_scope_v1(p_user,p_dog) s on true
 where c.enabled and c.pilot_user_id=p_user and c.pilot_dog_id=p_dog)
$$;
revoke all on function private.passport_prevention_scope_v2(uuid,bigint) from public,anon,authenticated,service_role;
create function private.passport_prevention_version_v2(p_updated timestamptz,p_revision integer)
returns text language sql immutable set search_path='' as $$ select extract(epoch from p_updated)::text||':'||coalesce(p_revision,0)::text $$;
revoke all on function private.passport_prevention_version_v2(timestamptz,integer) from public,anon,authenticated,service_role;
create function public.portal_passport_prevention_get_v2(p_user uuid,p_dog bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.passport_prevention_scope_v2(p_user,p_dog) then return null;end if;
 return jsonb_build_object('enabled',true,'prevention',coalesce((select jsonb_agg(to_jsonb(a) order by a.treatment_on desc,a.entry_id desc) from (
 select v.entry_id,v.kind,v.status,v.treatment_on,v.remind_on,m.next_reminder,(m.photo_data is not null) has_photo,
 private.passport_prevention_version_v2(v.updated_at,m.revision) version
 from private.passport_extras_pilot_prevention_v1 v left join private.passport_prevention_details_v2 m on m.dog_id=v.dog_id and m.entry_id=v.entry_id and m.recipient_user_id=p_user
 where v.dog_id=p_dog order by v.treatment_on desc,v.entry_id desc limit 100) a),'[]'::jsonb));
end $$;
revoke all on function public.portal_passport_prevention_get_v2(uuid,bigint) from public,anon,authenticated;
grant execute on function public.portal_passport_prevention_get_v2(uuid,bigint) to service_role;
-- V1 clients cannot leave a V2 reminder/photo associated with a changed legacy record.
create function private.passport_prevention_retire_v2() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (old.kind,old.status,old.treatment_on,old.remind_on,old.updated_at) is distinct from (new.kind,new.status,new.treatment_on,new.remind_on,new.updated_at) then
  delete from private.passport_prevention_details_v2 where dog_id=old.dog_id and entry_id=old.entry_id;
 end if;
 return new;
end $$;
revoke all on function private.passport_prevention_retire_v2() from public,anon,authenticated,service_role;
create trigger passport_prevention_retire_v2 after update on private.passport_extras_pilot_prevention_v1 for each row execute function private.passport_prevention_retire_v2();
create function public.portal_passport_prevention_save_v2(p_user uuid,p_dog bigint,p_entry uuid,p_kind text,p_treatment date,p_next date,
 p_expected text,p_operation uuid,p_photo_mode text,p_photo_base64 text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v private.passport_extras_pilot_prevention_v1%rowtype; m private.passport_prevention_details_v2%rowtype;
 can_write boolean; image bytea; ver text; previous_context text; local_day date:=(clock_timestamp() at time zone 'Europe/Bratislava')::date;
begin
 -- Same locked binding as V1; config share lock serializes flag revocation.
 perform 1 from private.passport_prevention_config_v2 where singleton and enabled and pilot_user_id=p_user and pilot_dog_id=p_dog for share;
 if not found then raise exception 'Prevention unavailable' using errcode='42501';end if;
 perform 1 from private.passport_extras_pilot_binding_v1 where singleton and user_id=p_user and dog_id=p_dog and enabled and writes_enabled for update;
 select s.writes_enabled into can_write from private.passport_extras_pilot_scope_v1(p_user,p_dog) s;
 if can_write is distinct from true then raise exception 'Prevention unavailable' using errcode='42501';end if;
 if p_entry is null or p_operation is null or p_kind is null or p_kind not in ('deworming','external_parasites') or p_treatment is null or p_treatment not between date '1900-01-01' and local_day
 or (p_next is not null and (p_next<=p_treatment or p_next>date '2199-12-31')) or p_photo_mode is null or p_photo_mode not in ('keep','replace','remove') or (p_photo_mode='replace') is distinct from (p_photo_base64 is not null) or length(coalesce(p_expected,''))>100
 or length(coalesce(p_photo_base64,''))>1677724 then raise exception 'Invalid prevention' using errcode='22023';end if;
 select * into v from private.passport_extras_pilot_prevention_v1 where dog_id=p_dog and entry_id=p_entry for update;
 select * into m from private.passport_prevention_details_v2 where dog_id=p_dog and entry_id=p_entry and recipient_user_id=p_user;
 if p_photo_mode='replace' then image:=decode(p_photo_base64,'base64');
  if octet_length(image) not between 5 and 1258291 or substring(image from 1 for 2)<>decode('ffd8','hex') or substring(image from octet_length(image)-1 for 2)<>decode('ffd9','hex') then raise exception 'Invalid prevention' using errcode='22023';end if;
 elsif p_photo_mode='keep' then image:=m.photo_data;end if;
 if m.last_operation_id=p_operation and v.status='done' and v.kind=p_kind and v.treatment_on=p_treatment and m.next_reminder is not distinct from p_next and m.photo_data is not distinct from image then
  return public.portal_passport_prevention_get_v2(p_user,p_dog);
 end if;
 if exists(select from private.passport_prevention_details_v2 where recipient_user_id=p_user and last_operation_id=p_operation) then raise exception 'Prevention changed' using errcode='40001';end if;
 ver:=case when v.entry_id is null then null else private.passport_prevention_version_v2(v.updated_at,m.revision) end;
 if ver is distinct from p_expected or (v.entry_id is not null and (v.kind<>p_kind or v.status<>'done')) then raise exception 'Prevention changed' using errcode='40001';end if;
 if p_next is not null and p_next<local_day and p_next is distinct from m.next_reminder then raise exception 'Invalid prevention' using errcode='22023';end if;
 previous_context:=coalesce(current_setting('chv.prevention_v2_save',true),'');
 perform set_config('chv.prevention_v2_save','true',true);
 perform public.portal_passport_extras_pilot_prevention_v1(p_user,p_dog,p_entry,p_kind,'done',p_treatment,null);
 perform set_config('chv.prevention_v2_save',previous_context,true);
 insert into private.passport_prevention_details_v2(dog_id,entry_id,recipient_user_id,revision,last_operation_id,next_reminder,photo_data)
 values(p_dog,p_entry,p_user,coalesce(m.revision,0)+1,p_operation,p_next,image) on conflict(dog_id,entry_id) do update set recipient_user_id=excluded.recipient_user_id,revision=excluded.revision,last_operation_id=excluded.last_operation_id,next_reminder=excluded.next_reminder,photo_data=excluded.photo_data;
 -- Expire any now-stale previously queued notice on edit or a newer completed record.
 update public.portal_notifications n set visible_until=local_day-1,read_at=coalesce(n.read_at,clock_timestamp()) where n.recipient_user_id=p_user and n.entity_type='dog' and n.entity_id=p_dog and n.notification_type='prevention_repeat' and n.event_key like 'prevention:'||p_kind||':%' and n.visible_from=local_day and not exists(select from private.passport_prevention_due_v2(clock_timestamp()) d where d.event_key=n.event_key and d.recipient_user_id=n.recipient_user_id and d.dog_id=n.entity_id);
 return public.portal_passport_prevention_get_v2(p_user,p_dog);
end $$;
revoke all on function public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text) to service_role;
create function public.portal_passport_prevention_photo_v2(p_user uuid,p_dog bigint,p_entry uuid)
returns text language plpgsql stable security definer set search_path='' as $$
begin
 if not private.passport_prevention_scope_v2(p_user,p_dog) then raise exception 'Prevention unavailable' using errcode='42501';end if;
 return (select replace(encode(photo_data,'base64'),E'\n','') from private.passport_prevention_details_v2 where dog_id=p_dog and entry_id=p_entry and recipient_user_id=p_user);
end $$;
revoke all on function public.portal_passport_prevention_photo_v2(uuid,bigint,uuid) from public,anon,authenticated;
grant execute on function public.portal_passport_prevention_photo_v2(uuid,bigint,uuid) to service_role;
create function private.passport_prevention_due_v2(p_now timestamptz)
returns table(recipient_user_id uuid,dog_id bigint,kind text,event_key text) language sql stable set search_path='' as $$
 select m.recipient_user_id,m.dog_id,v.kind,'prevention:'||v.kind||':'||v.entry_id::text||':'||m.next_reminder::text
 from private.passport_prevention_details_v2 m join private.passport_extras_pilot_prevention_v1 v using(dog_id,entry_id)
 join private.passport_prevention_config_v2 c on c.enabled and c.reminders_enabled and c.pilot_user_id=m.recipient_user_id and c.pilot_dog_id=m.dog_id
 where private.passport_prevention_scope_v2(m.recipient_user_id,m.dog_id) and v.status='done' and m.next_reminder=(p_now at time zone 'Europe/Bratislava')::date and (p_now at time zone 'Europe/Bratislava')::time>=time '08:00'
 and not exists(select from private.passport_extras_pilot_prevention_v1 later where later.dog_id=v.dog_id and later.kind=v.kind and later.status='done' and (later.treatment_on,later.updated_at,later.entry_id)>(v.treatment_on,v.updated_at,v.entry_id))
$$;
revoke all on function private.passport_prevention_due_v2(timestamptz) from public,anon,authenticated,service_role;
create function private.passport_prevention_notice_retire_v2() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if current_setting('chv.prevention_v2_save',true)='true' then return new; end if;
 update public.portal_notifications n set visible_until=(clock_timestamp() at time zone 'Europe/Bratislava')::date-1,read_at=coalesce(n.read_at,clock_timestamp())
 where n.entity_type='dog' and n.entity_id=new.dog_id and n.notification_type='prevention_repeat'
 and n.event_key like 'prevention:'||new.kind||':%'
 and n.visible_from=(clock_timestamp() at time zone 'Europe/Bratislava')::date
 and not exists(select from private.passport_prevention_due_v2(clock_timestamp()) d where d.event_key=n.event_key and d.recipient_user_id=n.recipient_user_id and d.dog_id=n.entity_id);
 return new;
end $$;
revoke all on function private.passport_prevention_notice_retire_v2() from public,anon,authenticated,service_role;
create trigger zz_passport_prevention_notice_retire_v2 after insert or update on private.passport_extras_pilot_prevention_v1 for each row execute function private.passport_prevention_notice_retire_v2();
create function private.enqueue_prevention_v2(p_now timestamptz default clock_timestamp())
returns integer language plpgsql security definer set search_path='' as $$
declare inserted integer; day date:=(p_now at time zone 'Europe/Bratislava')::date;
begin
 perform 1 from private.passport_prevention_config_v2 where singleton and enabled and reminders_enabled for share;
 if not found then return 0;end if;
 perform 1 from private.passport_extras_pilot_binding_v1 where singleton and enabled for update;
 insert into public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,visible_until,push_title,push_body)
 select d.recipient_user_id,'prevention_repeat','Pripomienka prevencie',case d.kind when 'deworming' then 'Dnes ste si nastavili pripomienku odčervenia.' else 'Dnes ste si nastavili pripomienku ochrany pred vonkajšími parazitmi.' end,'dog',d.dog_id,d.event_key,day,day,'Chvostíkovo','Máte pripomienku k preukazu psíka.'
 from private.passport_prevention_due_v2(p_now) d where not exists(select from public.portal_notifications n where n.recipient_user_id=d.recipient_user_id and n.entity_id=d.dog_id and n.notification_type='prevention_repeat' and n.event_key like 'prevention:'||d.kind||':%' and n.visible_from=day)
 on conflict(recipient_user_id,event_key) where event_key is not null do nothing;
 get diagnostics inserted=row_count;return inserted;
end $$;
revoke all on function private.enqueue_prevention_v2(timestamptz) from public,anon,authenticated,service_role;
create function public.portal_prevention_push_current_v2(p_user uuid,p_dog bigint,p_event text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from private.passport_prevention_due_v2(now()) d where d.recipient_user_id=p_user and d.dog_id=p_dog and d.event_key=p_event)
$$;
revoke all on function public.portal_prevention_push_current_v2(uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.portal_prevention_push_current_v2(uuid,bigint,text) to service_role;
commit;
