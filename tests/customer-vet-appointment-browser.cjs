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
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[],mapRequests=[];let rangeMode='slow',headerRelease;
 const mapArchive=fs.readFileSync('vendor/vet-map-v1/kosice-okolie-20261220.pmtiles');
 page.on('pageerror',e=>errors.push(page.url().split('?').at(-1).slice(0,40)+' '+e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname.startsWith('/vendor/vet-map-v1/')){
   const request=route.request(),range=request.headers()['range'];mapRequests.push({path:url.pathname,range});
   if(url.pathname.endsWith('.pmtiles')){
     assert.equal(request.headers()['authorization'],undefined);assert.equal(request.headers()['cookie'],undefined);
     const m=/^bytes=(\d+)-(\d+)$/.exec(range||'');if(!m)return route.abort();const start=Number(m[1]),end=Number(m[2]);
     if(rangeMode==='slow'&&start===0){await new Promise(resolve=>headerRelease=resolve);}
     if(rangeMode==='fail')return route.fulfill({status:200,body:'not a range',contentType:'application/octet-stream'});
     return route.fulfill({status:206,headers:{'content-range':`bytes ${start}-${end}/${mapArchive.length}`,'accept-ranges':'bytes'},body:mapArchive.subarray(start,end+1),contentType:'application/octet-stream'});
   }
   if(fs.existsSync(f))return route.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.css')?'text/css':'text/javascript'});
 }
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png')){
   const actual=process.env.BELLA_APPROVED_PHOTO&&new URL(route.request().url()).searchParams.get('friend')!=='1';
   return route.fulfill({body:fs.readFileSync(actual?process.env.BELLA_APPROVED_PHOTO:'bella-pilot-v450.webp'),contentType:actual?'image/jpeg':'image/webp'});
 }
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),...(url.pathname==='/'?{headers:{'Content-Security-Policy':require(path.join(process.cwd(),'vercel.json')).headers.find(entry=>entry.source!=='/version.json'&&entry.headers?.some(h=>h.key==='Content-Security-Policy')).headers.find(h=>h.key==='Content-Security-Policy').value}}:{}),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];const nativeFetch=window.fetch.bind(window);window.fetch=async(url,opts={})=>{if(String(url).includes('/vendor/vet-map-v1/'))return nativeFetch(url,opts);window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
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
 await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));});await aria.getByText('Podarilo sa vám dohodnúť termín?').waitFor();const retRecord=await aria.getByRole('button',{name:'Zapísať termín'}).boundingBox(),retLater=await aria.getByRole('button',{name:'Neskôr'}).boundingBox();assert.ok(Math.abs(retRecord.y-retLater.y)<2);assert.ok(retRecord.height>=44&&retLater.height>=44&&retLater.x>=retRecord.x+retRecord.width);
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-23T09:00:00+01:00';});
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-vet-return.png'});
 await aria.getByRole('button',{name:'Zapísať termín'}).click();
 const card=page.locator('.vet-appointment-card');const add=card.getByRole('button',{name:'Pridať termín'});await add.waitFor();assert.equal(await card.getByText('Chystáte sa na veterinu?').isVisible(),true);assert.equal(await card.getByText('Zapíšte si termín, aby ste nezabudli.').isVisible(),true);
 assert.equal(await page.evaluate(()=>window.__appointmentCalls[0].dog_id),1);
 const modal=page.locator('#vetAppointmentDialog');await modal.waitFor();assert.equal(await modal.locator('form').evaluate(el=>el.firstElementChild.classList.contains('vet-appointment-note')),true);
 const nativeGeometry=()=>modal.evaluate(el=>{const bounds=el.getBoundingClientRect(),fields=el.querySelector('.vet-appointment-fields'),date=el.querySelector('#vetAppointmentDate'),time=el.querySelector('#vetAppointmentTime'),d=date.getBoundingClientRect(),t=time.getBoundingClientRect(),title=el.querySelector('h2');return {contained:d.left>=bounds.left&&t.right<=bounds.right&&d.right+4<=t.left,aligned:Math.abs(d.top-t.top)<1&&Math.abs(d.height-t.height)<1&&d.height>=44,fieldFits:fields.scrollWidth<=fields.clientWidth+1,dialogFits:el.scrollWidth<=el.clientWidth+1,empty:[date,time].map(i=>({type:i.getAttribute('type'),empty:i.closest('.vet-appointment-native-control').hasAttribute('data-empty'),description:!!document.getElementById(i.getAttribute('aria-describedby')),hint:getComputedStyle(i.nextElementSibling).display})),titleFocus:getComputedStyle(title).outlineStyle};});
 const nativeEmpty=await nativeGeometry();assert.ok(nativeEmpty.contained&&nativeEmpty.aligned&&nativeEmpty.fieldFits&&nativeEmpty.dialogFits,JSON.stringify(nativeEmpty));assert.equal(nativeEmpty.titleFocus,'none');assert.deepEqual(nativeEmpty.empty.map(x=>[x.type,x.empty,x.description,x.hint]),[['date',true,true,'grid'],['time',true,true,'grid']]);assert.equal(await card.locator('.vet-appointment-heading').isVisible(),false);
 await modal.locator('#vetAppointmentDate').fill('2026-12-24');await modal.locator('#vetAppointmentTime').fill('14:30');const nativeFilled=await nativeGeometry();assert.ok(nativeFilled.contained&&nativeFilled.aligned&&nativeFilled.fieldFits&&nativeFilled.dialogFits,JSON.stringify(nativeFilled));assert.deepEqual(nativeFilled.empty.map(x=>[x.empty,x.hint]),[[false,'none'],[false,'none']]);if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-editor.png'});
 await page.evaluate(()=>window.__appointmentFail=true);await modal.getByRole('button',{name:'Uložiť termín'}).click();await modal.getByRole('status').getByText(/nepodarilo/).waitFor();
 assert.equal(await modal.isVisible(),true);assert.equal(await modal.locator('#vetAppointmentDate').inputValue(),'2026-12-24');
 await page.evaluate(()=>window.__appointmentFail=false);const saveButton=modal.getByRole('button',{name:'Uložiť termín'});const saveSize=await saveButton.boundingBox();await saveButton.click();const saved=modal.getByRole('button',{name:'Uložené ✓'});await saved.waitFor();assert.equal(await saved.isDisabled(),true);assert.equal(await saved.getAttribute('aria-busy'),'false');const savedSize=await saved.boundingBox();assert.equal(savedSize.width,saveSize.width);assert.equal(savedSize.height,saveSize.height);assert.equal(await modal.isVisible(),true);await modal.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>(()=>{const saves=window.__appointmentCalls.filter(x=>x.action==='save_passport_vet_appointment_pilot');return saves[0].appointment_id===saves[1].appointment_id})()),true);
 assert.equal(await card.getByText('Chystáte sa na veterinu?').isVisible(),false);assert.match(await card.innerText(),/14:30/);assert.match(await card.innerText(),/Synthetic clinic/);assert.equal(await page.locator('.vet-appointment-success').count(),0);assert.equal(await card.locator('[data-bellin-cutout],.bellin-state-icon').count(),0);
 const edit=card.getByRole('button',{name:'Upraviť',exact:true});const menu=page.locator('#vetAppointmentOptions');await edit.scrollIntoViewIfNeeded();const before=await card.boundingBox();await edit.click();await menu.waitFor();const bounds=await menu.boundingBox(),anchor=await edit.boundingBox();assert.ok(Math.abs(bounds.y-(anchor.y+anchor.height+3))<2);assert.equal((await card.boundingBox()).height,before.height);assert.ok(bounds.width>=44);assert.equal(await edit.getAttribute('aria-expanded'),'true');
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-appointment-menu.png'});
 await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});assert.equal(await edit.getAttribute('aria-expanded'),'false');await edit.focus();await page.keyboard.press('Enter');await menu.waitFor();assert.equal(await menu.getByRole('button',{name:'Zmeniť dátum/čas'}).evaluate(el=>document.activeElement===el),true);await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});assert.equal(await edit.evaluate(el=>document.activeElement===el),true);await edit.click();await page.mouse.click(10,10);await menu.waitFor({state:'hidden'});await edit.click();await menu.getByRole('button',{name:'Zmeniť dátum/čas'}).click();await modal.locator('#vetAppointmentTime').fill('15:00');await modal.getByRole('button',{name:'Uložiť termín'}).click();await modal.waitFor({state:'hidden'});assert.match(await card.innerText(),/15:00/);
 await page.locator('#customerPassportBackV500').click();await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-24T09:00:00+01:00';window.customerRefreshBellinAria();});await page.waitForTimeout(300);assert.equal(await aria.getByRole('link',{name:'Zavolať na recepciu'}).count(),0,'planned appointment suppresses new prompt');await open();await edit.waitFor();await edit.click();await menu.getByRole('button',{name:'Zrušiť termín'}).click();assert.match(await modal.innerText(),/iba vaša pripomienka/);await modal.getByRole('button',{name:'Zrušiť termín'}).click();await modal.getByRole('button',{name:'Zrušené ✓'}).waitFor();await modal.waitFor({state:'hidden'});await add.waitFor();assert.equal(await page.evaluate(()=>window.__appointment.status),'cancelled');
 await page.locator('#customerPassportBackV500').click();await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-25T09:00:00+01:00';window.__vetFixture=null;state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2027-01-20';window.customerRefreshBellinAria();});
 await aria.getByRole('button',{name:'Pridať veterinára'}).waitFor();assert.equal(await aria.locator('a[href^="tel:"]').count(),0);await aria.getByRole('button',{name:'Neskôr'}).click();
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-26T09:00:00+01:00';window.__vetFixture={name:'Synthetic clinic',address:'Fixture street',phone:''};state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2027-01-21';window.customerRefreshBellinAria();});
 await aria.getByRole('button',{name:'Overiť kontakt'}).waitFor();assert.equal(await aria.locator('a[href^="tel:"]').count(),0);await aria.getByRole('button',{name:'Neskôr'}).click();
 await page.evaluate(()=>{state.data.passport_vet_appointment_pilot=false;});await open();await page.waitForTimeout(500);assert.equal(await card.count(),0);
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS actual passport appointment card, save retry/edit/cancel/access gate',engine.name(),width);
 // Mapped contact alone permits bounded public warm-up. No vet/manual contact must not fetch map assets.
 assert.equal(mapRequests.length,0,'manual/no-vet contact must not warm map');
 await page.locator('#customerPassportBackV500').click();
 await page.evaluate(async()=>{const {default:clinics}=await import('/bella-vet-catalogue-v1.js');window.__vetFixture=clinics.find(c=>c.point);});
 await open();const mini=page.locator('#passportVet .vet-mini-map');await mini.waitFor();
 const vet=page.locator('#passportVet[data-vet-catalogue-card]');assert.equal(await vet.locator('.vet-catalogue-details dt:visible').count(),0);
 const clinicRows=await vet.locator('.vet-catalogue-details [data-vet-value]').allTextContents();assert.ok(clinicRows.every(Boolean));
 assert.ok(await vet.locator('.vet-catalogue-call a[href^="tel:"]').count());
 assert.equal(await vet.locator('.vet-catalogue-details .passport-vet-contact a').count(),0);
 assert.equal(await vet.locator('.vet-opening-hours').evaluate(el=>el.nextElementSibling.classList.contains('vet-catalogue-call')),true);
 await page.waitForFunction(()=>document.querySelectorAll('script[src*="maplibre-gl-csp.js"]').length===1);
 for(let t=0;t<100&&!headerRelease;t++)await new Promise(resolve=>setTimeout(resolve,30));
 assert.ok(headerRelease,'warm-up fetched archive header before the map entered the viewport');
 assert.equal(mapRequests.filter(r=>r.path.endsWith('.pmtiles')).length,1);assert.equal(mapRequests.find(r=>r.path.endsWith('.pmtiles')).range,'bytes=0-16383');
 assert.equal(await mini.locator('.maplibregl-canvas').count(),0,'no hidden map mounted during warm-up');
 await mini.scrollIntoViewIfNeeded();
 const loading=mini.locator('.vet-map-spinner');await loading.waitFor();
 assert.ok((await mini.evaluate(el=>getComputedStyle(el).boxShadow))!=='none');
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-vet-warm.png'});
 rangeMode='ok';headerRelease();
 // The local WebKit port may not offer WebGL: deliberate honest failure is acceptable only if no context is created.
 const outcome=await mini.evaluate(async el=>{for(let i=0;i<120;i++){if(el.hasAttribute('data-loaded'))return 'loaded';if(el.hasAttribute('data-map-error'))return 'error';await new Promise(r=>setTimeout(r,100));}return 'timeout';});
 assert.ok(outcome==='loaded'||outcome==='error','map must reach genuine loaded or unavailable state');
 if(outcome==='loaded'){assert.equal(await mini.locator('.vet-map-loading').isVisible(),false);if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-vet-ready.png'});}
 else assert.equal(await mini.locator('.vet-mini-open').innerText(),'Mapa je nedostupná. Otvoriť mapu');
 assert.equal(mapRequests.filter(r=>r.range==='bytes=0-16383').length,1,'warm public header was reused');
 rangeMode='fail';await mini.locator('.vet-mini-open').click();const picker=page.locator('#bellaVetDialog');await picker.waitFor();
 assert.equal(await mini.isVisible(),false,'only one map visible when picker opens');
 assert.equal(await picker.locator('.vet-panel-handle').isVisible(),false);
 await picker.getByRole('button',{name:'Zmeniť veterinára'}).click();await picker.locator('#vetSearch').waitFor();assert.equal(await picker.locator('.vet-panel-handle').isVisible(),true);
 const retryMap=picker.locator('.vet-map-retry');await retryMap.waitFor({timeout:15000});assert.equal(await picker.locator('#vetSearch').isVisible(),true);rangeMode='ok';await retryMap.click();assert.equal(await picker.locator('.vet-map-retry').isVisible(),false);
 await picker.locator('#bellaVetClose').click();await picker.waitFor({state:'hidden'});
 await mini.waitFor();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await mini.isVisible(),false);
 await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await mini.waitFor();
 await page.locator('#customerPassportBackV500').click();assert.equal(await page.locator('.maplibregl-canvas').count(),0);
 await page.evaluate(()=>{window.ChvostikovoLocale.setLanguage('en');state.data.passport_vet_appointment_pilot=true;});await open();await page.getByText('Planning a vet visit?').waitFor();assert.equal(await page.getByText('Save the appointment so you don’t forget.').isVisible(),true);assert.equal(await page.locator('.vet-catalogue-call a').innerText(),'Call reception');await page.locator('.vet-appointment-card').getByRole('button',{name:'Add appointment'}).click();await page.getByText('Please arrange the appointment with the clinic. This reminder is just for you.').waitFor();await page.getByText(/We will remind you the day before/).waitFor();await page.locator('#vetAppointmentDialog').getByRole('button',{name:'Close'}).click();await page.locator('#customerPassportBackV500').click();
 assert.equal(await page.evaluate(()=>document.querySelectorAll('script[src*="maplibre-gl-csp.js"]').length),1);
 // Owner/vet explicit picker interactions must run after the isolated no-map-assets/warm-cache assertions.
 await page.evaluate(()=>{window.ChvostikovoLocale.setLanguage('sk');window.__vetFixture={name:'Synthetic clinic',address:'Fixture street',phone:'+421905000000'};});
 { // Real owner/vet editor regression: confirmed values persist until server success; native select has one focus ring.
 await page.evaluate(()=>{state.data.profile.full_name='Fixture Owner';state.data.profile.phone='+421905123456';state.session.user.email='fixture@example.invalid';window.__ownerWrites=[];window.__ownerFail=false;window.__ownerHold=null;const original=api;window.__ownerOriginalApi=original;api=async body=>{if(body.action==='save_profile'){window.__ownerWrites.push(body);if(window.__ownerHold)await window.__ownerHold;if(window.__ownerFail)throw Error('Synthetic save failed');return {data:{full_name:body.full_name,phone:body.phone}};}return original(body)};});
 await open();const owner=page.locator('#passportOwnerDetails');await owner.waitFor();if(!await owner.evaluate(e=>e.open))await owner.locator('summary').click();const before=()=>owner.locator('[data-passport-owner-read] dd').allTextContents();assert.deepEqual(await before(),['Fixture Owner','+421905123456']);const opener=owner.getByRole('button',{name:'Upraviť meno a telefón'});await opener.click();const editor=owner.locator('dialog');await editor.waitFor({state:'visible'});
 const assertControl=async root=>{const select=root.getByLabel('Krajina predvoľby');await select.focus();const geo=await select.evaluate(el=>{const wrapper=el.closest('.passport-phone-control'),p=el.parentElement;const r=el.getBoundingClientRect(),pr=p.getBoundingClientRect();const style=e=>getComputedStyle(e);const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,pw:pr.width,ph:pr.height,hit:hit===el,focused:document.activeElement===el,outer:style(wrapper).outlineStyle,outerWidth:style(wrapper).outlineWidth,outerOffset:style(wrapper).outlineOffset,arrow:style(p).outlineStyle,input:style(el).outlineStyle,shadow:style(p).boxShadow,columns:style(wrapper).gridTemplateColumns,arrowInset:style(p).paddingInlineStart};});assert(geo.w>=44&&geo.h>=44&&geo.pw===geo.w&&geo.ph===geo.h&&geo.hit&&geo.focused&&geo.outer==='solid'&&geo.outerWidth==='2px'&&geo.outerOffset==='-1px'&&geo.arrow==='none'&&geo.input==='none'&&geo.shadow==='none'&&geo.arrowInset==='5px',JSON.stringify(geo));};
 const full=editor.locator('[name=full_name]'),number=editor.locator('[name=phone]'),country=editor.getByLabel('Krajina predvoľby'),cancel=editor.getByRole('button',{name:'Zrušiť'}),save=editor.locator('button[type=submit]');assert.equal(await full.inputValue(),'Fixture Owner');assert.equal(await number.inputValue(),'905123456');assert.equal(await owner.locator('[data-passport-owner-read]').isVisible(),true);assert.deepEqual(await before(),['Fixture Owner','+421905123456']);await assertControl(editor);await country.selectOption('+44');await full.fill('Draft owner');await number.fill('2079460958');assert.deepEqual(await before(),['Fixture Owner','+421905123456']);await cancel.click();assert.deepEqual(await before(),['Fixture Owner','+421905123456']);assert.equal(await page.evaluate(()=>window.__ownerWrites.length),0);
 await opener.click();await full.fill('Confirmed Owner');await country.selectOption('+44');await number.fill('2079460958');await page.evaluate(()=>{window.__ownerFail=true;window.__ownerHold=new Promise(resolve=>window.__releaseOwner=resolve)});await save.click();assert.deepEqual(await before(),['Fixture Owner','+421905123456']);await page.evaluate(()=>{window.__releaseOwner();window.__ownerHold=null});await editor.getByRole('status').getByText('Synthetic save failed').waitFor();assert.deepEqual(await before(),['Fixture Owner','+421905123456']);assert.equal(await full.inputValue(),'Confirmed Owner');await page.evaluate(()=>{window.__ownerFail=false});await save.click();await editor.waitFor({state:'hidden'});assert.deepEqual(await before(),['Confirmed Owner','+442079460958']);assert.deepEqual(await page.evaluate(()=>window.__ownerWrites.map(({full_name,phone})=>[full_name,phone])),[['Confirmed Owner','+442079460958'],['Confirmed Owner','+442079460958']]);
 await opener.click();await assertControl(editor);await cancel.click();
const vet=page.locator('#passportVet');await vet.getByRole('button',{name:'Upraviť veterinára'}).waitFor();await vet.getByRole('button',{name:'Upraviť veterinára'}).click();const dialog=page.locator('#bellaVetDialog');await dialog.waitFor();if(!await dialog.locator('.vet-manual').isVisible())await dialog.locator('.vet-choice button').click();await dialog.locator('.vet-manual').click();await assertControl(dialog);await dialog.getByLabel('Krajina predvoľby').selectOption('+49');assert.equal(await dialog.getByRole('textbox',{name:'Medzinárodná telefónna predvoľba'}).inputValue(),'+49');await dialog.locator('#bellaVetClose').click();await dialog.waitFor({state:'hidden'});
 await page.locator('#customerPassportBackV500').click();await page.evaluate(()=>{api=window.__ownerOriginalApi;delete window.__ownerOriginalApi;});
 }
 // Account changes cannot mount a stale preview after passport closure.
 await page.evaluate(()=>{state.session.user.id='synthetic-browser';renderAll();});
 assert.equal(await page.locator('#passportVet .vet-mini-map').count(),0);
 console.log('PASS map warm bounded range, one context, honest '+outcome+', account cleanup',engine.name(),width);
 await context.close();
 }
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});