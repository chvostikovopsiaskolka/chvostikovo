const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript");
const source=fs.readFileSync("src/lib/cookieless-interactions.ts","utf8");
const store=new Map(),calls=[];let fail=false;
const window={location:{href:""},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
const out={};
vm.runInNewContext(ts.transpile(source,{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}),{
 exports:out,window,URL,Set,require:()=>({createAriaChatAnalytics:()=>({}),hasAnalyticsConsent:()=>false}),
 fetch:async(_,init)=>{calls.push(JSON.parse(init.body));return {ok:!fail};}
});
(async()=>{
 const hit=async(path,key,id,lang)=>{window.location.href="https://chvostikovo.sk"+path;await out.trackPublicFaqOpen(key,id,lang);};
 for(const [path,key,id,lang,source] of [
 ["/","home",13,"sk","faq_home_13"],["/en/dog-daycare-kosice","home",13,"en","faq_home_13"],
 ["/psia-skolka-kosice/","lead","first-visit","sk","faq_lead_first-visit"],
 ["/psia-skolka-pre-steniatka/","puppy",2,"sk","puppy_landing_faq_2"],
 ["/en/puppy-daycare-kosice/","puppy",2,"en","puppy_landing_faq_2"],
 ]){
  const query="?utm_content=never_send_this&fbclid=never_send_this#sensitive";
  const length=calls.length;await hit(path+query,key,id,lang);await hit(path,key,id,lang);assert.equal(calls.length,length+1);
  assert.deepEqual(calls.at(-1),{path:path.endsWith("/")?path:path+"/",language:lang,event_name:"explore_daycare",event_source:source});
 }
 await hit("/test-aria/","lead","pricing","sk");await hit("/psia-skolka-kosice/?aria_qa=1","lead","pricing","sk");
 await hit("/?utm_source=qa","home",12,"sk");await hit("/","home",1,"sk");await hit("/","home","free text","sk");assert.equal(calls.length,5);
 fail=true;await hit("/","home",12,"sk");fail=false;await hit("/","home",12,"sk");await hit("/","home",12,"sk");assert.equal(calls.length,7);
 console.log("PASS exact route/language, approved topic IDs, QA/preview suppression, consent-independent minimal payload, dedup and retry; no network used");
})().catch(error=>{console.error(error);process.exitCode=1;});
