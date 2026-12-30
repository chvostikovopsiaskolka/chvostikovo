import {defaultCatalog} from '../bella-gradebook-v1.mjs';import assert from 'node:assert/strict';import vm from 'node:vm';import {stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
import {uploadImageEdgeBindings} from './helpers/upload-image-edge-fixture.cjs';
const env={SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'synthetic-secret',PASSPORT_VACCINE_PILOT_USER_ID:'owner',PASSPORT_VACCINE_PILOT_DOG_ID:'1',GRADEBOOK_PILOT_ENABLED:'true'};
let handler,calls=[],capability=true,failRead=false,confirmed=true,activeProfile=true,activeDog=true;
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s});
const row={date:'2026-12-24',visit_id:42,revision:2,marks:{civics:{mark:'pig',note:'Synthetic'}},note:'',day_bee:false};
const fetch=async(url,opts={})=>{
 const u=new URL(String(url));assert.equal(u.origin,'https://synthetic.invalid');const p=u.pathname,t=p.split('/').at(-1),body=typeof opts.body==='string'?JSON.parse(opts.body):opts.body;
 if(p==='/auth/v1/user'){const token=new Headers(opts.headers).get('authorization');return token==='Bearer expired'?json({},401):json({id:token==='Bearer other'?'other':'owner',email:'synthetic@example.invalid',email_confirmed_at:confirmed?'2026-01-01':null})}
 if(t==='consume_request_limit_v336'||t==='portal_customer_access_allowed_v336')return json(true);if(t==='staff')return json([]);
 if(t==='customer_owner_links')return json([{owner_id:10,allowed_dog_ids:[1]}]);
 if(t==='dogs')return json([{id:1,owner_id:10,name:'Synthetic dog',active:activeDog,photo_path:null}]);
 if(t==='customer_profiles')return json([{user_id:'owner',status:activeProfile?'active':'blocked'}]);
 if(t==='portal_gradebook_capability_v1'){calls.push({t,body});return json(capability);}
 if(t==='portal_gradebook_read_v1'){calls.push({t,body});return json(0);}
 if(t==='portal_gradebook_catalog_v2'){calls.push({t,body});return json(defaultCatalog.map(s=>({...s,private:'not returned'})));}if(t==='portal_gradebook_entries_v1'){calls.push({t,body});if(failRead)return json({message:'fake secret'},503);return json([{...row,recipient_user_id:'private-not-returned',draft:'private-not-returned'}]);}
 return json([]);
};
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{...uploadImageEdgeBindings,Deno:{env:{get:key=>env[key]},serve:fn=>handler=fn},fetch,Request,Response,URL,URLSearchParams,crypto,Uint8Array,console});
const post=async(token,body)=>{const r=await handler(new Request('https://synthetic.invalid',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,data:await r.json()}};
const maintenance={action:'maintenance_access'};
assert.deepEqual((await post('owner',maintenance)).data,{data:{allowed:true}});
assert.deepEqual((await post('other',{...maintenance,user_id:'owner',dog_id:1})).data,{data:{allowed:false}});
assert.equal((await post('expired',maintenance)).status,401);
confirmed=false;assert.deepEqual((await post('owner',maintenance)).data,{data:{allowed:false}});confirmed=true;
activeProfile=false;assert.deepEqual((await post('owner',maintenance)).data,{data:{allowed:false}});activeProfile=true;
activeDog=false;assert.deepEqual((await post('owner',maintenance)).data,{data:{allowed:false}});activeDog=true;
env.PASSPORT_VACCINE_PILOT_DOG_ID='2';assert.deepEqual((await post('owner',maintenance)).data,{data:{allowed:false}});env.PASSPORT_VACCINE_PILOT_DOG_ID='1';
assert.equal(calls.length,0,'maintenance does not invoke gradebook actions or return private rows');
console.log('PASS maintenance access: real bearer validation, exact active confirmed pilot, no requested identity override, only boolean.');
const get={action:'get_gradebook_pilot',dog_id:1};
assert.equal((await post('other',get)).status,403);assert.equal((await post('owner',{...get,dog_id:2})).status,403);assert.equal((await post('owner',{...get,dog_id:'1'})).status,403);assert.equal(calls.length,0);
env.GRADEBOOK_PILOT_ENABLED='false';assert.equal((await post('owner',get)).status,403);assert.equal(calls.length,0);env.GRADEBOOK_PILOT_ENABLED='true';
capability=false;assert.equal((await post('owner',get)).status,403);assert.equal(calls.length,1);capability=true;
const published=await post('owner',{...get,user_id:'forged',recipient:'forged'});assert.equal(published.status,200);assert.deepEqual(published.data,{data:{entries:[row],subjects:defaultCatalog}});for(const t of ['portal_gradebook_entries_v1','portal_gradebook_catalog_v2'])assert.ok(calls.some(c=>c.t===t&&c.body.p_user==='owner'&&c.body.p_dog===1));
const mark={action:'mark_gradebook_read',dog_id:1,visit_ids:[42,42]};assert.equal((await post('other',mark)).status,403);assert.equal((await post('owner',{...mark,visit_ids:[0]})).status,400);assert.equal((await post('owner',{...mark,visit_ids:['42']})).status,400);assert.deepEqual((await post('owner',{...mark,user_id:'forged'})).data,{data:{badge:0}});assert.deepEqual(calls.at(-1),{t:'portal_gradebook_read_v1',body:{p_user:'owner',p_dog:1,p_visit_ids:[42]}});
failRead=true;assert.equal((await post('owner',get)).status,503);assert.ok(!JSON.stringify((await post('owner',get)).data).includes('fake secret'));
console.log('PASS actual Edge read handler: default-off, exact authenticated pilot and DOG ID, database gate required, no forged recipient, explicit field projection, generic error.');
