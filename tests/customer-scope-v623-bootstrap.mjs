import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
import {uploadImageEdgeBindings} from './helpers/upload-image-edge-fixture.cjs';
const env={SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture',PASSPORT_VACCINE_PILOT_USER_ID:'owner',PASSPORT_VACCINE_PILOT_DOG_ID:'1',PASSPORT_VET_APPOINTMENT_PILOT_ENABLED:'true',GRADEBOOK_PILOT_ENABLED:'true'};
let handler,mode='active',signed=0,grants=0,observed=[];
const now=()=>Math.round(performance.now());
const json=x=>Response.json(x);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function fetch(input,opts={}){
 const u=new URL(String(input)),t=u.pathname.split('/').pop(),body=opts.body?JSON.parse(opts.body):{};
 assert.equal(u.origin,env.SUPABASE_URL);
 const event={t,at:now()};observed.push(event);
 if(t==='user')return json({id:'owner',email_confirmed_at:mode==='unconfirmed'?null:'2026-01-01'});
 if(t==='consume_request_limit_v336'||t==='portal_customer_access_allowed_v336')return json(true);
 if(t==='customer_profiles')return json([{user_id:'owner',status:mode==='inactive'?'inactive':'active'}]);
 if(t==='customer_owner_links')return json(mode==='unlinked'?[]:[{user_id:'owner',owner_id:7,allowed_dog_ids:[1,2]}]);
 if(t==='dogs')return json([1,2,3].map(id=>({id,active:true,owner_id:7,name:'Synthetic '+id,photo_path:null})));
 if(t==='customer_dog_submissions')return json([{status:'approved',linked_dog_id:1}]);
 if(t==='customer_dog_photos')return json([{user_id:'owner',dog_id:1,photo_path:'synthetic/own.jpg'}]);
 if(u.pathname.includes('/storage/v1/object/sign/')){
   assert.equal(t,'own.jpg');signed++;await delay(80);event.end=now();return json({signedURL:'/object/sign/own.jpg?token=fixture'});
 }
 if(t==='portal_notifications'){await delay(110);event.end=now();return json([{notification_type:'gradebook_entry',entity_id:21}])}
 if(t==='portal_passport_grants_v623'){grants++;assert.equal(body.p_user,'owner');return json([1,2,3].map(id=>({id,manage:id===1})))}
 if(t==='portal_gradebook_capability_v1')return json(body.p_dog===2);
 if(t==='portal_gradebook_badge_v1')return json(2);
 if(t==='portal_passport_visit_routes_v623')return json([{visit_id:21,dog_id:2},{visit_id:21,dog_id:3}]);
 if(t==='portal_shared_bootstrap_v260')return json({});
 if(opts.method&&opts.method!=='GET'&&!u.pathname.includes('/rpc/'))throw Error('unexpected write '+t);
 return json([]);
}
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{
 ...uploadImageEdgeBindings,Deno:{env:{get:key=>env[key]},serve:fn=>handler=fn},fetch,Request,Response,URL,URLSearchParams,crypto,Uint8Array,console,btoa,
});
async function boot(modern){
 const headers={authorization:'Bearer synthetic',...(modern?{'x-client-info':'chvo-pwa/623'}:{})};
 observed=[];signed=0;grants=0;const start=now();
 const res=await handler(new Request('https://synthetic.invalid',{headers}));assert.equal(res.status,200);
 const data=await res.json(),total=now()-start;
 const photo=observed.find(e=>e.t==='own.jpg'),notice=observed.find(e=>e.t==='portal_notifications');
 if(mode==='active')assert(photo&&photo.at<notice.end,'personal photo request overlaps independent bootstrap reads');
 console.log('bootstrap',mode,modern,{ms:total,reads:observed.length,signed,grants,overlap:!!photo&&photo.at<notice.end});
 return data;
}
const old=await boot(false);
assert.equal(old.passport_vaccine_pilot_dog_id,1);assert(!('passport_scope_v623' in old));
assert.deepEqual(old.dogs.map(d=>d.id),[1,2]);assert.equal(signed,1);
assert.deepEqual(await boot(true),old);assert.equal(grants,0);
env.PASSPORT_ROLLOUT_V623_ENABLED='true';
assert.deepEqual(await boot(false),old);assert.equal(grants,0);
const multi=await boot(true),scope=multi.passport_scope_v623;
assert.equal(grants,1);assert.equal(scope.account_id,'owner');
assert.deepEqual(scope.dogs.map(s=>s.passport_vaccine_pilot_dog_id),[1,2]);
assert.deepEqual(scope.dogs.map(s=>s.gradebook_pilot),[false,true]);
assert.deepEqual(scope.dogs.map(s=>s.passport_vet_appointment_pilot),[true,false]);
assert.deepEqual(scope.visits,[{visit_id:21,dog_id:2}]);assert.equal(signed,1);
for(mode of ['inactive','unconfirmed','unlinked']){
 const unavailable=await boot(true);assert(!('passport_scope_v623' in unavailable));assert.equal(grants,0);
}
console.log('PASS isolated v623 bootstrap, old client and recipient routes');
