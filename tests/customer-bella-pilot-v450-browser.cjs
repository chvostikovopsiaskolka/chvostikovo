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
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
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
 const passportTrigger=page.locator('html[data-bella-redesign] #bookingDockDogV485');
 const passportPage=page.locator('#customerPassportPageV500');
 const passportNav=passportTrigger;
 await passportTrigger.waitFor({state:'visible'});
 if(process.env.DARK_HINT_ONLY){await page.evaluate(()=>{state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_vaccine_l4_pilot=true;state.data.passport_classmates_and_name=true;state.data.vaccinations=state.data.vaccinations.filter(v=>!['infectious','lepto_l4'].includes(v.vaccination_type));renderAll();});await passportTrigger.click();await passportPage.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();for(const key of ['infectious','lepto_l4']){const card=passportPage.locator('#passportVaccine-'+key);await card.locator('[data-passport-vaccine]').click();const modal=page.locator('#passportVaccineDialogV503'),note=modal.locator('aside.care-info');await note.waitFor({timeout:5000}).catch(async e=>{throw Error(JSON.stringify({key,card:await card.innerText(),buttons:await card.locator('button').evaluateAll(nodes=>nodes.map(n=>[n.textContent,n.getAttribute('aria-label')])),modal:await modal.count()?await modal.innerText():null})+' '+e.message)});assert.match(await note.innerText(),key==='infectious'?/DHPPi.*L4/s:/Infekčné ochorenia/);const measured=await note.evaluate(e=>{const h=document.documentElement;const snap=theme=>{h.dataset.customerTheme=theme;const a=getComputedStyle(e),b=getComputedStyle(e.closest('dialog'));return {surface:a.backgroundColor,ink:a.color,parent:b.backgroundColor,link:e.querySelector('.care-link')?getComputedStyle(e.querySelector('.care-link')).color:null};};return {light:snap('light'),dark:snap('dark')};});assert.equal(measured.dark.surface,'color(srgb 0.336471 0.325098 0.358039)');assert.notEqual(measured.dark.surface,measured.dark.parent);assert.notEqual(measured.dark.surface,measured.light.surface);if(key==='lepto_l4')assert.equal(measured.dark.link,'rgb(230, 163, 205)');console.log('PASS actual dark vaccine hint',engine.name(),width,key,JSON.stringify(measured));await modal.locator('header button').click();}await context.close();if(width===390)return;continue;}
 await page.locator('#bookingTab > #bellaOverviewScrollV454 > #bookingPickerV37[data-bellin-inline]').waitFor({state:'visible'});
 assert.equal(await page.locator('#bookingDogProfile .passport-overview-status').count(),0,'Overview has no vaccination strip');
 const overviewCTA=page.locator('#bellinOverviewBook button');
 await overviewCTA.waitFor({state:'visible'});
 assert(await overviewCTA.evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(184, 46, 127)'&&getComputedStyle(el).color==='rgb(255, 255, 255)'&&el.getBoundingClientRect().height>=44&&parseFloat(getComputedStyle(el.parentElement).marginBlockStart)>=12));
 const fixedInk=await page.evaluate(()=>{const ink=getComputedStyle(document.body,'::before'),svg=decodeURIComponent(ink.backgroundImage);
   return ink.position==='fixed'&&Number(ink.opacity)<=.25&&(svg.match(/<use /g)||[]).length>=14&&svg.includes('M8 25C9 21 12 17 16 17S23 21 25 25C28 32 23 35 19 32Q16 30 13 32C8 35 4 31 8 25Z');
 });
 assert(fixedInk,'reuse the subtle fixed-outline paw wallpaper');
 const expiryLabels=page.locator('#designTicket .validity-cycle-v503 > span');
 assert(await expiryLabels.evaluateAll(rows=>rows.length===2&&rows.every(node=>getComputedStyle(node).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(node).borderTopWidth==='0px')&&getComputedStyle(rows[0]).font===getComputedStyle(rows[1]).font),'pilot validity labels match without a filled pill');

 assert.match(await passportNav.innerText(),/Preukaz psíka/);
 await page.evaluate(()=>{state.data.chat_staff_phone='+421 951 069 395';renderAll();});
 const chat=page.locator('#supportChatModalV52');
 await page.locator('#customerMessagesV363').tap();
 await chat.waitFor({state:'visible'});
 assert.equal(await chat.locator('#supportChatTitleV52').innerText(),'Aria z Chvostíkova');
 assert.equal(await chat.locator('#supportChatCallV182').isVisible(),false);
 assert.equal(await chat.locator('[data-bellin-chat-welcome]').count(),1);
 assert.equal(await page.evaluate(()=>state.data.messages.length),0,'greeting is not a staff record');
 await chat.locator('#supportChatCloseV52').tap();
 await chat.waitFor({state:'hidden'});
 await page.evaluate(()=>document.fonts.ready);
 if(dogs===1){
  const photo=await page.locator('#bellaOverviewPortrait #bookingDogAvatar').boundingBox();
  const ticket=await page.locator('#bookingDogProfile > #designTicket.passport-embedded-pass').boundingBox();
  assert(photo&&ticket&&photo.width>=78&&photo.width<=103&&Math.abs(photo.height-ticket.height)<=1&&
    Math.abs(photo.y-ticket.y)<=1&&photo.x+photo.width<ticket.x,'wider portrait matches the height of the pass');
  assert.equal(await page.locator('#customerPassportOpenV500').count(),0,'the record is reached from the dock');
  assert.equal(await page.locator('#bellaOverviewVaccines .passport-vaccine:visible').count(),3);
  const capacityDay=page.locator('#bookingPickerDaysV37 .booking-day-v37[data-date="2026-11-30"]');
  assert.equal(await capacityDay.locator(':scope > span').textContent(),'9 miest');
  if(dogs===1&&width===320){
    const labels=await page.evaluate(()=>{
      const day=state.data.availability.days.find(d=>d.date==='2026-11-30');
      const initial=[day.available,day.occupied,document.documentElement.lang];
      const read=(n,locale)=>{
        day.available=n;day.occupied=day.capacity-n;document.documentElement.lang=locale;
        window.customerDesignPickerRender();
        return document.querySelector('#bookingPickerDaysV37 [data-date="2026-11-30"] > span').textContent;
      };
      const labels=[read(1,'sk'),read(2,'sk'),read(4,'sk'),read(5,'sk'),read(1,'en'),read(2,'en')];
      [day.available,day.occupied,document.documentElement.lang]=initial;
      window.customerDesignPickerRender();return labels;
    });
    assert.deepEqual(labels,['1 miesto','2 miesta','4 miesta','5 miest','1 place','2 places']);
  }
  await page.locator('[data-overview-vaccine=rabies]').click();await page.locator('#passportVaccineDialogV503 header button').click();await page.locator('#passportVaccineDialogV503').waitFor({state:'detached'});
 }
 await passportNav.click();
 await passportPage.waitFor({state:'visible'});
 assert.equal(await passportPage.locator('.passport-vaccine').count(),4);
 assert.match(await passportPage.locator('.passport-identity').textContent(),/Bella/);
 assert.equal(await page.locator('#bookingDogProfile > #designTicket.passport-embedded-pass').count(),1,'Bellin Overview embeds the existing pass for either dog count');
 assert.equal(await passportPage.locator('.passport-shortcuts button').count(),0);
 const dogEditor=passportPage.locator('.passport-identity-preview-form'),pencil=dogEditor.locator('[data-passport-action=details]');
 await page.evaluate(()=>document.fonts.ready);
 assert(await passportPage.locator('h1').evaluate(el=>getComputedStyle(el).fontFamily.includes('Bella Jakarta')&&document.fonts.check('800 16px "Bella Jakarta"')));
 await passportPage.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();const prevention=passportPage.locator('.passport-prevention-preview');
 assert.equal(await prevention.getByText('Ukážka bez ukladania a upozornení',{exact:true}).isVisible(),true,'the preview explicitly cannot save');
 assert.deepEqual(await prevention.locator('article h5').allTextContents(),['Odčervenie','Ochrana proti kliešťom']);
 assert.equal(await prevention.getByText('Zatiaľ len ukážka',{exact:true}).count(),2);
 assert.deepEqual(await prevention.locator('article button[type=button]:disabled').allTextContents(),['Doplniť údaje','Doplniť údaje']);
 assert.equal(await prevention.locator('button:not(:disabled),button[type=submit],input,a,progress,time').count(),0,'no active actions, saving, sample dates or fictional validity');
 await passportPage.locator('.bella-passport-sections button[aria-controls=passportDogDetails]').click();const geom=()=>dogEditor.evaluate(form=>{
   const page=form.closest('#customerPassportPageV500');
   return [...form.querySelectorAll('.passport-photo,[data-passport-dog-fields],.passport-preview-data-tile')].map(e=>{
     const r=e.getBoundingClientRect();return [r.x,r.y+page.scrollTop,r.width,r.height].map(Math.round);
   });
 });
 await passportPage.evaluate(async el=>{el.scrollTop=0;await Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
 const dogBefore=await geom();
 assert(dogBefore[0][1]<dogBefore[dogBefore.length-1][1],'extra details share the card below the photo');
 assert(Math.abs(dogBefore[1][0]-dogBefore[0][0])<=1&&Math.abs(dogBefore[1][2]-dogBefore[0][2])<=1,'information sheet lines up with the portrait');
 assert(dogBefore[0][3]<=dogBefore[0][2]*1.12,'the portrait does not become an oversized banner');
 const details=dogEditor.locator('[data-passport-dog-fields]');
 assert(await details.evaluate(el=>{
   const identity=el.closest('.passport-identity'),form=identity.closest('form'),portrait=identity.querySelector('.passport-photo'),img=portrait.querySelector('img');
   const photo=portrait.getBoundingClientRect(),data=el.getBoundingClientRect();
   const notes=el.querySelector('.passport-identity-notes'),style=getComputedStyle(el),overlap=photo.bottom-data.top;
   return form.hasAttribute('data-passport-top-card')&&notes?.querySelectorAll('textarea').length===2&&!!img?.currentSrc&&
     photo.height>=170&&photo.height<=221&&overlap>=20&&overlap<=40&&data.top>=photo.top+photo.height*.75&&data.bottom<=identity.getBoundingClientRect().bottom+1&&
     style.backgroundColor==='rgb(255, 253, 253)'&&style.backdropFilter==='none';
 }),'the sharp portrait and the opaque sheet containing both notes stay together over the lower part of the portrait');
 assert(await pencil.evaluate(button=>{
   const title=button.previousElementSibling,heading=button.parentElement,photo=heading.parentElement.querySelector('.passport-photo');
   return title?.textContent==='Údaje psíka'&&button.getBoundingClientRect().left>=title.getBoundingClientRect().right
     &&button.getBoundingClientRect().width>=44&&getComputedStyle(button).backgroundColor==='rgb(255, 253, 253)'
     &&heading.getBoundingClientRect().bottom<=photo.getBoundingClientRect().top;
 }), 'pencil is next to the heading above the portrait');
 assert.equal(await dogEditor.getByRole('button',{name:'Upraviť fotku'}).isVisible(),false);
 await pencil.click();
 assert.deepEqual(await geom(),dogBefore,'editing keeps the original boxes in both axes');
 const dogHeaderSave=dogEditor.locator('.passport-details-heading button[type=submit]');
 assert.equal(await pencil.isVisible(),false,'edit controls replace the pencil');
 assert(await dogHeaderSave.evaluate(el=>document.activeElement===el),'focus moves to Save in the heading, never to the native calendar');
 assert(await dogEditor.locator('.passport-details-heading [data-preview-cancel]').isVisible(),'Cancel is also in the heading');
 assert.equal(await dogEditor.locator('[name=name]').count(),0,'unsupported renaming does not appear saved');
 await dogEditor.locator('[name=breed]').fill('Cancelled value');
 await dogEditor.locator('[data-preview-cancel]').click();
 assert.equal(await dogEditor.getByText('Cancelled value',{exact:true}).count(),0);
 assert(await pencil.evaluate(el=>document.activeElement===el),'Cancel restores focus to the pencil');
 await pencil.click();
 const photoAction=passportPage.locator('[data-passport-action=photo]');
 assert.equal(await photoAction.textContent(),'Upraviť fotku');
 const inside=await photoAction.evaluate(button=>{
  const b=button.getBoundingClientRect(),p=button.closest('.passport-identity').querySelector('.passport-photo').getBoundingClientRect();
  return b.top>=p.top&&b.top-p.top<=10&&b.right<=p.right+1&&p.right-b.right<=10;
 });
 assert(inside,'photo edit is at the upper-right of the portrait');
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
 const notes=passportPage.locator('.passport-reminders textarea');
 assert(!await notes.evaluate(el=>el===document.activeElement));
 await notes.click();await notes.pressSequentially('Kontrola');await notes.press('Enter');await notes.pressSequentially('Poznámka');
 assert.equal(await notes.inputValue(),'• Kontrola\n• Poznámka');
 assert.deepEqual(await passportPage.locator('.reminder-marks b').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).color)),['rgb(216, 44, 121)','rgb(216, 44, 121)']);
 await passportPage.locator('.passport-reminders button[type=submit]').click();
 assert.deepEqual(await passportPage.locator('.passport-reminder-list li').allTextContents(),['Kontrola','Poznámka']);
 assert(await passportPage.locator('.passport-reminders').evaluate(el=>el.nextElementSibling.matches('.passport-contact')),'personal notes precede owner details');

 assert.equal(await page.locator('.bottom-nav').isVisible(),true,'dedicated card keeps dock visible');
 const home=page.locator('#navBooking');
 assert.equal(await passportPage.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight)<=1),true,'passport extends behind and below dock');
 const contact=passportPage.locator('.passport-contact');
 await page.locator('#bookingDockSettingsV485').click();await page.locator('[data-dock-action=passportOwnerDetails]').click();await page.locator('.bella-menu-owner-summary').waitFor();assert.equal(await page.locator('.bella-menu-owner-summary dd').count(),3);await page.locator('.bella-menu-owner-edit').click();await page.locator('#customerPassportPageV500[data-owner-details] #passportOwnerForm').waitFor();await page.locator('#passportOwnerDetails :is(dialog[open],.passport-header-actions:not([hidden])) button[type=button]').first().click();await page.locator('#passportOwnerForm').waitFor({state:'detached'});
 assert(await contact.isVisible(),'owner section is selected');assert.equal(await passportPage.locator('#passportDogDetails').isVisible(),false,'other section remains hidden');
 await contact.locator('[data-passport-action=contact]').click();
 await contact.locator('input[name=full_name]').fill('Synthetic Owner');
 assert.equal(await contact.getByRole('textbox',{name:'Medzinárodná telefónna predvoľba'}).inputValue(),'+421');
 await contact.locator('input[name=phone]').fill('901123456');
 await page.evaluate(()=>{const original=api;api=body=>body.action==='save_profile'?(window.__passportSaved.push(body),Promise.resolve({data:body})):original(body);});
 await contact.locator('button[type=submit]').click();
 await contact.getByText('Synthetic Owner',{exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.__passportSaved[1]),{action:'save_profile',full_name:'Synthetic Owner',phone:'+421901123456'});
 await page.locator('#bookingDockDogV485').click();await page.locator('#customerPassportPageV500:not([data-owner-details])').waitFor();
 assert.equal(await passportPage.locator('.passport-visit-month-v595').count(),12,'restored Passport chart retains all months');
 assert.equal(await passportPage.locator('#passportVisitBarGradientV599Passport').count(),1);
 assert.equal(await page.locator('#bellaOverviewVisitsV610 #passportVisitBarGradientV599Overview').count(),1);
 assert.equal(await page.locator('#bellaOverviewVisitsV610 .passport-visit-month-v595').count(),12);
 assert.equal(await passportPage.locator('[data-visit-total-v595]').count(),1);
 assert.equal(await passportPage.locator('.passport-vaccine [data-passport-vaccine]').count(),4);
 assert.match(await passportPage.locator('[data-passport-dog-fields] .passport-identity-notes').innerText(),/Alergie.*Povaha/s);
 const vaccineRows=await passportPage.locator('.passport-vaccine').evaluateAll(rows=>rows.map(row=>{
  const meter=row.querySelector('.passport-progress').getBoundingClientRect(),cta=row.querySelector('button').getBoundingClientRect(),label=row.querySelector('.passport-validity');
  return {key:row.id,full:Math.abs(meter.width-cta.width)<=1,beneath:cta.top>=meter.bottom,copy:label.textContent,hidden:label.getAttribute("aria-hidden"),value:label.querySelector("b")?.textContent??null,overflow:label.scrollWidth>label.clientWidth,dot:getComputedStyle(row.querySelector('.passport-progress'),'::after').display!=='none'};
 }));
 for(const row of vaccineRows){
  assert(row.full&&row.beneath&&!row.overflow&&!row.dot,JSON.stringify(row));
  if(row.key==='passportVaccine-lepto_l4')assert.deepEqual([row.copy,row.hidden,row.value],['','true',null],'absent optional L4 must not fabricate a missing date');
  else{assert.match(row.copy,/Platné do:|Bez dátumu/);assert.notEqual(row.value,null);}
 }
 assert.equal(await passportPage.locator('.passport-vaccine .passport-validity b').count(),3,'only absent optional L4 omits the date label');
 const originalTheme=await page.locator('html').getAttribute('data-customer-theme');
 for(const theme of ['dark','light']){
  await page.locator('html').evaluate((el,value)=>el.setAttribute('data-customer-theme',value),theme);
  const active=await home.evaluate(el=>{
    const fg=getComputedStyle(el.lastElementChild).color;
    const ownBackground=getComputedStyle(el).backgroundColor;
    const bg=ownBackground==='rgba(0, 0, 0, 0)'?getComputedStyle(el.closest('.bottom-nav')).backgroundColor:ownBackground;
    const channels=color=>color.match(/[0-9.]+/g).map(Number);
    const luminance=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const ink=luminance(channels(fg)),[r,g,b,a=1]=channels(bg);
    const background=luminance([r,g,b].map(n=>n*a+(1-a)*(ink>.5?255:0)));
    return {foreground:fg,background:bg,ratio:(Math.max(ink,background)+.05)/(Math.min(ink,background)+.05),separateChip:getComputedStyle(el.lastElementChild).backgroundColor};
  });
  assert.equal(await page.locator('#bookingDockDogV485').isVisible(),true,'the standalone record retains the passport destination without duplicating the profile');
  assert(active.ratio>=4.5,'the label remains readable in '+theme+': '+JSON.stringify(active));
  assert.equal(active.separateChip,'rgba(0, 0, 0, 0)','no second color chip under the label');
  const inactive=await home.evaluate(el=>({label:getComputedStyle(el.lastElementChild).color,stroke:getComputedStyle(el.querySelector('path')).stroke}));
  assert.equal(inactive.label,inactive.stroke,'inactive icon and label remain a matching color');
 }
 await page.locator('html').evaluate((el,value)=>value===null?el.removeAttribute('data-customer-theme'):el.setAttribute('data-customer-theme',value),originalTheme);
 await passportPage.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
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
 if(dogs===1){
  for(const id of ['#bookingVaccinationStatus','#bookingVisitCount','#bookingGradebook'])assert.equal(await page.locator(id).isVisible(),false,'legacy detail row stays hidden');
 }
 if(dogs===2){
  assert.equal(await page.locator('#bookingDogProfile[data-bellin-profile-layout=multi] > #bellaOverviewActions :is(button,a)').count(),3,'the two-portrait pilot has one shared action row');
  await page.evaluate(()=>{state.selectedDogId=2;renderAll()});
  assert.equal(await page.locator('html').getAttribute('data-bella-redesign'),null,'selecting the other dog removes the scoped pilot');
  assert(await page.locator('[data-dog-panel="2"] .dual-dog-status-v254').isVisible(),'non-pilot dog retains its legacy status');
  assert(await page.locator('[data-dog-panel="2"] .dual-dog-visits-v254').isVisible(),'non-pilot dog retains visit access');
  await page.evaluate(()=>{state.selectedDogId=1;renderAll()});
 }
 await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until=vaccineDateAddV470(bratislavaToday(),7);renderAll();});
 const expiringCard=page.locator('#bellaAriaDock [data-reason=vaccine]');
 assert.equal(await expiringCard.count(),0,'no unresolved vaccine nudge without server-authorized updates');
 await page.evaluate(()=>{state.data.passport_vaccine_pilot_dog_id=1;window.customerRefreshBellinAria();});
 assert.equal(await expiringCard.count(),0,'the real vaccine update no longer has a duplicate Aria overlay');
 await page.locator('#overviewVaccine-rabies [data-overview-vaccine=rabies]').click();
 assert.equal(await page.locator('#dogDetailsModal').isVisible(),false,'overview vaccine card does not activate the dual-dog editor');
 await page.locator('#passportVaccineDialogV503[open]').waitFor();
 assert.equal(await page.locator('#passportVaccineDialogV503 h2').textContent(),'Besnota');
 await page.locator('#passportVaccineDialogV503 header button').click();
 await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2099-12-31';delete state.data.passport_vaccine_pilot_dog_id;renderAll();});
 for(const [scenario,date,tone,eligible] of [['no L4',undefined,'valid',true],['L4 missing date',null,'missing',false],['L4 expired','2026-11-27','expired',false],['L4 seven days','2026-12-05','expired',true],['L4 eight days','2026-12-06','soon',true],['L4 thirty days','2026-12-28','soon',true],['L4 thirty-one days','2026-12-29','valid',true],['L4 expires in 21 days','2026-12-19','soon',true]]){
  assert.equal(await page.evaluate(date=>{
   state.data.vaccinations=state.data.vaccinations.filter(v=>v.vaccination_type!=='lepto_l4');
   if(date!==undefined)state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:date});
   renderAll();
   return customerVaccinationsBookingEligibleV470(selectedDog());
  },date),eligible,scenario+' leaves existing booking eligibility unchanged');
  await passportTrigger.click();await passportPage.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
  const panel=passportPage.locator('#passportVaccine-infectious');
  const l4=passportPage.locator('#passportVaccine-lepto_l4');
  assert.equal(await panel.getAttribute('data-status'),'valid');
  assert.equal(await l4.getAttribute('data-status'),date===undefined?'missing':tone);
  assert.equal(await page.locator('#overviewVaccine-lepto_l4').count(),date?1:0);
  const l4Validity=l4.locator('.passport-validity');
  if(date===undefined){assert.equal(await l4Validity.textContent(),'');assert.equal(await l4Validity.getAttribute('aria-hidden'),'true');assert.equal(await l4Validity.locator('b').count(),0);}
  else if(date===null){assert.match(await l4Validity.textContent(),/Bez dátumu/);assert.equal(await l4Validity.locator('b').textContent(),'—');}
  else{assert.match(await l4Validity.textContent(),/Platné do:/);const [year,month,day]=date.split('-');assert.equal((await l4Validity.locator('b').textContent()).replace(/\s/g,''),`${Number(day)}.${Number(month)}.${year}`);}
  if(tone==='missing')assert.equal(await l4.locator('progress').count(),0);
  if(tone==='soon')assert.match(await l4.locator('.care-remaining').textContent(),/Zostáva:\s*(8|21|30) dní/);
  await panel.getByRole('button',{name:/Platné · Infekčné/}).click();
  assert.equal(await page.locator('#passportVaccineDialogV503 h2').textContent(),'Infekčné ochorenia');
  if(tone==='missing')assert.match(await page.locator('#passportVaccineDialogV503 .care-info').innerText(),/DHPPi.*leptospirózou.*L4.*Infekčné ochorenia\.\s+Samostatná L4 sa zadáva zvlášť\./i);
  await page.locator('#passportVaccineDialogV503 header button').click();
  await page.locator('#customerPassportBackV500').click();
 }
 await page.evaluate(()=>{state.data.vaccinations=state.data.vaccinations.filter(v=>v.vaccination_type!=='lepto_l4');renderAll();});
 if(dogs===2){
   await page.evaluate(()=>{state.selectedDogId=2;renderAll()});
   assert.equal(await passportTrigger.count(),0,'other dog does not gain access to Bella passport');
   await page.evaluate(()=>{state.selectedDogId=1;renderAll()});
   await passportTrigger.waitFor({state:'visible'});
 if(process.env.DARK_HINT_ONLY){await page.evaluate(()=>{state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_vaccine_l4_pilot=true;state.data.passport_classmates_and_name=true;state.data.vaccinations=state.data.vaccinations.filter(v=>!['infectious','lepto_l4'].includes(v.vaccination_type));renderAll();});await passportTrigger.click();await passportPage.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();for(const key of ['infectious','lepto_l4']){const card=passportPage.locator('#passportVaccine-'+key);await card.locator('[data-passport-vaccine]').click();const modal=page.locator('#passportVaccineDialogV503'),note=modal.locator('aside.care-info');await note.waitFor({timeout:5000}).catch(async e=>{throw Error(JSON.stringify({key,card:await card.innerText(),buttons:await card.locator('button').evaluateAll(nodes=>nodes.map(n=>[n.textContent,n.getAttribute('aria-label')])),modal:await modal.count()?await modal.innerText():null})+' '+e.message)});assert.match(await note.innerText(),key==='infectious'?/DHPPi.*L4/s:/Infekčné ochorenia/);const measured=await note.evaluate(e=>{const h=document.documentElement;const snap=theme=>{h.dataset.customerTheme=theme;const a=getComputedStyle(e),b=getComputedStyle(e.closest('dialog'));return {surface:a.backgroundColor,ink:a.color,parent:b.backgroundColor,link:e.querySelector('.care-link')?getComputedStyle(e.querySelector('.care-link')).color:null};};return {light:snap('light'),dark:snap('dark')};});assert.equal(measured.dark.surface,'color(srgb 0.336471 0.325098 0.358039)');assert.notEqual(measured.dark.surface,measured.dark.parent);assert.notEqual(measured.dark.surface,measured.light.surface);if(key==='lepto_l4')assert.equal(measured.dark.link,'rgb(230, 163, 205)');console.log('PASS actual dark vaccine hint',engine.name(),width,key,JSON.stringify(measured));await modal.locator('header button').click();}await context.close();if(width===390)return;continue;}
 }

 const previewNotice=page.locator('#customerNoticeOverviewV376');
 const previewFirst=previewNotice.locator('[data-announcement-id="61"]');
 await page.waitForFunction(()=>document.getElementById('customerNoticeOverviewV376')?.dataset.pilotV453==='true');
 assert.equal(await previewNotice.locator('.customer-notice-megaphone-v454').textContent(),'📣');
 assert.equal(await previewNotice.locator('.customer-notice-controls-v381').count(),0);
 assert.equal(await previewFirst.locator('.customer-notice-excerpt-v363').textContent(),'Krátky popis.');
 if(await page.locator('html').getAttribute('data-bella-redesign')!==null){
   assert.match(await previewFirst.locator('.bellin-notice-title').textContent(),/ 🟢🔴$/);
   assert.equal(await previewFirst.locator('.customer-notice-action-v363').count(),0);
 }else assert.equal(await previewFirst.locator('.customer-notice-head-emoji-v454').textContent(),'🟢🔴');
 assert(await previewFirst.evaluate(el=>{const p=el.querySelector('.customer-notice-thumb-v363').getBoundingClientRect(),t=el.querySelector('.customer-notice-head-v363').getBoundingClientRect();return p.width>0&&p.height>0&&p.bottom<=t.top&&t.width>0;}),'photo before notice text');
 await previewNotice.locator(':scope > .lg-v3-material').waitFor({state:'attached'});
 assert.equal(await noticeBackground(),'rgba(0, 0, 0, 0)');
 await verifyValidityCycle(page.locator('#designTicket .design-validity .validity-cycle-v503'));
 assert.equal(await page.locator('#designTicket .design-validity .validity-date-v503').textContent(),'Využite do 23.12.2026');
 assert.equal(await page.locator('#designTicket .design-validity .validity-cycle-v503').count(),1);
 const passLayout=await meter.evaluate(el=>{
   const r=el.closest('#designTicket'),head=r.querySelector('.design-ticket-head'),paws=r.querySelector('.design-paws'),usage=r.querySelector('.design-ticket-usage'),badge=r.querySelector('.design-validity');
   const b=getComputedStyle(badge),fill=getComputedStyle(el.firstElementChild),p=getComputedStyle(paws);
   const prefix=badge.querySelector('.design-validity-prefix');
   const date=badge.querySelector('.validity-date-v503');
   const exactDate=date.textContent.trim().replace(/\s+/g,' ')==='Využite do 23.12.2026';
   if(r.classList.contains('passport-embedded-pass')){
     const cut=getComputedStyle(paws,'::before'),label=prefix&&getComputedStyle(prefix);

     return {
       layout:'embedded',
       order:head.nextElementSibling===badge&&badge.nextElementSibling===el&&el.nextElementSibling===paws&&paws.nextElementSibling===usage,
       meter:fill.backgroundColor==='rgb(184, 46, 127)'&&b.color!==fill.backgroundColor&&getComputedStyle(el).backgroundColor!==fill.backgroundColor,
       date:exactDate&&!!prefix&&prefix.parentElement===date&&prefix.textContent==='Využite do'&&label.color===getComputedStyle(date.nextElementSibling).color&&label.font===getComputedStyle(date.nextElementSibling).font,
       perforation:p.borderTopWidth==='0px'&&cut.content==='none'&&cut.backgroundImage==='none'&&
         cut.backgroundColor==='rgba(120, 58, 92, 0.18)'&&getComputedStyle(r).maskImage==='none'&&getComputedStyle(r,'::after').display==='none'
     };
   }
   return {
     layout:'standalone',
     order:head.nextElementSibling===usage&&usage.nextElementSibling===paws&&paws.nextElementSibling===el&&el.nextElementSibling===badge,
     meter:getComputedStyle(el,'::after').content==='none'&&getComputedStyle(el.firstElementChild,'::after').content!=='none'&&b.color===fill.backgroundColor,
     date:exactDate&&!prefix&&b.borderTopWidth==='0px'&&b.backgroundColor==='rgba(0, 0, 0, 0)',
     perforation:p.borderBottomStyle==='dashed'
   };
 });
 assert.deepEqual(passLayout,{layout:'embedded',order:true,meter:true,date:true,perforation:true},'the active Bellin pass uses the expected layout, meter, expiry and perforation');
 assert.equal(await page.evaluate(()=>typeof window.customerPollOwnerPreviewV463),'undefined','no owner-only poll preview hook');
 assert.equal(await page.locator('#designTicket .design-pass-preview-v463').count(),0,'owner uses the same pass card as customers');
 await page.evaluate(()=>{state.data.passes[0].total_entries=20;renderAll();});
 assert.equal(await page.locator('#designTicket .design-paws>span').count(),20);
 assert.match(await page.locator('#designTicket .design-ticket-usage').textContent(),/3 z 20/);
 const assertPassPawGeometry=(counts)=>page.locator('#designTicket .design-paws').evaluate((el,counts)=>{
   const singleBellin=!!el.closest('#bookingTab:has(> #bellaOverviewScrollV454 > [data-bellin-inline])')&&
     !!el.closest('#bookingDogProfile[data-bellin-profile-layout=pass]');
   const expected=singleBellin?counts.bellin:counts.original;
   const rows=[];
   const boxes=[...el.children].map(c=>c.getBoundingClientRect());
   for(const box of boxes){
     let row=rows.find(current=>Math.abs(box.top-current[0].top)<1);
     if(!row){row=[];rows.push(row);}
     row.push(box);
   }
   const nonOverlapping=rows.slice(1).every((row,i)=>row[0].top>=Math.max(...rows[i].map(box=>box.bottom)));
   return {expected,rows:rows.map(row=>row.length),nonOverlapping,
     fit:el.scrollWidth<=el.clientWidth+1&&boxes.every(box=>box.width>0&&box.height>0)};
 },counts);
 const twenty=await assertPassPawGeometry({bellin:[10,10],original:[10,10]});
 assert.deepEqual(twenty.rows,twenty.expected,'20 paws use the signed-off layout for the active account and dog count');
 assert(twenty.fit&&twenty.nonOverlapping,'all 20 paws are visible without crossing rows or overflowing the card');
 await page.evaluate(()=>{state.data.passes[0].total_entries=10;renderAll();});
 assert.equal(await page.locator('#designTicket .design-paws>span').count(),10);
 const ten=await assertPassPawGeometry({bellin:[10],original:[10]});
 if(ten.expected.length===2)assert.deepEqual(ten.rows,ten.expected,'single-dog Bella pilot uses two rows of five');
 assert(ten.fit&&ten.nonOverlapping,'all 10 paws stay visible and fit');

 await previewFirst.click();
 const article460=page.locator('#customerBulletinArticleV229');
 await article460.waitFor({state:'visible'});
 assert.equal(await article460.getAttribute('data-bellin-article'),'');
 const articlePhoto460=article460.locator('.customer-bulletin-photo-v229');
 await articlePhoto460.waitFor({state:'visible'});
 assert(await articlePhoto460.evaluate(img=>img.complete&&img.naturalHeight>0&&getComputedStyle(img).objectFit==='contain'));
 assert(await article460.evaluate(el=>{
   const title=el.querySelector('h2'),photo=el.querySelector('.customer-bulletin-photo-v229'),body=el.querySelector('.customer-bulletin-article-v229');
   return el.querySelectorAll('h2').length===1&&title.getBoundingClientRect().bottom<=photo.getBoundingClientRect().top&&
     photo.height<=innerHeight*.24+1&&photo.getBoundingClientRect().bottom<=body.getBoundingClientRect().top&&body.textContent==='Fixture'&&
     getComputedStyle(body).whiteSpace==='pre-wrap'&&!el.querySelector('.customer-bulletin-understand-v460,.customer-bulletin-cta-v229');
 }));
 await articlePhoto460.click();
 await page.locator('#customerBulletinZoomV229').waitFor();
 await page.locator('#customerBulletinZoomV229 .customer-bulletin-close-v229').click();
 await page.waitForFunction(()=>history.state?.customerBulletinV363==='article');
 await article460.locator('.customer-bulletin-close-v229').click();
 await article460.waitFor({state:'hidden'});
 // Closing hides the dialog immediately. Wait for the browser to finish history.back()
 // before opening the next article, otherwise its pending popstate closes the new one.
 await page.waitForFunction(()=>history.state?.customerBulletinV363!=='article');
 await page.evaluate(()=>document.querySelector('#customerNoticeOverviewV376 [data-announcement-id="62"]').click());
 await article460.waitFor({state:'visible'});
 assert.equal(await article460.locator('.customer-bulletin-photo-slot-v404').count(),0,'text-only notice has no empty photo slot');
 assert.equal(await article460.locator('h2').textContent(),'Ďalší oznam');
 await article460.locator('.customer-bulletin-close-v229').click();
 await article460.waitFor({state:'hidden'});
 // Simulate stale legacy content with unchanged data; recovery must rebuild the approved layout.
 await page.evaluate(()=>{const h=document.getElementById('customerNoticeOverviewV376');h.querySelector('.customer-notice-megaphone-v454').remove();window.dispatchEvent(new Event('pageshow'));});
 assert.equal(await previewNotice.locator('.customer-notice-megaphone-v454').textContent(),'📣');
 await page.evaluate(()=>{window.__noticeFixture=[];return loadAnnouncements(true);});
 assert.equal(await page.evaluate(()=>window.customerBellaPilotEnabledV453()),false);
 assert.equal(await page.locator('#designNearest .design-booking-guidance-v442').isVisible(),false,'the Bellin prompt retains only the new guidance, even without announcements');
 assert.match(await page.locator('#bellinOverviewBook').textContent(),dogs===2?/Prosíme o rezerváciu do nedele.*20:00.*Prihláste Bellku a Iris do škôlky/:/Prosíme o rezerváciu do nedele.*20:00.*Prihlásiť Bellku do škôlky/);
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-29T08:00:00.000Z';renderAll();});
 assert.equal(await page.evaluate(()=>window.customerOverviewBookingGuidanceV442().next.text),'Rezervujte dnes do 20:00.');
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-28T08:00:00.000Z';renderAll();});
 const inline=page.locator('#bookingTab > #bellaOverviewScrollV454 > #bookingPickerV37[data-bellin-inline]');
 await inline.waitFor({state:'visible'});
 const profileTop=await page.locator('#bookingDogProfile').evaluate(el=>el.getBoundingClientRect().top);
 const calendarTop=await inline.evaluate(el=>el.getBoundingClientRect().top);
 await page.evaluate(()=>{const spacer=document.createElement('div');spacer.id='scrollFixture';spacer.style.height='800px';$('bellaOverviewScrollV454').append(spacer);$('bellaOverviewScrollV454').scrollTop=$('bellaOverviewScrollV454').scrollHeight;});
 await page.waitForFunction(()=>$('bellaOverviewScrollV454').scrollTop>100&&window.scrollY===0);
 assert(await page.locator('#bookingDogProfile').evaluate((el,top)=>el.nextElementSibling.id==='bellaOverviewScrollV454'&&Math.abs(el.getBoundingClientRect().top-top)<=1,profileTop),'the portrait is pinned above the single vertical Overview scroll');
 assert(await inline.evaluate((el,top)=>el.getBoundingClientRect().top<top-100,calendarTop),'the existing calendar genuinely scrolls beneath the pinned overview portrait');
 await page.evaluate(()=>{$('scrollFixture').remove();$('bellaOverviewScrollV454').scrollTop=0;});
 assert.equal(await page.locator('#navBooking').getAttribute('aria-current'),'page','inline calendar remains on Overview');
 assert.equal(await page.locator('#bellaReservationsDock').getAttribute('aria-current'),null);
 const tile459=page.locator('.booking-day-v37[data-date="2026-11-30"]');if(!(await tile459.getAttribute('class')).includes('selected'))await tile459.click();
 assert.equal(await tile459.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(184, 46, 127)');
 assert.equal(await tile459.locator('.bella-capacity-v450').count(),1);
 assert.match(await tile459.locator('strong').evaluate(el=>getComputedStyle(el,'::before').content),/✓/);
 const activeTray=page.locator('#bookingSelectionTrayV498');
 assert(await activeTray.evaluate(el=>!el.hidden&&!el.inert&&Number(getComputedStyle(el).opacity)===1&&el.getBoundingClientRect().bottom<=innerHeight+1&&el.getAnimations().length===0),'selected days action is never hidden behind a paused animation while the dock is unavailable');
 const selected459=page.locator('.selected-day-v459').filter({has:page.locator('[data-taxi-toggle="2026-11-30"]')});
 const taxi459=selected459.locator('[data-taxi-toggle]').first();await taxi459.click();
 const selectedPaint459=el=>{const s=getComputedStyle(el),fill=el.closest('.taxi-switch-v479')?getComputedStyle(el,'::before').backgroundColor:s.backgroundColor;return [fill,s.color,parseFloat(s.webkitTextStrokeWidth)];};
 const approvedPaint459=['rgb(204, 73, 5)','rgb(255, 255, 255)',0];
 assert.equal(await taxi459.evaluate(el=>getComputedStyle(el,'::before').backgroundColor),'rgb(255, 207, 71)','expanded transport uses the approved yellow surface');
 assert.equal(await taxi459.evaluate(el=>getComputedStyle(el).color),'rgb(44, 33, 0)');
 assert.equal(await taxi459.getAttribute('aria-expanded'),'true');
 const directionGroups=selected459.locator('.taxi-directions-v459 .taxi-dog-v459');
 assert.equal(await directionGroups.count(),dogs,'each selected dog retains its own original transport directions');
 const directions461=directionGroups.first();
 assert(!/€/.test(await directions461.textContent()),'no prices in compact choice labels');
 assert.equal(await directions461.locator('details,summary').count(),0,'no nested transport disclosure');
 assert.equal(await directions461.locator('[data-taxi-mode="pickup"]').isVisible(),true);
 assert.equal(await directions461.locator('[data-taxi-mode="pickup"]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 const passBadge=selected459.locator('.bella-selected-pass');
 await passBadge.waitFor({state:'visible',timeout:4500});
 if(dogs===1)assert.equal((await passBadge.textContent()).trim(),'Vstup 4 z 10');
 else {
   assert.deepEqual(await passBadge.locator('span').allTextContents(),['4 z 10','Iris · Jednorazový vstup'],'only the covered dog projects an ordinal');
   assert.equal(await passBadge.locator('span').first().getAttribute('title'),'Bella · Vstup 4 z 10');
 }
 assert.match(await passBadge.getAttribute('title'),/Skutočné čerpanie potvrdí škôlka/);
 assert(await selected459.evaluate(row=>{
  const date=row.querySelector('time'),pass=row.querySelector('.bella-selected-pass'),taxi=row.querySelector('.bella-taxi-trigger');
  const area=[date,pass,taxi].map(e=>e.getBoundingClientRect());const center=r=>(r.top+r.bottom)/2;
  return area.every(r=>Math.abs(center(r)-center(area[0]))<=2)&&area[0].right<=area[1].left&&area[1].right<=area[2].left;
 }),'entry count is visible between date and taxi on the same row');
 await directions461.locator('[data-taxi-mode="pickup"]').click();
 assert.equal(await directions461.locator('[data-taxi-mode="pickup"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(await directions461.locator('[data-taxi-mode="pickup"]').evaluate(selectedPaint459),approvedPaint459);
 await directions461.locator('[data-taxi-mode="dropoff"]').click();
 assert.equal(await directions461.locator('[data-taxi-mode="dropoff"]').getAttribute('aria-pressed'),'true');
 assert(await selected459.locator('.taxi-directions-v459 .taxi-grid-v459').first().evaluate(el=>{const buttons=[...el.querySelectorAll(':scope > button')],rects=buttons.map(b=>b.getBoundingClientRect());return buttons.map(b=>b.dataset.taxiMode).join(',')==='pickup,pickup_dropoff,dropoff'&&buttons.map(b=>b.textContent).join('|')==='Do škôlky|Do/zo škôlky|Zo škôlky'&&rects.every(r=>Math.abs(r.top-rects[0].top)<2&&Math.abs(r.width-rects[0].width)<2&&r.height>=44)&&el.scrollWidth<=el.clientWidth+1}),'three equal transport buttons on one row, original modes and no overflow');
 await selected459.locator('[data-taxi-mode="pickup_dropoff"]').first().click();assert.equal(await selected459.locator('[data-taxi-mode="pickup_dropoff"]').first().getAttribute('aria-pressed'),'true');
 assert.equal(await selected459.locator('[data-taxi-none]').count(),0,'Bellin disclosure does not show a second no-transport control');
 await selected459.locator('[data-taxi-mode="pickup_dropoff"]').first().click();
 assert.equal(await selected459.locator('[data-taxi-mode="pickup_dropoff"]').first().getAttribute('aria-pressed'),'false');
 assert.match(await taxi459.innerText(),/^\+\s*Pridať odvoz$/);
 await taxi459.click();
 assert.equal(await taxi459.getAttribute('aria-expanded'),'false');
 assert.equal(await taxi459.getAttribute('aria-pressed'),'false','tapping the same direction removes transport and closing resets the disclosure');
 await page.evaluate(()=>window.closeBookingPickerV305());
 assert.equal(await page.locator('#navBookAddV220').isVisible(),false,'the legacy add-action stays hidden, separate from the Calendar tab');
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
 const pilotCalendar=await page.evaluate(()=>!!window.customerBellinBookingPreview?.());
 assert.equal(await one.locator(':scope > span').textContent(),pilotCalendar?'9 miest':'Voľné: 9');
 if(pilotCalendar){
   for(const [date,expected] of [['2026-11-30','9 miest'],['2026-12-01','4 miesta'],...(dogs===1?[['2026-12-02','1 miesto']]:[])]){
     const day=page.locator('.booking-day-v37[data-date="'+date+'"]');
     assert.equal(await day.locator(':scope > span').textContent(),expected);
     assert((await day.getAttribute('aria-label')).endsWith(expected));
     assert(await day.evaluate(el=>{
       const label=el.querySelector('span'),box=node=>node.getBoundingClientRect();
       return label.scrollWidth<=label.clientWidth+1&&getComputedStyle(label).whiteSpace==='nowrap'&&
         box(el.querySelector('strong')).bottom<=box(label).top+1&&box(label).bottom<=box(el.querySelector('.bella-capacity-v450')).top+1;
     }),'capacity stays between date and original progress');
   }
 }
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
 const freshBellin=await page.locator('html').getAttribute('data-bella-redesign')!==null;
 if(freshBellin){
   assert.equal(await headline.textContent(),'Otváracie dni počas sviatkov 🟢🔴');
   assert.equal(await headline.locator('.customer-notice-head-emoji-v454').count(),0,'emoji stays inline in the title text');
 }else{
 assert.equal(await headline.textContent(),'Otváracie dni počas sviatkov🟢🔴');
 assert.equal(await headline.locator('.customer-notice-head-emoji-v454').textContent(),'🟢🔴');
 assert(await headline.locator('.customer-notice-head-emoji-v454').evaluate(el=>el.getBoundingClientRect().right<=el.closest('.customer-notice-content-v363').getBoundingClientRect().right+1),'emoji remains inside the text column');
 }
 assert.equal(await headline.evaluate(el=>getComputedStyle(el).whiteSpace),'normal');
 const notice=page.locator('#customerNoticeOverviewV376'),first=notice.locator('[data-announcement-id="71"]'),track=notice.locator('.customer-notice-carousel-v376');
 assert.equal(await notice.locator('.customer-notice-megaphone-v454').textContent(),'📣');
 assert.equal(await notice.locator('.customer-notice-controls-v381').count(),0,'no visible arrows in pilot');
 await notice.locator(':scope > .lg-v3-material').waitFor({state:'attached'});
 assert.equal(await noticeBackground(),'rgba(0, 0, 0, 0)');
 if(await page.locator('html').getAttribute('data-bella-redesign')!==null){
   assert(await first.evaluate(el=>{const p=el.querySelector('.customer-notice-thumb-v363').getBoundingClientRect(),t=el.querySelector('.customer-notice-head-v363').getBoundingClientRect();return p.width>0&&p.height>0&&p.bottom<=t.top&&t.width>0;}),'photo above title');
   assert(await track.evaluate(el=>{const second=el.children[1].getBoundingClientRect(),box=el.getBoundingClientRect();return second.left<box.right-2&&second.right<=box.right+1;}),'two notices fit');
 }else{
 const rects=await first.evaluate(el=>{const box=s=>el.querySelector(s).getBoundingClientRect();const photo=box('.customer-notice-thumb-v363'),title=box('.customer-notice-head-v363'),cta=box('.customer-notice-action-v363'),content=box('.customer-notice-content-v363');return {square:Math.abs(photo.width-photo.height),left:photo.right<=title.left,top:Math.abs(photo.top-title.top),ctaRight:Math.abs(cta.right-content.right),bottom:Math.abs(photo.bottom-cta.bottom)}});
   assert(rects.square<1&&rects.left&&rects.top<8&&rects.ctaRight>=2&&rects.ctaRight<=5&&rects.bottom<8,'photo left, title top, CTA bottom right');
   assert(await track.evaluate(el=>{const second=el.children[1].getBoundingClientRect(),box=el.getBoundingClientRect();return second.left<box.right-2&&second.right>box.right;}),'ordinary next notice peeks into carousel');
 }
 const longTitle=page.locator('#customerNoticeOverviewV376 [data-announcement-id="72"] .customer-notice-head-v363 strong');
 if(freshBellin){
   assert.equal(await longTitle.evaluate(el=>getComputedStyle(el).webkitLineClamp),'2');
   assert.match(await longTitle.textContent(),/ 🐾🎄$/);
 }else{
   assert.equal(await longTitle.locator('.customer-notice-head-text-v454').evaluate(el=>getComputedStyle(el).webkitLineClamp),'2');
   assert.equal(Array.from(await longTitle.textContent()).length,30,'legacy long title is limited to 30 characters including ellipsis');
 }
 assert.equal(await longTitle.getAttribute('title'),'Veľmi dlhý testovací nadpis oznamu s ďalším textom a emoji 🐾🎄');
 assert(await page.evaluate(()=>document.documentElement.hasAttribute('data-bella-redesign')?(document.querySelector('#designNearest .design-visit-card:is([data-status=approved],[data-status=pending])')?!$('bellinOverviewBook')&&$('bellaOverviewScrollV454').firstElementChild===$('designNearest'):$('bellaOverviewScrollV454').firstElementChild===$('bellinOverviewBook')&&$('bellinOverviewBook').nextElementSibling===$('designNearest'))&&$('designNearest').nextElementSibling===$('customerNoticeOverviewV376'):$('designNearest').nextElementSibling===$('customerNoticeOverviewV376')),'unread notice is prioritized after fixed signup and reservations in Bellin overview');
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
 assert.equal(await page.locator('#designTicket .design-validity-prefix').count(),0,'regular owner retains existing date styling');
 assert(await page.locator('#designTicket .design-paws').evaluate(el=>!getComputedStyle(el,'::before').backgroundImage.startsWith('repeating-linear-gradient')),'Bellin perforation stays out of the regular pass');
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
 await require('./customer-bella-desktop-browser.cjs')(browser,engine);
 await require('./customer-app-usage-browser.cjs')(browser,engine);
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
