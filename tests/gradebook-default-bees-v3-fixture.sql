\set ON_ERROR_STOP on
set timezone='Europe/Bratislava';
insert into auth.users values ('00000000-0000-4000-8000-000000000001',now()),('00000000-0000-4000-8000-000000000002',now()),('00000000-0000-4000-8000-000000000003',now());
insert into auth.users values ('00000000-0000-4000-8000-000000000004',now()),('00000000-0000-4000-8000-000000000005',now());
insert into public.staff values('00000000-0000-4000-8000-000000000004',true),('00000000-0000-4000-8000-000000000005',false);
insert into public.dogs values(1,10,true),(2,20,true),(3,30,true);
insert into public.customer_owner_links values('00000000-0000-4000-8000-000000000001',10,array[1]),('00000000-0000-4000-8000-000000000002',20,array[2]),('00000000-0000-4000-8000-000000000003',30,array[3]);
insert into public.customer_profiles values('00000000-0000-4000-8000-000000000001','active'),('00000000-0000-4000-8000-000000000002','active'),('00000000-0000-4000-8000-000000000003','active');
insert into public.reservations values (10,1,'2026-12-26','attended'),(20,2,'2026-12-26','attended'),(30,3,'2026-12-26','no_show');
insert into public.visits values(100,1,10,'2026-12-26'),(200,2,20,'2026-12-26'),(300,3,30,'2026-12-26'),(400,1,null,'2026-12-25');
insert into private.gradebook_pilot_scope_v1(dog_id,recipient_user_id,starts_on,enabled,auto_publish_enabled,notifications_enabled) values(1,'00000000-0000-4000-8000-000000000001','2026-12-26',true,true,true),(2,'00000000-0000-4000-8000-000000000002','2026-12-26',true,true,true),(3,'00000000-0000-4000-8000-000000000003','2026-12-26',true,true,true);
-- Inertia and isolation: null flag for all; enable one synthetic scope only.
do $$begin if exists(select 1 from private.gradebook_pilot_scope_v1 where default_subject_bees_from is not null or review_reminder_enabled) then raise exception 'hardoff failed';end if;end$$;
update private.gradebook_pilot_scope_v1 set default_subject_bees_from='2026-12-26',review_reminder_enabled=true where dog_id=1;
select private.gradebook_sync_today_v1('2026-12-26 17:00:00+01');
do $$begin if (select count(*) from private.gradebook_day_v1)<>2 or (select count(*) from private.gradebook_day_v1 a cross join lateral jsonb_object_keys(a.marks) where a.dog_id=1)<>8 or (select marks from private.gradebook_day_v1 where dog_id=2)<>'{}'::jsonb then raise exception 'wrong default or scope';end if;end$$;
do $$begin if private.gradebook_review_due_v3('2026-12-26 16:59:59+01') then raise exception 'early staff reminder';end if;end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',false);
-- get() uses the real local day. The test clock day must match the synthetic fixture.
do $$begin if (clock_timestamp() at time zone 'Europe/Bratislava')::date='2026-12-26' then
 if (public.admin_gradebook_day_v1(1,'get')->>'default_subject_bees')::boolean is not true or (public.admin_gradebook_day_v1(2,'get')->>'default_subject_bees')::boolean is not false or public.admin_gradebook_day_v1(1,'get') ? 'recipient_user_id' then raise exception 'admin defaults mode or privacy';end if;
 end if;end$$;
-- Real staff RPC autosave contract, isolated in a rolled-back subtransaction.
-- The mandatory wrapper maps this fixture to the actual Bratislava-local day.
do $$declare entry jsonb; held jsonb; first_save jsonb; latest_save jsonb; rev integer;
begin if (clock_timestamp() at time zone 'Europe/Bratislava')::date='2026-12-26' then
 begin
  entry:=public.admin_gradebook_day_v1(1,'get');rev:=(entry->>'revision')::integer;
  held:=public.admin_gradebook_day_v1(1,'hold',rev);
  if (held->>'revision')::integer<>rev or (held->>'touched')::boolean is not true then raise exception 'hold changed revision or failed quiet gate';end if;
  first_save:=public.admin_gradebook_day_v1(1,'save',rev,jsonb_build_object('civics',jsonb_build_object('mark','pig','note','first synthetic autosave')),'');
  latest_save:=public.admin_gradebook_day_v1(1,'save',rev+1,jsonb_build_object('civics',jsonb_build_object('mark','pig','note','latest synthetic autosave')),'');
  if (first_save->>'revision')::integer<>rev+1 or (latest_save->>'revision')::integer<>rev+2 or latest_save->'marks'->'civics'->>'note'<>'latest synthetic autosave' or latest_save->>'published_at' is not null or (select count(*) from jsonb_each(latest_save->'marks'))<>8 then raise exception 'autosave latest revision, retained defaults, no publication';end if;
  begin
   perform public.admin_gradebook_day_v1(1,'save',rev+1,jsonb_build_object('civics',jsonb_build_object('mark','bee','note','stale synthetic autosave')),'');
   raise exception 'stale staff revision accepted';
  exception when serialization_failure then null;end;
  if (select marks->'civics'->>'note' from private.gradebook_day_v1 where dog_id=1)<>'latest synthetic autosave' or (select revision from private.gradebook_day_v1 where dog_id=1)<>rev+2 or exists(select 1 from portal_notifications) then raise exception 'stale save overwrote actual draft or notified';end if;
  raise exception 'fixture autosave rollback' using errcode='P0002';
 exception when no_data_found then if sqlerrm<>'fixture autosave rollback' then raise;end if;end;
 end if;end$$;
update private.gradebook_pilot_scope_v1 set auto_publish_enabled=false where dog_id=1;
do $$begin if private.gradebook_review_due_v3('2026-12-26 17:00:00+01') then raise exception 'must not promise automatic publication when disabled';end if;end$$;
update private.gradebook_pilot_scope_v1 set auto_publish_enabled=true where dog_id=1;
select private.gradebook_enqueue_published_v1('2026-12-26 17:00:00+01');
select private.gradebook_enqueue_published_v1('2026-12-26 17:01:00+01');
do $$begin if (select count(*) from private.gradebook_review_notice_v3)<>1 or not exists(select 1 from private.gradebook_review_notice_v3 where recipient_user_id='00000000-0000-4000-8000-000000000004') or exists(select 1 from portal_notifications) or private.gradebook_review_due_v3('2026-12-26 17:15:00+01') then raise exception 'staff dedup/audience/window';end if;end$$;
update private.gradebook_day_v1 set marks=jsonb_build_object('civics',jsonb_build_object('mark','pig','note','synthetic-private-exception')),touched=true,edited_at='2026-12-26 17:04:00+01',revision=revision+1 where dog_id=1;
do $$begin if (select count(*) from private.gradebook_day_v1 a cross join lateral jsonb_object_keys(a.marks) where a.dog_id=1)<>8 or (select marks->'civics'->>'mark' from private.gradebook_day_v1 where dog_id=1)<>'pig' then raise exception 'exception not preserved';end if;end$$;
select private.gradebook_auto_publish_v1('2026-12-26 17:15:00+01');
do $$begin if (select published_at from private.gradebook_day_v1 where dog_id=1) is not null or (select day_bee from private.gradebook_day_v1 where dog_id=2) is not true then raise exception 'timer or legacy broken';end if;end$$;
select private.gradebook_auto_publish_v1('2026-12-26 17:19:00+01');
do $$begin if (select published_at from private.gradebook_day_v1 where dog_id=1) is null or (select day_bee from private.gradebook_day_v1 where dog_id=1) then raise exception 'publish or double bee';end if;end$$;
select private.gradebook_enqueue_published_v1('2026-12-26 17:19:00+01');
select private.gradebook_enqueue_published_v1('2026-12-26 17:20:00+01');
do $$begin if (select count(*) from public.portal_notifications)<>2 or not exists(select 1 from public.portal_notifications where entity_id=100 and body like '%Včielky: 7%' and body like '%Prasiatka: 1%' and push_body not like '%synthetic-private-exception%') or not exists(select 1 from public.portal_notifications where entity_id=200 and push_body='V žiackej knižke pribudol nový zápis.') then raise exception 'count or dedup or privacy';end if;end$$;
do $$begin if public.portal_gradebook_push_summary_v3('00000000-0000-4000-8000-000000000001',100,'gradebook:100')<>jsonb_build_object('bees',7,'pigs',1) or public.portal_gradebook_push_summary_v3('00000000-0000-4000-8000-000000000002',100,'gradebook:100') is not null or public.portal_gradebook_push_summary_v3('00000000-0000-4000-8000-000000000001',100,'wrong-event') is not null or has_function_privilege('authenticated','public.portal_gradebook_push_summary_v3(uuid,bigint,text)','execute') or has_table_privilege('authenticated','private.gradebook_review_notice_v3','SELECT') then raise exception 'RPC count scope/access';end if;end$$;
-- Historical corrections are not repopulated by trigger after publication.
update private.gradebook_day_v1 set marks=jsonb_build_object('civics',jsonb_build_object('mark','pig','note','corrected')) where dog_id=1;
do $$begin if (select count(*) from private.gradebook_day_v1 a cross join lateral jsonb_object_keys(a.marks) where a.dog_id=1)<>1 then raise exception 'correction altered';end if;end$$;
do $$begin if not exists(select 1 from portal_notifications where entity_id=100 and body like '%Včielky: 7 · Prasiatka: 1. Pozrite si, prečo.%' and body not like '%synthetic-private-exception%') then raise exception 'neutral count copy or private note leak';end if;end$$;
select 'PASS scoped default bees, manual pig, timestamp, no extra day bee, legacy, no-show, notification counts and dedupe, historical corrections';
-- Disable after an already auto-filled draft: preserve marks, generic push,
-- do not create an illegal extra day-level bee after a safe kill switch.
insert into auth.users values ('00000000-0000-4000-8000-000000000006',now());
insert into public.dogs values(4,40,true);
insert into public.customer_owner_links values('00000000-0000-4000-8000-000000000006',40,array[4]);
insert into public.customer_profiles values('00000000-0000-4000-8000-000000000006','active');
insert into public.reservations values(40,4,'2026-12-26','attended');
insert into public.visits values(500,4,40,'2026-12-26');
insert into private.gradebook_pilot_scope_v1(dog_id,recipient_user_id,starts_on,enabled,auto_publish_enabled,notifications_enabled,default_subject_bees_from) values(4,'00000000-0000-4000-8000-000000000006','2026-12-26',true,true,true,'2026-12-26');
select private.gradebook_sync_today_v1('2026-12-26 17:21:00+01');
update private.gradebook_pilot_scope_v1 set default_subject_bees_from=null,review_reminder_enabled=false where dog_id=4;
select private.gradebook_auto_publish_v1('2026-12-26 17:36:00+01');
select private.gradebook_enqueue_published_v1('2026-12-26 17:36:00+01');
do $$begin if (select count(*) from private.gradebook_day_v1 a cross join lateral jsonb_object_keys(a.marks) where a.dog_id=4)<>8 or (select day_bee from private.gradebook_day_v1 where dog_id=4) or (select published_at from private.gradebook_day_v1 where dog_id=4) is null or not exists(select 1 from portal_notifications where entity_id=500 and body='V žiackej knižke pribudol nový zápis.') then raise exception 'disabled seeded draft rollback';end if;end$$;
select 'PASS safe disable preserves seeded draft and finishes publication without extra bee';
