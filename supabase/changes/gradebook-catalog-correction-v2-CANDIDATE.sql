-- CANDIDATE ONLY. Separate approval required. No activation, scheduling, notification, existing grade rows or operational records changed by this migration.
begin;
create table private.gradebook_subject_v2 (
 id text primary key check (id~'^[a-z][a-z0-9_]{0,62}$' and id not in ('constructor','prototype')),
 sk text not null check(length(btrim(sk)) between 1 and 100),
 en text not null check(length(btrim(en)) between 1 and 100),
 description_sk text not null default '' check(length(description_sk)<=500),
 description_en text not null default '' check(length(description_en)<=500),
 sort_order integer not null check(sort_order between 0 and 10000),
 active boolean not null default true,
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default clock_timestamp()
);
alter table private.gradebook_subject_v2 enable row level security;
revoke all on private.gradebook_subject_v2 from public,anon,authenticated,service_role;
insert into private.gradebook_subject_v2(id,sk,en,description_sk,description_en,sort_order) values
 ('civics','Občianska náuka','Civics','Správanie v kolektíve','Behaviour in the group',0),
 ('math','Matematika','Mathematics','Počet zhltnutých maškŕt','Number of treats gobbled',1),
 ('physical','Telesná výchova','Physical education','Beh za loptičkou','Chasing a ball',2),
 ('relationships','Vzťahová výchova','Relationships','Psie priateľstvá','Dog friendships',3),
 ('music','Hudobná výchova','Music','Zvukové prejavy','Vocal expressions',4),
 ('geography','Geografia','Geography','Čítanie SMS-iek vo výbehu','Reading messages outdoors',5),
 ('fur','Chlpatológia','Fur studies','Environmentálny prínos srsti','Environmental contribution of fur',6),
 ('rest','Výchova k oddychu','Rest practice','Pokoj','Calm',7);

create table private.gradebook_audit_v2 (
 id bigint generated always as identity primary key,
 actor_user_id uuid references auth.users(id) on delete set null,
 dog_id bigint references public.dogs(id) on delete cascade,
 visit_id bigint,
 subject_id text references private.gradebook_subject_v2(id),
 action text not null check(action in ('subject_create','subject_edit','subject_archive','grade_correct')),
 reason text not null check(length(btrim(reason)) between 1 and 500),
 before_state jsonb,
 after_state jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 check ((action='grade_correct' and dog_id is not null and visit_id is not null and subject_id is null and before_state is not null)
   or (action<>'grade_correct' and dog_id is null and visit_id is null and subject_id is not null))
);
alter table private.gradebook_audit_v2 enable row level security;
revoke all on private.gradebook_audit_v2 from public,anon,authenticated,service_role;
revoke all on sequence private.gradebook_audit_v2_id_seq from public,anon,authenticated,service_role;
create index gradebook_audit_visit_v2 on private.gradebook_audit_v2(dog_id,visit_id,created_at desc) where dog_id is not null;

create function private.gradebook_staff_v2() returns uuid language plpgsql stable set search_path='' as $$
declare actor uuid:=(select auth.uid()); local_day date:=(now() at time zone 'Europe/Bratislava')::date;
begin
 if actor is null or not exists(select 1 from public.staff where user_id=actor and active)
 or not exists(select 1 from private.gradebook_pilot_scope_v1 g where private.gradebook_scope_current_v1(g.recipient_user_id,g.dog_id,local_day)) then
 raise exception 'Gradebook unavailable' using errcode='42501';end if;
 return actor;
end $$;
revoke all on function private.gradebook_staff_v2() from public,anon,authenticated,service_role;

create function private.gradebook_catalog_v2() returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(s)-'updated_at' order by sort_order,id),'[]'::jsonb) from private.gradebook_subject_v2 s
$$;
revoke all on function private.gradebook_catalog_v2() from public,anon,authenticated,service_role;

create function public.portal_gradebook_catalog_v2(p_user uuid,p_dog bigint) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.gradebook_scope_current_v1(p_user,p_dog,(now() at time zone 'Europe/Bratislava')::date) then raise exception 'Gradebook unavailable' using errcode='42501';end if;
 return private.gradebook_catalog_v2();
end $$;
revoke all on function public.portal_gradebook_catalog_v2(uuid,bigint) from public,anon,authenticated;
grant execute on function public.portal_gradebook_catalog_v2(uuid,bigint) to service_role;

-- Archive, never delete subjects. History stays interpretable; revisions guard concurrent edits.
create function public.admin_gradebook_subject_v2(p_action text,p_id text default null,p_expected_revision integer default null,p_sk text default null,p_en text default null,p_description_sk text default null,p_description_en text default null,p_sort_order integer default null,p_reason text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.gradebook_staff_v2(); oldrow private.gradebook_subject_v2%rowtype; newrow private.gradebook_subject_v2%rowtype; new_id text;
begin
 if p_action='list' then return private.gradebook_catalog_v2();end if;
 if p_action is null or p_action not in ('create','edit','archive') or p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Invalid subject request' using errcode='22023';end if;
 -- A single small catalog; serialize catalog edits and mark writes to preserve archive checks.
 lock table private.gradebook_subject_v2 in share row exclusive mode;
 if p_action='create' then
  if (select count(*) from private.gradebook_subject_v2)>=200 then raise exception 'Catalog limit reached' using errcode='22023';end if;
  if p_id is not null or p_expected_revision is not null then raise exception 'Invalid subject request' using errcode='22023';end if;
  new_id:='subject_'||replace(gen_random_uuid()::text,'-','');
 else
  select * into oldrow from private.gradebook_subject_v2 where id=p_id for update;
  if oldrow.id is null or not oldrow.active or p_expected_revision is distinct from oldrow.revision then raise exception 'Subject revision changed' using errcode='40001';end if;
  new_id:=oldrow.id;
 end if;
 if p_action='archive' then
  update private.gradebook_subject_v2 set active=false,revision=revision+1,updated_at=clock_timestamp() where id=new_id returning * into newrow;
 else
  if p_sk is null or length(btrim(p_sk)) not between 1 and 100 or p_en is null or length(btrim(p_en)) not between 1 and 100 or p_description_sk is null or length(p_description_sk)>500 or p_description_en is null or length(p_description_en)>500 or p_sort_order is null or p_sort_order not between 0 and 10000 then raise exception 'Invalid subject request' using errcode='22023';end if;
  if exists(select 1 from private.gradebook_subject_v2 s where s.active and s.id<>new_id and lower(s.sk)=lower(btrim(p_sk))) then raise exception 'Duplicate subject' using errcode='23505';end if;
  if p_action='create' then
   insert into private.gradebook_subject_v2(id,sk,en,description_sk,description_en,sort_order) values(new_id,btrim(p_sk),btrim(p_en),btrim(p_description_sk),btrim(p_description_en),p_sort_order) returning * into newrow;
  else
   update private.gradebook_subject_v2 set sk=btrim(p_sk),en=btrim(p_en),description_sk=btrim(p_description_sk),description_en=btrim(p_description_en),sort_order=p_sort_order,revision=revision+1,updated_at=clock_timestamp() where id=new_id returning * into newrow;
  end if;
 end if;
 insert into private.gradebook_audit_v2(actor_user_id,subject_id,action,reason,before_state,after_state) values(actor,new_id,'subject_'||p_action,btrim(p_reason),case when p_action='create' then null else to_jsonb(oldrow) end,to_jsonb(newrow));
 return private.gradebook_catalog_v2();
end $$;
revoke all on function public.admin_gradebook_subject_v2(text,text,integer,text,text,text,text,integer,text) from public,anon,service_role;
grant execute on function public.admin_gradebook_subject_v2(text,text,integer,text,text,text,text,integer,text) to authenticated;

create or replace function private.gradebook_marks_valid_v1(p_marks jsonb)
returns boolean language plpgsql stable set search_path='' as $$
declare kv record; begin
 if p_marks is null or jsonb_typeof(p_marks)<>'object' then return false; end if;
 for kv in select * from jsonb_each(p_marks) loop
  if not exists(select 1 from private.gradebook_subject_v2 s where s.id=kv.key) or
   jsonb_typeof(kv.value)<>'object' or jsonb_typeof(kv.value->'mark') is distinct from 'string' or
   kv.value->>'mark' not in ('bee','pig') or (kv.value-array['mark','note'])<>'{}'::jsonb or
   (kv.value ? 'note' and (jsonb_typeof(kv.value->'note')<>'string' or char_length(kv.value->>'note')>500)) then return false;end if;
 end loop;
 return true;
end $$;
revoke all on function private.gradebook_marks_valid_v1(jsonb) from public,anon,authenticated,service_role;

-- Archived marks already recorded may be retained or removed, never newly assigned or edited.
create function private.gradebook_archive_safe_v2(p_before jsonb,p_after jsonb) returns boolean language sql stable set search_path='' as $$
 select not exists(select 1 from jsonb_each(p_after) e join private.gradebook_subject_v2 s on s.id=e.key where not s.active and (p_before->e.key) is distinct from e.value)
$$;
revoke all on function private.gradebook_archive_safe_v2(jsonb,jsonb) from public,anon,authenticated,service_role;

create function public.admin_gradebook_pilot_dogs_v2() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform private.gradebook_staff_v2();
 return coalesce((select jsonb_agg(g.dog_id order by g.dog_id) from private.gradebook_pilot_scope_v1 g where private.gradebook_scope_current_v1(g.recipient_user_id,g.dog_id,(now() at time zone 'Europe/Bratislava')::date)),'[]'::jsonb);
end $$;
revoke all on function public.admin_gradebook_pilot_dogs_v2() from public,anon,service_role;
grant execute on function public.admin_gradebook_pilot_dogs_v2() to authenticated;

-- Historical list: exact existing scoped visits, no manual fabrication of old days.
create function public.admin_gradebook_history_v2(p_dog bigint) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform private.gradebook_staff_v2();
 return coalesce((select jsonb_agg(to_jsonb(a)-'recipient_user_id' order by a.visit_date desc) from private.gradebook_day_v1 a
 where a.dog_id=p_dog and a.published_at is not null and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date)
 and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)),'[]'::jsonb);
end $$;
revoke all on function public.admin_gradebook_history_v2(bigint) from public,anon,service_role;
grant execute on function public.admin_gradebook_history_v2(bigint) to authenticated;

-- Correct or void marks atomically. Preserve original/final state, revision, actor/time/reason.
-- No notification insert, event-key update, cron, attendance or operational-record write.
create function public.admin_gradebook_correct_v2(p_dog bigint,p_visit bigint,p_expected_revision integer,p_marks jsonb,p_message text,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.gradebook_staff_v2(); oldrow private.gradebook_day_v1%rowtype; newrow private.gradebook_day_v1%rowtype;
begin
 if p_reason is null or length(btrim(p_reason)) not between 1 and 500 or p_message is null or length(p_message)>500 then raise exception 'Invalid correction' using errcode='22023';end if;
 lock table private.gradebook_subject_v2 in share mode;
 select * into oldrow from private.gradebook_day_v1 where dog_id=p_dog and visit_id=p_visit for update;
 if oldrow.dog_id is null or oldrow.published_at is null or not private.gradebook_scope_current_v1(oldrow.recipient_user_id,oldrow.dog_id,oldrow.visit_date) or not private.gradebook_visit_current_v1(oldrow.visit_id,oldrow.dog_id,oldrow.visit_date) then raise exception 'Gradebook unavailable' using errcode='42501';end if;
 if p_expected_revision is distinct from oldrow.revision then raise exception 'Gradebook revision changed' using errcode='40001';end if;
 if not private.gradebook_marks_valid_v1(p_marks) or not private.gradebook_archive_safe_v2(oldrow.marks,p_marks) then raise exception 'Invalid gradebook entry' using errcode='22023';end if;
 if p_marks=oldrow.marks and btrim(p_message)=oldrow.message then raise exception 'No changes' using errcode='22023';end if;
 update private.gradebook_day_v1 set marks=p_marks,message=btrim(p_message),touched=true,edited_at=clock_timestamp(),revision=revision+1,day_bee=false where dog_id=p_dog and visit_id=p_visit returning * into newrow;
 insert into private.gradebook_audit_v2(actor_user_id,dog_id,visit_id,action,reason,before_state,after_state) values(actor,p_dog,p_visit,'grade_correct',btrim(p_reason),to_jsonb(oldrow)-'recipient_user_id',to_jsonb(newrow)-'recipient_user_id');
 return to_jsonb(newrow)-'recipient_user_id';
end $$;
revoke all on function public.admin_gradebook_correct_v2(bigint,bigint,integer,jsonb,text,text) from public,anon,service_role;
grant execute on function public.admin_gradebook_correct_v2(bigint,bigint,integer,jsonb,text,text) to authenticated;

create function public.admin_gradebook_audit_v2(p_dog bigint,p_visit bigint) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform private.gradebook_staff_v2();
 if not exists(select 1 from private.gradebook_day_v1 a where a.dog_id=p_dog and a.visit_id=p_visit and a.published_at is not null and private.gradebook_scope_current_v1(a.recipient_user_id,a.dog_id,a.visit_date) and private.gradebook_visit_current_v1(a.visit_id,a.dog_id,a.visit_date)) then raise exception 'Gradebook unavailable' using errcode='42501';end if;
 return coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at desc,e.id desc) from private.gradebook_audit_v2 e where e.dog_id=p_dog and e.visit_id=p_visit),'[]'::jsonb);
end $$;
revoke all on function public.admin_gradebook_audit_v2(bigint,bigint) from public,anon,service_role;
grant execute on function public.admin_gradebook_audit_v2(bigint,bigint) to authenticated;

-- Existing staff RPC keeps the identical signature/grants; applies dynamic catalog and archive validation.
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
 if p_action='get' then return to_jsonb(a)-'recipient_user_id';end if;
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
 return to_jsonb(a)-'recipient_user_id';
end $$;
revoke all on function public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text) from public,anon,service_role;
grant execute on function public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text) to authenticated;


commit;
