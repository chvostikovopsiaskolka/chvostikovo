import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const edge = fs.readFileSync(new URL('../supabase/functions/website-landing-event/index.ts', import.meta.url), 'utf8');
const rangeStart=edge.indexOf('const ARIA_CREATIVE_LABELS');
const rangeEnd=edge.indexOf('Deno.serve',rangeStart);
assert(rangeStart>=0&&rangeEnd>rangeStart,'edge validation seam exists');
const tsConfig={compilerOptions:{target:ts.ScriptTarget.ES2022}};
const context=vm.createContext({});
const codec=vm.runInContext(ts.transpileModule(edge.slice(rangeStart,rangeEnd)+'\n({parseAriaEvent,encodeAriaObservation});',tsConfig).outputText,context);
const lib = fs.readFileSync(new URL('../src/lib/aria-chat-analytics.ts', import.meta.url), 'utf8');
const libContext=vm.createContext({exports:{}});
vm.runInContext(ts.transpileModule(lib,{compilerOptions:{...tsConfig.compilerOptions,module:ts.ModuleKind.CommonJS}}).outputText,libContext);
const {ariaSurface,createAriaChatAnalytics,ariaEventSource}=libContext.exports;
assert.equal(ariaSurface('/'),'home');
assert.equal(ariaSurface('/psia-skolka-kosice/'),'lead');
for(const p of ['/en/dog-daycare-kosice/','/test-aria/','/psia-skolka-pre-steniatka/','/strazenie-psov-kosice/'])assert.equal(ariaSurface(p),null);
let now=100;let uuid=0;
const session=createAriaChatAnalytics(()=>now,()=>`10000000-0000-4000-8000-${String(++uuid).padStart(12,'0')}`);
assert.equal(session.record('launcher_click'),undefined,'a launcher cannot exist without a conversation');
const open=session.record('open');const click=session.record('launcher_click');const q=session.record('question','vaccinations');
assert.equal(click.sequence,2);
assert.equal(click.chat_id,q.chat_id);
const payload=(event,surface,edition='guided_dec19')=>({aria:event,aria_environment:'production',aria_edition:edition,event_source:ariaEventSource(event.action,event.detail,surface)});
const origin='https://chvostikovo.sk';
const home=codec.parseAriaEvent(payload(q,'home'),'/',origin);
assert.match(codec.encodeAriaObservation(home),/^home_sk_aria_chat_v3\|p\|/);
const lead=codec.parseAriaEvent(payload(click,'lead'),'/psia-skolka-kosice/',origin);
assert.match(codec.encodeAriaObservation(lead),/^lead_landing_aria_chat_v3\|p\|/);
const legacy=codec.parseAriaEvent(payload(open,'lead',null),'/psia-skolka-kosice/',origin);
assert.match(codec.encodeAriaObservation(legacy),/^lead_landing_aria_chat_v2\|p\|/);
assert.equal(codec.parseAriaEvent(payload(click,'lead',null),'/psia-skolka-kosice/',origin),null);
assert.equal(codec.parseAriaEvent(payload(open,'home',null),'/',origin),null);
assert.equal(codec.parseAriaEvent(payload(click,'lead'),'/',origin),null);
assert.equal(codec.parseAriaEvent(payload(click,'home'),'/test-aria/',origin),null);
assert.equal(codec.parseAriaEvent(payload(q,'home','unknown'),'/',origin),null);
const untrusted=payload({...q,message:'invalid extra field'},'home');
assert.equal(codec.parseAriaEvent(untrusted,'/',origin),null);
assert.equal(codec.parseAriaEvent(payload({...q,action:'auto_question'},'home'),'/',origin),null);
assert.equal(codec.parseAriaEvent({...payload(q,'home'),meta_click_hash:'not_allowed'},'/',origin),null);
const qa=codec.parseAriaEvent({...payload(open,'home'),aria_environment:'qa'},'/',origin);
assert.match(codec.encodeAriaObservation(qa),/^home_sk_aria_chat_v3\|q\|/);
assert.equal(session.record('leave').action,'leave');
assert.equal(session.record('resume').action,'resume');
assert.equal(session.record('close').action,'close');
assert.equal(session.record('question','day'),undefined,'closed chat cannot acquire a later question');
now+=31*60*1000;
assert.notEqual(session.record('open').chat_id,open.chat_id);
const transport=fs.readFileSync(new URL('../src/lib/cookieless-interactions.ts',import.meta.url),'utf8');
assert.match(transport,/surface === "home" && !hasAnalyticsConsent\(\)/);
assert.match(transport,/"play-rest"\]\.includes\(String\(question\)\)/);
assert.match(edge,/aria\.surface === "lead" && input\.has_fbclid === true/);
console.log('PASS isolated Aria codec: exact routes, Lead backwards compatibility, manual launcher, consent boundary, no free text, QA mode, campaign FAQ');

// Full handler in a VM. The only reachable persistence is this in-memory stub.
const writes=[];
let handler;
const edgeRun=vm.createContext({
  Deno:{env:{get:key=>key==='SUPABASE_URL'?'https://private-fixture.invalid':key==='SUPABASE_SERVICE_ROLE_KEY'?'test-only':''},serve:fn=>{handler=fn;}},
  Request,Response,URL,console,
  fetch:async (url,options)=>{
    assert.equal(url,'https://private-fixture.invalid/rest/v1/website_interaction_events');
    assert.equal(options.method,'POST');
    writes.push(JSON.parse(options.body));
    return new Response(null,{status:201});
  },
});
vm.runInContext(ts.transpileModule(edge,tsConfig).outputText,edgeRun);
const request=(data)=>handler(new Request('https://edge-fixture.invalid',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)}));
const submitted=(event,surface,edition)=>({...payload(event,surface,edition),event_name:'aria_chat_event',path:surface==='home'?'/':'/psia-skolka-kosice/'});
assert.equal((await request({...submitted(q,'home'),utm_campaign:'lead_web',utm_content:'aria_visual',has_fbclid:true})).status,201);
assert.equal((await request(submitted(click,'lead'))).status,201);
assert.equal((await request(submitted(open,'lead',null))).status,201);
assert.equal((await request({...submitted(q,'home'),path:'/psia-skolka-pre-steniatka/'})).status,400);
assert.equal((await request({event_name:'explore_daycare',event_source:'faq_lead_play-rest',path:'/psia-skolka-kosice/',language:'sk'})).status,201);
assert.equal(writes.length,4);
assert.deepEqual(writes.map(r=>r.path),['/','/psia-skolka-kosice/','/psia-skolka-kosice/','/psia-skolka-kosice/']);
assert.equal(writes[0].has_fbclid,false);
assert.equal(writes[0].utm_campaign,undefined);
assert.equal(writes[0].utm_content,undefined);
assert.equal(writes[0].referrer_host,undefined);
assert.match(writes[1].event_source,/^lead_landing_aria_chat_v3\|/);
assert.match(writes[2].event_source,/^lead_landing_aria_chat_v2\|/);
assert.equal(writes[3].event_source,'faq_lead_play-rest');
console.log('PASS full Edge handler through scoped write stub (no network)');
