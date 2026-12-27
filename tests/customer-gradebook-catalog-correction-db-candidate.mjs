// Isolated PGlite only. No Supabase connection or production IDs.
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import fs from 'node:fs';
const require=createRequire(import.meta.url),{PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const fixtureSchema="create role anon;create role authenticated;create role service_role;create schema auth;create schema private;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create table public.dogs(id bigint primary key,owner_id bigint,active boolean);create table public.staff(user_id uuid,active boolean);create table public.customer_owner_links(user_id uuid, owner_id bigint,allowed_dog_ids bigint[]);create table public.customer_profiles(user_id uuid,status text);create table public.reservations(id bigint primary key,dog_id bigint,reservation_date date,status text);create table public.visits(id bigint primary key,dog_id bigint,reservation_id bigint,visit_date date);create table public.portal_notifications(recipient_user_id uuid,notification_type text,title text,body text,entity_type text,entity_id bigint,event_key text,visible_from date,push_title text,push_body text,read_at timestamptz);create unique index on public.portal_notifications(recipient_user_id,event_key) where event_key is not null;";
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',staff='00000000-0000-4000-8000-000000000003';
const q=async(sql,params=[]) => (await db.query(sql,params)).rows[0];
const date=(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit'})).format(new Date());
const when=time=>date+'T'+time+':00';
const sync=async(time)=>(await q("select private.gradebook_sync_today_v1($1::timestamp at time zone 'Europe/Bratislava') n",[when(time)])).n;
const auto=async(time)=>(await q("select coalesce(jsonb_agg(x),'[]'::jsonb) n from private.gradebook_auto_publish_v1($1::timestamp at time zone 'Europe/Bratislava') x",[when(time)])).n;
const read=async(u,dog)=>(await q('select public.portal_gradebook_entries_v1($1,$2) n',[u,dog])).n;
try{
 await db.exec(fixtureSchema);
 await db.exec(fs.readFileSync('supabase/changes/gradebook-pilot-v1-CANDIDATE.sql','utf8'));
 await db.exec("insert into auth.users values ('"+owner+"',now()),('"+other+"',now()),('"+staff+"',now()); insert into dogs values(1,10,true),(2,10,true),(3,30,true);insert into customer_owner_links values('"+owner+"',10,array[1]),('"+other+"',10,array[2]);insert into customer_profiles values('"+owner+"','active'),('"+other+"','active');insert into staff values('"+staff+"',true);");
 await db.query("insert into reservations values(10,1,$1,'attended'),(20,2,$1,'no_show'),(30,3,$1,'booked')",[date]);
 await db.query("insert into visits values(100,1,10,$1),(200,2,20,$1),(300,3,30,$1),(400,1,null,$1::date-1)",[date]);
 await db.exec(fs.readFileSync('supabase/changes/gradebook-catalog-correction-v2-CANDIDATE.sql','utf8'));
 assert.equal((await q('select count(*)::int n from private.gradebook_subject_v2')).n,8);
 assert.equal((await q('select count(*)::int n from private.gradebook_audit_v2')).n,0);
 assert.equal((await q('select count(*)::int n from private.gradebook_day_v1')).n,0);
 assert.equal((await q('select count(*)::int n from portal_notifications')).n,0);
 const roleChecks=await db.query("select relrowsecurity,relacl::text acl from pg_class where oid in ('private.gradebook_subject_v2'::regclass,'private.gradebook_audit_v2'::regclass)");assert.equal(roleChecks.rows.length,2);assert.ok(roleChecks.rows.every(x=>x.relrowsecurity));assert.equal((await q("select count(*)::int n from pg_class c cross join lateral aclexplode(c.relacl) acl where c.oid in ('private.gradebook_subject_v2'::regclass,'private.gradebook_audit_v2'::regclass) and acl.grantee<>c.relowner" )).n,0);
 for(const role of ['anon','authenticated','service_role']) for(const table of ['private.gradebook_subject_v2','private.gradebook_audit_v2']) for(const privilege of ['select','insert','update','delete'])assert.equal((await q('select has_table_privilege($1,$2,$3) n',[role,table,privilege])).n,false);
 await assert.rejects(q('select public.portal_gradebook_catalog_v2($1,1)',[owner]),/unavailable/);
 await q("select set_config('request.jwt.claim.sub',$1,false)",[staff]);await assert.rejects(q("select public.admin_gradebook_subject_v2('list')"),/unavailable/);
 await db.query('insert into private.gradebook_pilot_scope_v1(dog_id,recipient_user_id,starts_on,enabled,auto_publish_enabled) values(1,$1,$2,true,true),(2,$3,$2,true,true)',[owner,date,other]);
 await q("select set_config('request.jwt.claim.sub',$1,false)",[other]);await assert.rejects(q("select public.admin_gradebook_subject_v2('list')"),/unavailable/);await assert.rejects(q('select public.admin_gradebook_history_v2(1)'),/unavailable/);await assert.rejects(q('select public.portal_gradebook_catalog_v2($1,1)',[other]),/unavailable/);
 const catalog=(await q('select public.portal_gradebook_catalog_v2($1,1) n',[owner])).n;assert.equal(catalog.length,8);assert.ok(!('updated_at' in catalog[0]));
 await q("select set_config('request.jwt.claim.sub',$1,false)",[staff]);const list=async()=>(await q("select public.admin_gradebook_subject_v2('list') n")).n;
 assert.equal((await list()).length,8);assert.deepEqual((await q('select public.admin_gradebook_pilot_dogs_v2() n')).n,[1,2]);for(const role of ['anon','authenticated','service_role']){assert.equal((await q("select has_function_privilege($1,'public.portal_gradebook_catalog_v2(uuid,bigint)','execute') n",[role])).n,role==='service_role');assert.equal((await q("select has_function_privilege($1,'public.admin_gradebook_correct_v2(bigint,bigint,integer,jsonb,text,text)','execute') n",[role])).n,role==='authenticated');}
 await assert.rejects(q("select public.admin_gradebook_subject_v2('create',null,null,'Civics','Civics','','',10,null)"),/Invalid subject/);
 const created=(await q("select public.admin_gradebook_subject_v2('create',null,null,'Nový predmet','New subject','Popis','Description',10,'Pilot test') n")).n;const item=created.find(x=>x.sk==='Nový predmet');assert.ok(item.id.startsWith('subject_'));assert.equal(item.revision,1);
 await assert.rejects(q("select public.admin_gradebook_subject_v2('edit',$1,99,'Nový predmet','New subject','Upravené','Edited',10,'Pilot test')",[item.id]),/revision changed/);
 const edited=(await q("select public.admin_gradebook_subject_v2('edit',$1,1,'Nový predmet','New subject','Upravené','Edited',10,'Pilot test') n",[item.id])).n.find(x=>x.id===item.id);assert.equal(edited.description_sk,'Upravené');assert.equal(edited.revision,2);
 const marks={civics:{mark:'pig',note:'Old note'},[item.id]:{mark:'bee'}};
 assert.equal(await sync('17:00'),1);
 const saved=(await q("select public.admin_gradebook_day_v1(1,'save',1,$1,'Draft') n",[JSON.stringify(marks)])).n;assert.equal(saved.revision,2);
 const archived=(await q("select public.admin_gradebook_subject_v2('archive',$1,2,null,null,null,null,null,'Archive') n",[item.id])).n.find(x=>x.id===item.id);assert.equal(archived.active,false);assert.equal(archived.revision,3);assert.equal((await list()).length,9);
 await assert.rejects(q("select public.admin_gradebook_day_v1(1,'save',2,$1,'Draft')",[JSON.stringify({...marks,[item.id]:{mark:'pig'}})]),/Invalid gradebook entry/);
 assert.equal((await q("select public.admin_gradebook_day_v1(1,'save',2,$1,'Draft') n",[JSON.stringify(marks)])).n.revision,3);
 await db.query("update private.gradebook_day_v1 set edited_at=$1::timestamp at time zone 'Europe/Bratislava' where dog_id=1",[when('17:00')]);assert.deepEqual(await auto('17:15'),[100]);
 const hist=(await q('select public.admin_gradebook_history_v2(1) n')).n;assert.equal(hist.length,1);assert.equal(hist[0].revision,4);assert.deepEqual((await read(owner,1))[0].marks,marks);
 await db.exec('update private.gradebook_pilot_scope_v1 set notifications_enabled=true where dog_id=1');
 const enqueue=async(time)=>(await q("select private.gradebook_enqueue_published_v1($1::timestamp at time zone 'Europe/Bratislava') n",[when(time)])).n;assert.equal(await enqueue('17:16'),1);
 await assert.rejects(q('select public.admin_gradebook_correct_v2(1,100,3,$1,$2,$3)',[JSON.stringify({civics:{mark:'bee'}}),'Corrected','Reason']),/revision changed/);
 await assert.rejects(q('select public.admin_gradebook_correct_v2(1,100,4,$1,$2,$3)',[JSON.stringify({civics:{mark:'bee'}}),'Corrected','']),/Invalid correction/);
 const corrected=(await q('select public.admin_gradebook_correct_v2(1,100,4,$1,$2,$3) n',[JSON.stringify({civics:{mark:'bee'}}),'Corrected','Wrong mark'])).n;assert.equal(corrected.revision,5);assert.equal(corrected.published_at,hist[0].published_at);assert.equal(corrected.marks.civics.mark,'bee');assert.ok(!(item.id in corrected.marks));assert.equal(corrected.day_bee,false);
 assert.equal(await enqueue('17:17'),0);assert.equal((await q('select count(*)::int n from portal_notifications')).n,1);
 assert.equal((await read(owner,1))[0].revision,5);assert.equal((await read(owner,1))[0].note,'Corrected');assert.ok(!('actor_user_id' in (await read(owner,1))[0]));
 const audit=(await q('select public.admin_gradebook_audit_v2(1,100) n')).n;assert.equal(audit.length,1);assert.equal(audit[0].actor_user_id,staff);assert.equal(audit[0].reason,'Wrong mark');assert.equal(audit[0].before_state.revision,4);assert.equal(audit[0].before_state.marks.civics.mark,'pig');assert.equal(audit[0].after_state.revision,5);assert.equal(audit[0].after_state.marks.civics.mark,'bee');assert.ok(!('recipient_user_id' in audit[0].before_state));
 assert.equal((await q('select count(*)::int n from private.gradebook_audit_v2')).n,4);
 await db.exec("update reservations set status='no_show' where id=10");await assert.rejects(q("select public.admin_gradebook_correct_v2(1,100,5,'{}','Removed','No show')"),/unavailable/);assert.deepEqual((await q('select public.admin_gradebook_history_v2(1) n')).n,[]);await assert.rejects(q('select public.admin_gradebook_audit_v2(1,100)'),/unavailable/);
 await db.exec("update customer_owner_links set allowed_dog_ids=array[9] where user_id='"+owner+"'");await assert.rejects(q('select public.portal_gradebook_catalog_v2($1,1)',[owner]),/unavailable/);
 console.log('PASS isolated additive catalog/correction: default-off, RLS/grants, exact owner/staff, dynamic stable subject IDs and revision, archive preserves old marks, correction atomically records old/new actor reason, stale/no-show/revocation denied, no duplicate pushes.');
}finally{await db.close();}
// Mandatory V3 check extends the existing catalog DB lane, but uses a fresh
// PGlite instance so the historical V2 assertions and fixtures are unchanged.
const v3=new PGlite();
try{
 await v3.exec(fixtureSchema);
 // Isolated trigger double: records staff dispatch count only, never actual push.
 await v3.exec(`create table private.fixture_dispatches(table_name text);create function private.dispatch_admin_push() returns trigger language plpgsql as $$begin insert into private.fixture_dispatches values (tg_table_name);return new;end$$;`);
 const migration=name=>fs.readFileSync('supabase/changes/'+name,'utf8').replace(/\r\n/g,'\n');
 const functionState=async()=> (await v3.query("select proname,md5(prosrc) body_hash,proacl::text acl,prosecdef,proconfig from pg_proc where oid in ('public.admin_gradebook_day_v1(bigint,text,integer,jsonb,text)'::regprocedure,'private.gradebook_enqueue_published_v1(timestamptz)'::regprocedure) order by proname")).rows;
 for(const name of ['gradebook-pilot-v1-CANDIDATE.sql','gradebook-catalog-correction-v2-CANDIDATE.sql'])await v3.exec(migration(name));
 const exactBefore=await functionState();
 assert.deepEqual(exactBefore.map(x=>x.body_hash),['b3a33263de8871687764ad5cbcaee574','e7c4fcc1708fd855b16034d988af2f04'],'exact LIVE V1/V2 baseline definitions');
 const forward=migration('gradebook-default-bees-v3-CANDIDATE.sql'),rollback=migration('gradebook-default-bees-v3-rollback-CANDIDATE.sql');
 await v3.exec(forward);
 const hardOff=(await v3.query("select count(*)::int enabled from private.gradebook_pilot_scope_v1 where default_subject_bees_from is not null or review_reminder_enabled")).rows[0];assert.equal(hardOff.enabled,0);
 await v3.exec(rollback);
 assert.deepEqual(await functionState(),exactBefore,'preactivation rollback restores exact V1/V2 function hashes, ACL, security and configuration');
 assert.equal((await v3.query("select to_regclass('private.gradebook_review_notice_v3') as removed")).rows[0].removed,null);
 assert.equal((await v3.query("select count(*)::int columns from information_schema.columns where table_schema='private' and table_name='gradebook_pilot_scope_v1' and column_name in ('default_subject_bees_from','review_reminder_enabled')")).rows[0].columns,0);
 await v3.exec(forward);
 // The SQL fixture is dated in its original native regression. Map only those
 // two synthetic calendar dates to the current Bratislava day so the real
 // clock-bound staff get() capability assertion cannot be skipped in CI.
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const prior=new Date(today+'T12:00:00Z');prior.setUTCDate(prior.getUTCDate()-1);
 const fixture=fs.readFileSync('tests/gradebook-default-bees-v3-fixture.sql','utf8').replace(/^\\set[^\n]*\n/m,'')
   .replaceAll('2026-12-25','__GRADEBOOK_PREVIOUS__').replaceAll('2026-12-26',today).replaceAll('__GRADEBOOK_PREVIOUS__',prior.toISOString().slice(0,10));
 assert.equal((await v3.query("select (clock_timestamp() at time zone 'Europe/Bratislava')::date::text as today")).rows[0].today,today);
 const outcomes=await v3.exec(fixture);
 const confirmations=outcomes.flatMap(r=>r.rows||[]).flatMap(Object.values).filter(x=>typeof x==='string'&&x.startsWith('PASS'));
 assert.equal(confirmations.length,2,'both native V3 fixture completion checks must execute');
 assert.equal((await v3.query('select count(*)::int as dispatches from private.fixture_dispatches')).rows[0].dispatches,1);
 const preserved=(await v3.query('select to_jsonb(d) from private.gradebook_day_v1 d order by dog_id,visit_date')).rows;
 await assert.rejects(v3.exec(rollback),/Gradebook V3 rollback refused: activation or records exist/);
 await v3.exec('rollback');
 assert.deepEqual((await v3.query('select to_jsonb(d) from private.gradebook_day_v1 d order by dog_id,visit_date')).rows,preserved,'rollback refusal preserves all actual synthetic grade records');
 assert.equal((await v3.query('select count(*)::int as dispatches from private.fixture_dispatches')).rows[0].dispatches,1);
 console.log('PASS exact preactivation rollback and post-activation refusal without deleting data');
 console.log('PASS isolated V3 default bees, scoped exception, review and quiet window, actual count, duplicate guard, safe disable, exactly one mocked staff dispatch');
}finally{await v3.close();}
