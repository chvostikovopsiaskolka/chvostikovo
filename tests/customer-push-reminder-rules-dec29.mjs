import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {PGlite}=createRequire(import.meta.url)(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const U='00000000-0000-4000-8000-000000000001',V='00000000-0000-4000-8000-000000000002',A='00000000-0000-4000-8000-000000000101',B='00000000-0000-4000-8000-000000000102';
let count=0;
const q=async(sql,params=[]) => (await db.query(sql,params)).rows[0];
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);count++;};
const repo='.';
const migration='supabase/changes/customer-reminder-rules-dec29.sql',rollback='supabase/changes/customer-reminder-rules-dec29-rollback.sql';
const file=n=>fs.readFileSync(n,'utf8');
try {
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema private;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create table public.dogs(id bigint primary key,owner_id bigint,active boolean,name text,sex text);
 create table public.customer_owner_links(user_id uuid,owner_id bigint,allowed_dog_ids bigint[]);
 create table public.customer_profiles(user_id uuid,status text);
 create table private.passport_vet_contact(dog_id bigint primary key,clinic_name text);
 create table public.portal_notifications(id bigint generated always as identity,recipient_user_id uuid,notification_type text,title text,body text,entity_type text,entity_id bigint,event_key text,visible_from date,visible_until date,push_title text,push_body text,read_at timestamptz);
 create unique index on public.portal_notifications(recipient_user_id,event_key) where event_key is not null;
 create table public.passes(id bigint primary key,dog_id bigint,status text,no_expiry boolean,valid_until date,total_entries int,used_entries int);
 create table public.reservations(pass_id bigint,status text,reservation_date date);
 create table public.vaccinations(id bigint primary key,dog_id bigint,vaccination_type text,valid_until date,created_at timestamptz);
 create table public.portal_vaccination_review_events_v234(dog_id bigint,vaccination_type text,passport_submitted_by uuid,passport_upload_id uuid,created_at timestamptz,review_status text,passport_decision text);
 create function private.dog_name_dative(n text,s text) returns text language sql as $$select n$$;
 create function private.dog_name_accusative(n text,s text) returns text language sql as $$select n$$;
 create function private.vaccination_label(n text) returns text language sql as $$select n$$;
 insert into auth.users values('${U}',now()),('${V}',now());
 insert into dogs values(1,10,true,'Synthetic A','female'),(2,10,true,'Synthetic B','male'),(3,10,false,'Inactive','male');
 insert into customer_owner_links values('${U}',10,array[1]),('${V}',10,array[2]);
 insert into customer_profiles values('${U}','active'),('${V}','active');
 insert into private.passport_vet_contact values(1,'Synthetic clinic'),(2,'Other clinic');`);
 await db.exec(file(repo+'/supabase/changes/passport-vet-appointment-pilot.sql'));
 await db.exec(file(repo+'/supabase/changes/passport-vet-appointment-details-draft.sql'));
 // The rollback stores the exact LIVE definitions observed before this candidate.
 const source=file(rollback);
 await db.exec(source.slice(source.indexOf('CREATE OR REPLACE FUNCTION'),source.lastIndexOf('do $guard$')));
 for(const sig of ['private.enqueue_care_expiry_milestones(date,bigint)','private.enqueue_vet_appointment_v1(timestamp with time zone)','public.portal_vet_appointment_push_current_v1(uuid,bigint,text)','public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)']){
  await db.exec('revoke all on function '+sig+' from public,anon,authenticated;'+(sig.startsWith('public.')?'grant execute on function '+sig+' to service_role;':''));
 }
 
 await db.exec(file(migration));
 const today='2030-10-15', due='2030-10-29';
 const pass=async(id,remaining,opts={})=>db.query('insert into public.passes values($1,$2,$3,$4,$5,10,$6)',[id,opts.dog||1,opts.status||'active',opts.noExpiry||false,opts.due||due,10-remaining]);
 for(const n of [0,1,2,3,4,5,6,7,10])await pass(n+1,n);
 await pass(20,6,{noExpiry:true});await pass(21,8,{status:'inactive'});await pass(22,9,{due:'2030-10-30'});await pass(23,9,{dog:3});await pass(24,6,{dog:2});await pass(25,6);
 for(let i=0;i<6;i++)await db.query("insert into reservations values(25,'booked',$1::date+$2::int)",[today,i]);
 await pass(26,6);for(let i=0;i<5;i++)await db.query("insert into reservations values(26,'booked',$1::date+$2::int)",[today,i]);
 await db.query("insert into vaccinations values(1,1,'rabies',$1::date+30,now()),(2,1,'infectious',$1::date+7,now())",[today]);
 const care=async()=> (await q('select private.enqueue_care_expiry_milestones($1,null) r',[today])).r;
 const first=await care();
 eq(first.pass_created,5,'remaining 6,7,10 and 6 with 5 bookings + other authorized dog only');
 eq(first.vaccination_push_created,2,'unchanged vaccine push milestones');eq(first.vaccination_created,1,'unchanged vaccine in-app');
 eq((await db.query("select entity_id::int id from portal_notifications where notification_type='pass_expiry' order by 1")).rows.map(x=>x.id),[7,8,11,24,26],'exact pass ids');
 eq((await q("select count(*)::int n from portal_notifications where entity_id=24 and notification_type='pass_expiry' and recipient_user_id=$1",[V])).n,1,'owner scope');
 eq((await care()).pass_created,0,'no duplicate pass');eq((await care()).vaccination_push_created,0,'no duplicate vaccine');
 // Vet appointment: simulated clock for enqueue; actual function with actual owner and detail.
 const set=async({id=A,revision=1,date=today,time='12:30',purpose='vaccination',status='planned',kind='rabies'}={})=>{
   await db.query("insert into private.passport_vet_appointment_v1(dog_id,recipient_user_id,appointment_id,revision,scheduled_on,scheduled_time,purpose,clinic_name,status) values (1,$1,$2,$3,$4,$5,$6,'Synthetic clinic',$7) on conflict(dog_id) do update set appointment_id=excluded.appointment_id,revision=excluded.revision,scheduled_on=excluded.scheduled_on,scheduled_time=excluded.scheduled_time,purpose=excluded.purpose,status=excluded.status",[U,id,revision,date,time,purpose,status]);
   await db.query("delete from private.passport_vet_appointment_details_v1 where dog_id=1");
   if(kind) await db.query("insert into private.passport_vet_appointment_details_v1 values(1,$1,$2,$3,$4,null)",[U,id,revision,kind]);
 };
 const push=async(day,time)=>(await q("select private.enqueue_vet_appointment_v1(($1::date+$2::time) at time zone 'Europe/Bratislava') n",[day,time])).n;
 const clean=async()=>db.exec("delete from portal_notifications where notification_type like 'vet_appointment_%';delete from portal_vaccination_review_events_v234;");
 await set();eq(await push('2030-10-14','07:59'),0,'before 08');eq(await push('2030-10-14','08:00'),1,'before 08 exact');eq(await push('2030-10-14','08:15'),0,'before dedup');
 for (const t of ['12:00','12:30','13:00','13:29:59'])eq(await push(today,t),0,'too early '+t);
 eq(await push(today,'13:30'),1,'exact +60');eq(await push(today,'13:45'),0,'later duplicate');
 eq((await q("select push_body b from portal_notifications where notification_type='vet_appointment_vaccination'")).b,'Máte pripomienku k preukazu psíka.','generic lockscreen');
 await clean();await set({time:'23:30'});eq(await push(today,'23:59'),0,'cross midnight early');eq(await push('2030-10-16','00:29'),0,'after midnight early');eq(await push('2030-10-16','00:30'),1,'after midnight due');eq(await push('2030-10-16','00:45'),0,'after midnight dedup');eq(await push('2030-10-17','00:45'),0,'no stale catchup');
 await clean();await set({purpose:'other',kind:null});eq(await push(today,'13:45'),0,'other visit no proof reminder');await set({status:'cancelled'});eq(await push(today,'13:45'),0,'cancelled');await set({revision:2});eq(await push(today,'13:45'),1,'rescheduled current revision');
 await clean();await set();
 const uploaded=async(kind,status,decision,when,user=U)=> db.query("insert into portal_vaccination_review_events_v234 values(1,$1,$2,$3,($4::timestamp at time zone 'Europe/Bratislava'),$5,$6)",[kind,user,B,when,status,decision]);
 await uploaded('rabies','pending',null,'2030-10-15 12:45');eq(await push(today,'13:30'),0,'already submitted correct proof');
 await clean();await uploaded('rabies','reviewed','approved','2030-10-15 12:45');eq(await push(today,'13:30'),0,'already approved proof');
 await clean();await uploaded('rabies','reviewed','rejected','2030-10-15 12:45');eq(await push(today,'13:30'),1,'rejected does not suppress');
 await clean();await uploaded('infectious','pending',null,'2030-10-15 12:45');eq(await push(today,'13:30'),1,'unrelated type does not suppress');
 await clean();await uploaded('rabies','pending',null,'2030-10-15 11:45');eq(await push(today,'13:30'),1,'previous proof does not suppress');
 await clean();await uploaded('rabies','pending',null,'2030-10-15 12:45',V);eq(await push(today,'13:30'),1,'different recipient does not suppress');
 await clean();await db.query("update customer_owner_links set allowed_dog_ids=array[2] where user_id=$1",[U]);eq(await push(today,'13:45'),0,'withdrawn owner link');
 await db.query("update customer_owner_links set allowed_dog_ids=array[1] where user_id=$1",[U]);
 // Real-time webhook/deep link guards use DB clock. Set relative fixture appointment precisely.
 await db.query("update private.passport_vet_details_config_v1 set enabled=true,pilot_user_id=$1,pilot_dog_id=1",[U]);
 await set({date:today,time:'00:00'});
 const setMinutes=async(n)=>db.query("update private.passport_vet_appointment_v1 set scheduled_on=((clock_timestamp()-$1::int*interval '1 minute') at time zone 'Europe/Bratislava')::date,scheduled_time=((clock_timestamp()-$1::int*interval '1 minute') at time zone 'Europe/Bratislava')::time where dog_id=1",[n]);
 const ev='vet-appointment:'+A+':1:vaccination';
 const current=async(user=U,event=ev)=>(await q("select public.portal_vet_appointment_push_current_v1($1,1,$2) valid",[user,event])).valid;
 await setMinutes(59);eq(await current(),false,'webhook before 60');
 await setMinutes(61);eq(await current(),true,'webhook after 60');eq(await current(V),false,'foreign webhook');eq(await current(U,ev.replace(':1:',':0:')),false,'stale revision');
 const nowDate=(await q("select (clock_timestamp() at time zone 'Europe/Bratislava')::date::text d")).d;
 const note=(await q("insert into portal_notifications(recipient_user_id,notification_type,entity_type,entity_id,event_key,visible_from,visible_until) values($1,'vet_appointment_vaccination','dog',1,$2,$3,$3) returning id",[U,ev,nowDate])).id;
 const resolve=async(user=U)=>(await q('select public.portal_passport_vet_notice_details_v1($1,1,$2) r',[user,note])).r;
 eq(await resolve(),{route:'vaccines',vaccination_type:'rabies'},'typed deep link');eq(await resolve(V),null,'foreign deep link');
 await setMinutes(59);eq(await resolve(),null,'early deep link blocked');
 await setMinutes(61);await db.query("insert into portal_vaccination_review_events_v234 values(1,'rabies',$1,$2,clock_timestamp(),'pending',null)",[U,B]);eq(await current(),false,'queued push suppressed on recent upload');eq(await resolve(),null,'stale deep link suppressed after upload');
 // Rollback restores exact production source/ACL; original threshold and timing remain demonstrable.
 await db.exec(file(rollback));
 await db.exec("delete from portal_notifications;delete from portal_vaccination_review_events_v234;");
 eq((await care()).pass_created,8,'rollback original threshold >2, no duplicate');
 await set();eq(await push(today,'12:30'),1,'rollback original timing');
 console.log('PASS '+count+' isolated DB assertions, candidate & rollback exact source/ACL, no outbound push');
}finally{await db.close();}
