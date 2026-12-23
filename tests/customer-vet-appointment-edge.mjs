import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
import {uploadImageEdgeBindings,syntheticJpeg,jpegDataUrl} from './helpers/upload-image-edge-fixture.cjs';
const env={SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'synthetic-secret',PASSPORT_VACCINE_PILOT_USER_ID:'owner',PASSPORT_VACCINE_PILOT_DOG_ID:'1',PASSPORT_VACCINE_PILOT_WRITES_ENABLED:'true',PASSPORT_VET_APPOINTMENT_PILOT_ENABLED:'true',PASSPORT_VET_APPOINTMENT_PILOT_WRITES_ENABLED:'true',PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED:'false'};
let handler,appointmentCalls=[];
let storageWrites=0,dbWrites=0,failUpload=false, proofs=[], uploaded=[];
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s});
const fetch=async (url, opts={})=>{const u=new URL(String(url));assert.equal(u.origin,'https://synthetic.invalid');const p=u.pathname,m=opts.method??'GET',body=typeof opts.body==='string'?JSON.parse(opts.body):opts.body;
 if(p==='/auth/v1/user'){const token=new Headers(opts.headers).get('authorization');return token==='Bearer expired'?json({},401):json({id:token==='Bearer staff'?'staff':token==='Bearer other'?'other':'owner',email:'synthetic@example.invalid',email_confirmed_at:'2026-01-01'})}
 if(p.includes('/storage/v1/object/sign/'))return json({signedURL:'/object/sign/synthetic?token=fixture'});
 if(p.includes('/storage/v1/object/')){if(m==='POST'){storageWrites++;if(failUpload)return new Response('synthetic fail',{status:503});uploaded.push(Uint8Array.from(body));assert.match(p,/\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.jpg$/);assert.equal(new Headers(opts.headers).get('content-type'),'image/jpeg');} return json({Key:'fixture'})}
 const t=p.split('/').at(-1);
 if(t==='consume_request_limit_v336'||t==='portal_customer_access_allowed_v336')return json(true);
 if(t==='staff')return json(u.searchParams.get('user_id')==='eq.staff'?[{user_id:'staff'}]:[]);
 if(t==='customer_owner_links')return json([{owner_id:10,allowed_dog_ids:[1]}]);
 if(t==='dogs'){if(m==='PATCH')dbWrites++;return json([{id:1,owner_id:10,name:'Synthetic dog',active:true,photo_path:null}])}
 if(t==='customer_profiles')return json([{user_id:'owner',status:'active'}]);
 if(t==='portal_passport_vet_appointment_v1'){appointmentCalls.push(body);return json(body.p_action==='get'?null:{appointment_id:body.p_appointment_id,revision:1,scheduled_on:body.p_scheduled_on,scheduled_time:body.p_scheduled_time,purpose:body.p_purpose,clinic_name:'Fixture clinic',status:'planned'});}
 if(t==='portal_passport_vaccine_detail')return json({pending_until:null});
 if(t==='vaccination_proofs'){if(m==='POST'){dbWrites++;const rows=body.map((x,i)=>({...x,id:proofs.length+i+1}));proofs.push(...rows);return json(rows)}if(m==='DELETE'){dbWrites++;return json([])}return json(proofs);}
 if(t==='app_settings'||t==='customer_dog_photos'){if(m==='POST')dbWrites++;return json([])}
 return json([]);
};
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{
 ...uploadImageEdgeBindings,Deno:{env:{get:key=>env[key]},serve:fn=>handler=fn},
 fetch,Request,Response,URL,URLSearchParams,crypto,Uint8Array,console,
});
const post=async(token,body)=>{const r=await handler(new Request('https://synthetic.invalid',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,data:await r.json()}};
const get={action:'get_passport_vet_appointment_pilot',dog_id:1};assert.equal((await post('other',get)).status,403);assert.equal((await post('owner',{...get,dog_id:2})).status,403);assert.equal(appointmentCalls.length,0);
env.PASSPORT_VET_APPOINTMENT_PILOT_ENABLED='false';assert.equal((await post('owner',get)).status,403);assert.equal(appointmentCalls.length,0);env.PASSPORT_VET_APPOINTMENT_PILOT_ENABLED='true';
assert.deepEqual((await post('owner',get)).data,{data:{appointment:null,writes_enabled:true,reminders_enabled:false}});
const save={action:'save_passport_vet_appointment_pilot',dog_id:1,appointment_id:'00000000-0000-4000-8000-000000000101',expected_revision:0,scheduled_on:'2099-12-20',scheduled_time:'14:30',purpose:'vaccination'};
env.PASSPORT_VET_APPOINTMENT_PILOT_WRITES_ENABLED='false';assert.equal((await post('owner',save)).status,403);env.PASSPORT_VET_APPOINTMENT_PILOT_WRITES_ENABLED='true';
for(const delta of [{scheduled_time:'24:00'},{scheduled_on:'2099-02-31'},{purpose:'arbitrary'},{expected_revision:'0'},{appointment_id:'hacked'}])assert.equal((await post('owner',{...save,...delta})).status,400);
assert.equal(appointmentCalls.length,1);const response=await post('owner',{...save,user_id:'forged',clinic_name:'forged'});assert.equal(response.status,200);assert.equal(appointmentCalls.length,2);assert.equal(appointmentCalls[1].p_user_id,'owner');assert.equal(appointmentCalls[1].p_dog_id,1);assert.equal(appointmentCalls[1].p_action,'save');assert.ok(!('clinic_name' in appointmentCalls[1]));
console.log('PASS actual edge handler: exact pilot, forbidden dog, disabled feature/write gates, datetime validation, forged scope rejected, generic response');