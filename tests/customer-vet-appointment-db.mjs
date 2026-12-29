import {createRequire} from 'node:module';import assert from 'node:assert/strict';import fs from 'node:fs';
const require=createRequire(import.meta.url),{PGlite}=require((process.env.PGLITE_MODULE||'@electric-sql/pglite'));const db=new PGlite();
const U='00000000-0000-4000-8000-000000000001',V='00000000-0000-4000-8000-000000000002',A='00000000-0000-4000-8000-000000000101',B='00000000-0000-4000-8000-000000000102';
try{
await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema private;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create table public.dogs(id bigint primary key,owner_id bigint,active boolean);
create table public.customer_owner_links(user_id uuid,owner_id bigint,allowed_dog_ids bigint[]);create table public.customer_profiles(user_id uuid,status text);
create table private.passport_vet_contact(dog_id bigint primary key,clinic_name text);create table public.portal_notifications(id bigint generated always as identity,recipient_user_id uuid,notification_type text,title text,body text,entity_type text,entity_id bigint,event_key text,visible_from date,visible_until date,push_title text,push_body text,read_at timestamptz);create unique index on public.portal_notifications(recipient_user_id,event_key) where event_key is not null;
insert into auth.users values('${U}',now()),('${V}',now());insert into dogs values(1,10,true),(2,10,true);insert into customer_owner_links values('${U}',10,array[1]),('${V}',10,array[2]);insert into customer_profiles values('${U}','active'),('${V}','active');insert into private.passport_vet_contact values(1,'Synthetic clinic'),(2,'Other clinic');`);
await db.exec(fs.readFileSync('supabase/changes/passport-vet-appointment-pilot.sql','utf8'));
const q=async(sql,params=[])=> (await db.query(sql,params)).rows[0];
const d=(await q("select ((now() at time zone 'Europe/Bratislava')::date+1)::text d")).d;
const d2=(await q("select ((now() at time zone 'Europe/Bratislava')::date+2)::text d")).d;
const call=async(u,dog,action,id=null,rev=null,day=null,time=null,purpose=null)=>(await q('select public.portal_passport_vet_appointment_v1($1,$2,$3,$4,$5,$6,$7,$8) as a',[u,dog,action,id,rev,day,time,purpose])).a;
await assert.rejects(call(V,1,'get'),/Termín nie je dostupný/);await assert.rejects(call(U,2,'get'),/Termín nie je dostupný/);assert.equal(await call(U,1,'get'),null);
assert.equal((await q("select has_function_privilege('authenticated','public.portal_passport_vet_appointment_v1(uuid,bigint,text,uuid,integer,date,time,text)','execute') as allowed")).allowed,false);
assert.equal((await q("select has_table_privilege('authenticated','private.passport_vet_appointment_v1','select') as allowed")).allowed,false);
const a=await call(U,1,'save',A,0,d,'12:30','vaccination');assert.equal(a.revision,1);assert.equal(a.scheduled_time,'12:30');assert.ok(!('recipient_user_id' in a));
assert.deepEqual(await call(U,1,'save',A,0,d,'12:30','vaccination'),a);
await assert.rejects(call(U,1,'save',A,0,d2,'12:30','vaccination'),/Termín sa zmenil/);
await assert.rejects(call(U,1,'save',B,1,d2,'12:30','vaccination'),/Termín sa zmenil/);
const push=async (day,time,offset=0)=>(await q("select private.enqueue_vet_appointment_v1((($1::date+$2::time) at time zone 'Europe/Bratislava')+($3::int*interval '1 day')) n",[day,time,offset])).n;
assert.equal(await push(d,'07:59',-1),0);assert.equal(await push(d,'08:15',-1),1);assert.equal(await push(d,'09:15',-1),0);
assert.equal(await push(d,'12:29'),0);assert.equal(await push(d,'12:30'),1);assert.equal(await push(d,'13:00'),0);
const cancelled=await call(U,1,'cancel',A,1);assert.equal(cancelled.status,'cancelled');assert.equal(cancelled.revision,2);assert.deepEqual(await call(U,1,'cancel',A,1),cancelled);assert.equal(await push(d,'14:00'),0);
assert.equal((await q('select count(*)::int n from portal_notifications where read_at is not null')).n,2);
assert.equal((await q("select public.portal_vet_appointment_push_current_v1($1,1,$2) valid",[U,'vet-appointment:'+A+':1:before'])).valid,false);
const next=await call(U,1,'save',B,2,d2,'15:00','other');assert.equal(next.revision,3);assert.equal(await push(d2,'08:15',-1),1);assert.equal(await push(d2,'15:00'),0);
await db.exec(`update public.customer_owner_links set allowed_dog_ids=array[2] where user_id='${U}';`);assert.equal(await push(d2,'10:00',-1),0);await assert.rejects(call(U,1,'get'),/Termín nie je dostupný/);
console.log('PASS isolated appointment: exact owner scope, per-dog row, idempotent retry, revision, before/day-of, cancel, expiry, other visit, revoked link. No push dispatch.');
// Independent typed details extension, applied to existing V1 data; legacy rows remain readable.
await db.exec(fs.readFileSync('supabase/changes/passport-vet-appointment-details-draft.sql','utf8'));
await db.query('update customer_owner_links set allowed_dog_ids=array[1] where user_id=$1',[U]);
const typed=async(action,rev=null,kind=null,reason=null,purpose='vaccination',id=B,day=d2,user=U,dog=1)=>(await q('select public.portal_passport_vet_appointment_details_v1($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) a',[user,dog,action,id,rev,day,'15:00',purpose,kind,reason])).a;
const resolve=async(id,user=U,dog=1)=>(await q('select public.portal_passport_vet_notice_details_v1($1,$2,$3) a',[user,dog,id])).a;
assert.equal((await q('select public.portal_passport_vet_details_capability_v1($1,1) enabled',[U])).enabled,false);
await assert.rejects(typed('get'),/Appointment unavailable/);
for (const role of ['anon','authenticated']) {
 for (const sig of ['portal_passport_vet_appointment_details_v1(uuid,bigint,text,uuid,integer,date,time,text,text,text)','portal_passport_vet_notice_details_v1(uuid,bigint,bigint)','portal_passport_vet_details_capability_v1(uuid,bigint)']) assert.equal((await q('select has_function_privilege($1,$2,\'execute\') allowed',[role,'public.'+sig])).allowed,false);
 assert.equal((await q('select has_table_privilege($1,\'private.passport_vet_appointment_details_v1\',\'select\') allowed',[role])).allowed,false);
}
await db.query('update private.passport_vet_details_config_v1 set enabled=true,pilot_user_id=$1,pilot_dog_id=1',[U]);
assert.equal((await typed('get')).other_reason,null);assert.equal((await typed('get')).vaccination_type,null);
await assert.rejects(typed('get',null,null,null,'other',B,d2,V,1),/Appointment unavailable/);
await assert.rejects(typed('get',null,null,null,'other',B,d2,U,2),/Appointment unavailable/);
for (const input of [[null,null,'vaccination'],['invalid',null,'vaccination'],['rabies','reason','vaccination'],['rabies',null,'other'],[null,'x'.repeat(201),'other'],[null,'x\ny','other']]) await assert.rejects(typed('save',3,...input),/Invalid appointment details/);
const reason=await typed('save',3,null,'  Kontrola  ','other');assert.equal(reason.revision,4);assert.equal(reason.other_reason,'Kontrola');assert.equal(reason.vaccination_type,null);
assert.deepEqual(await typed('save',3,null,'  Kontrola  ','other'),reason);
await assert.rejects(typed('save',3,null,'changed','other'),/Appointment changed/);
assert.equal((await call(U,1,'get')).other_reason,undefined);
assert.equal((await q("select count(*)::int n from portal_notifications where body like '%Kontrola%' or push_body like '%Kontrola%'")).n,0);
const change=await typed('save',4,'infectious',null);assert.equal(change.revision,5);assert.equal(change.vaccination_type,'infectious');assert.equal(change.other_reason,null);
assert.deepEqual(await typed('save',4,'infectious',null),change);
await assert.rejects(typed('save',4,'rabies',null),/Appointment changed/);
const kind=await typed('save',5,'kennel_cough',null);assert.equal(kind.revision,6);assert.equal(kind.vaccination_type,'kennel_cough');
// Local simulated clock date for resolver; no notification dispatch. Direct fixture update date does not change revision.
const today=(await q("select (clock_timestamp() at time zone 'Europe/Bratislava')::date::text d")).d;
await db.query("update private.passport_vet_appointment_v1 set scheduled_on=$1,scheduled_time='00:00' where dog_id=1",[today]);
const note=async(stage,revision=6,nt='vet_appointment_vaccination')=>(await q("insert into portal_notifications(recipient_user_id,notification_type,entity_type,entity_id,event_key,visible_from,visible_until) values($1,$2,'dog',1,$3,$4,$4) returning id",[U,nt,'vet-appointment:'+B+':'+revision+':'+stage,today])).id;
const n=await note('vaccination');assert.deepEqual(await resolve(n),{route:'vaccines',vaccination_type:'kennel_cough'});
assert.equal(await resolve(n,V),null);assert.equal(await resolve(n,U,2),null);assert.equal(await resolve(999999),null);
const mismatch=await note('before',6);assert.equal(await resolve(mismatch),null);
const stale=await note('vaccination',5);assert.equal(await resolve(stale),null);
await db.exec("update private.passport_vet_appointment_v1 set scheduled_time='24:00' where dog_id=1");
assert.equal(await resolve(n),null);
await db.exec("update private.passport_vet_appointment_v1 set scheduled_time='00:00' where dog_id=1");
const cancel=await typed('cancel',6);assert.equal(cancel.status,'cancelled');assert.equal(cancel.vaccination_type,null);assert.equal(await resolve(n),null);
assert.equal((await q('select count(*)::int n from private.passport_vet_appointment_details_v1')).n,0);
const newOne=await typed('save',7,null,'Private other reason','other',A);assert.equal(newOne.revision,8);
const legacy=await call(U,1,'save',A,8,d2,'16:00','vaccination');assert.equal(legacy.revision,9);
assert.equal((await q('select count(*)::int n from private.passport_vet_appointment_details_v1')).n,0);
assert.equal((await typed('get',null,null,null,'other',A)).vaccination_type,null);
await db.query("update private.passport_vet_appointment_v1 set scheduled_on=(clock_timestamp() at time zone 'Europe/Bratislava')::date+1 where dog_id=1");
const before=(await q("insert into portal_notifications(recipient_user_id,notification_type,entity_type,entity_id,event_key,visible_from,visible_until) values($1,'vet_appointment_before','dog',1,$2,$3,$3) returning id",[U,'vet-appointment:'+A+':9:before',today])).id;
const lateEnough=(await q("select (clock_timestamp() at time zone 'Europe/Bratislava')::time>=time '08:00' a")).a;
assert.deepEqual(await resolve(before),lateEnough?{route:'appointment',vaccination_type:null}:null);
await db.query("update private.passport_vet_appointment_v1 set scheduled_on=$1,scheduled_time='00:00' where dog_id=1",[today]);
const legacyNotice=(await q("insert into portal_notifications(recipient_user_id,notification_type,entity_type,entity_id,event_key,visible_from,visible_until) values($1,'vet_appointment_vaccination','dog',1,$2,$3,$3) returning id",[U,'vet-appointment:'+A+':9:vaccination',today])).id;
assert.deepEqual(await resolve(legacyNotice),{route:'vaccines',vaccination_type:null});
await db.query('update customer_owner_links set allowed_dog_ids=array[2] where user_id=$1',[U]);assert.equal(await resolve(legacyNotice),null);
await db.query('update customer_owner_links set allowed_dog_ids=array[1] where user_id=$1',[U]);
await db.exec(fs.readFileSync('supabase/changes/passport-vet-appointment-details-disable-draft.sql','utf8'));
await assert.rejects(typed('get'),/Appointment unavailable/);assert.equal((await call(U,1,'get')).revision,9);
console.log('PASS typed appointment details: hard-off, ownership, private ACL, bounds, legacy data, replay/conflict, reason privacy, exact current notice, stale/foreign/mismatch/time gating, cancel and legacy cleanup, kill switch.');
}finally{await db.close();}

// Additional exact production reminder-rule candidate and rollback; retained V1 fixture above.
await import('./customer-push-reminder-rules-dec29.mjs');
