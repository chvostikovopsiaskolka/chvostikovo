-- ISOLATED CANDIDATE. Do not apply to production until specifically approved.
-- Deliberately installs no cron, trigger, notification or pilot scope row.
begin;
create table private.gradebook_pilot_scope_v1 (
  dog_id bigint primary key references public.dogs(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  starts_on date not null,
  enabled boolean not null default false,
  auto_publish_enabled boolean not null default false
);
alter table private.gradebook_pilot_scope_v1 enable row level security;
revoke all on private.gradebook_pilot_scope_v1 from public,anon,authenticated,service_role;

create table private.gradebook_day_v1 (
  dog_id bigint not null references public.dogs(id) on delete cascade,
  visit_date date not null,
  visit_id bigint not null,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  revision integer not null default 1 check(revision>0),
  marks jsonb not null default '{}'::jsonb,
  message text not null default '' check(char_length(message)<=500),
  touched boolean not null default false,
  edited_at timestamptz not null default clock_timestamp(),
  published_at timestamptz,
  day_bee boolean not null default false,
  primary key(dog_id,visit_date),
  unique(visit_id),
  check (not day_bee or (published_at is not null and not touched and marks='{}' and message=''))
);
alter table private.gradebook_day_v1 enable row level security;
revoke all on private.gradebook_day_v1 from public,anon,authenticated,service_role;

create function private.gradebook_scope_current_v1(p_user uuid,p_dog bigint,p_date date)
returns boolean language sql stable set search_path='' as $$
 select exists(
  select 1 from private.gradebook_pilot_scope_v1 g
  join public.dogs d on d.id=g.dog_id and d.active
  join public.customer_owner_links l on l.owner_id=d.owner_id and l.user_id=g.recipient_user_id
  join public.customer_profiles p on p.user_id=l.user_id and p.status='active'
  join auth.users u on u.id=p.user_id and u.email_confirmed_at is not null
  where g.enabled and g.dog_id=p_dog and g.recipient_user_id=p_user and p_date>=g.starts_on
  and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
 )
$$;
revoke all on function private.gradebook_scope_current_v1(uuid,bigint,date) from public,anon,authenticated,service_role;

create function private.gradebook_visit_current_v1(p_visit bigint,p_dog bigint,p_date date)
returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from public.visits v
 where v.id=p_visit and v.dog_id=p_dog and v.visit_date=p_date
 and (v.reservation_id is null or exists(select 1 from public.reservations r where r.id=v.reservation_id
 and r.dog_id=v.dog_id and r.reservation_date=v.visit_date and r.status='attended')))
$$;
revoke all on function private.gradebook_visit_current_v1(bigint,bigint,date) from public,anon,authenticated,service_role;

create function private.gradebook_marks_valid_v1(p_marks jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare kv record; begin
 if p_marks is null or jsonb_typeof(p_marks)<>'object' then return false; end if;
 for kv in select * from jsonb_each(p_marks) loop
  if kv.key not in ('civics','math','physical','relationships','music','geography','fur','rest') or
   jsonb_typeof(kv.value)<>'object' or jsonb_typeof(kv.value->'mark') is distinct from 'string' or
   kv.value->>'mark' not in ('bee','pig') or
   (kv.value - array['mark','note'])<>'{}'::jsonb or
   (kv.value ? 'note' and (jsonb_typeof(kv.value->'note')<>'string' or char_length(kv.value->>'note')>500))
  then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function private.gradebook_marks_valid_v1(jsonb) from public,anon,authenticated,service_role;

-- Only current local day; no backfill and no work if pilot remains disabled.
create function private.gradebook_sync_today_v1(p_now timestamptz)
returns integer language plpgsql set search_path='' as $$
declare day date:=(p_now at time zone 'Europe/Bratislava')::date; inserted integer;
begin
 if p_now is null then return 0;end if;
 insert into private.gradebook_day_v1(dog_id,visit_date,visit_id,recipient_user_id,edited_at)
 select v.dog_id,day,v.id,g.recipient_user_id,p_now
 from public.visits v join private.gradebook_pilot_scope_v1 g on g.dog_id=v.dog_id
 where v.visit_date=day and private.gradebook_scope_current_v1(g.recipient_user_id,v.dog_id,day)
 and private.gradebook_visit_current_v1(v.id,v.dog_id,day)
 on conflict(dog_id,visit_date) do nothing;
 get diagnostics inserted=row_count;return inserted;
end $$;
revoke all on function private.gradebook_sync_today_v1(timestamptz) from public,anon,authenticated,service_role;

-- Staff draft changes require authenticated active staff (not a user-provided staff identifier).
-- Returns draft only to staff. Uses a revision to avoid multi-device lost updates.
create function public.admin_gradebook_day_v1(p_dog bigint,p_action text,p_expected_revision integer default null,p_marks jsonb default null,p_message text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a private.gradebook_day_v1%rowtype; instant timestamptz:=clock_timestamp();
 local_now timestamp:=instant at time zone 'Europe/Bratislava'; day date:=local_now::date;
begin
 if not exists(select 1 from public.staff where user_id=(select auth.uid()) and active) then
 raise exception 'Gradebook unavailable' using errcode='42501';end if;
 if p_action not in ('get','save','hold','publish') or p_action is null then raise exception 'Invalid action' using errcode='22023';end if;
 perform private.gradebook_sync_today_v1(instant);
 select * into a from private.gradebook_day_v1 where dog_id=p_dog and visit_date=day for update;
 if a.dog_id is null or not private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 or not private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date) then
 raise exception 'Gradebook unavailable' using errcode='42501';end if;
 if p_action='get' then return to_jsonb(a)-'recipient_user_id';end if;
 if p_expected_revision is distinct from a.revision or a.published_at is not null then
 raise exception 'Gradebook revision changed' using errcode='40001';end if;
 if p_action='hold' then
 update private.gradebook_day_v1 set edited_at=instant,touched=true where dog_id=p_dog and visit_date=day returning * into a;
 elsif p_action='save' then
 if not private.gradebook_marks_valid_v1(p_marks) or p_message is null or char_length(p_message)>500 then
 raise exception 'Invalid gradebook entry' using errcode='22023';end if;
 update private.gradebook_day_v1 set marks=p_marks,message=btrim(p_message),touched=true,edited_at=instant,revision=revision+1
 where dog_id=p_dog and visit_date=day returning * into a;
 else
 if local_now::time<time '17:00' then raise exception 'Review starts at 17:00' using errcode='22023';end if;
 update private.gradebook_day_v1 set published_at=instant,day_bee=not touched,revision=revision+1
 where dog_id=p_dog and visit_date=day returning * into a;
 end if;
 return to_jsonb(a)-'recipient_user_id';
end $$;
revoke all on function public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text) from public,anon,service_role;
grant execute on function public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text) to authenticated;

-- Not scheduled by this migration. Separate activation approval required.
-- If staff changed anything during review the 15 minute quiet period restarts.
create function private.gradebook_auto_publish_v1(p_now timestamptz)
returns setof bigint language plpgsql set search_path='' as $$
declare local_now timestamp:=p_now at time zone 'Europe/Bratislava';
begin
 if p_now is null or local_now::time<time '17:15' then return;end if;
 perform private.gradebook_sync_today_v1(p_now);
 return query
 update private.gradebook_day_v1 a set published_at=p_now,day_bee=not a.touched,revision=a.revision+1
 from private.gradebook_pilot_scope_v1 g
 where g.dog_id=a.dog_id and g.auto_publish_enabled and a.visit_date=local_now::date and a.published_at is null
 and p_now>=greatest(a.edited_at,(a.visit_date+time '17:00') at time zone 'Europe/Bratislava')+interval '15 minutes'
 and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)
 returning a.visit_id;
end $$;
revoke all on function private.gradebook_auto_publish_v1(timestamptz) from public,anon,authenticated,service_role;

-- Called exclusively by the existing authenticated customer Edge route (future candidate).
-- No directly exposed read of pending notes, staff identity or other dogs.
create function public.portal_gradebook_entries_v1(p_user uuid,p_dog bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare day date:=(now() at time zone 'Europe/Bratislava')::date;
begin
 if not private.gradebook_scope_current_v1(p_user,p_dog,day) then raise exception 'Gradebook unavailable' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('date',a.visit_date,'visit_id',a.visit_id,'revision',a.revision,
 'marks',a.marks,'note',a.message,'day_bee',a.day_bee) order by a.visit_date desc)
 from private.gradebook_day_v1 a where a.dog_id=p_dog and a.recipient_user_id=p_user and a.published_at is not null
 and private.gradebook_scope_current_v1(p_user,p_dog,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)), '[]'::jsonb);
end $$;
revoke all on function public.portal_gradebook_entries_v1(uuid,bigint) from public,anon,authenticated;
grant execute on function public.portal_gradebook_entries_v1(uuid,bigint) to service_role;

-- Separate capability response: exact authenticated pilot, default false on missing scope.
create function public.portal_gradebook_capability_v1(p_user uuid,p_dog bigint)
returns boolean language sql stable security definer set search_path='' as $$
 select private.gradebook_scope_current_v1(p_user,p_dog,(now() at time zone 'Europe/Bratislava')::date)
$$;
revoke all on function public.portal_gradebook_capability_v1(uuid,bigint) from public,anon,authenticated;
grant execute on function public.portal_gradebook_capability_v1(uuid,bigint) to service_role;


-- Admin review-list endpoint. It never trusts a provided dog/account identity.
create function public.admin_gradebook_today_v1()
returns jsonb language plpgsql security definer set search_path='' as $$
declare instant timestamptz:=clock_timestamp(); local_now timestamp:=instant at time zone 'Europe/Bratislava'; day date:=local_now::date;
begin
 if not exists(select 1 from public.staff where user_id=(select auth.uid()) and active) then
 raise exception 'Gradebook unavailable' using errcode='42501';end if;
 perform private.gradebook_sync_today_v1(instant);
 return jsonb_build_object('review_due',local_now::time>=time '17:00',
 'days',coalesce((select jsonb_agg(to_jsonb(a)-'recipient_user_id' order by a.dog_id) from private.gradebook_day_v1 a
 where a.visit_date=day and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)),'[]'::jsonb));
end $$;
revoke all on function public.admin_gradebook_today_v1() from public,anon,service_role;
grant execute on function public.admin_gradebook_today_v1() to authenticated;


-- Separate notification gate: no row is inserted merely by applying the schema.
-- Must not be enabled until current deployed push dispatcher rejects stale/wrong-scope events.
alter table private.gradebook_pilot_scope_v1 add column notifications_enabled boolean not null default false;
create function private.gradebook_enqueue_published_v1(p_now timestamptz)
returns integer language plpgsql set search_path='' as $$
declare day date:=(p_now at time zone 'Europe/Bratislava')::date; inserted integer;
begin
 if p_now is null then return 0;end if;
 -- Current day only: no automatic historical notification campaign.
 insert into public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,push_title,push_body)
 select a.recipient_user_id,'gradebook_entry','Žiacka knižka','V žiackej knižke pribudol nový zápis.','gradebook_visit',a.visit_id,
 'gradebook:'||a.visit_id::text,day,'Chvostíkovo','V žiackej knižke pribudol nový zápis.'
 from private.gradebook_day_v1 a join private.gradebook_pilot_scope_v1 g on g.dog_id=a.dog_id
 where g.notifications_enabled and a.visit_date=day and a.published_at is not null
 and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)
 on conflict(recipient_user_id,event_key) where event_key is not null do nothing;
 get diagnostics inserted=row_count;return inserted;
end $$;
revoke all on function private.gradebook_enqueue_published_v1(timestamptz) from public,anon,authenticated,service_role;

create function public.portal_gradebook_push_current_v1(p_user uuid,p_visit bigint,p_event_key text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.gradebook_day_v1 a join private.gradebook_pilot_scope_v1 g on g.dog_id=a.dog_id
 where a.recipient_user_id=p_user and a.visit_id=p_visit and a.published_at is not null and g.notifications_enabled
 and p_event_key='gradebook:'||a.visit_id::text and private.gradebook_scope_current_v1(p_user,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date))
$$;
revoke all on function public.portal_gradebook_push_current_v1(uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.portal_gradebook_push_current_v1(uuid,bigint,text) to service_role;


-- Badge counts only unread published pig grades and notes; bees alone do not add a number.
create function public.portal_gradebook_badge_v1(p_user uuid,p_dog bigint)
returns integer language sql stable security definer set search_path='' as $$
 select coalesce(sum((select count(*) from jsonb_each(a.marks) m where m.value->>'mark'='pig')+
  (select count(*) from jsonb_each(a.marks) m where nullif(btrim(m.value->>'note'),'') is not null)+
  case when nullif(btrim(a.message),'') is null then 0 else 1 end),0)::integer
 from private.gradebook_day_v1 a join public.portal_notifications n on n.recipient_user_id=a.recipient_user_id
 and n.event_key='gradebook:'||a.visit_id::text and n.notification_type='gradebook_entry' and n.read_at is null
 where a.recipient_user_id=p_user and a.dog_id=p_dog and a.published_at is not null
 and private.gradebook_scope_current_v1(p_user,p_dog,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)
$$;
revoke all on function public.portal_gradebook_badge_v1(uuid,bigint) from public,anon,authenticated;
grant execute on function public.portal_gradebook_badge_v1(uuid,bigint) to service_role;


create function public.portal_gradebook_read_v1(p_user uuid,p_dog bigint,p_visit_ids bigint[])
returns integer language plpgsql security definer set search_path='' as $$
begin
 if not private.gradebook_scope_current_v1(p_user,p_dog,(now() at time zone 'Europe/Bratislava')::date) then raise exception 'Gradebook unavailable' using errcode='42501';end if;
 if p_visit_ids is null or cardinality(p_visit_ids)>500 then raise exception 'Invalid gradebook visit list' using errcode='22023';end if;
 update public.portal_notifications n set read_at=clock_timestamp()
 from private.gradebook_day_v1 a
 where n.recipient_user_id=p_user and n.event_key='gradebook:'||a.visit_id::text and n.notification_type='gradebook_entry' and n.read_at is null
 and a.recipient_user_id=p_user and a.dog_id=p_dog and a.visit_id=any(p_visit_ids) and a.published_at is not null
 and private.gradebook_scope_current_v1(p_user,p_dog,a.visit_date) and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date);
 return public.portal_gradebook_badge_v1(p_user,p_dog);
end $$;
revoke all on function public.portal_gradebook_read_v1(uuid,bigint,bigint[]) from public,anon,authenticated;
grant execute on function public.portal_gradebook_read_v1(uuid,bigint,bigint[]) to service_role;

commit;
