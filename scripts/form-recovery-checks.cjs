const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const source=fs.readFileSync('supabase/functions/web-form-submit/index.ts','utf8');
function boot({insertFail=false,recoveryFail=false,notifications=false,verificationRequired=false,verificationSecret=true,siteverify=()=>({success:true,hostname:"chvostikovo.sk",action:"web_lead"})}={}) {
  let handler, saved;
  const calls=[],stored=[],emails=[],conversions=[];
  const fetch=async(u,o={})=>{
    const url=String(u);
    calls.push([url,o]);
    if(url==='https://challenges.cloudflare.com/turnstile/v0/siteverify'){
      assert.equal(o.method,'POST');const body=new URLSearchParams(o.body);assert.equal(body.get('secret'),'synthetic-widget-secret');
      const output=siteverify(body.get('response'));
      if(output instanceof Error)throw output;
      return output instanceof Response?output:Response.json(output);
    }
    if(url.includes('/rpc/consume_request_limit_v336'))return Response.json(true);
    if(url.includes('/web_form_recoveries_v273')){
      if(o.method==='POST')stored.push(JSON.parse(o.body));
      return new Response(null,{status:recoveryFail?503:204});
    }
    if(url.includes('/web_form_submissions?')&&o.method==='PATCH'){
      const filters=new URL(url).searchParams;
      assert.deepEqual([...filters.keys()].sort(),['created_at','form_type','id','raw_payload->>_lead_details_edit_hash','raw_payload->>intro_visit_identity','select'].sort());
      if(saved&&filters.get('id')==='eq.123'&&filters.get('form_type')==='eq.lead'&&
        filters.get('raw_payload->>intro_visit_identity')==='eq.dog_name'&&
        filters.get('raw_payload->>_lead_details_edit_hash')==='eq.'+saved.raw_payload._lead_details_edit_hash){
        const values=JSON.parse(o.body);
        assert(Object.keys(values).every(key=>['dog_breed','dog_age_text'].includes(key)));
        Object.assign(saved,values);return Response.json([{id:123}]);
      }
      return Response.json([]);
    }
    if(url.includes('/web_form_submissions?'))return Response.json(saved&&url.includes(encodeURIComponent(saved.phone))?[{id:123}]:[]);
    if(url.endsWith('/web_form_submissions')){
      if(insertFail)return new Response('permission test',{status:403});
      saved=JSON.parse(o.body);
      return Response.json([{id:123}]);
    }
    if(url.includes('/rpc/get_web_form_sms_bridge_config'))return Response.json(null);
    if(url==='https://api.resend.com/emails'){
      emails.push(JSON.parse(o.body));
      return Response.json({id:'fixture'});
    }
    if(url.startsWith('https://graph.facebook.com/')){
      conversions.push(JSON.parse(o.body));
      return Response.json({events_received:1});
    }
    throw Error('Unexpected transport '+url);
  };
  const env={SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'test-key',PUBLIC_FORMS_TURNSTILE_REQUIRED:verificationRequired?'true':'false',...(verificationSecret?{MINI_TURNSTILE_SECRET:'synthetic-widget-secret'}:{})};
  if(notifications)Object.assign(env,{RESEND_API_KEY:'synthetic-resend',META_CAPI_ACCESS_TOKEN:'synthetic-meta'});
  const context={Deno:{serve:fn=>handler=fn,env:{get:k=>env[k]}},EdgeRuntime:{waitUntil:()=>{}},Request,Response,URL,URLSearchParams,Headers,crypto:globalThis.crypto,TextEncoder,AbortSignal,AbortController,setTimeout,clearTimeout,console:{log(){},warn(){},error(){}},fetch,exports:{}};
  // Exercise the actual deployed security helper with an affirmative synthetic
// RPC; never replace its production rate-limit checks just to make tests pass.
const securityModule={exports:{}};
const compilerOptions={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('supabase/functions/web-form-submit/security-v336.ts','utf8'),{compilerOptions}).outputText,{...context,exports:securityModule.exports});
const turnstileModule={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('supabase/functions/web-form-submit/turnstile-policy.ts','utf8'),{compilerOptions}).outputText,{...context,exports:turnstileModule.exports});
context.require=(specifier)=>{if(specifier==='./security-v336.ts')return securityModule.exports;if(specifier==='./turnstile-policy.ts')return turnstileModule.exports;throw Error('Unknown require '+specifier)};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions}).outputText,context);return {handler,calls,stored,emails,conversions,get saved(){return saved}}}
const lead={form_type:'lead',owner_name:'Synthetic Test',phone:'+421000000000',consent:true,form_attempt_id:'00000000-0000-4000-8000-000000000273',interest_reason:'Mám záujem o pravidelné návštevy',traffic_source:'qa'};
const anonymous = Object.fromEntries(Object.entries(lead).filter(([key]) => key !== 'owner_name'));
Object.assign(anonymous, {lead_variant:'intro_visit',dog_breed:'Labrador'});
const app={...lead,form_type:'application',dog_name:'Test Dog',dog_breed:'Labrador',dog_weight_kg:25,dog_sex:'Pes',dog_age_text:'2 roky',dog_neutered:'Nie',interest_reason:'Občas podľa potreby',dog_temperament:'Test temperament',dog_allergies:''};
async function post(b,p){const r=await b.handler(new Request('https://edge.test',{method:'POST',headers:{Origin:'https://chvostikovo.sk','Content-Type':'application/json'},body:JSON.stringify(p)}));return [r.status,await r.json()]}
(async()=>{
  // New protected contract: no contact/recovery/notification writes for missing,
  // expired, rejected, wrong-host/action or unavailable proof, even when the
  // legacy compatibility phase is enabled and a caller supplies bad proof.
  for(const [label,options,token,status] of [
    ['missing',{verificationRequired:true},undefined,403],['empty',{verificationRequired:true},'',403],
    ['malformed null',{verificationRequired:false},null,403],['legacy supplied invalid',{verificationRequired:false,siteverify:()=>({success:false})},'invalid',403],
    ['expired',{verificationRequired:true,siteverify:()=>({success:false,'error-codes':['timeout-or-duplicate']})},'expired',403],
    ['wrong host',{verificationRequired:true,siteverify:()=>({success:true,hostname:'other.invalid',action:'web_lead'})},'wrong-host',403],
    ['wrong action',{verificationRequired:true,siteverify:()=>({success:true,hostname:'chvostikovo.sk',action:'mini_survey'})},'wrong-action',403],
    ['provider unavailable',{verificationRequired:true,siteverify:()=>new Error('offline')},'offline',503],
    ['missing secret',{verificationRequired:true,verificationSecret:false},'secret-missing',503],
  ]){
    const b=boot({...options,notifications:true}),p={...lead,...(token===undefined?{}:{turnstile_token:token})};
    const [code,result]=await post(b,p);assert.equal(code,status,label);assert.equal(result.ok,false,label);
    assert.equal(b.stored.length,0,label);assert.equal(b.saved,undefined,label);assert.equal(b.emails.length,0,label);assert.equal(b.conversions.length,0,label);
  }
  for(const kind of ['lead','application']){
    const b=boot({verificationRequired:true,siteverify:()=>({success:true,hostname:'chvostikovo.sk',action:kind==='lead'?'web_lead':'web_application'})});
    const [code,result]=await post(b,{...(kind==='lead'?lead:app),turnstile_token:'valid-synthetic-'+kind});assert.equal(code,201,kind);assert.equal(result.ok,true,kind);
    assert.equal(b.stored.length,1,kind);assert.equal(b.saved.form_type,kind);assert(!JSON.stringify(b.saved).includes('valid-synthetic-'));assert(!JSON.stringify(b.stored).includes('valid-synthetic-'));assert(!('turnstile_token' in b.saved.raw_payload));
  }
  const strictRecovery=boot({verificationRequired:true});
  const recoveryRequest={action:'recover_contact',form_attempt_id:lead.form_attempt_id,form_type:'lead',owner_name:lead.owner_name,phone:lead.phone,consent:true};
  assert.equal((await post(strictRecovery,recoveryRequest))[0],403);assert.equal(strictRecovery.stored.length,0);assert.equal(strictRecovery.saved,undefined);
  assert.equal((await post(strictRecovery,{...recoveryRequest,dry_run:true}))[0],200);assert.equal(strictRecovery.stored.length,0);
  const compatible=boot();assert.equal((await post(compatible,lead))[0],201,'existing legacy compatibility');
  console.log('PASS actual Edge verification: required/optional phases, missing/rejected/expired/wrong-host/action/provider failures, no unauthorized recovery, valid lead/application, token never persisted');

// New applications never guess a frequency. Capture the exact handler's synthetic
// DB insert, recovery payload and notification; all network methods are mocks.
for (const dog_count of [1,2]) for(const interest_reason of ["",undefined,"Pravidelne – 1 až 2× týždenne","Pravidelne – 1× alebo viackrát týždenne","Občas podľa potreby","Jednorazové stráženie"]) {
  const expected=interest_reason??"";
  const second={dog_name:"Fixture Dog 2",dog_breed:"Labrador",dog_weight_kg:22,dog_sex:"female",dog_age_text:"3 roky",dog_neutered:"Nie",dog_temperament:"Fixture temperament",dog_allergies:""};
  const payload={...app,dog_count,interest_reason,...(dog_count===2?{dogs:[{},second]}:{})};
  const b=boot({notifications:true});
  assert.equal((await post(b,payload))[0],201);
  assert.equal(b.saved.interest_reason,expected);
  assert.equal(b.saved.raw_payload.dogs.length,dog_count);
  assert(b.saved.raw_payload.dogs.every(dog=>dog.interest_reason===expected));
  assert.equal(b.stored[0].interest_reason,expected);
  assert(b.stored[0].recovery_payload.dogs.every(dog=>dog.interest_reason===expected));
  assert.equal(b.emails[0].text.includes("Ako plánujete využívať škôlku?"),expected!=="");
  assert.equal(b.calls.filter(([u,o])=>u.endsWith("/web_form_submissions")&&o.method==="POST").length,1);
}
for(const dog_count of [1,2]) {
  const b=boot();assert.equal((await post(b,{...app,dog_count,interest_reason:"unknown"}))[0],400);assert.equal(b.calls.length,0);
}
for(const interest_reason of ["",undefined,"unknown"]){const b=boot();assert.equal((await post(b,{...lead,interest_reason}))[0],400);assert.equal(b.calls.length,0);}
// A named enquiry may now carry the actual breed in the same submission.
{
  const {dog_breed,...legacy}=anonymous;
  const named={...legacy,intro_visit_identity:'dog_name',dog_name:'Bodka',phone:'+421912345678'};
  const b=boot({notifications:true});
  assert.equal((await post(b,{...named,dog_breed:'Írsky vlkodav'}))[0],201);
  assert.equal(b.saved.dog_name,'Bodka');
  assert.equal(b.saved.dog_breed,'Írsky vlkodav');
  assert.equal(b.stored[0].recovery_payload.dog_breed,'Írsky vlkodav');
  assert.equal(b.stored[0].recovery_payload.dog_name,'Bodka');
  assert.match(b.emails[0].text,/Plemeno psíka: Írsky vlkodav/);
  const rescue=boot();
  assert.equal((await post(rescue,{...named,dog_breed:'Írsky vlkodav',action:'recover_contact'}))[0],202);
  assert.equal(rescue.stored[0].recovery_payload.dog_breed,'Írsky vlkodav');
  assert.equal((await post(boot(),named))[0],201);
  const oversize=boot();
  assert.equal((await post(oversize,{...named,dog_breed:'x'.repeat(81)}))[0],400);
  assert.equal(oversize.calls.length,0);
}
for(const payload of [lead,app,anonymous]){const b=boot(),[status,j]=await post(b,payload);assert.equal(status,201);assert.equal(j.submission_id,123);assert.match(j.phone_edit_token,/^[a-f0-9-]{36}\.[a-f0-9-]{36}$/);assert.equal(b.stored.length,1);assert.equal(b.stored[0].owner_name,payload.owner_name ?? null);assert(!JSON.stringify(b.stored[0]).includes('_phone_edit_hash'));assert(b.calls.findIndex(([u])=>u.includes('recoveries'))<b.calls.findIndex(([u,o])=>u.endsWith('web_form_submissions')&&o.method==='POST'))}
for(const payload of [lead,app,anonymous]){const b=boot({insertFail:true}),[status,j]=await post(b,payload);assert.equal(status,500);assert.equal(j.recovery_saved,true);assert.equal(b.stored[0].phone,payload.phone);assert.equal(b.stored[0].recovery_payload.form_type,payload.form_type);assert(b.calls.some(([u,o])=>u.includes('recoveries')&&o.method==='PATCH'));assert(!b.calls.some(([u])=>u.includes('resend')||u.includes('facebook')))}
{const b=boot({insertFail:true,recoveryFail:true}),[status,j]=await post(b,lead);assert.equal(status,500);assert.equal(j.recovery_saved,false)}
{const b=boot(),[status,j]=await post(b,{...lead,action:'recover_contact'});assert.equal(status,202);assert(j.recovery_saved);assert(!b.calls.some(([u,o])=>u.endsWith('web_form_submissions')&&o.method==='POST'))}
{const b=boot(),[status]=await post(b,{...lead,dry_run:true});assert.equal(status,200);assert.equal(b.calls.length,0)}
for (const bad of [{ dog_breed:' ' }, { phone:'+0123456789' }, { owner_name:'Synthetic' }, { cta_source:'home_faq_contact' }, { dog_sex:'male' }]) {
  const b=boot();
  assert.equal((await post(b,{...anonymous,...bad}))[0],400);
  assert.equal(b.calls.length,0,'rejected input must not write or notify');
}
{
  const b=boot();
  assert.equal((await post(b,{...anonymous,action:'recover_contact'}))[0],202);
  assert.equal(b.stored[0].owner_name,null);
  assert.equal(b.stored[0].recovery_payload.dog_breed,'Labrador');
  assert.equal(b.stored[0].recovery_payload.lead_variant,'intro_visit');
}
{
  const b=boot({notifications:true});
  const input={...anonymous, cta_source:'lead_landing_aria_chat_interest',
    traffic_source:'fixture',traffic_medium:'social',utm_campaign:'intro_visit',source_ref:'/psia-skolka-kosice/',
    marketing_consent:true,meta_event_id:'fixture-event',raw_payload:{'Šteniatko – vek':'4 mesiace','Šteniatko – besnota':'Áno'}};
  assert.equal((await post(b,input))[0],201);
  assert.equal(b.saved.owner_name,null);
  assert.equal(b.saved.dog_breed,'Labrador');
  assert.equal(b.saved.raw_payload.utm_campaign,'intro_visit');
  assert.equal(b.saved.raw_payload.raw_payload['Šteniatko – vek'],'4 mesiace');
  assert.equal(b.emails.length,1);
  assert.match(b.emails[0].text,/Plemeno psíka: Labrador/);
  assert.match(b.emails[0].text,/Šteniatko – vek: 4 mesiace/);
  assert.doesNotMatch(b.emails[0].text,/Meno majiteľa:/);
  assert.equal(b.conversions.length,1);
  assert.equal(b.conversions[0].data[0].event_id,'fixture-event');
  assert.equal(b.conversions[0].data[0].event_name,'Lead');
  assert.equal((await post(b,input))[0],429);
  assert.equal(b.emails.length,1);
  assert.equal(b.conversions.length,1);
  const denied=boot({notifications:true});
  assert.equal((await post(denied,{...input,marketing_consent:false}))[0],201);
  assert.equal(denied.emails.length,1);
  assert.equal(denied.conversions.length,0);
}
{
  const {dog_breed: omitted, ...visit}=anonymous;
  const named={...visit,intro_visit_identity:'dog_name',dog_name:'Bodka',phone:'+421912345678',marketing_consent:false,traffic_source:'fixture'};
  const b=boot({notifications:true});
  const [status,receipt]=await post(b,named);
  assert.equal(status,201);assert.equal(b.saved.dog_name,'Bodka');
  assert.equal(b.saved.owner_name,null);assert.equal(b.saved.dog_breed,undefined);
  assert.equal(b.stored[0].recovery_payload.dog_name,'Bodka');
  assert.equal(b.stored[0].recovery_payload.intro_visit_identity,'dog_name');
  assert.notEqual(receipt.phone_edit_token,receipt.details_edit_token);
  assert.doesNotMatch(JSON.stringify(b.saved),new RegExp(receipt.details_edit_token,'i'));
  const details={action:'supplement_intro_visit',submission_id:123,edit_token:receipt.details_edit_token,dog_breed:'Labrador',dog_age_text:'2 roky'};
  assert.equal((await post(b,{...details,submission_id:124}))[0],403);
  assert.equal((await post(b,{...details,edit_token:receipt.phone_edit_token}))[0],403);
  assert.equal((await post(b,details))[0],200);
  assert.equal(b.saved.dog_breed,'Labrador');assert.equal(b.saved.dog_age_text,'2 roky');
  assert.equal(b.calls.filter(([url,o])=>url.endsWith('/web_form_submissions')&&o.method==='POST').length,1);
  assert.equal(b.emails.length,1);assert.match(b.emails[0].text,/Bodka/);assert.equal(b.conversions.length,0);
  const owner=boot({notifications:true});
  assert.equal((await post(owner,{...named,owner_name:"Fixture Owner"}))[0],201);
  assert.equal(owner.saved.owner_name,"Fixture Owner");assert.equal(owner.saved.dog_name,"Bodka");
  assert.equal(owner.stored[0].owner_name,"Fixture Owner");
  assert.match(owner.emails[0].text,/Fixture Owner/);
  const recover=boot();
  assert.equal((await post(recover,{...named,owner_name:"Fixture Owner",action:"recover_contact"}))[0],202);
  assert.equal(recover.stored[0].owner_name,"Fixture Owner");assert.equal(recover.stored[0].recovery_payload.owner_name,"Fixture Owner");
  for(const bad of [{owner_name:"x".repeat(161)},{owner_name:"A\nB"}]){
    const rejected=boot();assert.equal((await post(rejected,{...named,...bad}))[0],400);assert(!rejected.calls.length);
  }
  for(const bad of [{dog_name:' '},{phone:'+42191234'},{dog_name:'x'.repeat(71)}]){
    const rejected=boot();assert.equal((await post(rejected,{...named,...bad}))[0],400);
    assert(!rejected.calls.length);
  }
}
console.log('PASS full Edge: lead+application tokens, recovery-before-insert, failed insert retains data without conversion/SMS, honest recovery failure, contact-only action and side-effect-free dry_run');
})().catch(e=>{console.error(e);process.exitCode=1});
