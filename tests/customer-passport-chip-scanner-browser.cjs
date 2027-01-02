const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const fs=require('node:fs/promises'),fsSync=require('node:fs');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const headers=require('../vercel.json').headers;
const csp=source=>headers.find(x=>x.source===source)?.headers.find(x=>x.key==='Content-Security-Policy')?.value;
const worker='/vendor/chip-scanner-v1/ocr/worker.min.js';
assert.match(csp('/'),/script-src 'self';/);assert.match(csp('/index.html'),/script-src 'self';/);
assert.match(csp(worker),/script-src 'self' 'wasm-unsafe-eval'; connect-src 'self';/);
const source=fsSync.readFileSync('customer-design.js','utf8');
assert(source.includes("scan:async photo=>(await import('/vendor/chip-scanner-v1/scanner.js')).scanChipPhoto(photo)"));
assert(source.includes("dogId!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id"));
assert(source.includes("id===passportDogV500()?.id"),'scanner stays bound to the selected dog');
const html='<!doctype html><meta charset=utf-8><title>Preukaz fixture</title><link rel="stylesheet" href="/passport-extras-bella-v1.css"><div id="fixture"></div><script src="/mount.js" type="module"></script>';
const setup=`
import {mountPassportExtras} from "/passport-extras-bella-v1.mjs";
const scan=async photo=>(await import("/vendor/chip-scanner-v1/scanner.js")).scanChipPhoto(photo);
window.__calls=[];window.dog=1;window.__saved=null;
mountPassportExtras({root:document.querySelector("#fixture"),dogId:1,isCurrent:id=>id===window.dog,scan,inlineChip:true,request:async cmd=>{
 window.__calls.push(cmd);if(cmd.action==="save_passport_chip_pilot")window.__saved=cmd.chip_number;
 return {data:{chip_number:window.__saved,prevention:[],writes_enabled:true}};
}});
`;
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  if(req.method!=='GET')return res.writeHead(405).end();
  if(u.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':csp('/')}).end(html);
  if(u.pathname==='/mount.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(setup);
  if(u.pathname==='/passport-extras-bella-v1.css')return res.writeHead(200,{'Content-Type':'text/css'}).end(await fs.readFile('passport-extras-bella-v1.css'));
  if(!['/passport-extras-bella-v1.mjs'].includes(u.pathname)&&!/^\/vendor\/chip-scanner-v1\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/.test(u.pathname))return res.writeHead(404).end();
  const file=path.resolve('.'+u.pathname);
  if(!file.startsWith(process.cwd()+path.sep))return res.writeHead(404).end();
  try{
    const body=await fs.readFile(file),type=/\.m?js$/.test(u.pathname)?'text/javascript':'application/octet-stream';
    res.writeHead(200,{'Content-Type':type,...(u.pathname===worker?{'Content-Security-Policy':csp(worker)}:{}),'X-Content-Type-Options':'nosniff'}).end(body);
  }catch{res.writeHead(404).end()}
});
const chip='000010000123456';
const print=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="250"><rect width="100%" height="100%" fill="white"/><text x="60" y="130" font-family="monospace" font-size="52">'+chip+'</text></svg>');
const blank=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="100%" height="100%" fill="white"/></svg>');
(async()=>{let b;try{
 const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 b=await engine.launch();const denied=[], observed=[];
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await c.route('**/*',r=>{const x=r.request();observed.push(new URL(x.url()).pathname);if(new URL(x.url()).origin!==origin||x.method()!=='GET'){denied.push(x.method());return r.abort()}return r.continue()});
 const page=await c.newPage();await page.goto(origin);
 const control=page.locator('[data-passport-chip-extras]'),field=control.locator('input:not([type=file])'),upload=control.locator('input[type=file]'),note=control.locator('p[role=status]');
 await field.waitFor();assert(!observed.some(x=>x.endsWith('/scanner.js')));
 const labels=control.locator('button.passport-chip-scan-trigger');assert.equal(await labels.count(),1);
 assert(await labels.isVisible());assert.equal(await upload.count(),0,'no gallery/file picker');
 // Only replace the media device and its decoded video frame. The actual
 // capture, barcode library, OCR worker and save confirmation run locally.
 await page.evaluate(()=>{
   window.starts=0;window.stops=0;
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async opts=>{
     if(opts.video.facingMode.ideal!=='environment'||opts.audio!==false)throw Error('non rear-camera request');
     if(window.deny)throw Error('denied');window.starts++;
     const track=new EventTarget();track.stop=()=>window.stops++;track.getCapabilities=()=>({torch:!!window.flash});
     track.applyConstraints=async opts=>window.torch=opts.advanced[0].torch;
     return {getTracks:()=>[track],getVideoTracks:()=>[track]};
   }}});
   const proto=HTMLVideoElement.prototype;
   Object.defineProperty(proto,'srcObject',{writable:true});
   Object.defineProperty(proto,'videoWidth',{get:()=>1440});
   Object.defineProperty(proto,'videoHeight',{get:()=>800});
   proto.play=async()=>{if(window.starts===1)await new Promise(resolve=>window.releaseChipPreview=resolve);};
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
     if(img.tagName==='VIDEO')return draw.call(this,window.frame,0,0,this.canvas.width,this.canvas.height);
     return draw.call(this,img,...args);
   };
 });
 const review=page.locator('dialog[data-passport-chip-review]');
 const assertScannerLayout=async(centered)=>{const a=await review.evaluate(d=>{const r=e=>e.getBoundingClientRect(),head=r(d.querySelector('header')),frame=r(d.querySelector('[data-chip-review-image]')),target=d.querySelector('[data-chip-target]'),controls=r(d.querySelector('[data-chip-review-controls]'));return {center:target?(r(target).top+r(target).bottom)/2:null,frameTop:frame.top,frameBottom:frame.bottom,headerBottom:head.bottom,controlsTop:controls.top,controlsBottom:controls.bottom,height:innerHeight,client:d.clientHeight,scroll:d.scrollHeight}});assert(a.frameTop>=a.headerBottom-1&&a.controlsTop>=a.frameBottom-1&&a.controlsBottom<=a.height+1&&a.scroll<=a.client+1,JSON.stringify(a));if(centered)assert(Math.abs(a.center-a.height/2)<=1,JSON.stringify(a));
 const actions=await review.evaluate(d=>{const left=d.querySelector('[data-chip-manual-action]'),right=d.querySelector('[data-chip-capture-action]');if(!left||!right||!left.offsetHeight||!right.offsetHeight)return null;const a=left.getBoundingClientRect(),b=right.getBoundingClientRect(),outer=d.getBoundingClientRect();return {left:a.left,right:a.right,top:a.top,h:a.height,cLeft:b.left,cRight:b.right,cTop:b.top,cH:b.height,outerLeft:outer.left,outerRight:outer.right,background:getComputedStyle(left).backgroundColor,primary:getComputedStyle(right).backgroundColor};});if(actions)assert(Math.abs(actions.top-actions.cTop)<=1&&actions.right<=actions.cLeft+1&&actions.h>=44&&actions.cH>=44&&actions.left>=actions.outerLeft-1&&actions.cRight<=actions.outerRight+1&&actions.background==='rgba(0, 0, 0, 0)'&&actions.primary!==actions.background,JSON.stringify(actions));};
 const shoot=async(bytes,type)=>{
   await page.evaluate(async src=>{window.frame=new Image();window.frame.src=src;await window.frame.decode();},'data:image/'+type+';base64,'+bytes.toString('base64'));
   if(!await review.isVisible())await labels.click();
   await review.getByRole('button',{name:'Naskenovať údaje'}).click();
 };
 assert.equal(await page.evaluate(()=>window.starts),0);
 const torch=review.locator('button[aria-label="Svetlo"]');
 await labels.click();assert.equal(await torch.count(),1);assert(!await torch.isVisible());
 await page.waitForFunction(()=>typeof window.releaseChipPreview==='function');
 const previewBox=()=>review.locator('[data-chip-review-image]').evaluate(e=>{const r=e.getBoundingClientRect(),v=e.querySelector('video'),s=getComputedStyle(v);return {rect:[r.x,r.y,r.width,r.height],background:getComputedStyle(e).backgroundColor,opacity:s.opacity,fit:s.objectFit}});
 const starting=await previewBox();assert.equal(starting.background,'rgb(8, 8, 8)');assert.equal(starting.opacity,'0');
 await page.evaluate(()=>window.releaseChipPreview());
 assert.equal(await torch.locator('svg[aria-hidden="true"] path').count(),1);
 await review.getByRole('button',{name:'Naskenovať údaje'}).waitFor();await assertScannerLayout(true);const ready=await previewBox();assert.deepEqual(ready.rect,starting.rect);assert.equal(ready.opacity,'1');assert.equal(ready.fit,'cover');assert.equal(await review.locator('[data-chip-manual-action]').evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');await page.setViewportSize({width:320,height:568});await assertScannerLayout(false);await page.setViewportSize({width:390,height:844});await assertScannerLayout(true);
 await shoot(await fs.readFile('tests/fixtures/chip-scanner-synthetic-v1.png'),'png');
 await review.getByText('Rozpoznané číslo').waitFor({timeout:20000});assert.equal(await field.inputValue(),'');await assertScannerLayout(false);assert(await review.locator('video').isHidden());assert(await review.locator('[data-chip-target]').isHidden());assert.equal(await review.locator('[data-chip-manual-action]').evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');
 assert.equal((await review.locator('strong').innerText()).replace(/\s/g,''),chip);
 await review.getByRole('button',{name:'Zavrieť skenovanie'}).click();assert.equal(await field.inputValue(),'');
 await page.evaluate(()=>window.flash=true);
 await labels.click();
 const lightSwitch=review.getByRole('button',{name:'Svetlo',exact:true});
 await lightSwitch.waitFor();assert.equal(await lightSwitch.getAttribute('aria-pressed'),'false');
 for(const active of [true,false]){
   await lightSwitch.click();assert.equal(await page.evaluate(()=>window.torch),active);
   assert.equal(await lightSwitch.getAttribute('aria-pressed'),String(active));
 }
 await shoot(print,'svg+xml');
 await review.getByText('Rozpoznané číslo').waitFor({timeout:35000});assert.equal(await field.inputValue(),'');
 await review.getByRole('button',{name:'Použiť číslo'}).click();assert.equal(await field.inputValue(),chip);assert.equal(await field.evaluate(e=>document.activeElement===e),false);assert(await control.locator('[data-chip-save]').isVisible());
 await shoot(blank,'svg+xml');
 await review.getByText('Číslo je nečitateľné',{exact:false}).waitFor({timeout:35000});assert.equal(await field.inputValue(),chip);
 await review.getByText('Skenovať znova').click();await review.getByText('Naskenovať údaje').waitFor();
 await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide')));assert(!await review.isVisible());
 await labels.click();await review.getByText('Naskenovať údaje').waitFor();
 await page.evaluate(()=>window.dog=2);await review.waitFor({state:'detached'});
 assert(await page.evaluate(()=>window.starts===window.stops&&window.starts===5));
 await page.evaluate(()=>{window.dog=1;window.deny=true;});
 await labels.click();await review.getByText('Kamera nie je dostupná.',{exact:false}).waitFor();
 await review.getByText('Zadať číslo ručne').click();assert.equal(await field.inputValue(),chip);
 assert.equal(await page.evaluate(()=>window.__calls.length),1,'Scan is not a write');
 assert(await labels.isVisible(),'explicit Save and rescan are separate');
 await page.getByRole('button',{name:'Uložiť číslo čipu'}).click();await note.getByText('Číslo čipu uložené.').waitFor();
 assert.equal(await page.evaluate(()=>window.__saved),chip);assert(await labels.isVisible());assert.deepEqual(denied,[]);
 console.log('PASS '+engine.name()+': lazy on-device barcode, OCR, empty photo, no upload, explicit save');
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
