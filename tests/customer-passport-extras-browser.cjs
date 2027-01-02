require('./customer-allergen-labels-v615.cjs');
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
 for(const dogs of [2])for(const width of (process.env.OWNER_MENU_ONLY?[320,390]:[320,360,390,430])){
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(page.url().split('?').at(-1).slice(0,40)+' '+e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png')){
   if(process.env.PASSPORT_SYNTHETIC_PHOTO==='1')return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="360" height="760" viewBox="0 0 360 760"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#b1d6b3"/><stop offset="1" stop-color="#5a815d"/></linearGradient></defs><rect width="360" height="760" fill="url(#g)"/><ellipse cx="180" cy="500" rx="100" ry="190" fill="#b38b62"/><path d="M75 185Q20 250 70 385L130 260M285 185Q340 250 290 385L230 260" fill="#4a372c"/><ellipse cx="180" cy="265" rx="105" ry="110" fill="#d2a779"/><circle cx="145" cy="235" r="13" fill="#241f1a"/><circle cx="216" cy="235" r="13" fill="#241f1a"/><ellipse cx="180" cy="298" rx="30" ry="24" fill="#49382a"/><path d="M160 325Q180 340 200 325" fill="none" stroke="#382520" stroke-width="8"/></svg>',contentType:'image/svg+xml'});
    const actual=process.env.BELLA_APPROVED_PHOTO&&new URL(route.request().url()).searchParams.get('friend')!=='1';
   return route.fulfill({body:fs.readFileSync(actual?process.env.BELLA_APPROVED_PHOTO:'bella-pilot-v450.webp'),contentType:actual?'image/jpeg':'image/webp'});
 }
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),...(url.pathname==='/'?{headers:{'Content-Security-Policy':require(path.join(process.cwd(),'vercel.json')).headers.find(entry=>entry.source!=='/version.json'&&entry.headers?.some(h=>h.key==='Content-Security-Policy')).headers.find(h=>h.key==='Content-Security-Policy').value}}:{}),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.__assignedRun=window.runCustomerOnboardingV75;window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);


 const open=()=>page.locator('#bookingDockDogV485').click();
 page.setDefaultTimeout(7500);
 const close=()=>page.locator('#customerPassportBackV500').click();
 const field=page.getByLabel('Číslo čipu',{exact:true});
 const scanLabel=page.locator('button.passport-chip-scan-trigger');
 const scanInput=page.locator('#passportChipStickerFile');
 const count=()=>page.evaluate(()=>window.__extrasCalls.length);
 await page.evaluate(()=>{
   window.__extrasCalls=[];window.__extrasMode='denied';window.__extrasData={chip_number:null, prevention:[],writes_enabled:true};
   state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;
   const orig=window.fetch;
   window.fetch=async (url, opts={})=>{
     const action=opts.body&&typeof opts.body==='string'&&JSON.parse(opts.body);
     if(!action&&String(url)===API&&opts.method==='GET'){
       if(window.__temperamentMode==='error')return new Response('{"error":"fixture missing"}',{status:500});
       const latest={...state.data,dogs:state.data.dogs.map(d=>({...d}))};
       if(window.__temperamentMode==='missing')delete latest.dogs[0].temperament;
       else if(Object.hasOwn(window,'__freshTemperament'))latest.dogs[0].temperament=window.__freshTemperament;
       return new Response(JSON.stringify(latest),{status:200});
     }
     if(action?.action==='save_profile'||action?.action==='save_dog'){
       window.__profileCalls??=[];window.__profileCalls.push(action);
       if(window.__holdProfileSave)await new Promise(resolve=>window.__releaseProfileSave=resolve);
       if(window.__profileSaveFail)return new Response(JSON.stringify({error:'Synthetic save failed'}),{status:503});
       return new Response(JSON.stringify({data:action}),{status:200});
     }
     if(!action||!/(passport_extras|passport_chip|passport_prevention)_pilot/.test(action.action))return orig(url,opts);
     window.__extrasCalls.push({action,token:opts.headers.Authorization});
     if(window.__extrasHold&&action.action==='get_passport_extras_pilot')await window.__extrasHold;
     if(window.__extrasMode==='denied')return new Response('{"error":"unavailable"}',{status:403});
     if(action.action==='save_passport_chip_pilot')window.__extrasData.chip_number=action.chip_number;
     if(action.action==='save_passport_prevention_pilot')window.__extrasData.prevention=[action];
     return new Response(JSON.stringify({data:window.__extrasData}),{status:200});
   };
 });
 assert.equal(await page.evaluate(()=>window.customerBellinBookingPreview()),false);
 await page.evaluate(()=>window.customerPreloadPassportExtrasV585(state.data));assert.equal(await count(),0,'ordinary account never warms private chip');
 assert.equal(await page.evaluate(()=>window.openBellinAssignedGuide(1,'details',()=>{})),false);
 await page.evaluate(id=>{state.session.user.id=id;renderAll();},preview);
 await page.waitForFunction(()=>window.customerBellinBookingPreview(),{timeout:8000});
 await open();await page.waitForFunction(()=>window.__extrasCalls.length===1);
 assert.equal(await field.isVisible(),false);assert.equal(await scanLabel.isVisible(),false);await close();
 await page.evaluate(()=>{history.replaceState(null,'','/?bella_nahlad=preukaz')});await open();await page.locator('#customerPassportV500').waitFor();
 assert.equal(await field.isVisible(),false);assert.equal(await scanLabel.isVisible(),false);assert.equal(await count(),1);await close();
 await page.evaluate(()=>{history.replaceState(null,'','/');window.__extrasMode='available';window.__extrasData.writes_enabled=false;state.data={...state.data};window.customerPreloadPassportExtrasV585(state.data);window.customerPreloadPassportExtrasV585(state.data);});
 // Wait for the second network call independently of frame scheduling, then reject duplicates.
 await page.waitForFunction(()=>window.__extrasCalls.length>=2,null,{polling:50});
 assert.equal(await count(),2,'two preload calls share the authorized read');

 await open();await page.getByRole('button',{name:'Upraviť údaje psíka'}).click();await field.waitFor();assert.equal(await field.isDisabled(),true);assert.equal(await scanLabel.isDisabled(),true);await page.keyboard.press('Escape');await close();
 await page.evaluate(()=>{
   window.__extrasData.writes_enabled=true;
   state.session.user.email='owner@example.invalid';
   Object.assign(state.data.profile,{full_name:'Testovací majiteľ',phone:'+421905000000'});
   state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='kennel_cough').valid_until=vaccineDateAddV470(bratislavaToday(),5);
   Object.assign(state.data.dogs[0],{birth_date:'2019-11-07',breed:'Irish Wolfhound',weight_kg:25,neutered:true,allergies:null,temperament:'Aktívna a zvedavá.'});
 });

 const openMenuOwner=async()=>{await page.locator('#bookingDockSettingsV485').click();await page.locator('[data-dock-action=passportOwnerDetails]').click();await page.locator('.bella-menu-owner-summary').waitFor();assert.equal(await page.locator('.bella-menu-owner-summary dd').count(),3);assert(await page.locator('.bella-menu-owner-summary>div').evaluateAll(rows=>rows.every(row=>{const title=row.querySelector('dt'),value=row.querySelector('dd');return value.getBoundingClientRect().top-title.getBoundingClientRect().bottom<=5&&Number(getComputedStyle(title).fontWeight)<Number(getComputedStyle(value).fontWeight);})),'owner read labels remain associated and compact');const pencil=page.locator('.bella-menu-owner-edit');assert(await pencil.evaluate(e=>{const b=e.getBoundingClientRect(),i=e.querySelector('svg').getBoundingClientRect();return b.width>=44&&b.height>=44&&i.width<=16&&i.height<=16;}));await pencil.click();await page.locator('#passportOwnerDetails dialog[open]').waitFor();assert.equal(await page.locator('#bookingDockMenuV485[open]').count(),0);assert.equal(await page.locator('dialog[open]').count(),1);};
 if(process.env.OWNER_MENU_ONLY){
  const ownerDialog=page.locator('#passportOwnerDetails dialog[open]');await openMenuOwner();assert(await page.locator('#customerPassportPageV500[data-menu-owner-transient]').count());assert.equal(await page.locator('#customerPassportPageV500').evaluate(e=>getComputedStyle(e).visibility),'hidden');await ownerDialog.locator('input[name=full_name]').fill('Synthetic cancelled');await ownerDialog.locator('button[type=button]').first().click();await page.locator('#customerPassportPageV500').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>state.data.profile.full_name),'Testovací majiteľ');
  await open();await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();await page.evaluate(()=>{window.__originalPassport=document.querySelector('#customerPassportPageV500');});await openMenuOwner();assert(await page.evaluate(()=>window.__originalPassport===document.querySelector('#customerPassportPageV500')));assert.equal(await page.locator('#customerPassportV500').getAttribute('data-passport-active-section-v628'),'customerPassportVaccinesV501');await ownerDialog.locator('input[name=full_name]').fill('Synthetic saved');await ownerDialog.locator('button[type=submit]').click();await ownerDialog.waitFor({state:'detached'});assert(await page.evaluate(()=>window.__originalPassport===document.querySelector('#customerPassportPageV500')&&state.data.profile.full_name==='Synthetic saved'));assert.equal(await page.locator('#customerPassportV500').getAttribute('data-passport-active-section-v628'),'customerPassportVaccinesV501');assert.equal(await page.locator('#bookingDockMenuV485[open]').count(),0);console.log('PASS menu owner editor source preservation',width,engine.name());await context.close();continue;
 }
 const shot=async label=>{if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-'+label+'.png'});};
 await page.evaluate(()=>{state.data={...state.data};window.__extrasHold=new Promise(resolve=>window.__releaseExtrasHold=resolve);window.customerPreloadPassportExtrasV585(state.data);window.customerPreloadPassportExtrasV585(state.data);});
 await page.waitForFunction(()=>window.__extrasCalls.length===3);
 await open();const slot=page.locator('[data-passport-chip-slot]');await slot.waitFor();
 const chipSlot=async()=>slot.evaluate(n=>{const r=n.getBoundingClientRect(),a=n.closest('[data-chip-allergies-row]').querySelector('[data-passport-identity-note]').getBoundingClientRect();return [r.top,r.height,a.top]});
 const beforeChip=await chipSlot();assert.equal(await page.locator('[data-passport-chip-preview][aria-busy=true] strong').innerText(),'—');
 await page.evaluate(()=>{window.__releaseExtrasHold();window.__extrasHold=null;});
 await page.locator('[data-chip-summary]').waitFor();const afterChip=await chipSlot();assert(beforeChip.every((x,i)=>Math.abs(x-afterChip[i])<=1),JSON.stringify({beforeChip,afterChip}));
 assert.equal(await count(),3,'one warm read reused by opening');assert.equal(await page.locator('[name=temperament]').count(),1);assert.equal(await page.locator('.profile-temperament-edit').textContent(),'Aktívna a zvedavá.');assert.deepEqual(await page.locator('[data-chip-allergies-row]').evaluate(row=>[...row.children].map(c=>c.hasAttribute('data-passport-chip-slot')?'chip':c.dataset.passportNoteKey)),['chip','temperament','allergies']);await shot('read');
 const summary=page.locator('#passportDogDetails .passport-profile-caption');assert.equal(await summary.locator('.profile-name').innerText(),'Bella');assert.match(await summary.locator('.profile-breed').innerText(),/Irish Wolfhound.*Fenka.*Sterilizovaná/);assert.equal(await summary.locator('.profile-facts>div').count(),3);assert.equal(await page.locator('#passportDogDetails [data-passport-dog-fields]>dl:first-child').isVisible(),false);
 assert.equal(await page.locator('.profile-allergy-edit').textContent(),'Neuvedené');assert.equal(await page.locator('[data-chip-allergies-row]>.profile-allergy-edit').count(),0);await page.locator('.profile-allergy-edit').focus();await page.keyboard.press('Enter');await page.locator('dialog[data-passport-photo-editor]').waitFor();await page.keyboard.press('Escape');await page.locator('dialog[data-passport-photo-editor]').waitFor({state:'hidden'});
 assert.equal(await page.locator('#passportDogDetails [data-passport-note-key=allergies] [data-preview-read]').textContent(),'Neuvedené');
 await page.locator('.profile-temperament-edit').focus();await page.keyboard.press('Enter');await page.locator('dialog[data-passport-photo-editor]').waitFor();assert.equal(await page.locator('dialog textarea[name=temperament]').inputValue(),'Aktívna a zvedavá.');await page.keyboard.press('Escape');await page.locator('dialog[data-passport-photo-editor]').waitFor({state:'hidden'});
 assert.equal(await page.locator('.passport-reminders h3').textContent(),'Moje poznámky');
 const photoHeight=await page.locator('#passportDogDetails .passport-portrait').evaluate(e=>e.getBoundingClientRect().height);assert(photoHeight>=280&&photoHeight<=345,'larger passport portrait '+photoHeight);
 assert.equal(await page.locator('#customerPassportVaccinesV501 .bellin-vaccine-carousel').first().locator('.passport-vaccine').first().getAttribute('id'),'passportVaccine-kennel_cough');
 await page.evaluate(()=>document.getElementById('customerPassportPageV500').scrollTop=160);
 await page.waitForFunction(()=>document.querySelector('.bella-passport-sections').hasAttribute('data-passport-sticky-v595'));
 assert(await page.locator('.bella-passport-sections').evaluate(e=>{const style=getComputedStyle(e,'::before');return style.content!=='none'&&parseFloat(style.height)>=16&&style.backgroundColor!=='rgba(0, 0, 0, 0)'}),'opaque sticky safe band');
 await page.evaluate(()=>document.getElementById('customerPassportPageV500').scrollTop=0);
 const reminderAdd=page.locator('.passport-reminders [data-passport-action=reminders]');
 assert.equal(await reminderAdd.textContent(),'Pridať');
 assert(await reminderAdd.evaluate(button=>button.getBoundingClientRect().height>=44&&button.querySelector('svg')===null));

 assert.equal(await scanInput.count(),0);assert.equal(await field.evaluate(e=>e.form===null),true);
 assert.equal(await page.locator('[data-passport-dog-fields] [data-passport-chip-inline]').count(),1);
 const fields=page.locator('#passportDogDetails[data-bellin-passport-fields]');
 const detailGeometry=()=>fields.evaluate(form=>{
   const birth=form.querySelector('input[name=birth_date]').closest('dd');
   const breed=form.querySelector('input[name=breed]').closest('dd');
   const field=form.querySelector('[data-passport-chip-row]');
   const choose=dd=>dd.querySelector('[data-preview-edit]:not([hidden]) :is([data-preview-date-label],input[type=text])')||dd.querySelector('[data-preview-read]');
   const box=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return [r.left+parseFloat(s.paddingLeft),r.top+parseFloat(s.paddingTop),s.fontSize,s.textAlign]};
   const bounds=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
   return {date:box(choose(birth)),breed:box(choose(breed)),chip:bounds(field),birthCaption:birth.previousElementSibling.innerText,
     textBorders:Array.from(form.querySelectorAll('[data-passport-dog-fields] dl>div:not([data-passport-inline-select])')).map(e=>getComputedStyle(e).borderTopWidth),
     choiceBorders:Array.from(form.querySelectorAll('[data-passport-inline-select]')).map(e=>getComputedStyle(e).borderTopWidth)};
 });
 const read=await detailGeometry();
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();
 const edit=await detailGeometry();
 assert(await fields.locator('dialog').evaluate(d=>d.querySelector('h2')===document.activeElement&&getComputedStyle(document.activeElement).outlineStyle==='none'));
 await page.keyboard.press('Tab');
 assert(await fields.locator('dialog header button').evaluate(b=>b===document.activeElement&&getComputedStyle(b).outlineStyle!=='none'));
 assert(await fields.locator('dialog input[type=date]').evaluate(el=>{
   const label=el.getBoundingClientRect(),dd=el.closest('dd').getBoundingClientRect();
   return label.height>=44&&Math.abs(label.top+label.bottom-dd.top-dd.bottom)<3&&getComputedStyle(el).alignItems==='center'&&parseFloat(getComputedStyle(el).paddingTop)===0;
 }),'date label is centered');
 const dateControl=fields.locator('dialog input[name=birth_date]');
 for(const filled of [false,true]){
   const result=await dateControl.evaluate((el,filled)=>{
     el.value=filled?'2019-11-07':'';el.dispatchEvent(new Event('input',{bubbles:true}));
     const box=el.getBoundingClientRect(),range=document.createRange(),span=el.parentElement.querySelector('[data-preview-date-label]');
     range.selectNodeContents(span);const text=range.getBoundingClientRect();
     return {native:el.type==='date',optional:!el.required,picker:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===el,
       visible:text.width>1&&text.left-box.left>=7&&text.left-box.left<=18&&Math.abs(text.top+text.bottom-box.top-box.bottom)<=4,manual:el.placeholder==='YYYY-MM-DD'&&getComputedStyle(el).color!=='transparent'};
   },filled);
   assert(result.optional&&result.picker&&(result.native?result.visible:result.manual),JSON.stringify(result));
 }
 assert.equal(await fields.locator('input[name=breed][list],datalist').count(),0);
 assert(await fields.locator('.passport-pair button[aria-pressed=true]').evaluateAll(nodes=>nodes.length>=1&&nodes.every(n=>!getComputedStyle(n,'::before').content.includes('✓'))));
 await scanLabel.waitFor();assert.equal(await scanLabel.isEnabled(),true);
 assert.equal(await scanInput.count(),0);
 await page.evaluate(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{throw new Error('denied');}}}));
 await scanLabel.click();const cameraSheet=page.locator('dialog[data-passport-chip-review]');
 await cameraSheet.getByText('Kamera nie je dostupná.',{exact:false}).waitFor();await page.keyboard.press('Escape');
 await cameraSheet.waitFor({state:'detached'});assert(await fields.locator('dialog').isVisible(),'scanner cancellation must not close the dog editor');
 await shot('dog-keyboard');
 await fields.locator('dialog h2').tap();
 assert(await fields.locator('dialog header button').evaluate(b=>getComputedStyle(b).outlineStyle==='none'));
 await shot('dog');
 const openAllergyNote=async()=>{const has=fields.locator('.passport-allergen-status button').last();if(await has.getAttribute('aria-pressed')!=='true')await has.click();const other=fields.locator('[data-allergen-other]');if(await other.getAttribute('aria-pressed')!=='true')await other.click();};
 await openAllergyNote();
 assert(await fields.getByText('Môžete vybrať viac možností.',{exact:true}).isVisible());
 const notesFit=()=>fields.locator('dialog textarea').evaluateAll(nodes=>nodes.length===2&&nodes.every(n=>
   n.clientHeight>=80&&n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1));
 assert(await notesFit(),'fit both owner-editable notes including their placeholders');
 assert(await fields.locator('dialog [name=birth_date]').evaluate(input=>input.clientWidth>=136),'leave room for full year and calendar control');
 const allergy=fields.locator('dialog textarea[name=allergies]');
 await allergy.focus();
 assert(await allergy.evaluate(el=>{
   const ctrl=getComputedStyle(el),wrapper=getComputedStyle(el.closest('.passport-preview-field')),tile=getComputedStyle(el.closest('.passport-preview-data-tile'));
   return ctrl.outlineStyle==='solid'&&parseFloat(ctrl.outlineWidth)<=2&&wrapper.outlineStyle==='none'&&tile.outlineStyle==='none'&&parseFloat(ctrl.fontSize)>=16&&parseFloat(getComputedStyle(el,'::placeholder').fontSize)<=14;
 }),'only the note input receives a subtle focus indication; editing text avoids iOS zoom');

 await allergy.fill('Dlhá poznámka s ďalším riadkom. '.repeat(11));
 assert(await notesFit(),'notes expand without independent scrolling');
 const temperamentFit=fields.locator('dialog textarea[name=temperament]');await temperamentFit.fill('Dlhá povaha a informácie. '.repeat(20));assert(await notesFit(),'both notes expand without nested scrolling');await temperamentFit.fill('Aktívna a zvedavá.');
 await fields.locator('dialog button[type=submit]').scrollIntoViewIfNeeded();
 assert(await fields.locator('dialog').evaluate(d=>(d.scrollHeight<=d.clientHeight+1||d.scrollTop>0)&&d.scrollWidth<=d.clientWidth));
 await allergy.fill('');
 assert(await notesFit(),'empty hint is still fully visible after clearing');
 assert.equal(edit.birthCaption,'Dátum narodenia');
 assert(read.textBorders.every(width=>width==='0px')&&edit.choiceBorders.every(width=>width==='0px'));
 assert(await fields.locator('dialog').evaluate(d=>d.open&&d.scrollWidth<=d.clientWidth));
 assert.equal(await fields.locator('[name=sex]').inputValue(),'female');
 assert.equal(await fields.locator('[data-choice]:visible').count(),4);
 await fields.locator('[data-choice=male]').click();
 assert((await fields.locator('input[name=breed]').boundingBox()).height>=44,'compact fields retain the tap area');
 const editWeight=fields.locator('select[data-native-weight]');
 await editWeight.selectOption('12.7');
 assert.equal(await fields.locator('[data-passport-weight-dialog]').count(),0,'weight uses the OS chooser, not an app modal');
 assert.equal(await page.evaluate(()=>state.data.dogs[0].weight_kg),25,'weight is not written until saving dog details');
 await fields.getByRole('button',{name:'Zrušiť'}).click();
 assert.equal(await page.evaluate(()=>state.data.dogs[0].sex),'female');
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();
 assert.equal(await fields.locator('[name=sex]').inputValue(),'female');
 assert.equal(await page.getByRole('button',{name:'Uložiť číslo čipu'}).count(),0);
 const chipRow=page.locator('[data-passport-chip-row]');
 const chipContentGeometry=()=>chipRow.evaluate(row=>{const r=row.getBoundingClientRect(),dialog=row.closest('dialog'),d=dialog.getBoundingClientRect();return {x:r.x-d.x,y:r.y-d.y+dialog.scrollTop,width:r.width,height:r.height,scroll:dialog.scrollTop,viewportY:r.y,dialogBottom:d.bottom};});
 await chipRow.scrollIntoViewIfNeeded();const chipBounds=await chipContentGeometry();assert(chipBounds.viewportY+chipBounds.height<=chipBounds.dialogBottom+1,"entire chip row is reachable by normal sheet scrolling");
 assert(await chipRow.evaluate(row=>row.clientWidth>=row.closest('[data-passport-dog-fields]').clientWidth-36),'full-width chip row at every viewport');
 assert(await chipRow.evaluate(row=>row.previousElementSibling.getBoundingClientRect().bottom<=row.getBoundingClientRect().top));
 assert.equal(await chipRow.evaluate(e=>getComputedStyle(e).borderTopWidth),'0px','no enclosing double border');assert.equal(await field.evaluate(e=>getComputedStyle(e).borderTopWidth),'1px');
 for(const invalid of ['123','12345678901234x','1234567890123456']){
   await field.fill(invalid);assert.equal(await field.getAttribute('aria-invalid'),'true');
   assert.equal(await chipRow.locator('[data-chip-format]').textContent(),'×');
   assert(await chipRow.locator('[data-chip-save]').isHidden());
   assert.match(await fields.locator('#chipStatusV616').textContent(),/15 číslic/);
 }
 await field.fill('');assert.equal(await chipRow.locator('[data-chip-format]').textContent(),'');
 await field.fill('000010000123456');
 assert.equal(await chipRow.locator('[data-chip-format]').textContent(),'✓');
 assert.equal(await fields.locator('#chipStatusV616').textContent(),'');
 assert(await chipRow.locator('[data-chip-save]').evaluate(button=>{
   const row=button.parentElement.getBoundingClientRect(),box=button.getBoundingClientRect();
   return box.height>=44&&Math.abs(box.width-row.width/2)<=1&&Math.abs(box.left+box.right-row.left-row.right)<=2&&button.scrollWidth<=button.clientWidth+1;
 }),'A separate centered chip save fills half the row and keeps its tap target');
 const chipAfter=await chipContentGeometry();assert(['x','y','width'].every(k=>Math.abs(chipAfter[k]-chipBounds[k])<=1),'the chip row remains anchored as Save appears below');assert(Math.abs((chipAfter.viewportY-chipBounds.viewportY)-(chipBounds.scroll-chipAfter.scroll))<=1&&chipAfter.viewportY+chipAfter.height<=chipAfter.dialogBottom+1,'any viewport movement is only normal focus auto-scroll and the chip input remains visible '+JSON.stringify({chipBounds,chipAfter}));
 assert(await scanLabel.isVisible(),'rescan stays available');assert(await field.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'15 digits are readable');
 await page.getByRole('button',{name:'Uložiť číslo čipu'}).click();await page.getByText('Číslo čipu uložené.').waitFor();
 await page.keyboard.press('Escape');
 await page.locator('[data-chip-summary]').getByText('000010000123456').waitFor();
 const measureChip=()=>page.locator('[data-chip-summary]').evaluate(row=>{
   const text=row.querySelector('span'),copy=row.querySelector('button'),v=text.getBoundingClientRect(),c=copy.getBoundingClientRect();
   const title=row.querySelector('strong').getBoundingClientRect(),slot=row.closest('[data-passport-chip-slot]').getBoundingClientRect(),allergy=row.closest('[data-chip-allergies-row]').querySelector('[data-passport-note-key=allergies] dt').getBoundingClientRect(),svg=copy.querySelector('svg').getBoundingClientRect();
   const allergyValue=row.closest('[data-chip-allergies-row]').querySelector('[data-passport-note-key=allergies] [data-preview-read]').getBoundingClientRect(),chars=document.createRange();chars.selectNodeContents(text);const ranges=[...chars.getClientRects()];
   const fields=row.closest('[data-passport-dog-fields]'),add=fields.querySelector('.profile-allergy-edit').getBoundingClientRect();
   return {rects:{v:v.toJSON(),c:c.toJSON(),title:title.toJSON(),allergy:allergy.toJSON(),svg:svg.toJSON(),ranges:ranges.map(r=>r.toJSON()),allergyValue:allergyValue.toJSON(),tracking:getComputedStyle(text).letterSpacing},ok:text.textContent==='000010000123456'&&c.width>=44&&c.height>=44&&title.bottom<=v.top+1&&Math.abs(title.left-allergy.left)<=2&&Math.abs(title.left-v.left)<=1&&svg.width===20&&svg.height===20&&Math.abs(svg.left+svg.right-c.left-c.right)<=3&&Math.abs(svg.top+svg.bottom-c.top-c.bottom)<=3&&Math.abs(v.top+v.bottom-c.top-c.bottom)<=3&&ranges.length===1&&ranges.every(r=>r.left>=v.left-1&&r.right<=v.right+1&&r.bottom<=v.bottom+1)&&c.left-v.right>=5&&slot.bottom<=allergy.top+1&&c.right<=fields.getBoundingClientRect().right+1&&Math.abs(allergyValue.left-add.left)<=1&&allergyValue.width===add.width&&add.height>=44&&getComputedStyle(fields).backgroundColor==='rgba(0, 0, 0, 0)'};
 });
 const chipGeometry=await measureChip();await shot('chip-allergy');assert(chipGeometry.ok,JSON.stringify(chipGeometry));
 // A Linux/fallback tabular font can use wider digit advances than the Windows fixture.
 // Stress the complete 15-digit range, not a shorter string, while retaining every geometry assertion.
 const metricTarget={320:180,360:190,390:195,430:205}[width];
 const chipValue=page.locator('[data-chip-summary]>span');
 const priorTracking=await chipValue.evaluate((el,target)=>{
   const old=[el.style.letterSpacing,el.style.getPropertyPriority('letter-spacing')],oldWrap=el.style.whiteSpace,spacing=parseFloat(getComputedStyle(el).letterSpacing)||0;
   el.style.whiteSpace='nowrap';const range=document.createRange();range.selectNodeContents(el);
   const intrinsic=range.getBoundingClientRect().width;
   el.style.setProperty("letter-spacing",`${spacing+Math.max(0,target-intrinsic)/el.textContent.length}px`,"important");el.style.whiteSpace=oldWrap;
   return old;
 },metricTarget);
 try{const stressed=await measureChip();assert(stressed.ok&&stressed.rects.ranges[0].width>=metricTarget-1,`wide digit metrics at ${width}: ${JSON.stringify(stressed)}`);}
 finally{await chipValue.evaluate((el,old)=>el.style.setProperty("letter-spacing",old[0],old[1]),priorTracking);}
 const assertReadableChipAtLargeText=async()=>{
   const large=await page.locator('[data-chip-summary]').evaluate(row=>{
     const root=document.documentElement,value=row.querySelector('span'),copy=row.querySelector('button'),old=root.style.fontSize;
     const regular=parseFloat(getComputedStyle(value).fontSize);root.style.fontSize='24px';
     try{
       const range=document.createRange();range.selectNodeContents(value);
       const b=value.getBoundingClientRect(),c=copy.getBoundingClientRect(),slot=row.closest('[data-passport-chip-slot]').getBoundingClientRect();
       return parseFloat(getComputedStyle(value).fontSize)>regular&&[...range.getClientRects()].every(r=>r.right<=b.right+1&&r.bottom<=b.bottom+1)&&b.right+5<=c.left&&c.right<=slot.right+1;
     }finally{root.style.fontSize=old}
   });assert(large,'chip digits grow with text size, fit when wrapped, and stay outside the copy hitbox');
 };
 if(width===320)await assertReadableChipAtLargeText();
 if(width===390){
   const scroll=await page.addStyleTag({content:'html { overflow-y: scroll !important }'});
   try{await page.setViewportSize({width:1280,height:844});const desktop=await measureChip();assert(desktop.ok,JSON.stringify(desktop));await assertReadableChipAtLargeText();await shot('chip-desktop');}
   finally{await page.setViewportSize({width,height:844});await scroll.evaluate(e=>e.remove());}
 }
 assert(await page.locator('#customerPassportV500').evaluate(root=>{
   const fields=root.querySelector('#passportDogDetails'),vaccines=root.querySelector('#customerPassportVaccinesV501'),a=fields.getBoundingClientRect(),b=vaccines.getBoundingClientRect(),ac=getComputedStyle(fields),bc=getComputedStyle(vaccines);
   const notes=root.querySelector('.passport-reminders'),owner=root.querySelector('#passportOwnerDetails');
   return a.bottom<=notes.getBoundingClientRect().top+1&&notes.nextElementSibling===owner&&owner.getBoundingClientRect().height===0&&b.height===0&&
     parseFloat(ac.borderBottomRightRadius)>0&&parseFloat(bc.borderTopRightRadius)>0&&ac.backgroundColor!==bc.backgroundColor&&bc.backgroundImage==='none';
 }),'the themed dog panel ends above notes and owner, with separate neutral health cards');

 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__clip=text;}}}));
 await page.getByRole('button',{name:'Kopírovať číslo čipu'}).tap();
 assert.equal(await page.evaluate(()=>window.__clip),'000010000123456');
 await page.getByText('Skopírované',{exact:true}).waitFor();const copied=await page.locator('[data-chip-summary]').evaluate(row=>{const f=row.querySelector('small').getBoundingClientRect(),v=row.querySelector('span').getBoundingClientRect(),b=row.querySelector('button').getBoundingClientRect();return {ok:row.hasAttribute('data-copy-success')&&getComputedStyle(row.querySelector('button svg')).visibility==='hidden'&&Math.abs(f.top+f.bottom-v.top-v.bottom)<=3&&f.left>=v.right+3&&f.right<=b.right+1&&row.querySelector('span').scrollWidth<=row.querySelector('span').clientWidth+1&&v.height<=25&&row.querySelector('span').textContent==='000010000123456',f:f.toJSON(),v:v.toJSON(),b:b.toJSON(),flag:row.hasAttribute('data-copy-success'),icon:getComputedStyle(row.querySelector('button svg')).visibility}});assert(copied.ok,JSON.stringify(copied));await shot('chip-copied');await page.waitForFunction(()=>!document.querySelector('[data-chip-summary]').hasAttribute('data-copy-success'));await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('fixture denied')}}}));await page.getByRole('button',{name:'Kopírovať číslo čipu'}).tap();await page.getByText('Vyberte a skopírujte číslo ručne.',{exact:true}).waitFor();assert.equal(await page.locator('[data-chip-summary]').getAttribute('data-copy-success'),null);await page.waitForFunction(()=>document.querySelector('[data-chip-summary] small').textContent==='');
 await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
  const cards=page.locator('[data-passport-prevention-cards] .care-card');
 assert.deepEqual(await cards.locator('strong').allTextContents(),['Odčervenie','Vonkajšie parazity']);
 assert.equal(await page.locator('#passportPreventionEditorV570').isVisible(),false);
 // Compare final physical card sizes, outside the 170 ms section translation.
 await page.locator('#customerPassportVaccinesV501').evaluate(section=>Promise.all(section.getAnimations().map(anim=>anim.finished)));
 const design=await page.evaluate(()=>{
   const root=document.getElementById('customerPassportV500');
   const headings=Array.from(root.querySelectorAll('#passportDetailsHeadingV512,#passportVaccinesTitleV570,#passportVetTitle')).map(h=>{
     const block=h.closest('#passportDogDetails,#customerPassportVaccinesV501,#passportVet');
     const r=h.getBoundingClientRect(),b=block.getBoundingClientRect();
     return {id:block.id,offset:((r.top+r.bottom)/2)-b.top};
   });
   const paint=n=>{
     const b=n.querySelector('.passport-vaccine-cta'),s=getComputedStyle(b),r=n.getBoundingClientRect();
     return {width:Math.round(r.width*100)/100,height:Math.round(r.height*100)/100,color:s.color,bg:s.backgroundColor,border:s.borderTopColor,edge:!!n.querySelector('svg.bellin-cutout-shape')};
   };
   const vaccine=root.querySelector('#passportVaccine-lepto_l4'),c=root.querySelector('[data-passport-prevention-cards] .care-card');
   return {headings,vaccine:vaccine&&paint(vaccine),prevention:paint(c)};
 });
 assert.equal(design.headings.length,3,JSON.stringify(design));
 assert(design.headings.find(h=>h.id==='customerPassportVaccinesV501').offset>5,JSON.stringify(design));
  await page.locator('.bella-passport-sections button[aria-controls=passportDogDetails]').click();
  assert(await page.locator('#passportDetailsHeadingV512').evaluate(h=>{const r=h.getBoundingClientRect(),b=h.closest('#passportDogDetails').getBoundingClientRect();return (r.top+r.bottom)/2-b.top>5}));
  await page.locator('.bella-passport-sections button[aria-controls=passportVet]').click();
  assert(await page.locator('#passportVetTitle').evaluate(h=>{const r=h.getBoundingClientRect(),b=h.closest('#passportVet').getBoundingClientRect();return (r.top+r.bottom)/2-b.top>5}));
  await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
 assert.deepEqual(design.prevention,design.vaccine,JSON.stringify(design));
 await page.locator('[data-prevention-edit=external_parasites]').click();
 assert.equal(await page.locator('#passportPreventionEditorV570 select').first().inputValue(),'external_parasites');
 const preventiveEditor=page.getByRole('dialog',{name:'Vonkajšie parazity'});
 await preventiveEditor.waitFor();
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'passportPreventionTitle','opening does not launch the native date picker');
 await shot('prevention');
 assert(await preventiveEditor.evaluate(d=>{
   const focus=getComputedStyle(document.activeElement);
   const date=d.querySelector('input[type=date]').getBoundingClientRect(),box=d.getBoundingClientRect();
   return focus.outlineStyle==='none'&&date.right<=box.right&&date.left>=box.left&&d.scrollWidth<=d.clientWidth;
 }));
 await page.keyboard.press('Tab');
 assert(await preventiveEditor.evaluate(d=>d.contains(document.activeElement)&&document.activeElement.matches('button:focus-visible')&&getComputedStyle(document.activeElement).outlineStyle!=='none'));
 const preventionClose=preventiveEditor.getByRole('button',{name:'Zavrieť'});
 assert(await preventionClose.evaluate(button=>{
   const a=button.getBoundingClientRect(),b=button.querySelector('svg').getBoundingClientRect();
   return a.width>=44&&a.height>=44&&b.width===18&&b.height===18
     &&Math.abs(a.left+a.right-b.left-b.right)<=2&&Math.abs(a.top+a.bottom-b.top-b.bottom)<=2;
 }),'prevention close icon centered in a 44px target');
 await preventionClose.click();
 await page.locator('[data-prevention-edit=deworming]').click();
 assert.equal(await page.locator('#passportPreventionEditorV570 select').first().inputValue(),'deworming');
 await page.locator('[data-passport-prevention-extras] input[type=date]').fill('2026-12-16');
 await page.getByRole('button',{name:'Uložiť záznam'}).click();await page.getByRole('dialog',{name:'Odčervenie'}).waitFor({state:'hidden'});
 await cards.first().getByText('16. 12. 2026').waitFor();
 assert.equal(await cards.first().getAttribute('data-bellin-cutout'),'valid');
 assert.equal(await cards.first().locator('button[data-prevention-edit]').evaluate(e=>getComputedStyle(e).color),'rgb(33, 118, 73)','completed prevention has a green action');
 assert.equal(await cards.first().locator('.bellin-state-icon svg path').getAttribute('d'),'m4 10 4 4 8-8');
 assert.equal(await cards.last().getAttribute('data-bellin-cutout'),'missing');
 const commands=await page.evaluate(()=>window.__extrasCalls);
 assert.equal(commands.length,5);assert(commands.every(r=>r.action.dog_id===1&&r.token==='Bearer fixture'));
 assert.equal(commands[3].action.chip_number,'000010000123456');
 assert.match(commands[4].action.entry_id,/^[0-9a-f-]{36}$/);
 // A confirmed chip from the same authorized scope must already be readable on reopening.
 await close();
 const beforeWarmSync=await count();
 await page.evaluate(async()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
   document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));delete document.hidden;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));
   customerPendingScopes.add('all');await flushCustomerSync();
 });
 assert.equal(await count(),beforeWarmSync);
 const warmChip=await page.evaluate(()=>{
   window.__extrasHold=new Promise(resolve=>window.__releaseExtrasHold=resolve);
   const started=performance.now(),reads=window.__extrasCalls.length;
   document.getElementById('bookingDockDogV485').click();
   const summary=document.querySelector('[data-chip-summary] span');
   return {ms:performance.now()-started,reads,ready:summary?.textContent,loading:[...document.querySelectorAll('[data-passport-chip-preview] strong')].some(n=>!n.closest('[hidden]')&&n.textContent.includes('Načítavam'))};
 });
 assert.equal(warmChip.ready,'000010000123456');assert.equal(warmChip.loading,false);
 assert.equal(await count(),warmChip.reads,'ready reopened chip does not re-read');
 console.log('PERF ready passport repeat',engine.name(),width,warmChip.ms);
 await page.evaluate(()=>{window.__releaseExtrasHold();window.__extrasHold=null;});
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();
 await field.fill('123456789012345');
 await fields.locator('[name=breed]').fill('Fixture breed');
 await fields.locator('[name=weight_kg]').selectOption('12.7');
 await openAllergyNote();
 await fields.locator('[data-allergen=Ryby]').click();
 await fields.locator('[data-allergen=Kuracie]').click();
 await fields.locator('[name=allergies]').fill('Dlhá poznámka '.repeat(24));
 await page.evaluate(()=>{window.__freshTemperament='Current authoritative care note';window.__holdProfileSave=true;});
 const dogSave=fields.locator('dialog button[type=submit]');const dogSaveBefore=await dogSave.boundingBox();await dogSave.tap();
 await page.waitForFunction(()=>typeof window.__releaseProfileSave==='function');assert(await dogSave.isDisabled());assert.equal(await dogSave.getAttribute('aria-busy'),'true');assert(await dogSave.getByText('Ukladám údaje…').isVisible());assert(await dogSave.locator('.passport-save-inline-spinner').isVisible());const dogSaveDuring=await dogSave.boundingBox();assert(Math.abs(dogSaveBefore.width-dogSaveDuring.width)<=1&&Math.abs(dogSaveBefore.height-dogSaveDuring.height)<=1);
 await page.evaluate(()=>{window.__holdProfileSave=false;window.__releaseProfileSave();delete window.__releaseProfileSave;});
 await fields.locator('dialog').waitFor({state:'detached'});
 assert.equal(await count(),5);
 const write=await page.evaluate(()=>window.__profileCalls[0]);
 assert.deepEqual([write.dog_id,write.breed,write.sex,write.neutered,write.weight_kg,write.birth_date],[1,'Fixture breed','female',true,12.7,'2019-11-07']);
 assert.match(write.allergies,/^Alergény: Kuracie · Ryby\nPoznámka: Dlhá poznámka/);
 assert.equal(await fields.locator('.passport-allergen-tags>span').count(),2);
 assert(!('chip_number' in write));assert.equal(write.temperament,'Current authoritative care note');assert.equal(await page.evaluate(()=>state.data.dogs[0].temperament),'Current authoritative care note');
 // A deliberate edit must use the owner-entered value, not the untouched-field fallback.
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();const temperament=fields.locator('dialog textarea[name=temperament]');await temperament.fill('Owner edited: pokojná\n<em>zvedavá</em>');await dogSave.tap();await fields.locator('dialog').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.__profileCalls.at(-1).temperament),'Owner edited: pokojná\n<em>zvedavá</em>');assert.equal(await page.locator('.profile-temperament-edit').textContent(),'Owner edited: pokojná\n<em>zvedavá</em>');assert.equal(await page.locator('.profile-temperament-edit em').count(),0);
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();await fields.locator('dialog textarea[name=temperament]').fill('');await dogSave.tap();await fields.locator('dialog').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.__profileCalls.at(-1).temperament),'');assert.equal(await page.locator('.profile-temperament-edit').textContent(),'Neuvedené');
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();await page.evaluate(()=>{window.__freshTemperament=null;});await fields.locator('dialog button[type=submit]').tap();await fields.locator('dialog').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.__profileCalls.at(-1).temperament),null);
 for(const mode of ['missing','error']){await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();const before=await page.evaluate(()=>window.__profileCalls.length);await page.evaluate(mode=>window.__temperamentMode=mode,mode);await fields.locator('dialog button[type=submit]').tap();await fields.locator('[data-passport-dog-status]').waitFor();await page.waitForFunction(()=>!document.querySelector('#passportDogDetails button[type=submit]').disabled);assert.equal(await page.evaluate(()=>window.__profileCalls.length),before,'no save without fresh authoritative temperament '+mode);assert.equal(await fields.locator('dialog').isVisible(),true);await fields.getByRole('button',{name:'Zrušiť'}).click();}
 await fields.getByRole('button',{name:'Upraviť údaje psíka'}).click();await page.evaluate(()=>{window.__temperamentMode='current';window.__profileSaveFail=true;window.__holdProfileSave=true;});await dogSave.tap();await page.waitForFunction(()=>typeof window.__releaseProfileSave==='function');assert(await dogSave.getByText('Ukladám údaje…').isVisible());await page.evaluate(()=>{window.__holdProfileSave=false;window.__releaseProfileSave();delete window.__releaseProfileSave;});await page.waitForFunction(()=>!document.querySelector('#passportDogDetails dialog button[type=submit]').disabled);assert(await dogSave.getByText('Uložiť údaje').isVisible());assert.equal(await dogSave.getAttribute('aria-busy'),null);assert(await fields.locator('dialog').isVisible());await page.evaluate(()=>window.__profileSaveFail=false);await dogSave.tap();await fields.locator('dialog').waitFor({state:'detached'});
 await page.evaluate(()=>{window.__temperamentMode='current';delete window.__freshTemperament;window.__profileCalls=[window.__profileCalls[0]];});
 assert(await fields.locator('[data-passport-note-key=allergies] [data-preview-read]').evaluate(n=>n.scrollHeight<=n.clientHeight+1));
 await openMenuOwner();await page.locator('#passportOwnerDetails dialog button[type=button]').first().click();await page.locator('#passportOwnerDetails dialog').waitFor({state:'detached'});
 const owner=page.locator('#passportOwnerDetails');
 await openMenuOwner();
 const dialog=owner.locator('dialog');
 await dialog.waitFor();await shot('owner');
 assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth));
 assert(await dialog.evaluate(d=>d.querySelector('h2')===document.activeElement&&getComputedStyle(document.activeElement).outlineStyle==='none'));
 assert.equal(await dialog.locator('.passport-phone-control input').first().inputValue(),'+421');
 assert.equal(await dialog.locator('[readonly]').inputValue(),'owner@example.invalid');
 assert.equal(await dialog.locator('input[name=phone]').inputValue(),'905000000');
 assert(await dialog.locator('.passport-phone-control').evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(el.querySelector('.passport-phone-country')).backgroundColor==='rgba(0, 0, 0, 0)'));
 await dialog.locator('input[name=full_name]').fill('Zmena');
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>state.data.profile.full_name),'Testovací majiteľ');
 await openMenuOwner();
 await dialog.locator('input[name=full_name]').fill('Test Owner');
 await dialog.getByLabel('Krajina predvoľby').selectOption('+44');
 await dialog.locator('input[name=phone]').fill('20 7946 0958');
 const saveOwner=dialog.locator('button[type=submit]');
 await saveOwner.scrollIntoViewIfNeeded();
 const saveBefore=await saveOwner.boundingBox();
 await page.evaluate(()=>window.__holdProfileSave=true);
 await saveOwner.tap();
 await page.waitForFunction(()=>typeof window.__releaseProfileSave==='function');
 assert(await saveOwner.isDisabled()&&await saveOwner.getAttribute('aria-busy')==='true'&&await dialog.isVisible());
 const saveDuring=await saveOwner.boundingBox();
 assert(Math.abs(saveBefore.width-saveDuring.width)<=1&&Math.abs(saveBefore.height-saveDuring.height)<=1,
  'saving does not resize the CTA and keeps the editor on screen');
 await page.evaluate(()=>{window.__holdProfileSave=false;window.__releaseProfileSave();});
 await dialog.waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>window.__profileCalls[1]),{action:'save_profile',full_name:'Test Owner',phone:'+442079460958'});
 assert.equal(await owner.locator('a[href="tel:+442079460958"] svg').count(),0);
 await close();
 // A held warm response must not be used by another dog or account.
 const oldCount=await count();await page.evaluate(()=>{state.data={...state.data};window.__extrasHold=new Promise(resolve=>window.__releaseExtrasHold=resolve);window.customerPreloadPassportExtrasV585(state.data);});await page.waitForFunction(n=>window.__extrasCalls.length===n+1,oldCount);
 await page.evaluate(()=>{state.selectedDogId=2;renderDog();window.__releaseExtrasHold();window.__extrasHold=null;});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>window.customerBellinBookingPreview()),false);assert.equal(await page.locator('[data-chip-summary]').count(),0);
 await page.evaluate(id=>{state.session.user.id=id;state.selectedDogId=1;state.data={...state.data};renderAll();},ordinary);await page.waitForFunction(()=>!window.customerBellinBookingPreview());await page.evaluate(()=>window.customerPreloadPassportExtrasV585(state.data));assert.equal(await count(),oldCount+1);assert.equal(await page.locator('[data-chip-summary]').count(),0);
 // Exercise both recipients without changing the historical pilot hash.
 if(width===390){
   const enabled=async id=>page.evaluate(id=>{
     window.__scopeFixture={data:state.data,owner:state.session.user.id};
     state.session.user.id=id;
     const grants=[1,2].map(n=>({passport_vaccine_pilot_dog_id:n,passport_classmates_and_name:true,
       gradebook_pilot:n===2,gradebook_badge:n,passport_pending:n===1?{rabies:'2099-12-01'}:{}}));
     state.data={...state.data,dogs:state.data.dogs.map(d=>({...d,active:true})),
       vaccination_proofs:[1,2,2,3].map((n,i)=>({id:900+i,dog_id:n,image_url:'https://inbox.fixture/storage/fixture-dog.png?test='+i})),
       passport_scope_v623:{account_id:id,dogs:grants,visits:[{visit_id:44,dog_id:2}]}};
     state.selectedDogId=2;renderAll();
   },id);
   await enabled('scoped-owner-v623');
   await page.waitForFunction(()=>window.customerBellinBookingPreview());
   assert.deepEqual(await page.evaluate(()=>[gradebookNoticeDogV623(state.data,44),gradebookNoticeDogV623(state.data,55),
     passportScopeV623(state.data).gradebook_badge,!!passportScopeV623(state.data).passport_pending.rabies]),[2,null,2,false]);
   await open();
   await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
    const archive=page.locator('.passport-archive-v623');
   await archive.locator('summary').click();
   await archive.locator('img').first().waitFor({state:'attached'});
   assert.equal(await archive.locator('img').count(),2);
   await archive.locator('img').first().evaluate(i=>i.decode());
   await archive.locator('button').first().click();
   await archive.locator('dialog[open]').waitFor();
   await page.keyboard.press('+');
   assert.match(await archive.locator('dialog img').evaluate(i=>i.style.transform),/scale\(1\.5\)/);
   await page.keyboard.press('Escape');
   await close();
   await page.evaluate(()=>{state.selectedDogId=1;renderAll()});
   await open();await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click(); await archive.locator('summary').click();
   await archive.locator('img').first().waitFor({state:'attached'});assert.equal(await archive.locator('img').count(),1);
   await page.evaluate(()=>{state.session.user.id='unrelated-v623';renderAll()});
   await archive.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>window.customerBellinBookingPreview()),false);
   await page.evaluate(()=>{const f=window.__scopeFixture;state.session.user.id=f.owner;state.data=f.data;delete window.__scopeFixture;renderAll()});
 }
 await page.evaluate(id=>{state.session.user.id=id;state.selectedDogId=1;renderAll();},preview);await page.waitForFunction(()=>window.customerBellinBookingPreview());
 await verifyPhotoEditor(page,width);
 await verifyProfileSummaryAppearance(page,width);
 await verifyAssignedGuide(page,width);
 assert.equal(errors.some(e=>/passport-extras|module script|Content Security/.test(e)),false,errors.join('; '));
 console.log('PASS '+engine.name()+' '+width+' assembled app mount, scoped JWT API, no demo writes and manual chip/prevention');
 await context.close();
 }
 } finally {await browser?.close()}
})().catch(e=>{console.error(e);process.exit(1)});

async function verifyAssignedGuide(page,width){
 const el=s=>page.locator(s);
 await page.evaluate(async()=>{
   window.__extrasMode='denied';
   ensurePushState=async()=>{};
   readActiveCustomerTermsV146=async()=>null;
   const dog=state.data.dogs[0];
   Object.assign(dog,{photo_path:null,photo_url:null,breed:null,birth_date:null,neutered:null});
   state.data.dog_onboarding=state.data.dog_onboarding.filter(d=>d.dog_id!==1);
   state.data.vaccinations=state.data.vaccinations.filter(d=>d.dog_id!==1);
   state.data.vaccination_proofs=state.data.vaccination_proofs.filter(d=>d.dog_id!==1);
   const original=api;
   window.__writes=[];
   api=async p=>{
     if(!p)return {...state.data,dogs:state.data.dogs.map(d=>({...d}))};
     if(p.action==='save_dog'){window.__writes.push(p);return {data:{customer_name:p.customer_name}}}
     if(p.action==='get_passport_vet')return {data:null};
     if(p.action==='get_passport_vaccine')return {data:{writes_enabled:true}};
     return original(p);
   };
   renderAll();
   await window.__assignedRun();
 });
 await el('#dogDetailsOnboardingFillV75').click();
 const form=el('#passportDogDetails'),photo=form.locator('.passport-photo');
 await form.waitFor();
 assert.equal(await form.locator(':is(input,textarea):focus').count(),0);
 assert.equal(await form.locator('[name=neutered]').inputValue(),'');
 assert.equal(await photo.locator('.bellin-photo-fallback-mark').textContent(),'🐾');
 const slot=()=>photo.evaluate(el=>[el.offsetTop,el.offsetHeight,el.offsetWidth,el.parentElement.nextElementSibling.offsetTop]);
 const before=await slot();
 const guideFits=async()=>assert(await el('.bellin-guide-actions').evaluate(bar=>{
   const box=bar.getBoundingClientRect();
   return box.width>0&&box.left>=0&&box.right<=innerWidth+1&&Array.from(bar.querySelectorAll('button:not([hidden])')).every(b=>{
     const r=b.getBoundingClientRect();return r.width>0&&r.left>=box.left-1&&r.right<=box.right+1&&r.height>=44&&b.scrollWidth<=b.clientWidth+1;
   });
 }),'All registration controls fit the viewport at '+width);
 await guideFits();
 let release;
 const held=new Promise(resolve=>release=resolve);
 await page.route('**/portrait-test-*',async r=>{
   if(r.request().url().endsWith('bad'))return r.abort();
   await held;return r.fulfill({body:fs.readFileSync('bella-pilot-v450.webp'),contentType:'image/webp'});
 });
 const update=kind=>page.evaluate(kind=>{
   Object.assign(state.data.dogs[0],{photo_path:'test/'+kind,photo_url:location.origin+'/portrait-test-'+kind,photo_updated_at:kind});
   renderAll();
 },kind);
 const verifyPaws=async()=>{
   const mark=photo.locator('.bellin-photo-fallback-mark');
   await mark.waitFor({state:'visible'});
   assert.equal(await mark.textContent(),'🐾');
   const px=await mark.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
   assert(px>=29&&px<=36,engine.name()+' '+width+' fallback size '+px);
 };
 await update('bad');
 // The image error replaces the loading mark. Measure its connected replacement.
 await page.waitForFunction(()=>!document.querySelector('.passport-photo img'));
 await verifyPaws();
 assert.deepEqual(await slot(),before);
 await update('good');await photo.locator('img').waitFor({state:'attached'});
 await verifyPaws();
 assert.deepEqual(await slot(),before);release();
 await photo.locator('img').waitFor();assert.deepEqual(await slot(),before);
 await form.locator('[name=breed]').fill('Fixture');
 await form.locator('[name=birth_date]').fill('2023-02-01');
 await form.locator('[data-choice=true]').click();
 await el('.bellin-guide-actions .proof-slide').press('Enter');
 await el('#passportDogDetails[data-dog-guide-step="2"]').waitFor();await guideFits();await el('.bellin-guide-actions').getByRole('button',{name:'Preskočiť čip'}).click();await el('#passportDogDetails[data-dog-guide-step="3"]').waitFor();await guideFits();
 await el('.bellin-guide-actions .proof-slide').press('Enter');await el('#passportDogDetails[data-dog-guide-step="4"]').waitFor();await guideFits();
 await el('.bellin-guide-actions .proof-slide').press('Enter');
 await el('[data-assigned-guide=vaccinations]').waitFor();
 await el('#passportVet').getByText(/Nepovinné/).waitFor();
 await el('#passportVet .bella-vet-add').click();
 await el('#bellaVetClose').click();
 assert.deepEqual(await page.evaluate(()=>window.__writes.map(d=>[d.dog_id,d.neutered])),[[1,true]]);
 await el('#passportVaccine-infectious button').click();
 const modal=el('#passportVaccineDialogV503');
 await modal.locator('input[type=file]').waitFor({state:'attached'});
 await modal.evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished.catch(()=>{}))));assert(await modal.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=14&&Math.abs(r.bottom-innerHeight)<3&&Math.abs(r.left+r.right-innerWidth)<3;}));
 await modal.locator('header button').click();
 await el('.bellin-guide-actions').getByText('Neskôr').click();
 await el('#customerPassportPageV500').waitFor({state:'detached'});
 assert(await page.evaluate(()=>bookingVaccineProblemsV307().some(x=>x.dog.id===1)));
 await el('#bookingDockDogV485').click();
 await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
  await el('#passportVaccine-infectious button').click();
 await modal.getByText('Nahrať fotku').waitFor();
 await modal.locator('header button').click();await el('#customerPassportBackV500').click();
 console.log('PASS assigned dog, photo failure/slow, single write, deferred proof, booking gate',width);
}

async function verifyPhotoEditor(page,width){
 const passport=page.locator('#customerPassportPageV500'),open=()=>page.locator('#bookingDockDogV485').click();
 const fields=passport.locator('#passportDogDetails'),portrait=fields.locator('.passport-portrait');
 const edit=fields.getByRole('button',{name:'Upraviť údaje psíka'}),sheet=fields.locator('dialog[data-passport-photo-editor]');
 const current=()=>portrait.evaluate(e=>{const r=e.getBoundingClientRect(),img=e.querySelector('img');return {width:r.width,height:r.height,fit:getComputedStyle(img).objectFit,pos:getComputedStyle(img).objectPosition,src:img.currentSrc};});
 const previous=await page.evaluate(()=>document.documentElement.getAttribute('data-customer-theme'));
 await open();await portrait.locator('img').waitFor();
 try{for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.setAttribute('data-customer-theme',t),theme);
   const before=await current();await portrait.evaluate(e=>e.dataset.fixtureSamePortrait='');await edit.click();await sheet.waitFor();
   assert.equal(await sheet.locator('.passport-portrait[data-fixture-same-portrait]').count(),1,'move the actual current photo, not a second decode');
   const after=await current();assert(await sheet.locator('.passport-photo').evaluate(e=>{const b=getComputedStyle(e,'::before'),i=e.querySelector('img');return b.content==='none'&&getComputedStyle(i).filter==='none'&&getComputedStyle(i).objectFit==='cover'&&getComputedStyle(i).transform==='none'}));assert(after.height===112&&after.width===112&&after.height<before.height&&before.fit===after.fit&&after.pos==='50% 25%'&&before.src===after.src,JSON.stringify({before,after,theme,width}));
   const placement=await sheet.evaluate(d=>{const box=e=>e.getBoundingClientRect(),photo=d.querySelector('.passport-portrait'),img=photo.querySelector('img'),p=box(photo),action=d.querySelector('.passport-portrait-tools button'),a=box(action),name=box(d.querySelector('[name=customer_name]')),breed=box(d.querySelector('[name=breed]')),allergy=box(d.querySelector('[name=allergies]')),birth=box(d.querySelector('[name=birth_date]')),weight=box(d.querySelector('[name=weight_kg]'));const edge=(l,r)=>Math.abs(l.left-name.left)<=1&&Math.abs(r.right-name.right)<=1;return {aligned:edge(name,breed)&&edge(birth,weight)&&edge(allergy,allergy)&&name.bottom<breed.top&&Math.abs(name.width-breed.width)<=1,centered:Math.abs(p.left+p.right-d.getBoundingClientRect().left-d.getBoundingClientRect().right)<=1,action:a.top<p.bottom&&a.bottom>=p.bottom&&a.left>p.left+p.width/2&&a.left<p.right&&a.width>=44&&getComputedStyle(action).fontSize==="0px"&&action.textContent.trim().length>0&&a.height>=44&&getComputedStyle(action).textDecorationLine==='none'&&getComputedStyle(action,'::after').backgroundImage!=='none',sharp:getComputedStyle(img).filter==='none'&&img.naturalWidth>0&&img.naturalHeight>0,fit:getComputedStyle(img).objectFit==='cover',birth:birth.width>=136&&birth.right<weight.left,geometry:[p,name,breed,weight,birth,allergy].map(r=>[r.left,r.right,r.width])};});assert(Object.entries(placement).filter(([k])=>k!=='geometry').every(([,v])=>v),JSON.stringify({placement,theme,width}));
   const choices=await sheet.locator('.passport-pair').evaluateAll(nodes=>nodes.map(n=>({background:getComputedStyle(n).backgroundColor,underlay:getComputedStyle(n.closest(".passport-preview-field")).backgroundColor,edge:getComputedStyle(n.closest(".passport-preview-field")).borderTopColor,buttons:[...n.querySelectorAll('button')].map(b=>({picked:b.getAttribute('aria-pressed'),bg:getComputedStyle(b).backgroundColor,edge:getComputedStyle(b).borderTopWidth,box:b.getBoundingClientRect().height}))})));
   assert.equal(choices.length,2);assert(choices.every(g=>g.background!=='rgba(0, 0, 0, 0)'&&g.underlay==='rgba(0, 0, 0, 0)'&&g.buttons.every(b=>b.box>=44&&b.edge==='0px'&&(b.picked==='true'?b.bg!==g.background&&b.bg!=='rgba(0, 0, 0, 0)':b.bg==='rgba(0, 0, 0, 0)'))),JSON.stringify({theme,choices}));
   const photoTrigger=sheet.getByRole('button',{name:'Zmeniť fotku'});await photoTrigger.click();const chooser=page.locator('dialog.passport-photo-layer-v605[open] #photoActionsModalV89');await chooser.waitFor();
   await chooser.locator('.photo-actions-card-v89').evaluate(card=>Promise.all(card.getAnimations().map(a=>a.finished.catch(()=>{}))));
   const chooserGeometry=await chooser.evaluate(e=>{const box=x=>x.getBoundingClientRect(),card=box(e.querySelector('.photo-actions-card-v89')),left=box(e.querySelector('#photoEditCurrentV89')),right=box(e.querySelector('#photoReplaceV89')),del=e.querySelector('#photoDeleteV89'),x=e.querySelector('#photoActionsCloseV89'),r=box(x);return {center:Math.abs(card.bottom+card.top-innerHeight)<=2&&Math.abs(card.left+card.right-innerWidth)<=2&&card.left>=15&&card.right<=innerWidth-15,side:Math.abs(left.top-right.top)<=1&&left.right<=right.left&&left.height>=44&&right.height>=44,delete:box(del).top>=Math.max(left.bottom,right.bottom)&&getComputedStyle(del).backgroundColor==='rgba(0, 0, 0, 0)',close:r.height>=44&&getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(x).borderTopWidth==='0px'&&getComputedStyle(x).outlineStyle==='none'}});assert(Object.values(chooserGeometry).every(Boolean),JSON.stringify({chooserGeometry,theme,width}));
   await page.keyboard.press('Tab');await chooser.locator('#photoActionsCloseV89').focus();assert(await chooser.locator('#photoActionsCloseV89').evaluate(x=>x.matches(':focus-visible')&&getComputedStyle(x).outlineStyle!=='none'));
   await chooser.locator('#photoActionsCloseV89').tap();await chooser.waitFor({state:'detached'});assert(await sheet.isVisible());assert(await photoTrigger.isVisible());
   await page.keyboard.press('Tab');await sheet.locator('[data-choice=male]').focus();assert(await sheet.locator('[data-choice=male]').evaluate(e=>e.matches(':focus-visible')&&getComputedStyle(e).outlineStyle!=='none'));
   const picked=sheet.locator('[name=sex]');const savedSex=await picked.inputValue();await sheet.locator('[data-choice=male]').tap();assert(await sheet.locator('[data-choice=male]').evaluate(e=>getComputedStyle(e).outlineStyle==='none'),'touch choice has no keyboard outline');await sheet.locator('[data-choice='+savedSex+']').tap();
   await sheet.locator('button[type=submit]').scrollIntoViewIfNeeded();assert(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.querySelector('button[type=submit]').getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1));
   await sheet.locator('h2').scrollIntoViewIfNeeded();if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-photo-'+theme+'.png'});
   await page.keyboard.press('Escape');await sheet.waitFor({state:'detached'});assert.equal(await portrait.count(),1);
 }}finally{await page.evaluate(t=>t===null?document.documentElement.removeAttribute('data-customer-theme'):document.documentElement.setAttribute('data-customer-theme',t),previous);}
 await page.evaluate(()=>{window.__photoOwner=state.session.user.id;window.__photoCalls=[];window.__photoFail=true;window.__photoBootstrap=0;window.__photoPriorFetch=window.fetch;window.__photoPriorBootstrap=bootstrap;const orig=window.fetch;window.fetch=async(url,opts={})=>{let p;try{p=JSON.parse(opts.body)}catch{};if(p?.action!=='upload_dog_photo')return orig(url,opts);window.__photoCalls.push({dog_id:p.dog_id,photo_scope:p.photo_scope,jpeg:p.image_data.startsWith('data:image/jpeg;base64,'),token:opts.headers.Authorization});return new Response(JSON.stringify(window.__photoFail?{error:'fixture failure'}:{ok:true}),{status:window.__photoFail?403:200});};bootstrap=async()=>{window.__photoBootstrap++;Object.assign(state.data.dogs[0],{photo_path:'fixture/updated',photo_updated_at:'fixture-update'});renderAll();};});
 const photo=sheet.getByRole('button',{name:'Zmeniť fotku'}),actions=page.locator('dialog.passport-photo-layer-v605[open] #photoActionsModalV89'),crop=page.locator('dialog.passport-photo-layer-v605[open] #photoCropModal');
 const pick=async()=>{await photo.click();await actions.waitFor();await actions.locator('.photo-actions-card-v89').evaluate(card=>Promise.all(card.getAnimations().map(a=>a.finished.catch(()=>{}))));const replace=actions.locator('#photoReplaceV89');await replace.click({trial:true});assert(await replace.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&el.contains(hit)}),'replacement stays genuinely hittable after the sheet enters');await actions.locator('input[type=file]').setInputFiles({name:'fixture.webp',mimeType:'image/webp',buffer:fs.readFileSync('bella-pilot-v450.webp')});await crop.waitFor();};
 try{
   await edit.click();await pick();
   await crop.locator('.photo-modal-card').evaluate(card=>Promise.all(card.getAnimations().map(a=>a.finished.catch(()=>{}))));
   const cropGeometry=await crop.evaluate(e=>{const box=x=>x.getBoundingClientRect(),card=box(e.querySelector('.photo-modal-card')),canvas=e.querySelector('canvas'),shell=box(canvas),hint=e.querySelector('.bellin-crop-hint'),cancel=e.querySelector('#photoCropCancel'),save=e.querySelector('#photoCropSave'),x=e.querySelector('#photoCropClose');return {bottom:Math.abs(card.bottom-innerHeight)<=1,square:Math.abs(shell.width-shell.height)<=1,overlay:!!hint&&getComputedStyle(hint).pointerEvents==='none'&&canvas.getAttribute('aria-describedby')==='bellinPhotoCropHelp',cta:Math.abs(box(save).width-box(cancel).width)<=1&&box(save).height>=44&&box(cancel).height>=44&&getComputedStyle(cancel).backgroundColor==='rgba(0, 0, 0, 0)',close:box(x).height>=44&&getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(x).outlineStyle==='none'}});assert(Object.values(cropGeometry).every(Boolean),JSON.stringify({cropGeometry,width}));
   await crop.locator('canvas').tap();assert.equal(await crop.locator('.bellin-crop-hint').count(),0,'gesture dismisses non-interactive hint without closing crop');
   const exports=await page.evaluate(async()=>{
      const prior=state.photoEdit,target=prior.passportTarget,results=[];
      try{for(const [w,h,zoom,noise] of [[1600,1200,1,false],[180,120,1,false],[1600,1600,1,true],[1600,1200,2,false]]){
        const source=document.createElement('canvas');source.width=w;source.height=h;const ctx=source.getContext('2d');
        if(noise){const d=ctx.createImageData(w,h);let n=1;for(let i=0;i<d.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)|0;d.data[i]=n>>>24;n=(Math.imul(n,1664525)+1013904223)|0;d.data[i+1]=n>>>24;n=(Math.imul(n,1664525)+1013904223)|0;d.data[i+2]=n>>>24;d.data[i+3]=255;}ctx.putImageData(d,0,0);}else{ctx.fillStyle='#ff0000';ctx.fillRect(0,0,w/2,h);ctx.fillStyle='#0000ff';ctx.fillRect(w/2,0,w/2,h);}
        state.photoEdit={...prior,img:source,zoom,ox:0,oy:0,passportTarget:target};clampPhotoOffset(true);
        const data=photoJpegData(),img=new Image();img.src=data;await img.decode();const probe=document.createElement('canvas');probe.width=2;probe.height=1;probe.getContext('2d').drawImage(img,0,0,2,1);const px=probe.getContext('2d').getImageData(0,0,2,1).data;
        results.push({size:img.naturalWidth,height:img.naturalHeight,bytes:atob(data.split(',')[1]).length,crop:noise||px[0]>px[2]&&px[6]>px[4],jpeg:data.startsWith('data:image/jpeg;base64,')});
      }
      state.photoEdit={...prior,passportTarget:null};const ordinary=photoJpegData(),img=new Image();img.src=ordinary;await img.decode();results.push({ordinary:img.naturalWidth});
      }finally{state.photoEdit=prior;drawPhotoCrop();}return results;
   });assert.deepEqual(exports.map(x=>x.size||x.ordinary),[1080,120,1080,600,640]);assert(exports.slice(0,4).every(x=>x.size===x.height&&x.bytes<900000&&x.crop&&x.jpeg),JSON.stringify(exports));
   await crop.locator('#photoCropCancel').click();await crop.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.__photoCalls.length),0);assert(await sheet.isVisible());assert(await photo.evaluate(e=>document.activeElement===e&&e.hasAttribute('data-photo-pointer-return')&&getComputedStyle(e).outlineStyle==='none'));await photo.press('ArrowRight');assert(await photo.evaluate(e=>document.activeElement===e&&!e.hasAttribute('data-photo-pointer-return')&&!e.style.getPropertyValue('outline')),'keyboard interaction restores original styling while focus remains');await page.keyboard.press('Tab');assert(await photo.evaluate(e=>document.activeElement!==e),'Tab still navigates away normally');await photo.press('Enter');await actions.waitFor();await page.keyboard.press('Escape');await actions.waitFor({state:'detached'});assert(await photo.evaluate(e=>document.activeElement===e&&!e.hasAttribute('data-photo-pointer-return')&&getComputedStyle(e).outlineStyle==='solid'&&parseFloat(getComputedStyle(e).outlineWidth)>=2));
   await pick();await crop.locator('#photoCropSave').click();await crop.locator('#photoCropErrorV554').waitFor();assert.equal(await page.evaluate(()=>window.__photoCalls.length),1);assert(await crop.isVisible());
   await page.evaluate(()=>window.__photoFail=false);await crop.locator('#photoCropSave').click();await crop.waitFor({state:'detached'});await page.waitForFunction(()=>window.__photoBootstrap===1);assert(await sheet.isVisible());assert.deepEqual(await page.evaluate(()=>window.__photoCalls),[1,2].map(()=>({dog_id:1,photo_scope:'account',jpeg:true,token:'Bearer fixture'})));assert(await portrait.locator('img').isVisible());
   await pick();await page.evaluate(()=>{state.selectedDogId=2;renderDog();});await passport.waitFor({state:'detached'});await crop.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.__photoCalls.length),2,'dog change never uploads pending crop');assert.equal(await page.locator('dialog.passport-photo-layer-v605').count(),0);
   await page.evaluate(()=>{state.selectedDogId=1;renderAll();});await page.waitForFunction(()=>window.customerBellinBookingPreview());await open();await edit.click();await photo.click();await actions.waitFor();
   await page.evaluate(id=>{state.session.user.id=id;renderAll();},ordinary);await passport.waitFor({state:'detached'});await actions.waitFor({state:'detached'});assert.equal(await page.locator('dialog.passport-photo-layer-v605').count(),0);assert.equal(await page.evaluate(()=>window.__photoCalls.length),2,'account switch never uploads pending selection');
 }finally{await page.evaluate(()=>{window.fetch=window.__photoPriorFetch;bootstrap=window.__photoPriorBootstrap;state.session.user.id=window.__photoOwner;state.selectedDogId=1;renderAll();});}
 console.log('PASS actual passport current portrait, segmented controls, photo upload/cancel/retry and owner scope',engine.name(),width);
}
async function verifyProfileSummaryAppearance(page,width){
  const open=()=>page.locator('#bookingDockDogV485').click(),close=()=>page.locator('#customerPassportBackV500').click();
  const original=await page.evaluate(()=>({dog:{...state.data.dogs[0]},theme:document.documentElement.getAttribute('data-customer-theme')}));
  await page.evaluate(()=>{Object.assign(state.data.dogs[0],{name:'Daisy',birth_date:'2019-11-07',breed:'Weimarský stavač',weight_kg:25,sex:'female',neutered:true,allergies:null,temperament:null});state.data={...state.data};renderAll();});
  await open();await page.locator('.passport-profile-caption').waitFor();await page.locator('[data-chip-summary]').waitFor();
  try{
  const inspect=()=>page.locator('#passportDogDetails').evaluate(form=>{
    const cap=form.querySelector('.passport-profile-caption'),photo=form.querySelector('.passport-portrait'),facts=cap.querySelector('.profile-facts'),note=form.querySelector('[data-passport-note-key=allergies] [data-preview-read]'),temperament=form.querySelector('[data-passport-note-key=temperament] [data-preview-read]'),sheet=form.querySelector('[data-passport-dog-fields]'),row=form.querySelector('[data-chip-allergies-row]'),copy=row.querySelector('[data-chip-summary] button'),add=row.querySelector('.profile-allergy-edit');
    const a=cap.getBoundingClientRect(),b=photo.getBoundingClientRect(),r=form.getBoundingClientRect(),n=note.getBoundingClientRect(),d=add.getBoundingClientRect();
    const vaccines=form.parentElement.querySelector('#customerPassportVaccinesV501'),head=vaccines.querySelector('#passportVaccinesTitleV570').getBoundingClientRect(),vaccineCards=[...vaccines.querySelector('.bellin-vaccine-carousel').querySelectorAll('.passport-vaccine')].map(e=>e.getBoundingClientRect()),prevTitle=vaccines.querySelector('[data-passport-prevention-cards]>h4').getBoundingClientRect(),prevCard=vaccines.querySelector('[data-passport-prevention-cards] .care-card').getBoundingClientRect();const rhythm=[head.top-vaccines.getBoundingClientRect().top,vaccineCards[0].top-head.bottom,prevTitle.top-Math.max(...vaccineCards.map(x=>x.bottom)),prevCard.top-prevTitle.bottom];
    const boxes=[...cap.querySelectorAll('.profile-name,.profile-breed,.profile-facts small,.profile-facts strong'),note,temperament];
    return {ok:a.top>=b.top-1&&Math.abs(a.bottom-b.bottom)<=2&&a.left>=r.left-1&&a.right<=r.right+1&&boxes.every(el=>{const range=document.createRange();range.selectNodeContents(el);const boundary=(cap.contains(el)?cap:row).getBoundingClientRect();return el.scrollWidth<=el.clientWidth+1&&[...range.getClientRects()].every(r=>r.left>=boundary.left-1&&r.right<=boundary.right+1&&r.top>=boundary.top-1&&r.bottom<=boundary.bottom+1)&&((getComputedStyle(el).overflowY==="visible")||el.scrollHeight<=el.clientHeight+1);})&&note===add&&temperament.getBoundingClientRect().bottom<=n.top+1&&row.querySelector('[data-passport-chip-slot]').getBoundingClientRect().bottom<=temperament.getBoundingClientRect().top+1&&Math.abs(n.left-d.left)<=1&&copy.getBoundingClientRect().width>=44&&add.getBoundingClientRect().height>=44&&getComputedStyle(sheet).backgroundColor==='rgba(0, 0, 0, 0)'&&facts.children.length===3&&form.scrollWidth<=form.clientWidth+1,caption:a.toJSON(),photo:b.toJSON(),card:r.toJSON(),note:n.toJSON(),add:d.toJSON(),rhythm,columns:getComputedStyle(row).gridTemplateColumns,boxes:boxes.map(e=>({text:e.textContent.slice(0,20),w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight,display:getComputedStyle(e).display})),sheet:getComputedStyle(sheet).backgroundColor,form:[form.clientWidth,form.scrollWidth],copy:copy.getBoundingClientRect().toJSON(),values:[...cap.querySelectorAll('.profile-facts strong')].map(e=>e.textContent),name:cap.querySelector('.profile-name').textContent,breed:cap.querySelector('.profile-breed').textContent};
  });
  const switchDog=async change=>{
    await close();
    await page.evaluate(change=>{Object.assign(state.data.dogs[0],change);state.data={...state.data};renderAll();},change);
    await open();await page.locator('.passport-profile-caption').waitFor();await page.locator('[data-chip-summary]').waitFor();
  };
  for(const theme of ['light','dark']){
    await page.evaluate(theme=>document.documentElement.setAttribute('data-customer-theme',theme),theme);
    await page.waitForTimeout(100);
    const normal=await inspect();await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click(); normal.rhythm=await page.locator('#customerPassportVaccinesV501').evaluate(vaccines=>{const head=vaccines.querySelector('#passportVaccinesTitleV570').getBoundingClientRect(),cards=[...vaccines.querySelector('.bellin-vaccine-carousel').querySelectorAll('.passport-vaccine')].map(e=>e.getBoundingClientRect()),title=vaccines.querySelector('[data-passport-prevention-cards]>h4').getBoundingClientRect(),card=vaccines.querySelector('[data-passport-prevention-cards] .care-card').getBoundingClientRect();return [head.top-vaccines.getBoundingClientRect().top,cards[0].top-head.bottom,title.top-Math.max(...cards.map(x=>x.bottom)),card.top-title.bottom]});await page.locator('.bella-passport-sections button[aria-controls=passportDogDetails]').click(); assert(await page.locator('#passportDogDetails').evaluate(form=>{const chip=form.querySelector('[data-chip-allergies-row]>[data-passport-chip-slot]'),allergy=form.querySelector('[data-chip-allergies-row]>[data-passport-note-key=allergies]'),temperament=form.querySelector('[data-chip-allergies-row]>[data-passport-note-key=temperament]'),photo=form.querySelector('.passport-photo'),img=photo.querySelector('img');return getComputedStyle(chip).borderBottomWidth==='0px'&&getComputedStyle(temperament).borderBottomWidth==='0px'&&getComputedStyle(allergy).borderBottomWidth==='0px'&&getComputedStyle(photo,'::before').content==='none'&&getComputedStyle(img).objectFit==='cover'&&getComputedStyle(img).filter==='none';}));assert(normal.ok,JSON.stringify({normal,theme,width}));assert.deepEqual(normal.values,['7 rokov','25 kg','7. 11. 2019']);assert(Math.abs(normal.rhythm[0]-17)<=1&&normal.rhythm.slice(1).every(g=>Math.round(g*100)/100>=7&&Math.round(g*100)/100<=15)&&Math.abs(normal.rhythm[1]-normal.rhythm[3])<=1,JSON.stringify({rhythm:normal.rhythm,theme,width}));
    await page.locator('.profile-allergy-edit').click();await page.locator('dialog[data-passport-photo-editor]').waitFor();await page.keyboard.press('Escape');
    await switchDog({name:'Daisy',breed:null,birth_date:null,weight_kg:null,sex:null,neutered:null,allergies:null,temperament:null});
    const missing=await inspect();assert(missing.ok&&missing.values.every(v=>v==='—')&&missing.breed==='—',JSON.stringify({missing,theme,width}));
    await switchDog({name:'Daisy-with-'+'verylong'.repeat(10),breed:'Weimarský stavač '+('dlhoprstý '.repeat(12)),birth_date:'2019-11-07',weight_kg:125.7,sex:'male',neutered:false,allergies:('Dlhá poznámka o alergii a obmedzeniach. '.repeat(8)),temperament:'Povaha: '+('zvedavá a pokojná. '.repeat(12))});
    const long=await inspect();assert(long.ok&&long.breed.includes('Kastrácia: nie'),JSON.stringify({long,theme,width}));
    await page.evaluate(()=>document.documentElement.style.fontSize='24px');
    try{const large=await inspect();assert(large.ok,JSON.stringify({large,theme,width}));}
    finally{await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));}
    await switchDog({name:'Daisy',birth_date:'2019-11-07',breed:'Weimarský stavač',weight_kg:25,sex:'female',neutered:true,allergies:null,temperament:null});
    if(width===390){if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-390-profile-final-'+theme+'.png'});await page.setViewportSize({width:844,height:390});const landscape=await inspect();assert(landscape.ok,JSON.stringify({landscape,theme,width}));await page.setViewportSize({width,height:844});}
    console.log('PASS profile summary',engine.name(),width,theme,normal.columns,long.columns);
  }

  }finally{
    if(await page.locator('#customerPassportPageV500').count())await close();
    await page.evaluate(original=>{state.data.dogs[0]=original.dog;state.data={...state.data};renderAll();if(original.theme===null)document.documentElement.removeAttribute('data-customer-theme');else document.documentElement.setAttribute('data-customer-theme',original.theme);},original);
  }
}