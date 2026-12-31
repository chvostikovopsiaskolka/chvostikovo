import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {PGlite}=createRequire(import.meta.url)(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite(),read=p=>fs.readFileSync(p,'utf8');
const apply=read('supabase/changes/passport-scope-v623-CANDIDATE.sql');
const revert=read('supabase/changes/passport-scope-v623-rollback-CANDIDATE.sql');
const one=async sql=>(await db.query('select (select '+sql+') as x')).rows[0].x;
const a="'00000000-0000-4000-8000-000000000001'",b="'00000000-0000-4000-8000-000000000002'";
try{
 await db.exec(read('tests/prevention-v2-fixture.sql'));
 await db.exec(read('supabase/changes/passport-prevention-v2-CANDIDATE.sql'));
 // Include the real vet owner predicate and capability. No scheduler is installed.
 await db.exec(read('supabase/changes/passport-vet-appointment-pilot.sql').split('create function public.portal_passport_vet_appointment_v1')[0]+'commit;');
 await db.exec(read('supabase/changes/passport-vet-appointment-details-draft.sql').split('-- V1 updates invalidate')[0]+'commit;');
 await db.exec(`
 create table public.staff(user_id uuid,active boolean);
 create table public.portal_vaccination_review_events_v234(id bigint,dog_id bigint,passport_upload_id uuid,passport_submitted_by uuid);
 create table private.gradebook_day_v1(visit_id bigint,dog_id bigint,recipient_user_id uuid,visit_date date,published_at timestamptz);
 create function private.gradebook_scope_current_v1(uuid,bigint,date) returns boolean language sql as 'select $2=1';
 create table public.vaccination_proofs(id bigint primary key,dog_id bigint,storage_path text unique,is_current boolean,passport_vaccination_type text);
 create table private.vaccination_state_v234(dog_id bigint,date_proof_id bigint,accepted_proof_id bigint,vaccination_type text,unique(dog_id,vaccination_type));
 insert into auth.users values(${a},now(),null),(${b},now(),null);
 insert into public.customer_profiles values(${a},'active'),(${b},'active');
 insert into public.dogs select i,10,true from generate_series(1,26) i;
 insert into public.customer_owner_links values(${a},10,'{1,2}'),(${b},10,'{1}');
 -- Synthetic registered population: 26 accounts / dogs, 29 eligible pairs.
 insert into auth.users select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,now(),null from generate_series(3,26) i;
 insert into public.customer_profiles select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'active' from generate_series(3,26) i;
 insert into public.customer_owner_links select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,10,
   case when i in (3,4) then array[i::bigint,(i+1)::bigint] else array[i::bigint] end from generate_series(3,26) i;
 -- Reviewed internal-only orphan retains its dangling legacy evidence pointer.
 insert into public.dogs values(27,20,true);
 insert into private.vaccination_state_v234 values(27,null,99999,'kennel_cough');
 insert into public.vaccination_proofs select i,1+(i-1)%25,'synthetic/'||i,true,null from generate_series(1,66) i;
 insert into public.vaccination_proofs values(101,1,'synthetic/101',false,'rabies'),(102,2,'synthetic/102',false,'kennel_cough');
 -- Artificial associations reproduce counts, never infer an individual mapping.
 insert into public.vaccination_proofs values(103,25,'synthetic/103',false,null);
 insert into private.vaccination_state_v234
 select dog_id,case when n=1 and (id<=12 or id in (101,102)) then id end,id,
   case when id=101 then 'rabies' when id=102 then 'kennel_cough'
        else 'fixture_'||row_number() over(partition by dog_id order by id,n) end
 from public.vaccination_proofs p cross join lateral generate_series(1,case
   when id between 6 and 21 then 3 when id<=22 or id=103 then 2 else 1 end) n
 where id<=30 or id>=101;
 insert into public.staff values(${a},true);
 insert into public.portal_vaccination_review_events_v234 values(11,1,${a},${b}),(12,2,${b},${b});
 insert into private.gradebook_day_v1 values(41,1,${a},current_date,now());
 insert into public.portal_notifications(recipient_user_id,notification_type,entity_type,entity_id,event_key,title,body)
 values(${a},'gradebook_entry','gradebook_visit',41,'gradebook:41','test','test');
 `);
 const snapshot=()=>one("jsonb_build_array((select jsonb_agg(p order by p.id) from public.vaccination_proofs p),(select jsonb_agg(v) from private.vaccination_state_v234 v))");
 const preflight=async()=>(await db.query(read('supabase/changes/passport-scope-v623-preflight-CANDIDATE.sql'))).rows[0];
 const original=await snapshot();
 const reviewed=await preflight();assert.equal(reviewed.matches_reviewed_snapshot,true);
 assert.equal(Number(reviewed.invalid_links),1);assert.equal(Number(reviewed.invalid_eligible),0);
 assert.equal(Number(reviewed.reviewed_legacy_orphans),1);assert.equal(Number(reviewed.eligible_pairs),29);
 assert.equal(Number(reviewed.eligible_accounts),26);assert.equal(Number(reviewed.eligible_dogs),26);
 await db.exec('begin; update private.vaccination_state_v234 set date_proof_id=2 where date_proof_id=1;');
 const wrong=await preflight();assert.equal(wrong.matches_reviewed_snapshot,false);assert.equal(Number(wrong.invalid_links),2);assert.equal(Number(wrong.invalid_eligible),1);
 await db.exec('rollback');assert.deepEqual(await snapshot(),original);
 await db.exec(`begin;insert into public.customer_owner_links values(${a},20,'{27}');`);
 const linked=await preflight();assert.equal(linked.matches_reviewed_snapshot,false);assert.equal(Number(linked.invalid_eligible),1);assert.equal(Number(linked.reviewed_legacy_orphans),0);
 await db.exec('rollback');
 await db.exec('begin;update private.vaccination_state_v234 set accepted_proof_id=null where dog_id=27;');
 const wrongShape=await preflight();assert.equal(wrongShape.matches_reviewed_snapshot,false);assert.equal(Number(wrongShape.invalid_links),1);assert.equal(Number(wrongShape.reviewed_legacy_orphans),0);
 await db.exec('rollback');
 await db.exec("begin;insert into public.dogs values(28,21,true);insert into private.vaccination_state_v234 values(28,null,99998,'kennel_cough');");
 const extra=await preflight();assert.equal(extra.matches_reviewed_snapshot,false);assert.equal(Number(extra.invalid_links),2);assert.equal(Number(extra.reviewed_legacy_orphans),2);
 await db.exec('rollback');assert.deepEqual(await snapshot(),original);
 const grants=u=>one('public.portal_passport_grants_v623('+u+')');
 await db.exec(apply);assert.deepEqual(await grants(a),[]);await db.exec(apply);
 assert.equal(await one("count(distinct dog_id)::int from private.passport_proof_inventory_v623 where is_current"),25);
 for(const [category,count] of [['typed',2],['date_linked',12],['shared_evidence',18],['unassigned',36]]){
  assert.equal(await one("count(*)::int from private.passport_proof_inventory_v623 where category='"+category+"'"),count);
 }
 assert.equal(await one("count(*)::int from private.passport_proof_inventory_v623 where explicit_type is not null and is_current"),0);
 await db.exec(`insert into private.passport_grant_v623 values(${a},1,true,true),(${a},2,true,true),(${b},1,true,false),(${b},2,true,false);`);
 assert.deepEqual(await grants(a),[{id:1,manage:true},{id:2,manage:true}]);assert.deepEqual(await grants(b),[{id:1,manage:false}]);
 for(const table of ['passport_vet_details_config_v1','passport_prevention_config_v2']){
   await db.exec(`begin; update private.${table} set pilot_user_id=${b},pilot_dog_id=1;`);
   assert.equal((await grants(a))[0].manage,false,'a reserved recipient must never be reassigned');
   await db.exec('rollback');
 }
 assert.equal(await one(`public.portal_passport_vet_details_capability_v1(${b},1)`),false);
 assert.equal(await one(`public.portal_passport_vet_details_capability_v1(${a},1)`),true);
 assert.equal(await one(`private.passport_prevention_scope_v2(${b},1)`),false);
 assert.deepEqual(await one(`public.portal_staff_passport_targets_v623(${a},'{11,12}')`),[{id:11,dog_id:1,submitter:b.slice(1,-1)}]);
 assert.deepEqual(await one(`public.portal_staff_passport_targets_v623(${b},'{11}')`),[]);
 assert.deepEqual(await one(`public.portal_passport_visit_routes_v623(${a},'{41}')`),[{visit_id:41,dog_id:1}]);
 assert.deepEqual(await one(`public.portal_passport_visit_routes_v623(${b},'{41}')`),[]);
 const save=u=>one(`public.portal_passport_prevention_save_v2(${u},1,'00000000-0000-4000-8000-000000000011','deworming',current_date-1,null,null,'00000000-0000-4000-8000-000000000012','keep',null)`);
 await assert.rejects(save(b),/unavailable/);assert.equal((await save(a)).prevention.length,1);
 await db.exec(`insert into private.customer_access_controls_v336 values(${a},true)`);assert.deepEqual(await grants(a),[]);
 await db.exec(`update private.customer_access_controls_v336 set blocked=false;update public.dogs set active=false where id=2;update auth.users set email_confirmed_at=null where id=${b}`);
 assert.deepEqual(await grants(a),[{id:1,manage:true}]);assert.deepEqual(await grants(b),[]);
 assert.equal(await one("has_function_privilege('authenticated','public.portal_passport_grants_v623(uuid)','execute')"),false);
 assert.equal(await one("has_table_privilege('anon','private.passport_grant_v623','select')"),false);
 assert.deepEqual(await snapshot(),original);
 await db.exec(revert);await db.exec(revert);assert.deepEqual(await snapshot(),original);
 assert.equal(await one(`private.passport_prevention_scope_v2(${a},1)`),false);
 assert.equal(await one('count(*)::int from private.passport_grant_v623 where enabled or manages_care'),0);
 await db.exec(apply);assert.deepEqual(await grants(a),[],'reinstall must not silently re-enable a grant');
 await db.exec(revert);assert.deepEqual(await snapshot(),original);
 assert.equal(await one('count(*)::int from public.portal_notifications'),1);
 console.log('PASS v623 isolated grants, shared owners, staff, reminders, 25 dogs, 66 legacy, 36 unassigned, two typed, repeat install and rollback');
}finally{await db.close()}
