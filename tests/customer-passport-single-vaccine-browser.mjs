import {uploadImageEdgeBindings,jpegDataUrl} from './helpers/upload-image-edge-fixture.cjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {AsyncLocalStorage} from 'node:async_hooks';
import {createHash} from 'node:crypto';
import {createRequire,stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
import {passportReviewDispatch} from './helpers/passport-review-dispatch.mjs';

const require=createRequire(import.meta.url);
const {PGlite}=require(process.env.PASSPORT_PGLITE_PATH||'./shared-v244/node_modules/@electric-sql/pglite');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
const openStaffBrowser=require('./helpers/passport-admin-browser.cjs');
const owner='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const staff='00000000-0000-4000-8000-000000000003';
// The V632 pilot deliberately uses the same compact two-action photo presentation as prevention.
// Keep legacy geometry outside the pilot; verify the actual input association and camera row in both themes.
async function assertPhotoPickerGeometry(picker,legacyColumn=false){
  const measurements=await picker.evaluate(label=>{
    const root=document.documentElement,previous=root.getAttribute('data-customer-theme'),pilot=root.hasAttribute('data-bella-redesign');
    const read=()=>{const r=label.getBoundingClientRect(),choices=label.closest('.passport-photo-choices'),camera=choices?.querySelector('button.proof-camera'),c=camera?.getBoundingClientRect(),p=choices?.getBoundingClientRect(),s=getComputedStyle(label),cs=camera&&getComputedStyle(camera);return {h:r.height,w:r.width,x:r.left,y:r.top,right:r.right,dir:s.flexDirection,camera:c&&{h:c.height,w:c.width,x:c.left,y:c.top,right:c.right,dir:cs.flexDirection},parent:p&&{x:p.left,right:p.right},associated:label.control?.type==='file',cameraType:camera?.type,overflow:label.scrollWidth>label.clientWidth+1||!!camera&&camera.scrollWidth>camera.clientWidth+1};};
    if(!pilot)return {pilot,legacy:read()};
    const themes={};try{for(const theme of ['light','dark']){root.dataset.customerTheme=theme;themes[theme]=read();}}finally{if(previous===null)root.removeAttribute('data-customer-theme');else root.setAttribute('data-customer-theme',previous);}
    return {pilot,themes};
  });
  if(!measurements.pilot){const m=measurements.legacy;assert(m.h>=80&&m.h<=104&&m.associated&&(!legacyColumn||m.dir==='column'),JSON.stringify(measurements));return;}
  for(const m of Object.values(measurements.themes)){
    assert(m.associated&&m.cameraType==='button'&&m.camera&&m.parent&&m.h>=52&&m.h<=72&&m.camera.h>=52&&m.camera.h<=72&&m.w>=44&&m.camera.w>=44&&m.dir==='row'&&m.camera.dir==='row'&&Math.abs(m.h-m.camera.h)<=1&&Math.abs(m.w-m.camera.w)<=1&&Math.abs(m.y-m.camera.y)<=1&&m.x>=m.parent.x-1&&m.right<=m.camera.x+1&&m.camera.right<=m.parent.right+1&&!m.overflow,'compact photo choices geometry, real input/camera and accessible hit targets: '+JSON.stringify(measurements));
  }
  console.log('PASS compact actual photo choices, both themes',JSON.stringify(measurements));
}
const expiry='2098-01-01', renewal='2099-12-31';
const base='https://synthetic-backend.invalid';
const bucket='vaccination-proof-photos';
const verifiedPath='dogs/1/verified.jpg';
const sharedPath='dogs/1/shared.jpg';

const db=new PGlite();
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth; create schema storage; create schema private;
  create function auth.uid() returns uuid language sql as $$select nullif(current_setting('fixture.user_id',true),'')::uuid$$;
  create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
  create table storage.objects(bucket_id text,name text,created_at timestamptz default now(),archived_at timestamptz,is_delete_marker boolean default false,primary key(bucket_id,name));
  create table public.staff(user_id uuid primary key,active boolean);
  create table private.vaccination_state_v234(dog_id bigint,vaccination_type text,valid_until date,
    accepted_proof_id bigint not null default 0,requires_proof_after_id bigint,changed_at timestamptz not null default now(),
    primary key(dog_id,vaccination_type));
  create table public.customer_profiles(user_id uuid primary key,status text);
  create table public.portal_dog_onboarding(user_id uuid,dog_id bigint,details_prompt_answered_at timestamptz,
    details_prompt_skipped boolean,primary key(user_id,dog_id));
  create table public.customer_owner_links(user_id uuid,owner_id bigint,allowed_dog_ids bigint[], primary key(user_id,owner_id));
  create table public.dogs(id bigint primary key,owner_id bigint,active boolean,name text default 'Synthetic Dog');
  create table public.vaccinations(id bigint generated always as identity primary key,
    dog_id bigint references public.dogs(id),vaccination_type text,valid_until date,notes text);
  create table public.vaccination_proofs(id bigint generated by default as identity (start with 100) primary key,
    dog_id bigint,is_current boolean,storage_path text unique,uploaded_by uuid,batch_id uuid,source text,uploaded_at timestamptz default now());
  create table public.portal_vaccination_review_events_v234(
    id bigint generated always as identity primary key,dog_id bigint references public.dogs(id),vaccination_type text not null,
    previous_valid_until date,new_valid_until date,created_at timestamptz default now(),reviewed_at timestamptz,reviewed_by uuid,
    review_status text not null default 'pending' check(review_status in ('pending','reviewed')),
    unique(dog_id,vaccination_type,new_valid_until));
  insert into auth.users values ('${owner}',now()),('${other}',now());
  insert into public.customer_profiles values ('${owner}','active'),('${other}','active');
  insert into public.customer_owner_links values ('${owner}',10,array[1,2]),('${other}',10,array[1]);
  insert into public.staff values ('${staff}',true);
  create function private.guard_customer_rpc_v336() returns void language plpgsql as $$begin return; end$$;
  insert into public.dogs values (1,10,true),(2,10,true);
  insert into public.vaccinations(dog_id,vaccination_type,valid_until) select dog,t,'${expiry}' from (values(1),(2)) d(dog)
    cross join (values('rabies'),('infectious'),('kennel_cough'),('lepto_l4')) v(t);
  insert into public.vaccination_proofs(id,dog_id,is_current,storage_path) values (11,1,false,'${verifiedPath}'),(12,1,true,'${sharedPath}'),(21,2,true,'dogs/2/other.jpg');
  insert into storage.objects(bucket_id,name) values ('${bucket}','${verifiedPath}'),('${bucket}','${sharedPath}'),('${bucket}','dogs/2/other.jpg');
`);
// Compile the tracked v470 trigger and bulk RPC against the synthetic schema.
const v470=fs.readFileSync('supabase/changes/vaccine-date-proof-v470.sql','utf8');
await db.exec(v470.slice(v470.indexOf('ALTER TABLE')));
await db.exec(`
 create trigger vaccination_change_v234 after insert or update of valid_until on public.vaccinations
 for each row execute function private.vaccination_change_v234();
 create function private.proof_accept_20261015() returns trigger language plpgsql as $$
 begin
  update private.vaccination_state_v234 set requires_proof_after_id=null,accepted_proof_id=new.id
    where dog_id=new.dog_id and requires_proof_after_id<new.id and new.is_current;
  return new;
 end $$;
 create trigger vaccine_proof_accept_20261015 after insert on public.vaccination_proofs
   for each row execute function private.proof_accept_20261015();
 insert into private.vaccination_state_v234(dog_id,vaccination_type,valid_until,accepted_proof_id,date_proof_id,requires_proof_after_id)
   select dog_id,vaccination_type,valid_until,case dog_id when 1 then 12 else 21 end,
     case dog_id when 1 then 12 else 21 end,case when vaccination_type in ('kennel_cough','lepto_l4') then 12 else null end
   from vaccinations;
`);
const proofDelete=fs.readFileSync('supabase/changes/vaccine-proof-delete-notnull-v427.sql','utf8');
await db.exec(proofDelete.slice(proofDelete.indexOf('CREATE OR REPLACE FUNCTION')));
await db.exec(`
 create trigger vaccine_proof_delete_v392 after delete on public.vaccination_proofs
   for each row execute function private.proof_delete_v392();
`);
const migration=fs.readFileSync('supabase/changes/passport-single-vaccine-pilot.sql','utf8');
const rollback=fs.readFileSync('supabase/changes/passport-single-vaccine-pilot-rollback.sql','utf8');
await db.exec(migration);
await db.exec(rollback);
await db.exec(migration);
const staffMigration=fs.readFileSync('supabase/changes/passport-single-vaccine-staff-pilot.sql','utf8');
const staffRollback=fs.readFileSync('supabase/changes/passport-single-vaccine-staff-pilot-rollback.sql','utf8');
await db.exec(staffMigration);
await db.exec(staffRollback);
await db.exec(staffMigration);
const l4Migration=fs.readFileSync('supabase/changes/passport-single-lepto-l4-pilot.sql','utf8');
const l4Rollback=fs.readFileSync('supabase/changes/passport-single-lepto-l4-pilot-rollback.sql','utf8');
await db.exec(l4Migration);
await db.exec(l4Rollback);
await db.exec(l4Migration);
await db.exec(fs.readFileSync('supabase/changes/passport-vet-contact-pilot.sql','utf8'));
await db.exec('set role authenticated');
await assert.rejects(db.exec('select * from private.passport_vet_contact'),/permission denied/);
await assert.rejects(db.query('select public.portal_passport_vet_contact($1,1)',[owner]),/permission denied/);
await db.exec('reset role');
const staffFunctions=JSON.parse(fs.readFileSync('supabase/backups/shared-v243-functions.json','utf8'));
for(const name of ['portal_staff_vaccine_reviews_v234','portal_staff_mark_vaccine_review_v234']){
  await db.exec(staffFunctions.find(fn=>fn.name===name).definition);
}
await assert.rejects(db.exec("update vaccination_proofs set passport_vaccination_type='rabies' where id=12"),/passport_approved_proof_scope/);
await db.exec("update vaccination_proofs set passport_vaccination_type='rabies' where id=11");
await assert.rejects(db.exec('update vaccination_proofs set is_current=true where id=11'),/passport_approved_proof_scope/);
const dispatch=await passportReviewDispatch(db);
assert.equal((await db.query("select has_function_privilege('authenticated','public.portal_submit_passport_vaccine(uuid,bigint,text,uuid,date,date)','execute') as allowed")).rows[0].allowed,false);
assert.equal((await db.query("select has_function_privilege('authenticated','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute') as allowed")).rows[0].allowed,false);
assert.equal((await db.query("select has_function_privilege('service_role','public.portal_passport_vaccine_detail(uuid,bigint,text)','execute') as allowed")).rows[0].allowed,true);
assert.equal((await db.query("select has_function_privilege('authenticated','public.portal_staff_passport_review(uuid,uuid,bigint,bigint,text)','execute') as allowed")).rows[0].allowed,false);

const result=(body,status=200)=>Response.json(body,{status});
const uploadedImages=new Map();
const fixtureRequestActor=new AsyncLocalStorage();let pendingSignSequence=0,approvedSignSequence=0;
let failUpload=false,loseSubmitResponse=false,enabled=true,handler;
async function transport(url,opts={}){
  const u=new URL(url),route=u.pathname,table=route.split('/').at(-1),token=opts.headers?.Authorization;
  assert.equal(u.origin,base);
  const body=typeof opts.body==='string'?JSON.parse(opts.body):null;
  if(route==='/auth/v1/user'){
    const id=token==='Bearer fixture-owner'?owner:token==='Bearer fixture-other'?other:token==='Bearer fixture-staff'?staff:null;
    return id?result({id,email_confirmed_at:'2026-01-01'}):result({},401);
  }
  if(table==='staff')return result((await db.query('select * from staff where user_id=$1 and active',[u.searchParams.get('user_id').slice(3)])).rows);
  if(table==='portal_customer_access_allowed_v336'||table==='consume_request_limit_v336')return result(true);
  if(table==='customer_profiles'||table==='customer_owner_links'){
    const {rows}=await db.query('select * from '+table+' where user_id=$1',[u.searchParams.get('user_id').slice(3)]);
    return result(rows);
  }
  if(table==='dogs')return result((await db.query('select * from dogs')).rows);
  if(table==='vaccinations')return result((await db.query('select dog_id,vaccination_type,valid_until::text from vaccinations')).rows);
  if(table==='vaccination_proofs')return result((await db.query('select * from vaccination_proofs where is_current')).rows);
  if(table==='portal_shared_bootstrap_v260')return result({enabled:false,memberships:[]});
  if(table==='portal_vaccination_review_events_v234'){
    assert.equal(token,'Bearer fixture-service');assert.equal(opts.method,'GET');
    const dog=Number(u.searchParams.get('dog_id').slice(3)),submitter=u.searchParams.get('passport_submitted_by').slice(3),types=u.searchParams.get('vaccination_type').slice(4,-1).split(',');
    assert.equal(u.searchParams.get('review_status'),'eq.pending');assert.equal(u.searchParams.get('passport_upload_id'),'not.is.null');
    assert.equal(u.searchParams.get('select'),'dog_id,passport_submitted_by,vaccination_type,passport_proposed_until');
    return result((await db.query('select dog_id,passport_submitted_by,vaccination_type,passport_proposed_until::text from portal_vaccination_review_events_v234 where dog_id=$1 and passport_submitted_by=$2 and review_status=$3 and passport_upload_id is not null and vaccination_type=any($4::text[]) order by vaccination_type',[dog,submitter,'pending',types])).rows);
  }
  if(route.startsWith('/storage/v1/object/sign/')){
    const name=route.split('/'+bucket+'/')[1];
    if(uploadedImages.has(name)){
      const host=body.expiresIn===120?(fixtureRequestActor.getStore()==='fixture-staff'?'https://admin.fixture/__fixture/proof':'https://inbox.fixture/storage/pending.png'):'https://inbox.fixture/storage/approved.png';
      return result({signedURL:host+'?fixture='+encodeURIComponent(name)+(host.includes('/storage/pending.png')?'&signature='+ ++pendingSignSequence:host.includes('/storage/approved.png')?'&signature='+ ++approvedSignSequence:'')});
    }
    return result({signedURL:'https://inbox.fixture/storage/'+(name===verifiedPath?'verified':'shared')+'.png'});
  }
  if(route.startsWith('/storage/v1/object/')){
    assert.equal(opts.method,'POST','pilot never deletes or replaces storage');
    if(failUpload)return result({},503);
    const name=route.split('/'+bucket+'/')[1];
    await db.query('insert into storage.objects(bucket_id,name) values ($1,$2)',[bucket,name]);
    uploadedImages.set(name,Buffer.from(opts.body));
    return result({});
  }
  if(table==='portal_passport_vet_contact'){
    assert.equal(token,'Bearer fixture-service');
    const {rows}=await db.query('select public.portal_passport_vet_contact($1,$2,$3) as data',[body.p_user_id,body.p_dog_id,body.p_contact||null]);
    return result(rows[0].data);
  }
  if(!table.startsWith('portal_staff_passport_')&&table!=='portal_passport_vaccine_detail'&&table!=='portal_submit_passport_vaccine')return result([]);
  try{
    assert(token==='Bearer fixture-service','only the service may invoke pilot RPCs');
    if(table==='portal_passport_vaccine_detail'){
      const {rows}=await db.query('select public.portal_passport_vaccine_detail($1,$2,$3) as data',Object.values(body));
      return result(rows[0].data);
    }
    if(table==='portal_staff_passport_review_ids'||table==='portal_staff_passport_review'){
      const args=Object.values(body);
      const slots=args.map((_,i)=>'$'+(i+1)).join(',');
      const {rows}=await db.query('select public.'+table+'('+slots+') as data',args);
      return result(rows[0].data);
    }
    assert.equal(table,'portal_submit_passport_vaccine');
    const {rows}=await db.query('select public.portal_submit_passport_vaccine($1,$2,$3,$4,$5,$6) as data',Object.values(body));
    if(loseSubmitResponse){loseSubmitResponse=false;return result({message:'synthetic response lost'},502);}
    return result(rows[0].data);
  }catch(error){return result({message:error.message},400);}
}
const environment={
  SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:'fixture-service',
  PASSPORT_VACCINE_PILOT_USER_ID:owner,PASSPORT_VACCINE_PILOT_DOG_ID:'1',
  PASSPORT_VACCINE_PILOT_WRITES_ENABLED:'true',PASSPORT_VET_PILOT_WRITES_ENABLED:'true',
};
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{...uploadImageEdgeBindings,
  Deno:{env:{get:key=>enabled||!key.startsWith('PASSPORT_')?environment[key]:undefined},serve:fn=>{handler=fn;}},
  Request,Response,URL,URLSearchParams,AbortSignal,TextEncoder,crypto,atob,fetch:transport,console,
});
async function post(token,body){
  const res=await fixtureRequestActor.run(token,()=>handler(new Request(base+'/customer-portal-api',{
    method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(body),
  })));
  return {status:res.status,body:await res.json()};
}
async function get(token){
  const res=await handler(new Request(base+'/customer-portal-api',{headers:{authorization:'Bearer '+token}}));
  return {status:res.status,body:await res.json()};
}
const detail={action:'get_passport_vaccine',dog_id:1,vaccination_type:'rabies'};
const submit={action:'submit_passport_vaccine',dog_id:1,vaccination_type:'rabies',valid_until:renewal,previous_valid_until:expiry};
const readApproved=async()=>({
  vaccination:(await db.query('select dog_id,vaccination_type,valid_until::text from vaccinations order by dog_id,vaccination_type')).rows,
  vaccineState:(await db.query('select * from private.vaccination_state_v234 order by dog_id,vaccination_type')).rows,
  proofs:(await db.query('select * from vaccination_proofs order by id')).rows,
  originals:(await db.query("select name from storage.objects where name not like '%/passport-drafts/%' order by name")).rows,
});
const original=await readApproved();
const queue=async()=>(await db.query(`
  select dog_id,vaccination_type,new_valid_until::text,passport_proposed_until::text,passport_upload_id
  from portal_vaccination_review_events_v234 where review_status='pending' order by id
`)).rows;

const fixtureRpc=async(name,args)=>{
      if(name==='portal_staff_vaccine_reviews_v234')return {data:(await db.query('select * from portal_staff_vaccine_reviews_v234()')).rows,error:null};
      if(name==='portal_staff_mark_vaccine_review_v234')return {data:(await db.query('select portal_staff_mark_vaccine_review_v234($1)',[args.p_event_id])).rows,error:null};
      return {data:[],error:null};
};

const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const width=Number(process.env.PASSPORT_TEST_WIDTH||320);
const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{executablePath:process.env.WEBKIT_PATH});
async function assertL4Pilot(){
  const l4={action:'get_passport_vaccine',dog_id:1,vaccination_type:'lepto_l4'};
  assert.equal((await post('fixture-owner',l4)).status,403,'L4 is unavailable by default');
  const off=await get('fixture-owner');
  assert.equal(off.body.passport_vaccine_l4_pilot,false);
  environment.PASSPORT_VACCINE_L4_PILOT_ENABLED='true';
  const boot=await get('fixture-owner');
  assert.equal(boot.body.passport_vaccine_l4_pilot,true);
  assert.notEqual((await get('fixture-other')).body.passport_vaccine_l4_pilot,true);
  assert.equal((await post('fixture-other',l4)).status,403);
  assert.equal((await post('fixture-owner',{...l4,dog_id:2})).status,403);
  assert.equal((await post('fixture-other',{...l4,action:'upload_passport_vaccine_proof',image_data:jpegDataUrl()})).status,403);
  assert.equal((await post('fixture-owner',{...l4,dog_id:2,action:'upload_passport_vaccine_proof',image_data:jpegDataUrl()})).status,403);
  assert.equal((await post('fixture-owner',l4)).status,200);
  const digest=createHash('sha256').update(owner).digest('hex');
  const design=fs.readFileSync('customer-design.js','utf8').replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+digest+"'");
  const uploadedBefore=new Set(uploadedImages.keys());
  // Use one existing synthetic DB fixture, but isolate this case from all
  // historical vaccine, staff, upload, bulk and appointment assertions.
  await db.exec('begin');
  let context;
  try{
    // First separately administered L4, not a reconstruction of past DHPPi+L.
    await db.exec("delete from vaccinations where dog_id=1 and vaccination_type='lepto_l4'; delete from private.vaccination_state_v234 where dog_id=1 and vaccination_type='lepto_l4'");
    const before=await readApproved();
    const beforeDispatch=await dispatch.history();
    const fx=await fixture(browser,2,width,engine.name(),'',{beforeNavigate:async page=>{
      await page.route('**/customer-design.js?*',route=>route.fulfill({body:design,contentType:'text/javascript'}));
      await page.route('**/storage/approved.png?*',route=>{
        const bytes=uploadedImages.get(new URL(route.request().url()).searchParams.get('fixture'));
        assert(bytes?.length);return route.fulfill({body:bytes,contentType:'image/jpeg'});
      });
      await page.exposeFunction('passportApiL4Fixture',post);
    }});
    const {page,errors}=fx;context=fx.context;
    await page.evaluate(({owner,vaccinations})=>{
      state.session={...state.session,user:{id:owner},access_token:'fixture-owner'};
      state.data.passport_vaccine_pilot_dog_id=1;
      state.data.passport_vaccine_l4_pilot=true;
      state.data.vaccinations=vaccinations;
      bratislavaToday=()=> '2097-12-18';
      const realFetch=window.fetch;
      window.fetch=async(url,opts)=>{
        if(String(url).endsWith('/customer-portal-api')&&opts.method==='POST'){
          const outcome=await window.passportApiL4Fixture(opts.headers.Authorization.slice(7),JSON.parse(opts.body));
          return new Response(JSON.stringify(outcome.body),{status:outcome.status});
        }
        return realFetch(url,opts);
      };
      renderAll();
    },{owner,vaccinations:before.vaccination});
    await page.locator('html[data-bella-redesign] #bookingDockDogV485').click();
    await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
    const card=page.locator('[data-passport-vaccine="lepto_l4"]');
    const dialog=page.locator('#passportVaccineDialogV503');
    assert.doesNotMatch(await page.locator('#passportVaccine-lepto_l4').innerText(),/Bez dátumu/);assert.match(await page.locator('#passportVaccine-lepto_l4').innerText(),/Máte ju zaočkovanú zvlášť\?/);
    await card.click();
    const upload=dialog.getByRole('button',{name:/Potiahnite pre nahratie/}),picker=dialog.locator('label.vacc-wizard-add-v470');
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    assert.match(await dialog.innerText(),/Leptospiróza/);assert.doesNotMatch(await dialog.innerText(),/Bez dátumu/);assert.match(await dialog.locator('[data-l4-helper]').textContent(),/Infekčné ochorenia/);await assertPhotoPickerGeometry(picker);
    const file=dialog.locator('input[type=file]');
    const photo=Buffer.from(jpegDataUrl().split(',')[1],'base64');
    await file.setInputFiles({name:'synthetic-l4.jpg',mimeType:'image/jpeg',buffer:photo});
    await dialog.locator('[data-passport-selected-photo]').waitFor({state:'visible'});
    await upload.press('Enter');
    const date=dialog.locator('input[type=date]');
    await date.waitFor();await date.fill(renewal);
    assert.deepEqual(await queue(),[],'photo upload alone does not publish an L4 record');
    await dialog.locator('input[type=checkbox]').check();
    await dialog.getByRole('button',{name:/Potiahnite na aktualizáciu/}).press('Enter');
    await dialog.getByText('Čaká na kontrolu',{exact:false}).waitFor();
    const [draft]=await queue();
    assert.equal(draft.vaccination_type,'lepto_l4');assert.equal(draft.passport_proposed_until,renewal);assert.equal(draft.new_valid_until,null);
    assert.deepEqual(await readApproved(),before,'pending L4 cannot alter the infectious or L4 medical history');
    const {rows:[event]}=await db.query('select id from portal_vaccination_review_events_v234 where passport_upload_id=$1',[draft.passport_upload_id]);
    const review=await post('fixture-staff',{action:'admin_passport_review_detail',event_id:event.id});
    assert.equal(review.status,200);assert.equal(review.body.data.previous_valid_until,null);assert.equal(review.body.data.proposed_valid_until,renewal);
    const proposalDispatch=await dispatch.history();assert.equal(proposalDispatch.length,beforeDispatch.length+1);
    await dispatch.deliver(proposalDispatch.at(-1));assert.equal(dispatch.sent.length,0);
    const approved=await post('fixture-staff',{action:'admin_passport_review_decide',event_id:event.id,decision:'approved'});
    assert.equal(approved.status,200);
    const after=await readApproved(),selected=row=>row.dog_id===1&&row.vaccination_type==='lepto_l4';
    assert.deepEqual(after.vaccination.filter(row=>!selected(row)),before.vaccination);
    assert.deepEqual(after.vaccineState.filter(row=>!selected(row)),before.vaccineState);
    assert.equal(after.vaccination.find(selected).valid_until,renewal);
    assert.equal(after.proofs.filter(row=>row.passport_vaccination_type==='lepto_l4').length,1);
    const typedProof=after.proofs.find(row=>row.passport_vaccination_type==='lepto_l4');
    assert.equal(typedProof.is_current,false);
    assert.deepEqual(after.proofs.filter(row=>row.id!==typedProof.id),before.proofs);
    assert.deepEqual(after.originals,before.originals);
    assert.deepEqual(await dispatch.history(),proposalDispatch,'approval does not generate a duplicate ordinary event');
    assert.deepEqual(await queue(),[]);
    const current=await post('fixture-owner',l4);
    assert.equal(current.status,200);assert.match(current.body.data.proof_url,/approved.png/);
    assert.equal(current.body.data.pending_until,null);
    await dialog.getByRole('button',{name:'Zavrieť'}).click();
    await page.evaluate(vaccinations=>{
      state.data.vaccinations=vaccinations;state.data.passport_pending={};renderAll();
    },after.vaccination);
    await card.click();
    const savedPhoto=dialog.locator('form > img');
    await savedPhoto.waitFor();
    assert(await savedPhoto.evaluate(async img=>{await img.decode();return img.naturalWidth>0;}),'approved L4 shows its own private proof');
    await dialog.getByRole('button',{name:'Zavrieť'}).click();
    await page.evaluate(()=>{bratislavaToday=()=> '2099-12-20';renderAll();});
    await card.click();await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    await file.setInputFiles({name:'synthetic-l4-renewal.jpg',mimeType:'image/jpeg',buffer:photo});
    await dialog.locator('[data-passport-selected-photo]').waitFor({state:'visible'});
    await upload.press('Enter');await date.waitFor();
    const secondExpiry='2100-12-31';await date.fill(secondExpiry);
    await dialog.locator('input[type=checkbox]').check();
    await dialog.getByRole('button',{name:/Potiahnite na aktualizáciu/}).press('Enter');
    await dialog.getByText('Čaká na kontrolu',{exact:false}).waitFor();
    const [secondDraft]=await queue();
    assert.equal(secondDraft.vaccination_type,'lepto_l4');assert.equal(secondDraft.passport_proposed_until,secondExpiry);
    assert.deepEqual(await readApproved(),after,'second pending record leaves the first verified proof intact');
    const {rows:[secondEvent]}=await db.query('select id from portal_vaccination_review_events_v234 where passport_upload_id=$1',[secondDraft.passport_upload_id]);
    assert.equal((await post('fixture-staff',{action:'admin_passport_review_decide',event_id:secondEvent.id,decision:'approved'})).status,200);
    const renewed=await readApproved();
    assert.deepEqual(renewed.vaccination.filter(row=>!selected(row)),before.vaccination);
    assert.deepEqual(renewed.vaccineState.filter(row=>!selected(row)),before.vaccineState);
    assert.equal(renewed.vaccination.find(selected).valid_until,secondExpiry);
    assert.equal(renewed.proofs.filter(row=>row.passport_vaccination_type==='lepto_l4').length,2);
    assert.deepEqual(renewed.proofs.find(row=>row.id===typedProof.id),typedProof,'original typed L4 proof is not overwritten');
    assert.deepEqual(renewed.originals,before.originals);
    // A real approved proof remains outside the shared gallery. The SQL
    // downgrade must fail closed instead of deleting the new L4 history.
    await db.exec('savepoint l4_rollback_guard');
    const internalRollback=l4Rollback.replace(/^begin;\s*$/m,'').replace(/^commit;\s*$/m,'');
    await assert.rejects(db.exec(internalRollback),/L4 pilot data exists/);
    await db.exec('rollback to savepoint l4_rollback_guard');
    assert.deepEqual(await readApproved(),renewed);
    environment.PASSPORT_VACCINE_L4_PILOT_ENABLED='false';
    assert.equal((await post('fixture-owner',l4)).status,403);
    assert.equal((await post('fixture-owner',{...l4,action:'upload_passport_vaccine_proof',image_data:jpegDataUrl()})).status,403);
    assert.equal((await post('fixture-owner',detail)).status,200,'other pilot vaccine reads unaffected by L4 switch');
    assert.deepEqual(await readApproved(),renewed);
    assert.deepEqual(errors,[]);
    console.log('PASS isolated L4 pilot: disabled and scope, real first upload and renewal, pending approval, shared history, private proof, rollback',engine.name(),width);
  }finally{
    await context?.close();await db.exec('rollback');
    delete environment.PASSPORT_VACCINE_L4_PILOT_ENABLED;
    for(const key of uploadedImages.keys())if(!uploadedBefore.has(key))uploadedImages.delete(key);
  }
  assert.deepEqual(await readApproved(),original,'L4 fixture rollback preserves existing test baseline');
}
async function decideInAdmin(eventLabel,decision){
  const admin=await openStaffBrowser(browser,process.env.PASSPORT_ADMIN_DIST,post,fixtureRpc,key=>uploadedImages.get(key));
  try{
    await admin.open();
    await admin.group.getByRole('button',{name:'Otvoriť návrh'}).click();
    const photo=admin.group.getByRole('img',{name:'Nový súkromný doklad'});
    await photo.waitFor();
    await photo.evaluate(img=>img.decode());
    assert.match(await admin.group.innerText(),eventLabel);
    if(decision==='Odmietnuť')assert(await admin.group.getByRole('button',{name:'Skontrolované'}).isVisible(),'legacy review stays available next to a draft');
    if(decision==='Schváliť'&&process.env.PASSPORT_SCREENSHOTS)await admin.page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/passport-staff-review.png'});
    await admin.group.getByRole('button',{name:decision,exact:true}).click();
    await admin.page.getByText(decision==='Schváliť'?'Očkovanie bolo schválené.':'Návrh bol odmietnutý.',{exact:true}).waitFor();
  }finally{await admin.context.close();}
}
if(process.env.PASSPORT_L4_ONLY==='1'){
  try{await assertL4Pilot();}finally{await browser.close();await db.close();}
}else{
try{
  await assertL4Pilot();
  // Preserve the existing isolated L4 rollback proof before installing the additive pending read contract.
  await db.exec(fs.readFileSync('supabase/changes/passport-pending-proof-pilot.sql','utf8'));
  environment.PASSPORT_VACCINE_PENDING_PROOF_PILOT_ENABLED='true';
  const digest=createHash('sha256').update(owner).digest('hex');
  const design=fs.readFileSync('customer-design.js','utf8').replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+digest+"'");
  let mapMode='slow',ranges=0,release,requested;
  const firstRange=new Promise(resolve=>{requested=resolve;});
  const hold=new Promise(resolve=>{release=resolve;});
  const {page,context,errors}=await fixture(browser,2,width,engine.name(),'',{beforeNavigate:async page=>{
    // No browser location detection or permission query belongs to the pilot map.
    await page.addInitScript(()=>{
      window.__geoCalls=0;
      const fail=()=>{window.__geoCalls++;throw new Error('Location access is not part of this fixture');};
      if(navigator.geolocation)Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:fail,watchPosition:fail,clearWatch:fail}});
      if(navigator.permissions?.query){
        const original=navigator.permissions.query.bind(navigator.permissions);
        navigator.permissions.query=entry=>entry?.name==='geolocation'?fail():original(entry);
      }
    });

    await page.route('https://inbox.fixture/',route=>route.fulfill({
      body:fs.readFileSync('index.html'),contentType:'text/html',
      headers:{'Content-Security-Policy':require('../vercel.json').headers.find(h=>h.source==='/').headers.find(h=>h.key==='Content-Security-Policy').value}
    }));
    await page.route('**/*.pmtiles',async route=>{
      const req=route.request(),url=new URL(req.url());
      assert.equal(url.origin,'https://inbox.fixture');
      assert.equal(url.pathname,'/vendor/vet-map-v1/kosice-okolie-20261220.pmtiles');
      const [,start,end]=/^bytes=(\d+)-(\d+)$/.exec(req.headers().range);
      ranges++;requested();
      if(mapMode==='slow')await hold;
      if(mapMode==='failed')return route.fulfill({status:503,body:''});
      const bytes=fs.readFileSync('.'+url.pathname);
      return route.fulfill({status:206,body:bytes.subarray(+start,+end+1),headers:{
        'Content-Range':'bytes '+start+'-'+end+'/'+bytes.length,'Content-Type':'application/octet-stream',
      }});
    });
    await page.route('**/customer-design.js?*',route=>route.fulfill({body:design,contentType:'text/javascript'}));
    await page.route('**/passport-extras-bella-v1.mjs?*',route=>route.fulfill({body:fs.readFileSync('passport-extras-bella-v1.mjs'),contentType:'text/javascript'}));
     await page.route('**/bella-vet-overview-call-v1.mjs?*',route=>route.fulfill({body:fs.readFileSync('bella-vet-overview-call-v1.mjs'),contentType:'text/javascript'}));
    await page.route('**/storage/approved.png?*',route=>{
      const bytes=uploadedImages.get(new URL(route.request().url()).searchParams.get('fixture'));
      assert(bytes?.length,'the approved proof must match the bytes uploaded by the user');
      return route.fulfill({body:bytes,contentType:'image/jpeg'});
    });
    await page.route('**/storage/pending.png?*',route=>{
      const bytes=uploadedImages.get(new URL(route.request().url()).searchParams.get('fixture'));
      assert(bytes?.length,'pending proof must match bytes of the actual submitted staged photo');
      return route.fulfill({body:bytes,contentType:'image/jpeg'});
    });
    await page.exposeFunction('passportApiFixture',post);
    await page.exposeFunction('passportGetFixture',get);
  }});
  try{
    await page.evaluate(({owner,expiry})=>{
      state.session={...state.session,user:{id:owner},access_token:'fixture-owner'};
      state.data.passport_vaccine_pilot_dog_id=1;
      state.data.dogs[0].name='Synthetic Dog';
      bratislavaToday=()=> '2097-12-18'; // Expiry on 2098-01-01 is exactly D14 (Bratislava date).
      state.data.vaccinations.forEach(v=>{v.valid_until=expiry;});
      state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:'2097-01-01'});
      const realFetch=window.fetch;
      window.fetch=async (url,opts)=>{
        if(String(url).endsWith('/customer-portal-api')){
          const token=opts.headers.Authorization.slice(7);
          if(opts.method==='POST'&&JSON.parse(opts.body).action==='get_passport_vaccine'&&JSON.parse(opts.body).vaccination_type==='infectious'){
            window.__infectiousReads=(window.__infectiousReads||0)+1;
            const probe=window.__infectiousApprovalProbe;if(probe){const date=state.data?.vaccinations?.find(v=>Number(v.dog_id)===1&&v.vaccination_type==='infectious')?.valid_until,pending=!!state.data?.passport_pending?.infectious,own=Number(JSON.parse(opts.body).dog_id)===1&&token==='fixture-owner';if(own&&date===probe.expected&&!pending)probe.approved++;else probe.transition.push({date,pending,own});}
          }
          if(opts.method==='POST'&&JSON.parse(opts.body).action==='get_passport_vaccine'&&window.__holdPassportRead){
            await new Promise(resolve=>{window.__releasePassportRead=resolve;});
          }
          if(opts.method==='POST'&&JSON.parse(opts.body).action==='upload_passport_vaccine_proof'&&window.__holdPassportUpload){
            await new Promise(resolve=>{window.__releasePassportUpload=resolve;});
          }
          const outcome=opts.method==='POST'?await window.passportApiFixture(token,JSON.parse(opts.body)):await window.passportGetFixture(token);
          return new Response(JSON.stringify(outcome.body),{status:outcome.status,headers:{Date:'Thu, 17 Dec 2026 23:30:00 GMT'}});
        }
        return realFetch(url,opts);
      };
      renderAll();
    },{owner,expiry});
    await page.locator('html[data-bella-redesign] #bookingDockDogV485').click();
    const details=page.locator('#passportDogDetails');
    await details.getByRole('button',{name:'Upraviť údaje psíka'}).click();
    const birth=details.locator('input[type=date]');
    assert(await birth.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.closest('dd').getBoundingClientRect();return r.width>0&&r.right<=p.right+1&&r.height>=44;}));
    await details.locator('.passport-details-heading').getByRole('button',{name:'Zrušiť'}).click();
    await details.getByRole('button',{name:'Upraviť údaje psíka'}).waitFor();
    {
      const vet=page.locator('#passportVet'),picker=page.locator('#bellaVetDialog');
      const add=vet.getByRole('button',{name:'Pridať svojho veterinára'});
      const shot=async label=>{
        if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/vet-'+width+'-'+label+'.png'});
      };
      await page.locator('#customerPassportPageV500 nav').getByRole('button',{name:'Veterinár'}).click();
      await add.waitFor();
      assert.equal(await vet.locator('button:visible').count(),1);
      assert.equal(await vet.locator('dl:visible').count(),0);
      assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('vet-map'))),false);
      await shot('empty');
      await add.click();
      const search=picker.locator('#vetSearch'),close=picker.getByRole('button',{name:'Zavrieť'});
      await search.waitFor({timeout:5000});
      assert.equal(await picker.locator('.vet-results button').count(),0);
      assert(await search.evaluate(el=>document.activeElement!==el),'opening must not summon keyboard');
      assert(await picker.locator('h2').evaluate(el=>document.activeElement===el&&getComputedStyle(el).outlineStyle==='none'));
      await page.keyboard.press('Tab');
      assert(await close.evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle!=='none'));
      assert.equal(await search.getAttribute('aria-expanded'),'false');
      await search.focus();
      assert.equal(await picker.locator('.vet-results:visible').count(),0);
      const height=await picker.evaluate(d=>d.offsetHeight);
      const mapBounds=()=>picker.locator('.vet-map').boundingBox();
      const beforeMap=await mapBounds();
      await search.fill('a');
      assert.equal(await picker.evaluate(d=>d.offsetHeight),height);
      assert.deepEqual(await mapBounds(),beforeMap,'filtering or expanding the panel never resizes the map');
      assert(await picker.evaluate(d=>{
        const map=d.querySelector('.vet-map'),q=d.querySelector('.vet-query'),list=d.querySelector('.vet-results'),panel=d.querySelector('.vet-panel');
        const a=map.getBoundingClientRect(),b=q.getBoundingClientRect(),c=list.getBoundingClientRect(),p=panel.getBoundingClientRect();
        return a.height>0&&p.top>a.top&&p.bottom<=a.bottom+1&&a.bottom>b.top&&b.bottom<=c.top+1;
      }),'search sheet overlays the stable full map with visible search/list');
      const keyboardHeight=290;
      await page.evaluate(h=>{
        const vv=window.visualViewport;
        window.__vetKeyboardOriginalHeight=vv.height;
        Object.defineProperty(vv,'height',{configurable:true,get:()=>window.__vetKeyboardOriginalHeight-h});
        vv.dispatchEvent(new Event('resize'));
      },keyboardHeight);
      await page.waitForFunction(()=>parseInt(document.querySelector('#bellaVetDialog .vet-panel').style.getPropertyValue('--vet-keyboard-bottom'))>=280);
      assert.deepEqual(await mapBounds(),beforeMap,'simulated visual keyboard must not resize or pan map');
      const geometry=await picker.evaluate(d=>{
        const v=visualViewport,query=d.querySelector('#vetSearch').getBoundingClientRect(),p=d.querySelector('.vet-panel').getBoundingClientRect(),body=d.querySelector('.vet-body');
        return {panel:p.bottom,viewport:v.offsetTop+v.height,query:query.bottom,scroll:body.scrollTop,focus:document.activeElement?.id};
      });
      assert(geometry.panel<=geometry.viewport+1&&geometry.query<=geometry.viewport+1&&geometry.scroll===0&&geometry.focus==='vetSearch',JSON.stringify(geometry));
      if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-vet-keyboard.png'});
      await page.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));});
      await page.waitForFunction(()=>parseInt(document.querySelector('#bellaVetDialog .vet-panel').style.getPropertyValue('--vet-keyboard-bottom'))===0);
      assert.deepEqual(await mapBounds(),beforeMap,'keyboard dismissal leaves map geometry stable');
      const handle=picker.locator('.vet-panel-handle');
      assert(await handle.evaluate(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&b.getAttribute('aria-expanded')==='true'));
      await handle.click();
      assert.equal(await handle.getAttribute('aria-expanded'),'false');
      await handle.click();
      assert.equal(await handle.getAttribute('aria-expanded'),'true');
      assert.equal(await picker.evaluate(d=>d.offsetHeight),height,'sliding panel changes only its overlay; fixed dialog and map remain stable');

      const combo=picker.getByRole('combobox',{name:'Hľadať ambulanciu alebo obec'});
      const list=picker.getByRole('listbox',{name:'Ambulancie'}),count=picker.locator('#vetCount');
      const selectedOption=list.getByRole('option',{selected:true});
      assert.equal(await combo.getAttribute('aria-controls'),await list.getAttribute('id'));
      assert.equal(await combo.getAttribute('aria-expanded'),'true');
      assert.equal(await combo.getAttribute('aria-autocomplete'),'list');
      const matches=await list.getByRole('option').count();
      assert(matches>4);assert.equal(await count.innerText(),matches+' výsledkov');
      const clinics=(await import('../bella-vet-catalogue-v1.js')).default;
      assert.equal(clinics.length,34,'one approved unverified clinic added');
      const cura=clinics.filter(c=>c.name==='CURA Animalis, s.r.o.');
      assert.equal(cura.length,1);assert.deepEqual({address:cura[0].address,phone:cura[0].phone,unverified:cura[0].unverified,point:cura[0].point,hours:cura[0].hours,emergency:cura[0].emergency,registry:cura[0].registry},{address:'Kmeťova 14, Košice',phone:'+421911660616',unverified:true,point:undefined,hours:undefined,emergency:undefined,registry:undefined});
      assert.equal(new Set(clinics.map(c=>[c.name,c.address,c.phone].join('|'))).size,34,'catalogue identities remain unique');
      assert(await picker.locator('.vet-query svg').isVisible());
      assert(await list.evaluate(l=>l.scrollHeight>l.clientHeight&&l.scrollWidth<=l.clientWidth&&
        [...l.children].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44&&b.tabIndex===-1)));
      await shot('list');
      await combo.press('ArrowUp');
      assert(await list.evaluate(l=>l.scrollTop>0&&l.lastElementChild.getBoundingClientRect().bottom<=l.getBoundingClientRect().bottom+1));
      assert.equal(await combo.getAttribute('aria-activedescendant'),await selectedOption.getAttribute('id'));
      assert(await combo.evaluate(input=>document.activeElement===input));
      await combo.press('Escape');
      assert.equal(await combo.getAttribute('aria-expanded'),'false');
      assert.equal(await combo.getAttribute('aria-activedescendant'),null);
      assert(await picker.isVisible());
      assert(await close.evaluate(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)'));
      await search.fill('dr dog');
      assert.equal(await picker.locator('.vet-results button').count(),2);
      assert.equal(await count.innerText(),'2 výsledky');
      await combo.press('ArrowDown');
      assert.match(await selectedOption.innerText(),/Košice/);
      await combo.press('ArrowDown');
      assert.match(await selectedOption.innerText(),/Geča/);
      await shot('filter');
      await combo.press('Enter');
      const detail=picker.locator('.vet-choice');
      assert.match(await detail.innerText(),/Geča/);
      assert.equal(await combo.getAttribute('aria-expanded'),'false');
      assert(await detail.locator('.vet-primary').evaluate(button=>button===document.activeElement));assert.equal(await detail.locator('[data-vet-hours-suggestion]').isVisible(),false,'disabled hours suggestion does not replace the primary action');
      assert.equal((await db.query('select * from private.passport_vet_contact')).rows.length,0);
      await combo.fill('GEČA');
      assert.equal(await count.innerText(),'1 výsledok');
      await combo.press('Enter');
      assert.match(await detail.innerText(),/486\/67/);
      await search.fill('geca');
      assert.match(await picker.locator('.vet-results').innerText(),/486\/67/);
      await search.fill('kysak');
      assert.match(await picker.locator('.vet-results').innerText(),/327\/37/);
      await search.fill('pILECKA');
      assert.match(await picker.locator('.vet-results').innerText(),/Bukovecká 18/);
      await search.fill('cana');
      assert.equal(await picker.locator('.vet-results button').count(),1);
      assert.equal(await picker.locator('.vet-pin').count(),0);
      await search.fill('nenajdena');
      await picker.getByText('Ambulanciu sme nenašli.').waitFor();
      assert.equal(await count.innerText(),'0 výsledkov');
      await combo.press('Enter');
      assert(await detail.isHidden());
      await shot('none');
      const webgl=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
      if(webgl){
        await picker.locator('.vet-canvas canvas').waitFor({state:'attached',timeout:5000});
        await Promise.race([firstRange,page.waitForTimeout(3000)]);assert(ranges>0);
        mapMode='failed';release();
        const fallbackMap=picker.locator('.vet-map[data-map-error]');
        await fallbackMap.waitFor({state:'visible',timeout:10000});
        assert.equal(await fallbackMap.locator('.vet-map-retry').isVisible(),true,'failed map offers honest retry in its reserved visible area');
        assert.equal(await fallbackMap.locator('.vet-canvas canvas').count(),0,'failed map destroys its canvas; never presents blank content as loaded');
        assert.equal(await fallbackMap.getAttribute('data-loaded'),null);
        assert.equal(await search.isVisible(),true,'search remains usable independently of map failure');
      }
      await search.fill('cassovet');
      await picker.locator('.vet-results button').click();
      await picker.getByText('+421556435848').waitFor();
      await shot('fallback');
      await close.click();
      await picker.waitFor({state:'detached'});
      assert(await add.evaluate(b=>document.activeElement===b));
      await add.click();
      await combo.fill('dr dog');
      await combo.press('Escape');
      assert.equal(await combo.inputValue(),'dr dog');
      assert(await picker.isVisible());
      await combo.press('Escape');
      await picker.waitFor({state:'detached'});
      assert(await add.evaluate(b=>document.activeElement===b));
      if(webgl)assert(fs.existsSync('vendor/vet-map-v1/kosice-okolie-20261220.pmtiles'),'Missing Košice PMTiles archive for the WebGL test');
      // Observe the actual GL frame as well as the composited page. Windows
      // WebKit can return a stale canvas in a full-page screenshot after resize.
      if(webgl)await page.evaluate(()=>{
        const proto=window.maplibregl.Map.prototype,original=proto.getCanvas;
        proto.getCanvas=function(...args){
          proto.getCanvas=original;
          window.__fixtureVetMap=this;
          return original.apply(this,args);
        };
      });
      const verifyFrame=async label=>{
        const {png,roads,water,zoom}=await page.evaluate(()=>new Promise(resolve=>{
          const map=window.__fixtureVetMap;
          map.once('render',()=>{
            const canvas=map.getCanvas(),gl=canvas.getContext('webgl2');
            const data=new Uint8Array(canvas.width*canvas.height*4);
            gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
            let roads=0,water=0;
            for(let i=0;i<data.length;i+=4){
              const r=data[i],g=data[i+1],b=data[i+2];
              if([[245,194,126],[252,224,169],[255,245,220],[255,255,255]].some(c=>Math.abs(r-c[0])<=4&&Math.abs(g-c[1])<=4&&Math.abs(b-c[2])<=4))roads++;
              if(b>r+35&&g>r+25)water++;
            }
            resolve({png:canvas.toDataURL(),roads,water:water/(canvas.width*canvas.height),zoom:map.getZoom()});
          });
          map.triggerRepaint();
        }));
        assert(roads>20,'the actual archive draws streets at zoom '+zoom);
        if(label==='regional')assert(water>0&&water<0.15,'regional rivers and lakes without filled open lines: '+water);
        if(label==='choice')assert.equal(zoom,15);
        if(process.env.PASSPORT_SCREENSHOTS)fs.writeFileSync(process.env.PASSPORT_SCREENSHOTS+'/vet-'+width+'-'+label+'-frame.png',Buffer.from(png.split(',')[1],'base64'));
      };
      mapMode='available';
      await add.click();
      if(webgl){
        const map=picker.locator('.vet-map[data-loaded]');
        await map.waitFor({timeout:14000});
        assert.equal(await map.locator('.vet-pin').count(),30);
        assert.equal(await map.locator('.vet-pin svg[aria-hidden=true] path[fill=white]').count(),30);
        assert(await map.locator('.vet-pin svg').first().evaluate(svg=>{
          const fill=node=>getComputedStyle(node).fill;
          return svg.getBoundingClientRect().width>=20&&fill(svg.firstElementChild)==='rgb(214, 39, 61)'&&fill(svg.lastElementChild)==='rgb(255, 255, 255)';
        }));
        assert(ranges>1);
        assert(await map.locator('.vet-credit').isVisible());
        assert.equal(await map.locator('.vet-pin').first().evaluate(b=>b.offsetWidth>=44&&b.offsetHeight>=44),true);
        await shot('map');
        await map.getByRole('button',{name:'Oddialiť'}).click({clickCount:2});
        await picker.locator('.vet-map[data-settled]').waitFor({timeout:12000});await shot('regional');await verifyFrame('regional');
        await map.getByRole('button',{name:'Priblížiť'}).click();
        const layers=await page.evaluate(async()=>{
          const m=window.__fixtureVetMap;
          const frame=async(center,zoom)=>{
            await new Promise(done=>{m.once('idle',done);m.jumpTo({center,zoom});m.triggerRepaint();});
            return m.queryRenderedFeatures();
          };
          const districts=await frame([21.258,48.7205],13);
          const center=await frame([21.258,48.7205],15);
          const station=await frame([21.2695,48.7228],16);
          const river=await frame([21.275,48.7127],15);
          return {
            district:districts.some(f=>f.layer.id==='district-names'&&f.properties.name),
            majorStreet:districts.some(f=>f.layer.id==='street-names'&&f.properties.name)||center.some(f=>f.layer.id==='street-names'&&f.properties.name),
            localStreet:center.some(f=>f.layer.id==='local-street-names'&&f.properties.name),
            noUnderground:center.every(f=>f.layer.id!=='waterways'||!(f.properties.layer<0)&&!['yes','true','culvert'].includes(String(f.properties.tunnel))),
            mainRail:station.some(f=>f.layer.id==='rail'),
            exclusiveRail:station.every(f=>f.properties.kind!=='rail'||['rail','rail-aux'].includes(f.layer.id)),
            mainOpacity:m.getPaintProperty('rail','line-opacity'),
            auxOpacity:m.getPaintProperty('rail-aux','line-opacity'),
            railWidth:m.getPaintProperty('rail','line-width'),
            river:river.some(f=>f.properties.name==='Hornád'),
            glyphs:!!m.getStyle().glyphs,
            externalGlyphs:performance.getEntriesByType('resource').some(r=>/glyph|\.pbf/.test(r.name))
          };
        });
        assert(layers.district&&layers.majorStreet&&layers.localStreet&&layers.noUnderground&&layers.mainRail&&layers.exclusiveRail&&layers.river&&!layers.glyphs&&!layers.externalGlyphs,JSON.stringify(layers));
        assert.deepEqual(layers.mainOpacity,['interpolate',['linear'],['zoom'],10.75,0,12,.2,17,.2]);
        assert.deepEqual(layers.auxOpacity,['interpolate',['linear'],['zoom'],13.5,0,15,.11,17,.14]);
        assert.deepEqual(layers.railWidth,['interpolate',['linear'],['zoom'],11,.42,14,.62,17,.83]);
        for(const [label,center,zoom] of [['rail-entry',[21.2695,48.7228],11],['district-labels',[21.258,48.7205],13],['city-streets',[21.258,48.7205],15],['rail-yard',[21.2695,48.7228],16],['furca-streets',[21.278646,48.741196],17]]){
          await page.evaluate(({center,zoom})=>new Promise(done=>{const m=window.__fixtureVetMap;m.once('idle',done);m.jumpTo({center,zoom});m.triggerRepaint();}),{center,zoom});
          await shot(label);await verifyFrame(label);
        }
        await page.setViewportSize({width:844,height:390});
        await picker.locator('.vet-zoom button').last().click();
        assert(await picker.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.offsetHeight<=innerHeight));
        await page.setViewportSize({width,height:844});
      }else console.log('No WebGL2 in this engine — exercising list fallback');
      await search.fill('vet');
      assert(await picker.locator('.vet-results button').count()>1);
      const manualAction=picker.locator('.vet-manual');
      assert(await manualAction.evaluate(b=>{const r=b.getBoundingClientRect(),d=b.closest('dialog').getBoundingClientRect();return r.height>=44&&r.bottom<=d.bottom+1;}),'manual entry stays available below the scrolling result list');
      if(webgl)await picker.locator('.vet-map[data-settled]').waitFor({timeout:12000});
      await shot('search-live');
      await search.fill('mvet');
      await picker.locator('.vet-results button').click();
      await picker.getByText('+421556710785').waitFor();
      if(webgl){
        const pin=picker.locator('.vet-pin');
        assert.equal(await pin.getAttribute('aria-pressed'),'true');
        assert(await pin.locator('svg').evaluate(svg=>svg.getBoundingClientRect().width>=28));
        assert(await pin.isDisabled(),'selected map pin is inert');assert(await picker.locator('.vet-zoom').isHidden(),'selected map has no zoom controls');
        const staticCamera=()=>page.evaluate(()=>{const m=window.__fixtureVetMap;return [...m.getCenter().toArray(),m.getZoom()].map(n=>n.toFixed(5));});
        const fixed=await staticCamera(),mapRect=await picker.locator('.vet-map').boundingBox();assert(await page.evaluate(()=>{const m=window.__fixtureVetMap;return !m.dragPan.isEnabled()&&!m.scrollZoom.isEnabled()&&!m.touchZoomRotate.isEnabled()&&!m.keyboard.isEnabled();}),'selected static map handlers are disabled');if(engine===chromium){await page.mouse.move(mapRect.x+mapRect.width/2,mapRect.y+mapRect.height/2);await page.mouse.wheel(0,-150);}else await picker.locator('.vet-canvas').dispatchEvent('wheel',{deltaY:-150,bubbles:true,cancelable:true});assert.deepEqual(await staticCamera(),fixed,'selected static map cannot zoom via gesture');
        await picker.locator('.vet-pin-name:visible').waitFor({timeout:12000});
        await verifyFrame('choice');
        const canvas=await picker.locator('.vet-canvas canvas').elementHandle();
        assert(await picker.locator('.vet-manual').isHidden());
        const camera=()=>page.evaluate(()=>{const m=window.__fixtureVetMap;return [...m.getCenter().toArray(),m.getZoom()].map(n=>n.toFixed(5));});
        const before=await camera();
        await search.fill('mvet ');
        await picker.locator('.vet-manual').click();
        await picker.getByRole('button',{name:'Späť na vyhľadávanie'}).click();
        assert.deepEqual(await camera(),before);
        assert(await canvas.evaluate(c=>c===document.querySelector('.vet-canvas canvas')));
        assert.equal(await picker.locator('.vet-zoom').count(),1);
        await picker.locator('.vet-map[data-settled]').waitFor({timeout:12000});
        await verifyFrame('return');
        await picker.locator('.vet-results button').click();
        await picker.locator('.vet-pin-name:visible').waitFor({timeout:12000});
        assert(await picker.locator('.vet-pin-name').evaluate(label=>{
          const rect=label.getBoundingClientRect(),box=label.closest('.vet-map').getBoundingClientRect();
          return rect.width>0&&rect.left>=box.left-1&&rect.right<=box.right+1;
        }),'zoom label remains inside the map on return');
      }
      if(webgl)await picker.locator('.vet-map[data-loaded]').waitFor();
      await shot('choice');
      await picker.getByRole('button',{name:'Pridať ako môjho veterinára'}).click();
      await vet.locator('a[href="tel:+421556710785"]').waitFor();
      assert.equal(await vet.locator('.vet-catalogue-call a[href="tel:+421556710785"]').innerText(),'Zavolať na recepciu');
      if(webgl){
        await vet.locator('.vet-mini-map').scrollIntoViewIfNeeded();const mini=vet.locator('.vet-mini-map[data-loaded]');
        await mini.waitFor({timeout:14000});
        assert.equal(await mini.locator('.vet-pin[aria-pressed=true]').count(),1);
        assert(await mini.evaluate(box=>box.getBoundingClientRect().bottom<=box.nextElementSibling.getBoundingClientRect().top+1));
        assert.equal(await mini.locator('.vet-zoom').count(),0,'compact selected map has no duplicate zoom controls');
        assert(await mini.locator('.vet-pin').evaluate(pin=>{const c=getComputedStyle(pin);return c.backgroundColor==='rgba(0, 0, 0, 0)'&&c.borderTopWidth==='0px';}),'compact map pin is the same clean red cross without button frame');
        await shot('selected-mini-map');
      }

      assert.equal(await vet.locator('.vet-catalogue-details .passport-vet-contact').innerText(),'+421556710785','selected clinic displays its verified reception number');
      assert.equal(await vet.locator('.vet-emergency-call').isVisible(),false,'unverified emergency contact must not be presented');
      assert.equal(await vet.locator('.vet-emergency-call').getAttribute('href'),null);
      await shot('saved');
      const edit=vet.getByRole('button',{name:'Upraviť veterinára'});
      assert.equal(await edit.innerText(),'Upraviť');
      const change=picker.getByRole('button',{name:'Zmeniť veterinára'});
      await edit.click();
      await change.waitFor();
      assert(await search.isHidden()&&await picker.locator('.vet-manual').isHidden());
      if(webgl)await picker.locator('.vet-map[data-loaded] .vet-pin[aria-pressed=true]').waitFor();
      await shot('selected');
      await change.click();
      await search.fill('SiVet');
      await picker.locator('.vet-results button').click();
      assert.equal(await picker.locator('.vet-results .vet-opening-hours').count(),0,'search results contain no hours');const detailHours=picker.locator('.vet-choice-hours-v591');await detailHours.locator('.vet-hours-row').first().waitFor();assert.equal(await detailHours.locator('.vet-hours-row').count(),4);assert.match(await detailHours.innerText(),/13:00\u201319:00/);assert.match(await detailHours.innerText(),/23\.12\.2026/);
      await picker.locator('.vet-choice .vet-primary').click();
      await vet.locator('a[href="tel:+421949253323"]').waitFor();
      const verified=vet.locator('.vet-opening-hours');
      await verified.locator('.vet-hours-row').first().waitFor();assert.equal(await verified.locator('.vet-hours-row').count(),4);assert.equal(await verified.locator('.vet-hours-detail-v591').count(),0);assert.match(await verified.innerText(),/13:00\u201319:00/);assert.match(await verified.innerText(),/23\.12\.2026/);
      await edit.click();await change.waitFor();await change.click();
      await picker.locator('.vet-manual').click();
      assert.equal(await search.getAttribute('role'),null);
      assert.equal(await search.getAttribute('aria-controls'),null);
      assert(await picker.locator('.vet-query svg').isHidden());
      assert.equal(await picker.locator('#vetNumber').inputValue(),'','a new clinic must not inherit the previous reception number');
      const savedTheme=await page.evaluate(()=>document.documentElement.dataset.customerTheme);
      await page.evaluate(()=>document.documentElement.dataset.customerTheme='dark');
      await search.fill('');
      await picker.locator('#vetNumber').focus();
      await page.evaluate(()=>{
        Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>340});
        visualViewport.dispatchEvent(new Event('resize'));
      });
      try{
        await page.waitForFunction(()=>document.querySelector('#bellaVetDialog').getBoundingClientRect().bottom<=341);
        await picker.locator('form [type=submit]').click();
        assert(await search.evaluate(e=>{
          const rect=sel=>document.querySelector(sel).getBoundingClientRect();
          return document.activeElement===e&&e.getBoundingClientRect().top>=rect('#bellaVetClose').bottom&&
            rect('#vetSearchError').bottom<=visualViewport.height+1;
        }),'first invalid clinic field and message are visible below the header with the keyboard open');
      }finally{
        await page.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));});
      }
      await page.waitForFunction(()=>document.querySelector('#bellaVetDialog').getBoundingClientRect().bottom>341);
      assert.equal(await picker.locator('[aria-invalid=true]').count(),3);
      assert(await search.evaluate(e=>document.activeElement===e));
      for(const field of ['vetSearch','vetAddress','vetNumber']){
        assert.equal(await picker.locator('#'+field).getAttribute('aria-describedby'),field+'Error');
        assert(await picker.locator('#'+field+'Error').isVisible());
      }
      for(const field of ['vetSearch','vetAddress','vetNumber']){
        const colors=await picker.locator('#'+field).evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e.closest('.passport-phone-control')||e).backgroundColor]);
        assert.deepEqual(colors,['rgb(246, 244, 247)','rgb(34, 33, 38)']);
      }
      await shot('manual-dark-validation');
      await page.evaluate(t=>t?document.documentElement.dataset.customerTheme=t:document.documentElement.removeAttribute('data-customer-theme'),savedTheme);
      await search.fill('Izolovaná skúšobná ambulancia');
      await picker.locator('#vetAddress').fill('Fiktívna 1');
      const number=picker.locator('#vetNumber'),confirm=picker.getByRole('button',{name:'Uložiť'});
      const back=picker.getByRole('button',{name:'Späť na vyhľadávanie'});
      const b=await back.boundingBox(),c=await confirm.boundingBox(),sheet=await picker.boundingBox();
      assert(b.y+b.height<=c.y&&c.width>sheet.width*.6&&Math.abs(c.x+c.width/2-sheet.x-sheet.width/2)<2);
      assert(sheet.y>0&&Math.abs(sheet.y+sheet.height-page.viewportSize().height)<2);
      await number.fill('123');
      await confirm.click();
      assert(await number.evaluate(el=>!el.validity.valid&&document.activeElement===el));
      assert.equal(await picker.locator('[aria-invalid=true]').count(),1);
      await picker.getByLabel('Krajina predvoľby').selectOption('+44');
      await number.fill('20 7946 0958');
      assert(await number.evaluate(n=>n.offsetHeight>=44&&n.getBoundingClientRect().top===n.parentNode.firstChild.getBoundingClientRect().top));
      await shot('manual');
      await confirm.click();
      await vet.locator('a[href="tel:+442079460958"]').waitFor();
      assert(await vet.locator('.vet-mini-map').isHidden(),'an unmatched manual clinic has no invented pin or mini map');
      await vet.locator('.vet-opening-hours .vet-hours-unknown-v595').waitFor();assert.match(await vet.locator('.vet-hours-unknown-v595').innerText(),/Ordinačné hodiny zatiaľ nemáme overené\./);assert.equal(await vet.locator('.vet-map-links-v595').count(),0);
      assert.equal(await vet.locator('.vet-hours-row').count(),0,'manual contact never inherits another clinic hours');
      assert.equal(await page.evaluate(()=>window.__geoCalls),0,'map search and selected preview never request location');
      const editManual=async()=>{
        await edit.click();await change.waitFor();
        assert.equal(await picker.locator('#vetChosen').innerText(),'Izolovaná skúšobná ambulancia');
        if(webgl)await picker.locator('.vet-map[data-loaded]').waitFor();
        assert.equal(await picker.locator('.vet-pin').count(),0);
        await change.click();await picker.locator('.vet-manual').click();
      };
      await editManual();
      assert.equal(await number.inputValue(),'2079460958');
      await confirm.click();
      await picker.waitFor({state:'detached'});
      assert.equal(await vet.locator('.vet-catalogue-call a[href^="tel:"]').getAttribute('href'),'tel:+442079460958');
      await editManual();
      await search.fill('Neuložené');
      await page.keyboard.press('Escape');
      await picker.waitFor({state:'detached'});
      assert.equal(await vet.locator('[data-vet-value]').first().innerText(),'Izolovaná skúšobná ambulancia');
      await editManual();
      await confirm.evaluate(button=>{
        const original=state.selectedDogId;
        try{state.selectedDogId=2;button.click();}
        finally{state.selectedDogId=original;}
      });
      assert(await picker.isVisible(),'stale dog cannot submit');
      await picker.getByLabel('Krajina predvoľby').selectOption('+421');
      await number.fill('0905 000 000');
      environment.PASSPORT_VET_PILOT_WRITES_ENABLED='false';
      await confirm.click();
      await picker.getByText('Kontakt sa nepodarilo uložiť. Skúste znova.').waitFor();
      assert.equal(await number.inputValue(),'0905 000 000');
      environment.PASSPORT_VET_PILOT_WRITES_ENABLED='true';
      await confirm.click();
      await picker.waitFor({state:'detached'});
      assert.equal((await db.query('select dog_id::int from private.passport_vet_contact')).rows.map(r=>r.dog_id).join(','),'1');
      assert.equal(await vet.getByText('Údaje ambulancie sú uložené.').count(),0);assert.equal(await vet.locator('[data-trial-vet-status]').textContent(),'');assert.equal(await vet.locator('[data-trial-vet-status]').isVisible(),false);
      assert.equal(await vet.locator('.vet-catalogue-call a[href^="tel:"]').getAttribute('href'),'tel:+421905000000');
      assert.equal((await db.query('select clinic_name from private.passport_vet_contact where dog_id=1')).rows[0].clinic_name,'Izolovaná skúšobná ambulancia');
    }
    for(const [actor,dog] of [['fixture-other',1],['fixture-owner',2]]){
      assert.equal((await post(actor,{action:'get_passport_vet',dog_id:dog})).status,403);
      assert.equal((await post(actor,{action:'save_passport_vet',dog_id:dog,name:'Denied',address:'Denied',phone:'+421905000000'})).status,403);
    }
    const reread=await post('fixture-owner',{action:'get_passport_vet',dog_id:1});
    assert.equal(reread.body.data.phone,'+421905000000');
    assert.equal((await post('fixture-owner',{action:'save_passport_vet',dog_id:1,name:'Invalid',address:'Fiktívna 1',phone:'123'})).status,400);
    environment.PASSPORT_VET_PILOT_WRITES_ENABLED='false';
    assert.equal((await post('fixture-owner',{action:'save_passport_vet',dog_id:1,name:'Paused',address:'Fiktívna 1',phone:'+421905000000'})).status,403);
    environment.PASSPORT_VET_PILOT_WRITES_ENABLED='true';
    await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
    const dialog=page.locator('#passportVaccineDialogV503');
    const card=type=>page.locator('[data-passport-vaccine="'+type+'"]');
    const close=()=>dialog.getByRole('button',{name:'Zavrieť'}).click();
    const file=dialog.locator('input[type=file]'),date=dialog.locator('input[type=date]');
    const upload=dialog.getByRole('button',{name:/Potiahnite pre nahratie/}),picker=dialog.locator('label.vacc-wizard-add-v470');
    const save=dialog.getByRole('button',{name:/Potiahnite na aktualizáciu/});
    async function slide(control){
      await control.scrollIntoViewIfNeeded();
      const b=await control.boundingBox(),y=b.y+b.height/2;
      await page.mouse.move(b.x+17,y);await page.mouse.down();
      await page.mouse.move(b.x+b.width-18,y,{steps:10});await page.mouse.up();
    }
    const syntheticPhoto=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=600;canvas.height=960;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#fff7e9';ctx.fillRect(0,0,600,960);
      ctx.fillStyle='#6f3f2c';ctx.font='bold 37px sans-serif';ctx.fillText('SYNTHETIC · TEST',45,87);
      ctx.font='24px sans-serif';ctx.fillText('Skúšobný doklad očkovania',45,146);
      ctx.fillRect(45,182,410,3);ctx.fillRect(45,216,340,3);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    const selectPhoto=async()=>{
      await file.setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(syntheticPhoto,'base64')});
      await dialog.locator('[data-passport-selected-photo]').waitFor({state:'visible'});
    };

    assert.equal(await page.locator('[data-passport-vaccine]').count(),4);
    await card('lepto_l4').click();
    assert.match(await dialog.innerText(),/ešte nie je aktivovaná/);
    assert.equal(await dialog.locator('form').count(),0);
    assert.equal(await dialog.locator('[data-l4-helper]').textContent(),'Pri spoločnom očkovaní použite kartu „Infekčné ochorenia“.');
    await close();
    const beforeHeldReads=await page.evaluate(()=>window.__infectiousReads||0);
    await page.evaluate(()=>{window.__holdPassportRead=true;});
    assert.match(await card('infectious').innerText(),/Aktualizovať/,'D14 opens the existing upload flow');
    await card('infectious').click();
    await dialog.waitFor();
    assert(await upload.isHidden(),'write controls remain hidden until the server confirms the pilot');
    assert(await dialog.getByText('Krok 1 z 2').isHidden());
    assert(await dialog.locator('.proof-expiry progress').isVisible(),'known recorded validity appears before authoritative write gate');
    const pendingLoading=await dialog.locator('[data-proof-edit-loading]>.passport-vaccine-message[data-proof-loading]').evaluate(e=>({height:e.getBoundingClientRect().height,copy:e.querySelector('span').getBoundingClientRect().toJSON(),busy:e.parentElement.getAttribute('aria-busy')}));
    assert(pendingLoading.height>=32&&pendingLoading.height<=56&&pendingLoading.copy.width<=1&&pendingLoading.copy.height<=1&&pendingLoading.busy==='true','compact accessible detail status: '+JSON.stringify(pendingLoading));
    assert.match(await dialog.locator('.passport-vaccine-message').textContent(),/Načítavam údaje/);
    console.log('Vaccine detail held read compact status',engine.name(),width,pendingLoading.height);
    assert.doesNotMatch(await dialog.innerText(),/Načítavam doklad|Len fotografie:|Pri obnove pridajte/);
    assert.equal(await dialog.locator('.proof-placeholder').count(),0);
    assert(await dialog.locator('form > img').isHidden());
    await page.waitForFunction(()=>typeof window.__releasePassportRead==='function');
    await close();await card('infectious').click();await dialog.waitFor();
    assert.equal(await page.evaluate(()=>window.__infectiousReads),beforeHeldReads+1,'rapid reopen shares one still-pending permission read');
    assert(await dialog.locator('.proof-expiry progress').isVisible());assert(await picker.isHidden());
    await page.evaluate(()=>{window.__holdPassportRead=false;window.__releasePassportRead();});
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    await page.waitForFunction(()=>!document.querySelector('#passportVaccineFile').matches(':disabled'));assert.doesNotMatch(await dialog.innerText(),/zatiaľ nie je priradený/);
    assert.match(await dialog.innerText(),/Infekčné ochorenia.*DHPPi.*nálepke.*L4.*Samostatná L4/s);
    assert(await dialog.locator('form > img').isHidden());
    assert(!/Besnota|Kotercový kašeľ/.test(await dialog.innerText()));
    await close();await card('infectious').click();await picker.waitFor();
    assert.equal(await page.evaluate(()=>window.__infectiousReads),beforeHeldReads+2,'explicit reopen never replays completed write permission');
    await close();

    const previousProofs=await page.evaluate(()=>{
      const previous=state.data.vaccination_proofs;
      state.data.vaccination_proofs=[...(previous||[]),{id:6123,dog_id:1,storage_path:'synthetic/page',image_url:'fixture-1'}];
      return previous;
    });
    await card('kennel_cough').click();
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');assert.doesNotMatch(await dialog.innerText(),/zatiaľ nie je priradený/);
    const stepCounter=dialog.getByText('Krok 1 z 2',{exact:true}),stepLine=dialog.locator('form > progress:visible');
    assert((await stepCounter.boundingBox()).y<(await stepLine.boundingBox()).y,'step count precedes its progress line');
    assert.equal(await stepCounter.evaluate(node=>getComputedStyle(node).textAlign),'end');
    assert(await dialog.getByRole('button',{name:'Zavrieť'}).evaluate(button=>{
      const a=button.getBoundingClientRect(),b=button.querySelector('svg').getBoundingClientRect();
      return a.width>=44&&a.height>=44&&Math.abs((a.left+a.right)-(b.left+b.right))<=2&&Math.abs((a.top+a.bottom)-(b.top+b.bottom))<=2;
    }),'close icon centered inside an accessible 44px control');
    assert.match(await dialog.innerText(),/Kotercový kašeľ/);
    await assertPhotoPickerGeometry(picker,true);
    assert(await upload.isHidden());
    assert.equal(await dialog.locator('[data-upload-slider]').isDisabled(),true);
    // Replace only the camera and sensor. Use the actual modal, full frame, JPEG and preview.
    const camera=dialog.locator('.proof-camera'),lens=dialog.locator('[data-vaccine-camera]');
    await page.evaluate(()=>{
      window.cameraTracks={starts:0,stops:0};
      Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async opts=>{
        if(opts.audio!==false||opts.video.facingMode.ideal!=='environment')throw Error('invalid camera constraints');
        const track=new EventTarget();window.cameraTracks.starts++;
        track.stop=()=>window.cameraTracks.stops++;track.getCapabilities=()=>({});
        return {getTracks:()=>[track],getVideoTracks:()=>[track]};
      }}});
      const p=HTMLVideoElement.prototype;
      Object.defineProperties(p,{srcObject:{writable:true},videoWidth:{get:()=>1440},videoHeight:{get:()=>900}});
      p.play=async()=>{};
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
        if(!(source instanceof HTMLVideoElement))return draw.call(this,source,...args);
        window.rowCrop=args;this.fillStyle='white';this.fillRect(0,0,this.canvas.width,this.canvas.height);
        this.fillStyle='black';this.fillText('synthetic row',12,24);
      };
    });
    const shutter=lens.getByText('Odfotiť stranu',{exact:true}).filter({visible:true}).last();
    assert.equal((await picker.textContent()).trim(),'+Nahrať fotku');
    assert.equal(await camera.textContent(),'Odfotiť očkovanie');
    const [left,right]=await Promise.all([picker.boundingBox(),camera.boundingBox()]);
    assert(left.x+left.width<=right.x&&Math.abs(left.y-right.y)<1&&Math.abs(left.height-right.height)<1&&right.height>=44,JSON.stringify({left,right}));
    await camera.click();await shutter.waitFor();
    assert.equal(await lens.getByText(/Vybrať z galérie/).count(),0);
    assert.match(await lens.innerText(),/Odfoťte celú stranu/);
    const assertVaccineLensLayout=async(centered)=>{const a=await lens.evaluate(d=>{const r=e=>e.getBoundingClientRect(),head=r(d.querySelector('header')),frame=r(d.querySelector('[data-chip-review-image]')),controls=r(d.querySelector('[data-chip-review-controls]')),target=d.querySelector('[data-chip-target]'),image=d.querySelector('[data-chip-review-image] img');return {frameWidth:frame.width,frameHeight:frame.height,viewportWidth:innerWidth,frameTop:frame.top,frameBottom:frame.bottom,headerBottom:head.bottom,controlsTop:controls.top,controlsBottom:controls.bottom,center:target?(r(target).top+r(target).bottom)/2:null,viewport:innerHeight,fit:image?getComputedStyle(image).objectFit:null,scroll:d.scrollHeight,client:d.clientHeight}});assert(a.frameTop>=a.headerBottom-1&&a.controlsTop>=a.frameBottom-1&&a.controlsBottom<=a.viewport+1&&a.scroll<=a.client+1,JSON.stringify(a));if(centered&&a.viewport>=760){assert(Math.abs(a.center-a.viewport/2)<=1,JSON.stringify(a));if(a.viewport>a.viewportWidth)assert(a.frameWidth>=a.viewportWidth-16&&a.frameHeight>=.55*a.viewport,JSON.stringify(a));}if(a.fit)assert.equal(a.fit,'contain');};
    await assertVaccineLensLayout(true);
    assert.equal(await lens.locator('video').evaluate(v=>getComputedStyle(v).objectFit),'contain');
    if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-vaccine-camera.png'});
    await shutter.click();await lens.getByText('Použiť fotku').waitFor();await assertVaccineLensLayout(false);
    assert(await page.evaluate(()=>{const [x,y,w,h,dx,dy,dw,dh]=window.rowCrop;return !x&&!y&&!dx&&!dy&&w===1440&&h===900&&dw===1440&&dh===900&&window.cameraTracks.stops===1;}));
    assert.equal(await file.evaluate(e=>e.files.length),0);
    await lens.getByText('Skenovať znova').click();await shutter.waitFor();await shutter.click();
    await lens.getByText('Použiť fotku').click();await upload.waitFor();
    assert(await file.evaluate(e=>e.files[0]?.type==='image/jpeg'));
    assert(await dialog.evaluate(parent=>{
      const input=parent.querySelector('input[type=file]'),draft=input.files[0];
      const previous=state.data;
      if(!previous.vaccination_proofs.some(p=>p.id===6123))return false;
      state.data={...previous,vaccination_proofs:previous.vaccination_proofs.map(p=>p.id===6123?{...p,image_url:'fixture-2'}:p)};
      window.customerRefreshPilotWarmV594(state.data,previous,true);
      renderAll();
      return parent.open&&parent.isConnected&&parent.proofCurrent()&&parent.contains(input)&&input.files[0]===draft;
    }),'the same mounted editor and captured file survive re-sign and repaint');
    assert(await upload.isVisible());
    await dialog.locator('.bella-replace').click();await camera.click();await shutter.waitFor();
    await lens.locator('header button').click();
    assert.deepEqual(await page.evaluate(()=>window.cameraTracks),{starts:3,stops:3});
    assert(await upload.isHidden());
    await file.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('synthetic invalid image')});
    await page.waitForFunction(()=>document.querySelector('#passportVaccineFile')?.files.length===0);
    assert(await upload.isHidden(),'invalid image never enables upload slider');
    await selectPhoto();await upload.waitFor();
    const sharedSwipe=await upload.evaluate(b=>{
      const booking=document.querySelector('#bookingPickerSubmitV37'),html=document.documentElement,previous=html.dataset.customerTheme;
      if(!booking)return null;const original=booking.classList.contains('booking-swipe-v474');booking.classList.add('booking-swipe-v474');
      const style=e=>{const s=getComputedStyle(e),t=getComputedStyle(e,'::before');return [s.backgroundImage,s.borderRadius,s.borderColor,s.color,s.minHeight,t.backgroundColor,t.color,t.width,t.height,t.borderRadius,t.content]};
      // The real reservation tray is display-none behind the Passport dialog.
      // WebKit can retain stale light computed style for a hidden descendant;
      // compare its real DOM button cloned into a laid-out, off-screen reference
      // with the exact existing reservation ancestry and no event handlers.
      const originalIds=['bookingSelectionTrayV498','bookingPickerV37','bookingPickerSubmitV37'].map(id=>document.getElementById(id)).filter(Boolean);
      const reference=booking.cloneNode(true),tray=document.createElement('div'),picker=document.createElement('div');
      for(const el of originalIds)el.id='v610-swipetest-original-'+el.id;
      tray.id='bookingSelectionTrayV498';picker.id='bookingPickerV37';reference.id='bookingPickerSubmitV37';reference.hidden=false;reference.disabled=false;reference.classList.remove('hidden');reference.removeAttribute('data-swipe-state');reference.style.removeProperty('display');
      tray.style.cssText='position:fixed!important;display:block!important;left:-10000px;top:0;width:320px;visibility:hidden!important';picker.style.cssText='display:block!important;';tray.append(picker);picker.append(reference);document.body.append(tray);
      const result={};try{for(const theme of ['light','dark']){
        html.dataset.customerTheme=theme;reference.getBoundingClientRect();result[theme]=[style(b),style(reference)];
        b.style.setProperty('--booking-swipe-fill-v476','50%');reference.style.setProperty('--booking-swipe-fill-v476','50%');
        reference.getBoundingClientRect();result[theme+'Drag']=[style(b),style(reference)];
        b.style.removeProperty('--booking-swipe-fill-v476');reference.style.removeProperty('--booking-swipe-fill-v476');
      }}
      finally{b.style.removeProperty('--booking-swipe-fill-v476');tray.remove();for(const el of originalIds)el.id=el.id.replace('v610-swipetest-original-','');if(previous===undefined)delete html.dataset.customerTheme;else html.dataset.customerTheme=previous;if(!original)booking.classList.remove('booking-swipe-v474');}return result;
    });
    assert(sharedSwipe);assert.deepEqual(...sharedSwipe.light,'vaccine slider reuses exact reservation resting track and thumb');assert.deepEqual(...sharedSwipe.dark,'same reservation swipe styling in dark theme');
    assert.deepEqual(...sharedSwipe.lightDrag,'half-filled light swipe uses the identical palette');
    assert.deepEqual(...sharedSwipe.darkDrag,'half-filled dark swipe uses the identical palette');
    assert.match(sharedSwipe.lightDrag[0][0],/rgb\(88, 53, 79\).*50%/,'plum fill at actual progress');
    assert.match(sharedSwipe.darkDrag[0][0],/rgb\(113, 69, 96\).*50%/,'dark plum fill at actual progress');
    const stagedBeforeSwipe=uploadedImages.size;
    const swipeBox=await upload.boundingBox();
    await page.mouse.move(swipeBox.x+12,swipeBox.y+swipeBox.height/2);
    await page.mouse.down();await page.mouse.move(swipeBox.x+swipeBox.width*.46,swipeBox.y+swipeBox.height/2,{steps:5});
    assert(await upload.evaluate(button=>parseFloat(button.style.getPropertyValue('--booking-swipe-fill-v476'))>0&&parseFloat(button.style.getPropertyValue('--booking-swipe-x-v474'))>0),'partial drag visibly moves thumb and progress fill');await page.mouse.up();
    assert(await upload.evaluate(button=>!button.style.getPropertyValue('--booking-swipe-fill-v476')&&!button.style.getPropertyValue('--booking-swipe-x-v474')),'release below threshold resets unfilled track');
    assert.equal(await dialog.locator('form').evaluate(el=>el.noValidate),true);
    assert(await dialog.getByText('Najprv vyberte fotografiu.').isHidden(),'partial swipe does not trigger validation');
    await upload.evaluate(button=>{
      const r=button.getBoundingClientRect(),y=r.top+r.height/2;
      for(const [type,x] of [['pointerdown',r.left+10],['pointermove',r.left+r.width*.43],['pointercancel',r.left+r.width*.43]]){
        button.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:72,isPrimary:true,clientX:x,clientY:y}));
      }
      button.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
    });
    assert(await dialog.getByText('Najprv vyberte fotografiu.').isHidden(),'canceled touch gesture suppresses synthetic click without submitting');

    // Hold a full travel pointer without submitting, then cancel. Measure actual pseudo-element visual bounds against its track.
    const endGeometry=await upload.evaluate(button=>{
      const r=button.getBoundingClientRect(),y=r.top+r.height/2;
      const emit=(type,x)=>button.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:73,isPrimary:true,clientX:x,clientY:y}));
      emit('pointerdown',r.left+10);emit('pointermove',r.right+100);
      const a=getComputedStyle(button),t=getComputedStyle(button,'::before'),m=new DOMMatrixReadOnly(t.transform),left=parseFloat(a.borderLeftWidth)+parseFloat(t.left)+m.e;
      const result={left,right:left+parseFloat(t.width),track:button.offsetWidth,fill:parseFloat(button.style.getPropertyValue('--booking-swipe-fill-v476'))};
      emit('pointercancel',r.right+100);return result;
    });
    assert.equal(endGeometry.fill,100);assert(endGeometry.left>=-1&&endGeometry.right<=endGeometry.track+1,'full-travel thumb remains within actual track: '+JSON.stringify(endGeometry));
    console.log('Vaccine full swipe thumb bounds',engine.name(),process.env.PASSPORT_TEST_WIDTH||'390',endGeometry);
    assert.equal(uploadedImages.size,stagedBeforeSwipe,'partial/cancelled swipe on selected image does not upload');
    assert(await date.isHidden());
    await dialog.getByRole('button',{name:'Odstrániť fotografiu'}).click();assert(await upload.isHidden());
    await dialog.locator('form').evaluate(f=>f.requestSubmit());
    assert(await dialog.getByText('Najprv vyberte fotografiu.').isVisible(),'programmatic blank submit still cannot upload');
    await selectPhoto();await upload.waitFor();
    // Visibility alone does not establish a settled box: the light pilot sheet
    // has finite entrance motion (same readiness contract used below for its bounds).
    await dialog.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished)));
    const proofGeo=await dialog.locator('.proof-choice').evaluate(el=>{
      const img=el.querySelector('img'),button=el.querySelector('button'),sheet=el.closest('dialog');
      const photo=img.getBoundingClientRect(),badge=button.getBoundingClientRect();
      return {pass:badge.width>=44&&badge.height>=44&&Math.abs(photo.right-badge.right)<=4&&Math.abs(photo.top-badge.top)<=4,
        photo:photo.toJSON(),badge:badge.toJSON(),wrapper:el.getBoundingClientRect().toJSON(),
        image:[img.naturalWidth,img.naturalHeight,img.complete],viewport:[innerWidth,innerHeight,devicePixelRatio],
        sheetTranslate:getComputedStyle(sheet).translate,buttonTransform:getComputedStyle(button).transform,
        buttonSize:[getComputedStyle(button).width,getComputedStyle(button).height],animations:sheet.getAnimations({subtree:true}).map(a=>({name:a.animationName,state:a.playState,time:a.currentTime}))};
    });
    assert(proofGeo.pass,'remove control anchored to the image: '+JSON.stringify(proofGeo));
    await dialog.getByRole('button',{name:'Odstrániť fotografiu'}).click();
    assert.equal(await file.evaluate(e=>e.files.length),0);assert(await upload.isHidden());await assertPhotoPickerGeometry(picker);
    await selectPhoto();await upload.waitFor();
    await page.evaluate(()=>{window.__holdPassportUpload=true});
    await upload.press('Enter');
    await upload.waitFor({state:'visible'});
    await page.waitForFunction(()=>!!window.__releasePassportUpload);
    assert.equal(await upload.getAttribute('aria-busy'),'true');
    assert(await upload.evaluate(b=>{const s=getComputedStyle(b,'::after');return s.content!=='none'&&parseFloat(s.width)>=18&&parseFloat(s.borderTopWidth)>=2&&b.matches(':disabled');}),'request-bound spinner is inside the actual upload CTA');
    await page.evaluate(()=>{window.__holdPassportUpload=false;window.__releasePassportUpload();});
    await date.waitFor();
    // The upload control is retained but hidden on the date step; role locators
    // intentionally exclude hidden controls. Inspect the same mounted CTA.
    const stagedUpload=dialog.locator('[data-upload-slider]');
    assert.equal(await stagedUpload.count(),1);
    assert(await stagedUpload.isHidden(),'upload CTA hidden after staging');
    assert.equal(await stagedUpload.getAttribute('aria-busy'),null,'staged upload clears the spinner');
    await close(); // A staged upload without a submitted date never enters review.
    await page.evaluate(rows=>{state.data.vaccination_proofs=rows;},previousProofs);
    assert(await card('kennel_cough').evaluate(button=>document.activeElement===button),'close returns to the one card, not the vaccine grid');
    assert.deepEqual(await queue(),[]);
    assert.deepEqual(await readApproved(),original);

    await card('rabies').click();
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    await dialog.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
    const assertBottomSheet=()=>dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=14&&Math.abs(r.bottom-innerHeight)<=2&&Math.abs(r.width-innerWidth)<=2&&getComputedStyle(el).borderTopLeftRadius==='22px'&&getComputedStyle(document.querySelector('.bottom-nav')).visibility==='hidden';});
    const bounds=await dialog.boundingBox();
    assert(bounds.x>=0&&bounds.x+bounds.width<=width&&bounds.y>=0);
    assert(await assertBottomSheet(),'real vaccination editor is a visible bottom sheet');
    assert(await upload.isHidden());await assertPhotoPickerGeometry(picker);
    assert(await dialog.locator('form > img').isHidden());
    assert(await date.isHidden());
    failUpload=true;
    await selectPhoto();await upload.waitFor();assert(await upload.evaluate(button=>button.getBoundingClientRect().height>=44));
    await upload.press('Enter');
    await dialog.getByText(/Fotografiu sa nepodarilo nahrať/).waitFor();
    assert.equal(await file.evaluate(el=>el.files.length),1);assert(await upload.isVisible(),'valid selection survives failed upload and can retry');
    assert(await date.isHidden());
    assert.deepEqual(await readApproved(),original);
    assert.deepEqual(await queue(),[]);
    failUpload=false;
    await slide(upload);
    await date.waitFor();
    assert.deepEqual(await queue(),[],'uploaded image alone does not create a review item');
    await date.fill(renewal);
    const expiryStepGeometry=await date.evaluate(e=>{const f=e.form,h=f.querySelector('.proof-step-header'),p=f.querySelector('progress');return {heading:h.textContent,above:h.getBoundingClientRect().bottom<=p.getBoundingClientRect().top+1,align:getComputedStyle(e).textAlign};});
    assert.deepEqual(expiryStepGeometry,{heading:'Nová platnosťKrok 2 z 2',above:true,align:'center'},'expiry label and count above progress, date centered');
    loseSubmitResponse=true;
    assert.equal(await dialog.locator('[data-passport-selected-photo]:visible').count(),0);
    assert(await date.evaluate(e=>e.getBoundingClientRect().height>=44&&e.offsetWidth<=e.parentElement.querySelector('button').offsetWidth));
    const reviewed=dialog.getByRole('checkbox',{name:'Skontroloval/a som zadané údaje'});
    assert(await reviewed.evaluate(e=>{const label=e.closest('label'),cta=label.parentElement.querySelector('button'),a=label.getBoundingClientRect(),b=cta.getBoundingClientRect(),s=getComputedStyle(label);return e.required&&a.height>=44&&Math.abs((a.left+a.right)-(b.left+b.right))<=2&&b.top-a.bottom<=10&&s.justifyContent==='center';}),'required review checkbox stays aligned immediately above swipe action');
    await save.press('Enter');
    assert.deepEqual(await queue(),[],'unchecked confirmation cannot submit a document');
    await reviewed.check();
    const draftEditor=await dialog.elementHandle();
    await slide(save);
    await dialog.getByText(/Návrh sa nepodarilo potvrdiť/).waitFor();
    assert(await draftEditor.evaluate(node=>node.open&&node.isConnected),'failed response retains the writable editor');
    const [draft]=await queue();
    assert.deepEqual({...draft,passport_upload_id:undefined},{dog_id:1,vaccination_type:'rabies',new_valid_until:null,passport_proposed_until:renewal,passport_upload_id:undefined});
    assert.equal(await date.inputValue(),renewal);
    await save.press('Enter');
    await dialog.getByText('Čaká na kontrolu',{exact:false}).waitFor();
    assert.doesNotMatch(await dialog.innerText(),/Prijatie potvrdené|2099/,'a replay cannot establish the original submission time');
    assert.equal(await dialog.locator('h2').textContent(),'Doklad uložený','server-confirmed replay still acknowledges saved evidence, not approval');
    assert.deepEqual(await queue(),[draft],'replay returns the same pending event');
    assert(await draftEditor.evaluate(node=>!node.open&&!node.isConnected),'receipt closes and removes the upload dialog');
    assert.equal(await dialog.locator('form,input').count(),0,'read-only receipt cannot resubmit a draft');
    await draftEditor.dispose();
    // The accepted proposal must survive a genuinely fresh app runtime before a detail fetch.
    const refreshed=await get('fixture-owner');assert.equal(refreshed.status,200);
    assert.deepEqual(refreshed.body.passport_pending,{rabies:renewal});
    assert.equal((await get('fixture-other')).body.passport_pending,undefined);
    const fresh=await fixture(browser,2,width,engine.name(),'',{beforeNavigate:async p=>{
      await p.route('**/customer-design.js?*',route=>route.fulfill({body:design,contentType:'text/javascript'}));
      await p.exposeFunction('passportFreshBootFixture',get);
    }});
    try{
      await fresh.page.evaluate(async owner=>{
        state.session={...state.session,user:{id:owner},access_token:'fixture-owner'};
        state.data=null;state.selectedDogId=0;
        const fallback=window.fetch;
        window.fetch=async(url,opts={})=>{
          if(String(url).endsWith('/customer-portal-api')&&opts.method==='GET'){
            const out=await window.passportFreshBootFixture(opts.headers.Authorization.slice(7));
            return new Response(JSON.stringify(out.body),{status:out.status});
          }
          return fallback(url,opts);
        };
        await bootstrap(false);
      },owner);
      await fresh.page.locator('#overviewVaccine-rabies[data-status=submitted]').waitFor();
      assert.equal(await fresh.page.locator('#overviewVaccine-rabies button').textContent(),'Doklad uložený');
      assert.equal(await fresh.page.locator('#overviewVaccine-rabies progress').count(),0);
      assert.equal(await fresh.page.locator('#passportVaccineDialogV503').count(),0);
      assert.deepEqual(fresh.errors,[]);
    }finally{await fresh.context.close();}
    assert.deepEqual(await readApproved(),original);
    await db.query("select set_config('fixture.user_id',$1,false)",[other]);
    await assert.rejects(db.query('select * from portal_staff_vaccine_reviews_v234()'),/Prístup len pre správcu/);
    await db.query("select set_config('fixture.user_id',$1,false)",[staff]);
    const {rows:staffRows}=await db.query('select * from portal_staff_vaccine_reviews_v234()');
    assert.equal(staffRows.length,1);
    assert.deepEqual([staffRows[0].dog_id,staffRows[0].dog_name,staffRows[0].vaccination_type],[1,'Synthetic Dog','rabies']);
    await assert.rejects(db.query('select portal_staff_mark_vaccine_review_v234($1)',[staffRows[0].event_id]),/passport_review_fields/);
    await close();
    assert(await card('rabies').evaluate(button=>typeof button.onpointerenter==='function'&&button.onpointerdown===button.onpointerenter),'submitted card retains its read-only warm intent on actual pointer tap');
    await card('rabies').click();
    await dialog.getByText('Očkovanie čaká na kontrolu',{exact:true}).waitFor();
    assert(await dialog.locator('.proof-review-strip').isVisible(),'pending state strip is displayed without representing validity');
    assert.doesNotMatch(await dialog.innerText(),/Navrhovaná platnosť|2099|Zostáva/,'pending modal does not show proposed expiry or countdown');
    const pendingPhoto=dialog.locator('form > img');
    const pendingDetail=await post('fixture-owner',detail);
    assert.equal(pendingDetail.status,200);assert(pendingDetail.body.data.pending_proof_url,'owner gets submitted photo distinct from approved photo');
    assert.notEqual(pendingDetail.body.data.pending_proof_url,pendingDetail.body.data.proof_url);
    assert.match(new URL(pendingDetail.body.data.pending_proof_url).searchParams.get('fixture'),new RegExp(draft.passport_upload_id));
    await pendingPhoto.waitFor();const firstPendingImage=await pendingPhoto.getAttribute('src');assert.equal(new URL(firstPendingImage).searchParams.get('fixture'),new URL(pendingDetail.body.data.pending_proof_url).searchParams.get('fixture'));
    assert(await pendingPhoto.evaluate(img=>img.complete&&img.naturalWidth>0),'actual signed submitted photo decoded');
    assert(await pendingPhoto.evaluate(img=>{
      const form=img.closest('form'),status=form.querySelector('.proof-review-pending strong').getBoundingClientRect(),strip=form.querySelector('.proof-review-strip').getBoundingClientRect();
      return status.bottom<=strip.top&&strip.bottom<=img.getBoundingClientRect().top&&getComputedStyle(img).objectFit==='contain';
    }),'pending status precedes the strip and the uncropped submitted photo');
    assert.equal((await post('fixture-other',detail)).status,403);
    // Check an expired/failed image never falls back to the previous approved record.
    await close();const failedPendingRoute='**/storage/pending.png?*';
    let failedPendingRequests=0;const denyPending=route=>{failedPendingRequests++;return route.abort();};
    await page.route(failedPendingRoute,denyPending);await card('rabies').click();
    await dialog.getByText('Fotografia dokladu nie je dostupná.',{exact:true}).waitFor();
    assert(await pendingPhoto.isHidden());assert.equal(await pendingPhoto.getAttribute('src'),null);
    assert.equal(failedPendingRequests,1,'failed signed-image request actually happened');await close();await page.unroute(failedPendingRoute,denyPending);await card('rabies').click();await pendingPhoto.waitFor();
    const retriedPendingImage=await pendingPhoto.getAttribute('src');assert.notEqual(retriedPendingImage,firstPendingImage,'retry uses newly signed fixture URL');assert.equal(new URL(retriedPendingImage).searchParams.get('fixture'),new URL(firstPendingImage).searchParams.get('fixture'),'retry obtains same actual scoped submitted image');
    // While private pending proof is visible, a dog change must immediately destroy it and reopening requires fresh owner scope.
    assert(await page.evaluate(()=>{state.selectedDogId=2;renderAll();return !document.querySelector('#passportVaccineDialogV503,.bellin-proof-viewer');}));
    await page.evaluate(()=>{state.selectedDogId=1;renderAll();});
    await page.locator('html[data-bella-redesign] #bookingDockDogV485').click();
    await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
    await card('rabies').click();await pendingPhoto.waitFor();
    assert.equal(await dialog.locator('fieldset:visible,progress:visible').count(),0);
    assert.equal(await card('rabies').innerText(),'Doklad uložený');
    for(const id of ['overviewVaccine-rabies','passportVaccine-rabies']){
      const submitted=page.locator('#'+id);
      assert.match(await submitted.textContent(),/Čaká na kontrolu.*Navrhovaná platnosť do.*2099/s);
      assert.equal(await submitted.locator('progress').count(),0);
    }

    // A legacy bulk event with the same proposed date stays in the same queue.
    await db.query("insert into portal_vaccination_review_events_v234(dog_id,vaccination_type,new_valid_until) values (1,'rabies',$1)",[renewal]);
    assert.equal((await queue()).length,2);
    assert.equal((await post('fixture-owner',{action:'admin_passport_review_detail',event_id:staffRows[0].event_id})).status,403);
    assert.equal((await post('fixture-staff',{action:'admin_passport_review_detail',event_id:999})).status,400);
    if(process.env.PASSPORT_ADMIN_DIST)await decideInAdmin(/Besnota/,'Odmietnuť');
    else assert.equal((await post('fixture-staff',{action:'admin_passport_review_decide',event_id:staffRows[0].event_id,decision:'rejected'})).status,200);
    assert.equal((await queue()).length,1);
    assert.deepEqual((await get('fixture-owner')).body.passport_pending,{},'staff rejection clears only pending pilot metadata');
    const {rows:legacyRows}=await db.query('select event_id from portal_staff_vaccine_reviews_v234()');
    assert.equal((await db.query('select portal_staff_mark_vaccine_review_v234($1) as marked',[legacyRows[0].event_id])).rows[0].marked,true);
    assert.deepEqual(await readApproved(),original);
    await close();
    await card('rabies').click();
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    assert(await dialog.locator('form > img').isHidden());

    await close();
    await card('infectious').click();
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    await selectPhoto();
    await upload.press('Enter');
    await date.waitFor();
    await reviewed.check();
    await date.fill(expiry);
    await save.press('Enter');
    await dialog.getByText(/Zadajte nový dátum/).waitFor();
    await date.fill(renewal);
    await save.press('Enter');
    await dialog.getByText('Čaká na kontrolu',{exact:false}).waitFor();
    assert.match(await dialog.innerText(),/Doklad uložený[\s\S]*Očkovanie čaká na kontrolu[\s\S]*Prijatie potvrdené 18\.\s*12\.\s*2026/,'server confirmation day in Bratislava');
    assert.doesNotMatch(await dialog.innerText(),/DHPPi|2099|Očkovanie odoslané/);
    const successVisual=await dialog.locator('.proof-submitted-confirmation').evaluate(e=>{const b=e.querySelector('.proof-submitted-badge'),card=document.querySelector('#passportVaccine-infectious .bellin-state-icon');return {centred:getComputedStyle(e).textAlign,glyph:b.querySelector('path').getAttribute('d'),cardGlyph:card?.querySelector('path')?.getAttribute('d'),bg:getComputedStyle(b).backgroundColor,cardBg:card?getComputedStyle(card).backgroundColor:null};});
    assert.equal(successVisual.centred,'center');assert.equal(successVisual.glyph,successVisual.cardGlyph);assert.equal(successVisual.bg,successVisual.cardBg);
    const pending=await queue();
    assert.deepEqual(pending.map(row=>[row.dog_id,row.vaccination_type,row.passport_proposed_until]),[
      [1,'infectious',renewal],
    ]);
    assert.deepEqual(await readApproved(),original,'infectious draft leaves separate L4 and every approved row alone');
    const infectiousDetail={...detail,vaccination_type:'infectious'};
    const infectiousPending=await post('fixture-owner',infectiousDetail);
    assert.equal(infectiousPending.status,200);assert(infectiousPending.body.data.pending_proof_url);
    const infectiousPendingPath=new URL(infectiousPending.body.data.pending_proof_url).searchParams.get('fixture');
    assert.match(infectiousPendingPath,new RegExp(pending[0].passport_upload_id));

    for(const [token,dog] of [['fixture-other',1],['fixture-owner',2],['fixture-expired',1]]){
      const expected=token==='fixture-expired'?401:403;
      assert.equal((await post(token,{...detail,dog_id:dog})).status,expected);
      assert.equal((await post(token,{...detail,action:'upload_passport_vaccine_proof',dog_id:dog})).status,expected);
      assert.equal((await post(token,{...submit,dog_id:dog,upload_id:draft.passport_upload_id})).status,expected);
    }
    assert.equal((await post('fixture-owner',{...submit,vaccination_type:'lepto_l4',upload_id:draft.passport_upload_id})).status,403);
    assert.equal((await post('fixture-owner',{...submit,vaccination_type:'infectious',upload_id:draft.passport_upload_id})).status,400);
    assert.equal((await post('fixture-owner',{...submit,upload_id:'00000000-0000-4000-8000-000000000099'})).status,400);
    const eventId=(await db.query("select id from portal_vaccination_review_events_v234 where vaccination_type='infectious' and passport_upload_id is not null")).rows[0].id;
    const decision=(value,target=eventId)=>post('fixture-staff',{action:'admin_passport_review_decide',event_id:target,decision:value});
    const staffDetail=id=>post('fixture-staff',{action:'admin_passport_review_detail',event_id:id});
    await db.query('update customer_owner_links set allowed_dog_ids=array[2] where user_id=$1',[owner]);
    assert.equal((await post('fixture-owner',submit)).status,403);
    assert.equal((await decision('approved')).status,400);
    await db.query('update customer_owner_links set allowed_dog_ids=array[1,2] where user_id=$1',[owner]);
    await db.query('update staff set active=false where user_id=$1',[staff]);
    assert.equal((await staffDetail(eventId)).status,403);
    await db.query('update staff set active=true where user_id=$1',[staff]);
    const privatePath='dogs/1/passport-drafts/infectious/'+pending[0].passport_upload_id+'.jpg';
    await db.query('delete from storage.objects where name=$1',[privatePath]);
    assert.equal((await staffDetail(eventId)).body.data.proof_url,null);
    assert.equal((await decision('approved')).status,400);
    await db.query('insert into storage.objects(bucket_id,name) values($1,$2)',[bucket,privatePath]);
    assert.deepEqual(await readApproved(),original);
    // Same dog, type and date as the approval. A legacy trigger replay would
    // update this reviewed event and enqueue a webhook via its new created_at.
    const {rows:[oldReview]}=await db.query(`
      insert into public.portal_vaccination_review_events_v234
        (dog_id,vaccination_type,new_valid_until,created_at,review_status,reviewed_at,reviewed_by)
      values(1,'infectious',$1,'2001-01-01T08:00:00Z','reviewed','2001-01-02T08:00:00Z',$2)
      returning to_jsonb(portal_vaccination_review_events_v234) as record
    `,[renewal,staff]);
    const beforeApprovalDispatch=await dispatch.history();
    const pilotDispatch=beforeApprovalDispatch.find(message=>message.record.id===eventId);
    assert(pilotDispatch?.record.passport_upload_id&&pilotDispatch.record.passport_baseline_token);
    const pushQueries=dispatch.queries.length;
    await dispatch.deliver(pilotDispatch);
    assert.equal(dispatch.sent.length,0);
    assert(!dispatch.queries.slice(pushQueries).includes('admin_push_subscriptions'));
    await db.exec(`
      create function private.fail_pilot_update() returns trigger language plpgsql as $$begin
        raise exception 'Synthetic write failure';
      end $$;
      create trigger fail_pilot_update before update of valid_until on public.vaccinations
        for each row when (new.dog_id=1 and new.vaccination_type='infectious')
        execute function private.fail_pilot_update();
    `);
    assert.match((await decision('approved')).body.error,/Synthetic write failure/);
    assert.deepEqual(await readApproved(),original,'failed date write rolls back proof and status');
    assert.deepEqual(await queue(),pending,'the original proposal remains pending');
    await db.exec('drop trigger fail_pilot_update on public.vaccinations; drop function private.fail_pilot_update()');
    if(process.env.PASSPORT_ADMIN_DIST)await decideInAdmin(/Infekčné/,'Schváliť');
    else assert.equal((await decision('approved')).status,200);
    // Same decision is idempotent; a simultaneous opposite decision cannot replace it.
    const winning=await Promise.all([decision('approved'),decision('rejected')]);
    assert.deepEqual(winning.map(outcome=>outcome.status),[200,400]);
    const approved=await readApproved();
    const selected=row=>row.dog_id===1&&row.vaccination_type==='infectious';
    assert.deepEqual(approved.vaccination.filter(row=>!selected(row)),original.vaccination.filter(row=>!selected(row)));
    assert.deepEqual(approved.vaccineState.filter(row=>!selected(row)),original.vaccineState.filter(row=>!selected(row)));
    assert.equal(approved.vaccination.find(selected).valid_until,renewal);
    assert.deepEqual(approved.proofs.filter(row=>row.passport_review_event_id==null),original.proofs);
    assert.deepEqual(approved.originals,original.originals);
    assert.equal(approved.proofs.find(row=>row.passport_review_event_id===eventId).storage_path,privatePath);
    assert.deepEqual(await queue(),[],'approval does not enqueue a second review');
    const infectiousApproved=await post('fixture-owner',infectiousDetail);
    assert.equal(infectiousApproved.body.data.pending_proof_url,null);
    assert.equal(infectiousApproved.body.data.pending_until,null);
    assert.deepEqual((await get('fixture-owner')).body.passport_pending,{},'approval clears pending metadata from fresh bootstrap');
    assert.equal(new URL(infectiousApproved.body.data.proof_url).searchParams.get('fixture'),infectiousPendingPath,'approval exposes the exact same evidence as approved, never pending');
    const {rows:[unchangedReview]}=await db.query('select to_jsonb(e) as record from public.portal_vaccination_review_events_v234 e where id=$1',[oldReview.record.id]);
    assert.deepEqual(unchangedReview,oldReview,'reviewed legacy event at the exact same type/date is untouched');
    assert.deepEqual(await dispatch.history(),beforeApprovalDispatch,'approval neither dispatches nor reactivates a legacy webhook');
    await db.exec('begin');
    await db.query("update private.vaccination_state_v234 set valid_until=$1 where dog_id=1 and vaccination_type='infectious'",[expiry]);
    await db.query("update public.vaccinations set valid_until=$1 where dog_id=1 and vaccination_type='infectious'",[renewal]);
    const reopened=(await dispatch.history()).at(-1);
    assert.equal(reopened.type,'UPDATE');
    assert.equal(reopened.record.id,oldReview.record.id);
    assert.equal(reopened.record.review_status,'pending','the ordinary trigger can reopen the exact same old event');
    await db.exec('rollback');
    assert.deepEqual(await dispatch.history(),beforeApprovalDispatch);
    await close();
    await page.locator('#customerPassportBackV500').click();
    const bootstrap=await get('fixture-owner');
    assert.equal(bootstrap.status,200);
    assert.deepEqual(bootstrap.body.vaccinations.slice().sort((a,b)=>a.dog_id-b.dog_id||a.vaccination_type.localeCompare(b.vaccination_type)),approved.vaccination);
    let resumePhoto;
    const heldPhoto=new Promise(done=>{resumePhoto=done});
    // Hold the infectious proof itself, including any overlapping preload.
    // Other approved photos can be requested first by a different rail.
    const heldURL=url=>url.pathname==='/storage/approved.png'&&url.searchParams.get('fixture')===infectiousPendingPath;
    let heldReads=0;
    await page.route(heldURL,async route=>{heldReads++;await heldPhoto;await route.fallback()});
    await page.evaluate(async expected=>{window.__infectiousReads=0;window.__infectiousApprovalProbe={expected,approved:0,transition:[]};customerPendingScopes.add('dog');await flushCustomerSync();},renewal);
    // flushCustomerSync can join an existing sync and queue the requested scope.
    // Establish the actual approved revision before sampling the newly opened rail.
    await page.waitForFunction(expected=>state.data?.vaccinations?.some(v=>Number(v.dog_id)===1&&v.vaccination_type==='infectious'&&v.valid_until===expected)&&!state.data?.passport_pending?.infectious,renewal);
    await page.locator('html[data-bella-redesign] #bookingDockDogV485').click();
    await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
    try{await page.waitForFunction(()=>window.__infectiousApprovalProbe.approved===1);}catch(error){console.error('Synthetic approved-proof warm diagnostics',await page.evaluate(()=>({reads:window.__infectiousReads,probe:window.__infectiousApprovalProbe,view:document.querySelector('#customerPassportPageV500')?.className,card:document.querySelector('#passportVaccine-infectious')?.dataset.status,approved:state.data?.vaccinations?.find(v=>Number(v.dog_id)===1&&v.vaccination_type==='infectious')?.valid_until,pending:!!state.data?.passport_pending?.infectious})),{heldReads});throw error;}
    await card('infectious').click();
    await dialog.locator('form[data-proof-photo-loading][aria-busy=true]').waitFor();
    assert.equal(await dialog.locator('.proof-placeholder').count(),0);
    assert(await dialog.locator('.proof-expiry progress').isHidden(),'no partial validity before the proof decodes');
    await dialog.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
    assert(await dialog.locator('form.care-read').evaluate(e=>e.getBoundingClientRect().height>160&&getComputedStyle(e,'::after').backgroundImage.split('linear-gradient').length===5),'reserved status, bar and proof skeleton');
    assert(await assertBottomSheet(),'valid vaccination is a bottom sheet while proof is loading');
    const beforeImage=await dialog.locator('.proof-expiry').evaluate(e=>e.getBoundingClientRect().toJSON());
    await page.waitForFunction(()=>!!document.querySelector('#passportVaccineDialogV503 form > img[src]'));
    resumePhoto();
    await dialog.locator('form > img').waitFor();
    assert(heldReads>0,'the exact authorized image request reached the held route');
    await page.unroute(heldURL);
    assert.deepEqual(await dialog.locator('.proof-expiry').evaluate(e=>e.getBoundingClientRect().toJSON()),beforeImage);
    assert(await dialog.locator('.proof-expiry progress').isVisible());
    assert.match(await dialog.locator('form > img').getAttribute('src'),/approved.png/);
    assert(await dialog.locator('.proof-review-strip').isHidden(),'approved proof restores validity rather than pending state strip');
    assert(await dialog.locator('form > img').evaluate(async img=>{await img.decode();return img.naturalHeight>img.naturalWidth&&getComputedStyle(img).objectFit==='contain';}));
    assert.match(await dialog.innerText(),/2099/);assert.match(await dialog.innerText(),/Zostáva/);assert.equal(await dialog.locator('.care-info').count(),0);
    assert(await assertBottomSheet(),'valid vaccination remains a bottom sheet after proof decode');
    const proof=dialog.locator('form > img'),initial=await dialog.boundingBox();
    await proof.press('Enter');
    const viewer=dialog.locator('.bellin-proof-viewer[open]');
    await viewer.waitFor();
    assert(await viewer.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=-1&&r.top<=2&&Math.abs(r.bottom-innerHeight)<=2&&Math.abs(r.width-innerWidth)<=2;}),'proof zoom remains a full-screen native dialog');
    assert(await viewer.locator('img').evaluate(img=>getComputedStyle(img).objectFit==='contain'&&getComputedStyle(img).transform==='none'));
    assert.equal(await viewer.getByRole('button').count(),1);
    const exitViewer=viewer.getByRole('button',{name:'Zavrieť'});
    assert(await exitViewer.evaluate(b=>{const box=b.getBoundingClientRect(),css=getComputedStyle(b);
      return css.backgroundColor==='rgb(255, 255, 255)'&&css.borderRadius==='50%'&&box.top<65&&box.right>innerWidth-32;}));
    await page.keyboard.press('+');
    assert(await viewer.locator('img').evaluate(img=>getComputedStyle(img).transform.startsWith('matrix(1.5')));
    await page.keyboard.press('Escape');
    await viewer.waitFor({state:'detached'});
    assert.deepEqual(await dialog.boundingBox(),initial);
    assert(await proof.evaluate(img=>document.activeElement===img));
    assert(await proof.evaluate(img=>getComputedStyle(img).outlineStyle!=='none'));
    await proof.tap();
    await viewer.waitFor();
    if(engine===chromium){
      const touch=await context.newCDPSession(page);
      const send=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
      await send('touchStart',[[80,380],[180,380]]);
      await send('touchMove',[[55,380],[205,380]]);
      await send('touchEnd',[]);
      await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('.bellin-proof-viewer img')).transform).a>1.3);
      // At phone widths the portrait still fits vertically at 1.5x. Pan across its overflowing width.
      await send('touchStart',[[110,360]]);await send('touchMove',[[165,360]]);await send('touchEnd',[]);
      await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('.bellin-proof-viewer img')).transform).e>20);
      await touch.detach();
    }
    await exitViewer.tap();
    await viewer.waitFor({state:'detached'});
    assert(await proof.evaluate(img=>document.activeElement===img&&getComputedStyle(img).outlineStyle==='none'));
    assert.equal(await dialog.locator('fieldset:visible,form > progress:visible').count(),0);
    assert.equal(await dialog.locator('.proof-expiry progress:visible').count(),1);
    if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/passport-customer-approved.png'});
    await close();
    assert(await card('infectious').evaluate(b=>getComputedStyle(b).outlineStyle==='none'));
    await page.route('**/storage/unavailable.png',route=>route.fulfill({status:404,body:''}),{times:1});
    await card('infectious').click();
    // Use a distinct URL: the approved image was decoded and cached on first open.
    await dialog.locator('form > img').waitFor();
    const warmed=await page.evaluate(()=>({total:window.__infectiousReads,...window.__infectiousApprovalProbe}));
    // Bootstrap can overlap one pending-revision warm intent. It is not a second current-revision read; the current proof must still reuse exactly one authorized request.
    assert.equal(warmed.approved,1,'same authorized approved revision reuses the warmed proof within TTL');
    assert(warmed.transition.length<=1&&warmed.transition.every(r=>r.date===expiry&&r.pending&&r.own),JSON.stringify(warmed));
    assert.equal(warmed.total,warmed.approved+warmed.transition.length);
    await close();
    const reopen=async count=>{
      await card('infectious').tap();
      await proof.waitFor();
      assert.equal(await page.evaluate(()=>window.__infectiousApprovalProbe.approved),count);assert.equal(await page.evaluate(()=>window.__infectiousReads),count+warmed.transition.length);
      assert.match(await proof.getAttribute('src'),/approved.png/);
    };
    // Advance the read TTL only in this page. No waits or production writes.
    await page.evaluate(()=>{window.__clock=Date.now;Date.now=()=>window.__clock()+46000;});
    try{await reopen(2);}finally{await page.evaluate(()=>{Date.now=window.__clock;delete window.__clock;});}
    await close();
    await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id==1&&v.vaccination_type==='infectious').fixtureRevision=2;});
    await reopen(3);await close();
    await page.evaluate(()=>{state.data.vaccination_proofs=[...(state.data.vaccination_proofs||[]),{dog_id:1,fixtureRevision:3}];});
    await reopen(4);
    await dialog.locator('form > img').evaluate(img=>{img.src='/storage/unavailable.png'});
    await dialog.getByText('Fotografia dokladu nie je dostupná.').waitFor();
    assert.equal(await dialog.locator('.proof-placeholder:visible').count(),0);
    assert(await dialog.locator('.proof-expiry').isVisible());
    await close();
    await card('rabies').click();
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');
    assert.doesNotMatch(await dialog.innerText(),/2098/);
    assert(await dialog.locator('form > img').isHidden());
    // Same date but a new row revision invalidates approval.
    await close();
    await card('kennel_cough').click();
    await selectPhoto();await upload.press('Enter');await date.waitFor();await date.fill(renewal);await reviewed.check();await save.press('Enter');
    await dialog.getByText('Čaká na kontrolu',{exact:false}).waitFor();
    const staleId=(await db.query("select id from portal_vaccination_review_events_v234 where vaccination_type='kennel_cough' and passport_upload_id is not null")).rows[0].id;
    await db.query("update vaccinations set notes='synthetic revision' where dog_id=1 and vaccination_type='kennel_cough'");
    assert.match((await decision('approved',staleId)).body.error,/od odoslania zmenilo/);
    assert.equal((await decision('rejected',staleId)).status,200);
    await close();
    await card('kennel_cough').click();
    await picker.waitFor();assert(await upload.isHidden(),'upload slider hidden until valid image');await selectPhoto();await upload.press('Enter');await date.waitFor();await date.fill(renewal);await reviewed.check();await save.press('Enter');
    await dialog.getByText('Čaká na kontrolu',{exact:false}).waitFor();
    const racingId=(await db.query("select id from portal_vaccination_review_events_v234 where vaccination_type='kennel_cough' and review_status='pending'")).rows[0].id;
    const racing=await Promise.all([decision('rejected',racingId),decision('approved',racingId)]);
    assert.deepEqual(racing.map(outcome=>outcome.status).sort(),[200,400]);
    assert(racing.some(outcome=>/už bolo rozhodnuté/.test(outcome.body.error)));

    // Exercise the date trigger's INSERT entry point without affecting the
    // succeeding soft-off scenario. The first, abandoned upload is unclaimed.
    const abandonedUpload=[...uploadedImages.keys()].find(name=>name.includes('/kennel_cough/')).split('/').at(-1).replace('.jpg','');
    await db.exec(`begin;
      delete from public.vaccinations where dog_id=1 and vaccination_type='kennel_cough';
      delete from private.vaccination_state_v234 where dog_id=1 and vaccination_type='kennel_cough';`);
    const firstSubmit=await post('fixture-owner',{...submit,vaccination_type:'kennel_cough',upload_id:abandonedUpload,previous_valid_until:null});
    assert.equal(firstSubmit.status,200);
    const {rows:[firstDraft]}=await db.query('select id from portal_vaccination_review_events_v234 where passport_upload_id=$1',[abandonedUpload]);
    const beforeFirstApproval=await dispatch.history();
    assert.equal((await decision('approved',firstDraft.id)).status,200);
    assert.equal((await db.query("select valid_until::text as date from public.vaccinations where dog_id=1 and vaccination_type='kennel_cough'")).rows[0].date,renewal);
    assert.deepEqual(await dispatch.history(),beforeFirstApproval,'the first vaccination INSERT does not generate a legacy alert either');
    await db.exec('rollback');

    const beforePause=await readApproved();
    environment.PASSPORT_VACCINE_PILOT_WRITES_ENABLED='false';
    assert.equal((await post('fixture-owner',{...submit,action:'upload_passport_vaccine_proof'})).status,403);
    assert.equal((await decision('approved')).status,403);
    const paused=await post('fixture-owner',{...detail,vaccination_type:'infectious'});
    assert.equal(paused.body.data.writes_enabled,false);
    assert.match(paused.body.data.proof_url,/approved.png/);
    enabled=false;
    assert.equal((await post('fixture-owner',detail)).status,403);
    assert.deepEqual(await readApproved(),beforePause);
    await assert.rejects(db.exec(rollback),/Pilot data exists/);
    await db.exec('rollback');
    assert.deepEqual(await readApproved(),beforePause);

    assert(await page.evaluate(()=>{
      state.selectedDogId=2;renderAll();
      return !document.querySelector('#passportVaccineDialogV503,.bellin-proof-viewer');
    }),'dog switch removes private dialogs synchronously before the next task');
    assert.equal(await dialog.count(),0);
    assert.equal(await page.locator('html[data-bella-redesign] #bookingDockDogV485').count(),0);
    await page.evaluate(other=>{state.session.user.id=other;state.selectedDogId=1;renderAll();},other);
    assert.equal(await page.locator('html[data-bella-redesign] #bookingDockDogV485').count(),0);
    assert.deepEqual(errors,[]);

    // After a completed pilot, a fresh ordinary proof still drives the actual
    // bulk RPC and produces its existing three review events.
    enabled=true; // Keep the binding, with only the production write switch disabled.
    await db.query("select set_config('fixture.user_id',$1,false)",[owner]);
    const bulk=['rabies','infectious','kennel_cough'].map(type=>({type,valid_until:'2100-01-01'}));
    await assert.rejects(db.query('select public.portal_save_vaccinations_v287(1,$1::jsonb)',[JSON.stringify(bulk)]),/novú fotografiu/,
      'approved typed proof cannot serve as fresh evidence for an ordinary bulk save');
    const getStates=async()=>(await db.query(`select vaccination_type,accepted_proof_id,requires_proof_after_id
      from private.vaccination_state_v234 where dog_id=1 order by vaccination_type`)).rows;
    await db.exec('begin; delete from vaccination_proofs where id=12');
    const noReplacement=(await getStates()).find(state=>state.vaccination_type==='rabies');
    assert.deepEqual(noReplacement,{vaccination_type:'rabies',accepted_proof_id:0,requires_proof_after_id:12},
      'without a newer shared proof the delete trigger must not select the newer typed proof');
    await db.exec('rollback');
    await db.query("insert into vaccination_proofs(id,dog_id,is_current,storage_path) values(13,1,true,'dogs/1/replacement-fixture.jpg')");
    assert.deepEqual((await getStates()).find(state=>state.vaccination_type==='lepto_l4'),
      {vaccination_type:'lepto_l4',accepted_proof_id:13,requires_proof_after_id:null},
      'proof-accept still releases a waiting type when a real shared proof arrives');
    await db.query('delete from vaccination_proofs where id=12');
    assert.equal((await getStates()).find(state=>state.vaccination_type==='rabies').accepted_proof_id,13,
      'legacy deletion selects the newer shared proof, not the higher-ID typed proof');
    await db.query("insert into vaccination_proofs(dog_id,is_current,storage_path) values(1,true,'dogs/1/bulk-fixture.jpg')");
    const beforeBulk=await dispatch.history();
    await db.query('select public.portal_save_vaccinations_v287(1,$1::jsonb)',[JSON.stringify(bulk)]);
    assert.deepEqual((await queue()).map(row=>[row.vaccination_type,row.new_valid_until,row.passport_upload_id]),
      bulk.map(row=>[row.type,row.valid_until,null]));
    assert.equal((await db.query("select valid_until::text as date from vaccinations where dog_id=1 and vaccination_type='lepto_l4'")).rows[0].date,expiry);
    const bulkDispatch=(await dispatch.history()).slice(beforeBulk.length);
    assert.equal(bulkDispatch.length,3);
    assert(bulkDispatch.every(message=>message.type==='INSERT'&&message.record.passport_upload_id===null));
    for(const message of bulkDispatch.reverse())await dispatch.deliver(message);
    assert.equal(dispatch.sent.length,1,'an ordinary bulk save still sends one alert per device after soft-off');
    console.log('PASS passport → private upload → existing queue → '+(process.env.PASSPORT_ADMIN_DIST?'assembled staff UI':'staff API')+' → only selected value refreshed',engine.name(),width);
  }finally{await context.close();}
}finally{await browser.close();await db.close();}
}
