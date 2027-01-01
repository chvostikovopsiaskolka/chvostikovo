import assert from "node:assert/strict";
import { Window } from "happy-dom";
const dom=new Window({url:"http://127.0.0.1:4173/"});
for(const key of ["window","document","navigator","HTMLElement","HTMLInputElement","HTMLButtonElement","HTMLFormElement","DocumentFragment","Event","CustomEvent","MutationObserver","Node","NodeFilter","Element","FormData","getComputedStyle","requestAnimationFrame","cancelAnimationFrame","ResizeObserver"] as const){
 const value=key==="window"?dom:(dom as any)[key];
 Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:typeof value==="function"&&/^(getComputedStyle|requestAnimationFrame|cancelAnimationFrame)$/.test(key)?value.bind(dom):value});
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const React=await import("react");const {createRoot}=await import("react-dom/client");
const {MiniIntakeSection}=await import("../src/components/site/MiniIntakeSection");
const {createMiniTransport}=await import("../src/lib/mini-intake-contract");
const {useState}=React;
const settle=()=>new Promise(resolve=>setTimeout(resolve,35));
const container=dom.document.createElement("div");dom.document.body.append(container);
const root=createRoot(container as any);
const required=<T extends Element=HTMLElement>(selector:string):T=>{const el=container.querySelector(selector);assert.ok(el,selector);return el as unknown as T;};
const click=async(selector:string)=>React.act(async()=>{required<HTMLElement>(selector).click();await settle();});
const fire=()=>required<HTMLFormElement>("form").dispatchEvent(new dom.Event("submit",{bubbles:true,cancelable:true}) as unknown as Event);
const payloads:Record<string,unknown>[]=[];
let finish:(()=>void)|undefined;
const send=createMiniTransport("synthetic-public-key",async(_url,options)=>{
 const payload=JSON.parse(String(options?.body));payloads.push(payload);
 if(payload.turnstile_token==="synthetic-expired")return new Response(JSON.stringify({ok:false,error:"verification_required"}),{status:403});
 await new Promise<void>(resolve=>{finish=resolve;});
 return new Response(JSON.stringify({ok:true}),{status:200});
});
const Verification=({onToken}:{onToken:(value:string)=>void})=>{
 const [verified,setVerified]=useState(false);
 return <div data-mini-test-widget><button type="button" data-mini-proof="expired" onClick={()=>{setVerified(false);onToken("");}}>Expire</button>
 <button type="button" data-mini-proof="rejected" onClick={()=>{setVerified(true);onToken("synthetic-expired");}}>Rejected token</button>
 <button type="button" data-mini-proof="valid" onClick={()=>{setVerified(true);onToken("synthetic-valid");}}>Valid token</button><span>{verified?"Synthetic verification":"Unverified"}</span></div>;
};
try{
 // Default preview is never a live submission, even if a submit event is forced.
 await React.act(async()=>{root.render(<MiniIntakeSection/>);await settle();});
 await click("[data-mini-form] .mini-intake__choices button:first-child");
 assert.equal(required<HTMLButtonElement>(".mini-intake__submit").disabled,true);
 await React.act(async()=>{fire();await settle();});
 assert.equal(payloads.length,0);assert.equal(container.querySelector("[data-mini-result]"),null);
 for(const language of ["sk","en"] as const){
  payloads.length=0;finish=undefined;
  await React.act(async()=>{root.render(<MiniIntakeSection key={language} language={language} Verification={Verification} send={send}/>);await settle();});
  await click("[data-mini-form] .mini-intake__choices button:last-child");
  const dog=required<HTMLInputElement>('[name="dog_name"]'),breed=required<HTMLInputElement>('[name="dog_breed"]');
  assert.equal(dog.required,false);assert.equal(dog.maxLength,80);assert.equal(breed.required,true);assert.equal(breed.maxLength,100);
  if(language==="en")await click('[name="mini_contact_method"][value="phone"]');
  // Fill the native DOM as silent browser autofill would, not a second controlled draft.
  breed.value="Mops";dog.value="";required<HTMLInputElement>('input[type="checkbox"][required]').checked=true;
  const email=container.querySelector<HTMLInputElement>('[name="email"]'),phone=container.querySelector<HTMLInputElement>('[name="phone"]');
  assert.equal(Number(!!email)+Number(!!phone),1);
  if(email)email.value="example@invalid.example";else phone!.value="0900000000";
  await click('[data-mini-proof="valid"]');await click('[data-mini-proof="expired"]');
  assert.equal(required<HTMLButtonElement>(".mini-intake__submit").disabled,true);
  await React.act(async()=>{fire();await settle();});assert.equal(payloads.length,0);
  await click('[data-mini-proof="rejected"]');
  await React.act(async()=>{fire();await settle();});
  assert.equal(payloads.length,1);assert.equal(payloads[0].frequency,"occasionally");assert.equal(payloads[0].dog_breed,"Mops");
  assert.equal(Number(Boolean(payloads[0].email))+Number(Boolean(payloads[0].phone)),1);
  assert.equal(container.querySelector("[data-mini-result]"),null);required(".mini-intake__error");
  // A fresh widget, same actual details and UUID; no duplicate from rapid taps.
  breed.value="Mops";if(email)required<HTMLInputElement>('[name="email"]').value="example@invalid.example";else required<HTMLInputElement>('[name="phone"]').value="0900000000";
  required<HTMLInputElement>('input[type="checkbox"][required]').checked=true;
  await click('[data-mini-proof="valid"]');
  await React.act(async()=>{fire();fire();await settle();});
  assert.equal(payloads.length,2);assert.equal(payloads[0].submission_id,payloads[1].submission_id);assert.ok(finish);assert.equal(container.querySelector("[data-mini-result]"),null);
  await React.act(async()=>{finish!();await settle();});
  required("[data-mini-result]");assert.equal(container.querySelector("[data-mini-form]"),null);
 }
 console.log("PASS Mini real React DOM SK/EN preview, validation, expired/rejected proof, stable id, duplicate lock and confirmed mock response; not physical/browser layout");
}finally{await React.act(async()=>root.unmount());await dom.close();}
