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
 if(url.pathname.endsWith('/storage/fixture-dog.png')){
   const actual=process.env.BELLA_APPROVED_PHOTO&&new URL(route.request().url()).searchParams.get('friend')!=='1';
   return route.fulfill({body:fs.readFileSync(actual?process.env.BELLA_APPROVED_PHOTO:'bella-pilot-v450.webp'),contentType:actual?'image/jpeg':'image/webp'});
 }
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);

 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-28T08:00:00.000Z';state.data.availability.days=Array.from({length:5},(_,i)=>({date:['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04'][i],capacity:11,occupied:[2,7,10,11,0][i],available:[9,4,1,0,11][i],bookings_open:i!==4}));state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-03',valid_until:'2026-12-23'}];renderAll();});

 const tr=(selector)=>page.locator(selector);
 const visible=(selector)=>tr(selector).first().waitFor({state:'visible',timeout:4500});
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T08:15:00Z';state.data.dogs[0].birth_date='2023-12-09';state.data.dogs[0].breed='Border kólia';state.data.availability.days=Array.from({length:42},(_,i)=>{const d=new Date(Date.UTC(2026,11,7+i));return {date:d.toISOString().slice(0,10),capacity:10,occupied:3,available:7,bookings_open:d.getUTCDay()>0&&d.getUTCDay()<6,dogs:[{dog_id:95,name:'Testovací škôlkar',photo_url:'https://inbox.fixture/storage/fixture-dog.png?friend=1'}]}}).filter(d=>{const weekday=new Date(d.date+'T12:00:00Z').getUTCDay();return weekday>0&&weekday<6});state.data.availability.opening_preview=state.data.availability.days.filter(d=>d.date.startsWith('2027-01-')).map(({date,bookings_open})=>({date,bookings_open}));renderAll();});
 assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
 assert.equal(await tr('#bellaReservationsDock').count(),0);
 if(dogs===1){
   const publicDate=tr('#designTicket .design-validity');
   assert.match(await publicDate.locator('.validity-date-v503').textContent(),/^Využite do .*23\.\s*12/);
   assert.match(await publicDate.locator('.validity-left-v503').textContent(),/^Zostáva /);
   assert.equal(await publicDate.locator('.validity-date-v503').evaluate(el=>getComputedStyle(el).animationName),'validity-date-v503');
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await publicDate.locator('.validity-left-v503').evaluate(el=>getComputedStyle(el).visibility),'visible');
   await page.emulateMedia({reducedMotion:'no-preference'});
 }
 await page.evaluate(()=>{state.session.user.id='synthetic-overview-owner';renderAll();});
 await visible('#bellaReservationsDock');await visible('#customerPassportOpenV500');
 assert.match(await tr('#bellaOverviewMeta').innerText(),/Border kólia · 3 roky/);
 assert.equal(await tr('#customerPassportOverviewV501 button').count(),3);
 assert.match(await tr('#customerPassportOpenV500').innerText(),/Preukaz psíka/);
 assert(await tr('#customerPassportOpenV500').evaluate(e=>e.scrollWidth<=e.clientWidth));
 if(dogs===1){
   assert.equal(await tr('#bookingDogProfile > #designTicket .design-paws span').count(),10);
   assert.match(await tr('#designTicket .design-validity').innerText(),/^23\.\s*12\.\s*2026$/);
   assert(await tr('#designTicket').evaluate(e=>{
     const badge=getComputedStyle(e.querySelector('.design-validity')),meter=getComputedStyle(e.querySelector('.design-pass-meter-v452>span'));
     return badge.color===meter.backgroundColor&&badge.borderTopWidth==='0px'&&badge.backgroundColor==='rgba(0, 0, 0, 0)';
   }));
   assert.equal(await tr('#customerWinterLights-overview').evaluate(e=>e.previousElementSibling.id),'bookingDogProfile');
 }
 assert.equal(await tr('#customerShopV414').isVisible(),false);
 assert.equal(await tr('.bottom-nav').evaluate(nav=>getComputedStyle(nav).gridTemplateColumns.split(' ').length),4);
 await page.evaluate(async()=>{window.__noticeFixture=[{id:61,active:true,title:'Otváracie dni počas sviatkov',body:'Skúšobný oznam',image_path:'fixture/notice.png',overview_text:'Skúšobný oznam',valid_from:'2026-12-01',show_in_overview:true}];await loadAnnouncements(true);});
 await page.evaluate(()=>{const a={id:201,dog_id:1,reservation_date:'2026-12-10',status:'approved',taxi_mode:'none',reservation_id:101};state.data.reservations=[{...a,id:101,status:'booked'}];state.data.requests=[a,{...a,id:202,reservation_id:null,reservation_date:'2026-12-11',status:'pending',taxi_mode:'pickup'}];renderAll()});
 await visible('#designNearest .design-visit-card[data-bella-card]');
 assert.match(await tr('#designNearest').innerText(),/Potvrdená/);
 assert.equal(await tr('#designNearest .design-visit-card[data-bella-card]').count(),1,'Prehľad shows exactly the nearest reservation');
 assert.equal(await tr('#designNearest .bella-booking-actions').count(),0);
 await tr('#designNearest .design-visit-edit').first().click();
 await visible('#customerDesignModalBody');
 assert.match(await tr('#customerDesignModalBody').innerText(),/Rezervácia|Taxík|Zrušiť|Zmeniť/i);
 await page.keyboard.press('Escape');
 await tr('#customerDesignModalBody').waitFor({state:'hidden',timeout:4500});
 assert.equal(await tr('#designNearest .design-visits-title small').isVisible(),false);
 assert.equal(await tr('#designNearest .design-nearest-head > svg').count(),0);
 assert.equal(await tr('#designNearest .bella-booking-taxi').isVisible(),false);
 assert.match(await tr('#bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 assert.equal(await tr('#customerNoticeOverviewV376 .customer-notice-megaphone-v454').isVisible(),false);
 assert((await tr('#bookingDogProfile').boundingBox()).y>=40,'overview card leaves deliberate headroom');
 assert.equal(await tr('#bellaReservationsDock > span:last-child').innerText(),'Moje rezervácie');
 assert.equal(await tr('#designNearest .design-friends-button').count(),1);
 assert.equal(await tr('#designNearest .design-friend-strip img').count(),1);
 await tr('#bellaAllReservations').click();
 await visible('#bellaBookingsDog');
 assert.match(await tr('#designNearest').innerText(),/Čaká sa/);
 assert.match(await tr('#designNearest > #bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 assert.equal(await tr('#designNearest > #bookingOverviewActionV485').evaluate(el=>el.previousElementSibling.className),'design-overview-carousel');

 assert.match(await tr('#designNearest').innerText(),/S odvozom/);
 for(const [date,status,taxi] of [['2026-12-10','Potvrdená',''],['2026-12-11','Čaká sa','S odvozom do škôlky']]){
   const card=tr('[data-bella-card][data-visit-date="'+date+'"]');
   assert.equal(await card.locator('.design-nearest-head strong + .bella-booking-status').innerText(),status);
   assert.equal(await card.locator('.design-nearest-head .design-visit-edit').isVisible(),false);
   assert.equal(await card.locator('.bella-booking-actions button').count(),2);
   assert.equal(await card.locator('[data-bella-action=taxi]').innerText(),taxi?'Upraviť odvoz':'Pridať odvoz');
   assert.equal(await card.getByRole('button',{name:'Zrušiť rezerváciu',exact:true}).count(),1);
   assert(await card.locator('.bella-booking-actions button').evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44&&el.scrollWidth<=el.clientWidth+1)));
   const item=card.locator('.bella-booking-directions');
   if(taxi){
     assert.equal(await item.innerText(),dogs===2?'Bella · '+taxi:taxi);
     assert(await item.evaluate(el=>el.parentElement.classList.contains('design-nearest-head')));
   }else assert.equal(await item.isVisible(),false);
   assert.equal(await card.locator('.design-visit-footer .bella-booking-taxi').count(),0);
 }
 for(const [mode,label] of [['dropoff','S odvozom zo škôlky'],['pickup_dropoff','S odvozom do/zo škôlky'],['pickup','S odvozom do škôlky']]){
   await page.evaluate(mode=>{state.data.requests[1].taxi_mode=mode;renderAll();},mode);
   assert.equal(await tr('.design-visit-card[data-visit-date="2026-12-11"] .bella-booking-directions').innerText(),dogs===2?'Bella · '+label:label);
 }

 assert(!/Bez odvozu/.test(await tr('#designNearest').innerText()));
 assert.equal(await tr('#designNearest [data-status=approved] .bella-booking-status').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 assert.notEqual(await tr('#designNearest [data-status=pending] .bella-booking-status').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 assert.equal(await tr('#bellaBookingsDog .bella-compact-vaccines button').count(),3);
 assert.equal(await tr('#bookingDogProfile').isVisible(),false);
 const cards=await tr('#designNearest .design-visit-card[data-bella-card]').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect()));
 assert(cards[1].y>=cards[0].bottom,'bookings are stacked rather than swiped');
 const actionCard=tr('[data-bella-card][data-visit-date="2026-12-10"]');
 await page.evaluate(()=>{window.__previewActions=[];const a=window.customerDesignOpenTaxi,b=window.customerDesignCancelBookingV428;
 window.customerDesignOpenTaxi=(...args)=>{window.__previewActions.push(['taxi',...args]);return a(...args)};
 window.customerDesignCancelBookingV428=(...args)=>{window.__previewActions.push(['cancel',...args]);return b(...args)};});
 await actionCard.locator('[data-bella-action=taxi]').click();
 await visible('#bookingTaxiEditV201');
 await tr('#taxiEditCloseV201').click();
 await actionCard.locator('[data-bella-action=cancel]').click();
 await visible('[data-cancel-reason=none]');
 await tr('#customerDesignModal .design-modal-close').click();
 assert.deepEqual(await page.evaluate(()=>window.__previewActions.map(a=>[a[0],!!(a[1]||a[2])])),[['taxi',true],['cancel',true]]);
 await tr('#bookingOverviewActionV485').click();
 await visible('#bellaCalendarDogs');
 assert.match(await tr('#bookingPickerTitleV37').innerText(),/Rezervovať miesto/);
 assert.equal(await tr('#customerWinterLights-calendar').count(),0);
 assert.equal(await tr('#bellaCalendarDogs .bella-compact-dog').count(),dogs);
 const rail=tr('#bookingPickerDaysV37 .calendar-month-rail-v445');
 await rail.waitFor({state:'visible',timeout:4500});
 const month=(m,step)=>tr('#bookingPickerDaysV37 [data-month="'+m+'"] .calendar-month-header-v447 [data-bella-month-step="'+step+'"]');
 assert.equal(await rail.locator(':scope > .calendar-month-pane-v445').count(),2);
 assert.equal(await rail.locator('.booking-picker-week-days-v127').evaluateAll(rows=>Math.max(...rows.map(r=>r.children.length))),5,'only working days occupy each row');
 assert.equal(await month('2026-12','previous').isDisabled(),true);
 await month('2026-12','next').click();
 await page.waitForFunction(()=>document.querySelector('#bookingPickerDaysV37 .calendar-month-rail-v445').scrollLeft>100);
 assert.equal(await month('2027-01','next').isDisabled(),true);
 await month('2027-01','previous').click();
 await page.waitForFunction(()=>document.querySelector('#bookingPickerDaysV37 .calendar-month-rail-v445').scrollLeft<2);
 const nextDate=tr('#bookingPickerV37 .booking-day-v37[data-date="2026-12-16"]');
 await nextDate.click();
 await visible('#bookingPickerSubmitV37');
 assert(await page.evaluate(()=>document.querySelector('#bookingPickerSubmitV37').getBoundingClientRect().bottom<=document.querySelector('#bookingPickerTaxiByDayV91').getBoundingClientRect().top));
 await visible('#bookingPickerTaxiByDayV91 .taxi-switch-v479');
 await tr('#bookingPickerCloseV37').click();
 await visible('#bellaBookingsDog');
 await tr('#bookingDockSettingsV485').click();
 await visible('#bookingDockMenuV485[data-bella-menu]');
 let menu=tr('#bookingDockMenuV485');
 for(const name of ['Správy','Oznamy','Žiacka knižka','E-shop','Nastavenia aplikácie','Odhlásiť sa','Facebook','Instagram'])assert((await menu.innerText()).includes(name));
 assert.equal(await tr('#bookingDockMenuV485 .bella-menu-social a').count(),2);
 assert.equal(await menu.locator('.booking-dock-card > .booking-dock-row').evaluateAll(rows=>rows.map(r=>r.querySelector('span').textContent).join('|')),'Správy|Oznamy|Žiacka knižka|E-shop|Kontakt a otváracie hodiny|Odhlásiť sa');
 assert(await menu.locator('[data-dock-action=customerMessagesV363]>svg').evaluate(el=>getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)'));

 const protectedActions=menu.locator('.booking-dock-app-settings :is(.menu-deletion-link-v407,[data-dock-action=menuGuideV358])');
 assert.equal(await protectedActions.count(),2);
 assert.equal(await protectedActions.first().isVisible(),false);
 await menu.locator('[data-dock-action=appSettings]').click();
 assert.equal(await protectedActions.first().isVisible(),true);
 await menu.locator('[data-dock-action=appSettings]').click();
 await menu.locator('[data-dock-action="customerMessagesV363"]').click();
 await visible('#supportChatModalV52');
 await page.evaluate(()=>{
   state.data.monthly_totals=[{dog_id:1,month:'2026-01-01',visits:2},{dog_id:1,month:'2026-02-01',visits:0},{dog_id:1,month:'2026-10-01',visits:7},{dog_id:1,month:'2026-11-01',visits:5},{dog_id:1,month:'2026-12-01',visits:3},{dog_id:2,month:'2026-05-01',visits:83},{dog_id:1,month:'2025-11-01',visits:99}];
   state.data.visits=[{id:511,dog_id:1,visit_date:'2026-09-10'},{id:512,dog_id:1,visit_date:'2026-09-10'},{id:513,dog_id:1,visit_date:'2026-11-10'}];
 });
 await tr('#bookingDockDogV485').click();
 await visible('#customerPassportPageV500');
 const portrait=await tr('#customerPassportV500 .passport-photo').boundingBox();
 assert(Math.abs(portrait.width-portrait.height)<1,'portrait stays square');
 assert.equal(await tr('.passport-shortcuts button').count(),0);
 assert.equal(await tr('#customerPassportV500 .passport-identity-preview-form > .passport-extra-preview').count(),1);
 assert.equal(await tr('.passport-photo').evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(206, 118, 166)');
 assert.match(await tr('#passportVisitsV503 h3').innerText(),/2026/);
 assert.equal(await tr('.passport-year-ticks text[y="119"]').count(),12);
 assert.deepEqual(await tr('.passport-year-points circle title').allTextContents(),['január: 2','február: 0','september: 1','október: 7','november: 5','december: 3']);
 assert.equal(await tr('.passport-year-points path').count(),4,'no connecting line across unknown months');
 assert.equal(await tr('#passportVisitsV503 + .passport-friends-preview').count(),1);

 assert.equal(await tr('#supportChatModalV52').isVisible(),false);
 await tr('#navBooking').click();
 await visible('#bookingDogProfile');
 await page.evaluate(()=>{state.data.dogs[0].sex='male';});
 await tr('#bookingDockDogV485').click();await visible('#customerPassportPageV500');
 assert.equal(await tr('.passport-photo').evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(106, 153, 201)');
 await tr('#navBooking').click();
 await page.evaluate(()=>{state.data.dogs[0].sex='female';});
 assert.equal(await tr('#customerPassportPageV500').count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(process.env.BELLA_SHOT_DIR&&dogs===1&&width===390){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-home.png',fullPage:true});
  await tr('#bookingDockDogV485').click();await visible('#customerPassportPageV500');
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-passport.png'});
  await tr('#passportVisitsV503').scrollIntoViewIfNeeded();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-visits.png'});
  await tr('#navBooking').click();
  await tr('#bellaReservationsDock').click();await visible('#bellaBookingsDog');
  assert.equal(await tr('.design-visit-card[data-visit-date="2026-12-10"] [data-bella-action=taxi]').innerText(),'Pridať odvoz');
  assert.equal(await tr('.design-visit-card[data-visit-date="2026-12-11"] .bella-booking-directions').innerText(),'S odvozom do škôlky');
  assert(await tr('.design-visit-card[data-visit-date="2026-12-10"] .design-friends-button').isVisible());
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-bookings.png'});
  await page.evaluate(()=>{document.documentElement.dataset.customerTheme='dark';});
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-bookings-dark.png'});
  await page.evaluate(()=>{document.documentElement.dataset.customerTheme='light';});
  await tr('#bookingOverviewActionV485').click();await visible('#bellaCalendarDogs');
  await tr('#bookingPickerV37 .booking-day-v37[data-date="2026-12-16"]').click();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-calendar.png'});
  await tr('#bookingPickerCloseV37').click();
  await tr('#bookingDockSettingsV485').click();await visible('#bookingDockMenuV485[data-bella-menu]');
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-menu.png',animations:'disabled'});
  await tr('#bookingDockSettingsV485').click();
 }
 if(dogs===2){
   await page.evaluate(()=>{state.selectedDogId=2;renderAll()});
   assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
   assert.equal(await tr('#bellaReservationsDock').count(),0);
   await page.evaluate(()=>{state.selectedDogId=1;renderAll()});
   await visible('#bellaReservationsDock');
 }
 await tr('#bookingDockSettingsV485').click();
 await visible('#bookingDockMenuV485[data-bella-menu]');
 await page.evaluate(()=>{state.session.user.id='synthetic-browser';renderAll()});
 assert.equal(await tr('#bookingDockMenuV485').isVisible(),false);
 assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
 assert.equal(await tr('#bellaReservationsDock').count(),0);
 assert(!errors.length,errors.join('\n'));
 console.log(engine.name(), dogs+' dog(s)', width+'px', 'confirmed');
 await context.close();
 }
 }finally{await browser?.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
