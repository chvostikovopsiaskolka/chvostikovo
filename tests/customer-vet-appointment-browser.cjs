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


 const open=()=>page.locator('#bookingDockDogV485').click();
 await page.evaluate(id=>{state.session.user.id=id;state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;state.data.passport_vet_appointment_pilot=true;window.__appointmentCalls=[];window.__appointment=null;window.__calendarTestNowV442='2026-12-23T09:00:00+01:00';const original=window.fetch;
 window.fetch=async (url,opts={})=>{let p;try{p=JSON.parse(opts.body)}catch{};if(!p)return original(url,opts);
 if(p.action==='get_passport_vet')return new Response(JSON.stringify({data:window.__vetFixture===undefined?{name:'Synthetic clinic',address:'Fixture street',phone:'+421905000000'}:window.__vetFixture}));
 if(!p.action?.includes('vet_appointment_pilot'))return original(url,opts);
 window.__appointmentCalls.push(p);
 if(window.__appointmentFail)return new Response('{"error":"fixture failure"}',{status:503});
 if(p.action==='save_passport_vet_appointment_pilot'){window.__appointment={...p,clinic_name:'Synthetic clinic',status:'planned',revision:p.expected_revision+1};}
 if(p.action==='cancel_passport_vet_appointment_pilot'){window.__appointment={...window.__appointment,status:'cancelled',revision:p.expected_revision+1};}
 return new Response(JSON.stringify({data:{appointment:window.__appointment,writes_enabled:true,reminders_enabled:true}}));};renderAll();},preview);
 await page.waitForFunction(()=>window.customerBellinBookingPreview());
 await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2027-01-15';window.customerRefreshBellinAria();});
 const aria=page.locator('#bellaAriaDock');await aria.getByText('Chcete zavolať na recepciu a dohodnúť termín očkovania?').waitFor();
 assert.equal(await aria.getByRole('link',{name:'Zavolať na recepciu'}).getAttribute('href'),'tel:+421905000000');if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-vet-overview-prompt.png'});
 await aria.getByRole('button',{name:'Neskôr'}).click();await page.evaluate(()=>window.customerRefreshBellinAria());assert.equal(await aria.getByText('Chcete zavolať na recepciu a dohodnúť termín očkovania?').count(),0);
 await page.evaluate(()=>{window.__calendarTestNowV442='2027-01-08T09:00:00+01:00';window.customerRefreshBellinAria();});await aria.getByRole('link',{name:'Zavolať na recepciu'}).waitFor();
 await aria.getByRole('link',{name:'Zavolať na recepciu'}).evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));await aria.getByRole('link',{name:'Zavolať na recepciu'}).click();
 await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));});await aria.getByText('Podarilo sa vám dohodnúť termín?').waitFor();
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-23T09:00:00+01:00';});
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-vet-return.png'});
 await aria.getByRole('button',{name:'Zapísať termín'}).click();
 const card=page.locator('.vet-appointment-card');const add=card.getByRole('button',{name:'Pridať termín'});await add.waitFor();
 assert.equal(await page.evaluate(()=>window.__appointmentCalls[0].dog_id),1);
 const modal=page.locator('#vetAppointmentDialog');await modal.waitFor();assert.equal(await card.locator('.vet-appointment-heading').isVisible(),false);
 await modal.locator('#vetAppointmentDate').fill('2026-12-24');await modal.locator('#vetAppointmentTime').fill('14:30');if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-editor.png'});
 await page.evaluate(()=>window.__appointmentFail=true);await modal.getByRole('button',{name:'Uložiť termín'}).click();await modal.getByRole('status').getByText(/nepodarilo/).waitFor();
 assert.equal(await modal.isVisible(),true);assert.equal(await modal.locator('#vetAppointmentDate').inputValue(),'2026-12-24');
 await page.evaluate(()=>window.__appointmentFail=false);await modal.getByRole('button',{name:'Uložiť termín'}).click();await modal.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>(()=>{const saves=window.__appointmentCalls.filter(x=>x.action==='save_passport_vet_appointment_pilot');return saves[0].appointment_id===saves[1].appointment_id})()),true);
 assert.match(await card.innerText(),/14:30/);assert.match(await card.innerText(),/Synthetic clinic/);const success=page.locator('.vet-appointment-success');await success.waitFor();assert.equal(await success.getAttribute('data-bellin-cutout'),'valid');assert.equal(await success.locator('.bellin-state-icon').count(),1);
 const edit=card.getByRole('button',{name:'Upraviť',exact:true});const menu=page.locator('#vetAppointmentOptions');await edit.scrollIntoViewIfNeeded();const before=await card.boundingBox();await edit.click();await menu.waitFor();const bounds=await menu.boundingBox(),anchor=await edit.boundingBox();assert.ok(Math.abs(bounds.y-(anchor.y+anchor.height+3))<2);assert.equal((await card.boundingBox()).height,before.height);assert.ok(bounds.width>=44);assert.equal(await edit.getAttribute('aria-expanded'),'true');
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-appointment-menu-success.png'});
 await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});assert.equal(await edit.getAttribute('aria-expanded'),'false');await edit.focus();await page.keyboard.press('Enter');await menu.waitFor();assert.equal(await menu.getByRole('button',{name:'Zmeniť dátum/čas'}).evaluate(el=>document.activeElement===el),true);await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});assert.equal(await edit.evaluate(el=>document.activeElement===el),true);await edit.click();await page.mouse.click(10,10);await menu.waitFor({state:'hidden'});await edit.click();await menu.getByRole('button',{name:'Zmeniť dátum/čas'}).click();await modal.locator('#vetAppointmentTime').fill('15:00');await modal.getByRole('button',{name:'Uložiť termín'}).click();await modal.waitFor({state:'hidden'});assert.match(await card.innerText(),/15:00/);
 await page.locator('#customerPassportBackV500').click();await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-24T09:00:00+01:00';window.customerRefreshBellinAria();});await page.waitForTimeout(300);assert.equal(await aria.getByRole('link',{name:'Zavolať na recepciu'}).count(),0,'planned appointment suppresses new prompt');await open();await edit.waitFor();await edit.click();await menu.getByRole('button',{name:'Zrušiť termín'}).click();assert.match(await modal.innerText(),/iba vaša pripomienka/);await modal.getByRole('button',{name:'Zrušiť termín'}).click();await add.waitFor();assert.equal(await page.evaluate(()=>window.__appointment.status),'cancelled');
 await page.locator('#customerPassportBackV500').click();await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-25T09:00:00+01:00';window.__vetFixture=null;state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2027-01-20';window.customerRefreshBellinAria();});
 await aria.getByRole('button',{name:'Pridať veterinára'}).waitFor();assert.equal(await aria.locator('a[href^="tel:"]').count(),0);await aria.getByRole('button',{name:'Neskôr'}).click();
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-26T09:00:00+01:00';window.__vetFixture={name:'Synthetic clinic',address:'Fixture street',phone:''};state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2027-01-21';window.customerRefreshBellinAria();});
 await aria.getByRole('button',{name:'Overiť kontakt'}).waitFor();assert.equal(await aria.locator('a[href^="tel:"]').count(),0);await aria.getByRole('button',{name:'Neskôr'}).click();
 await page.evaluate(()=>{state.data.passport_vet_appointment_pilot=false;});await open();await page.waitForTimeout(500);assert.equal(await card.count(),0);
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS actual passport appointment card, save retry/edit/cancel/access gate',engine.name(),width);await context.close();
 }
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});