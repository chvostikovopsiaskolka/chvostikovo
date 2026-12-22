import {uploadImageEdgeBindings,jpegDataUrl} from './helpers/upload-image-edge-fixture.cjs';
import fs from 'node:fs';import vm from 'node:vm';import {stripTypeScriptTypes} from 'node:module';import {webcrypto} from 'node:crypto';import assert from 'node:assert/strict';
const uuid='20000000-0000-0000-0000-000000000001';
function boot(slug,customer=null){let handler;const calls=[];const fixture={allow:true,access:true};
 const fetch=async(url,opts={})=>{url=String(url);calls.push({url,method:opts.method||'GET',body:opts.body});
  if(url.endsWith('/auth/v1/user')){
   if(customer?.unauthenticated)return Response.json({}, {status:401});
   return Response.json({id:customer?.user||uuid,email:'synthetic@example.invalid',
      email_confirmed_at:'2026-01-01',user_metadata:customer?.metadata||{}});
  }
  if(url.includes('/staff?'))return Response.json([]);
  if(url.endsWith('/rpc/portal_customer_access_allowed_v336'))return Response.json(fixture.access);
  if(url.endsWith('/rpc/consume_request_limit_v336'))return Response.json(fixture.allow);
  if(customer){const response=customer.route(new URL(url),opts);if(response)return response;}
  if(url.endsWith('/rpc/admin_push_runtime_config'))return Response.json({vapid_public_key:'fixture-public',vapid_private_key:'fixture-private',webhook_secret:'fixture-webhook'});
  if(url.includes('/web_form_recoveries_v273'))return Response.json([], {status:201});
  if(url.includes('/web_form_submissions')&&opts.method==='POST')return Response.json([{id:1}],{status:201});
  if(url.endsWith('/portal_conversations')&&opts.method==='POST')return Response.json([{id:1}]);
  if(url.endsWith('/portal_messages')&&opts.method==='POST')return Response.json([{id:1,...JSON.parse(opts.body)}]);
  if(url.includes('/portal_push_subscriptions?on_conflict'))return Response.json([{id:1}]);
  return Response.json([]);
 };
 const sandbox={...uploadImageEdgeBindings,Request,Response,Date: customer?FixtureDate:Date,Headers,URL,AbortSignal,crypto:webcrypto,TextEncoder,Uint8Array,atob,btoa,fetch,console:{log(){},error(){},warn(){}},setTimeout,clearTimeout,EdgeRuntime:{waitUntil(){}},Deno:{env:{get:k=>({SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-service',
      PASSPORT_VACCINE_PILOT_USER_ID:customer?.pilot===false?undefined:uuid,
      PASSPORT_VACCINE_PILOT_DOG_ID:customer?'7':undefined}[k])},serve:h=>handler=h},webpush:{setVapidDetails(){},sendNotification(){throw Error('No sends allowed')}}};
 const helper=fs.readFileSync('supabase/functions/'+slug+'/security-v336.ts','utf8').replace(/export /g,'');
 let code=fs.readFileSync('supabase/functions/'+slug+'/index.ts','utf8').replace(/^import .*;\r?\n/gm,'');
 const js=stripTypeScriptTypes(helper+'\n'+code,{mode:'transform'});vm.runInNewContext(js,sandbox,{filename:slug});
 const call=(method,body)=>handler(new Request('https://fixture.invalid/functions/'+slug,{method,
   headers:{origin:'https://chvostikovo.sk',authorization:'Bearer synthetic','content-type':'application/json','cf-connecting-ip':'192.0.2.1'},
   ...(body?{body:JSON.stringify(body)}:{})}));
 return{handler,fixture,calls,post:body=>call('POST',body),get:()=>call('GET')};
}
class FixtureDate extends Date {
 constructor(...args){super(...(args.length?args:['2026-12-14T10:00:00Z']));}
 static now(){return Date.parse('2026-12-14T10:00:00Z');}
}
for(const slug of ['customer-portal-api','admin-push','web-form-submit','product-order-submit','product-inquiry-submit'])boot(slug);
let api=boot('customer-portal-api');api.fixture.access=false;let r=await api.post({action:'save_profile'});assert.equal(r.status,403);assert.equal((await r.json()).code,'account_blocked');assert(!api.calls.some(c=>c.method==='PATCH'||c.url.includes('on_conflict')));
for(const action of ['send_message','upload_vaccination_proofs','upload_dog_photo','save_profile']){api=boot('customer-portal-api');api.fixture.allow=false;r=await api.post({action});assert.equal(r.status,429,action);assert(!api.calls.some(c=>/\/(?:portal_messages|vaccination_proofs|customer_dog_photos|dogs)(?:\?|$)/.test(c.url)));}
api=boot('customer-portal-api');r=await api.post({action:'send_message',message:'Synthetic normal message'});assert.equal(r.status,200);assert(api.calls.some(c=>c.url.endsWith('/portal_messages')&&c.method==='POST'));
const form={form_type:'lead',owner_name:'Synthetic Person',phone:'+421900000001',consent:true,interest_reason:'Informačný formulár – záujem o psiu škôlku',source_ref:'/'};
let web=boot('web-form-submit');r=await web.post({...form,dry_run:true});if(r.status!==200)console.log(await r.clone().text());assert.equal(r.status,200);assert.equal(web.calls.length,0,'dry run has no writes/limiter');
web=boot('web-form-submit');web.fixture.allow=false;r=await web.post(form);assert.equal(r.status,429);assert(!web.calls.some(c=>c.url.includes('/web_form_submissions')));
web=boot('web-form-submit');web.fixture.allow=false;r=await web.post({...form,action:'recover_contact',form_attempt_id:'90000000-0000-0000-0000-000000000001'});assert.equal(r.status,429);assert(!web.calls.some(c=>c.url.includes('/web_form_recoveries')));
web=boot('web-form-submit');r=await web.post(form);assert.equal(r.status,201);assert(web.calls.some(c=>c.url.includes('/web_form_submissions')&&c.method==='POST'));
let push=boot('admin-push');push.fixture.access=false;r=await push.post({audience:'customer',subscription:{endpoint:'https://fixture.invalid',keys:{p256dh:'fake',auth:'fake'}}});assert.equal(r.status,403);assert(!push.calls.some(c=>c.url.includes('on_conflict')));
push=boot('admin-push');push.fixture.allow=false;r=await push.post({audience:'customer',subscription:{endpoint:'https://fixture.invalid',keys:{p256dh:'fake',auth:'fake'}}});assert.equal(r.status,429);
console.log('PASS full TypeScript handlers/helper: blocked account stops before data reads/writes; message/photo/profile ceilings return429; normal message/form preserved; form dry-run has zero requests; recovery blocked before save; push block/limit; no external sends');


const visitDate='2026-12-17',other='20000000-0000-0000-0000-000000000002';
const rosterAction={action:'get_passport_pending_classmates',dog_id:7,date:visitDate};
const rosterName='Syntetický spolužiak';
function bootPilot(changes={}){
 const dog={id:7,owner_id:15,name:'Evidenčná identita',customer_name:'Pôvodné meno',active:true};
 const rows=[
   {id:8,owner_id:16,name:rosterName,active:true,share_name_photo:true,share_name_photo_at:'2026-11-01',share_name_photo_version:'2026-09-09',photo_path:'dogs/fixture.jpg'},
   {id:9,owner_id:17,name:'Identita bez súhlasu',active:true,share_name_photo:false,share_name_photo_at:'2026-11-01',photo_path:'dogs/hidden.jpg'},
   {id:10,owner_id:18,name:'Zatiaľ nerozhodnutý',active:true,share_name_photo:false,share_name_photo_at:null,photo_path:'dogs/undecided.jpg'},
   {id:11,owner_id:19,name:'Neaktuálny súhlas',active:true,share_name_photo:true,share_name_photo_at:'2026-11-01',share_name_photo_version:'older',photo_path:'dogs/no-date.jpg'}
 ];
 const data={dog,rows,linked:[7],user:uuid,status:'active',requestDate:visitDate,requestStatus:'pending',requestDog:7,requestUser:uuid,...changes};
 const api=boot('customer-portal-api',{...data,route(url,req){
   const q=url.searchParams,k=url.pathname.split('/').at(-1);
   if(k==='customer_profiles')return Response.json([{status:data.status,user_id:data.user}]);
   if(k==='customer_owner_links'){
     const list=[{owner_id:15,user_id:data.user,allowed_dog_ids:data.linked}];
     return Response.json(q.has('user_id')?list:[]);
   }
   if(k==='dogs'){
     if(req.method==='PATCH'){
       Object.assign(dog,JSON.parse(req.body));return Response.json([{id:dog.id,customer_name:dog.customer_name}]);
     }
     if(q.has('owner_id'))return Response.json([dog]);
     return Response.json([dog,...rows].filter(row=>
       (!q.has('id')||q.get('id').slice(4,-1).split(',').map(Number).includes(row.id))&&
       (!q.has('share_name_photo')||row.share_name_photo===true)&&
       (!q.has('share_name_photo_at')||row.share_name_photo_at!=null)));
   }
   if(k==='customer_booking_requests'){
     const match=(key,value)=>!q.has(key)||q.get(key)==='eq.'+value||q.get(key).includes('in.(');
     const own=match('user_id',data.requestUser)&&match('dog_id',data.requestDog)&&match('status',data.requestStatus);
     const d=q.getAll('reservation_date').find(value=>value.startsWith('eq.'));
     return Response.json(own&&(!d||d==='eq.'+data.requestDate)?
       [{id:61,user_id:data.requestUser,dog_id:data.requestDog,reservation_date:data.requestDate,status:data.requestStatus}]:[]);
   }
   if(k==='reservations'){
     const enrolled=[8,9,10,11,...(data.ownEnrolled?[7]:[])].map(id=>({id,dog_id:id,reservation_date:visitDate}));
     return Response.json(enrolled.filter(row=>(!q.get('dog_id')?.startsWith('eq.')||q.get('dog_id')==='eq.'+row.dog_id)
       &&(!q.get('reservation_date')?.startsWith('eq.')||q.get('reservation_date')==='eq.'+row.reservation_date)));
   }
   if(k==='customer_dog_submissions')return Response.json([{id:88,linked_dog_id:7,dog_name:'Pôvodné meno žiadosti'}]);
   if(url.pathname.includes('/storage/v1/object/')){
     assert(!url.pathname.includes('/public/'));
     if(url.pathname.includes('/sign/'))return Response.json({signedURL:'/object/sign/fixture.jpg?token=short-fixture'});
     return new Response(new Uint8Array([255,216,255,217]),{headers:{'content-type':'image/jpeg'}});
   }
 }});
 return {...api,data};
}
let pilot=bootPilot({ownEnrolled:true});
r=await pilot.post(rosterAction);
assert.equal(r.status,200);
assert.equal(r.headers.get('cache-control'),'no-store');
const roster=await r.json();
assert.deepEqual(roster.data.dogs.map(({dog_id,name})=>[dog_id,name]),[[8,rosterName]]);
assert.equal(roster.data.anonymous_dogs,3);
assert.doesNotMatch(JSON.stringify(roster),/fixture\.jpg|Evidenčná|Neaktuálny|Nerozhodnutý|bez súhlasu/);
assert(!pilot.calls.some(call=>call.url.includes('/storage/')),'the roster response never downloads or signs a photo before it is requested');
r=await pilot.post({...rosterAction,photo_dog_id:8});
assert.equal(r.status,200);
assert.match((await r.json()).data.image,/^data:image\/jpeg;base64,/);
assert.equal(pilot.calls.filter(call=>call.url.includes('/storage/v1/object/dog-profile-photos/')).length,1);
pilot.data.rows[0].share_name_photo=false;
r=await pilot.post({...rosterAction,photo_dog_id:8});
assert.equal(r.status,403,'revoked photo must be refused on the next request');
assert.equal(pilot.calls.filter(call=>call.url.includes('/storage/v1/object/dog-profile-photos/')).length,1);
assert.deepEqual((await (await pilot.post(rosterAction)).json()).data,{dogs:[],anonymous_dogs:4});

for(const [label,changes,body] of [
 ['ordinary account',{user:other},rosterAction],
 ['disabled pilot',{pilot:false},rosterAction],
 ['unlinked dog',{linked:[]},rosterAction],
 ['disabled profile',{status:'blocked'},rosterAction],
 ['pending of another account',{requestUser:other},rosterAction],
 ['another dog on the same account',{requestDog:12},rosterAction],
 ['another date',{}, {...rosterAction,date:'2026-12-18'}],
 ['date outside the roster window',{}, {...rosterAction,date:'2027-01-08'}],
 ['cancelled',{requestStatus:'cancelled'},rosterAction],
 ['rejected',{requestStatus:'rejected'},rosterAction],
 ['no pending because already approved',{requestStatus:'approved'},rosterAction],
 ['own dog photo',{ownEnrolled:true},{...rosterAction,photo_dog_id:7}],
 ['dog without consent',{}, {...rosterAction,photo_dog_id:9}],
 ['dog from another day',{}, {...rosterAction,photo_dog_id:80}],
]){
 const candidate=bootPilot(changes);const denied=await candidate.post(body);
 assert.equal(denied.status,403,label);
 assert(!candidate.calls.some(call=>call.url.includes('/storage/')),label);
}
pilot=bootPilot({unauthenticated:true});
assert((await pilot.post(rosterAction)).status>=400);
assert(!pilot.calls.some(call=>call.url.includes('/reservations?')));
pilot=bootPilot({user:other,requestUser:other,requestStatus:'approved'});
r=await pilot.get();assert.equal(r.status,200);
const ordinaryBootstrap=await r.json();
assert(!Object.hasOwn(ordinaryBootstrap,'passport_classmates_and_name'));
const approved=ordinaryBootstrap.availability.days.find(day=>day.date===visitDate);
assert(approved.roster_visible);
assert(approved.dogs.some(row=>row.dog_id===10&&row.photo_url===null),'ordinary approved continues to show an undecided unlinked name only');
assert(approved.dogs.some(row=>row.dog_id===8&&/object\/sign/.test(row.photo_url)));
pilot=bootPilot({user:other,requestUser:other});
r=await pilot.get();assert.equal(r.status,200);
assert.deepEqual((await r.json()).availability.days.find(day=>day.date===visitDate).dogs,[]);
const save={action:'save_dog',dog_id:7,dog_name:'Pôvodné meno',customer_name:'  Bella Skúšobná ',birth_date:'2023-12-01',
 breed:'Testovacie plemeno',sex:'female',weight_kg:12,neutered:false,allergies:'test',temperament:'test',care_fields_version:2};
pilot=bootPilot();
r=await pilot.post(save);assert.equal(r.status,200);
assert.equal((await r.json()).data.customer_name,'Bella Skúšobná');
const mutation=pilot.calls.find(call=>call.method==='PATCH'&&call.url.includes('/dogs?'));
assert.equal(JSON.parse(mutation.body).customer_name,'Bella Skúšobná');
assert(!Object.hasOwn(JSON.parse(mutation.body),'name'));
assert.equal(pilot.data.dog.name,'Evidenčná identita');
r=await pilot.get();assert.equal(r.status,200);
const pilotBootstrap=await r.json();
assert.equal(pilotBootstrap.passport_classmates_and_name,true);
assert.equal(pilotBootstrap.dogs[0].name,'Bella Skúšobná','stored alias wins for the actual server pilot after reload');
for(const [change,body] of [[{user:other},save],[{linked:[]},save],[{}, {...save,customer_name:' '}],
  [{}, {...save,customer_name:'a'.repeat(101)}],[{}, {...save,vaccinations:[]}]]){
 pilot=bootPilot(change);assert((await pilot.post(body)).status>=400);
 assert(!pilot.calls.some(call=>call.method==='PATCH'&&call.url.includes('/dogs?')));
}
console.log('PASS real pending roster and display name handlers: owned date, pilot gate, consent, private photo, revocation, unchanged approved reads, reload and denied writes');
