import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
import {uploadImageEdgeBindings,syntheticJpeg,jpegDataUrl} from './helpers/upload-image-edge-fixture.cjs';
const env={SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'synthetic-secret',PASSPORT_VACCINE_PILOT_USER_ID:'owner',PASSPORT_VACCINE_PILOT_DOG_ID:'1',PASSPORT_VACCINE_PILOT_WRITES_ENABLED:'true',PASSPORT_VET_APPOINTMENT_PILOT_ENABLED:'true',PASSPORT_VET_APPOINTMENT_PILOT_WRITES_ENABLED:'true',PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED:'false'};
let grants=[];const staffCalls=[];
let saves=[],photos=[],v2=false; let handler,appointmentCalls=[],detailCalls=[],resolveCalls=[],capability=false;
let storageWrites=0,dbWrites=0,failUpload=false, proofs=[], uploaded=[];
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s});
const fetch=async (url, opts={})=>{const u=new URL(String(url));assert.equal(u.origin,'https://synthetic.invalid');const p=u.pathname,m=opts.method??'GET',body=typeof opts.body==='string'?JSON.parse(opts.body):opts.body;
 if(p==='/auth/v1/user'){const token=new Headers(opts.headers).get('authorization');return token==='Bearer expired'?json({},401):json({id:token==='Bearer staff'?'staff':token==='Bearer other'?'other':'owner',email:'synthetic@example.invalid',email_confirmed_at:'2026-01-01'})}
 if(p.includes('/storage/v1/object/sign/'))return json({signedURL:'/object/sign/synthetic?token=fixture'});
 if(p.includes('/storage/v1/object/')){if(m==='POST'){storageWrites++;if(failUpload)return new Response('synthetic fail',{status:503});uploaded.push(Uint8Array.from(body));assert.match(p,/\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.jpg$/);assert.equal(new Headers(opts.headers).get('content-type'),'image/jpeg');} return json({Key:'fixture'})}
 const t=p.split('/').at(-1);
 if(t==='consume_request_limit_v336'||t==='portal_customer_access_allowed_v336')return json(true);
 if(t==='staff')return json(u.searchParams.get('user_id')==='eq.staff'?[{user_id:'staff'}]:[]);
 if(t==='portal_passport_grants_v623')return json(grants);
 if(t==='portal_staff_passport_targets_v623')return json([{id:22,dog_id:2,submitter:'other'}]);
 if(t==='portal_staff_passport_review_ids'){staffCalls.push(body);return json(body.p_event_ids)}
 if(t==='customer_owner_links')return json([{owner_id:10,allowed_dog_ids:[1]}]);
 if(t==='dogs'){if(m==='PATCH')dbWrites++;return json([{id:1,owner_id:10,name:'Synthetic dog',active:true,photo_path:null}])}
 if(t==='customer_profiles')return json([{user_id:'owner',status:'active'}]);
 if(t==='portal_passport_prevention_get_v2')return json(v2&&body.p_user==='owner'&&body.p_dog===1?{enabled:true,prevention:[]}:null);
 if(t==='portal_passport_extras_pilot_get_v1')return json({writes_enabled:true,prevention:[],chip_number:null});
 if(t==='portal_passport_prevention_save_v2'){saves.push(body);return json({enabled:true,prevention:[]});}
 if(t==='portal_passport_prevention_photo_v2'){photos.push(body);return json('cGhvdG8=');}
 if(t==='portal_passport_vet_details_capability_v1')return json(capability);
 if(t==='portal_passport_vet_appointment_details_v1'){detailCalls.push(body);return json(body.p_action==='get'?null:{appointment_id:body.p_appointment_id,revision:1,scheduled_on:body.p_scheduled_on,scheduled_time:body.p_scheduled_time,purpose:body.p_purpose,clinic_name:'Fixture clinic',status:'planned',vaccination_type:body.p_vaccination_type??null,other_reason:body.p_other_reason??null});}
 if(t==='portal_passport_vet_notice_details_v1'){resolveCalls.push(body);return json(body.p_notice===42?{route:'vaccines',vaccination_type:'infectious'}:null);}
 if(t==='portal_passport_vet_appointment_v1'){appointmentCalls.push(body);return json(body.p_action==='get'?null:{appointment_id:body.p_appointment_id,revision:1,scheduled_on:body.p_scheduled_on,scheduled_time:body.p_scheduled_time,purpose:body.p_purpose,clinic_name:'Fixture clinic',status:'planned'});}
 if(t==='portal_passport_vaccine_detail')return json({pending_until:null});
 if(t==='vaccination_proofs'){if(m==='POST'){dbWrites++;const rows=body.map((x,i)=>({...x,id:proofs.length+i+1}));proofs.push(...rows);return json(rows)}if(m==='DELETE'){dbWrites++;return json([])}return json(proofs);}
 if(t==='app_settings'||t==='customer_dog_photos'){if(m==='POST')dbWrites++;return json([])}
 return json([]);
};
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{
 ...uploadImageEdgeBindings,Deno:{env:{get:key=>env[key]},serve:fn=>handler=fn},
 fetch,Request,Response,URL,URLSearchParams,crypto,Uint8Array,console,btoa,
});
const post=async(token,body,modern=false)=>{const r=await handler(new Request('https://synthetic.invalid',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json',...(modern?{'x-client-info':'chvo-pwa/623'}:{})},body:JSON.stringify(body)}));return {status:r.status,data:await r.json()}};
env.PASSPORT_EXTRAS_PILOT_ENABLED='true';env.PASSPORT_EXTRAS_PILOT_WRITES_ENABLED='true';
const entry='00000000-0000-4000-8000-000000000101', op='00000000-0000-4000-8000-000000000102';
const save={action:'save_passport_prevention_v2_pilot',dog_id:1,entry_id:entry,operation_id:op,kind:'deworming',treatment_on:'2026-01-01',next_reminder:'2099-01-01',expected_version:null,photo_mode:'replace',image_data:jpegDataUrl()};
const photo={action:'get_passport_prevention_photo_v2',dog_id:1,entry_id:entry};
assert.equal((await post('owner',save)).status,403);
env.PASSPORT_PREVENTION_V2_ENABLED='true';env.PASSPORT_PREVENTION_V2_WRITES_ENABLED='true';
assert.equal((await post('owner',save)).status,403);v2=true;
assert.equal((await post('other',save)).status,403);assert.equal((await post('owner',{...save,dog_id:2})).status,403);
env.PASSPORT_PREVENTION_V2_WRITES_ENABLED='false';assert.equal((await post('owner',save)).status,403);env.PASSPORT_PREVENTION_V2_WRITES_ENABLED='true';
for(const patch of [{next_reminder:'2025-01-01'},{entry_id:'fake'},{photo_mode:'remove'},{image_data:'data:application/pdf;base64,JVBERg=='},{kind:'fake'}])assert.notEqual((await post('owner',{...save,...patch})).status,200);
assert.equal(saves.length,0);
const accepted=await post('owner',{...save,user_id:'forged',p_dog:2});
assert.equal(accepted.status,200);assert.equal(saves.length,1);assert.equal(saves[0].p_user,'owner');assert.equal(saves[0].p_dog,1);assert.equal(saves[0].p_photo_mode,'replace');assert.ok(saves[0].p_photo_base64.length>0);assert.ok(!JSON.stringify(accepted).includes(saves[0].p_photo_base64));assert.equal(storageWrites,0);
assert.equal((await post('other',photo)).status,403);assert.equal((await post('owner',{...photo,dog_id:2})).status,403);assert.equal(photos.length,0);
assert.deepEqual((await post('owner',photo)).data,{data:{image_data:'data:image/jpeg;base64,cGhvdG8='}});assert.equal(photos.length,1);
console.log('PASS actual prevention V2 Edge: hard-off, writes gate, ownership, forged scope, JPEG validation, explicit private photo read, no general response image');
// Separate v623 requests exercise the real Edge router with the flag both ways.
// No enrollment, writes, staff identity or authorization comes from the body.
const extras={action:'get_passport_extras_pilot',dog_id:1,user_id:'owner',manage:true};
const scoped=(token,body)=>post(token,body,true);
assert.equal((await scoped('other',extras)).status,403);
env.PASSPORT_ROLLOUT_V623_ENABLED='true';
grants=[{id:1,manage:false},{id:2,manage:true}];
assert.equal((await post('other',extras)).status,403,'old Android client retains original contract');
assert.equal((await post('owner',extras)).status,200,'original pilot unchanged');
assert.equal((await scoped('other',extras)).status,200);
const maintenance={action:'maintenance_access',dog_id:1,user_id:'owner'};
assert.deepEqual((await scoped('other',maintenance)).data,{data:{allowed:false}},'enrolled co-owner must still see maintenance');
assert.deepEqual((await scoped('owner',maintenance)).data,{data:{allowed:true}},'original pilot stays eligible');
assert.equal((await scoped('other',{...extras,dog_id:2})).status,403,'grant cannot supersede owner link');
assert.equal((await scoped('other',photo)).status,403,'personal reminder recipient is separate');
for(const action of ['save_passport_chip_pilot','save_passport_prevention_pilot']){
 assert.equal((await scoped('other',{...extras,action,chip_number:null})).status,403,'a shared read does not grant writes');
}
assert.equal((await scoped('other',{action:'get_passport_vet_appointment_pilot',dog_id:1})).status,403);
assert.equal((await scoped('other',{...extras,dog_id:'1'})).status,403);
for(const invalid of [[],[{id:1}],null,[{id:1,manage:true},{id:1,manage:false}]]){
 grants=invalid;assert.equal((await scoped('other',extras)).status,403);
}
grants=[{id:1,manage:true}];
assert.equal((await scoped('expired',extras)).status,401);
const staffList={action:'admin_passport_review_ids',event_ids:[22,33],dog_id:1};
assert.equal((await scoped('other',staffList)).status,403);
assert.deepEqual((await post('staff',staffList)).data.data,[22,33]);
assert.deepEqual(staffCalls.map(t=>[t.p_user_id,t.p_dog_id,t.p_event_ids]),[['other',2,[22]],['owner',1,[33]]]);
assert.equal(photos.length,1);assert.equal(saves.length,1);
console.log('PASS v623 negotiated scope, unchanged Android and pilot, revoked grants, recipient and staff pair checks');
await import('./customer-scope-v623-bootstrap.mjs');
