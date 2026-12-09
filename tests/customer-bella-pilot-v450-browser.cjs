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
 for(const dogs of [1,2])for(const width of [320,390]){
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png'))return route.fulfill({body:fs.readFileSync('bella-pilot-v450.webp'),contentType:'image/webp'});
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.addInitScript(width=>{
    const orientation=new EventTarget();
    orientation.type='portrait-primary';
    orientation.lock=async value=>{window.__portraitLockRequests.push(value);throw new DOMException('Unavailable in fixture','NotSupportedError');};
    Object.defineProperty(navigator,'standalone',{value:true});
    Object.defineProperties(screen,{width:{value:width},height:{value:844},orientation:{value:orientation}});
    window.__portraitLockRequests=[];
  },width);
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);

 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-28T08:00:00.000Z';state.data.availability.days=Array.from({length:5},(_,i)=>({date:['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04'][i],capacity:11,occupied:[2,7,10,11,0][i],available:[9,4,1,0,11][i],bookings_open:i!==4}));state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-03',valid_until:'2026-12-23'}];renderAll();});
 // WebKit can return an empty computed style while the optical host is reparented.
 // Resolve the current connected host in one browser turn; still assert the actual color.
 async function noticeBackground(){
   const handle=await page.waitForFunction(()=>{
     const host=document.getElementById('customerNoticeOverviewV376');
     if(!host?.isConnected||!host.querySelector(':scope > .lg-v3-material'))return false;
     const color=getComputedStyle(host).backgroundColor;
     return color?{color}:false;
   },null,{timeout:5000});
   try{return (await handle.jsonValue()).color;}finally{await handle.dispose();}
 }
 const verifyValidityCycle=async(locator)=>{
  assert.deepEqual(await locator.evaluate(el=>{
   const d=el.querySelector('.validity-date-v503'),l=el.querySelector('.validity-left-v503');
   const animations=[...d.getAnimations(),...l.getAnimations()];
   const phase=ms=>{for(const a of animations){a.pause();a.currentTime=ms;}return [getComputedStyle(d).visibility,getComputedStyle(l).visibility,el.getBoundingClientRect().width];};
   const first=phase(5999),second=phase(6000),again=phase(12000);
   for(const a of animations){a.currentTime=0;a.play();}
   return {first:first.slice(0,2),second:second.slice(0,2),again:again.slice(0,2),steady:first[2]===second[2]&&second[2]===again[2]};
  }),{first:['visible','hidden'],second:['hidden','visible'],again:['visible','hidden'],steady:true});
 };
 const count=()=>page.locator('#customerBellaPilotV450').count();
 const meter=page.locator('#designTicket .design-pass-meter-v452');
 await meter.waitFor({state:'visible'});
 assert.equal(await page.locator('#designTicket').evaluate(el=>el.classList.contains('design-pass-stack-v459')),true,'public pass stack for ordinary account');
 assert.equal(await count(),0,'ordinary account has no Bella');
 assert.equal(await page.locator('#customerPassportOpenV500,#customerPassportPageV500,#customerPassportOverviewV501').count(),0,'ordinary accounts cannot access pilot UI');
 assert.equal(await page.locator('#designTicket .design-pass-preview-v463').count(),0,'ordinary account has no owner sample');
 // The ordinary account still uses the original bundled vaccination views.
 await page.evaluate(()=>openDogDetails('vaccinations'));
 const ordinaryVaccines=page.locator('#dogDetailsModal');
 assert.equal(await ordinaryVaccines.getAttribute('data-vaccine-view'),'summary');
 for(const id of ['rabiesUntil','infectiousUntil','kennelUntil']){
   assert.equal(await ordinaryVaccines.locator('#'+id).inputValue(),'2099-12-31');
 }
 await ordinaryVaccines.locator('#vaccWizardEditV470').click();
 assert.equal(await ordinaryVaccines.getAttribute('data-vaccine-view'),'photos');
 assert.equal(await page.locator('#passportVaccineDialogV503').count(),0);
 await page.evaluate(()=>closeDogDetails(true));

 await page.evaluate(()=>{window.openBookingPickerV37();window.customerDesignRefreshCalendarV351()});
 assert.equal(await page.locator('.bella-capacity-v450').count(),dogs===2?2:3,'public strips only on days with enough places for selected dogs');
 const onePlace=page.locator('.booking-day-v37[data-date="2026-12-02"]');
 if(dogs===2){
   assert.equal(await page.locator('#bookingPickerDogV37').inputValue(),'both');
   assert.equal(await onePlace.getAttribute('data-full'),'true');
   assert.equal(await onePlace.locator('.bella-capacity-v450').count(),0);
   await page.locator('[data-compact-dog="1"]').click();
   assert.equal(await onePlace.locator('.bella-capacity-v450').count(),1,'one remaining place is available for one dog');
   await page.locator('[data-compact-dog="both"]').click();
   assert.equal(await onePlace.locator('.bella-capacity-v450').count(),0,'pair needs two places');
 }
 assert(Math.abs(parseFloat(await page.locator('.booking-day-v37[data-date="2026-11-30"] .bella-capacity-v450>i').evaluate(el=>el.style.width))-200/11)<.01);
 // Ordinary active accounts receive the approved public overview immediately.
 await page.evaluate(()=>{window.__noticeFixture=[{id:61,active:true,title:'Otváracie dni počas sviatkov 🟢🔴',body:'Fixture',image_path:'fixture/notice.png',overview_text:'Krátky popis.',valid_from:'2020-01-02',show_in_overview:true},{id:62,active:true,title:'Ďalší oznam',body:'Fixture',valid_from:'2020-01-01',show_in_overview:true}];return loadAnnouncements(true);});
 assert.equal(await page.locator('#customerNoticeOverviewV376').getAttribute('data-pilot-v453'),'true');
 await page.evaluate(()=>{window.closeBookingPickerV305();state.session.user.id='synthetic-overview-owner';renderAll();});
 await meter.waitFor({state:'visible'});
 await page.waitForFunction(()=>document.documentElement.classList.contains('overview-pilot-active-v457'));
 assert.equal(await count(),0,'overview-only account has no Bella');
 const passportTrigger=page.locator('#customerPassportOpenV500');
 const passportPage=page.locator('#customerPassportPageV500');
 const passportNav=page.locator('#bookingDockDogV485');
 await passportTrigger.waitFor({state:'visible'});
 assert.equal(await page.locator('#customerPassportOverviewV501 button').count(),3,'only Bella sees three passport cards');
 assert.match(await passportNav.innerText(),/Preukaz psa/);
 await page.evaluate(()=>document.fonts.ready);
 if(dogs===1){
  const photo=await page.locator('#bookingDogAvatar').boundingBox(),name=await page.locator('#designDogName').boundingBox(),cta=await passportTrigger.boundingBox();
  assert(photo&&name&&cta&&Math.abs(photo.y-name.y)<2&&Math.abs(photo.y+photo.height-cta.y-cta.height)<2,'portrait aligns from name to lower edge of overview CTA');
 }
 // Route through the real dock, not the shared chat DOM or internal handler.
 const dockTap=async selector=>{
   const target=page.locator(selector);await target.waitFor({state:'visible'});
   const b=await target.boundingBox();assert(b&&b.width>0&&b.height>0);
   const x=b.x+b.width/2,y=b.y+b.height/2;
   assert(await page.evaluate(({x,y,selector})=>!!document.elementFromPoint(x,y)?.closest(selector),{x,y,selector}));
   await page.mouse.click(x,y);
 };
 const chat=page.locator('#supportChatModalV52');
 await dockTap('#customerMessagesV363');
 await chat.waitFor({state:'visible'});
 await dockTap('#bookingDockDogV485');
 await passportPage.waitFor({state:'visible'});
 assert.equal(await chat.isVisible(),false,'the chat is closed before the private passport takes the dock');
 await dockTap('#navBooking');
 assert.equal(await passportPage.count(),0);
 assert.equal(await chat.isVisible(),false);
 assert.equal(await page.locator('#appView').evaluate(el=>el.inert),false,'overview resumes interactive');
 assert.equal(await page.locator('#navBooking').getAttribute('aria-current'),'page');

 await passportNav.click();
 await passportPage.waitFor({state:'visible'});
 if(dogs===1&&width===390){
   const guard=page.locator('#customerPortraitGuardV510');
   const setType=type=>page.evaluate(type=>{screen.orientation.type=type;screen.orientation.dispatchEvent(new Event('change'));},type);
   assert((await page.evaluate(()=>window.__portraitLockRequests)).includes('portrait-primary'));
   await page.setViewportSize({width:390,height:330});
   assert.equal(await guard.isVisible(),false,'a keyboard-sized viewport must not look like physical rotation');
   await page.setViewportSize({width:844,height:390});
   await setType('landscape-primary');
   await guard.waitFor({state:'visible'});
   assert.match(await guard.innerText(),/Otočte telefón na výšku/);
   assert.equal(await passportPage.count(),1,'current page stays mounted');
   assert(await guard.evaluate(el=>el.matches(':modal')));
   await page.keyboard.press('Escape');
   assert.equal(await guard.isVisible(),true,'no accidental dismissal sideways');
   await page.setViewportSize({width:390,height:844});
   await setType('portrait-primary');
   await guard.waitFor({state:'hidden'});
   assert.equal(await passportPage.count(),1,'same page resumes upright');
   assert.equal(await passportPage.isVisible(),true);
 }
 assert.equal(await passportPage.locator('.passport-vaccine').count(),3);
 assert.match(await passportPage.locator('.passport-identity').textContent(),/Bella/);
 assert.equal(await page.locator('#bookingDogProfile > #designTicket.passport-embedded-pass').count(),dogs===1?1:0,'only the pilot single-dog overview embeds its existing pass card');
 const shortcuts=await passportPage.locator('.passport-shortcuts button').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().top));
 assert.equal(shortcuts.length,2);assert(Math.abs(shortcuts[0]-shortcuts[1])<2,'report card and visits are side by side');
 const dogEditor=passportPage.locator('.passport-identity-preview-form'),pencil=dogEditor.locator('[data-passport-action=details]');
 await page.evaluate(()=>document.fonts.ready);
 assert(await passportPage.locator('h1').evaluate(el=>getComputedStyle(el).fontFamily.includes('Bella Jakarta')&&document.fonts.check('800 16px "Bella Jakarta"')));
 assert.match(await passportPage.locator('.passport-prevention-preview').innerText(),/Pripravujeme.*nedá|Pripravujeme.*nie je možné/s);
 assert.equal(await passportPage.locator('.passport-prevention-preview button,.passport-prevention-preview input,.passport-prevention-preview progress').count(),0,'never show sample dates, saving or fictional validity');
 const geom=()=>dogEditor.evaluate(form=>{
   const page=form.closest('#customerPassportPageV500');
   return [...form.querySelectorAll('.passport-photo,[data-passport-dog-fields],.passport-preview-data-tile,.passport-extra-preview')].map(e=>{
     const r=e.getBoundingClientRect();return [r.x,r.y+page.scrollTop,r.width,r.height].map(Math.round);
   });
 });
 const dogBefore=await geom();
 assert(shortcuts[0]<dogBefore[0][1],'shortcuts come before the portrait and dog details');
 assert(dogBefore[0][2]/(dogBefore[0][2]+dogBefore[1][2])>=.43,'portrait has more room');
 assert(Math.abs(dogBefore[0][1]-dogBefore[1][1])<=1&&Math.abs(dogBefore[0][3]-dogBefore[1][3])<=1,'photo and dog data align');
 await pencil.click();
 assert.deepEqual(await geom(),dogBefore,'editing keeps the original boxes in both axes');
 assert(await pencil.evaluate(el=>document.activeElement===el),'editing never autofocuses the native calendar');
 assert.equal(await dogEditor.locator('[name=name]').count(),0,'unsupported renaming does not appear saved');
 await dogEditor.locator('[name=breed]').fill('Cancelled value');
 await dogEditor.locator('[data-preview-cancel]').click();
 assert.equal(await dogEditor.getByText('Cancelled value',{exact:true}).count(),0);
 await pencil.click();
 const photoAction=passportPage.locator('[data-passport-action=photo]');
 assert((await photoAction.boundingBox()).width<dogBefore[0][2]*.55,'editing presents a compact photo action');
 await photoAction.click();
 await page.locator('#photoActionsModalV89').waitFor({state:'visible'});
 assert.equal(await page.locator('#dogDetailsModal').isVisible(),false,'photo pencil does not open dog information');
 await page.evaluate(async()=>{
   const owner=state.session.user.id,input=document.getElementById('dogPhotoReplaceNativeV302'),target=input.__passportPhotoTargetV506;
   if(!target||target.dogId!==1||!target.current())throw Error('Missing scoped passport photo intent');
   const original=api;window.__stalePhotoWrites=0;api=(...args)=>{window.__stalePhotoWrites++;return original(...args);};
   state.photoEdit={passportTarget:target};state.session.user.id='synthetic-browser';
   try{await saveCroppedPhoto();}finally{state.session.user.id=owner;api=original;}
 });
 assert.equal(await page.evaluate(()=>window.__stalePhotoWrites),0,'discard a photo if the account changed across native picker/editor');
 await page.locator('#photoActionsCloseV89').click();await page.locator('#photoActionsModalV89').waitFor({state:'hidden'});
 await dogEditor.locator('[name=breed]').fill('Synthetic breed');
 await dogEditor.locator('[name=birth_date]').fill('2019-11-07');
 assert.equal(await page.locator('#dogDetailsModal').isVisible(),false,'fields edit inline without old profile modal');
 await page.evaluate(()=>{const original=api;window.__passportSaved=[];api=body=>body.action==='save_dog'?(window.__passportSaved.push(body),Promise.resolve({data:{linked:true}})):original(body);});
 await dogEditor.locator('[type=submit]').click();
 await passportPage.getByText('Synthetic breed',{exact:true}).waitFor();
 const payload=await page.evaluate(()=>window.__passportSaved[0]);
 assert(payload.dog_id===1&&payload.care_fields_version===2&&payload.dog_name==='Bella'&&!Object.hasOwn(payload,'vaccinations'),'same linked dog; no vaccination write');
 await passportPage.locator('[data-passport-action=reminders]').click();
 await passportPage.locator('.passport-reminders textarea').fill('Kontrola\nPoznámka');
 await passportPage.locator('.passport-reminders button[type=submit]').click();
 assert.deepEqual(await passportPage.locator('.passport-reminder-list li').allTextContents(),['Kontrola','Poznámka']);
 assert(await passportPage.locator('.passport-reminders').evaluate(el=>el.nextElementSibling.matches('.passport-contact')),'personal notes precede owner details');

 assert.equal(await page.locator('.bottom-nav').isVisible(),true,'dedicated card keeps dock visible');
 const home=page.locator('#navBooking');
 assert.equal(await passportPage.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight)<=1),true,'passport extends behind and below dock');
 const contact=passportPage.locator('.passport-contact');
 assert.equal(await contact.evaluate(el=>el.open),false,'contact details are collapsed initially');
 await contact.locator('summary').click();
 assert.equal(await contact.evaluate(el=>el.open),true);
 await contact.locator('[data-passport-action=contact]').click();
 await contact.locator('input[name=full_name]').fill('Synthetic Owner');
 await contact.locator('input[name=phone]').fill('+421901123456');
 await page.evaluate(()=>{const original=api;api=body=>body.action==='save_profile'?(window.__passportSaved.push(body),Promise.resolve({data:body})):original(body);});
 await contact.locator('button[type=submit]').click();
 await contact.getByText('Synthetic Owner',{exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.__passportSaved[1]),{action:'save_profile',full_name:'Synthetic Owner',phone:'+421901123456'});
 await contact.locator('summary').click();
 assert.equal(await passportPage.locator('.passport-chart>div').count(),3);
 assert.equal(await passportPage.locator('.passport-vaccine [data-passport-vaccine]').count(),3);
 assert.match(await passportPage.locator('.passport-extra-preview').innerText(),/Doplnkové informácie.*Alergie.*Povaha/s);
 const vaccineRows=await passportPage.locator('.passport-vaccine').evaluateAll(rows=>rows.map(row=>{
  const meter=row.querySelector('progress').getBoundingClientRect(),cta=row.querySelector('button').getBoundingClientRect(),label=row.querySelector('.passport-vaccine-head');
  return {full:Math.abs(meter.width-cta.width)<=1,beneath:cta.top>=meter.bottom,copy:label.textContent,overflow:label.scrollWidth>label.clientWidth,dot:getComputedStyle(row.querySelector('.passport-progress'),'::after').width==='9px'};
 }));
 for(const row of vaccineRows){assert(row.full&&row.beneath&&!row.overflow&&row.dot);assert.match(row.copy,/Platné do.*Zostáva/s);}
 await verifyValidityCycle(passportPage.locator('#passportVaccine-rabies .validity-cycle-v503'));
 const originalTheme=await page.locator('html').getAttribute('data-customer-theme');
 for(const theme of ['dark','light']){
  await page.locator('html').evaluate((el,value)=>el.setAttribute('data-customer-theme',value),theme);
  assert.equal(await passportNav.locator('span').last().evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)','chosen dog record stays white in both themes');
  const inactive=await home.evaluate(el=>({label:getComputedStyle(el.lastElementChild).color,stroke:getComputedStyle(el.querySelector('path')).stroke}));
  assert.deepEqual(inactive,theme==='dark'?{label:'rgb(255, 244, 251)',stroke:'rgb(255, 244, 251)'}:{label:'rgb(32, 36, 42)',stroke:'rgb(32, 36, 42)'});
 }
 await page.locator('html').evaluate((el,value)=>value===null?el.removeAttribute('data-customer-theme'):el.setAttribute('data-customer-theme',value),originalTheme);
 await passportPage.locator('[data-passport-vaccine="rabies"]').click();
 const vaccineDialog=page.locator('#passportVaccineDialogV503');
 assert.equal(await vaccineDialog.locator('h2').textContent(),'Besnota');
 assert.equal(await vaccineDialog.locator('.passport-existing-editor').count(),0,'single vaccine never links to the bundled editor');
 await page.evaluate(()=>document.dispatchEvent(new Event('chvo-native-back',{cancelable:true})));
 await vaccineDialog.waitFor({state:'detached'});
 assert(await passportPage.isVisible(),'native back dismisses only the vaccine dialog');
 await passportPage.evaluate(el=>el.scrollTop=0);
 if(engine===webkit){
  const syntheticSwipe=async(x)=>passportPage.evaluate((target,x)=>{
   for(const [type,dx] of [['touchstart',0],['touchmove',95],['touchend',95]]){
    const t={identifier:3,clientX:x+dx,clientY:100},event=new Event(type,{bubbles:true,cancelable:true});
    Object.defineProperties(event,{touches:{value:type==='touchend'?[]:[t]},changedTouches:{value:[t]}});
    target.dispatchEvent(event);
   }
  },x);
  await syntheticSwipe(56);assert(await passportPage.isVisible(),'iOS gesture from middle is not back');
  await syntheticSwipe(10);
 }else await page.locator('#customerPassportBackV500').click();
 assert.equal(await passportPage.count(),0,'closing the passport removes the private content');
 await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2026-12-10';renderAll();});
 assert.equal(await page.locator('#customerPassportOverviewV501 button').count(),1,'only the vaccine requiring attention appears when others remain valid');
 const warning=page.locator('#customerPassportOverviewV501 [data-vaccine=rabies]');
 assert.equal(await warning.locator('svg path').count(),2,'triangle includes exclamation mark');
 if(dogs===1){
  for(const id of ['#bookingVaccinationStatus','#bookingVisitCount','#bookingGradebook'])assert.equal(await page.locator(id).isVisible(),false,'legacy detail row stays hidden');
 }
 if(dogs===2){
  assert(await page.locator('[data-dog-panel="2"] .dual-dog-status-v254').isVisible(),'non-pilot dog retains its legacy status');
  assert(await page.locator('[data-dog-panel="2"] .dual-dog-visits-v254').isVisible(),'non-pilot dog retains visit access');
 }
 await warning.click();
 assert.equal(await page.locator('#dogDetailsModal').isVisible(),false,'passport button does not activate the dual-dog editor');
 await page.locator('#passportVaccineDialogV503[open]').waitFor();
 assert.equal(await page.locator('#passportVaccineDialogV503 h2').textContent(),'Besnota');
 await page.locator('#passportVaccineDialogV503 header button').click();
 await page.locator('#customerPassportBackV500').click();
 await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2099-12-31';renderAll();});
 for(const [scenario,date,tone,eligible] of [['no L4',undefined,'valid',true],['L4 missing date',null,'missing',false],['L4 expired','2026-11-27','expired',false],['L4 expires in 21 days','2026-12-19','soon',true]]){
  assert.equal(await page.evaluate(date=>{
   state.data.vaccinations=state.data.vaccinations.filter(v=>v.vaccination_type!=='lepto_l4');
   if(date!==undefined)state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:date});
   renderAll();
   return customerVaccinationsBookingEligibleV470(selectedDog());
  },date),eligible,scenario+' leaves existing booking eligibility unchanged');
  const infectious=page.locator('#customerPassportOverviewV501 [data-vaccine=infectious]');
  assert.equal(await infectious.getAttribute('data-status'),tone,scenario+' overview badge');
  await passportTrigger.click();
  const panel=passportPage.locator('#passportVaccine-infectious');
  assert.equal(await panel.getAttribute('data-status'),tone);
  if(tone==='missing')assert.equal(await panel.locator('progress').count(),0);
  if(tone==='soon')assert.match(await panel.locator('.validity-left-v503').textContent(),/Zostáva 21 dní/);
  await panel.getByRole('button',{name:'Aktualizovať očkovanie'}).click();
  assert.equal(await page.locator('#passportVaccineDialogV503 h2').textContent(),'Infekčné');
  if(tone==='missing')assert.match(await page.locator('#passportVaccineDialogV503 p').innerText(),/leptospiróza/i);
  await page.locator('#passportVaccineDialogV503 header button').click();
  await page.locator('#customerPassportBackV500').click();
 }
 await page.evaluate(()=>{state.data.vaccinations=state.data.vaccinations.filter(v=>v.vaccination_type!=='lepto_l4');renderAll();});
 if(dogs===2){
   await page.evaluate(()=>{state.selectedDogId=2;renderAll()});
   assert.equal(await passportTrigger.count(),0,'other dog does not gain access to Bella passport');
   await page.evaluate(()=>{state.selectedDogId=1;renderAll()});
   await passportTrigger.waitFor({state:'visible'});
 }

 const previewNotice=page.locator('#customerNoticeOverviewV376');
 const previewFirst=previewNotice.locator('[data-announcement-id="61"]');
 await page.waitForFunction(()=>document.getElementById('customerNoticeOverviewV376')?.dataset.pilotV453==='true');
 assert.equal(await previewNotice.locator('.customer-notice-megaphone-v454').textContent(),'📣');
 assert.equal(await previewNotice.locator('.customer-notice-controls-v381').count(),0);
 assert.equal(await previewFirst.locator('.customer-notice-excerpt-v363').textContent(),'Krátky popis.');
 // The public announcement moves during the asynchronous account/pilot redraw.
 // Wait for the existing approved geometry, not an arbitrary sleep or a weaker threshold.
 const excerptSelector='#customerNoticeOverviewV376 [data-announcement-id="61"] .customer-notice-excerpt-v363';
 const excerptGeometry=()=>{const el=document.querySelector('#customerNoticeOverviewV376 [data-announcement-id="61"] .customer-notice-excerpt-v363');if(!el||!el.previousElementSibling)return null;const r=el.getBoundingClientRect(),h=el.previousElementSibling.getBoundingClientRect(),s=getComputedStyle(el);return {font:s.fontSize,gap:r.top-h.bottom,visible:r.width>0&&r.height>0,display:s.display};};
 await page.evaluate(()=>document.fonts?.ready);
 try{await page.waitForFunction(()=>{const el=document.querySelector('#customerNoticeOverviewV376 [data-announcement-id="61"] .customer-notice-excerpt-v363');if(!el||!el.previousElementSibling)return false;const r=el.getBoundingClientRect(),h=el.previousElementSibling.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).fontSize==='11px'&&r.top>=h.bottom+4;},{},{timeout:5000});}
 catch(e){throw Error('Approved announcement excerpt geometry failed: '+JSON.stringify(await page.evaluate(excerptGeometry)),{cause:e});}
 const excerpt=await page.evaluate(excerptGeometry);assert(excerpt&&excerpt.visible&&excerpt.font==='11px'&&excerpt.gap>=4,'slightly larger excerpt with more separation: '+JSON.stringify(excerpt));
 assert.equal(await previewFirst.locator('.customer-notice-head-emoji-v454').textContent(),'🟢🔴');
 assert(await previewFirst.evaluate(el=>{const p=el.querySelector('.customer-notice-thumb-v363').getBoundingClientRect(),t=el.querySelector('.customer-notice-head-v363').getBoundingClientRect();return Math.abs(p.width-p.height)<1&&p.right<=t.left;}),'approved photo on left without Bella');
 await previewNotice.locator(':scope > .lg-v3-material').waitFor({state:'attached'});
 assert.equal(await noticeBackground(),'rgba(0, 0, 0, 0)');
 assert.match(await page.locator('#designTicket .design-validity').textContent(),/^Využite do .*23\.\s*12/);
 assert(await meter.evaluate(el=>{
   const r=el.closest('#designTicket'),head=r.querySelector('.design-ticket-head'),paws=r.querySelector('.design-paws'),usage=r.querySelector('.design-ticket-usage'),badge=r.querySelector('.design-validity'),m=el.getBoundingClientRect(),b=badge.getBoundingClientRect();
   return head.nextElementSibling===usage&&usage.nextElementSibling===paws&&paws.nextElementSibling===el&&el.nextElementSibling===badge&&getComputedStyle(paws).borderBottomStyle==='dashed'&&getComputedStyle(usage).justifyContent==='flex-end'&&b.top-m.bottom>=4&&b.top-m.bottom<=7&&Math.abs(b.right-m.right)<2&&getComputedStyle(badge,'::before').content==='none'&&getComputedStyle(el,'::after').content!=='none'&&getComputedStyle(el.firstElementChild,'::after').content!=='none'&&getComputedStyle(badge).backgroundColor!=='rgba(0, 0, 0, 0)';
 }),'public pass right usage → paws → dashed line → marker and end-connected date below');
 const passCycle=page.locator('#designTicket .design-validity .validity-cycle-v503');
 assert.equal(await passCycle.locator('.validity-left-v503').textContent(),'Zostáva 26 dní');
 // Inspect reduced-motion CSS before the separate timeline probe touches WAAPI.
 // Chrome can retain an animation after a scripted pause/play even when CSS says none.
 await page.emulateMedia({reducedMotion:'reduce'});
 assert(await passCycle.locator('.validity-left-v503').isVisible(),'reduced motion presents both values without animation');
 assert(await passCycle.locator('.validity-date-v503').isVisible());
 await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&document.querySelector('#designTicket .validity-date-v503')?.getAnimations().length===0);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForFunction(()=>document.querySelector('#designTicket .validity-date-v503')?.getAnimations().length===1);
 await verifyValidityCycle(passCycle);
 assert(await meter.evaluate(el=>{const m=el.getBoundingClientRect(),b=el.nextElementSibling.getBoundingClientRect(),s=getComputedStyle(el,'::after'),track=getComputedStyle(el),top=m.top+parseFloat(track.borderTopWidth)+parseFloat(s.top);const right=m.right-parseFloat(track.borderRightWidth)-parseFloat(s.right);return parseFloat(s.width)===1&&parseFloat(s.width)===parseFloat(track.borderRightWidth)&&parseFloat(s.borderLeftWidth)===0&&parseFloat(s.borderRightWidth)===0&&top<=m.bottom&&top+parseFloat(s.height)>=b.top&&s.backgroundColor===track.borderRightColor&&Math.abs(right-b.right)<2;}),'one-pixel connector joins track outline and date badge without a thick bridge');
 assert.equal(await page.evaluate(()=>typeof window.customerPollOwnerPreviewV463),'undefined','no owner-only poll preview hook');
 assert.equal(await page.locator('#designTicket .design-pass-preview-v463').count(),0,'owner uses the same pass card as customers');
 await page.evaluate(()=>{state.data.passes[0].total_entries=20;renderAll();});
 assert.equal(await page.locator('#designTicket .design-paws>span').count(),20);
 assert.match(await page.locator('#designTicket .design-ticket-usage').textContent(),/3 z 20/);
 assert(await page.locator('#designTicket .design-paws').evaluate(el=>{const rs=[...el.children].map(c=>c.getBoundingClientRect());return rs.length===20&&Math.abs(rs[0].top-rs[9].top)<1&&rs[10].top>rs[0].bottom&&Math.abs(rs[10].top-rs[19].top)<1&&el.scrollWidth<=el.clientWidth+1;}),'20 paws fit two rows');
 await page.evaluate(()=>{state.data.passes[0].total_entries=10;renderAll();});
 assert.equal(await page.locator('#designTicket .design-paws>span').count(),10);

 await previewFirst.click();
 const article460=page.locator('#customerBulletinArticleV229');
 await article460.waitFor({state:'visible'});
 assert((await article460.getAttribute('class')).includes('customer-bulletin-pilot-v460'));
 const articlePhoto460=article460.locator('.customer-bulletin-photo-v229');
 await articlePhoto460.waitFor({state:'visible'});
 assert(await articlePhoto460.evaluate(img=>img.complete&&img.naturalHeight>0&&getComputedStyle(img).objectFit==='contain'));
 assert(await article460.evaluate(el=>{const photo=el.querySelector('.customer-bulletin-photo-slot-v404'),box=el.querySelector('.customer-bulletin-article-box-v460');return photo.nextElementSibling===box&&photo.getBoundingClientRect().bottom<=box.getBoundingClientRect().top&&box.querySelector('h2')?.id==='customerBulletinArticleV229Title'&&box.querySelector('.customer-bulletin-article-v229')?.textContent==='Fixture';}),'original image first, separate heading/body box');
 assert.equal(await article460.locator('.customer-bulletin-understand-v460').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 116, 22)');
 assert.equal(await article460.locator('.customer-bulletin-understand-v460').textContent(),'Zavrieť oznam');
 assert(await article460.locator('.customer-bulletin-understand-v460').evaluate(el=>{const b=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return b.height>=44&&b.width<p.width-28&&Math.abs((b.left+b.right-p.left-p.right)/2)<2;}),'compact centered CTA retains touch target');

 await article460.locator('.customer-bulletin-understand-v460').click();
 await article460.waitFor({state:'hidden'});
 await page.evaluate(()=>document.querySelector('#customerNoticeOverviewV376 [data-announcement-id="62"]').click());
 await article460.waitFor({state:'visible'});
 assert.equal(await article460.locator('.customer-bulletin-photo-slot-v404').count(),0,'text-only notice has no empty photo slot');
 assert.equal(await article460.locator('.customer-bulletin-article-box-v460 h2').textContent(),'Ďalší oznam');
 await article460.locator('.customer-bulletin-close-v229').click();
 await article460.waitFor({state:'hidden'});
 // Simulate stale legacy content with unchanged data; recovery must rebuild the approved layout.
 await page.evaluate(()=>{const h=document.getElementById('customerNoticeOverviewV376');h.querySelector('.customer-notice-megaphone-v454').remove();window.dispatchEvent(new Event('pageshow'));});
 assert.equal(await previewNotice.locator('.customer-notice-megaphone-v454').textContent(),'📣');
 await page.evaluate(()=>{window.__noticeFixture=[];return loadAnnouncements(true);});
 assert.equal(await page.evaluate(()=>window.customerBellaPilotEnabledV453()),false);
 assert.equal(await page.locator('#designNearest .design-booking-guidance-v442').isVisible(),true,'original guidance restored');
 assert.match(await page.locator('#designNearest #designReservationNotice').textContent(),/1 deň.*20:00/);
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-29T08:00:00.000Z';renderAll();});
 assert.equal(await page.evaluate(()=>window.customerOverviewBookingGuidanceV442().next.text),'Rezervujte dnes do 20:00.');
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-28T08:00:00.000Z';renderAll();});
 const middle=page.locator('#bellaOverviewScrollV454');
 assert.equal(await middle.evaluate(el=>getComputedStyle(el).overflowY),'auto');
 const profileTop=await page.locator('#bookingDogProfile').evaluate(el=>el.getBoundingClientRect().top);
 await page.evaluate(()=>{const s=document.createElement('div');s.id='previewFixtureSpacer';s.style.height='900px';const sc=document.getElementById('bellaOverviewScrollV454');sc.append(s);sc.scrollTop=200;});
 await page.waitForFunction(()=>document.getElementById('bellaOverviewScrollV454').scrollTop>100);
 assert.equal(await page.locator('#bookingDogProfile').evaluate(el=>el.getBoundingClientRect().top),profileTop,'profile fixed without assistant');
 await page.evaluate(()=>{document.getElementById('previewFixtureSpacer').remove();document.getElementById('bellaOverviewScrollV454').scrollTop=0;window.openBookingPickerV37();});
 const activeDockOrange=await page.locator('#navBooking').evaluate(el=>getComputedStyle(el).backgroundColor);
 assert.equal(activeDockOrange,'rgb(204, 73, 5)','active booking dock still uses a single orange surface');
 const tile459=page.locator('.booking-day-v37[data-date="2026-11-30"]');if(!(await tile459.getAttribute('class')).includes('selected'))await tile459.click();
 assert.equal(await tile459.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(204, 73, 5)');
 assert.equal(await tile459.locator('.bella-capacity-v450').count(),1);
 assert.match(await tile459.locator('strong').evaluate(el=>getComputedStyle(el,'::before').content),/✓/);
 const selected459=page.locator('.selected-day-v459').filter({has:page.locator('[data-taxi-toggle="2026-11-30"]')});
 const taxi459=selected459.locator('[data-taxi-toggle]').first();await taxi459.click();
 const selectedPaint459=el=>{const s=getComputedStyle(el),fill=el.closest('.taxi-switch-v479')?getComputedStyle(el,'::before').backgroundColor:s.backgroundColor;return [fill,s.color,parseFloat(s.webkitTextStrokeWidth)];};
 const approvedPaint459=['rgb(204, 73, 5)','rgb(255, 255, 255)',0];
 assert.deepEqual(await taxi459.evaluate(selectedPaint459),approvedPaint459);
 const directions461=selected459.locator('.taxi-directions-v459').first();
 assert(!/€/.test(await directions461.textContent()),'no prices in compact choice labels');
 assert.equal(await directions461.locator('details,summary').count(),0,'no nested transport disclosure');
 assert.equal(await directions461.locator('[data-taxi-mode="pickup"]').isVisible(),true);
 assert.equal(await directions461.locator('[data-taxi-mode="pickup"]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 const passBadge=selected459.locator('.selected-pass-badge-v462').first();
 if(dogs===1){assert.equal((await passBadge.textContent()).trim(),'Vstup 4 z 10');assert.equal(await passBadge.getAttribute('aria-label'),'Vstup 4 z 10');}
 else assert.match(await passBadge.textContent(),/^Bella · Vstup 4 z 10$/,'a shared pass retains the dog name, ordinal and total');
 assert.deepEqual(await passBadge.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color,radius:getComputedStyle(el).borderTopLeftRadius})),{bg:'rgb(26, 96, 61)',fg:'rgb(255, 255, 255)',radius:'999px'});
 await directions461.locator('[data-taxi-mode="pickup"]').click();
 assert.equal(await directions461.locator('[data-taxi-mode="pickup"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(await directions461.locator('[data-taxi-mode="pickup"]').evaluate(selectedPaint459),approvedPaint459);
 await directions461.locator('[data-taxi-mode="dropoff"]').click();
 assert.equal(await directions461.locator('[data-taxi-mode="dropoff"]').getAttribute('aria-pressed'),'true');
 assert(await selected459.locator('.taxi-directions-v459').first().evaluate(el=>{const buttons=[...el.querySelectorAll(':scope > button')],rects=buttons.map(b=>b.getBoundingClientRect());return buttons.map(b=>b.dataset.taxiMode).join(',')==='pickup,pickup_dropoff,dropoff'&&buttons.map(b=>b.textContent).join('|')==='Do škôlky|Do/zo škôlky|Zo škôlky'&&rects.every(r=>Math.abs(r.top-rects[0].top)<2&&Math.abs(r.width-rects[0].width)<2&&r.height>=44)&&el.scrollWidth<=el.clientWidth+1}),'three equal transport buttons on one row, original modes and no overflow');
 await selected459.locator('[data-taxi-mode="pickup_dropoff"]').first().click();assert.equal(await selected459.locator('[data-taxi-mode="pickup_dropoff"]').first().getAttribute('aria-pressed'),'true');
 await selected459.locator('[data-taxi-none]').first().click();assert.equal(await selected459.locator('[data-taxi-none]').first().getAttribute('aria-pressed'),'true');
 assert.deepEqual(await selected459.locator('[data-taxi-none]').first().evaluate(selectedPaint459),approvedPaint459,'selected no-transport uses white ink without a glyph outline');
 await page.evaluate(()=>window.closeBookingPickerV305());
 assert.equal(await page.locator('#navBookAddV220').isVisible(),false,'booking is no longer a dock destination');
 await page.evaluate(()=>{state.session.user.id='synthetic-bella-owner';renderAll();});
 await page.locator('#customerBellaPilotV450').waitFor({state:'visible'});
 assert.equal(await page.locator('#designTicket .design-pass-preview-v463').count(),0,'no private pass preview on account switch');
 assert.equal(await page.locator('#designTicket .design-paws>span').count(),10,'switch restores actual pass presentation');
 await meter.waitFor({state:'visible'});
 assert.equal(await meter.getAttribute('aria-valuenow'),'50');
 assert.equal(await meter.locator('span').evaluate(el=>el.style.width),'50%');
 const alignment=await meter.evaluate(el=>({right:el.getBoundingClientRect().right,dateRight:el.closest('#designTicket').querySelector('.design-validity').getBoundingClientRect().right,direction:getComputedStyle(el).direction}));
 assert(Math.abs(alignment.right-alignment.dateRight)<2,'track ends below the date');
 assert.equal(alignment.direction,'ltr');
 const assertConnected=async()=>{
   const geometry=await meter.evaluate(el=>{const badge=el.closest('#designTicket').querySelector('.design-validity'),b=badge.getBoundingClientRect(),m=el.getBoundingClientRect(),style=getComputedStyle(badge);return {gap:m.top-b.bottom,right:m.right-b.right,bg:style.backgroundColor,border:style.borderTopWidth,bottomBorder:style.borderBottomWidth,track:getComputedStyle(el).borderTopWidth,bottomRight:style.borderBottomRightRadius,overflow:b.right>m.right+1};});
   assert(Math.abs(geometry.gap)<1,'date badge and track touch without a gap');
   assert(Math.abs(geometry.right)<2,'date badge aligns with track end');
   assert.equal(geometry.border,'1px');assert.equal(geometry.bottomBorder,'0px');assert.equal(geometry.track,'1px');
   assert.equal(geometry.bottomRight,'0px');assert.equal(geometry.overflow,false);
 };
 await assertConnected();
 assert.equal(await page.locator('#designTicket').getAttribute('data-validity-level'),'green');
 assert.equal(await page.locator('#designTicket .design-paws').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 assert.equal(await page.locator('#designTicket .design-paws .used').count(),3);
 assert.match(await page.locator('#designTicket .design-validity').textContent(),/23\.\s*12/);
 assert(await meter.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await page.evaluate(()=>{state.data.passes[0].valid_until='2026-12-03';renderAll();});
 assert.equal(await page.locator('#designTicket').getAttribute('data-validity-level'),'yellow');
 assert(Number(await meter.getAttribute('aria-valuenow'))>75,'elapsed fill grows toward date');
 await assertConnected();
 await page.evaluate(()=>{state.data.passes[0].valid_until='2026-11-30';renderAll();});
 assert.equal(await page.locator('#designTicket').getAttribute('data-validity-level'),'red');
 assert(Number(await meter.getAttribute('aria-valuenow'))>90);
 await assertConnected();
 await page.evaluate(()=>{state.data.passes[0].valid_until='2026-11-28';renderAll();});
 assert.equal(await meter.getAttribute('aria-valuenow'),'100');
 assert.equal(await meter.getAttribute('data-complete'),'true');
 const appearance=await page.locator('html').getAttribute('data-customer-theme');
 for(const theme of ['light','dark']){
  await page.locator('html').evaluate((el,value)=>el.setAttribute('data-customer-theme',value),theme);
  const completed=await meter.evaluate(el=>{
   const style=getComputedStyle(el.closest('#designTicket').querySelector('.design-validity'));
   const luminance=color=>color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
   const channels=[luminance(style.color),luminance(style.backgroundColor)].sort((a,b)=>a-b);
   return {badge:style.backgroundColor,fill:getComputedStyle(el.firstElementChild).backgroundColor,contrast:(channels[1]+.05)/(channels[0]+.05)};
  });
  await assertConnected();
  assert.equal(completed.fill,theme==='dark'?'rgb(255, 179, 124)':'rgb(182, 40, 73)','approaching expiry uses muted orange on dark and red on light');
  assert.notEqual(completed.fill,completed.badge,'expiry stays distinguishable on the date badge alone');
  assert(completed.contrast>=4.5,'filled date text remains readable in '+theme);
 }
 await page.locator('html').evaluate((el,value)=>value===null?el.removeAttribute('data-customer-theme'):el.setAttribute('data-customer-theme',value),appearance);
 await page.evaluate(()=>{state.data.passes[0].no_expiry=true;renderAll();});
 assert.equal(await meter.count(),0,'unlimited pass has no time meter');
 await page.evaluate(()=>{state.data.passes=[];renderAll();});
 assert.equal(await page.locator('#customerBellaPilotV450 img').evaluate(img=>img.complete&&img.naturalWidth===120&&img.naturalHeight===126),true,'new isolated head asset loads');
 assert.match(await page.locator('.bella-message-v450').textContent(),/1 deň.*Haf!$/);
 assert.equal(await page.locator('#customerBellaPilotV450 .bella-identity-v456').textContent(),'Bella');
 assert(await page.locator('#customerBellaPilotV450 .bella-identity-v456').evaluate(el=>el.querySelector('img').getBoundingClientRect().bottom<=el.querySelector('strong').getBoundingClientRect().top+1),'name below head');
 const bookStyles=await page.locator('.bella-action-v450').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color,gap:el.getBoundingClientRect().top-el.previousElementSibling.getBoundingClientRect().bottom}));
 assert.equal(bookStyles.bg,'rgb(198, 76, 8)');assert.equal(bookStyles.fg,'rgb(255, 255, 255)');assert(bookStyles.gap>=0&&bookStyles.gap<=5,'compact message to CTA gap');
 assert.equal(await page.locator('#navBookAddV220').isVisible(),false,'old dock action is hidden for isolated Bella too');
 assert.equal(await page.locator('.bella-message-v450 strong').first().textContent(),'už len 1 deň');
 assert.match(await page.locator('.bella-message-v450 strong').allTextContents().then(x=>x.join(' ')),/29\.\s*11\..*20:00/);
 // Use the real mounted assistant, both before and after the weekly cutoff.
 // Reapply no-booking state before the original geometry/notification flow.
 const futureGuidance=async(date,status,dogId=1,now='2026-11-28T08:00:00.000Z')=>{
  await page.evaluate(({date,status,dogId,now})=>{
   window.__calendarTestNowV442=now;
   state.data.requests=date?[{id:889,dog_id:dogId,reservation_date:date,status,can_manage:true}]:[];
   renderAll();
  },{date,status,dogId,now});
  return {text:await page.locator('.bella-message-v450').textContent(),action:await page.locator('.bella-action-v450:visible').count()};
 };
 for(const [status,copy,now] of [
  ['pending',/Bella.*čaká na schválenie/],
  ['approved',/Tešíme sa na návštevu: Bella/,'2026-11-29T20:00:00.000Z'],
 ]){
  const shown=await futureGuidance('2026-12-10',status,1,now);
  assert.match(shown.text,copy);assert.doesNotMatch(shown.text,/nedeľ|nedele|uzávierk/i);assert.equal(shown.action,0);
 }
 assert.equal((await futureGuidance('2026-12-10','cancelled')).action,1,'cancellation restores Sunday guidance');
 assert.equal((await futureGuidance('2026-11-27','approved')).action,1,'past booking does not suppress Sunday guidance');
 if(dogs===2)assert.equal((await futureGuidance('2026-12-10','approved',2)).action,1,'booking for the other dog does not suppress selected dog guidance');
 await futureGuidance(null,null);
 const assistant=page.locator('#customerBellaPilotV450');
 assert.equal(await assistant.evaluate(el=>el.parentElement.id),'bookingTab');
 assert.equal(await assistant.evaluate(el=>getComputedStyle(el).position),'fixed');
 const before=await assistant.boundingBox();
 const profile=page.locator('#bookingDogProfile'),profileBefore=await profile.boundingBox();
 await page.evaluate(()=>{const spacer=document.createElement('div');spacer.id='bellaFixtureSpacer';spacer.style.height='900px';const sc=document.getElementById('bellaOverviewScrollV454');sc.append(spacer);sc.scrollTop=220;});
 await page.waitForFunction(()=>document.getElementById('bellaOverviewScrollV454').scrollTop>100);
 assert(Math.abs((await assistant.boundingBox()).y-before.y)<1,'assistant remains fixed during center scroll');
 assert(Math.abs((await profile.boundingBox()).y-profileBefore.y)<1,'one/two dog profile stays fixed during center scroll');
 assert.equal(await page.evaluate(()=>window.scrollY),0,'document does not scroll');
 assert(await assistant.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.bottom-nav').getBoundingClientRect().top+1),'assistant stays above dock');
 await page.evaluate(()=>{document.getElementById('bellaOverviewScrollV454').scrollTop=0;document.getElementById('bellaFixtureSpacer').remove();});
 assert.equal(await assistant.locator('.bella-message-v450').evaluate(el=>getComputedStyle(el).color),'rgb(36, 118, 70)');
 assert.equal(await assistant.locator('.bella-bubble-v450').evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(239, 139, 55)');
 assert(await page.locator('#customerBellaPilotV450').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 // This fixture intentionally bypasses onboarding and switches synthetic sessions.
 // Restore the established-account precondition for this isolated notification scenario.
 await page.evaluate(()=>{window.__customerOnboardingCompleteV75=true;window.__notificationMarks=[];const oldApi=api;api=async(payload)=>{if(payload.action==='mark_notifications_read'){window.__notificationMarks.push(payload.notification_ids);return {ok:true}}return oldApi(payload)};state.data.notifications=[{id:791,notification_type:'fixture_booking_update',title:'Zmena rezervácie',body:'Rezervácia na 30.11. bola zrušená.',read_at:null}];renderNotifications();});
 try{
  await page.locator('.bella-message-v450').filter({hasText:/Rezervácia na 30.11. bola zrušená/}).waitFor({state:'visible',timeout:1500});
 }catch(error){
  const diagnostics=await page.evaluate(()=>({ready:window.__customerOnboardingCompleteV75,pilot:window.customerBellaPilotEnabledV453?.(),records:state.data.notifications.map(n=>[n.id,!!n.read_at]),popup:customerPopupRowsV454().map(n=>n.id),allowed:bellaPopupRowsV454().map(n=>n.id)}));
  throw new Error('Booking notice route not shown: '+JSON.stringify(diagnostics),{cause:error});
 }
 assert.equal(await page.locator('#notificationPopup:not(.hidden)').count(),0,'informational update moves into Bella');
 assert.deepEqual(await page.evaluate(()=>window.__notificationMarks),[],'display is not an acknowledgement');
 await page.locator('.bella-action-v450').click();
 assert.deepEqual(await page.evaluate(()=>window.__notificationMarks),[[791]],'explicit acknowledgement uses original API');
 await page.locator('.bella-action-v450').click();
 await page.locator('#bookingPickerV37').waitFor({state:'visible'});
 assert.equal(await assistant.evaluate(el=>getComputedStyle(el).visibility),'hidden','assistant never covers picker');
 const one=page.locator('.booking-day-v37[data-date="2026-11-30"]');
 assert.equal(await one.locator(':scope > span').textContent(),'Voľné: 9');
 assert(Math.abs(parseFloat(await one.locator('.bella-capacity-v450>i').evaluate(el=>el.style.width))-200/11)<.01,'true occupied/capacity');
 assert(Math.abs((await one.boundingBox()).height-48)<1);
 assert.equal(await page.locator('.booking-day-v37[data-date="2026-12-03"] .bella-capacity-v450').count(),0);
 assert.equal(await page.locator('.booking-day-v37[data-date="2026-12-04"] .bella-capacity-v450').count(),0);
 assert.equal(await page.locator('[data-preview-date] .bella-capacity-v450,#guidePickerPreviewV360 .bella-capacity-v450').count(),0);
 await page.evaluate(()=>{window.closeBookingPickerV305();state.data.requests=[{id:991,dog_id:1,reservation_date:'2026-11-30',status:'approved'}];renderAll();});
 assert.match(await page.locator('.bella-message-v450').textContent(),/Bella/);
 await page.evaluate(()=>{window.__noticeFixture=[{id:71,active:true,title:'Otváracie dni počas sviatkov 🟢🔴',body:'Fixture',valid_from:'2020-01-02',show_in_overview:true},{id:72,active:true,title:'Veľmi dlhý testovací nadpis oznamu s ďalším textom a emoji 🐾🎄',body:'Other fixture',valid_from:'2020-01-01',show_in_overview:true}];return loadAnnouncements(true)});
 assert.match(await page.locator('.bella-message-v450').textContent(),/Otváracie dni počas sviatkov/);
 const headline=page.locator('#customerNoticeOverviewV376 [data-announcement-id="71"] .customer-notice-head-v363 strong');
 assert.equal(await headline.textContent(),'Otváracie dni počas sviatkov🟢🔴');
 assert.equal(await headline.locator('.customer-notice-head-emoji-v454').textContent(),'🟢🔴');
 assert(await headline.locator('.customer-notice-head-emoji-v454').evaluate(el=>el.getBoundingClientRect().right<=el.closest('.customer-notice-content-v363').getBoundingClientRect().right+1),'emoji remains inside the text column');
 assert.equal(await headline.evaluate(el=>getComputedStyle(el).whiteSpace),'normal');
 const notice=page.locator('#customerNoticeOverviewV376'),first=notice.locator('[data-announcement-id="71"]'),track=notice.locator('.customer-notice-carousel-v376');
 assert.equal(await notice.locator('.customer-notice-megaphone-v454').textContent(),'📣');
 assert.equal(await notice.locator('.customer-notice-controls-v381').count(),0,'no visible arrows in pilot');
 await notice.locator(':scope > .lg-v3-material').waitFor({state:'attached'});
 assert.equal(await noticeBackground(),'rgba(0, 0, 0, 0)');
 const rects=await first.evaluate(el=>{const box=s=>el.querySelector(s).getBoundingClientRect();const photo=box('.customer-notice-thumb-v363'),title=box('.customer-notice-head-v363'),cta=box('.customer-notice-action-v363'),content=box('.customer-notice-content-v363');return {square:Math.abs(photo.width-photo.height),left:photo.right<=title.left,top:Math.abs(photo.top-title.top),ctaRight:Math.abs(cta.right-content.right),bottom:Math.abs(photo.bottom-cta.bottom)}});
 assert(rects.square<1&&rects.left&&rects.top<8&&rects.ctaRight>=2&&rects.ctaRight<=5&&rects.bottom<8,'photo left, title top, CTA bottom right');
 assert(await track.evaluate(el=>{const second=el.children[1].getBoundingClientRect(),box=el.getBoundingClientRect();return second.left<box.right-2&&second.right>box.right}),'next notice peeks into carousel');
 const longTitle=page.locator('#customerNoticeOverviewV376 [data-announcement-id="72"] .customer-notice-head-v363 strong');
 assert.equal(await longTitle.locator('.customer-notice-head-text-v454').evaluate(el=>getComputedStyle(el).webkitLineClamp),'2');
 assert.equal(Array.from(await longTitle.textContent()).length,30,'legacy long title is limited to 30 characters including ellipsis');
 assert.equal(await longTitle.getAttribute('title'),'Veľmi dlhý testovací nadpis oznamu s ďalším textom a emoji 🐾🎄');
 assert(await page.evaluate(()=>document.getElementById('designNearest').nextElementSibling===document.getElementById('customerNoticeOverviewV376')),'notice follows reservations in pilot too');
 assert.equal(await page.locator('#customerNoticeOverviewV376').evaluate(el=>el.parentElement.id),'bellaOverviewScrollV454');
 assert.equal(await page.locator('#customerNoticeOverviewV376').getAttribute('data-pilot-v453'),'true');
 await page.evaluate(()=>{state.data.passes=[{id:82,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-03',valid_until:'2026-12-23'}];renderAll();});
 await meter.waitFor({state:'visible'});
 await page.evaluate(()=>{state.session.user.id='synthetic-browser';renderAll();});
 assert.equal(await count(),0,'switch removes pilot immediately');
 assert.equal(await page.locator('#bellaOverviewScrollV454').count(),1,'ordinary account retains public scroll container');
 assert.equal(await page.locator('#navBookAddV220').isVisible(),false,'ordinary account has no booking dock action');
 await meter.waitFor({state:'visible'});
 await page.evaluate(()=>{return loadAnnouncements(true)});
 assert.equal(await page.locator('#customerNoticeOverviewV376').getAttribute('data-pilot-v453'),'true');
 assert(await page.evaluate(()=>document.getElementById('designNearest').nextElementSibling?.id==='customerNoticeOverviewV376'),'ordinary notice position restored on switch');
 assert.equal(await page.locator('#customerNoticeOverviewV376 [data-announcement-id="72"] .customer-notice-head-v363 strong').getAttribute('title'),'Veľmi dlhý testovací nadpis oznamu s ďalším textom a emoji 🐾🎄');
 await page.evaluate(()=>document.querySelector('#customerNoticeOverviewV376 [data-announcement-id="71"]').click());
 await article460.waitFor({state:'visible'});
 assert((await article460.getAttribute('class')).includes('customer-bulletin-pilot-v460'),'ordinary article uses approved public layout');
 assert.equal(await article460.locator('.customer-bulletin-article-box-v460,.customer-bulletin-understand-v460').count(),2);
 assert.equal(await article460.locator('.customer-bulletin-article-box-v460 h2').textContent(),'Otváracie dni počas sviatkov 🟢🔴');
 await article460.locator('.customer-bulletin-close-v229').click();
 await article460.waitFor({state:'hidden'});
 assert.equal(await page.locator('#designTicket .design-paws').evaluate(el=>getComputedStyle(el).borderBottomStyle),'dashed');
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-29T08:00:00.000Z';});
 assert.equal(await page.evaluate(()=>window.customerOverviewBookingGuidanceV442().next.text),'Rezervujte dnes do 20:00.');
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-28T08:00:00.000Z';});
 await page.evaluate(()=>{window.openBookingPickerV37();window.customerDesignRefreshCalendarV351()});
 assert.equal(await page.locator('.bella-capacity-v450').count(),dogs===2?1:2,'unreserved public bars survive account switch');
 if(dogs===2){
   assert.equal(await page.locator('.booking-day-v37[data-date="2026-12-02"] .bella-capacity-v450').count(),0,'pair cannot reserve one remaining place');
   await page.locator('[data-compact-dog="1"]').click();
 }
 assert.equal(await page.locator('.booking-day-v37[data-date="2026-11-30"] .bella-capacity-v450').count(),0,'already reserved day does not display capacity bar');
 for(const [date,occupied] of [['2026-12-01',7],['2026-12-02',10]]){
   const bar=page.locator('.booking-day-v37[data-date="'+date+'"] .bella-capacity-v450>i');
   assert.equal(await bar.count(),1);
   assert(Math.abs(parseFloat(await bar.evaluate(el=>el.style.width))-occupied/11*100)<.01,'public occupancy ratio after switch');
 }
 await page.evaluate(()=>{window.closeBookingPickerV305();state.session.user.id='synthetic-bella-owner';renderAll();clearSession();});
 await page.waitForTimeout(100);
 assert.equal(await count(),0,'late digest must not remount after logout');
 assert.equal(await meter.count(),0,'logout cannot retain or remount private meter');
 assert.equal(await page.locator('.bella-capacity-v450').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS isolated Bella, occupancy, ordinary account, switch/logout',engine.name(),dogs,width);
 await context.close();
 }
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
