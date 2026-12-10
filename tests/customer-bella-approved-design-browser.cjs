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

 const capture=engine===chromium&&process.env.BELLA_SHOT_DIR&&dogs===1&&width===390;
 const modalProof=async(name)=>{if(capture)await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+name+'.png',animations:'disabled'});};
 const tr=(selector)=>page.locator(selector);
 const visible=(selector)=>tr(selector).first().waitFor({state:'visible',timeout:4500});
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T08:15:00Z';state.data.dogs[0].birth_date='2023-12-09';state.data.dogs[0].breed='Border kólia';state.data.availability.days=Array.from({length:42},(_,i)=>{const d=new Date(Date.UTC(2026,11,7+i));return {date:d.toISOString().slice(0,10),capacity:10,occupied:3,available:7,bookings_open:d.getUTCDay()>0&&d.getUTCDay()<6,dogs:[{dog_id:95,name:'Testovací škôlkar',photo_url:'https://inbox.fixture/storage/fixture-dog.png?friend=1'}]}}).filter(d=>{const weekday=new Date(d.date+'T12:00:00Z').getUTCDay();return weekday>0&&weekday<6});state.data.availability.opening_preview=state.data.availability.days.filter(d=>d.date.startsWith('2027-01-')).map(({date,bookings_open})=>({date,bookings_open}));renderAll();});
 assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
 assert.equal(await tr('#bellaReservationsDock').count(),0);
 assert.equal(await tr('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--chv-page').trim()),'','ordinary account cannot activate pilot palette');
 if(dogs===1){
   await page.evaluate(()=>{
     state.data.notifications=[{id:789,entity_id:81,notification_type:'pass_expiry',event_key:'pass_expiry:81:2026-12-23:14',title:'Permanentka končí',body:'Vyberte termín.'}];
     renderNotifications();
   });
   assert.equal(await tr('#notificationList .care-notice').count(),1,'ordinary accounts keep the same pass expiry prompt');
   await page.evaluate(()=>{state.data.notifications=[];renderNotifications();});
 }
 assert.equal(await tr('#bellaCalendarDock').count(),0);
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
 const palette = await page.evaluate(() => {
   const root=document.documentElement, prior=root.getAttribute('data-customer-theme');
   const c=hex=>hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)/255).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
   const ratio=(a,b)=>{const x=c(a),y=c(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
   try{return ['light','dark'].map(mode=>{
     root.dataset.customerTheme=mode;
     const css=getComputedStyle(root),v=k=>css.getPropertyValue('--chv-'+k).trim().toUpperCase();
     const text=[['ink','page'],['ink','card'],['muted','card'],['brand-action-text','brand-action'],['book-text','book'],['selected-text','selected'],['warning','warning-bg'],['error','error-bg'],['success','success-bg'],['warning-emphasis-text','warning-emphasis']];
     const controls=[['focus','page'],['control','card'],['progress','track']];
     return {mode,page:v('page'),book:v('book'),brand:v('purple-500'),minText:Math.min(...text.map(([a,b])=>ratio(v(a),v(b)))),minControl:Math.min(...controls.map(([a,b])=>ratio(v(a),v(b))))};
   });}finally{if(prior===null)root.removeAttribute('data-customer-theme');else root.setAttribute('data-customer-theme',prior);}
 });
 assert.deepEqual(palette.map(x=>[x.page,x.book,x.brand]),[['#FFF9F5','#FF7416','#B82E7F'],['#211923','#FF7416','#B82E7F']]);
 assert(palette.every(x=>x.minText>=4.5&&x.minControl>=3),JSON.stringify(palette));

 assert.match(await tr('#bellaOverviewMeta').innerText(),/Border kólia · 3 roky/);
 assert.equal(await tr('#customerPassportOverviewV501 button').count(),3);
 assert.match(await tr('#customerPassportOpenV500').innerText(),/Preukaz psíka/);
 assert(await tr('#customerPassportOpenV500').evaluate(e=>e.scrollWidth<=e.clientWidth));
 assert.equal(await tr('#customerPassportOpenV500').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 if(dogs===1)assert((await tr('#bookingDogAvatar').boundingBox()).width>=94);

 if(dogs===1){
   assert.equal(await tr('#bookingDogProfile > #designTicket .design-paws span').count(),10);
   assert.equal(await tr('#designTicket .design-validity').innerText(),'Platnosť do 23.12.2026');
   assert(await tr('#designTicket').evaluate(e=>{
     const badge=getComputedStyle(e.querySelector('.design-validity')),meter=getComputedStyle(e.querySelector('.design-pass-meter-v452>span'));
     return badge.color===meter.backgroundColor&&badge.borderTopWidth==='0px'&&badge.backgroundColor==='rgba(0, 0, 0, 0)';
   }));
   assert.equal(await tr('#customerWinterLights-overview').evaluate(e=>e.previousElementSibling.id),'bookingDogProfile');
 }
 assert.equal(await tr('#customerShopV414').isVisible(),false);
 assert.equal(await tr('.bottom-nav').evaluate(nav=>getComputedStyle(nav).gridTemplateColumns.split(' ').length),5);
 assert.equal(await tr('#bellaAriaDock').count(),0,'Aria does not occupy space without a notice');
 const restingDock=await tr('.bottom-nav').boundingBox();
 assert.deepEqual(await tr('#bellaOverviewShortcuts button').evaluateAll(nodes=>nodes.map(node=>node.id)),['customerPassportOpenV500','bellaOverviewMessages','bellaOverviewVaccines']);
 assert.equal(await tr('#customerPassportOverviewV501').isVisible(),false,'the overview no longer duplicates the three vaccine controls');
 assert.equal(await tr('#bellaOverviewVaccines').getAttribute('data-status'),'valid');
 if(dogs===1)assert(await page.evaluate(()=>{
   const photo=$('bookingDogAvatar').getBoundingClientRect(),row=$('bellaOverviewShortcuts').getBoundingClientRect();
   return row.left>=photo.right-1&&row.top<photo.bottom&&row.right<=innerWidth;
 }));
 if(dogs===1){
   assert(await tr('#bookingDogProfile').evaluate(el=>parseFloat(getComputedStyle(el).marginBlockStart)<=17));
   assert(await page.evaluate(()=>{const name=$('bookingDogName').getBoundingClientRect(),meta=$('bellaOverviewMeta').getBoundingClientRect();return meta.top-name.bottom<=17&&meta.top>name.top;}));
 }
 await page.evaluate(()=>{
   state.data.notifications=[{id:790,entity_id:81,notification_type:'pass_expiry',event_key:'pass_expiry:81:2026-12-23:14',title:'Permanentka končí',body:'Vyberte termín.'}];
   renderNotifications();
 });
 assert.equal(await tr('#notificationList .care-notice').count(),0,'Bellin pilot omits the old in-app pass expiry');
 assert.equal(await tr('#notificationPopup').isVisible(),false);
 assert.equal(await tr('#bellaAriaDock').count(),0);
 if(dogs===1)assert.equal(await tr('#designTicket .design-validity').innerText(),'Platnosť do 23.12.2026');
 assert(await page.evaluate(()=>{const b=document.querySelector('.bottom-nav'),n=b.getBoundingClientRect(),items=[...b.querySelectorAll('button')].filter(el=>el.getClientRects().length);return items.length===5&&n.left>=0&&n.right<=innerWidth&&Math.abs(n.left-(innerWidth-n.right))<2&&items.every(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44&&el.scrollWidth<=el.clientWidth+1;});}));
 assert((await tr('#customerPassportOpenV500').boundingBox()).height>=44);
 assert((await tr('#customerPassportOpenV500>.bella-passport-face').boundingBox()).height<=32);
 await page.evaluate(()=>{state.data.notifications=[{id:791,notification_type:'booking_approved',title:'Rezervácia na 7. 12. je schválená.',body:'Už sa tešíme!'}];renderNotifications();});
 await visible('#bellaAriaDock .bella-aria-bubble');
 assert.match(await tr('#bellaAriaDock .bella-aria-bubble p').innerText(),/schválená/);
 assert.equal(await tr('#notificationPopup').isVisible(),false);
 assert.deepEqual(await tr('.bottom-nav').boundingBox(),restingDock,'Aria never contracts or moves the dock');
 assert(await page.evaluate(()=>{
   const aria=$('bellaAriaDock'),face=aria.querySelector('img').getBoundingClientRect(),bubble=aria.querySelector('.bella-aria-bubble').getBoundingClientRect(),dock=document.querySelector('.bottom-nav').getBoundingClientRect();
   return face.right<=bubble.left&&bubble.right<=innerWidth&&face.bottom<=dock.top+1;
 }));
 await tr('#bellaAriaDock button').click();
 assert.equal(await tr('#bellaAriaDock').count(),0);
 await page.evaluate(()=>{state.data.notifications=[{id:795,notification_type:'day_closed',title:'Škôlka zatvorená',body:'Dnes je zatvorené.'}];renderNotifications();});
 await visible('#bellaAriaDock .bella-aria-bubble');
 await page.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'));renderNotifications();});
 assert.equal(await tr('#bellaAriaDock').count(),0,'Previously presented notice does not pop back up after reopening');
 assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('bellin:aria:seen:synthetic-overview-owner')).includes('notice:795')));

 await page.evaluate(()=>{
   state.data.requests=[{id:792,dog_id:1,reservation_id:793,reservation_date:bratislavaToday(),status:'approved',decided_at:new Date().toISOString()}];
   state.data.reservations=[{id:793,dog_id:1,status:'booked',reservation_date:bratislavaToday()}];
   renderNotifications();
 });
 await visible('#bellaAriaDock .bella-aria-bubble');
 assert.match(await tr('#bellaAriaDock .bella-aria-bubble p').innerText(),/schválená. Už sa tešíme!/);
 await tr('#bellaAriaDock button').click();
 await page.evaluate(()=>{state.data.requests=[];state.data.reservations=[];renderNotifications();});
 await page.evaluate(async()=>{window.__noticeFixture=[{id:61,active:true,title:'Otváracie dni počas sviatkov',body:'Skúšobný oznam',image_path:'fixture/notice.png',overview_text:'Skúšobný oznam',valid_from:'2026-12-01',show_in_overview:true}];await loadAnnouncements(true);});
 await page.evaluate(()=>{const a={id:201,dog_id:1,reservation_date:'2026-12-10',status:'approved',taxi_mode:'none',reservation_id:101};state.data.reservations=[{...a,id:101,status:'booked'}];state.data.requests=[a,{...a,id:202,reservation_id:null,reservation_date:'2026-12-11',status:'pending',taxi_mode:'pickup'}];renderAll()});
 await visible('#designNearest .design-visit-card[data-bella-card]');
 assert.equal(await tr('#designNearest').getByRole('img',{name:'Potvrdená rezervácia'}).count(),1);
 assert.doesNotMatch(await tr('#designNearest').innerText(),/Potvrdená/);
 assert.equal(await tr('#designNearest .design-visit-card[data-bella-card]').count(),1,'Prehľad shows exactly the nearest reservation');
 assert.equal(await tr('#designNearest .bella-booking-day').innerText(),'štv');
 assert(await tr('.design-visit-edit .bella-edit-label').first().evaluate(e=>{
  const b=e.getBoundingClientRect(),r=e.parentElement.getBoundingClientRect();
  return Math.abs((b.top+b.bottom-r.top-r.bottom)/2)<1&&r.height>=44&&b.height>=27;
 }));

 assert.equal(await tr('#designNearest #bookingOverviewActionV485 .bella-add-plus').innerText(),'+');
 const ctaGeometry=await tr('#designNearest').evaluate(root=>{
  const add=root.querySelector('#bookingOverviewActionV485'),face=add.querySelector('.bella-add-face'),all=root.querySelector('#bellaAllReservations'),title=root.querySelector('.design-visits-title h2');
  return [add.getBoundingClientRect().height,face.getBoundingClientRect().height,title.getBoundingClientRect().height,getComputedStyle(face).backgroundColor,getComputedStyle(all).backgroundColor];
 });
 assert(ctaGeometry[0]>=44&&ctaGeometry[1]<=ctaGeometry[2]+1&&ctaGeometry[3]===ctaGeometry[4],JSON.stringify(ctaGeometry));
 assert.equal(await tr('#designNearest .bella-booking-day').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');

 assert.equal(await tr('#designNearest .bella-booking-actions').count(),0);
 await tr('#designNearest .design-visit-edit').first().click();
 await visible('#customerDesignModalBody');
 await modalProof('upravit-rezervaciu');
 assert.match(await tr('#customerDesignModalBody').innerText(),/Rezervácia|Odvoz|Zrušiť|Zmeniť/i);
 await page.keyboard.press('Escape');
 await tr('#customerDesignModalBody').waitFor({state:'hidden',timeout:4500});
 assert.equal(await tr('#designNearest .design-visits-title small').isVisible(),false);
 assert.equal(await tr('#designNearest .design-nearest-head > svg').count(),0);
 assert.equal(await tr('#designNearest .bella-booking-taxi').isVisible(),false);
 assert.match(await tr('#bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 assert.equal(await tr('#customerNoticeOverviewV376 .customer-notice-megaphone-v454').isVisible(),false);
 if(dogs===1)assert(await page.evaluate(()=>{
   const app=$('appView'),profile=$('bookingDogProfile');
   const top=profile.getBoundingClientRect().top-app.getBoundingClientRect().top;
   const safe=parseFloat(getComputedStyle(app).paddingTop);
   return top>=safe&&top<=safe+34;
 }),'lifted overview card stays just below the app safe area');
 assert.equal(await tr('#bellaReservationsDock').getAttribute('aria-label'),'Moje rezervácie');
 assert.equal(await tr('#bellaReservationsDock > span:last-child').innerText(),width<=375?'Rezervácie':'Moje rezervácie');
 assert.equal(await tr('#designNearest .design-friends-button').count(),1);
 assert.equal(await tr('#designNearest .design-friend-strip img').count(),1);
 await tr('#bellaAllReservations').click();
 await visible('#bellaBookingsDog');
 await visible('#bellaBookingsDog + #bellaBookingsFriends');
 assert.doesNotMatch(await tr('#designNearest').innerText(),/Čaká sa/);
 assert.match(await tr('#designNearest').innerText(),/Čaká na schválenie/);
 assert.match(await tr('#designNearest > #bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 assert.equal(await tr('#designNearest > #bookingOverviewActionV485').evaluate(el=>el.previousElementSibling.className),'design-overview-carousel');

 assert.match(await tr('#designNearest').innerText(),/S odvozom/);
 for(const [date,status,taxi] of [['2026-12-10','Potvrdená',''],['2026-12-11','Čaká sa','S odvozom do škôlky']]){
   const card=tr('[data-bella-card][data-visit-date="'+date+'"]');
   const statusIndicator=card.locator('.design-nearest-head strong + .bella-booking-status');
   if(status==='Čaká sa')assert.equal(await statusIndicator.isVisible(),false);
   else {
     assert.equal(await statusIndicator.isVisible(),false);
     assert.equal(await card.getByRole('img',{name:'Potvrdená rezervácia'}).count(),1);
   }
   assert.equal(await card.locator('.design-nearest-head .design-visit-edit').isVisible(),false);
   assert.equal(await card.locator('.bella-booking-actions button').count(),2);
   assert.equal(await card.locator('[data-bella-action=taxi]').innerText(),taxi?'Upraviť odvoz':'Pridať odvoz');
   assert.equal(await card.getByRole('button',{name:'Zrušiť rezerváciu',exact:true}).count(),1);
   assert(await card.locator('.bella-booking-actions button').evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44&&el.scrollWidth<=el.clientWidth+1)));
   const item=card.locator('.bella-booking-directions');
   if(taxi){
     assert.equal((await item.locator('span').innerText()).trim(),dogs===2?'Bella · '+taxi:taxi);
     assert(await item.evaluate(el=>el.parentElement.classList.contains('design-nearest-head')));
     assert.equal(await item.locator('svg path').getAttribute('d'),await card.locator('[data-bella-action=taxi] svg path').getAttribute('d'));
   }else assert.equal(await item.isVisible(),false);
   assert.equal(await card.locator('.design-visit-footer .bella-booking-taxi').count(),0);
 }
 for(const [mode,label] of [['dropoff','S odvozom zo škôlky'],['pickup_dropoff','S odvozom do/zo škôlky'],['pickup','S odvozom do škôlky']]){
   await page.evaluate(mode=>{state.data.requests[1].taxi_mode=mode;renderAll();},mode);
   assert.equal((await tr('.design-visit-card[data-visit-date="2026-12-11"] .bella-booking-directions span').innerText()).trim(),dogs===2?'Bella · '+label:label);
 }

 assert(!/Bez odvozu/.test(await tr('#designNearest').innerText()));
 assert.equal(await tr('#designNearest [data-status=approved] .bella-booking-check').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(36, 115, 71)');
 const shownColors=await tr('#designNearest :is([data-status=approved],[data-status=pending])[data-bella-card]').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).backgroundColor));
 assert.deepEqual(shownColors,['rgb(237, 247, 239)','rgb(255, 246, 221)']);
 const actionFace=await tr('#designNearest [data-status=approved] .bella-booking-actions button').evaluateAll(nodes=>nodes.map(el=>[getComputedStyle(el).color,getComputedStyle(el,'::before').borderTopColor,getComputedStyle(el,'::before').top]));
 assert.deepEqual(actionFace,[['rgb(121, 83, 0)','rgb(184, 129, 6)','5px'],['rgb(166, 37, 58)','rgb(196, 81, 98)','5px']]);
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
 assert.equal(await tr('#taxiEditTitleV201').innerText(),'Pridať odvoz');
 assert.equal(await tr('#bookingTaxiEditV201 [data-edit-taxi] .bella-taxi-choice-copy svg').count(),3);
 await modalProof('odvoz');
 await tr('#taxiEditCloseV201').click();
 await actionCard.locator('[data-bella-action=cancel]').click();
 await visible('[data-cancel-reason=none]');
 assert.equal(await tr('#customerDesignModal [data-cancel-reason]').count(),3);
 assert(await tr('#customerDesignModal [data-cancel-reason]').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).textAlign==='center'&&el.getBoundingClientRect().height>=44)));
 assert(await tr('#bookingTaxiEditV201 [data-edit-taxi]').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).justifyContent==='space-between')));
 assert.match(await tr('#customerDesignModal').innerText(),/Môj psík ochorel/);
 await modalProof('zrusit-rezervaciu');
 await tr('#customerDesignModal .design-modal-close').click();
 assert.deepEqual(await page.evaluate(()=>window.__previewActions.map(a=>[a[0],!!(a[1]||a[2])])),[['taxi',true],['cancel',true]]);
 await page.evaluate(two=>{
   if(two)Object.assign(state.data.passes[0],{is_shared:true,dog_ids:[1,2],used_entries:0});
   for(const row of [...state.data.requests,...state.data.reservations])row.entry_type='single';
 },dogs===2);
 await tr('#bellaCalendarDock').click();
 await visible('#bellaCalendarDogs');
 assert.equal(await tr('#bellaCalendarDock').getAttribute('aria-current'),'page');
 assert.equal(await tr('#bellaReservationsDock').getAttribute('aria-current'),null);
 assert.equal(await tr('#bookingPickerTitleV37').textContent(),'Kalendár');
 assert.equal(await tr('#bookingPickerCloseV37').getAttribute('aria-label'),'Zavrieť kalendár');
 assert((await tr('#bookingPickerCloseV37').boundingBox()).height>=44);
 assert((await tr('#bookingPickerCloseV37').boundingBox()).y<(await tr('#bellaCalendarDogs').boundingBox()).y);
 assert.equal(await tr('#bellaCalendarDogs small:not(.bella-compact-vaccines small)').count(),0);
 assert.equal(await tr('#customerWinterLights-calendar').count(),0);
 assert.equal(await tr('#bellaCalendarDogs .bella-compact-dog').count(),dogs);
 assert.equal(await tr('#bookingPickerSmartDaysV199').isVisible(),false);
 assert.equal(await tr('#bookingPickerDaysV37 .booking-day-v37.selected').count(),0);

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
 const firstTaxi=tr('#bookingPickerTaxiByDayV91 .bella-taxi-trigger').first();
 await firstTaxi.waitFor({state:'visible'});
 assert.equal(await firstTaxi.innerText(),'+ Pridať odvoz');
 const selected=tr('#bookingPickerTaxiByDayV91 .bella-selected-compact').first();
 assert.match(await selected.locator('time').innerText(),/^St\. 16\. 12\.$/);
 assert.equal(await selected.locator('.bella-selected-pass').innerText(),dogs===2?'Vstup 1 a 2 z 10':'Vstup 4 z 10');
 assert(await selected.evaluate(row=>{
   const focus=[row.querySelector('time'),row.querySelector('.bella-selected-pass'),row.querySelector('.bella-taxi-trigger')].map(e=>e.getBoundingClientRect());
   return focus[2].height>=44&&focus[1].right<=focus[2].left&&focus[0].right<=focus[1].left&&focus.every(r=>Math.abs(r.top+r.height/2-(focus[2].top+focus[2].height/2))<2);
 }));
 await page.evaluate(()=>{state.data.passes[0].valid_until='2026-12-15';window.customerDesignRefreshCalendarV351();});
 assert.equal(await selected.locator('.bella-selected-pass').count(),0,'expired pass cannot advertise an entry');
 await page.evaluate(()=>{state.data.passes[0].valid_until='2026-12-23';window.customerDesignRefreshCalendarV351();});
 assert.equal(await tr('#bookingPickerTaxiByDayV91 [data-taxi-none]').count(),0);
 assert.equal(await tr('#bookingPickerTaxiByDayV91 [data-taxi-mode]').count(),0);
 await firstTaxi.click();
 assert.equal(await firstTaxi.getAttribute('aria-expanded'),'true');
 const choices=tr('#bookingPickerTaxiByDayV91 .bella-selected-directions .taxi-dog-v459').first().locator('[data-taxi-mode]');
 assert.deepEqual((await choices.allTextContents()),['Do škôlky','Do/zo škôlky','Zo škôlky']);
 assert.equal(await firstTaxi.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 223, 114)');
 await choices.first().click();
 assert.equal(await choices.first().getAttribute('aria-pressed'),'true');
 await choices.first().click();
 assert.equal(await choices.first().getAttribute('aria-pressed'),'false');
 await tr('#bookingPickerCloseV37').click();
 await visible('#bellaBookingsDog');
 await visible('#bellaBookingsDog + #bellaBookingsFriends');
 assert.equal(await tr('#bellaCalendarDock').getAttribute('aria-current'),null);
 assert.equal(await tr('#bellaReservationsDock').getAttribute('aria-current'),'page');
 await tr('#bookingDockSettingsV485').click();
 await visible('#bookingDockMenuV485[data-bella-menu]');
 let menu=tr('#bookingDockMenuV485');
 for(const name of ['Oznamy','Žiacka knižka','E-shop','Nastavenia aplikácie','Odhlásiť sa','Facebook','Instagram'])assert((await menu.innerText()).includes(name));
 assert.equal(await tr('#bookingDockMenuV485 .bella-menu-social a').count(),2);
 assert.equal(await menu.locator('.booking-dock-card > .booking-dock-row,.booking-dock-card > .bella-menu-contact > summary').evaluateAll(rows=>rows.map(r=>r.querySelector('span').textContent).join('|')),'Oznamy|Žiacka knižka|E-shop|Kontakt|Odhlásiť sa');
 const contactMenu=menu.locator('.bella-menu-contact'),contactTrigger=contactMenu.locator('summary');
 const contactLinks=contactMenu.locator('a');
 assert.equal(await contactLinks.first().isVisible(),false);
 await contactTrigger.press('Enter');
 assert.equal(await contactLinks.first().isVisible(),true);
 assert.deepEqual(await contactLinks.evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['tel:+421951069395','mailto:chvostikovo.psiaskolka@gmail.com']);
 assert(await contactMenu.evaluate(el=>el.querySelector('a').getBoundingClientRect().left>el.querySelector('summary').getBoundingClientRect().left));
 await contactTrigger.press('Space');
 assert.equal(await contactLinks.first().isVisible(),false);

 assert.equal(await menu.locator('[data-dock-action=customerMessagesV363]').count(),0);

 const protectedActions=menu.locator('.booking-dock-app-settings :is(.menu-deletion-link-v407,[data-dock-action=menuGuideV358])');
 assert.equal(await protectedActions.count(),2);
 assert.equal(await protectedActions.first().isVisible(),false);
 await menu.locator('[data-dock-action=appSettings]').click();
 assert.equal(await protectedActions.first().isVisible(),true);
 for(const [row,controls] of [['.booking-dock-locale','.customer-menu-locale-buttons'],['.booking-dock-theme','.booking-dock-theme-choices']]){
   const setting=menu.locator(row);
   assert(await setting.evaluate((el,selector)=>{
     const r=el.getBoundingClientRect(),c=el.querySelector(selector).getBoundingClientRect(),l=el.firstElementChild.getBoundingClientRect(),parent=el.parentElement.querySelector('summary').getBoundingClientRect();
     return r.left>parent.left&&r.right-c.right<12&&c.width<r.width/2&&l.right<=c.left;
   },controls),row+' is clearly nested with a compact right-aligned switch');
 }
 const darkChoice=menu.locator('[data-customer-theme-choice=dark]'), lightChoice=menu.locator('[data-customer-theme-choice=light]');
 await darkChoice.press('Enter');
 assert.equal(await darkChoice.getAttribute('aria-pressed'),'true');
 await lightChoice.press('Enter');
 assert.equal(await lightChoice.getAttribute('aria-pressed'),'true');
 const englishChoice=menu.locator('.booking-dock-locale [data-customer-locale=en]');
 const slovakChoice=menu.locator('.booking-dock-locale [data-customer-locale=sk]');
 await englishChoice.press('Enter');
 await page.waitForFunction(()=>document.documentElement.lang==='en');
 assert.equal(await englishChoice.getAttribute('aria-pressed'),'true');
 await slovakChoice.press('Enter');
 await page.waitForFunction(()=>document.documentElement.lang==='sk');
 assert.equal(await slovakChoice.getAttribute('aria-pressed'),'true');
 await menu.locator('[data-dock-action=appSettings]').click();
 await tr('#navBooking').click();
 await tr('#bellaOverviewMessages').click();
 await visible('#supportChatModalV52');
 await page.evaluate(()=>{
   state.data.monthly_totals=[{dog_id:1,month:'2026-01-01',visits:2},{dog_id:1,month:'2026-02-01',visits:0},{dog_id:1,month:'2026-10-01',visits:7},{dog_id:1,month:'2026-11-01',visits:5},{dog_id:1,month:'2026-12-01',visits:3},{dog_id:2,month:'2026-05-01',visits:83},{dog_id:1,month:'2025-11-01',visits:99}];
   state.data.visits=[{id:511,dog_id:1,visit_date:'2026-09-10'},{id:512,dog_id:1,visit_date:'2026-09-10'},{id:513,dog_id:1,visit_date:'2026-11-10'}];
 });
 await tr('#bookingDockDogV485').click();
 await visible('#customerPassportPageV500');
 const sections=tr('.bella-passport-sections button');
 assert.deepEqual(await sections.allTextContents(),['Údaje psíka','Môj veterinár','Návštevy']);
 for(const [index,selector] of [[1,'.passport-vet-section h3'],[2,'#passportVisitsV503 h3'],[0,'.passport-details-heading h3']]){
   await sections.nth(index).click();
   assert(await tr(selector).evaluate(node=>node===document.activeElement&&node.closest('#customerPassportPageV500')!==null));
 }
 assert(await tr('#customerPassportV500 .passport-contact').evaluate(el=>Math.abs(el.getBoundingClientRect().width-el.previousElementSibling.getBoundingClientRect().width)<1));
 assert.equal(await tr('#customerPassportV500 .passport-contact summary svg').count(),1);

 assert(await tr('#customerPassportV500 .passport-identity').evaluate(el=>{
   const hero=el.getBoundingClientRect(),photo=el.querySelector('.passport-photo').getBoundingClientRect(),fields=el.querySelector('[data-passport-dog-fields]'),data=fields.getBoundingClientRect();
   const tiles=Array.from(fields.querySelectorAll('dl>div'),tile=>tile.getBoundingClientRect());
   const panel=getComputedStyle(fields),blur=getComputedStyle(fields,'::before'),original=getComputedStyle(el.querySelector('.passport-photo img'));
   const title=el.previousElementSibling;
   return photo.width>=hero.width-3&&photo.height<photo.width*1.12&&data.top>photo.top&&data.bottom<=photo.bottom+1
     &&blur.backdropFilter==='blur(11px)'&&(blur.maskImage||blur.webkitMaskImage).includes('linear-gradient')
     &&title.querySelector('h3').textContent==='Údaje psíka'&&title.getBoundingClientRect().bottom<=hero.top+1&&title.querySelector('[data-passport-action=details]')
     &&panel.backgroundColor==='rgba(0, 0, 0, 0)'&&panel.backgroundImage==='none'
     &&original.filter==='none'&&original.opacity==='1'&&tiles.length===6
     &&tiles.every(tile=>tile.top>=photo.top&&tile.bottom<=photo.bottom+1&&tile.left>=photo.left&&tile.right<=photo.right);
 }), 'six frosted data tiles overlay the compact full-width portrait');
 const colors=await tr('#customerPassportVaccinesV501 .passport-vaccine').first().evaluate(row=>{
   const root=document.documentElement,theme=root.getAttribute('data-customer-theme'),status=row.dataset.status;
   const probe=document.createElement('span');row.append(probe);
   try{return ['light','dark'].flatMap(mode=>{
     root.setAttribute('data-customer-theme',mode);
     return Object.entries({valid:'progress',soon:'warning',expired:'error'}).map(([state,token])=>{
       row.dataset.status=state;
       probe.style.color='var(--chv-'+token+')';
       return [getComputedStyle(row.querySelector('.passport-validity')).color,getComputedStyle(row.querySelector('progress')).color,getComputedStyle(row.querySelector('.passport-progress'),'::after').backgroundColor,getComputedStyle(probe).color];
     });
   });}finally{row.dataset.status=status;probe.remove();if(theme===null)root.removeAttribute('data-customer-theme');else root.setAttribute('data-customer-theme',theme);}
 });
 assert(colors.every(([date,fill,dot,token])=>date===token&&fill===token&&dot===token),JSON.stringify(colors));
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
 await page.evaluate(()=>{state.data.dogs[0].sex='female';renderAll();});
 if(dogs===1){
   assert.equal(await tr('#designTicket').evaluate(e=>e.classList.contains('male')),false);
   assert.equal(await tr('#designTicket .design-paws .used svg').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(223, 119, 175)');
 }

 assert.equal(await tr('#customerPassportPageV500').count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(capture){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-home.png',fullPage:true});
  await tr('#bookingDockDogV485').click();await visible('#customerPassportPageV500');
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-passport.png'});
  await page.addStyleTag({content:`.friends-layout-proof{box-sizing:border-box;padding:12px;border-color:#ecdce7;background:#fdf8fc!important}
.friends-layout-proof .friend-demo-title{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0 0 2px;color:#382337;word-spacing:.14em;letter-spacing:-.02em}
.friends-layout-proof .friend-demo-title small{font-size:9px;white-space:nowrap;word-spacing:.08em;letter-spacing:normal;background:#f4e3ef;color:#76245c;padding:3px 6px;border-radius:20px}
.friends-layout-proof .friend-demo-period{color:#69495f;font-size:10px;margin:0 0 8px;display:block}
.friends-layout-proof .friend-demo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.friends-layout-proof .friend-demo-dog{display:grid;justify-items:center;gap:2px;background:#fff;border:1px solid #f0dce9;border-radius:10px;padding:5px 3px;color:#5a3550;font-size:11px;text-align:center}
.friends-layout-proof .friend-demo-dog i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#f4e5ee;font-style:normal;font-weight:800}
.friends-layout-proof .friend-demo-dog small{font-size:9px}
#bellaFriendsLayoutProof{margin:8px 0 12px;border:1px solid #ecdce7;border-radius:15px}`});
  const friendsDemo = '<h3 class="friend-demo-title">Najčastejší kamoši <small>Ukážkové údaje</small></h3><span class="friend-demo-period">Spoločné návštevy za posledné 3 mesiace</span><div class="friend-demo-grid">'+[['Luno',8],['Nela',6],['Rex',4]].map(([name,n])=>'<div class="friend-demo-dog"><i>'+name[0]+'</i><strong>'+name+'</strong><small>'+n+'× spolu</small></div>').join('')+'</div>';
  await page.evaluate(html=>{let b=document.querySelector('.passport-friends-preview');b.classList.add('friends-layout-proof');b.innerHTML=html;},friendsDemo);
  await tr('.passport-friends-preview').scrollIntoViewIfNeeded();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-visits.png'});
  await tr('#navBooking').click();
  await tr('#bellaReservationsDock').click();await visible('#bellaBookingsDog');
 await visible('#bellaBookingsDog + #bellaBookingsFriends');
  assert.equal(await tr('.design-visit-card[data-visit-date="2026-12-10"] [data-bella-action=taxi]').innerText(),'Pridať odvoz');
  assert.equal((await tr('.design-visit-card[data-visit-date="2026-12-11"] .bella-booking-directions span').innerText()).trim(),'S odvozom do škôlky');
  assert(await tr('.design-visit-card[data-visit-date="2026-12-10"] .design-friends-button').isVisible());
  await page.evaluate(html=>{const b=document.createElement('section');b.id='bellaFriendsLayoutProof';b.className='friends-layout-proof';b.innerHTML=html;document.querySelector('#designNearest').before(b);},friendsDemo);
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-bookings.png'});
  await page.evaluate(()=>document.querySelector('#bellaFriendsLayoutProof').remove());
  await page.evaluate(()=>{document.documentElement.dataset.customerTheme='dark';});
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-bookings-dark.png'});
  await page.evaluate(()=>{document.documentElement.dataset.customerTheme='light';});
  await tr('#bookingOverviewActionV485').click();await visible('#bellaCalendarDogs');
  await tr('#bookingPickerV37 .booking-day-v37[data-date="2026-12-16"]').click();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-calendar.png'});
  await tr('#bookingPickerTaxiByDayV91 .bella-taxi-trigger').first().click();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-calendar-odvoz.png'});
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
 assert.equal(await tr('#bellaAriaDock').count(),0);
 assert(!errors.length,errors.join('\n'));
 console.log(engine.name(), dogs+' dog(s)', width+'px', 'confirmed');
 await context.close();
 }
 }finally{await browser?.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
