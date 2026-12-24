// Isolated PGlite only. No Supabase connection or production IDs.
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import fs from 'node:fs';
const require=createRequire(import.meta.url),{PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',staff='00000000-0000-4000-8000-000000000003';
const q=async(sql,params=[]) => (await db.query(sql,params)).rows[0];
const date=(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit'})).format(new Date());
const when=time=>date+'T'+time+':00';
const sync=async(time)=>(await q("select private.gradebook_sync_today_v1($1::timestamp at time zone 'Europe/Bratislava') n",[when(time)])).n;
const auto=async(time)=>(await q("select coalesce(jsonb_agg(x),'[]'::jsonb) n from private.gradebook_auto_publish_v1($1::timestamp at time zone 'Europe/Bratislava') x",[when(time)])).n;
const read=async(u,dog)=>(await q('select public.portal_gradebook_entries_v1($1,$2) n',[u,dog])).n;
try{
 await db.exec("create role anon;create role authenticated;create role service_role;create schema auth;create schema private;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create table public.dogs(id bigint primary key,owner_id bigint,active boolean);create table public.staff(user_id uuid,active boolean);create table public.customer_owner_links(user_id uuid, owner_id bigint,allowed_dog_ids bigint[]);create table public.customer_profiles(user_id uuid,status text);create table public.reservations(id bigint primary key,dog_id bigint,reservation_date date,status text);create table public.visits(id bigint primary key,dog_id bigint,reservation_id bigint,visit_date date);create table public.portal_notifications(recipient_user_id uuid,notification_type text,title text,body text,entity_type text,entity_id bigint,event_key text,visible_from date,push_title text,push_body text,read_at timestamptz);create unique index on public.portal_notifications(recipient_user_id,event_key) where event_key is not null;");
 await db.exec(fs.readFileSync('supabase/changes/gradebook-pilot-v1-CANDIDATE.sql','utf8'));
 await db.exec("insert into auth.users values ('"+owner+"',now()),('"+other+"',now()),('"+staff+"',now()); insert into dogs values(1,10,true),(2,10,true),(3,30,true);insert into customer_owner_links values('"+owner+"',10,array[1]),('"+other+"',10,array[2]);insert into customer_profiles values('"+owner+"','active'),('"+other+"','active');insert into staff values('"+staff+"',true);");
 await db.query("insert into reservations values(10,1,$1,'attended'),(20,2,$1,'no_show'),(30,3,$1,'booked')",[date]);
 await db.query("insert into visits values(100,1,10,$1),(200,2,20,$1),(300,3,30,$1),(400,1,null,$1::date-1)",[date]);
 assert.equal(await sync('17:00'),0);await assert.rejects(read(owner,1),/unavailable/);
 await db.query('insert into private.gradebook_pilot_scope_v1(dog_id,recipient_user_id,starts_on,enabled,auto_publish_enabled) values(1,$1,$2,true,true),(2,$3,$2,true,true)',[owner,date,other]);
 assert.equal(await sync('17:00'),1);assert.equal(await sync('17:01'),0);assert.deepEqual(await read(owner,1),[]);
 assert.deepEqual(await read(other,2),[]);await assert.rejects(read(other,1),/unavailable/);await assert.rejects(read(owner,2),/unavailable/);
 for(const role of ['anon','authenticated','service_role']) assert.equal((await q("select has_table_privilege($1,'private.gradebook_day_v1','select') n",[role])).n,false);
 assert.equal((await q("select has_function_privilege('authenticated','public.portal_gradebook_entries_v1(uuid,bigint)','execute') n")).n,false);
 assert.equal((await q("select has_function_privilege('service_role','public.portal_gradebook_entries_v1(uuid,bigint)','execute') n")).n,true);
 assert.equal((await q("select relrowsecurity n from pg_class where oid='private.gradebook_day_v1'::regclass")).n,true);
 assert.equal((await q("select private.gradebook_marks_valid_v1('{\"unknown\":{\"mark\":\"bee\"}}') n")).n,false);
 assert.equal((await q("select private.gradebook_marks_valid_v1('{\"civics\":{\"mark\":\"bee\",\"note\":null}}') n")).n,false);
 assert.equal((await q("select private.gradebook_marks_valid_v1('{\"civics\":{\"mark\":\"pig\",\"note\":\"Synthetic comment\"}}') n")).n,true);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
 await assert.rejects(q("select public.admin_gradebook_day_v1(1,'get')"),/unavailable/);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[staff]);
 assert.equal((await q("select public.admin_gradebook_day_v1(1,'get') n")).n.revision,1);
 assert.equal((await q("select public.admin_gradebook_today_v1() n")).n.days.length,1);
 const held=(await q("select public.admin_gradebook_day_v1(1,'hold',1) n")).n;assert.equal(held.touched,true);assert.equal(held.revision,1);assert.deepEqual(held.marks,{});
 await assert.rejects(q("select public.admin_gradebook_day_v1(1,'save',1,$1,'')",['{"unknown":{"mark":"bee"}}']),/Invalid gradebook entry/);
 const saved=(await q("select public.admin_gradebook_day_v1(1,'save',1,$1,'Draft') n",['{"rest":{"mark":"bee","note":"Fixture"}}'])).n;
 assert.equal(saved.revision,2);assert.equal(saved.touched,true);assert.deepEqual(await read(owner,1),[]);
 await assert.rejects(q("select public.admin_gradebook_day_v1(1,'save',1,'{}','')"),/revision changed/);

 assert.deepEqual(await auto('17:14'),[]);
 // Explicit edit during review means grace period restarts; direct update here only in synthetic fixture.
 await db.query("update private.gradebook_day_v1 set marks='{ \"civics\":{\"mark\":\"pig\",\"note\":\"Synthetic comment\"}}',message='Synthetic daily note',touched=true,edited_at=$1::timestamp at time zone 'Europe/Bratislava',revision=2 where dog_id=1",[when('17:10')]);
 assert.deepEqual(await auto('17:15'),[]);assert.deepEqual(await auto('17:24'),[]);assert.deepEqual(await auto('17:25'),[100]);assert.deepEqual(await auto('17:26'),[]);
 const published=await read(owner,1);assert.equal(published.length,1);assert.equal(published[0].day_bee,false);assert.equal(published[0].marks.civics.mark,'pig');assert.equal(published[0].note,'Synthetic daily note');assert.equal(published[0].revision,3);
 assert.ok(!('recipient_user_id' in published[0]));assert.ok(!('edited_at' in published[0]));
 const enqueue=async(time)=>(await q("select private.gradebook_enqueue_published_v1($1::timestamp at time zone 'Europe/Bratislava') n",[when(time)])).n;
 assert.equal(await enqueue('17:25'),0);
 assert.equal((await q("select count(*)::int n from portal_notifications")).n,0);
 await db.exec("update private.gradebook_pilot_scope_v1 set notifications_enabled=true where dog_id=1");
 assert.equal(await enqueue('17:25'),1);assert.equal(await enqueue('17:26'),0);
 const notice=await q("select * from portal_notifications");assert.equal(notice.entity_id,100);assert.equal(notice.event_key,'gradebook:100');assert.equal(notice.push_title,'Chvostíkovo');assert.ok(!JSON.stringify(notice).includes('Synthetic'));
 assert.equal((await q("select public.portal_gradebook_push_current_v1($1,100,'gradebook:100') n",[owner])).n,true);
 assert.equal((await q("select public.portal_gradebook_badge_v1($1,1) n",[owner])).n,3);
 assert.equal((await q("select public.portal_gradebook_badge_v1($1,1) n",[other])).n,0);
 assert.equal((await q("select public.portal_gradebook_read_v1($1,1,array[100]::bigint[]) n",[owner])).n,0);assert.equal((await q("select public.portal_gradebook_badge_v1($1,1) n",[owner])).n,0);
 assert.equal((await q("select public.portal_gradebook_push_current_v1($1,100,'gradebook:100') n",[other])).n,false);

 await db.exec("update reservations set status='no_show' where id=10");assert.deepEqual(await read(owner,1),[]);assert.deepEqual(await auto('17:30'),[]);assert.equal((await q("select public.portal_gradebook_push_current_v1($1,100,'gradebook:100') n",[owner])).n,false);
 await db.exec("update reservations set status='attended' where id=10;delete from private.gradebook_day_v1 where dog_id=1");
 assert.equal(await sync('17:00'),1);assert.deepEqual(await auto('17:15'),[100]);const untouched=(await read(owner,1))[0];assert.equal(untouched.day_bee,true);assert.deepEqual(untouched.marks,{});
 await db.exec("update customer_owner_links set allowed_dog_ids=array[9] where user_id='"+owner+"'");await assert.rejects(read(owner,1),/unavailable/);assert.deepEqual(await auto('17:40'),[]);
 console.log('PASS isolated gradebook: default-off, exact owner/dog, current confirmed attendance only, no historical drafts, no-show excluded, draft privacy, role/ACL/RLS, subject validation, staff gate, repeat sync, edit quiet period, publish once, cancellation correction, day-only automatic bee, revoked link. No cron, queue or push.');
}finally{await db.close();}
