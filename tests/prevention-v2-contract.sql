\set ON_ERROR_STOP on
\i tests/prevention-v2-fixture.sql
\i supabase/changes/passport-prevention-v2-CANDIDATE.sql
insert into auth.users values ('00000000-0000-4000-8000-000000000001',now(),null),('00000000-0000-4000-8000-000000000002',now(),null);
insert into public.customer_profiles values('00000000-0000-4000-8000-000000000001','active'),('00000000-0000-4000-8000-000000000002','active');
insert into public.dogs values(1,10,true),(2,20,true);
insert into public.customer_owner_links values('00000000-0000-4000-8000-000000000001',10,array[1]::bigint[]),('00000000-0000-4000-8000-000000000002',20,array[2]::bigint[]);
insert into private.passport_extras_pilot_binding_v1 values(true,true,true,'00000000-0000-4000-8000-000000000001',1);
select public.portal_passport_extras_pilot_prevention_v1('00000000-0000-4000-8000-000000000001',1,'00000000-0000-4000-8000-000000000010','deworming','planned',current_date+10,current_date+9);
do $$ declare actor uuid:='00000000-0000-4000-8000-000000000001';other uuid:='00000000-0000-4000-8000-000000000002';entry uuid:='00000000-0000-4000-8000-000000000011';op uuid:='00000000-0000-4000-8000-000000000012';day date:=(clock_timestamp() at time zone 'Europe/Bratislava')::date; at9 timestamptz:=(day+time '09:00') at time zone 'Europe/Bratislava'; result jsonb; ver text; oldkey text; image text:=encode(decode('ffd800ffd9','hex'),'base64'); begin
 if public.portal_passport_prevention_get_v2(actor,1) is not null then raise exception 'default flag leaked';end if;
 begin perform public.portal_passport_prevention_save_v2(actor,1,entry,'deworming',day-5,day,null,op,'replace',image);raise exception 'disabled save succeeded';exception when insufficient_privilege then null;end;
 if exists(select from private.passport_prevention_details_v2) or exists(select from public.portal_notifications) then raise exception 'migration write leak';end if;
 if has_function_privilege('authenticated','public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text)','execute') or has_table_privilege('authenticated','private.passport_prevention_details_v2','select') then raise exception 'grant leak';end if;
 update private.passport_prevention_config_v2 set enabled=true,pilot_user_id=actor,pilot_dog_id=1 where singleton;
 if public.portal_passport_prevention_get_v2(other,1) is not null or public.portal_passport_prevention_get_v2(actor,2) is not null then raise exception 'cross owner read';end if;
 result:=public.portal_passport_prevention_save_v2(actor,1,entry,'deworming',day-5,day,null,op,'replace',image);
 if jsonb_array_length(result->'prevention')<>2 or not exists(select from jsonb_array_elements(result->'prevention') a where a->>'entry_id'=entry::text and a->>'next_reminder'=day::text and (a->>'has_photo')::bool) or result::text like '%'||image||'%' then raise exception 'wrong V2 response or image leaked';end if;
 if public.portal_passport_prevention_photo_v2(actor,1,entry)<>image then raise exception 'photo not saved';end if;
 begin perform public.portal_passport_prevention_photo_v2(other,1,entry);raise exception 'cross photo succeeded';exception when insufficient_privilege then null;end;
 result:=public.portal_passport_prevention_save_v2(actor,1,entry,'deworming',day-5,day,null,op,'replace',image);
 if (select revision from private.passport_prevention_details_v2 where entry_id=entry)<>1 then raise exception 'retry duplicate';end if;
 begin perform public.portal_passport_prevention_save_v2(actor,1,entry,'deworming',day-5,day,null,gen_random_uuid(),'keep',null);raise exception 'stale edit succeeded';exception when serialization_failure then null;end;
 if private.enqueue_prevention_v2(at9)<>0 then raise exception 'reminder gate leaked';end if;
 update private.passport_prevention_config_v2 set reminders_enabled=true;
 if private.enqueue_prevention_v2(at9-interval '2 hours')<>0 or private.enqueue_prevention_v2(at9)<>1 or private.enqueue_prevention_v2(at9)<>0 then raise exception 'schedule/duplicate mismatch';end if;
 select event_key into oldkey from public.portal_notifications;
 if not exists(select from private.passport_prevention_due_v2(at9) d where d.event_key=oldkey) then raise exception 'missing due proof';end if;
 select a->>'version' into ver from jsonb_array_elements(result->'prevention') a where a->>'entry_id'=entry::text;
 result:=public.portal_passport_prevention_save_v2(actor,1,entry,'deworming',day-5,day+10,ver,gen_random_uuid(),'keep',null);
 if public.portal_passport_prevention_photo_v2(actor,1,entry)<>image or exists(select from private.passport_prevention_due_v2(at9)) or exists(select from public.portal_notifications where visible_until>=day) then raise exception 'edit/photo/expiry mismatch';end if;
 if not exists(select from private.passport_extras_pilot_prevention_v1 where status='planned' and remind_on=current_date+9) then raise exception 'legacy planned modified';end if;
 perform public.portal_passport_extras_pilot_prevention_v1(actor,1,entry,'deworming','done',day-4,null);
 if exists(select from private.passport_prevention_details_v2 where entry_id=entry) then raise exception 'legacy edit failed to revoke metadata';end if;
 -- Legacy inserts supersede a queued future repeat; avoid altering the user's legacy planned record.
 entry:=gen_random_uuid();op:=gen_random_uuid();
 result:=public.portal_passport_prevention_save_v2(actor,1,entry,'external_parasites',day-6,day,null,op,'replace',image);
 if private.enqueue_prevention_v2(at9)<>1 then raise exception 'second kind missing';end if;
 perform public.portal_passport_extras_pilot_prevention_v1(actor,1,gen_random_uuid(),'external_parasites','done',day-2,null);
 if exists(select from public.portal_notifications where notification_type='prevention_repeat' and event_key like 'prevention:external_parasites:%' and visible_until>=day) then raise exception 'legacy stale reminder visible';end if;
 delete from public.customer_owner_links where user_id=actor;
 if public.portal_passport_prevention_get_v2(actor,1) is not null or public.portal_prevention_push_current_v2(actor,1,oldkey) then raise exception 'revoked ownership accepted';end if;
 raise notice 'PASS prevention hard-off, legacy, isolated photo, idempotency, CAS, due and dedupe, edit/expiry and scope revocation';
end $$;

-- Execute actual rollback candidate; records remain, feature and scheduler are hard-off.
\i supabase/changes/passport-prevention-v2-disable-CANDIDATE.sql
do $$ begin
 if exists(select from private.passport_prevention_config_v2 where enabled or reminders_enabled) or private.enqueue_prevention_v2(clock_timestamp())<>0 then raise exception 'kill failed';end if;
 if not exists(select from private.passport_prevention_details_v2 where photo_data is not null) then raise exception 'kill destroyed data';end if;
 raise notice 'PASS kill switch retains private data and stops reminders';
end $$;
