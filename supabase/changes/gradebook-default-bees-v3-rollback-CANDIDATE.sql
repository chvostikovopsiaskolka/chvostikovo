-- CANDIDATE ONLY: exact preactivation rollback; never use after any grade or review row exists.
-- Turn off optional Edge flags first; after activation use the data-preserving scoped disable only.
begin;
lock table private.gradebook_pilot_scope_v1, private.gradebook_day_v1, private.gradebook_review_notice_v3 in access exclusive mode;
do $guard$
begin
 if exists(select 1 from private.gradebook_pilot_scope_v1 where default_subject_bees_from is not null or review_reminder_enabled)
   or exists(select 1 from private.gradebook_day_v1)
   or exists(select 1 from private.gradebook_review_notice_v3)
   or exists(select 1 from public.portal_notifications where notification_type='gradebook_entry') then
   raise exception 'Gradebook V3 rollback refused: activation or records exist; use scoped disable';
 end if;
 if not exists(select 1 from pg_proc where oid='public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text)'::regprocedure
   and md5(prosrc)='7758478b266b2f3f8e04a48306ad2434' and prosecdef and proconfig=array['search_path=""'])
   or not exists(select 1 from pg_proc where oid='private.gradebook_enqueue_published_v1(timestamptz)'::regprocedure
   and md5(prosrc)='b68551d7a34eef9f50fde22dea89a971' and not prosecdef and proconfig=array['search_path=""']) then
   raise exception 'Unexpected gradebook V3 definitions; rollback refused';
 end if;
end $guard$;
-- Restore exact previously deployed V2 editor and V1 notification function bodies and grants.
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
create or replace function private.gradebook_enqueue_published_v1(p_now timestamptz)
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
-- Remove only V3 additions, after the guard proved no records or activation exist.
drop trigger gradebook_defaults_v3 on private.gradebook_day_v1;
drop trigger gradebook_review_dispatch_v3 on private.gradebook_review_notice_v3;
drop function public.portal_gradebook_push_summary_v3(uuid,bigint,text);
drop function public.admin_gradebook_review_push_current_v3(uuid,bigint);
drop function private.gradebook_enqueue_review_v3(timestamptz);
drop function private.gradebook_review_due_v3(timestamptz);
drop function private.gradebook_apply_default_marks_v3();
drop function private.gradebook_default_marks_v3();
drop table private.gradebook_review_notice_v3;
alter table private.gradebook_pilot_scope_v1 drop column default_subject_bees_from, drop column review_reminder_enabled;
commit;
