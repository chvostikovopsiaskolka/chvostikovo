import assert from "node:assert/strict";
import {test} from "node:test";
import {MINI_ENDPOINT,miniDetails,createMiniSubmission,createMiniTransport} from "../src/lib/mini-intake-contract.ts";
const input={frequency:"regularly",dogName:"",breed:"Mops",contact:"email",email:"example@invalid.example",phone:"",acknowledged:true};
const normalize=()=>"+421900000000";
const details=miniDetails(input,normalize);
const id="31c53827-490e-4cdc-87c9-4add1021d850";
test("Mini exact payload has optional name, required breed, one contact and acknowledgement only in UI",()=>{
 assert.deepEqual(details,{frequency:"regularly",dog_breed:"Mops",email:"example@invalid.example"});
 assert.deepEqual(miniDetails({...input,frequency:"occasionally",dogName:" Pug ",contact:"phone",email:"",phone:"0900000000"},normalize),{frequency:"occasionally",dog_breed:"Mops",dog_name:"Pug",phone:"+421900000000"});
 for(const invalid of [{breed:" "},{breed:"x".repeat(101)},{dogName:"x".repeat(81)},{frequency:"often"},{email:"invalid"},{phone:"0900000000"},{email:""},{acknowledged:false},{contact:"phone"}])
   assert.throws(()=>miniDetails({...input,...invalid},normalize),/invalid_input/);
 assert.throws(()=>miniDetails({...input,contact:"phone",email:"",phone:"bad"},()=>{throw Error("phone_normalization");}),/invalid_input/);
});
test("Missing, oversized, repeated or expired/rejected proof never falsely succeeds; retry keeps exact v4 id",async()=>{
 const payloads=[];const submit=createMiniSubmission(async p=>{payloads.push(p);return payloads.length===1?{ok:false,error:"verification_required"}:{ok:true};},()=>id);
 assert.deepEqual(await submit(details,""),{ok:false,error:"verification_required"});
 assert.deepEqual(await submit(details,"x".repeat(2049)),{ok:false,error:"verification_required"});
 assert.equal(payloads.length,0);
 assert.deepEqual(await submit(details,"synthetic-expired"),{ok:false,error:"verification_required"});
 assert.deepEqual(await submit(details,"synthetic-expired"),{ok:false,error:"verification_required"});
 assert.deepEqual(await submit(details,"synthetic-fresh"),{ok:true});
 assert.equal(payloads.length,2);
 assert.equal(payloads[0].submission_id,id);assert.equal(payloads[1].submission_id,id);
 assert.deepEqual(await submit(details,"synthetic-next"),{ignored:true});
 assert.equal(payloads.length,2);
});
test("Concurrent submit causes exactly one request; transport failure does not mark success",async()=>{
 let release;let count=0;
 const submit=createMiniSubmission(async()=>{count++;await new Promise(r=>release=r);return {ok:true};},()=>id);
 const first=submit(details,"synthetic-first");
 assert.deepEqual(await submit(details,"synthetic-second"),{ignored:true});release();
 assert.deepEqual(await first,{ok:true});assert.equal(count,1);
 const failure=createMiniSubmission(async()=>{throw Error("offline");},()=>id);
 assert.deepEqual(await failure(details,"synthetic-failed"),{ok:false,error:"not_saved"});
});
test("Dedicated transport uses exact contract with injected synthetic requester; only HTTP200 {ok:true} is success",async()=>{
 const payload={...details,submission_id:id,turnstile_token:"synthetic-token"};
 const statuses=[[200,{ok:true},{ok:true}],[200,{ok:false},{ok:false,error:"not_saved"}],[200,{ok:true,other:true},{ok:false,error:"not_saved"}],[400,{ok:false,error:"invalid_input"},{ok:false,error:"invalid_input"}],[403,{ok:false,error:"verification_required"},{ok:false,error:"verification_required"}],[409,{ok:false,error:"submission_conflict"},{ok:false,error:"submission_conflict"}],[503,{ok:false,error:"not_available"},{ok:false,error:"not_available"}],[503,{ok:false,error:"verification_unavailable"},{ok:false,error:"verification_unavailable"}],[503,{ok:true},{ok:false,error:"not_saved"}]];
 for(const [status,body,expected] of statuses){
  const send=createMiniTransport("synthetic-public-key",async(url,request)=>{
    assert.equal(url,MINI_ENDPOINT);assert.equal(request.method,"POST");assert.equal(request.headers.Authorization,"Bearer synthetic-public-key");assert.deepEqual(JSON.parse(request.body),payload);
    return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
  });
  assert.deepEqual(await send(payload),expected);
 }
 assert.throws(()=>createMiniTransport("",async()=>assert.fail("no request")),/not_available/);
 const offline=createMiniTransport("synthetic-public-key",async()=>{throw Error("offline")});
 assert.deepEqual(await offline(payload),{ok:false,error:"not_saved"});
});

test("Mini v2 language + explicitly confirmed E.164 phone, email never requests SMS",()=>{
 const phone={...input,contact:"phone",email:"",phone:"0900000000"};
 for(const language of ["sk","en"]){
  assert.deepEqual(miniDetails(input,normalize,{language}),{...details,language});
  assert.throws(()=>miniDetails(phone,normalize,{language}),/phone_confirmation_required/);
  assert.throws(()=>miniDetails(phone,normalize,{language,confirmedPhone:"+421900000001"}),/phone_confirmation_required/);
  assert.deepEqual(miniDetails(phone,normalize,{language,confirmedPhone:normalize()}),{frequency:"regularly",dog_breed:"Mops",phone:normalize(),language,phone_confirmed:true});
  assert.throws(()=>miniDetails(phone,()=>"+1234567",{language,confirmedPhone:"+1234567"}),/invalid_input/);
 }
});
test("V2 exact SMS statuses are truthful and legacy success still works",async()=>{
 const payload={...details,language:"sk",submission_id:id,turnstile_token:"fixture"};
 for(const sms_status of ["pending","processing","sent","failed","not_queued","not_applicable"]){
  const send=createMiniTransport("synthetic-public-key",async()=>new Response(JSON.stringify({ok:true,sms_status}),{status:200}));
  assert.deepEqual(await send(payload),{ok:true,sms_status});
 }
 const bad=createMiniTransport("synthetic-public-key",async()=>new Response(JSON.stringify({ok:true,sms_status:"delivered"}),{status:200}));
 assert.deepEqual(await bad(payload),{ok:false,error:"not_saved"});
});
test("Ambiguous result freezes exact payload and UUID; fresh proof retries only identical data, terminal conflict never starts another ID",async()=>{
 let ids=0;const received=[];const results=[{ok:false,error:"not_saved"},{ok:false,error:"verification_required"},{ok:true,sms_status:"pending"}];
 const submit=createMiniSubmission(async p=>{received.push(p);return results.shift();},()=>{ids++;return id;});
 assert.deepEqual(await submit(details,"one"),{ok:false,error:"not_saved"});
 assert.deepEqual(await submit({...details,dog_breed:"Other"},"two"),{ok:false,error:"submission_pending"});
 assert.deepEqual(await submit(details,"three"),{ok:false,error:"verification_required"});
 assert.deepEqual(await submit({...details,email:"other@invalid.example"},"four"),{ok:false,error:"submission_pending"});
 assert.deepEqual(await submit(details,"five"),{ok:true,sms_status:"pending"});
 assert.equal(ids,1);assert.deepEqual(received.map(x=>x.submission_id),[id,id,id]);
 let conflictCalls=0;const conflict=createMiniSubmission(async()=>{conflictCalls++;return {ok:false,error:"submission_conflict"}},()=>id);
 assert.deepEqual(await conflict(details,"one"),{ok:false,error:"submission_conflict"});assert.deepEqual(await conflict({...details,dog_breed:"Other"},"two"),{ok:false,error:"submission_conflict"});assert.equal(conflictCalls,1);
});
