const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{JSDOM}=require('./shared-v244/node_modules/jsdom');
async function scenario(agent,iso,winter){
 const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://loading.fixture'}),w=dom.window;
 Object.defineProperty(w.navigator,'userAgent',{value:agent});let next=1,queue=new Map(),change;const reduced={matches:false,addEventListener:(type,fn)=>change=fn};
 w.matchMedia=()=>reduced;w.requestAnimationFrame=fn=>{const id=next++;queue.set(id,fn);return id};w.cancelAnimationFrame=id=>queue.delete(id);
 const advance=time=>{const tasks=[...queue.values()];queue.clear();tasks.forEach(fn=>fn(time))};
 const NativeDate=w.Date;w.Date=class extends NativeDate{constructor(){super(iso)}};
 new vm.Script(fs.readFileSync('loading-motion.js','utf8')).runInContext(dom.getInternalVMContext());
 assert.equal(w.document.documentElement.classList.contains('customer-boot-winter-v483'),winter,'hat uses Bratislava month independently of authentication');
 assert.equal(queue.size,0,'cold paw loader does not run the hidden legacy orbit');assert.equal(w.document.querySelectorAll('.customer-boot-paws-v474 svg').length,24);assert.equal(w.document.querySelectorAll('.customer-boot-shapes-v474').length,0,'No decorative skeleton in cold boot DOM');w.document.getElementById('loading').classList.add('in-app');await Promise.resolve();assert.equal(queue.size,1);
 try{
  const paw=w.document.querySelector('.concept-paw'),ring=w.document.querySelector('.concept-ring-arc'),loading=w.document.getElementById('loading');assert(paw);assert.equal(paw.querySelector('svg').getAttribute('viewBox'),'0 0 64 64');assert.equal(paw.querySelector('use').getAttribute('transform'),'translate(-1 2.5)');
  advance(16);assert.equal(paw.style.transform,'scale(1)');let values=[];
  for(let t=32;t<=2304;t+=16){advance(t);values.push(Number(paw.style.transform.match(/scale\((.+)\)/)[1]))}
  assert(Math.max(...values)>1.054&&Math.max(...values)<=1.055001);assert(values.at(-1)<1.002);assert(Number(ring.style.strokeDashoffset)<0);assert(!paw.style.transform.includes('translate'));
  reduced.matches=true;change();advance(2320);assert.equal(paw.style.transform,'scale(1)');
  loading.classList.add('hidden');await Promise.resolve();advance(2336);assert.equal(queue.size,0,'hidden loader stops animation frames');
  loading.classList.remove('hidden');await Promise.resolve();assert.equal(queue.size,1);advance(9000);assert.equal(paw.style.transform,'scale(1)');
  reduced.matches=false;change();advance(9016);assert(Number(paw.style.transform.match(/scale\((.+)\)/)[1])>=1);
 }finally{w.close()}
}
(async()=>{await scenario('Mozilla/5.0 (Linux; Android 14) Chrome/130','2026-11-30T23:00:00Z',true);await scenario('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15','2026-12-31T23:00:00Z',false);console.log('PASS loader frame lifecycle: smooth full breathing cycle, centred stable HTML box, arc motion, reduced-motion, hide/resume for iOS/Android user agents. Physical rendering unobserved.');})().catch(e=>{console.error(e);process.exitCode=1});

// Cached downloads still need decode; failures must never reveal only the hat.
async function coldPortraitReadiness(){
 for(const mode of ['cached','load','network-error','decode-error','no-decode']){
  const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://loading.fixture'}),w=dom.window;
  try{
   const group=w.document.querySelector('.customer-boot-aria-v482'),image=group.querySelector('img');
   let loaded=mode==='cached'||mode==='no-decode',finishDecode,decodeCalls=0;
   Object.defineProperty(image,'complete',{get:()=>loaded});Object.defineProperty(image,'naturalWidth',{get:()=>loaded?1024:0});
   image.decode=mode==='no-decode'?undefined:()=>{decodeCalls++;return new Promise((resolve,reject)=>finishDecode=()=>mode==='decode-error'?reject(new Error('synthetic decode failure')):resolve());};
   w.matchMedia=()=>({matches:true,addEventListener(){}});
   new vm.Script(fs.readFileSync('loading-motion.js','utf8')).runInContext(dom.getInternalVMContext());
   assert.equal(group.hasAttribute('data-portrait-ready'),mode==='no-decode');
   if(mode==='network-error')image.dispatchEvent(new w.Event('error'));
   else if(!loaded){loaded=true;image.dispatchEvent(new w.Event('load'));}
   if(finishDecode){assert(!group.hasAttribute('data-portrait-ready'),'load/complete cannot reveal before decode');finishDecode();await new Promise(setImmediate);}
   assert.equal(group.hasAttribute('data-portrait-ready'),!mode.endsWith('error'),mode);
   assert.equal(decodeCalls,mode==='network-error'||mode==='no-decode'?0:1,'at most one decode per cold portrait');
   const signup=w.document.querySelector('.signup-aria-welcome-v478');assert(!signup.hasAttribute('data-portrait-ready'),'registration is unaffected');
  }finally{w.close();}
 }
 console.log('PASS cold portrait cached/load readiness, decode/network failure, no-decode fallback; registration isolated');
}
coldPortraitReadiness().catch(e=>{console.error(e);process.exitCode=1;});
