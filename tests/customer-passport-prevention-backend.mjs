import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire,stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
const require=createRequire(import.meta.url);
const {PGlite}=require(process.env.PASSPORT_PGLITE_PATH || '@electric-sql/pglite');
const db=new PGlite(), bucket='passport-prevention-pilot';
const owner='00000000-0000-4000-8000-000000000001', other='00000000-0000-4000-8000-000000000002';
const base='https://prevention.fixture', date='2027-01-15';
const baseReq={dog_id:1,kind:'deworming'};
await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create schema private; create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create table public.customer_profiles(user_id uuid primary key,status text);
 create table public.customer_owner_links(user_id uuid,owner_id bigint,allowed_dog_ids bigint[]);
 create table public.dogs(id bigint primary key,owner_id bigint,active boolean);
 create table public.vaccinations(dog_id bigint,date_marker date);
 create table public.reservations(dog_id bigint,date_marker date);
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated;
 grant select on storage.objects to authenticated;
 create policy legacy_allow on storage.objects for select to authenticated using (true);
 insert into auth.users values ('${owner}',now()),('${other}',now());
 insert into public.customer_profiles values ('${owner}','active'),('${other}','active');
 insert into public.customer_owner_links values ('${owner}',10,array[1,2]),('${other}',10,array[1]);
 insert into dogs values (1,10,true),(2,10,true);
 insert into vaccinations values (1,'2026-12-01'); insert into reservations values (1,'2026-12-02');
 insert into storage.objects values ('unrelated','can still read');
`);
await db.exec(fs.readFileSync('supabase/changes/bella-prevention-pilot.sql','utf8'));
await assert.rejects(db.exec("set role authenticated; select public.portal_passport_prevention_detail('"+owner+"',1,'deworming')"),/permission denied/);
await db.exec('reset role');
assert.deepEqual((await db.query("select public,file_size_limit,allowed_mime_types from storage.buckets where id=$1",[bucket])).rows,[{public:false,file_size_limit:1258291,allowed_mime_types:['image/jpeg']}]);

let handler,uploadCount=0, policyEnabled=true,scopeName='',badSign=false;
const response=(body,status=200)=>Response.json(body,{status});
async function transport(input,opts={}){
 const u=new URL(input),route=u.pathname,table=route.split('/').at(-1),token=opts.headers?.Authorization;
 assert.equal(u.origin,base);
 const body=typeof opts.body==='string'?JSON.parse(opts.body):null;
 if(route==='/auth/v1/user'){
  const id=token==='Bearer owner'?owner:token==='Bearer other'?other:null;
  return id?response({id,email_confirmed_at:'2026-01-01'}):response({},401);
 }
 if(table==='staff')return response([]);
 if(table==='portal_customer_access_allowed_v336')return response(true);
 if(table==='consume_request_limit_v336'){scopeName=JSON.stringify(body);return response(true);}
 if(table==='customer_profiles'||table==='customer_owner_links')
  return response((await db.query('select * from '+table+' where user_id=$1',[u.searchParams.get('user_id').slice(3)])).rows);
 if(table==='dogs')return response((await db.query('select * from dogs')).rows);
 assert.equal(token,'Bearer fixture-service');
 if(route.startsWith('/storage/v1/object/sign/'+bucket+'/')){
  assert.equal(body.expiresIn,300);
  const object=route.split('/'+bucket+'/')[1];
  assert.equal((await db.query('select name from storage.objects where bucket_id=$1 and name=$2',[bucket,object])).rows.length,1);
  return response({signedURL:badSign?'https://unrelated.invalid/photo':'/object/sign/'+bucket+'/'+object+'?fake=1'});
 }
 if(route==='/storage/v1/object/'+bucket&&opts.method==='DELETE'){
  assert.equal(body.prefixes.length,1);
  await db.query('delete from storage.objects where bucket_id=$1 and name=$2',[bucket,body.prefixes[0]]);
  return response({});
 }
 if(route.startsWith('/storage/v1/object/'+bucket+'/')&&opts.method==='POST'){
  uploadCount++;
  const name=route.split('/'+bucket+'/')[1];
  await db.query('insert into storage.objects values ($1,$2)',[bucket,name]);
  return response({});
 }
 try {
  if(table==='portal_passport_prevention_detail')
    return response((await db.query('select public.portal_passport_prevention_detail($1,$2,$3) as data',Object.values(body))).rows[0].data);
  if(table==='portal_save_passport_prevention')
    return response((await db.query('select public.portal_save_passport_prevention($1,$2,$3,$4,$5) as data',Object.values(body))).rows[0].data);
 } catch(e) { return response({message:e.message},400); }
 throw Error('unexpected fixture route '+route);
}
const env={SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:'fixture-service',PASSPORT_VACCINE_PILOT_USER_ID:owner,PASSPORT_VACCINE_PILOT_DOG_ID:'1',PASSPORT_VACCINE_PILOT_WRITES_ENABLED:'false'};
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{
 Deno:{env:{get:key=>policyEnabled||!key.startsWith('PASSPORT_')?env[key]:undefined},serve:fn=>{handler=fn;}},
 Request,Response,URL,URLSearchParams,AbortSignal,TextEncoder,crypto,atob,fetch:transport,console,
});
async function post(who,payload){
 const r=await handler(new Request(base+'/customer-portal-api',{method:'POST',headers:{authorization:'Bearer '+who},body:JSON.stringify(payload)}));
 return {status:r.status,...await r.json()};
}
const read={...baseReq,action:'get_passport_prevention'};
const save={...baseReq,action:'save_passport_prevention',valid_until:date};
const jpg=Buffer.from([255,216,255,42,255,217]).toString('base64');
assert.equal((await post('other',read)).status,403,'co-owner is not the selected pilot user');
assert.equal((await post('owner',{...save,dog_id:2,photo_base64:jpg})).status,403,'even an owned second dog is excluded');
policyEnabled=false;
assert.equal((await post('owner',read)).status,403,'unconfigured pilot defaults to off');
policyEnabled=true;
assert.deepEqual((await post('owner',read)).data,{valid_until:null,updated_at:null,photo_url:null});
assert.equal((await post('owner',{...save,valid_until:'2027-02-31',photo_base64:jpg})).status,400);
assert.equal((await post('owner',{...save,photo_base64:'aW52YWxpZA=='})).status,400);
assert.equal(uploadCount,0,'invalid requests do not touch storage');
assert.equal((await post('owner',save)).data.valid_until,date,'date-only saving works even with vaccine writes off');
const first=await post('owner',{...save,photo_base64:jpg});
assert.match(scopeName,/upload_user/);
assert.match(first.data.photo_url,/^https:\/\/prevention\.fixture\/storage\/v1\/object\/sign\/passport-prevention-pilot\//);
assert.equal((await post('owner',{...save,valid_until:'2027-01-17'})).data.photo_url,first.data.photo_url,'date-only edits keep the old photo');
const replacement=await post('owner',{...save,photo_base64:jpg});
assert.notEqual(replacement.data.photo_url,first.data.photo_url);
assert.equal((await db.query('select name from storage.objects where bucket_id=$1',[bucket])).rows.length,1,'previous photo removed only after new save');
badSign=true;
assert.equal((await post('owner',read)).data.photo_url,null,'unexpected signing origins are not returned');
badSign=false;
assert.deepEqual((await post('owner',{...read,kind:'external_parasites'})).data,{valid_until:null,updated_at:null,photo_url:null});
assert.equal((await post('owner',{...save,kind:'external_parasites'})).status,200);
await db.exec('set role authenticated');
assert.deepEqual((await db.query('select name from storage.objects')).rows,[{name:'can still read'}],'legacy permissive Storage grant cannot expose prevention');
await db.exec('reset role');
await db.exec("update customer_owner_links set allowed_dog_ids=array[2] where user_id='"+owner+"'");
assert.equal((await post('owner',read)).status,403);
await assert.rejects(db.query('select public.portal_passport_prevention_detail($1,1,$2)',[owner,'deworming']),/nie je pre tento účet dostupná/);
assert.deepEqual((await db.query("select (select date_marker::text from vaccinations) as v,(select date_marker::text from reservations) as r")).rows,[{v:'2026-12-01',r:'2026-12-02'}]);
await db.close();
console.log('PASS Bella prevention Edge + PostgreSQL: scope, optional/replaced private photo, validation and unchanged vaccine/booking data');
