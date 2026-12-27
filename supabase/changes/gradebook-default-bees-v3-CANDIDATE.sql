-- CANDIDATE ONLY: additive, inactive by default, no historical backfill.
-- Separate approval before any production migration or activation.
begin;
-- Fail closed if either replaced LIVE definition or its authorization boundary drifted.
-- No scope is enabled by this migration.
do $guard$
begin
  if not exists(select 1 from pg_proc where oid='public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text)'::regprocedure
    and md5(prosrc)='b3a33263de8871687764ad5cbcaee574' and prosecdef and proconfig=array['search_path=""'])
    or not exists(select 1 from pg_proc where oid='private.gradebook_enqueue_published_v1(timestamptz)'::regprocedure
    and md5(prosrc)='e7c4fcc1708fd855b16034d988af2f04' and not prosecdef and proconfig=array['search_path=""'])
    or has_function_privilege('anon','public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text)','execute')
    or not has_function_privilege('authenticated','public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text)','execute')
    or has_function_privilege('authenticated','private.gradebook_enqueue_published_v1(timestamptz)','execute')
    or has_function_privilege('service_role','private.gradebook_enqueue_published_v1(timestamptz)','execute') then
    raise exception 'Unexpected gradebook V1/V2 baseline; do not activate V3';
  end if;
end $guard$;
alter table private.gradebook_pilot_scope_v1
 add column default_subject_bees_from date,
 add column review_reminder_enabled boolean not null default false;
-- null = original v1 day-only praise; date = explicit future pilot start.
create function private.gradebook_default_marks_v3() returns jsonb
 language sql stable set search_path='' as $$
 select coalesce(jsonb_object_agg(id,jsonb_build_object('mark','bee','note','')),'{}'::jsonb)
 from private.gradebook_subject_v2 where active
$$;
revoke all on function private.gradebook_default_marks_v3() from public,anon,authenticated,service_role;
create function private.gradebook_apply_default_marks_v3() returns trigger
 language plpgsql set search_path='' as $$
begin
 -- Historic published corrections and other accounts/visits are untouched.
 if tg_op='UPDATE' and old.published_at is not null then return new; end if;
 -- A previously seeded draft can still publish after the V3 switch is disabled.
 -- Existing V1 check forbids a day-level bee together with subject marks.
 if new.published_at is not null and new.marks<>'{}'::jsonb then new.day_bee:=false;end if;
 if not exists(select 1 from private.gradebook_pilot_scope_v1 g
   where g.dog_id=new.dog_id and g.recipient_user_id=new.recipient_user_id
   and g.default_subject_bees_from is not null and new.visit_date>=g.default_subject_bees_from)
   or not private.gradebook_scope_current_v1(new.recipient_user_id,new.dog_id,new.visit_date)
   or not private.gradebook_visit_current_v1(new.visit_id,new.dog_id,new.visit_date) then return new; end if;
 -- A playfully positive default, not a medical/behaviour assessment.
 -- An explicit exception (pig or bee + note) always wins. Clearing a still-active
 -- subject returns it to its approved default. Archived explicit marks survive.
 new.marks:=private.gradebook_default_marks_v3() || new.marks;
 -- No double counting: an auto-filled subject day is not an extra day-level bee.
 if new.marks<>'{}'::jsonb then new.day_bee:=false; end if;
 return new;
end $$;
revoke all on function private.gradebook_apply_default_marks_v3() from public,anon,authenticated,service_role;
create trigger gradebook_defaults_v3 before insert or update on private.gradebook_day_v1
 for each row execute function private.gradebook_apply_default_marks_v3();
-- Preserve current staff authorization, history and revision logic. Expose only scoped UI mode, not recipient.
create or replace function public.admin_gradebook_day_v1(p_dog bigint,p_action text,p_expected_revision integer default null,p_marks jsonb default null,p_message text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a private.gradebook_day_v1%rowtype; instant timestamptz:=clock_timestamp();
 local_now timestamp:=instant at time zone 'Europe/Bratislava'; day date:=local_now::date;
begin
 if not exists(select 1 from public.staff where user_id=(select auth.uid()) and active) then
 raise exception 'Gradebook unavailable' using errcode='42501';end if;
 if p_action not in ('get','save','hold','publish') or p_action is null then raise exception 'Invalid action' using errcode='22023';end if;
 if p_action='save' then lock table private.gradebook_subject_v2 in share mode;end if;
 perform private.gradebook_sync_today_v1(instant);
 select * into a from private.gradebook_day_v1 where dog_id=p_dog and visit_date=day for update;
 if a.dog_id is null or not private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 or not private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date) then
 raise exception 'Gradebook unavailable' using errcode='42501';end if;
 if p_action='get' then return (to_jsonb(a)-'recipient_user_id')||jsonb_build_object('default_subject_bees',exists(select 1 from private.gradebook_pilot_scope_v1 g where g.dog_id=a.dog_id and g.recipient_user_id=a.recipient_user_id and g.default_subject_bees_from is not null and a.visit_date>=g.default_subject_bees_from));end if;
 if p_expected_revision is distinct from a.revision or a.published_at is not null then
 raise exception 'Gradebook revision changed' using errcode='40001';end if;
 if p_action='hold' then
 update private.gradebook_day_v1 set edited_at=instant,touched=true where dog_id=p_dog and visit_date=day returning * into a;
 elsif p_action='save' then
 if not private.gradebook_marks_valid_v1(p_marks) or not private.gradebook_archive_safe_v2(a.marks,p_marks) or p_message is null or char_length(p_message)>500 then
 raise exception 'Invalid gradebook entry' using errcode='22023';end if;
 update private.gradebook_day_v1 set marks=p_marks,message=btrim(p_message),touched=true,edited_at=instant,revision=revision+1
 where dog_id=p_dog and visit_date=day returning * into a;
 else
 if local_now::time<time '17:00' then raise exception 'Review starts at 17:00' using errcode='22023';end if;
 update private.gradebook_day_v1 set published_at=instant,day_bee=not touched,revision=revision+1
 where dog_id=p_dog and visit_date=day returning * into a;
 end if;
 return (to_jsonb(a)-'recipient_user_id')||jsonb_build_object('default_subject_bees',exists(select 1 from private.gradebook_pilot_scope_v1 g where g.dog_id=a.dog_id and g.recipient_user_id=a.recipient_user_id and g.default_subject_bees_from is not null and a.visit_date>=g.default_subject_bees_from));
end $$;
revoke all on function public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text) from public,anon,service_role;
grant execute on function public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text) to authenticated;

-- Staff-only private outbox (never customer inbox), one item per staff member/day.
create table private.gradebook_review_notice_v3 (
 id bigint generated always as identity primary key,
 recipient_user_id uuid not null references auth.users(id) on delete cascade,
 review_day date not null, unique(recipient_user_id,review_day)
);
alter table private.gradebook_review_notice_v3 enable row level security;
revoke all on private.gradebook_review_notice_v3 from public,anon,authenticated,service_role;
create trigger gradebook_review_dispatch_v3 after insert on private.gradebook_review_notice_v3
 for each row execute function private.dispatch_admin_push();
create function private.gradebook_review_due_v3(p_now timestamptz) returns boolean
 language sql stable set search_path='' as $$
 select p_now is not null and (p_now at time zone 'Europe/Bratislava')::time>=time '17:00'
 and (p_now at time zone 'Europe/Bratislava')::time<time '17:15'
 and exists(select 1 from private.gradebook_day_v1 a join private.gradebook_pilot_scope_v1 g on g.dog_id=a.dog_id
 where g.review_reminder_enabled and g.auto_publish_enabled and a.visit_date=(p_now at time zone 'Europe/Bratislava')::date and a.published_at is null
 and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date))
$$;
revoke all on function private.gradebook_review_due_v3(timestamptz) from public,anon,authenticated,service_role;
create function private.gradebook_enqueue_review_v3(p_now timestamptz) returns integer
 language plpgsql set search_path='' as $$ declare n integer;begin
 if not private.gradebook_review_due_v3(p_now) then return 0;end if;
 insert into private.gradebook_review_notice_v3(recipient_user_id,review_day)
 select user_id,(p_now at time zone 'Europe/Bratislava')::date from public.staff where active
 on conflict(recipient_user_id,review_day) do nothing;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function private.gradebook_enqueue_review_v3(timestamptz) from public,anon,authenticated,service_role;
create function public.admin_gradebook_review_push_current_v3(p_user uuid,p_notice bigint) returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.gradebook_review_notice_v3 n join public.staff s on s.user_id=n.recipient_user_id and s.active
 where n.id=p_notice and n.recipient_user_id=p_user and n.review_day=(clock_timestamp() at time zone 'Europe/Bratislava')::date
 and private.gradebook_review_due_v3(clock_timestamp()))
$$;
revoke all on function public.admin_gradebook_review_push_current_v3(uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function public.admin_gradebook_review_push_current_v3(uuid,bigint) to service_role;
create function public.portal_gradebook_push_summary_v3(p_user uuid,p_visit bigint,p_event_key text) returns jsonb
 language sql stable security definer set search_path='' as $$
 select jsonb_build_object('bees', (select count(*) from jsonb_each(a.marks) where value->>'mark'='bee')+a.day_bee::int,
 'pigs',(select count(*) from jsonb_each(a.marks) where value->>'mark'='pig'))
 from private.gradebook_day_v1 a join private.gradebook_pilot_scope_v1 g on g.dog_id=a.dog_id
 where a.recipient_user_id=p_user and a.visit_id=p_visit and g.default_subject_bees_from is not null
 and a.visit_date>=g.default_subject_bees_from and public.portal_gradebook_push_current_v1(p_user,p_visit,p_event_key)
$$;
revoke all on function public.portal_gradebook_push_summary_v3(uuid,bigint,text) from public,anon,authenticated,service_role;
grant execute on function public.portal_gradebook_push_summary_v3(uuid,bigint,text) to service_role;
-- Notification count from the committed actual marks, with no notes/behaviour
-- detail or identity in the push. Existing unrelated scopes retain generic text.
create or replace function private.gradebook_enqueue_published_v1(p_now timestamptz)
returns integer language plpgsql set search_path='' as $$
declare day date:=(p_now at time zone 'Europe/Bratislava')::date; inserted integer;
begin
 if p_now is null then return 0;end if;
 -- Existing review cron already invokes this function every minute; no second cron.
 perform private.gradebook_enqueue_review_v3(p_now);
 insert into public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,push_title,push_body)
 select a.recipient_user_id,'gradebook_entry','Žiacka knižka',msg.body,'gradebook_visit',a.visit_id,
 'gradebook:'||a.visit_id::text,day,'Chvostíkovo',msg.body
 from private.gradebook_day_v1 a join private.gradebook_pilot_scope_v1 g on g.dog_id=a.dog_id
 cross join lateral (select count(*) filter(where value->>'mark'='bee')+a.day_bee::int bees,
 count(*) filter(where value->>'mark'='pig') pigs from jsonb_each(a.marks)) c
 cross join lateral (select case when g.default_subject_bees_from is not null and a.visit_date>=g.default_subject_bees_from then
 format('V žiackej knižke pribudol zápis z dnešnej návštevy. Včielky: %s · Prasiatka: %s. %s',c.bees,c.pigs,case when c.pigs>0 then 'Pozrite si, prečo.' else 'Pozrite si, ako sa vášmu psíkovi darilo.' end)
 else 'V žiackej knižke pribudol nový zápis.' end body) msg
 where g.notifications_enabled and a.visit_date=day and a.published_at is not null
 and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)
 on conflict(recipient_user_id,event_key) where event_key is not null do nothing;
 get diagnostics inserted=row_count;return inserted;
end $$;
-- CREATE OR REPLACE preserves existing grants; reassert service-only private boundary.
revoke all on function private.gradebook_enqueue_published_v1(timestamptz) from public,anon,authenticated,service_role;
commit;
