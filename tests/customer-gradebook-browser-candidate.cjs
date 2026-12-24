const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const pilot='synthetic-bella-owner',preview='synthetic-overview-owner',ordinary='synthetic-browser';
const hash=createHash('sha256').update(pilot).digest('hex');
const design=fs.readFileSync('customer-design.js','utf8');
assert.match(design,/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/);
assert.match(design,/BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''/,'no assistant account assigned in production');
const syntheticDesign=design.replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+createHash('sha256').update(preview).digest('hex')+"'").replace("BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''","BELLA_ASSISTANT_ACCOUNT_SHA256_V457='"+hash+"'");
(async()=>{
 let browser;try{
 browser=await engine.launch(engine===webkit?{headless:true,executablePath:process.env.WEBKIT_PATH||undefined}:{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const dogs of [2])for(const width of [320,390]){
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(page.url().split('?').at(-1).slice(0,40)+' '+e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png')){
   const actual=process.env.BELLA_APPROVED_PHOTO&&new URL(route.request().url()).searchParams.get('friend')!=='1';
   return route.fulfill({body:fs.readFileSync(actual?process.env.BELLA_APPROVED_PHOTO:'bella-pilot-v450.webp'),contentType:actual?'image/jpeg':'image/webp'});
 }
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),...(url.pathname==='/'?{headers:{'Content-Security-Policy':require(path.join(process.cwd(),'vercel.json')).headers.find(entry=>entry.source!=='/version.json'&&entry.headers?.some(h=>h.key==='Content-Security-Policy')).headers.find(h=>h.key==='Content-Security-Policy').value}}:{}),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.__assignedRun=window.runCustomerOnboardingV75;window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);



 assert.equal(await page.locator('#navGradebook').isVisible(),false);
 await page.evaluate(id=>{state.session.user.id=id;state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;state.data.gradebook_pilot=true;state.data.gradebook_badge=2;state.data.notifications=[{id:77,notification_type:"gradebook_entry",entity_id:42,read_at:null,created_at:"2026-12-24T10:00:00Z"}];window.__gradebookCalls=[];window.__gradebookFail=false;window.__gradebookDelay=false;const original=window.fetch;
 window.fetch=async (url,opts={})=>{let p;try{p=JSON.parse(opts.body)}catch{};if(p?.action==='mark_gradebook_read'){window.__gradebookCalls.push(p);return new Response(JSON.stringify({data:{badge:0}}));}if(!p||p.action!=='get_gradebook_pilot')return original(url,opts);
 window.__gradebookCalls.push(p);if(window.__gradebookDelay)await new Promise(r=>setTimeout(r,350));if(window.__gradebookFail)return new Response('{"error":"fixture failure"}',{status:503});
 return new Response(JSON.stringify({data:{entries:[{date:'2026-12-24',visit_id:42,revision:2,marks:{civics:{mark:'pig',note:'Synthetic comment'}},note:'Synthetic note',day_bee:false}]}}));};renderAll();},preview);
 await page.waitForFunction(()=>window.customerBellinBookingPreview());await page.locator('#navGradebook').waitFor();assert.equal(await page.locator('#gradebookBadgeV1').innerText(),'2');
 const nav=page.locator('.bottom-nav'),grade=page.locator('#navGradebook'),before=await nav.boundingBox();const buttons=await nav.locator('button:visible').count();
 assert.ok(buttons>=5);assert.ok((await grade.boundingBox()).height>=44);
 await grade.click();await page.getByText('Synthetic note',{exact:true}).waitFor();await page.locator('#gradebookBadgeV1').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__gradebookCalls.some(c=>c.action==='mark_gradebook_read'&&c.visit_ids[0]===42)),true);assert.equal(await page.locator('#bookingTab').isVisible(),false);assert.equal(await page.locator('#gradebookTab').isVisible(),true);assert.equal(await grade.getAttribute('aria-current'),'page');assert.equal(await grade.locator('xpath=..').locator('button[aria-current=page]').count(),1);await page.locator('.gradebook-count-v1 img').evaluateAll(async imgs=>{if(imgs.length!==1)throw Error('missing approved pig');await Promise.all(imgs.map(img=>img.decode()));});const colors=await page.evaluate(()=>[getComputedStyle(document.getElementById('navBooking')).backgroundColor,getComputedStyle(document.getElementById('navGradebook')).backgroundColor]);assert.notEqual(colors[0],colors[1],'only gradebook has selected dock background');assert.equal(await page.locator('#navBooking').getAttribute('aria-current'),null);
 const after=await nav.boundingBox();assert.ok(Math.abs(before.y-after.y)<2&&Math.abs(before.height-after.height)<2);assert.equal(await page.evaluate(()=>window.__gradebookCalls[0].dog_id),1);
 await page.locator('#gb-tab-report').click();await page.getByText('Málo pozorovaní',{exact:true}).waitFor();await page.locator('#navBooking').click();assert.equal(await page.locator('#gradebookTab').isVisible(),false);assert.equal(await page.locator('#gradebookViewV1').innerText(),'');
 await page.evaluate(()=>window.__gradebookFail=true);await grade.click();await page.getByText('Žiacku knižku sa nepodarilo načítať.',{exact:true}).waitFor();await page.evaluate(()=>window.__gradebookFail=false);await page.getByRole('button',{name:'Skúsiť znova'}).click();await page.getByText('Synthetic note',{exact:true}).waitFor();await page.locator('#navBooking').click();
 await page.evaluate(()=>window.__gradebookDelay=true);await grade.click();await page.evaluate(()=>{state.selectedDogId=2;renderDog();});await page.waitForTimeout(500);
 assert.equal(await grade.isVisible(),false);assert.equal(await page.locator('#gradebookViewV1').innerText(),'');assert.equal(await page.locator('#gradebookTab').isVisible(),false);
 await page.evaluate(()=>{state.selectedDogId=1;state.data.gradebook_pilot=true;renderDog();});await grade.waitFor();await grade.click();await page.getByText('Synthetic note',{exact:true}).waitFor();await page.evaluate(()=>{state.data.gradebook_pilot=false;renderDog();});assert.equal(await grade.isVisible(),false);assert.equal(await page.locator('#gradebookViewV1').innerText(),'');

 await page.evaluate(id=>{state.data.gradebook_pilot=true;state.data.gradebook_badge=2;state.data.notifications=[{id:77,notification_type:'gradebook_entry',entity_id:42,read_at:null,created_at:'2026-12-24T10:00:00Z'}];history.replaceState(null,'','/?open=gradebook&visit=42&recipient='+id);renderDog();window.dispatchEvent(new Event('pageshow'));},preview);
 await page.getByText('Synthetic note',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>location.search),'');await page.locator('#navBooking').click();
 await page.evaluate(()=>{history.replaceState(null,'','/?open=gradebook&visit=42&recipient=other-account');window.dispatchEvent(new Event('pageshow'));});await page.waitForTimeout(100);assert.equal(await page.locator('#gradebookTab').isVisible(),false);assert.equal(await page.evaluate(()=>location.search),'');

 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS actual PWA pilot nav and content, gated scope, mobile geometry, retry, tab switch and stale response disposal',engine.name(),width);await context.close();
 }
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
