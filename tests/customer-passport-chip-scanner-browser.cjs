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
assert(source.includes("dogId!==state.data?.passport_vaccine_pilot_dog_id"));
const html='<!doctype html><meta charset=utf-8><title>Preukaz fixture</title><div id="fixture"></div><script src="/mount.js" type="module"></script>';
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
 const labels=control.locator("label[for=passportChipStickerFile]");assert.equal(await labels.count(),1);
 assert(await labels.isVisible());assert.equal(await upload.getAttribute('capture'),null);
 await upload.setInputFiles('tests/fixtures/chip-scanner-synthetic-v1.png');
 const review=page.locator('dialog[data-passport-chip-review]');await review.waitFor({timeout:20000});assert.equal(await field.inputValue(),'');assert.equal(await page.evaluate(()=>window.__calls.length),1);await review.getByRole('button',{name:'Použiť číslo'}).click();await note.getByText('Porovnajte číslo s nálepkou',{exact:false}).waitFor();assert.equal(await field.inputValue(),chip);
 await field.fill('');
 await upload.setInputFiles({name:'printed.svg',mimeType:'image/svg+xml',buffer:print});
 await review.waitFor({timeout:35000});assert.equal(await field.inputValue(),'');await review.getByRole('button',{name:'Použiť číslo'}).click();await note.getByText('Porovnajte číslo s nálepkou',{exact:false}).waitFor();assert.equal(await field.inputValue(),chip);
 await upload.setInputFiles({name:'empty.svg',mimeType:'image/svg+xml',buffer:blank});
 await note.getByText('Skúste ostrejšiu fotku',{exact:false}).waitFor({timeout:35000});assert.equal(await field.inputValue(),chip);
 assert.equal(await page.evaluate(()=>window.__calls.length),1,'Scan is not a write');
 assert.equal(await labels.isVisible(),false,'a scanned draft replaces camera with explicit Save');
 await page.getByRole('button',{name:'Uložiť číslo čipu'}).click();await note.getByText('Číslo čipu uložené.').waitFor();
 assert.equal(await page.evaluate(()=>window.__saved),chip);assert(await labels.isVisible());assert.deepEqual(denied,[]);
 console.log('PASS '+engine.name()+': lazy on-device barcode, OCR, empty photo, no upload, explicit save');
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
