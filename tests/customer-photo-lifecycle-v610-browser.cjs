const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const pilot='synthetic-bella-owner',preview='synthetic-overview-owner';
const hash=createHash('sha256').update(pilot).digest('hex');
const design=fs.readFileSync('customer-design.js','utf8');
assert.match(design,/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/);
assert.match(design,/BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''/,'no assistant account assigned in production');
const syntheticDesign=design.replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+createHash('sha256').update(preview).digest('hex')+"'").replace("BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''","BELLA_ASSISTANT_ACCOUNT_SHA256_V457='"+hash+"'");
(async()=>{
 let browser;try{
 browser=await engine.launch(engine===webkit?{headless:true,executablePath:process.env.WEBKIT_PATH||undefined}:{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const dogs of [1,2])for(const width of [320,390]){
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(page.url().split('?').at(-1).slice(0,40)+' '+e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png')){
   return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="360" height="760" viewBox="0 0 360 760"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#b1d6b3"/><stop offset="1" stop-color="#5a815d"/></linearGradient></defs><rect width="360" height="760" fill="url(#g)"/><ellipse cx="180" cy="500" rx="100" ry="190" fill="#b38b62"/><path d="M75 185Q20 250 70 385L130 260M285 185Q340 250 290 385L230 260" fill="#4a372c"/><ellipse cx="180" cy="265" rx="105" ry="110" fill="#d2a779"/><circle cx="145" cy="235" r="13" fill="#241f1a"/><circle cx="216" cy="235" r="13" fill="#241f1a"/><ellipse cx="180" cy="298" rx="30" ry="24" fill="#49382a"/><path d="M160 325Q180 340 200 325" fill="none" stroke="#382520" stroke-width="8"/></svg>',contentType:'image/svg+xml'});
    const actual=process.env.BELLA_APPROVED_PHOTO&&new URL(route.request().url()).searchParams.get('friend')!=='1';
   return route.fulfill({body:fs.readFileSync(actual?process.env.BELLA_APPROVED_PHOTO:'bella-pilot-v450.webp'),contentType:actual?'image/jpeg':'image/webp'});
 }
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),...(url.pathname==='/'?{headers:{'Content-Security-Policy':require(path.join(process.cwd(),'vercel.json')).headers.find(entry=>entry.source!=='/version.json'&&entry.headers?.some(h=>h.key==='Content-Security-Policy')).headers.find(h=>h.key==='Content-Security-Policy').value}}:{}),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.__nativeFetchFixture=window.fetch.bind(window);window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.__assignedRun=window.runCustomerOnboardingV75;window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);


 await page.evaluate(id=>{state.session.user.id=id;state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;state.data={...state.data};const orig=window.fetch;window.fetch=async (url,opts={})=>{let b;try{b=JSON.parse(opts.body)}catch{};if(b?.action==='get_passport_extras_pilot')return new Response(JSON.stringify({data:{chip_number:'001234567890123',prevention:[],writes_enabled:true}}),{status:200});return orig(url,opts)};renderAll();},preview);
 await page.waitForFunction(()=>window.customerBellinBookingPreview());
 // Existing image fetch goes through the actual isolated route rather than the
 // JSON-only mock; all writes remain trapped in memory.
 await page.evaluate(()=>{const orig=window.fetch;window.__photoWrites=[];window.fetch=async(url,opts={})=>{if(String(url).includes('fixture-dog.png')){return window.__nativeFetchFixture(url,opts);}let p;try{p=JSON.parse(opts.body)}catch{};if(p?.action==='upload_dog_photo'){window.__photoWrites.push({action:p.action,dog_id:p.dog_id,scope:p.photo_scope,jpeg:p.image_data.startsWith('data:image/jpeg;base64,')});return new Response(JSON.stringify({ok:true}),{status:200})}return orig(url,opts);};});
 await page.locator('#bookingDockDogV485').tap();
 // Safari may restore focus-visible after the native sheet or foreground resume.
 // Preserve actual touch focus without erasing a subsequent keyboard indication.
 const allergy=page.locator('.profile-allergy-edit');await allergy.tap();const detail=page.locator('dialog[data-passport-photo-editor]');await detail.waitFor();
 await detail.locator('.passport-allergen-status button').last().click();await detail.locator('[data-allergen-other]').click();await detail.locator('[name=allergies]').fill('Transient test');await detail.locator('header button').tap();await detail.waitFor({state:'detached'});
 await allergy.evaluate(e=>{e.focus({preventScroll:true});dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));document.dispatchEvent(new Event('visibilitychange'));});
 assert(await allergy.evaluate(e=>document.activeElement===e&&getComputedStyle(e).outlineStyle==='none'&&getComputedStyle(e).boxShadow==='none'));
 await page.keyboard.press('Tab');await allergy.focus();assert(await allergy.evaluate(e=>!e.hasAttribute('data-pointer-focus')&&e.matches(':focus-visible')&&getComputedStyle(e).outlineStyle!=='none'));
 for(const nested of [true]){
 const sheet=page.locator('dialog[data-passport-photo-editor]');
 if(nested)await page.locator('#passportDogDetails [data-passport-action=details]').tap();
 await sheet.locator('.passport-allergen-status button').last().click();await sheet.locator('[data-allergen-other]').click();const note=sheet.locator('[name=allergies]');await note.fill('Test information');await note.fill('');assert(await note.evaluate(e=>document.activeElement===e&&e.clientHeight>=Math.ceil(parseFloat(getComputedStyle(e).lineHeight)*2+parseFloat(getComputedStyle(e).paddingTop)+parseFloat(getComputedStyle(e).paddingBottom))));
 if(process.env.PHOTO_SHOTS)await page.screenshot({path:process.env.PHOTO_SHOTS+'/'+engine.name()+'-'+width+'-'+dogs+'-fields.png'});
 const scan=sheet.locator('button.passport-chip-scan-trigger');await scan.waitFor();assert.match(await scan.innerText(),/Skenovať/);assert(await scan.evaluate(e=>{const r=e.getBoundingClientRect(),i=e.querySelector('svg').getBoundingClientRect(),t=e.querySelector('[data-chip-scan-text]').getBoundingClientRect(),chip=document.querySelector('#passportChipNumberV1');return r.height>=44&&i.right<=r.right&&i.right<=t.left&&Math.abs(t.top+t.height/2-i.top-i.height/2)<=2&&(chip.getBoundingClientRect().right<=r.left||chip.getBoundingClientRect().bottom<=r.top)&&chip.clientWidth>=125}));

 const trigger=page.locator(nested?'dialog[data-passport-photo-editor] [data-passport-action=photo]':'#passportDogDetails [data-passport-action=photo]');
 await trigger.tap();
 const choice=page.locator('#photoActionsModalV89');await choice.waitFor();await page.waitForTimeout(300);
 const geom=await choice.evaluate(e=>{const r=e.querySelector('.photo-actions-card-v89').getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth,bottom:r.bottom,viewport:innerHeight,host:!!e.closest('dialog[open]'),display:getComputedStyle(e).display,align:getComputedStyle(e).alignItems,top:r.top}});
 assert(Math.abs(geom.top+geom.bottom-geom.viewport)<=2&&Math.abs(geom.left+geom.right-geom.width)<=2&&geom.left>=15,JSON.stringify(geom));assert.equal(geom.host,true);console.log('chooser',nested,geom);if(process.env.PHOTO_SHOTS)await page.screenshot({path:process.env.PHOTO_SHOTS+'/'+engine.name()+'-'+width+'-'+dogs+'-chooser.png'});
 await page.evaluate(()=>{window.__goodFetch=window.fetch;window.fetch=async (url,opt)=>String(url).includes('fixture-dog.png')?new Response(null,{status:503}):window.__goodFetch(url,opt)});await choice.locator('#photoEditCurrentV89').tap();await page.waitForFunction(()=>document.querySelector('#photoEditCurrentV89')?.disabled===false);assert(await choice.isVisible(),'failed source keeps chooser open');assert.match(await choice.locator('#photoActionStatusV610').innerText(),/nepodarilo otvoriť/);await page.evaluate(()=>{window.fetch=window.__goodFetch;});await choice.locator('#photoEditCurrentV89').tap();
 const crop=page.locator('#photoCropModal');await crop.waitFor({timeout:5000}).catch(async e=>{console.log(await page.evaluate(()=>({toast:document.querySelector('#toast')?.textContent,dialog:document.querySelector('dialog[data-passport-photo-editor]')?.open,photo:state.photoEdit,body:document.body.innerText.slice(-500),errors:window.__photoWrites})));throw e});await page.waitForTimeout(300);
 const cg=await crop.evaluate(e=>({bottom:e.querySelector('.photo-modal-card').getBoundingClientRect().bottom,viewport:innerHeight,host:!!e.closest('dialog[open]')}));assert.equal(cg.bottom,cg.viewport);assert.equal(cg.host,true);console.log('crop',nested,cg);if(process.env.PHOTO_SHOTS)await page.screenshot({path:process.env.PHOTO_SHOTS+'/'+engine.name()+'-'+width+'-'+dogs+'-crop.png'});
 await crop.locator('#photoCropCancel').tap();await crop.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>document.activeElement===e),'return focus to actual photo control');
 await trigger.tap();await choice.waitFor();await page.waitForTimeout(300);
 const [picker]=await Promise.all([page.waitForEvent('filechooser',{timeout:5000}),choice.locator('#photoReplaceV89').tap()]);
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=128;c.height=192;const ctx=c.getContext('2d');ctx.fillStyle='#9cb6a1';ctx.fillRect(0,0,128,192);return c.toDataURL('image/png').split(',')[1]});await picker.setFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await crop.waitFor();await crop.locator('#photoCropCancel').tap();await crop.waitFor({state:'hidden'});
 console.log('native chooser + crop',nested);
  if(width===390&&dogs===1){
   await page.evaluate(()=>{window.__priorBoot=bootstrap;bootstrap=async()=>{};});
   await trigger.tap();await choice.waitFor();await choice.locator('#photoEditCurrentV89').tap();await crop.waitFor();
   await crop.locator('#photoCropSave').tap();await crop.waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(()=>window.__photoWrites),[{action:'upload_dog_photo',dog_id:1,scope:'account',jpeg:true}]);
   await page.evaluate(()=>{bootstrap=window.__priorBoot;window.__photoWrites=[]});
 }
 if(nested){assert(await sheet.isVisible());await page.keyboard.press('Escape');await sheet.waitFor({state:'detached'});}
 }
 assert.deepEqual(await page.evaluate(()=>window.__photoWrites),[]);
  await page.locator('#customerPassportBackV500').tap();
 if(width===390&&dogs===1){await page.evaluate(()=>openDogDetails('details',false));await page.locator('#dogDetailsPhotoButton').tap();const oldChoice=page.locator('#photoActionsModalV89');await oldChoice.waitFor();await oldChoice.locator('#photoEditCurrentV89').tap();const oldCrop=page.locator('#photoCropModal');await oldCrop.waitFor();await oldCrop.locator('#photoCropCancel').tap();await oldCrop.waitFor({state:'hidden'});await page.locator('#dogDetailsClose').tap();console.log('PASS legacy profile photo');}

 await page.evaluate(()=>{window.__testRead=[];const previous=api;api=(body,...args)=>body?.action==='mark_notifications_read'?(window.__testRead.push(body.notification_ids),Promise.resolve({data:true})):previous(body,...args);state.data.passport_vet_appointment_pilot=true;});
 const inject=type=>page.evaluate(type=>{state.data.notifications=[{id:931,notification_type:type,title:'Pripomienka návštevy veterinára',body:'Test',entity_type:'dog',entity_id:1}];renderNotifications();},type);
 await inject('vet_appointment_vaccination');await page.waitForTimeout(100);
 assert.equal(await page.locator('#bellaAriaDock[open],#notificationPopup:not(.hidden)').count(),0);
 assert(await page.evaluate(()=>state.data.notifications.length===1&&!state.data.notifications[0].read_at&&window.__testRead.length===0));
 await inject('vet_appointment_before');
 assert.equal(await page.locator('#bellaAriaDock[open],#notificationPopup:not(.hidden)').count(),0);
 assert(await page.evaluate(()=>state.data.notifications.length===1&&!state.data.notifications[0].read_at&&window.__testRead.length===0));
 await page.evaluate(()=>{state.data.notifications=[];renderNotifications();const today=bratislavaToday(),day=vaccineDateAddV470(today,2),dog=state.data.dogs[0],rows=state.data.vaccinations.map(v=>({...v})),proofs=state.data.vaccination_proofs.map(v=>({...v}));state.data.visits=[];state.data.vaccination_proofs=[];const missing=customerVaccinationsBookingEligibleV470(dog,day);state.data.vaccination_proofs=proofs;state.data.vaccinations=rows.map(v=>({...v,valid_until:vaccineDateAddV470(day,-20)}));const first=customerVaccinationsBookingEligibleV470(dog,day);state.data.visits=[{dog_id:dog.id,visit_date:vaccineDateAddV470(today,-1)}];const grace=customerVaccinationsBookingEligibleV470(dog,day);state.data.vaccinations=rows.map(v=>({...v,valid_until:vaccineDateAddV470(day,-21)}));const late=customerVaccinationsBookingEligibleV470(dog,day);state.data.vaccination_proofs=[];const missingEstablished=customerVaccinationsBookingEligibleV470(dog,day);state.data.visits=[];state.data.vaccinations=rows;window.__gateEligibility=[missing,first,grace,late,missingEstablished];openBookingVaccineGateV307();});
 assert.deepEqual(await page.evaluate(()=>window.__gateEligibility),[false,false,true,false,false]);
 const gate=page.locator('#bookingVaccineModalV307[data-bellin-ordinary-aria]:not(.hidden)');await gate.waitFor();
 assert.equal(await gate.locator('.booking-vaccine-row-v307').count(),dogs);assert.equal(await gate.locator('.booking-vaccine-cancel-v307').isVisible(),false);
 const body=await gate.locator('#bookingVaccineBodyV307').innerText();assert.equal(body.includes('Vyberte psíka'),dogs===2);
 assert.equal(await gate.locator('.booking-vaccine-action-v307').first().innerText(),'Otvoriť očkovania');
 assert(await gate.locator('.legal-card').evaluate(e=>{const r=e.getBoundingClientRect(),a=getComputedStyle(e,'::after');return r.right<=innerWidth&&r.left>=0&&a.backgroundImage.includes('customer-aria-welcome-v478.webp')&&parseFloat(a.width)>=70}));
 if(process.env.PHOTO_SHOTS)await page.screenshot({path:process.env.PHOTO_SHOTS+'/'+engine.name()+'-'+width+'-'+dogs+'-gate.png'});
 await gate.locator('.booking-vaccine-close-v307').tap();await gate.waitFor({state:'hidden'});await page.evaluate(()=>openBookingVaccineGateV307());await gate.waitFor();await gate.locator('.booking-vaccine-action-v307').last().tap();await gate.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>Number(state.selectedDogId)),dogs);assert.equal(await page.locator('#dogDetailsModal').getAttribute('data-mode'),'vaccinations');console.log('gate CTA route',await page.evaluate(()=>({selectedDogId:state.selectedDogId,passport:!!document.querySelector('#customerPassportPageV500'),legacy:document.querySelector('#dogDetailsModal')?.dataset.mode})));
 console.log('PASS photo/fields/gate/day-of push-only',engine.name(),width,dogs);
 assert.deepEqual(errors,[]);await context.close();
 }
 }finally{await browser?.close()}
})().catch(err=>{console.error(err);process.exit(1)});