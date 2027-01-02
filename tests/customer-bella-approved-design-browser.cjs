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
 page.on('pageerror',e=>errors.push(page.url().split('?').at(-1).slice(0,40)+' '+e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png')){
   const actual=process.env.BELLA_APPROVED_PHOTO&&new URL(route.request().url()).searchParams.get('friend')!=='1';
   return route.fulfill({body:fs.readFileSync(actual?process.env.BELLA_APPROVED_PHOTO:'bella-pilot-v450.webp'),contentType:actual?'image/jpeg':'image/webp'});
 }
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);

 await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-28T08:00:00.000Z';state.data.availability.days=Array.from({length:5},(_,i)=>({date:['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04'][i],capacity:11,occupied:[2,7,10,11,0][i],available:[9,4,1,0,11][i],bookings_open:i!==4}));state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-03',valid_until:'2026-12-23'}];renderAll();});

 const capture=engine===chromium&&(process.env.BELLA_SHOT_DIR||process.env.V535_PROOF)&&dogs===1&&width===390;
 const modalProof=async(name)=>{if(capture&&process.env.BELLA_SHOT_DIR)await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+name+'.png',animations:'disabled'});};
 const tr=(selector)=>page.locator(selector);
 const visible=(selector)=>tr(selector).first().waitFor({state:'visible',timeout:4500});
 const cutout=async(selector,tone,side='start')=>{
   const tile=tr(selector).first();
   await tile.locator(':scope > .bellin-cutout-shape > path:first-child[d]').waitFor({state:'attached',timeout:4500});
   const checks=await tile.evaluate((node,[tone,side])=>{
     const path=node.querySelector(':scope > .bellin-cutout-shape path');
     const symbol=node.querySelector(':scope > :is(.bellin-state-icon,.bellin-action-icon)');
     const rect=symbol.getBoundingClientRect(),box=node.getBoundingClientRect();
     const x=rect.left+rect.width/2-box.left,y=rect.top+rect.height/2-box.top;
     const localX=side==='end'?node.clientWidth-x:x;
     const liquid=node.hasAttribute('data-bellin-section')||node.id==='designTicket';
     const surface=getComputedStyle(node,'::before');
     const lip=path.parentElement.querySelector('.bellin-card-lip');
     const edge=document.createElement('i');edge.style.color='var(--chv-edge)';node.append(edge);const edgeColor=getComputedStyle(edge).color;edge.remove();
     const geometry=path.cloneNode(); geometry.style.fill='black';path.parentElement.append(geometry);
     const notchClear=!geometry.isPointInFill(new DOMPoint(localX,y)), bodyIn=geometry.isPointInFill(new DOMPoint(node.clientWidth/2,node.clientHeight/2));geometry.remove();
     return {tone:node.dataset.bellinCutout===tone,side:node.dataset.bellinSide===side,
       concave:(node.matches('.design-visit-card,.care-card.passport-vaccine,.passport-prevention-cards article')?path.getAttribute('d').includes(' A 15 15 ')&&rect.top<box.top&&(side==='end'?rect.right>box.right:rect.left<box.left):path.getAttribute('d').includes(' C '))&&notchClear,
       body:bodyIn,
       color:liquid?parseFloat(getComputedStyle(path).strokeWidth)<1&&surface.clipPath.startsWith('path(')&&(node.dataset.bellinSection==='calendar'?surface.backgroundColor!=='rgba(0, 0, 0, 0)'&&(surface.backdropFilter||surface.webkitBackdropFilter)==='none':surface.backgroundImage.includes('linear-gradient')):getComputedStyle(path).stroke===(lip?edgeColor:getComputedStyle(symbol).backgroundColor),
       transparent:getComputedStyle(node).backgroundColor==='rgba(0, 0, 0, 0)',
       position:side==='end'?x>node.clientWidth/2:x<node.clientWidth/2};
   },[tone,side]);
   assert(Object.values(checks).every(Boolean),selector+' rounded cutout: '+JSON.stringify(checks));
 };

 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T08:15:00Z';state.data.dogs[0].birth_date='2023-12-09';state.data.dogs[0].breed='Border kólia';state.data.availability.days=Array.from({length:42},(_,i)=>{const d=new Date(Date.UTC(2026,11,7+i));return {date:d.toISOString().slice(0,10),capacity:10,occupied:3,available:7,bookings_open:d.getUTCDay()>0&&d.getUTCDay()<6,dogs:[{dog_id:95,name:'Testovací škôlkar',photo_url:'https://inbox.fixture/storage/fixture-dog.png?friend=1'}]}}).filter(d=>{const weekday=new Date(d.date+'T12:00:00Z').getUTCDay();return weekday>0&&weekday<6});state.data.availability.opening_preview=state.data.availability.days.filter(d=>d.date.startsWith('2027-01-')).map(({date,bookings_open})=>({date,bookings_open}));renderAll();});
 assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
 assert.equal(await tr('#bellaReservationsDock').count(),0);
 assert.equal(await tr('[data-bellin-cutout],.bellin-state-icon').count(),0,'ordinary account has no private cutouts');
 assert.equal(await tr('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--chv-page').trim()),'','ordinary account cannot activate pilot palette');
 if(dogs===1){
   await page.evaluate(()=>{
     state.data.notifications=[{id:789,entity_id:81,notification_type:'pass_expiry',event_key:'pass_expiry:81:2026-12-23:14',title:'Permanentka končí',body:'Vyberte termín.'}];
     renderNotifications();
   });
   assert.equal(await tr('#notificationList .care-notice').count(),1,'ordinary accounts keep the pass expiry prompt with more than five entries');
   await page.evaluate(()=>{state.data.passes[0].used_entries=5;renderNotifications();});
   assert.equal(await tr('#notificationList .care-notice').count(),0,'five remaining entries do not prompt');
   await page.evaluate(()=>{state.data.passes[0].used_entries=4;renderNotifications();});
   assert.equal(await tr('#notificationList .care-notice').count(),1,'six remaining entries prompt');
   await page.evaluate(()=>{state.data.passes[0].used_entries=3;renderNotifications();});
   assert.deepEqual(await page.evaluate(()=>window.customerBellinAriaNoticeRowsV561()),[],'ordinary accounts never use the pilot router');
   await page.evaluate(()=>{state.data.notifications=[];renderNotifications();});
 }
 assert.equal(await tr('#bellaCalendarDock').count(),0);
 await visible('#customerWinterLights-overview');
 assert(await page.evaluate(()=>window.customerOverviewBookingGuidanceV442().missed),'use the existing missed-Sunday booking window');
 await visible('#designWeekDeadline');
 if(dogs===1){
   const publicDate=tr('#designTicket .design-validity');
   assert.match(await publicDate.locator('.validity-date-v503').textContent(),/^Využite do .*23\.\s*12/);
   assert.match(await publicDate.locator('.validity-left-v503').textContent(),/^Zostáva /);
   assert.equal(await publicDate.locator('.validity-date-v503').evaluate(el=>getComputedStyle(el).animationName),'validity-date-v503');
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await publicDate.locator('.validity-left-v503').evaluate(el=>getComputedStyle(el).visibility),'visible');
   await page.emulateMedia({reducedMotion:'no-preference'});
 }
 await page.evaluate(()=>{state.data.chat_staff_phone='+421 951 069 395';state.data.messages=[{id:31,body:'Skúška <správy>',sender_role:'customer',created_at:new Date().toISOString()}];openCustomerChat();});
 await visible('#supportChatModalV52');
 assert.equal(await tr('#supportChatTitleV52').innerText(),'Chvostíkovo');
 assert.equal(await tr('#supportChatCallV182').getAttribute('href'),'tel:+421951069395');
 assert.equal(await tr('[data-bellin-chat-welcome]').count(),0);
 assert.equal(await tr('#supportMessageThreadV52 [data-message-id="31"] p').innerText(),'Skúška <správy>');
 await tr('#supportChatCloseV52').tap();
 await tr('#supportChatModalV52').waitFor({state:'hidden',timeout:4500});
 await page.evaluate(()=>{state.data.messages=[];state.session.user.id='synthetic-overview-owner';renderAll();});
 assert.equal(await tr('#bellaReservationsDock').isVisible(),false);await visible('#customerMessagesV363');await visible('#bookingTab > #bellaOverviewScrollV454 > #bookingPickerV37[data-bellin-inline]');
 assert.equal(await tr('.customer-winter-lights-v479:visible').count(),0,'Bellin Overview has no winter light strand');
 assert.equal(await tr('#designWeekDeadline').isVisible(),false,'pilot gate immediately suppresses the Sunday promo');
 await tr('#designNearest[data-bellin-empty]').waitFor({state:'attached'});
 const bookPrompt=tr('#bellinOverviewBook');
 const bookDog=bookPrompt.getByRole('button',{name:dogs===2?'Prihláste Bellku a Iris do škôlky':'Prihlásiť Bellku do škôlky',exact:true});
 await bookDog.waitFor();
 assert.equal(await tr('#designNearest').isVisible(),false);
 assert.equal(await bookPrompt.locator('img').count(),0);
 assert(await bookPrompt.locator('p').evaluate(p=>getComputedStyle(p).backgroundColor==='rgba(0, 0, 0, 0)'&&p.getBoundingClientRect().bottom<=p.nextElementSibling.getBoundingClientRect().top));
 assert(await bookPrompt.evaluate(el=>parseFloat(getComputedStyle(el).marginBlockStart)>=12));
 assert(await bookDog.evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(184, 46, 127)'&&getComputedStyle(el).color==='rgb(255, 255, 255)'&&el.getBoundingClientRect().height>=44));
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-'+dogs+'-overview.png'});
 assert.equal(await tr('#designNearest .design-booking-guidance-v442,#designNearest #bookingOverviewActionV485').count(),0);
 assert.match(await bookPrompt.locator('p').innerText(),/Prosíme o rezerváciu do nedele 13\.\s*12\. do 20:00/);
 assert.equal(await bookPrompt.locator('h1,h2,h3').count(),0);
 assert(await page.evaluate(()=>{
   const order=[...$('bellaOverviewScrollV454').children].map(e=>e.id);
   const news=order.indexOf('customerNoticeOverviewV376'),prompt=order.indexOf('bellinOverviewBook'),calendar=order.indexOf('bookingPickerV37');
   return prompt>=0&&prompt<calendar&&(news<0||prompt<calendar&&calendar<news)
     &&prompt<order.indexOf('designNearest')&&order.indexOf('designNearest')<calendar;
 }));
 await page.evaluate(()=>{
   window.__bookPromptOriginal=state.data.availability.days;
   state.data.availability.days=window.__bookPromptOriginal.map(day=>day.date>='2026-12-14'&&day.date<='2026-12-20'?{...day,bookings_open:false}:day);
   renderAll();
 });
 await bookPrompt.locator('p').waitFor({state:'hidden'});
 await page.evaluate(()=>{
   state.data.availability.days=window.__bookPromptOriginal;
   window.__calendarTestNowV442='2026-12-13T19:00:00Z';renderAll();
 });
 await bookPrompt.locator('p').waitFor({state:'hidden'});
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T08:15:00Z';renderAll();});
 await bookPrompt.locator('p').waitFor({state:'visible'});
 await visible('#bookingTab [data-bellin-inline] .booking-day-v37:visible');
 if(dogs===1){
   const initialRequests=await page.evaluate(()=>JSON.stringify([state.data.requests,state.data.reservations]));
   await bookDog.click();
   await page.waitForFunction(()=>{
     const scroller=document.querySelector('#bellaOverviewScrollV454'),box=document.querySelector('#bookingPickerDaysV37').getBoundingClientRect();
     const top=document.querySelector('#bookingDogProfile').getBoundingClientRect().bottom;
     return scroller.scrollTop>0&&box.top>=top-1&&box.bottom<=innerHeight&&
       (Math.abs(box.top-top)<28||Math.abs(scroller.scrollTop+scroller.clientHeight-scroller.scrollHeight)<2);
   });
   await tr('#bookingPickerDaysV37 [data-date="2026-12-17"]').click();
   await tr('#bookingSelectionTrayV498:not([hidden])').waitFor();
   assert.equal(await tr('#designNearest .care-drafts').count(),0,'no duplicate selected-day cards in reservations');
   assert.equal(await tr('#designNearest [data-status=pending]').count(),0,'draft is not a pending reservation');
   await tr('#bookingSelectionTrayV498 [data-bella-remove-day="2026-12-17"]').click();
   await tr('#bookingSelectionTrayV498').waitFor({state:'hidden'});
   await bookDog.waitFor();
   assert.equal(await page.evaluate(()=>JSON.stringify([state.data.requests,state.data.reservations])),initialRequests);
   await page.evaluate(()=>document.querySelector('#bellaOverviewScrollV454').scrollTo({top:0,behavior:'instant'}));
 }

 const calendarFrame=await tr('#bookingPickerDaysV37[data-bellin-section=calendar]').evaluate(el=>{
   const shell=el.closest('.booking-picker-card-v37'),rect=el.getBoundingClientRect();
   const month=el.querySelector('.calendar-month-v438'),icon=el.querySelector(':scope > .bellin-state-icon svg');
   const tray=getComputedStyle(el,'::before'),heading=month.getBoundingClientRect();
   return {shell:getComputedStyle(shell).boxShadow,plate:getComputedStyle(shell).backgroundColor,
     backdrop:tray.backdropFilter||tray.webkitBackdropFilter,edge:tray.borderTopWidth,snow:getComputedStyle(el.querySelector('.calendar-month-pane-v445[data-month$="-12"]'),'::before').content,wall:getComputedStyle(document.body).backgroundImage,paws:getComputedStyle(month,'::before').backgroundImage.includes("fill='none'"),top:parseFloat(tray.top),icon:getComputedStyle(icon.parentElement).display,
     titleGutter:heading.left-rect.left+parseFloat(getComputedStyle(month).paddingInlineStart),
     glass:tray.backgroundImage, tileGutter:getComputedStyle(el.querySelector('.calendar-row-v438 .booking-picker-week-days-v127')).paddingInlineStart};
 });
 assert(calendarFrame.shell==='none'&&calendarFrame.plate==='rgba(0, 0, 0, 0)'&&calendarFrame.backdrop.includes('blur(2px)')&&calendarFrame.edge==='1px'&&calendarFrame.snow==='none'&&calendarFrame.wall.includes('rgb(225, 201, 230)')&&!calendarFrame.paws&&calendarFrame.top>=39,JSON.stringify(calendarFrame));
 assert(calendarFrame.icon==='none'&&calendarFrame.titleGutter>=8&&calendarFrame.titleGutter<=22,JSON.stringify(calendarFrame));
 assert([...calendarFrame.glass.matchAll(/rgba\(255, 255, 255, ([0-9.]+)\)/g)].filter(m=>+m[1]>=0.4&&+m[1]<=0.65).length===2&&calendarFrame.tileGutter==='5px',JSON.stringify(calendarFrame));
 const palette = await page.evaluate(() => {
   const root=document.documentElement, prior=root.getAttribute('data-customer-theme');
   const c=hex=>hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)/255).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
   const ratio=(a,b)=>{const x=c(a),y=c(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
   try{return ['light','dark'].map(mode=>{
     root.dataset.customerTheme=mode;
     const css=getComputedStyle(root),v=k=>css.getPropertyValue('--chv-'+k).trim().toUpperCase();
     const text=[['ink','page'],['ink','card'],['muted','card'],['brand-action-text','brand-action'],['book-text','book'],['selected-text','selected'],['warning','warning-bg'],['error','error-bg'],['success','success-bg'],['warning-emphasis-text','warning-emphasis']];
     if(mode==='dark')text.push(['ink','modal'],['muted','modal'],['secondary-text','modal'],['accent','page'],['page','error']);
     const controls=[['focus','page'],['control','card'],['progress','track']];
     return {mode,page:v('page'),book:v('book'),brand:v('purple-500'),minText:Math.min(...text.map(([a,b])=>ratio(v(a),v(b)))),minControl:Math.min(...controls.map(([a,b])=>ratio(v(a),v(b))))};
   });}finally{if(prior===null)root.removeAttribute('data-customer-theme');else root.setAttribute('data-customer-theme',prior);}
 });
 assert.deepEqual(palette.map(x=>[x.page,x.book,x.brand]),[['#FFF9F5','#FF7416','#B82E7F'],['#131216','#FF822E','#B82E7F']]);
 assert(palette.every(x=>x.minText>=4.5&&x.minControl>=3),JSON.stringify(palette));

 assert.equal(await tr('#bookingDogProfile #bellaOverviewMessages').count(),1);
 assert.equal(await tr('#bellaOverviewShortcuts,#customerPassportOpenV500').count(),0);
 assert.equal(await tr('#bellaOverviewVaccines [data-overview-vaccine]').count(),3);
 const raisedTitles=await tr('#bellaOverviewVaccines .passport-vaccine-head strong').evaluateAll(nodes=>nodes.map(el=>{
   const range=document.createRange();range.selectNodeContents(el);
   const lines=[...range.getClientRects()];return [el.closest('article').id,lines.length,Math.round(lines[0].top)];
 }));
 assert.equal(raisedTitles.find(([id])=>id==='overviewVaccine-infectious')[1],2,'infectious heading wraps to two lines');
 assert(raisedTitles.every(([,,top])=>Math.abs(top-raisedTitles[0][2])<=1),JSON.stringify(raisedTitles));
 // One combined label never creates a fourth item. Only a separate L4 date does.
 const overviewTypes=()=>tr('#bellaOverviewVaccines [data-overview-vaccine]').evaluateAll(nodes=>nodes.map(el=>el.dataset.overviewVaccine));
 const careSurface=(card)=>card.evaluate(row=>{
   const style=(selector)=>getComputedStyle(row.querySelector(selector));
   const action=style('.passport-vaccine-cta');
   return {face:style('.bellin-cutout-shape path:first-child').fill,edge:style('.bellin-cutout-shape path:first-child').stroke,
     lip:style('.bellin-flat-edge').fill,symbol:row.querySelector('.bellin-state-icon svg').innerHTML,
     ink:action.color,outline:action.borderColor,shape:action.borderStyle,background:action.backgroundColor};
 });
 const checkCareOutline=async(card,view,urgent=false)=>{
   const face=await careSurface(card);
   assert.equal(face.face,'rgb(255, 255, 255)');
   assert.equal(face.shape,'solid');
   assert.equal(face.ink,urgent?'rgb(161, 40, 68)':view?'rgb(31, 107, 70)':'rgb(152, 61, 11)');
   assert.equal(await card.locator('.passport-vaccine-cta[data-urgent-action]').count(),urgent?1:0);
   assert.equal(face.outline,urgent?'rgb(161, 40, 68)':view?'rgb(50, 127, 88)':'rgb(177, 91, 37)');
   assert.notEqual(face.background,face.outline);
 };

 assert.deepEqual(await overviewTypes(),['rabies','infectious','kennel_cough']);
 const orderWithVaccines=(urgent=false)=>page.evaluate(urgent=>{
   const vaccines=$('bellaOverviewVaccines'),picker=$('bookingPickerV37'),notices=$('customerNoticeOverviewV376');
   return vaccines?.parentElement===picker?.parentElement&&
     (urgent?!!(vaccines.compareDocumentPosition(picker)&Node.DOCUMENT_POSITION_FOLLOWING):!!(picker.compareDocumentPosition(vaccines)&Node.DOCUMENT_POSITION_FOLLOWING))&&
     (!notices?.parentElement||(urgent?!!(vaccines.compareDocumentPosition(notices)&Node.DOCUMENT_POSITION_FOLLOWING):!!(notices.compareDocumentPosition(vaccines)&Node.DOCUMENT_POSITION_FOLLOWING))&&(notices.dataset.bellinUnread==='true'?!!(notices.compareDocumentPosition(picker)&Node.DOCUMENT_POSITION_FOLLOWING):!!(picker.compareDocumentPosition(notices)&Node.DOCUMENT_POSITION_FOLLOWING)));
 },urgent);
 assert.equal(await orderWithVaccines(),true,'all valid cards stay under notices and calendar');
 const sameVaccineBlock=await tr('#bellaOverviewVaccines').elementHandle();
 await page.evaluate(()=>{state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:vaccineDateAddV470(bratislavaToday(),15)});renderAll();});
 await visible('#overviewVaccine-lepto_l4');
 assert.equal(await orderWithVaccines(),true,'D15 does not move the section');
 assert.equal((await overviewTypes())[0],'lepto_l4','earliest confirmed date first');
 await page.evaluate(()=>{state.data.vaccinations.pop();renderAll();});

 await page.evaluate(()=>{state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:vaccineDateAddV470(bratislavaToday(),14)});renderAll();});
 await visible('#overviewVaccine-lepto_l4');
 assert.deepEqual(await overviewTypes(),['lepto_l4','rabies','infectious','kennel_cough']);
 assert.equal(await tr('#overviewVaccine-infectious').getAttribute('data-status'),'valid');
 assert.equal(await tr('#overviewVaccine-lepto_l4').getAttribute('data-status'),'soon');
 assert.equal(await orderWithVaccines(),true,'D14 does not raise the section');
 await page.evaluate(()=>{state.data.vaccinations.at(-1).valid_until=vaccineDateAddV470(bratislavaToday(),-1);renderAll();});
 assert.equal(await orderWithVaccines(),true,'even expiry keeps the section in place');
 assert(await sameVaccineBlock.evaluate(node=>node===document.getElementById('bellaOverviewVaccines')));

 await page.evaluate(()=>{state.data.vaccinations.pop();renderAll();});
 await tr('#overviewVaccine-lepto_l4').waitFor({state:'detached'});
 assert.equal(await tr('#bellaOverviewVaccines').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 for(const [delta,status] of [[31,'Platné'],[30,'Aktualizovať'],[29,'Aktualizovať'],[15,'Aktualizovať'],[14,'Aktualizovať'],[13,'Aktualizovať']]){
   await page.evaluate(delta=>{
     state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='infectious').valid_until=vaccineDateAddV470(bratislavaToday(),delta);
     renderAll();
   },delta);
   assert.equal((await overviewTypes())[0],'infectious');
   assert.equal(await tr('#overviewVaccine-infectious .passport-vaccine-cta').textContent(),status);
   await checkCareOutline(tr('#overviewVaccine-infectious'),delta>30,delta<=7);
 }
 await page.evaluate(()=>{state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='infectious').valid_until='2099-12-31';renderAll();});
 const boundaries=await page.evaluate(()=>{
   const {vaccinations,visits,passport_pending}=state.data,today=bratislavaToday(),dog=state.data.dogs[0];
   try{
     state.data.passport_pending={rabies:vaccineDateAddV470(today,365)};
     const check=(established,age,kind)=>{
       state.data.visits=established?[{dog_id:dog.id,visit_date:vaccineDateAddV470(today,-42)}]:[];
       state.data.vaccinations=vaccinations.filter(v=>v.dog_id!==dog.id||v.vaccination_type!==kind).concat({dog_id:dog.id,vaccination_type:kind,valid_until:vaccineDateAddV470(today,-age)});
       return customerVaccinationsBookingEligibleV470(dog,today);
     };
     return ['rabies','lepto_l4'].map(kind=>[check(true,19,kind),check(true,20,kind),check(true,21,kind),check(false,0,kind),check(false,1,kind)]);
   }finally{Object.assign(state.data,{vaccinations,visits,passport_pending});}
 });
 assert.deepEqual(boundaries,[[true,true,false,true,false],[true,true,false,true,false]]);
 assert.match(await tr('#bookingDockDogV485').innerText(),/Preukaz psíka/);
 assert.equal(await tr('#bookingDockDogV485').isVisible(),true);
 assert.equal(await tr('#bellaOverviewPhone').getAttribute('href'),'tel:+421951069395');
 if(dogs===1){
   assert.equal(await tr('#bookingDogProfile > #designTicket .design-paws span').count(),10);
   assert.equal((await tr('#designTicket .design-validity .validity-date-v503').textContent()).replace(/\s+/g,' '),'Využite do 23.12.2026');
   assert(await tr('#designTicket').evaluate(e=>{
     const badge=getComputedStyle(e.querySelector('.design-validity')),meter=getComputedStyle(e.querySelector('.design-pass-meter-v452>span'));
     const prefix=e.querySelector('.design-validity-prefix'),label=getComputedStyle(prefix),paws=e.querySelector('.design-paws');
     const progress=e.querySelector('.design-pass-meter-v452').getBoundingClientRect(),paw=paws.querySelector('svg').getBoundingClientRect();
     const perforation=getComputedStyle(paws,'::before');
   return badge.backgroundColor==='rgba(0, 0, 0, 0)'&&badge.color!==meter.backgroundColor&&meter.backgroundColor==='rgb(184, 46, 127)'&&
       prefix.textContent==='Využite do'&&label.color===getComputedStyle(e.querySelector('.validity-left-v503')).color&&label.font===getComputedStyle(e.querySelector('.validity-left-v503')).font&&
       progress.top>=prefix.getBoundingClientRect().bottom-1&&paw.top>progress.bottom&&
       perforation.content==='none'&&perforation.backgroundImage==='none'&&perforation.backgroundColor==='rgba(120, 58, 92, 0.18)'&&getComputedStyle(e).maskImage==='none';
   }));
 }
 assert.equal(await tr('#customerShopV414').isVisible(),false);
 assert.equal(await tr('.bottom-nav').evaluate(nav=>getComputedStyle(nav).gridTemplateColumns.split(' ').length),4);
 assert.equal(await tr('#bellaAriaDock').count(),0,'Aria does not occupy space without a notice');
 const restingDock=await tr('.bottom-nav').boundingBox();
 assert.equal(await tr('#customerPassportOverviewV501').count(),0);
 assert.equal(await tr('#bookingDogProfile #bellaOverviewMessages').count(),1);
 const layoutState=()=>page.evaluate(()=>{
   const root=$('bookingDogProfile'),sc=$('bellaOverviewScrollV454'),box=root.getBoundingClientRect();
   const rect=e=>e?.getBoundingClientRect().toJSON()||null;
   const photos=[...root.querySelectorAll('.dual-dog-photo-v254')].map(button=>{
     const photo=button.querySelector('.dual-dog-picture-v241'),name=button.querySelector('.dual-dog-name-v241');
     return {...rect(button),photo:rect(photo),name:rect(name),label:name.textContent,
       border:getComputedStyle(photo).borderTopColor,ink:getComputedStyle(name).color};
   });
   const portrait=rect($('bookingDogAvatar')),caption=rect($('bookingDogName')),pass=rect($('designTicket')),actions=[...root.querySelectorAll('#bellaOverviewActions :is(a,button)')].map(rect);
   return {layout:root.dataset.bellinProfileLayout,first:sc.previousElementSibling===root&&!sc.contains(root),profile:box.toJSON(),portrait,caption,pass,actions,photos,
     paws:root.querySelectorAll('#designTicket .design-paws span').length,meter:!!root.querySelector('#designTicket [role="progressbar"]'),
     phoneFont:getComputedStyle($('bellaOverviewPhone')).fontFamily===getComputedStyle($('bellaOverviewMessages')).fontFamily};
 });
 const setPass=count=>page.evaluate(n=>{
   state.data.passes=n?[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:n,valid_from:'2026-11-03',valid_until:'2026-12-23'}]:[];
   renderAll();
 },count);
 const passPortraits=new Map();
 for(const count of [0,20,10]){
   await setPass(count);
   await page.waitForFunction(([n,d])=>$('bookingDogProfile').dataset.bellinProfileLayout===(d>1?'multi':n?'pass':'single')&&$('bookingDogProfile').querySelectorAll('#designTicket .design-paws span').length===n,[count,dogs]);
   const p=await layoutState();
   assert(p.first&&p.actions.every(r=>r.height===0),JSON.stringify(p));
   assert.equal(await tr('#bookingDogProfile').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(255, 255, 255, 0.7)');
   assert.equal(await tr('meta[name=theme-color]').getAttribute('content'),'#e1c9e6');
   assert.equal(await tr('meta[name=apple-mobile-web-app-status-bar-style]').getAttribute('content'),'black-translucent');
   if(count===10){
     const paint=await page.evaluate(()=>{
       // Exercise the iOS paint branch in Chromium too, not only a desktop UA.
       const html=document.documentElement;
       const isIOS=html.classList.contains('customer-ios-v171');
       html.classList.add('customer-ios-v171');
       const wallpaper=getComputedStyle(document.body,'::before');
       const safe=getComputedStyle(html,'::after');
       const tray=getComputedStyle(document.querySelector('#bookingPickerDaysV37'),'::before');
       const rootPaint=getComputedStyle(html).backgroundColor;
       const track=document.getElementById('bellaOverviewScrollV454');
       const scrollPaws=getComputedStyle(track,'::after');
       const rail=document.getElementById('designNearest');
       const titles=[rail?.querySelector('.design-visits-title h2'),track.querySelector('.calendar-month-v438')].filter(Boolean);
       const accents=titles.map(title=>{
         const ink=getComputedStyle(title,'::before');
         return {drawing:ink.backgroundImage.includes("fill='none'"),size:ink.width,turn:ink.transform,
           position:ink.position,pointer:ink.pointerEvents,back:ink.zIndex};
       });
       const raw=decodeURIComponent(wallpaper.backgroundImage);
       const result={wallpaper:wallpaper.position,pattern:wallpaper.backgroundImage.includes('svg'),glyph:raw.includes('M8 25C9 21 12 17 16 17S23 21 25 25C28 32 23 35 19 32Q16 30 13 32C8 35 4 31 8 25Z')&&raw.includes('fill=\'none\''),pawCount:(raw.match(/<use /g)||[]).length,opacity:Number(wallpaper.opacity),accents,scrollLayer:scrollPaws.content,
         railPaws:getComputedStyle(rail,'::before').backgroundImage.includes('chvostikovo-paws'),
         rootPaint,safePaint:safe.backgroundColor,safeAnchor:safe.position,trayShadow:tray.boxShadow};
       if(!isIOS)html.classList.remove('customer-ios-v171');
       return result;
     });
     assert(paint.wallpaper==='fixed'&&paint.pattern&&paint.glyph&&paint.pawCount>=14&&paint.opacity<=.25&&paint.scrollLayer==='none'&&!paint.railPaws&&
       paint.accents.every(a=>!a.drawing)&&
       paint.rootPaint==='rgb(225, 201, 230)'&&paint.safePaint===paint.rootPaint&&
       paint.safeAnchor==='fixed'&&paint.trayShadow.includes('13px'),JSON.stringify(paint));
   }
   assert.equal(await tr('#bookingDogProfile').evaluate(el=>getComputedStyle(el,'::before').content),'none');
   assert.equal(await tr('#bookingDogProfile #bellaOverviewMeta:visible,#bookingDogProfile .bella-dual-photo-meta:visible').count(),0);
   if(count){
     const finish=await tr('#designTicket').evaluate(pass=>{
       const profile=pass.closest('#bookingDogProfile'),root=document.documentElement;
       const box=e=>{const r=e.getBoundingClientRect();return [r.width,r.height,r.y]};
       const before=[box(profile),box(pass),box(document.getElementById('bookingPickerDaysV37'))];
       const ink=getComputedStyle(pass).backgroundImage;
       const style=[...document.styleSheets].flatMap(sheet=>{try{return [...sheet.cssRules]}catch{return []}}).find(rule=>rule.style?.backgroundImage?.includes('rgb(255, 219, 189)')&&rule.selectorText?.includes('#designTicket'));
       if(!style)return {ink,shape:false};
       const decl=style.style.cssText;
       let relaxed,plain,dark;
       try{
         style.style.cssText='';
         relaxed=[box(profile),box(pass),box(document.getElementById('bookingPickerDaysV37'))];
         plain=getComputedStyle(pass).backgroundImage;
         style.style.cssText=decl;
         const previous=root.getAttribute('data-customer-theme');root.dataset.customerTheme='dark';
         try{dark=getComputedStyle(pass).backgroundImage;}
         finally{if(previous===null)root.removeAttribute('data-customer-theme');else root.dataset.customerTheme=previous;}
       }finally{style.style.cssText=decl;}
       return {ink,plain,dark,shape:before.flat().every((n,i)=>Math.abs(n-relaxed.flat()[i])<.5)};
     });
     assert(finish.ink.includes('rgb(255, 219, 189)')&&!finish.plain?.includes('rgb(255, 219, 189)')&&!finish.dark?.includes('rgb(255, 219, 189)')&&finish.shape,JSON.stringify(finish));
     const rows=await tr('#designTicket .design-paws > span').evaluateAll(nodes=>[...new Set(nodes.map(n=>Math.round(n.offsetTop)))].length);
     assert.equal(rows,count/10,'10 paws per row');
     assert(p.meter&&p.pass.right<=p.profile.right+1,JSON.stringify(p));
     const passGeometry=await tr('#designTicket').evaluate(e=>{
       const bounds=q=>e.querySelector(q).getBoundingClientRect();
       const h=bounds('h2'),b=bounds('.design-validity'),m=bounds('.design-pass-meter-v452'),p=bounds('.design-paws');
       const usage=e.querySelector('.design-ticket-usage'),u=bounds('.design-ticket-usage p');
       const date=bounds('.validity-date-v503'),remaining=bounds('.validity-left-v503'),panel=e.getBoundingClientRect();
       const labels=[e.querySelector('.validity-date-v503'),e.querySelector('.validity-left-v503')];
       const transparent=labels.every(node=>getComputedStyle(node).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(node).borderTopWidth==='0px')&&
        getComputedStyle(labels[0]).fontSize===getComputedStyle(labels[1]).fontSize&&getComputedStyle(labels[0]).fontWeight===getComputedStyle(labels[1]).fontWeight;

       return {transparent,top:h.right<=b.left+1&&b.top>h.top&&b.top-h.top<8,order:b.bottom<=m.top+1&&m.bottom<=p.top+1,
         validityFits:[date,remaining].every(text=>text.left>=h.right-1&&text.right<=panel.right-4),
         usageDocked:Math.abs(u.right-p.right)<4&&p.bottom<=u.top+1,
         usageClipped:getComputedStyle(usage).position==='absolute'&&getComputedStyle(usage).clipPath!=='none',
         tracks:getComputedStyle(e).gridTemplateRows.split(' ').length,pawsFit:p.bottom<=panel.bottom,
         rule:getComputedStyle(e).maskImage,shadow:getComputedStyle(e).boxShadow,
         sideDecor:getComputedStyle(e,'::after').display,divider:getComputedStyle(e.querySelector('.design-paws'),'::before').backgroundColor};
     });
     assert(passGeometry.transparent&&passGeometry.top&&passGeometry.order&&passGeometry.validityFits&&passGeometry.rule==='none'&&passGeometry.sideDecor==='none'&&passGeometry.divider==='rgba(120, 58, 92, 0.18)'&&passGeometry.shadow!=='none',JSON.stringify(passGeometry));
     if(count===20){
       assert(passGeometry.usageClipped&&passGeometry.tracks===3&&passGeometry.pawsFit,JSON.stringify(passGeometry));
       assert.match(await tr('#designTicket .design-ticket-usage').ariaSnapshot(),/Použité.*3 z 20 vstupov/s);
     }else assert(!passGeometry.usageClipped&&passGeometry.usageDocked,JSON.stringify(passGeometry));
   }
   assert.equal(p.paws,count);
   if(dogs===2){
     assert(p.photos.length===2&&Math.abs(p.photos[0].left-p.photos[1].left)<2&&p.photos[0].bottom+3<=p.photos[1].top,JSON.stringify(p));
     assert.deepEqual(p.photos.map(({label,border})=>[label,border]),[['Bella','rgb(220, 153, 188)'],['Iris','rgb(132, 184, 220)']]);
     assert(p.photos.every(({ink})=>ink==='rgb(255, 255, 255)'),JSON.stringify(p.photos));
     assert(p.photos.every(({height,photo,name})=>height>=58&&height<=76&&Math.abs(photo.width-photo.height)<=1&&photo.width>=58&&
       name.width>0&&name.left>=photo.left&&name.right<=photo.right&&name.top>=photo.top&&name.bottom<=photo.bottom+1),JSON.stringify(p));
     if(count)assert(p.pass.left>=p.photos[0].right+4&&p.pass.top>=p.profile.top+7&&p.pass.bottom<=p.profile.bottom-7&&Math.abs((p.pass.top+p.pass.bottom)-(p.profile.top+p.profile.bottom))<4,JSON.stringify(p));
   }else if(count){
     passPortraits.set(count,p.portrait);
     assert(p.portrait.width>=78&&p.portrait.width<=103&&p.portrait.right<=p.pass.left+1
       &&Math.abs(p.portrait.top+p.portrait.bottom-p.pass.top-p.pass.bottom)<=2,JSON.stringify(p));
   }else{assert(!p.pass,JSON.stringify(p));passPortraits.set(0,p.portrait);}
   if(dogs===1&&count)assert(p.caption.width>0&&p.caption.left>=p.portrait.left&&p.caption.right<=p.portrait.right&&p.caption.top>p.portrait.top+p.portrait.height/2&&p.caption.bottom<=p.portrait.bottom,JSON.stringify(p));
   if(dogs===1&&!count){assert(p.caption.width>0&&p.caption.left>=p.portrait.left&&p.caption.right<=p.portrait.right&&p.caption.top>p.portrait.top+p.portrait.height/2&&p.caption.bottom<=p.portrait.bottom,JSON.stringify(p));const single=await tr('#bellaOverviewSingleV589').evaluate(e=>{const r=e.getBoundingClientRect(),art=e.querySelector('.banner-offer-art'),a=art.getBoundingClientRect();return {x:r.x,height:r.height,artHeight:a.height,artWidth:a.width,width:r.width,title:art.querySelector('.banner-offer-title').textContent,hasAction:!!e.querySelector('button,a'),hasSavings:!!art.querySelector('.banner-amount b')};});assert(single.x>=p.portrait.right-1&&Math.abs(single.height-p.portrait.height)<=3&&Math.abs(single.artHeight-p.portrait.height)<=3&&Math.abs(single.artWidth-single.width)<=1&&single.title==='S permanentkou'&&!single.hasAction&&single.hasSavings,JSON.stringify({single,p}));}
 }
 if(dogs===1){
   const ten=passPortraits.get(10),twenty=passPortraits.get(20),single=passPortraits.get(0);
   assert(Math.abs(ten.width-twenty.width)<=1&&Math.abs(ten.height-twenty.height)<=1&&Math.abs(single.width-ten.width)<=1&&Math.abs(single.height-ten.height)<=1,JSON.stringify({ten,twenty,single}));
 }
 const dogPhoto=dogs===1?tr('#bellaOverviewPortrait #bookingDogAvatar'):tr('#bookingDogProfile .dual-dog-photo-v254').first();
 await dogPhoto.tap();
 await visible('#customerDesignModal[data-bella-modal=portrait]');
 assert.match(await tr('#customerDesignModal figcaption').innerText(),/Bella · Border kólia · 3/);
 assert.equal(await tr('#dogDetailsModal').isVisible(),false,'portrait must not open the legacy editor');
 const shot=tr('#customerDesignModal .bellin-photo-zoom img');
 assert.equal(await shot.getAttribute('src'),'https://inbox.fixture/storage/fixture-dog.png');
 assert(await tr('#customerDesignModal .design-modal-close').evaluate(n=>n.getBoundingClientRect().width>=44));
 await page.keyboard.press('Escape');
 await tr('#customerDesignModal').waitFor({state:'hidden',timeout:4500});
 if(dogs===1)assert(await dogPhoto.evaluate(n=>document.activeElement===n));
 const availabilityDot=()=>tr('#customerMessagesV363>span:not(.customer-inbox-count-v363)').evaluate(el=>getComputedStyle(el,'::after').backgroundColor);
 assert.equal(await tr('#bellaOverviewMessages').getAttribute('aria-label'),'Napíšte nám správu');
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T08:15:00Z';state.data.chat_staff_phone='+421 951 069 395';renderAll();});
 assert.equal(await availabilityDot(),'rgb(69, 132, 92)');
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.equal(await tr('#customerMessagesV363>span:not(.customer-inbox-count-v363)').evaluate(el=>getComputedStyle(el,'::after').animationIterationCount),'infinite');
 await tr('#customerMessagesV363').tap();
 await visible('#supportChatModalV52[data-bellin-aria-chat]');
 assert.equal(await tr('#supportChatTitleV52').innerText(),'Aria z Chvostíkova');
 assert.equal(await tr('#customerMessagesV363>span:not(.customer-inbox-count-v363)').evaluate(el=>getComputedStyle(el,'::after').content),'none');
 const composer=tr('#supportMessageBodyV52'),sendArrow=tr('#supportMessageSend');
 assert(await tr('.bottom-nav').isHidden());
 assert.equal(await tr('#appView').evaluate(el=>el.inert),true);
 assert.equal(await tr('#supportChatModalV52').getAttribute('aria-modal'),'true');
 assert.equal(await tr('#bellinChatPresence').evaluate(el=>getComputedStyle(el,'::before').animationIterationCount),'infinite');
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.notEqual(await tr('#bellinChatPresence').evaluate(el=>getComputedStyle(el,'::before').animationName),'bellin-daytime-ring');
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('input,textarea,select,[contenteditable=true]')].filter(el=>!el.disabled&&!el.closest('[inert],[hidden]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible').map(el=>el.id)),['supportMessageBodyV52'],'chat is the only rendered, non-inert editable field');
 const emptyWidth=(await composer.boundingBox()).width;
 assert(await sendArrow.isHidden());
 await composer.fill('R');
 assert(await sendArrow.evaluate(el=>{
   const form=el.closest('form'),bounds=form.getBoundingClientRect(),arrow=el.getBoundingClientRect(),icon=el.querySelector('svg'),svg=icon.getBoundingClientRect(),style=getComputedStyle(el),pill=getComputedStyle(el,'::before'),shell=getComputedStyle(form);
   return shell.boxShadow.includes('inset')&&!shell.boxShadow.includes('195, 74, 128')&&style.backgroundColor==='rgba(0, 0, 0, 0)'&&pill.backgroundColor==='rgb(215, 83, 11)'&&pill.borderRadius==='999px'&&pill.top==='5px'&&pill.bottom==='5px'&&pill.left==='4px'&&pill.right==='4px'&&getComputedStyle(icon).strokeWidth==='3px'&&style.color==='rgb(255, 255, 255)'&&el.querySelector('path').getAttribute('d')==='M12 19V5m-6 6 6-6 6 6'&&arrow.left>=bounds.left&&arrow.right<=bounds.right&&arrow.bottom<=bounds.bottom+1&&arrow.width===58&&arrow.height===44&&Math.abs(svg.left+svg.width/2-arrow.left-arrow.width/2)<1&&Math.abs(svg.top+svg.height/2-arrow.top-arrow.height/2)<1&&Math.abs(bounds.right-arrow.right)<1&&Math.abs(bounds.bottom-arrow.bottom)<1;
 }));
 await composer.fill('Rozpísaná správa');
 assert(await sendArrow.isVisible());
 assert((await sendArrow.boundingBox()).x>=(await composer.boundingBox()).x+(await composer.boundingBox()).width-1);
 await composer.fill('');
 assert(await sendArrow.isHidden()&&Math.abs((await composer.boundingBox()).width-emptyWidth)<1);
 {
   await composer.focus();
   try{
     await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:innerHeight-270});visualViewport.dispatchEvent(new Event('resize'));});
     await page.waitForFunction(()=>{
       const modal=$('supportChatModalV52'),input=$('supportMessageBodyV52'),bottom=input.getBoundingClientRect().bottom;
       const gap=visualViewport.offsetTop+visualViewport.height-bottom;
       const card=modal.firstElementChild.getBoundingClientRect();return modal.dataset.chatKeyboard==='true'&&gap>=8&&gap<=12&&Math.abs(card.bottom-(visualViewport.offsetTop+visualViewport.height))<=2&&card.top>=visualViewport.offsetTop+7;
     });
     assert(await tr('.bottom-nav').isHidden());
     await composer.fill('Prvý riadok\nDruhý riadok\nTretí riadok');
     await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:innerHeight-324});Object.defineProperty(visualViewport,'offsetTop',{configurable:true,value:25});visualViewport.dispatchEvent(new Event('resize'));visualViewport.dispatchEvent(new Event('scroll'));});
     await page.waitForFunction(()=>{const f=$('supportMessageBodyV52').getBoundingClientRect();return visualViewport.offsetTop+visualViewport.height-f.bottom>=8&&visualViewport.offsetTop+visualViewport.height-f.bottom<=12&&f.height>=66&&f.height<=88;});
     await composer.fill('Jeden riadok');await page.waitForFunction(()=>{const f=$('supportMessageBodyV52').getBoundingClientRect();return visualViewport.offsetTop+visualViewport.height-f.bottom>=8&&visualViewport.offsetTop+visualViewport.height-f.bottom<=12&&f.height>=44&&f.height<=46;});await composer.fill('');
   }finally{
     await page.evaluate(()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));});
   }
   await page.waitForFunction(()=>$('supportChatModalV52').dataset.chatKeyboard==='false');
   await composer.evaluate(el=>el.blur());
   const restored=await page.evaluate(()=>{const modal=$('supportChatModalV52'),card=modal.firstElementChild.getBoundingClientRect();return {top:card.top,bottom:card.bottom,height:visualViewport.height,radius:getComputedStyle(modal.firstElementChild).borderBottomLeftRadius};});
   assert(restored.top>=10&&restored.bottom<restored.height&&parseFloat(restored.radius)>0,'normal card geometry restored after keyboard resize and blur: '+JSON.stringify(restored));
   assert(await tr('.bottom-nav').isHidden());
 }
 assert.match(await tr('#supportChatStaffAvatarV180 img').getAttribute('src'),/customer-aria-welcome-v478/);
 assert.equal(await tr('#supportChatCallV182').isVisible(),false);
 assert.equal(await tr('#supportChatCallV182').getAttribute('href'),null);
 assert.match(await tr('#supportMessageThreadV52 [data-bellin-chat-welcome]').innerText(),/Napíš mi správu, rada ti poradím/);
 assert.equal(await page.evaluate(()=>state.data.messages.length),0,'greeting is not a real or stored staff message');
 const ariaPresence=tr('#bellinChatPresence');
 assert.equal(await ariaPresence.innerText(),'Labky na klávesnici');
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-chat.png'});
 assert(await tr('#supportMessageBodyV52').evaluate(el=>{
   const style=getComputedStyle(el);
   return Math.abs(el.clientHeight-parseFloat(style.lineHeight)-2*parseFloat(style.paddingTop))<=2;
 }),'single-line composer centers its placeholder');
 const chatInput=tr('#supportMessageBodyV52');
 await chatInput.fill('Test');
 assert(await chatInput.evaluate(el=>{
   const style=getComputedStyle(el);
   return Math.abs(el.clientHeight-parseFloat(style.lineHeight)-2*parseFloat(style.paddingTop))<=2;
 }),'single-line composer centers typed text');
 await chatInput.fill('');
 await page.evaluate(()=>{const at=new Date().toISOString();state.data.messages=[{id:9121,sender_role:'staff',body:'Syntetická odpoveď',created_at:at,read_at:at},{id:9122,sender_role:'customer',body:'Syntetická správa',created_at:at,read_at:at}];renderAll()});
 await tr('#supportMessageThreadV52 .message-bubble.mine').waitFor();
 assert(await tr('#supportMessageThreadV52 .message-bubble').evaluateAll(rows=>rows.length===2&&rows.every(e=>{const c=getComputedStyle(e);return [c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomLeftRadius,c.borderBottomRightRadius].every(r=>r==='20px')&&getComputedStyle(e,'::before').content==='none'&&getComputedStyle(e,'::after').content==='none'})),'ordinary chat messages are oval without tails');
 assert.equal(await tr('#supportMessageThreadV52 .bellin-chat-welcome p').evaluate(e=>getComputedStyle(e,'::before').content),'none','chat welcome also has no speech tail');
 assert(await tr('#supportMessageThreadV52 .bellin-chat-welcome img').evaluate(i=>{const c=getComputedStyle(i);return c.borderRadius==='0px'&&c.backgroundColor==='rgba(0, 0, 0, 0)'&&c.overflow==='visible'}),'greeting cutout Aria head has transparent square-free presentation');
 assert.equal(await tr('#supportMessageThreadV52 .message-bubble.mine img').count(),0,'own message has no avatar');
 assert.equal(await tr('#supportMessageThreadV52 .message-bubble:not(.mine) .bellin-chat-avatar-v591').count(),1,'incoming shows only Aria');
 assert(await tr('#supportMessageThreadV52 .message-bubble:not(.mine)').evaluate(el=>{const i=el.querySelector('img'),r=i.getBoundingClientRect(),b=el.getBoundingClientRect(),root=el.parentElement.getBoundingClientRect();return i.src.endsWith('/customer-aria-welcome-v478.webp')&&getComputedStyle(i).borderRadius==='0px'&&getComputedStyle(i).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(i).overflow==='visible'&&r.width===32&&r.height===32&&r.right+4<=b.left&&r.left>=root.left&&b.right<=root.right}),'incoming cutout Aria head without a circle outside bubble');
 if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-chat-avatars.png'});

 await page.evaluate(()=>{state.data.messages=[];renderAll()});
 await tr('#supportMessageThreadV52 .message-bubble').first().waitFor({state:'detached'});
 const geometry=await tr('#supportChatModalV52').evaluate(modal=>{
   const box=q=>modal.querySelector(q).getBoundingClientRect();
   const avatar=modal.querySelector('#supportChatStaffAvatarV180'),welcome=modal.querySelector('.bellin-chat-welcome');
   const pane=box('.support-chat-card-v52'),photo=box('.bellin-chat-welcome img'),bubble=box('.bellin-chat-welcome p');
   const field=box('#supportMessageBodyV52'),dock=document.querySelector('.bottom-nav').getBoundingClientRect();
   return {avatar:getComputedStyle(avatar).borderTopWidth,wrapper:getComputedStyle(welcome).backgroundColor,
     gap:bubble.left-photo.right,top:pane.top,pane:pane.height,viewport:innerHeight,bottomGap:innerHeight-pane.bottom,safe:field.bottom<=pane.bottom&&pane.bottom<=innerHeight&&dock.height===0,field:field.height};
 });
 assert(geometry.avatar==='0px'&&geometry.wrapper==='rgba(0, 0, 0, 0)'&&geometry.gap>=6&&geometry.top>=17&&geometry.bottomGap>=0&&geometry.bottomGap<=16&&geometry.safe&&geometry.field>=44,JSON.stringify(geometry));
 if(capture&&process.env.BELLA_SHOT_DIR)await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/chat-aria-den.png',animations:'disabled'});
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T19:59:00Z';runCustomerHooks('afterRenderMessages')});
 assert.equal(await ariaPresence.innerText(),'Labky na klávesnici');
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T20:00:00Z';runCustomerHooks('afterRenderMessages')});
 assert.equal(await availabilityDot(),'rgb(145, 144, 152)');
 assert.equal(await ariaPresence.innerText(),'Momentálne oddychujem v peliešku');
 assert.match(await tr('#supportMessageThreadV52 [data-bellin-chat-welcome]').innerText(),/Momentálne tu nie som.*ráno.*ti veľmi rada odpíšem/);
 assert.equal(await tr('#supportMessageBodyV52').isEnabled(),true,'evening status never disables messages');
 if(capture&&process.env.BELLA_SHOT_DIR)await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/chat-aria-vecer.png',animations:'disabled'});
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-09T08:15:00Z';});

 await tr('#supportChatCloseV52').tap();
 await tr('#supportChatModalV52').waitFor({state:'hidden',timeout:4500});
 await page.evaluate(()=>{
   const original=api;window.__ariaNotificationReads=[];api=(body,...rest)=>body?.action==='mark_notifications_read'
     ?(window.__ariaNotificationReads.push(body.notification_ids),Promise.resolve({data:true})):original(body,...rest);
   state.data.notifications=[{id:790,entity_id:81,notification_type:'pass_expiry',event_key:'pass_expiry:81:2026-12-23:14',title:'Permanentka končí',body:'Permanentku využite do 23.12.'}];
   renderNotifications();
 });
 assert.equal(await tr('#notificationList .care-notice').count(),0,'Bellin pilot replaces the old in-app pass expiry');
 assert.equal(await tr('#notificationPopup').isVisible(),false);
 assert.equal(await tr('#bellaAriaDock').count(),0,'pass expiry remains on its card, not the modal');
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[],'no automatic read or click for the pass card');
 const assertAriaTail=async()=>{
   const modal=await tr('#bellaAriaDock').evaluate(el=>{
     const bubble=el.querySelector('.bella-aria-bubble'),rect=el.getBoundingClientRect(),b=bubble.getBoundingClientRect(),x=bubble.querySelector('.bella-aria-close').getBoundingClientRect(),img=el.querySelector('img').getBoundingClientRect(),style=getComputedStyle(bubble);return {native:el.matches(':modal'),centerX:Math.abs(rect.left+rect.width/2-innerWidth/2),centerY:Math.abs(rect.top+rect.height/2-innerHeight/2),contained:rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight,tail:!!bubble.querySelector('.bella-aria-tail'),fill:style.backgroundColor,edge:style.borderTopWidth,ink:style.color,avatarRight:img.right<=b.right&&img.left>b.left+b.width/2,backdrop:getComputedStyle(el,'::backdrop').backgroundColor,closeInside:x.width>=44&&x.height>=44&&x.right<=b.right&&x.top>=b.top};
   });
   assert(modal.native&&modal.centerX<=2&&modal.centerY<=2&&modal.contained&&!modal.tail&&modal.fill!=='rgba(0, 0, 0, 0)'&&modal.edge==='1px'&&modal.ink!==modal.fill&&modal.avatarRight&&modal.backdrop==='rgba(35, 21, 34, 0.5)'&&modal.closeInside,JSON.stringify(modal));
 };
 if(dogs===1)assert.equal((await tr('#designTicket .design-validity .validity-date-v503').textContent()).replace(/\s+/g,' '),'Využite do 23.12.2026');
 assert(await page.evaluate(()=>{const b=document.querySelector('.bottom-nav'),n=b.getBoundingClientRect(),items=[...b.querySelectorAll('button')].filter(el=>el.getClientRects().length);return items.length===4&&n.left>=0&&n.right<=innerWidth&&Math.abs(n.left-(innerWidth-n.right))<2&&items.every(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44&&el.scrollWidth<=el.clientWidth+1;});}));
 await page.evaluate(()=>{
   const rabies=state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies');
   state.data.passport_vaccine_pilot_dog_id=1;
   rabies.valid_until=vaccineDateAddV470(bratislavaToday(),8);renderAll();
 });
 assert.equal(await tr('#bellaAriaDock').count(),0,'a vaccine 8 days away stays quiet');
 await page.evaluate(async()=>{
   const rabies=state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies');
   rabies.valid_until=vaccineDateAddV470(bratislavaToday(),7);
   localStorage.setItem('bellin:aria:seen:'+state.session.user.id,JSON.stringify(['vaccine:1:rabies:'+rabies.valid_until]));
   window.__noticeFixture=[{id:797,active:true,title:'Skúšobný oznam Arie',body:'Syntetický oznam.',valid_from:'2020-01-01',show_in_overview:true}];
   renderAll();await loadAnnouncements(true);
 });
 const aria=tr('#bellaAriaDock');
 await visible('#bellaAriaDock [data-reason=school]');assert.equal(await aria.locator('[data-reason=vaccine],[data-reason=appointment]').count(),0,'D7 card has no duplicate vaccine float; only the distinct unread school announcement is allowed');
 assert.equal(await page.evaluate(()=>window.__noticeReads.includes(797)),false,'presentation does not mark the school post read');await aria.locator('.bella-aria-action').click();await visible('#customerBulletinArticleV229');await page.locator('#customerBulletinArticleV229').getByRole('button',{name:'Zavrie\u0165',exact:true}).click();await page.waitForFunction(()=>window.__noticeReads.includes(797));await aria.waitFor({state:'detached'});
 assert.equal(await orderWithVaccines(true),true,'D7 raises actionable cards before calendar and notices');
 assert(await page.evaluate(()=>{
   const order=[...$('bellaOverviewScrollV454').children].map(e=>e.id);
   const sequence=['bellinOverviewBook','designNearest','bellaOverviewVaccines','bookingPickerV37','customerNoticeOverviewV376'];
   return sequence.every((id,i)=>order.includes(id)&&(!i||order.indexOf(sequence[i-1])<order.indexOf(id)));
 }),'when urgent, empty overview keeps CTA, reservations, urgent vaccines before calendar and notice priority');
 assert.equal(await tr('#customerVaccineRenewalV470').count(),0);
 assert.deepEqual(await tr('.bottom-nav').boundingBox(),restingDock,'expiry card does not move the dock');
 assert.match(await tr('#overviewVaccine-rabies .care-remaining').innerText(),/7 dní/);
 await tr('#overviewVaccine-rabies [data-overview-vaccine=rabies]').click();
 await visible('#passportVaccineDialogV503[open]');
 assert.equal(await tr('#passportVaccineDialogV503 h2').innerText(),'Besnota');
 await tr('#passportVaccineDialogV503 header button').click();
 await page.evaluate(()=>renderNotifications());
 assert.equal(await aria.count(),0,'returning without submitting does not restore the duplicate overlay');
 await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});
   document.dispatchEvent(new Event('visibilitychange'));
   delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
 });
 assert.equal(await aria.count(),0,'resume does not restore the duplicate overlay');
 const vaccineDay=day=>page.evaluate(day=>{
   state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies').valid_until=vaccineDateAddV470(bratislavaToday(),day);
   renderAll();renderNotifications();
 },day);
 await vaccineDay(0);
 assert.match(await tr('#overviewVaccine-rabies .care-remaining').innerText(),/0 dní/);assert.equal(await aria.count(),0);
 await vaccineDay(-1);
 assert.match(await tr('#overviewVaccine-rabies .care-remaining').innerText(),/Po platnosti/);assert.equal(await aria.count(),0);
 assert.equal(await orderWithVaccines(true),true);
 await page.evaluate(()=>{
   const until=vaccineDateAddV470(bratislavaToday(),200);
   state.data={...state.data,passport_pending:{rabies:until}};
   renderAll();renderNotifications();
 });
 await page.waitForFunction(()=>document.querySelector('#overviewVaccine-rabies')?.dataset.status==='submitted');
 assert.match(await tr('#overviewVaccine-rabies').innerText(),/Čaká na kontrolu.*Doklad uložený/s);
 assert.equal(await aria.count(),0,'a pending proof appears on its card, not the dock');
 assert.equal(await orderWithVaccines(),true,'pending cards return below the calendar when nothing else is urgent');
 await page.evaluate(()=>{
   // A rejected proof restores the last approved expiry; an optional L4 never blocks the dock.
   state.data={...state.data,passport_pending:{}};
   state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:vaccineDateAddV470(bratislavaToday(),-10)});
   renderAll();renderNotifications();
 });
 assert.equal(await aria.count(),0);assert.match(await tr('#overviewVaccine-rabies .care-remaining').innerText(),/Po platnosti/);
 await vaccineDay(200);
 assert.equal(await aria.count(),0,'approval with a new valid date only refreshes the card');
 await page.waitForFunction(()=>document.querySelector('#overviewVaccine-rabies')?.dataset.status==='valid');
 assert.match(await tr('#overviewVaccine-rabies').innerText(),/Platné/);
 await page.evaluate(()=>{state.data.vaccinations.pop();renderAll();});

 await page.evaluate(()=>openCustomerChat());
 await visible('#supportChatModalV52');
 await page.evaluate(()=>{
   state.data.notifications=[
    ...[28,29,30].map((day,i)=>({id:801+i,notification_type:'booking_rejected',title:'Rezervácia nebola schválená',body:'Rezerváciu na '+day+'.12.2026 nebolo možné schváliť.'})),
    {id:794,notification_type:'booking_cancelled_by_staff',title:'Rezervácia bola zrušená',body:'Rezerváciu pre Bella na 28.12.2026 sme zrušili.'},
    {id:795,notification_type:'day_closed',title:'Škôlka zatvorená',body:'Dnes je zatvorené.'},
   ];renderNotifications();
 });
 assert.equal(await aria.count(),0,'critical notice waits while the customer chat is open');
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[]);
 await tr('#supportChatCloseV52').tap();
 await tr('#supportChatModalV52').waitFor({state:'hidden',timeout:4500});
 await visible('#bellaAriaDock [data-reason=reservation]');
 await assertAriaTail();
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[],'presentation must not mark notifications read');
 await page.keyboard.press('Escape');
 assert.equal(await aria.evaluate(el=>el.matches(':modal')),true,'Escape must not silently acknowledge a critical notice');
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[]);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 assert.equal(await aria.count(),0,'background closes native presentation without reading');
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[]);
 await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
 await visible('#bellaAriaDock[open]');
 await assertAriaTail();
 assert.match(await aria.locator('p').innerText(),/28.12.2026.*29.12.2026.*30.12.2026.*neboli schválené/);
 assert.equal(await tr('#notificationPopup').isVisible(),false);
 assert.equal(await aria.locator('.bella-aria-action').isVisible(),false,'informational notices have only the existing dismiss X');
 await aria.getByRole('button',{name:'Zavrieť oznam'}).click();
 assert.equal(await aria.locator('p').innerText(),'Rezerváciu na 28.12. sme pre Bellu zrušili.');
 await page.evaluate(()=>{document.documentElement.lang='en';window.customerRefreshBellinAria();});
 assert.equal(await aria.locator('p').innerText(),'We cancelled the booking for Bella on 28 December 2026.');
 await page.evaluate(()=>{document.documentElement.lang='sk';window.customerRefreshBellinAria();});
 assert.equal(await tr('#notificationPopup').isVisible(),false,'no duplicate old modal');
 assert.equal(await aria.locator('.bella-aria-action').isVisible(),false,'informational notices have only the existing dismiss X');
 await aria.getByRole('button',{name:'Zavrieť oznam'}).click();
 assert.match(await aria.locator('p').innerText(),/Dnes je zatvorené/);
 await aria.getByRole('button',{name:'Zavrieť oznam'}).click();
 assert.equal(await aria.count(),0);
 await page.evaluate(()=>renderNotifications());
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[[801,802,803],[794],[795]],'acknowledge only the visible row once');
 assert.equal(await aria.count(),0,'ordinary refresh does not show acknowledged rows');
 // Long ordinary staff notices remain complete and require explicit acknowledgement.
 const longStaff='Dôležitá informácia. '.repeat(22)+'Koniec celej správy.';
 await page.evaluate(body=>{state.data.notifications=[{id:806,notification_type:'day_closed',title:'Oznam škôlky',body}];renderNotifications();},longStaff);
 await visible('#bellaAriaDock[open]');
 assert.match(await aria.locator('p').textContent(),/Koniec celej správy\./);
 assert.equal(await aria.locator('.bella-aria-bubble').getAttribute('data-long-notice'),'');
 assert.equal(await aria.locator('.bella-aria-action').isVisible(),false);
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[[801,802,803],[794],[795]]);
 await aria.getByRole('button',{name:'Zavrieť oznam'}).click();
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[[801,802,803],[794],[795],[806]]);
 // A veterinarian appointment reminder is push-only; the existing push routing fixtures cover its explicit destination.
 await page.evaluate(()=>{window.__savedVetPilot=[state.data.passport_vet_appointment_pilot,state.data.passport_vaccine_pilot_dog_id];state.data.passport_vet_appointment_pilot=true;state.data.passport_vaccine_pilot_dog_id=state.selectedDogId;state.data.notifications=[{id:807,notification_type:'vet_appointment_before',entity_id:state.selectedDogId,title:'Pripomienka návštevy veterinára',body:'Zajtra máte termín.'}];renderNotifications();});
 assert.equal(await aria.count(),0,'scheduled appointment stays push-only');
 assert.equal(await tr('#notificationPopup').isVisible(),false);
 assert.deepEqual(await page.evaluate(()=>window.__ariaNotificationReads),[[801,802,803],[794],[795],[806]],'no automatic acknowledgement of the push-only reminder');
 await page.evaluate(()=>{[state.data.passport_vet_appointment_pilot,state.data.passport_vaccine_pilot_dog_id]=window.__savedVetPilot;state.data.notifications=[];renderNotifications();});
 await page.evaluate(()=>document.querySelector('#customerNoticeOverviewV376 [data-announcement-id="797"]').click());
 await visible('#customerBulletinArticleV229');
 assert.match(await tr('#customerBulletinArticleV229').innerText(),/Skúšobný oznam Arie/);
 assert.equal(await tr('#customerBulletinArticleV229 button:visible').count(),1);
 await tr('#customerBulletinArticleV229').getByRole('button',{name:'Zavrieť',exact:true}).click();
 await page.waitForFunction(()=>window.__noticeReads.includes(797));
 await page.evaluate(()=>renderNotifications());
 assert.equal(await aria.count(),0,'opened and read posts do not return');
 await page.evaluate(()=>{
   history.replaceState(null,'','/?bella_nahlad=ockovanie');
   window.customerRefreshBellinAria();
 });
 await visible('#bellaAriaDock [data-reason=vaccine]');
 assert.match(await aria.innerText(),/Ukážka:/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('bellin:aria:seen:'+state.session.user.id)?.includes('preview:vaccine')||false),false);
 await aria.getByRole('button',{name:'Zavrieť oznam'}).click();
 await page.evaluate(()=>{history.replaceState(null,'','/');window.customerRefreshBellinAria();});
 assert.equal(await aria.count(),0);
 await page.evaluate(()=>{
   state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies').valid_until='2099-12-31';
   delete state.data.passport_vaccine_pilot_dog_id;
   state.data.notifications=[];renderAll();
 });
 // Test the announcement rail independently for an opted-in push customer. The no-push Aria school flow was tested and acknowledged above.
 await page.evaluate(async()=>{ensurePushState=async()=>{state.pushChecked=true;state.pushEnabled=true;return true};await ensurePushState();window.__noticeFixture=[{id:61,active:true,title:'Otváracie dni počas sviatkov 🎄✨',body:'Skúšobný oznam',image_path:'fixture/notice.png',overview_text:'Viacriadkový popis skúšobného oznamu pre kontrolu zobrazenia iba dvoch riadkov.',valid_from:'2026-12-01',show_in_overview:true},{id:63,active:true,title:'Zbierka',body:'Prvá veta. Druhá veta! Tretia veta do upútavky nepatrí.',image_path:'7d062ba9-eb65-4586-9623-9a67f33a2706/81b2588c-1f51-4e16-9d65-16c288c0b054.png',valid_from:'2026-11-30',show_in_overview:true}];await loadAnnouncements(true);});
 await visible('#customerNoticeOverviewV376 .customer-notice-panel-v383');
 await page.waitForFunction(()=>document.querySelector('#customerNoticeOverviewV376 .notice-edge path[d]')?.getBBox().height>5);
 assert(await tr('#customerNoticeOverviewV376 .customer-notice-panel-v383').first().evaluate(el=>{
   const css=getComputedStyle(el);return el.querySelector('.notice-edge path')?.getBBox().height>5&&getComputedStyle(el.querySelector('.notice-edge path')).fill==='rgb(217, 116, 171)'&&css.borderBottomWidth===css.borderTopWidth;
 }),'notices have a pink lower rim only');
 const noticeCards=tr('#customerNoticeOverviewV376 .customer-bulletin-history-row-v229');
 await noticeCards.first().waitFor({state:'visible'});
 assert.equal(await noticeCards.count(),2);
 const checkFade=async(rail,start,end)=>{
   await rail.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   assert.deepEqual(await rail.evaluate(el=>[el.hasAttribute('data-fade-start'),el.hasAttribute('data-fade-end')]),[start,end]);
 };
 const noticeTrack=tr('#customerNoticeOverviewV376 .customer-notice-carousel-v376');
 await checkFade(noticeTrack,false,false);
 await noticeTrack.evaluate(el=>el.style.setProperty('grid-auto-columns','80%','important'));
 // WebKit can re-snap to the last card when the grid track changes.
 await noticeTrack.evaluate(el=>{el.getBoundingClientRect();el.scrollTo({left:0,behavior:'instant'});});
 await checkFade(noticeTrack,false,true);
 assert(await noticeTrack.evaluate(el=>getComputedStyle(el).maskImage.includes('linear-gradient')));
 await noticeTrack.evaluate(el=>el.style.removeProperty('grid-auto-columns'));
 await checkFade(noticeTrack,false,false);
 const collectionPhoto=noticeCards.nth(1).locator('img');
 assert.equal(await collectionPhoto.getAttribute('src'),'/notice-previews/zbierka-v425.webp');
 assert(await collectionPhoto.evaluate(img=>img.decode().then(()=>img.naturalWidth>0)));
 assert.equal(await noticeCards.locator('.customer-notice-action-v363').count(),0);
 assert.equal(await noticeCards.first().locator('.bellin-notice-title').textContent(),'Otváracie dni počas sviatkov 🎄✨');
 assert.equal(await noticeCards.first().locator('.customer-notice-head-emoji-v454').count(),0);
 assert.equal(await noticeCards.first().locator('.customer-bulletin-new-v229').textContent(),'Nový');
 const noticeGeometry=await noticeCards.evaluateAll(cards=>cards.map(n=>{
   const sel=s=>n.querySelector(s),box=s=>sel(s).getBoundingClientRect(),native=n.getBoundingClientRect();
   const teaser=sel('.customer-notice-excerpt-v363'),heading=sel('.bellin-notice-title');
   return {top:native.top,bottom:native.bottom,photo:box('img').top,head:heading.getBoundingClientRect().top,text:teaser.getBoundingClientRect().top,position:getComputedStyle(sel('img')).objectPosition,clamp:getComputedStyle(teaser).webkitLineClamp};
 }));
 for(const key of ['top','bottom','photo','head','text'])assert(Math.abs(noticeGeometry[0][key]-noticeGeometry[1][key])<=1,key+': '+JSON.stringify(noticeGeometry));
 assert.equal(noticeGeometry[0].position,'50% 50%');
 assert.equal(noticeGeometry[0].clamp,'2');
 assert.equal(await noticeCards.nth(1).locator('.customer-notice-excerpt-v363').textContent(),'Prvá veta. Druhá veta!');
 assert.deepEqual(await noticeCards.locator('img').evaluateAll(imgs=>imgs.map(img=>getComputedStyle(img).objectFit)),['cover','cover'],'overview thumbnails fill their area with centered covers');
 await page.evaluate(()=>{const a={id:201,dog_id:1,reservation_date:'2026-12-10',status:'approved',taxi_mode:'none',reservation_id:101};state.data.reservations=[{...a,id:101,status:'booked'}];state.data.requests=[a,{...a,id:202,reservation_id:null,reservation_date:'2026-12-11',status:'pending',taxi_mode:'pickup'}];renderAll()});
 await visible('#designNearest .design-visit-card[data-bella-card]');
 assert.equal(await tr('#designNearest').getByRole('img',{name:'Potvrdená rezervácia'}).count(),1);
 assert.doesNotMatch(await tr('#designNearest').innerText(),/Schválená/);
 const overviewBookings=tr('#designNearest .design-overview-carousel');
 const approvedCard=overviewBookings.locator('[data-status=approved]');
 const pendingCard=overviewBookings.locator('[data-status=pending]');
 const verifyCardLip=async(card,color)=>{
   const lip=card.locator(':scope > .bellin-cutout-shape > .bellin-flat-edge');
   await lip.waitFor({state:'attached'});
   const info=await lip.evaluate(el=>{
     const root=el.closest('[data-bellin-cutout]'),css=getComputedStyle(el),face=getComputedStyle(el.parentElement.firstElementChild);
     const probe=document.createElement('span');root.append(probe);
     try{probe.style.color='var(--chv-card)';const h=el.ownerSVGElement.viewBox.baseVal.height;
       return {stroke:css.stroke,width:css.strokeWidth,fill:css.fill,surface:face.fill,expectedSurface:getComputedStyle(probe).color,
          left:el.getBBox().x>=1&&el.getBBox().x<=3,right:el.getBBox().x+el.getBBox().width>=el.ownerSVGElement.viewBox.baseVal.width-3&&el.getBBox().x+el.getBBox().width<=el.ownerSVGElement.viewBox.baseVal.width-1,
          lower:el.getBBox().height>=4&&el.getBBox().height<=7&&Math.abs(el.getBBox().y+el.getBBox().height-h+1)<.05&&css.display!=='none'&&getComputedStyle(el.previousElementSibling).display==='none'};
     }finally{probe.remove()}
   });
   assert(info.stroke==='none'&&info.fill===color&&info.surface===info.expectedSurface&&info.left&&info.right&&info.lower,JSON.stringify(info));
 };
 await verifyCardLip(approvedCard,'rgb(84, 140, 104)');
 await verifyCardLip(pendingCard,'rgb(213, 139, 65)');
 if(capture&&process.env.V535_PROOF)await overviewBookings.screenshot({path:process.env.V535_PROOF+'/Rezervacie-spodny-lem.png'});

 assert.doesNotMatch(await approvedCard.locator('.design-nearest-head').innerText(),/\d+ z \d+ vstupov/,'no ordinal is invented from the default entry type');
 assert.equal(await approvedCard.locator('.bella-reservation-entry').count(),0,'approved overview cards omit the entry-type badge');
 assert.equal(await pendingCard.getByText('Čaká',{exact:true}).count(),1);
 assert.equal(await pendingCard.locator('.bellin-state-icon').getAttribute('aria-hidden'),'true');
 assert.equal(await pendingCard.locator('.design-waiting-friends,.bella-reservation-entry,[data-bella-action=taxi],.bella-booking-action-note').count(),0);
 assert(await pendingCard.locator('[data-bella-action=cancel]').evaluate(button=>{
   const b=button.getBoundingClientRect(),card=button.closest('article').getBoundingClientRect();
   return b.height>=44&&Math.abs((b.left+b.right-card.left-card.right)/2)<3;
 }),'pending cancellation is centered and retains its touch target');
 await page.evaluate(image=>{
   state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;
   state.data.requests[1].can_manage=true;
   const original=window.fetch;
   window.__pendingClassmateCalls=[];window.__holdPendingPhoto=true;
   window.fetch=async(url,opts={})=>{
     const body=opts.body&&JSON.parse(opts.body);
     if(body?.action!=='get_passport_pending_classmates')return original(url,opts);
     window.__pendingClassmateCalls.push(body);
     if(window.__classCount){
       const id=window.__classCount*100;
       if(body.photo_dog_id===id)await new Promise(resolve=>window.__releasePendingPhoto=resolve);
       if(body.photo_dog_id===id+2)return new Response('{"error":"unavailable"}',{status:403});
       const data=body.photo_dog_id?{image}:{dogs:Array.from({length:window.__classCount},(_,i)=>({dog_id:id+i,name:'Fixture '+i,sex:i?'female':'male',has_photo:true}))};
       return new Response(JSON.stringify({data}));
     }
     if(body.photo_dog_id&&window.__holdPendingPhoto)await new Promise(resolve=>window.__releasePendingPhoto=resolve);
     const data=window.__emptyClass?{dogs:[],anonymous_dogs:0}:body.photo_dog_id?{image}:{dogs:[{dog_id:95,name:'Testovací spolužiak',sex:'male',has_photo:true}],anonymous_dogs:1};
     return {ok:true,status:200,text:async()=>JSON.stringify({data})};
   };
   renderAll();
 },'data:image/webp;base64,'+fs.readFileSync('bella-pilot-v450.webp').toString('base64'));
 await pendingCard.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>typeof window.__releasePendingPhoto==='function');
 const rosterGeometry=()=>pendingCard.evaluate(card=>{
   const strip=card.querySelector('.design-friend-strip'),cta=card.querySelector('.design-friends-inline'),next=document.querySelector('#bellaOverviewVaccines');
   return [card,strip,cta,next].map(el=>{const r=el.getBoundingClientRect();return [r.y,r.height]});
 });
 const firstRoster=await rosterGeometry();
 assert.equal(await pendingCard.locator('.design-friend-strip').getAttribute('aria-busy'),'true');
 await page.evaluate(()=>{window.__holdPendingPhoto=false;window.__releasePendingPhoto();delete window.__releasePendingPhoto;});
 await pendingCard.locator('.design-friend-strip img').waitFor();
 assert.deepEqual(await rosterGeometry(),firstRoster,'no geometry shift after first photo');
 const pendingStatus=pendingCard.locator('.bella-booking-status');
 assert(await pendingStatus.evaluate(el=>{
   const a=el.getBoundingClientRect(),b=el.previousElementSibling.getBoundingClientRect();
   const footer=el.closest('article').querySelector('.design-visit-footer');
   return a.height>0&&a.left>=b.right-1&&Math.abs(a.top+a.bottom-b.top-b.bottom)<4
     &&getComputedStyle(el).color==='rgb(165, 76, 18)'&&getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(el.closest('article').querySelector('.bellin-state-icon')).backgroundColor==='rgb(184, 89, 22)'
     &&el.getAttribute('aria-label')==='Čaká na schválenie'&&getComputedStyle(footer).borderBlockEndWidth==='0px';
 }));
 const cancelSizes=await overviewBookings.locator('[data-bella-action=cancel]').evaluateAll(nodes=>nodes.map(el=>{
   const box=el.getBoundingClientRect(),css=getComputedStyle(el);return [box.width,box.height,css.fontSize,css.fontWeight];
 }));
 assert.deepEqual(cancelSizes[0],cancelSizes[1]);
 const pendingImage=pendingCard.locator('.design-friend-strip img');
 const originalPendingImage=await pendingImage.elementHandle();
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
   document.dispatchEvent(new Event('visibilitychange'));
   window.__holdPendingPhoto=true;delete document.visibilityState;
   document.dispatchEvent(new Event('visibilitychange'));
   state.data={...state.data};renderAll();});
 await page.waitForFunction(()=>typeof window.__releasePendingPhoto==='function');
 assert(await originalPendingImage.evaluate(img=>img.isConnected&&img.naturalWidth>0),'resume preserves an already decoded authorized photo while refreshing');
 assert.equal(await pendingCard.locator('.design-friend-strip [data-named-fallback]').count(),0);
 await page.evaluate(()=>{window.__holdPendingPhoto=false;window.__releasePendingPhoto();});
 await pendingImage.waitFor();
 assert(await originalPendingImage.evaluate(img=>img.isConnected),'unchanged photo node is not remounted');
 assert.deepEqual(await rosterGeometry(),firstRoster,'no geometry shift after resume');
 await originalPendingImage.dispose();
 const pendingFriends=pendingCard.getByRole('button',{name:'Zobraziť spolužiakov'});
 await pendingFriends.tap();
 const classmates=tr('#customerDesignModal[data-bella-modal=classmates]');
 await classmates.locator('.design-roster-row img').waitFor();
 await classmates.locator('.design-roster-row .design-photo-ready-v404').first().waitFor();
 const tags=await classmates.locator('.design-roster-row:has(.design-photo-ready-v404)').evaluateAll(rows=>rows.map(row=>{const p=row.querySelector('.design-friend-photo').getBoundingClientRect(),tag=row.querySelector('strong'),n=tag.getBoundingClientRect(),outer=row.getBoundingClientRect(),s=getComputedStyle(tag);return {overlap:n.top<p.bottom&&n.bottom>p.top&&n.right>p.left+p.width/2,rotation:new DOMMatrix(s.transform).b<0,lower:n.bottom>p.top+p.height/2,pointer:s.pointerEvents,fit:tag.scrollWidth<=tag.clientWidth+1&&n.left>=outer.left-4&&n.right<=outer.right+4};}));assert(tags.length>0&&tags.every(t=>t.overlap&&t.rotation&&t.lower&&t.pointer==='none'&&t.fit),JSON.stringify(tags));

 assert.equal(await classmates.locator('.classmate-rail').count(),0);assert.equal(await classmates.getByRole('heading').innerText(),'Spolužiaci v škôlke');
 assert.equal(await classmates.locator('.design-roster-row[data-anonymous=true] img').count(),0);
 assert.equal(await classmates.locator('.design-roster-row[data-anonymous=true] .bellin-photo-fallback-mark').textContent(),'🐾');
 assert(await classmates.locator('.design-roster-row[data-roster-sex=male]').evaluate(e=>{const frame=getComputedStyle(e.querySelector('.design-friend-photo')),tag=getComputedStyle(e.querySelector('strong'));return frame.outlineStyle==='none'&&frame.borderTopWidth==='0px'&&(document.documentElement.dataset.customerTheme==='dark'?(tag.backgroundColor==='rgb(41, 61, 90)'&&tag.color==='rgb(185, 216, 250)'):(tag.backgroundColor==='rgb(234, 243, 251)'&&tag.color==='rgb(49, 94, 139)'));}));
 assert(await classmates.locator('.design-roster-row[data-anonymous=true] [data-bellin-paws]').evaluate(el=>{
   const frame=el.getBoundingClientRect();
   const r=el.querySelector('.bellin-photo-fallback-mark').getBoundingClientRect();
   return r.width>18&&r.height>18&&r.left>=frame.left&&r.right<=frame.right&&r.top>=frame.top&&r.bottom<=frame.bottom;
 }),'compact fallback paw pair is contained in the original avatar frame');
 if(process.env.BELLA_REVIEW_DIR&&width===390&&dogs===1&&engine===webkit)await page.screenshot({path:process.env.BELLA_REVIEW_DIR+'/friends.png'});
 const photoFit=await classmates.locator('.design-roster-row img').evaluate(async img=>{
   await img.decode();const a=img.getBoundingClientRect(),b=img.parentElement.getBoundingClientRect();
   return {image:a.toJSON(),frame:b.toJSON(),hat:getComputedStyle(img.parentElement,'::after').content,
     background:getComputedStyle(img.closest('.design-roster-row')).backgroundColor};
 });
 assert(Math.abs(photoFit.image.width-photoFit.frame.width)<1&&Math.abs(photoFit.image.height-photoFit.frame.height)<1
   &&photoFit.hat==='none'&&photoFit.background==='rgba(0, 0, 0, 0)',JSON.stringify(photoFit));
 assert(await page.evaluate(()=>window.__pendingClassmateCalls.every(body=>body.dog_id===1&&body.date==='2026-12-11')));
 if(capture&&process.env.V535_PROOF){
   await classmates.locator('.design-modal-card').screenshot({path:process.env.V535_PROOF+'/02-spoluziaci.png'});
 }
 await classmates.getByRole('button',{name:'Zavrieť'}).tap();
 assert(await pendingFriends.evaluate(el=>document.activeElement===el));
 if(capture&&process.env.V535_PROOF)await pendingCard.screenshot({path:process.env.V535_PROOF+'/01-cakajuca-rezervacia.png'});
 if(dogs===1){
   const slots=pendingCard.locator('.design-friend-strip .design-friend-photo');
   const boxes=()=>slots.evaluateAll(nodes=>nodes.map(node=>{const b=node.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}));
   for(const count of [1,2,3]){
     await page.evaluate(count=>{
       window.__classCount=count;window.__holdPendingPhoto=true;delete window.__releasePendingPhoto;
       state.data={...state.data};renderAll();
     },count);
     await page.waitForFunction(()=>typeof window.__releasePendingPhoto==='function');
     assert.equal(await slots.count(),count);
     if(count>1)await slots.nth(1).locator('img').waitFor();
     if(count===3){
       const placeholder=slots.nth(2).locator('.bellin-photo-fallback-mark');
       await placeholder.waitFor();
       assert.equal(await placeholder.textContent(),'🐾');
       assert.equal(await slots.nth(2).locator('img').count(),0);
     }
     const before=await boxes();
     assert.equal(await slots.first().getAttribute('data-loading-photo'),'');
     await page.evaluate(()=>{window.__holdPendingPhoto=false;window.__releasePendingPhoto()});
     await slots.first().locator('img').waitFor();
     assert.deepEqual(await boxes(),before);
     assert.deepEqual(await rosterGeometry(),firstRoster);
   }
   await page.evaluate(()=>{delete window.__classCount});
 }
 await page.evaluate(()=>{window.__emptyClass=true;state.data={...state.data};renderAll()});
 await pendingCard.locator('.design-friend-strip:empty:not([aria-busy])').waitFor({state:'attached'});
 assert.deepEqual(await rosterGeometry(),firstRoster);
 await page.evaluate(()=>{delete state.data.passport_vaccine_pilot_dog_id;delete state.data.passport_classmates_and_name;renderAll();});
 assert.equal(await pendingFriends.count(),0);
 const bookingFixture=await page.evaluate(()=>{
   const {requests,reservations}=state.data;
   const day=state.data.availability.days.find(day=>day.date==='2026-12-10');
   const previousDogs=day.dogs;
   day.dogs=[...previousDogs,{dog_id:96,name:'Skúšobný spolužiak',photo_url:'https://inbox.fixture/storage/fixture-dog.png?friend=1'},
     {dog_id:97,anonymous:true,name:'Anonymný spolužiak'}];
   state.data.reservations=[{...reservations[0],planned_entry_number:1,planned_pass_total:10}];
   state.data.requests=[requests[0]];
   renderAll();
   return {requests,reservations,previousDogs};
 });
 assert.equal(await approvedCard.locator('.design-nearest-head .bella-reservation-entry').count(),0);
 const singleReservation=await approvedCard.evaluate(card=>{
   const box=el=>el.getBoundingClientRect(),wrap=box(card.parentElement),panel=box(card),header=box(card.querySelector('.design-nearest-head'));
   const day=box(card.querySelector('.bella-booking-day')),date=box(card.querySelector('.bella-booking-date'));
   const photos=[...card.querySelectorAll('.design-friend-strip .design-friend-photo')].map(box);
   const cta=box(card.querySelector('.design-friends-inline')),taxi=card.querySelector('[data-bella-action=taxi]'),cancel=card.querySelector('[data-bella-action=cancel]'),taxiFace=getComputedStyle(taxi,'::before');
   const shape=card.querySelector(':scope > .bellin-cutout-shape');
   const actionLabel=document.createRange();actionLabel.selectNode(card.querySelector('.design-friends-inline').firstChild);
   return {width:panel.width,divider:getComputedStyle(card.querySelector('.design-visit-footer')).borderBlockEndWidth,photoCenter:Math.abs((photos[0].left+photos.at(-1).right-panel.left-panel.right)/2),headerHeight:header.height,actionCaptionHeight:card.querySelector('.bella-action-direction')?.getBoundingClientRect().height||0,center:Math.abs(panel.left+panel.width/2-wrap.left-wrap.width/2),dateGap:date.left-day.right,
     dateFits:date.right<=header.right,shortRule:getComputedStyle(card.querySelector('.design-nearest-head>strong'),'::after').content!== 'none'&&getComputedStyle(card.querySelector('.design-nearest-head')).boxShadow==='none',actionRule:getComputedStyle(card.querySelector('.bella-booking-actions')).boxShadow!=='none',hats:[...card.querySelectorAll('.design-friend-strip .design-friend-photo')].every(e=>getComputedStyle(e,'::after').content==='none'),photos:photos.map(p=>[p.width,p.height]),
     gaps:photos.slice(1).map((p,i)=>p.left-photos[i].right),photoGap:photos[0].top-box(card.querySelector('.design-nearest-head')).bottom,cta:cta.width>=panel.width-23&&cta.top>=Math.max(...photos.map(p=>p.bottom))&&cta.height>=44&&getComputedStyle(card.querySelector('.design-friends-inline'),'::before').content==='none',
     labelGap:actionLabel.getBoundingClientRect().top-Math.max(...photos.map(p=>p.bottom)),
     ordered:box(cancel).right<=box(taxi).left&&!!(cancel.compareDocumentPosition(taxi)&Node.DOCUMENT_POSITION_FOLLOWING),
     label:cancel.textContent.includes('Storno')&&cancel.getAttribute('aria-label')==='Zrušiť rezerváciu'&&!card.querySelector('.bella-classmates-label'),
     noOverflow:[cancel,taxi].every(button=>button.scrollWidth<=button.clientWidth+1),height:panel.height,
     taxi:[box(taxi).width,box(taxi).height,taxiFace.backgroundColor,taxiFace.borderTopColor,taxiFace.color,taxiFace.content],
     cancel:[box(cancel).width,box(cancel).height,getComputedStyle(cancel,'::before').content,getComputedStyle(cancel).backgroundColor],
     opaque:!getComputedStyle(shape.querySelector('path')).fill.includes('rgba'),shadow:getComputedStyle(shape).filter};
 });
 const vaccineCardSize=await tr('#bellaOverviewVaccines .care-card').first().boundingBox();console.log('RESERVATION GEOMETRY',engine.name(),dogs,width,JSON.stringify({reservation:[singleReservation.width,singleReservation.height],vaccine:[vaccineCardSize.width,vaccineCardSize.height]}));
 assert(Math.abs(singleReservation.width-vaccineCardSize.width)<=1&&Math.abs(singleReservation.height-vaccineCardSize.height)<=2&&singleReservation.center<=2&&singleReservation.dateGap<=3&&singleReservation.dateFits,JSON.stringify({singleReservation,vaccineCardSize}));
 assert(singleReservation.photos.length===3&&singleReservation.photos.every(([w,h])=>w>=34&&w<=44&&w===h)&&singleReservation.gaps.every(v=>v===4)&&singleReservation.cta&&singleReservation.photoCenter<=2&&singleReservation.divider==='0px'&&singleReservation.shortRule&&singleReservation.actionRule&&singleReservation.hats,JSON.stringify(singleReservation));
 assert(singleReservation.taxi[0]<145&&singleReservation.taxi[1]>=44,JSON.stringify(singleReservation));
 assert(singleReservation.photoGap>=5&&singleReservation.labelGap>=2&&singleReservation.labelGap<=17,JSON.stringify(singleReservation));
 assert.equal(singleReservation.taxi.at(-1),'none','no painted taxi border on the compact overview');
 assert(singleReservation.ordered&&singleReservation.label&&singleReservation.noOverflow&&singleReservation.cancel[0]>=44&&singleReservation.cancel[1]>=44&&singleReservation.cancel[2]==='none'&&singleReservation.cancel[3]==='rgba(0, 0, 0, 0)'&&singleReservation.opaque&&singleReservation.shadow!=='none',JSON.stringify(singleReservation));
 assert.equal((await approvedCard.locator('[data-bella-action=taxi]').innerText()).replace(/\s/g,''),'+Psítaxi');
 assert.match(await approvedCard.locator('.design-friends-inline').innerText(),/Zobraziť spolužiakov/);
 assert.equal(await approvedCard.locator('.design-friend-strip img').count(),2,'anonymous classmate has no photo');
 const retainedRoster=await approvedCard.evaluate(card=>{const strip=card.querySelector('.design-friend-strip'),img=strip.querySelector('img'),lang=document.documentElement.lang;document.documentElement.lang=lang==='en'?'sk':'en';window.customerDesignRefreshLocaleV420();const retained=strip===card.querySelector('.design-friend-strip')&&img===strip.querySelector('img');document.documentElement.lang=lang;window.customerDesignRefreshLocaleV420();return retained;});assert(retainedRoster,'same authorized reservation retains decoded photo strip on presentation-only rebuild');

 const classmateRail=approvedCard.locator('.design-friend-strip');
 if(dogs===1&&width===320){
   await checkFade(classmateRail,false,false);
   await classmateRail.evaluate(el=>{el.style.maxInlineSize='72px';el.scrollLeft=0;});
   await checkFade(classmateRail,false,true);
   assert(await classmateRail.evaluate(el=>el.tabIndex===0&&(getComputedStyle(el).maskImage||'').includes('linear-gradient')),'overflowing photos have a keyboard-ready edge mask');
   await classmateRail.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
   await checkFade(classmateRail,true,false);
   await classmateRail.evaluate(el=>{el.style.removeProperty('max-inline-size');});
   await checkFade(classmateRail,false,false);
 }
 if(process.env.CAR_PROOF)await approvedCard.screenshot({path:process.env.CAR_PROOF+'/single-reservation-'+engine.name()+'-'+dogs+'-'+width+'.png'});
 await approvedCard.getByRole('button',{name:/Zobraziť spolužiakov/}).click();
 await visible('#customerDesignModal .design-classmates-v477');
 assert.equal(await tr('#customerDesignModal .design-roster-row[data-anonymous=true] img').count(),0);
 await page.waitForFunction(()=>Math.abs(document.querySelector('#customerDesignModal .design-modal-card').getBoundingClientRect().bottom-innerHeight)<=1);
 const rosterSheet=await tr('#customerDesignModal').evaluate(m=>{const card=m.querySelector('.design-modal-card').getBoundingClientRect(),rows=[...m.querySelectorAll('.design-roster-row')].map(e=>e.getBoundingClientRect()),x=m.querySelector('.design-modal-close');return {bottom:Math.abs(card.bottom-innerHeight)<=1,three:rows.length===3&&rows.every(r=>Math.abs(r.top-rows[0].top)<=1),fit:rows.every(r=>r.left>=card.left&&r.right<=card.right),plain:getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(x).borderTopWidth==='0px',target:x.getBoundingClientRect().height>=44};});assert(Object.values(rosterSheet).every(Boolean),JSON.stringify(rosterSheet));
 await tr('#customerDesignModal .design-modal-close').click();
 await page.evaluate(fixture=>{
   state.data.availability.days.find(day=>day.date==='2026-12-10').dogs=fixture.previousDogs;
   state.data.reservations=fixture.reservations;
   state.data.requests=[...fixture.requests,
     {...fixture.requests[1],id:301,reservation_date:'2027-01-07'},
     {...fixture.requests[1],id:302,reservation_date:'2027-01-08'}];
   renderAll();
 },bookingFixture);
 assert.deepEqual(await overviewBookings.locator('[data-visit-date]').evaluateAll(rows=>rows.map(row=>row.dataset.visitDate)),
   ['2026-12-10','2026-12-11','2027-01-07','2027-01-08'],'the overview contains future dates beyond the old summary window');
 assert.equal(await tr('#bellaAllReservations').count(),0,'the carousel replaces the extra button');
 assert(await overviewBookings.locator('[data-visit-date]').evaluateAll(cards=>cards.every(card=>{const width=card.getBoundingClientRect().width,vaccine=document.querySelector('#bellaOverviewVaccines .care-card').getBoundingClientRect().width;return Math.abs(width-vaccine)<=1;})),'four compact dates keep their independent swipe rail');
 assert(await overviewBookings.evaluate(rail=>{
   const box=rail.getBoundingClientRect(),section=rail.closest('#designNearest').getBoundingClientRect();
   const title=rail.closest('#designNearest').querySelector('.design-visits-title').getBoundingClientRect();
   return box.left>=section.left-1&&box.right<=section.right+1&&Math.abs(box.left-section.left)<=4&&Math.abs(box.right-section.right)<=4&&box.top>=title.bottom&&rail.scrollWidth>rail.clientWidth&&document.documentElement.scrollWidth===innerWidth;
 }),'the active rail stays below its heading and inside its section, with no horizontal document scroll');
 await overviewBookings.evaluate(el=>el.scrollLeft=0);
 await checkFade(overviewBookings,false,true);
 // A confirmed single-dog booking now collapses the calendar until requested from the heading.
 if(dogs===1){assert(await tr('#bookingPickerV37').evaluate(el=>el.hasAttribute('data-calendar-collapsed-v621')));await tr('#bookingOverviewActionV485').click();await visible('#bookingPickerV37[data-bellin-inline]');}
 const nextVisit=tr('#designNearest>.bella-visit-arrows>[data-bella-visit-step=next]');
 await nextVisit.scrollIntoViewIfNeeded();
 const beforeNext=await nextVisit.evaluate(btn=>{
   const month=document.querySelector('.bella-month-arrows-fixed button:last-child'),r=btn.getBoundingClientRect();
   const title=btn.closest('#designNearest').querySelector('.design-visits-title h2').getBoundingClientRect();
   const mr=month.getBoundingClientRect();
   const style=el=>[getComputedStyle(el).fontSize,getComputedStyle(el).fontWeight,getComputedStyle(el).color].join('/');
   return {aligned:Math.abs(r.right-month.getBoundingClientRect().right)<=1&&getComputedStyle(btn.closest('#designNearest'),'::after').content==='none'&&r.height>=44&&r.width>=44&&style(btn)===style(month),top:r.top,arrow:r.toJSON(),month:mr.toJSON(),title:title.toJSON(),styles:[style(btn),style(month)]};
 });
 assert(beforeNext.aligned,JSON.stringify(beforeNext));
 const prevVisit=tr('#designNearest>.bella-visit-arrows>[data-bella-visit-step=previous]');
 assert(await prevVisit.isDisabled());
 assert.equal(await nextVisit.getAttribute('aria-label'),'Nasledujúca rezervácia');
 await nextVisit.click();
 assert(await overviewBookings.evaluate(rail=>Math.abs(rail.scrollLeft-(rail.children[1].offsetLeft-rail.children[0].offsetLeft))<=2));
 assert(Math.abs((await nextVisit.boundingBox()).y-beforeNext.top)<=1,'next does not shift the section');
 await prevVisit.click();
 assert(await overviewBookings.evaluate(rail=>rail.scrollLeft<=1));
 await overviewBookings.evaluate(el=>el.scrollLeft=0);
 await overviewBookings.focus({preventScroll:true});
 await overviewBookings.press('End');
 await page.waitForFunction(()=>{const rail=document.querySelector('#designNearest .design-overview-carousel');return rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-2});
 await checkFade(overviewBookings,true,false);
 assert(await overviewBookings.evaluate(el=>getComputedStyle(el).maskImage.includes('linear-gradient')&&getComputedStyle(el).getPropertyValue('--right-stop')==='0px'),'only the leading edge is faded at the end');
 assert(await nextVisit.isDisabled());
 await overviewBookings.press('Home');
 await page.waitForFunction(()=>document.querySelector('#designNearest .design-overview-carousel').scrollLeft<2);
 await overviewBookings.press('ArrowRight');
 await page.waitForFunction(()=>document.querySelector('#designNearest .design-overview-carousel').scrollLeft>40);
 await overviewBookings.press('ArrowLeft');
 await page.waitForFunction(()=>document.querySelector('#designNearest .design-overview-carousel').scrollLeft<2);
 const overviewScroll=await overviewBookings.evaluate(rail=>{
   const horizontal=rail.scrollWidth>rail.clientWidth&&getComputedStyle(rail).scrollSnapType.startsWith('x');
   const scroller=rail.closest('#bellaOverviewScrollV454'),top=scroller.scrollTop;
   rail.scrollLeft=rail.scrollWidth;
   return {horizontal,vertical:scroller.scrollTop===top};
 });
 assert(overviewScroll.horizontal&&overviewScroll.vertical,'the reservation cards use an independent horizontal swipe rail');
 await page.evaluate(requests=>{state.data.requests=requests;renderAll();},bookingFixture.requests);
 assert.equal(await overviewBookings.locator('[data-visit-date]').count(),2);
 await overviewBookings.evaluate(rail=>rail.scrollLeft=0);
 if(process.env.CAR_PROOF)await page.screenshot({path:process.env.CAR_PROOF+'/integration-'+engine.name()+'-'+dogs+'-'+width+'.png'});
 assert.equal(await tr('#designNearest .bella-booking-day').first().innerText(),'štv');
 assert.equal(await tr('.design-visit-edit:visible').count(),0);
 assert.equal(await tr('#bellinOverviewBook').count(),0,'active upcoming reservation hides the primary enrolment CTA');assert.equal(await tr('#designNearest .design-visits-title>#bookingOverviewActionV485').count(),1,'one inline add-reservation action beside heading');assert.match(await tr('#designNearest .design-visits-title>#bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 if(dogs===1){assert(await tr('#bookingPickerV37').evaluate(el=>el.hasAttribute('data-calendar-collapsed-v621')),'approved booking collapses calendar');await tr('#bookingOverviewActionV485').click();await visible('#bookingPickerV37[data-bellin-inline]');}
 await tr('#bookingPickerDaysV37 .booking-day-v37:visible').first().scrollIntoViewIfNeeded();
 await page.evaluate(()=>window.openBookingPickerV37());
 await visible('body > #bookingPickerV37:not([data-bellin-inline]) #bellaCalendarDogs');
 assert(await tr('#bookingPickerV37 .booking-picker-card-v37').evaluate(el=>getComputedStyle(el).backgroundImage!=='none'));
 await tr('#bookingPickerCloseV37').click();
 await visible('#bellaOverviewScrollV454 > #bookingPickerV37[data-bellin-inline]');
 assert.equal(await tr('#bellaAllReservations').count(),0);
 assert.equal(await tr('#designNearest .bella-booking-day').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');

 assert.equal(await tr('#designNearest .bella-booking-actions').count(),2);
 const inlineCancel=tr('#designNearest [data-bella-action=cancel]').first();
 assert.equal((await inlineCancel.innerText()).trim().replace(/\s+/g,' '),'× Storno');
 await inlineCancel.click();
 await visible('#customerDesignModalBody');
 assert.equal(await tr('#customerDesignModal [data-cancel-reason]').count(),3);
 await page.keyboard.press('Escape');
 await tr('#customerDesignModalBody').waitFor({state:'hidden',timeout:4500});
 await cutout('#designNearest [data-status=approved]','valid','end');
 await cutout('#designNearest [data-status=pending]','pending','end');
 assert.equal(await tr('#designNearest .design-nearest-head > svg').count(),0);
 assert.equal(await tr('#designNearest [data-status=pending] .bella-booking-directions').isVisible(),false);
 assert.equal(await tr('#designNearest [data-status=pending] .bella-action-direction').count(),0);
 assert.equal(await tr('#bellinOverviewBook').count(),0,'active upcoming reservation hides the primary enrolment CTA');assert.equal(await tr('#designNearest .design-visits-title>#bookingOverviewActionV485').count(),1,'one inline add-reservation action beside heading');assert.match(await tr('#designNearest .design-visits-title>#bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 assert(await tr('#designNearest > .design-visits-title h2').evaluate(title=>{
   const nav=title.closest('#designNearest').querySelector('.bella-visit-arrows:not([hidden])');
   const box=title.getBoundingClientRect();
   const action=title.parentElement.querySelector('#bookingOverviewActionV485'),a=action.getBoundingClientRect();return a.height>=44&&box.right<=a.left+2&&Math.abs((box.top+box.bottom)/2-(a.top+a.bottom)/2)<=2&&(!nav||nav.getBoundingClientRect().top>=a.bottom-2);
 }),'the higher Overview heading leaves space for the arrows');
 for(const [id,kind] of [['#customerNoticeOverviewV376','notices'],['#bookingPickerDaysV37','calendar'],['#designNearest','bookings']]){
   assert.equal(await tr(id).getAttribute('data-bellin-section'),kind);
   assert(await tr(id).evaluate(node=>{
     const root=getComputedStyle(node),surface=getComputedStyle(node,'::before');
     const cutouts=[...node.querySelectorAll(':scope > :is(.bellin-state-icon,.bellin-cutout-shape,.lg-v3-material)')];
     const calendar=node.id==='bookingPickerDaysV37';
     return cutouts.every(el=>getComputedStyle(el).display==='none')&&
       root.backgroundColor==='rgba(0, 0, 0, 0)'&&root.boxShadow==='none'&&
       (calendar?surface.content!=='none'&&parseFloat(surface.top)>=39&&surface.clipPath==='none'&&
         (surface.backdropFilter||surface.webkitBackdropFilter||'').includes('blur'):surface.content==='none');
   }),kind+' has a plain overview heading; only the dates have shared glass');
 }
 const snow=await tr('#bookingPickerDaysV37 .calendar-month-pane-v445[data-month$="-12"]').evaluate(pane=>{
   const css=getComputedStyle(pane,'::before');
   return {bare:getComputedStyle(pane).backgroundImage==='none',tile:css.backgroundImage.includes('image/svg+xml'),
     insets:[css.top,css.right,css.bottom,css.left].map(parseFloat),repeat:css.backgroundRepeat};
 });
 assert(snow.bare&&snow.tile&&snow.insets[0]>=27&&snow.insets.slice(1).every(v=>v>=8)&&snow.repeat.startsWith('round'),JSON.stringify(snow));
 const dockLayout=()=>page.evaluate(()=>{
   const tab=$('bellaOverviewScrollV454'),notice=$('customerNoticeOverviewV376'),profile=$('bookingDogProfile');
   const nav=document.querySelector('.bottom-nav'),pick=$('bookingPickerV37'),near=$('designNearest');
   const signup=$('bellinOverviewBook'),vet=$('bellaOverviewVetV589'),grade=$('bellaOverviewGradeV589'),order=[...tab.children];
   const idx=e=>order.indexOf(e),previous=order.slice(0,idx(pick)).reverse().find(e=>!e.hidden&&getComputedStyle(e).display!=='none');
   return {first:!signup&&tab.firstElementChild===near&&tab.previousElementSibling===profile,calendarFollows:idx(near)<idx(pick)&&(notice.dataset.bellinUnread==='true'?idx(notice)<idx(pick):idx(pick)<idx(notice))&&(!vet||idx(near)<idx(vet)&&idx(vet)<idx(pick))&&(!grade||(grade.dataset.publishedDate===bratislavaToday()?idx(grade)<idx(vet||pick):idx(grade)>idx(notice))),
     spacingScale:[4,8,16,24,32].map(n=>getComputedStyle(document.documentElement).getPropertyValue('--bellin-space-'+n).trim()),
     carouselGap:parseFloat(getComputedStyle(notice.querySelector('.customer-notice-carousel-v376')).columnGap),
     sectionGap:pick.getBoundingClientRect().top-previous.getBoundingClientRect().bottom,expectedGap:8+(previous.classList.contains('overview-care-card')?parseFloat(getComputedStyle(previous).marginBottom):0),
     profileTop:profile.getBoundingClientRect().top,profileBottom:profile.getBoundingClientRect().bottom,scrollClipTop:tab.getBoundingClientRect().top, separate:profile.parentElement===tab.parentElement&&!tab.contains(nav),
     dockOverContent:tab.getBoundingClientRect().bottom>=nav.getBoundingClientRect().bottom&&nav.getBoundingClientRect().width<=innerWidth-30&&getComputedStyle(nav).backgroundColor==='rgba(255, 255, 255, 0.84)',
     x:tab.scrollLeft,outerWidth:tab.clientWidth,scrollWidth:tab.scrollWidth,
     navGap:nav.getBoundingClientRect().top-profile.getBoundingClientRect().bottom,
     nearestTop:near.getBoundingClientRect().top,noticeTop:notice.getBoundingClientRect().top,calendarTop:pick.getBoundingClientRect().top,y:tab.scrollTop,
     debug:[...(profile.parentElement?.children||[]),nav].map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [e.id||e.className,r.top,r.bottom,c.display,c.position,c.flex,c.margin,c.bottom];}),
     outer:profile.parentElement.getBoundingClientRect().toJSON(),
     vars:getComputedStyle(document.documentElement).getPropertyValue('--bellin-dock-inset')};
 });
 await page.evaluate(()=>$('bellaOverviewScrollV454').scrollTo({top:0,behavior:'instant'}));
 const topLayout=await dockLayout();
 assert(topLayout.first&&topLayout.calendarFollows&&topLayout.separate&&topLayout.dockOverContent,JSON.stringify(topLayout));
 assert.equal(topLayout.carouselGap,8);assert.deepEqual(topLayout.spacingScale,['4px','8px','16px','24px','32px']);
 assert(topLayout.scrollClipTop<topLayout.profileTop&&topLayout.noticeTop>=topLayout.profileBottom+8,JSON.stringify(topLayout));
 await page.evaluate(()=>{const sc=$('bellaOverviewScrollV454'),h=$('bookingDogProfile'),cal=$('bookingPickerDaysV37');sc.scrollTop+=cal.getBoundingClientRect().top-h.getBoundingClientRect().top-6;});
 assert(await page.evaluate(()=>{const sc=$('bellaOverviewScrollV454').getBoundingClientRect(),h=$('bookingDogProfile').getBoundingClientRect(),cal=$('bookingPickerDaysV37').getBoundingClientRect();return sc.top<cal.top&&cal.top>h.top-2&&cal.top<h.bottom&&cal.bottom>h.bottom;}),'calendar passes behind the floating card instead of being clipped by the scrollport');
 await page.evaluate(()=>$('bellaOverviewScrollV454').scrollTo({top:0,behavior:'instant'}));
 assert(Math.abs(topLayout.sectionGap-topLayout.expectedGap)<=1&&topLayout.scrollWidth<=topLayout.outerWidth+1&&topLayout.x===0,JSON.stringify(topLayout));
 await page.evaluate(async()=>{
   const tab=$('bellaOverviewScrollV454'),host=$('customerNoticeOverviewV376'),moves=[];
   const observer=new MutationObserver(records=>moves.push(...records.filter(r=>[...r.removedNodes].includes(host))));
   observer.observe(tab,{childList:true,subtree:true});
   renderAll();
   await loadAnnouncements(true);
   window.dispatchEvent(new Event('pageshow'));
   window.customerRefreshNoticeOverviewV376();
   tab.scrollTo({top:tab.scrollHeight,left:120,behavior:'instant'});
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   observer.disconnect();
   window.noticeDockMoves=moves.length;
 });
 const scrolled=await dockLayout();
 assert.equal(await page.evaluate(()=>window.noticeDockMoves),0,'refresh must never remount the notice below reservations');
 assert(scrolled.y>0&&scrolled.x===0&&Math.abs(topLayout.profileTop-scrolled.profileTop)<=1&&scrolled.nearestTop<topLayout.nearestTop,JSON.stringify({topLayout,scrolled}));
 assert(Math.abs(topLayout.noticeTop-scrolled.noticeTop-scrolled.y)<=1&&Math.abs(topLayout.calendarTop-scrolled.calendarTop-scrolled.y)<=1,'notice and calendar move together, exactly with the shared scroll');
 await page.evaluate(async()=>{window.__noticeReads.push(61,63);await loadAnnouncements(true);});
 await page.waitForFunction(()=>$('bellaOverviewScrollV454').firstElementChild.id==='designNearest'&&!$('bellinOverviewBook'));
 assert.equal(await noticeCards.locator('.customer-bulletin-new-v229').count(),0,'read cards do not advertise a new notice');assert((await dockLayout()).calendarFollows,'read-only notices move below calendar without duplicating rail');
 await page.evaluate(async()=>{window.__noticeFixture=[{...window.__noticeFixture[0],id:62}];await loadAnnouncements(true);});
 await page.waitForFunction(()=>$('bellaOverviewScrollV454').firstElementChild.id==='designNearest'&&!$('bellinOverviewBook'));
 const afterPriority=await dockLayout();

 const dockBeforeMotion=await tr('.bottom-nav').boundingBox();
 await page.evaluate(()=>{
   const original=Element.prototype.animate;window.__bellaSheetMotion=[];
   Element.prototype.animate=function(frames,timing){
     const effect=original.call(this,frames,timing);
     if(['bookingDockMenuV485','bookingSelectionTrayV498'].includes(this.id)&&
       effect.effect.getKeyframes().some(frame=>String(frame.translate).includes('28px'))&&
       effect.effect.getKeyframes().some(frame=>Number(frame.opacity)===0))
       window.__bellaSheetMotion.push({target:this.id,inert:this.inert,duration:effect.effect.getTiming().duration});
     return effect;
   };
 });
 const sheetMotion=async(sel,duration)=>{
   const target=sel.slice(1);
   await page.waitForFunction(([target,duration])=>window.__bellaSheetMotion.some(m=>m.target===target&&m.duration===duration),[target,duration]);
   return page.evaluate(([target,duration])=>{const hits=window.__bellaSheetMotion.filter(m=>m.target===target&&m.duration===duration);window.__bellaSheetMotion=window.__bellaSheetMotion.filter(m=>!(m.target===target&&m.duration===duration));if(duration===250&&!hits.every(m=>m.inert))throw new Error(target+" must be inert during exit");return hits.map(m=>m.duration);},[target,duration]);
 };
 await tr('#bookingDockSettingsV485').evaluate(button=>button.click());
 await visible('#bookingDockMenuV485[open]');
 assert.deepEqual(await sheetMotion('#bookingDockMenuV485',330),[330],'menu slides and fades at entry');
 await tr('#bookingDockMenuV485').evaluate(el=>Promise.all(el.getAnimations().map(anim=>anim.finished.catch(()=>{}))));
 const dockAfterMotion=await tr('.bottom-nav').evaluate(el=>el.getBoundingClientRect().toJSON());
 assert(Math.abs(dockAfterMotion.y-dockBeforeMotion.y)<=1&&Math.abs(dockAfterMotion.x-dockBeforeMotion.x)<=1,'menu motion does not move the dock');
 const openMenuGeometry=await page.evaluate(()=>{
   const menu=$('bookingDockMenuV485'),profile=$('bookingDogProfile'),nav=document.querySelector('.bottom-nav');
   const p=profile.getBoundingClientRect(),m=menu.getBoundingClientRect(),n=nav.getBoundingClientRect();
   const x=m.left+m.width/2,y=m.top+(m.height/2),hit=document.elementFromPoint(x,y);
   return {profile:p.toJSON(),menu:m.toJSON(),nav:n.toJSON(),navVisibility:getComputedStyle(nav).visibility,viewportBottom:innerHeight,offset:getComputedStyle(document.documentElement).getPropertyValue('--bellin-nav-offset'), covers:menu.contains(hit),hit:hit?.id||hit?.className,inert:$('appView').inert,actionsFit:[...profile.querySelectorAll('#bellaOverviewActions :is(button,a)')].every(el=>{const r=el.getBoundingClientRect();return r.height===0;})};
 });
 const {profile:profileBox,menu:menuBox,nav:navBox,covers,inert,actionsFit}=openMenuGeometry;
 assert(profileBox.height>=44&&actionsFit&&menuBox.top>=0&&Math.abs(openMenuGeometry.viewportBottom-menuBox.bottom)<=2&&openMenuGeometry.navVisibility==='hidden'&&covers&&inert,
   'opened Menu owns focus to the bottom safe area; dock geometry unchanged but hidden: '+JSON.stringify(openMenuGeometry));
 await tr('#bookingDockMenuV485 .booking-dock-close').evaluate(button=>button.click());
 assert.deepEqual(await sheetMotion('#bookingDockMenuV485',250),[250],'menu exit slides and fades');
 assert.equal(await tr('#bookingDockSettingsV485').getAttribute('aria-expanded'),'false');
 if(dogs===1&&width===320){
   await tr('#bookingDockSettingsV485').evaluate(button=>button.click());
   assert(await tr('#bookingDockMenuV485').evaluate(el=>el.open&&!el.inert&&!el.hasAttribute('data-bellin-closing')),'rapid reopen cancels the stale close');
   await tr('#bookingDockMenuV485 .booking-dock-close').evaluate(button=>button.click());
 }
 await tr('#bookingDockMenuV485').waitFor({state:'hidden',timeout:4500});
 const afterMenu=await dockLayout();
 assert(Math.abs(afterMenu.profileTop-afterPriority.profileTop)<=1&&Math.abs(afterMenu.y-afterPriority.y)<=1&&afterMenu.first);

 await page.evaluate(()=>$('bellaOverviewScrollV454').scrollTo({top:0,behavior:'instant'}));
 assert.equal(await tr('#bellaReservationsDock').getAttribute('aria-label'),'Moje rezervácie');
 assert.equal(await tr('#bellaReservationsDock').isVisible(),false);
 assert.equal(await tr('#designNearest .design-friends-button').count(),1);
 assert.equal(await tr('#designNearest .design-friend-strip img').count(),1);
 await page.evaluate(()=>{state.data.visits=[{id:609,dog_id:1,visit_date:'2026-12-08'}];window.__calendarTestNowV442='2026-12-10T22:59:00Z';window.customerDesignRefreshCalendarV351();});
 assert.equal(await tr('#bookingTab [data-bellin-inline] [data-date="2026-12-08"]').count(),1);
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-10T23:00:00Z';window.customerDesignRefreshCalendarV351();});
 const passed=tr('#bookingTab [data-bellin-inline] [data-date="2026-12-08"]');
 assert.equal(await passed.count(),0,'the entirely elapsed row is removed at Friday midnight');
 const decemberRows=tr('#bookingTab [data-bellin-inline] [data-month="2026-12"] .calendar-row-v438');
 assert.equal(await decemberRows.count(),3,'only rows with upcoming tiles remain in December');
 assert.equal(await tr('#bookingTab [data-bellin-inline] [data-date="2026-12-01"]').count(),0);
 await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-17T20:01:00Z';window.customerDesignRefreshCalendarV351();});
 const lateFriday=tr('#bookingTab [data-bellin-inline] [data-date="2026-12-18"]');
 assert(await lateFriday.evaluate(el=>Array.from(el.parentElement.parentElement.children).indexOf(el.parentElement)===4),'Friday stays the fifth column in a partial row');
 assert.equal(await tr('[data-bellin-inline] [data-bellin-month-hint]').count(),1,'two expired weeks plus a real next month show the swipe hint');
 assert(await tr('[data-bellin-inline] [data-bellin-month-hint]').evaluate(hint=>{
   const bubble=hint.querySelector('span'),head=hint.querySelector('img');
   return hint.hasAttribute('data-fits')&&getComputedStyle(hint).visibility==='visible'&&bubble?.querySelector('br')&&getComputedStyle(bubble,'::before').clipPath.includes('C 15 5 9 10 0 11')&&getComputedStyle(bubble,'::before').bottom==='0px'&&getComputedStyle(bubble,'::before').width==='22px'&&getComputedStyle(bubble).borderBottomLeftRadius==='3px'&&getComputedStyle(bubble,'::before').height==='12px'&&getComputedStyle(bubble,'::before').pointerEvents==='none'&&getComputedStyle(bubble,'::before').backgroundColor===getComputedStyle(bubble).backgroundColor&&
     head.getBoundingClientRect().width>=48&&bubble.getBoundingClientRect().width<=235&&head.getBoundingClientRect().bottom-bubble.getBoundingClientRect().bottom>=8;
 }),'centered Aria speech bubble follows the visible dates');
 const monthShape=await tr('[data-bellin-inline] .calendar-month-rail-v445').evaluate(rail=>
   [...rail.querySelectorAll(':scope > [data-month]')].map(pane=>{
     const dates=[...pane.querySelectorAll('button[data-date],[data-preview-date]')].map(el=>el.dataset.date||el.dataset.previewDate);
     return {month:pane.dataset.month,dates};
   }));
 assert(monthShape.every(pane=>pane.dates.every(date=>date.startsWith(pane.month+'-'))));
 assert(monthShape.find(pane=>pane.month==='2026-12').dates.includes('2026-12-31'));
 assert(monthShape.find(pane=>pane.month==='2027-01').dates.includes('2027-01-01'));
 const heightBeforeMonth=await tr('#bookingPickerDaysV37').evaluate(el=>el.getBoundingClientRect().height);
 await tr('#bookingPickerDaysV37 > .bella-month-arrows-fixed [data-bella-month-step=next]').evaluate(el=>el.click());
 await page.waitForFunction(()=>document.querySelector('#bookingPickerDaysV37 > .bella-month-arrows-fixed [data-bella-month-step=next]').disabled);
 assert(Math.abs(await tr('#bookingPickerDaysV37').evaluate(el=>el.getBoundingClientRect().height)-heightBeforeMonth)<=1,'December and January reserve the same calendar height');
 await tr('#bookingPickerDaysV37 > .bella-month-arrows-fixed [data-bella-month-step=previous]').evaluate(el=>el.click());
 await page.evaluate(()=>{state.data.visits=[];window.__calendarTestNowV442='2026-12-09T08:15:00Z';window.customerDesignRefreshCalendarV351();});
 // Re-enter through the actual dock and check an intermediate swipe frame, not only snap endpoints.
 await tr('#bookingDockDogV485').tap();
 await visible('#customerPassportPageV500');
 const passportPage=tr('#customerPassportPageV500'),passportMenu=tr('#bookingDockSettingsV485');
 const originalPassport=await passportPage.elementHandle();
 const passportScroll=await passportPage.evaluate(el=>{el.scrollTop=135;return el.scrollTop;});
 assert(passportScroll>0);
 await passportMenu.tap();
 await visible('#bookingDockMenuV485[open]');
 assert(await originalPassport.evaluate((el,top)=>el===document.getElementById(el.id)&&el.scrollTop===top&&el.inert,passportScroll));
 assert.equal(await tr('#bookingDockDogV485').getAttribute('aria-current'),'page');
 await tr('#bookingDockMenuV485 .booking-dock-close').tap();
 await tr('#bookingDockMenuV485').waitFor({state:'hidden',timeout:4500});
 assert(await passportMenu.evaluate(el=>document.activeElement===el),'closing the overlay restores its trigger focus');
 assert(await originalPassport.evaluate((el,top)=>el===document.getElementById(el.id)&&el.scrollTop===top&&!el.inert,passportScroll));
 await tr('#customerPassportBackV500').tap();
 if(await tr('#bookingPickerV37').evaluate(e=>e.hasAttribute('data-calendar-collapsed-v621')))await tr('#bookingOverviewActionV485').click();
 await visible('#bookingTab [data-bellin-inline] #bookingPickerDaysV37');
 if(dogs===1)await verifyMonthSwipe(page,engine,width);
 const swipeCutout = await tr('#bookingTab [data-bellin-inline] #bookingPickerDaysV37').evaluate(async cal=>{
   const rail=cal.querySelector('.calendar-month-rail-v445');
   const title=rail.querySelector('.calendar-month-v438');
   const shape=cal.querySelector(':scope > .bellin-cutout-shape');
   const icon=cal.querySelector(':scope > .bellin-state-icon');
   const pane=title.closest('[data-month]');
   const arrows=cal.querySelector(':scope > .bella-month-arrows-fixed');
   const previous=rail.style.cssText;
   const scroller=cal.closest('#bellaOverviewScrollV454');
   const oldTop=scroller.scrollTop, oldMonth=rail.scrollLeft;
   scroller.scrollTo({top:scroller.scrollTop+cal.getBoundingClientRect().top-scroller.getBoundingClientRect().top-105,behavior:'instant'});
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const arrowsBefore=arrows.getBoundingClientRect(),calendarBefore=cal.getBoundingClientRect();
   rail.style.scrollSnapType='none';
   rail.scrollLeft=0;
   rail.scrollLeft=Math.round(rail.clientWidth*.17); // Between snap points, independent of heading inset.
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const a=cal.getBoundingClientRect(),r=rail.getBoundingClientRect(),t=title.getBoundingClientRect(),tray=getComputedStyle(cal,'::before');
   const top=title.getBoundingClientRect().top+t.height/2;
   const edgeStyle=getComputedStyle(rail),tile=rail.querySelector('.booking-day-v37 strong');
   const arrowsAfter=arrows.getBoundingClientRect();
   const result={fixedArrows:arrowsBefore.width>=87&&Math.abs(arrowsBefore.left-arrowsAfter.left)<.5&&Math.abs((arrowsBefore.top-calendarBefore.top)-(arrowsAfter.top-a.top))<.5,moved:rail.scrollLeft>20,singlePaint:getComputedStyle(shape).display==='none'&&tray.content!=='none'&&parseFloat(tray.top)>=39,
      masked:edgeStyle.clipPath==='none'&&(edgeStyle.maskImage||edgeStyle.webkitMaskImage||'').includes('linear-gradient')&&rail.hasAttribute('data-bellin-edges-moving'),
      alignedTitle:Math.abs(top-(arrowsAfter.top+arrowsAfter.bottom)/2)<=4,
      edgeClearance:Math.abs(r.left-a.left)<=3&&Math.abs(r.right-a.right)<=3,
      arrowsMasked:!pane.contains(document.elementFromPoint(r.right-45,top)),
      unchangedGlyph:getComputedStyle(title).maskImage==='none'&&getComputedStyle(tile).filter==='none',
      innerGap:parseFloat(getComputedStyle(tile.closest('.calendar-row-v438')).paddingInlineStart)===6&&parseFloat(getComputedStyle(tile.closest('.calendar-row-v438')).paddingInlineEnd)===6,
      noIcon:getComputedStyle(icon).display==='none'};
   // Restore snap and finish the synthetic intermediate gesture before a real click.
   rail.style.cssText=previous;
   rail.scrollTo({left:oldMonth,behavior:'instant'});
   scroller.scrollTo({top:oldTop,behavior:'instant'});
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return {...result,arrowDebug:[arrowsBefore.toJSON(),arrowsAfter.toJSON(),getComputedStyle(arrows).display,arrows.childElementCount,arrows.parentElement.id,{titleMid:top,arrowsMid:(arrowsAfter.top+arrowsAfter.bottom)/2,mask:edgeStyle.maskImage,clip:edgeStyle.clipPath,edgesMoving:rail.hasAttribute('data-bellin-edges-moving')}]};
 });
 const {arrowDebug,...swipeChecks}=swipeCutout;
 assert(Object.values(swipeChecks).every(Boolean),'inline calendar after Passport and during swipe '+JSON.stringify(swipeCutout));
 const fixedArrows=tr('#bookingTab [data-bellin-inline] #bookingPickerDaysV37>.bella-month-arrows-fixed');
 const fixedPrev=fixedArrows.getByRole('button',{name:'Predchádzajúci mesiac'});
 const fixedNext=fixedArrows.getByRole('button',{name:'Nasledujúci mesiac'});
 assert(await fixedPrev.isDisabled());
 await fixedNext.click();
 await page.waitForFunction(()=>{
   const rail=document.querySelector('#bookingTab [data-bellin-inline] .calendar-month-rail-v445');
   const january=rail.querySelector('[data-month="2027-01"]');
   return Math.abs(rail.getBoundingClientRect().left-january.getBoundingClientRect().left)<1;
 });
 assert(await fixedNext.isDisabled());
 const januaryTitle=tr('#bookingTab [data-bellin-inline] [data-month="2027-01"] .calendar-month-v438');
 assert.equal(await januaryTitle.innerText(),'Január 2027');
 assert.equal(await januaryTitle.evaluate(el=>getComputedStyle(el.closest('.calendar-month-rail-v445')).maskImage),'none');
 assert(await januaryTitle.evaluate(title=>{
   const range=document.createRange();range.selectNodeContents(title);
   const name=range.getBoundingClientRect(),arrows=title.closest('#bookingPickerDaysV37').querySelector('.bella-month-arrows-fixed').getBoundingClientRect();
   const y=(name.top+name.bottom)/2;
   return name.right<=arrows.left-1&&[name.left+.5,name.right-.5].every(x=>title.contains(document.elementFromPoint(x,y)));
 }), 'both ends of the settled January title remain visible after returning from Passport');
 const openingNote=tr('#bookingTab [data-bellin-inline] [data-month="2027-01"] .calendar-preview-note-v445');
 assert.equal(await openingNote.innerText(),'Rezervácie budú sprístupnené neskôr.');
 assert(await openingNote.evaluate(note=>{
   const range=document.createRange();range.selectNodeContents(note);
   const rail=note.closest('.calendar-month-rail-v445');
   const [december,january]=[...rail.querySelectorAll('.calendar-month-header-v447')].map(e=>e.getBoundingClientRect());
   const controls=rail.parentElement.querySelector('.bella-month-arrows-fixed').getBoundingClientRect();
   const lines=[...range.getClientRects()];
   return Math.abs(december.height-january.height)<=1&&lines.length>0&&lines.every(line=>
     line.top>=controls.bottom-1&&[line.left+.5,line.right-.5].every(x=>note.contains(document.elementFromPoint(x,(line.top+line.bottom)/2))));
 }),'the complete opening note clears the arrow hit area and calendar rows stay aligned');
 await fixedPrev.click();
 await page.waitForFunction(()=>document.querySelector('#bookingPickerDaysV37 .calendar-month-rail-v445').scrollLeft<2);
 const calendarStateFixture=await page.evaluate(()=>{
   const closed=state.data.availability.days.find(day=>day.date==='2026-12-17');
   const full=state.data.availability.days.find(day=>day.date==='2026-12-18');
   const previous=[closed.bookings_open,full.occupied,full.available];
   closed.bookings_open=false;full.occupied=full.capacity;full.available=0;
   window.customerDesignRefreshCalendarV351();
   return previous;
 });
 for(const [date,tone,copy,bg,ink] of [
   ['2026-12-17','closed','Zatvorené','rgb(238, 237, 240)','rgb(100, 96, 106)'],
   ['2026-12-18','full','Plno','rgb(252, 224, 228)','rgb(143, 35, 53)']
 ]){
   const tile=tr('#bookingTab [data-bellin-inline] [data-date="'+date+'"]');
   assert.equal(await tile.getAttribute('data-bellin-day-tone'),tone);
   assert.equal(await tile.evaluate(el=>getComputedStyle(el,'::after').content.includes('×')),false,'no closed-day cross in Bellin Overview');
   if(tone==='closed')assert.equal(await tile.evaluate(el=>getComputedStyle(el).borderTopStyle),'dashed');
   assert.equal(await tile.locator(':scope > span').innerText(),copy);
   assert.deepEqual(await tile.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el.querySelector(':scope > span')).color]),[bg,ink]);
 }
 await page.evaluate(([open,occupied,available])=>{
   state.data.availability.days.find(day=>day.date==='2026-12-17').bookings_open=open;
   Object.assign(state.data.availability.days.find(day=>day.date==='2026-12-18'),{occupied,available});
   window.customerDesignRefreshCalendarV351();
 },calendarStateFixture);
 const inlineDate=day=>tr('#bookingTab [data-bellin-inline] .booking-day-v37[data-date="2026-12-'+day+'"]');
 await inlineDate('16').evaluate(day=>day.click());
 // The actionable selection tray must remain visible even if WebKit pauses its motion timeline.
 assert(await tr('#bookingSelectionTrayV498').evaluate(el=>!el.hidden&&!el.inert&&Number(getComputedStyle(el).opacity)===1&&el.getBoundingClientRect().bottom<=innerHeight+1&&el.getAnimations().length===0),'selected days appear immediately with no motion-dependent reservation action');
 assert.equal(await page.evaluate(()=>window.__bellaSheetMotion.filter(m=>m.target==='bookingSelectionTrayV498').length),0,'only the functional selection tray bypasses sheet motion');
 await inlineDate('14').click();
 const inlineList=tr('#bookingTab #bookingPickerTaxiByDayV91');
 await visible('#bookingTab [data-bellin-inline] #bookingPickerSubmitV37');
 const inlineGeometry=()=>inlineList.evaluate(list=>{
   const box=list.getBoundingClientRect(),rows=[...list.querySelectorAll('.bella-selected-compact')].map(row=>row.getBoundingClientRect());
   const overview=document.querySelector('#bellaOverviewScrollV454');
   return {top:overview.scrollTop,calendar:document.querySelector('#bookingPickerDaysV37').getBoundingClientRect().top,
     reservations:document.querySelector('#designNearest').getBoundingClientRect().top,height:box.height,scroll:list.scrollTop,
     visible:rows.map(rect=>rect.top>=box.top-1&&rect.bottom<=box.bottom+1)};
 });
 await page.evaluate(()=>{document.querySelector('#bellaOverviewScrollV454').scrollTop=72;});
 const beforeThird=await inlineGeometry();
 await inlineDate('18').evaluate(date=>date.click());
 const dateOrder=()=>inlineList.locator('time').evaluateAll(times=>times.map(time=>time.dateTime));
 assert.deepEqual(await dateOrder(),['2026-12-18','2026-12-14','2026-12-16']);
 const afterThird=await inlineGeometry();
 for(const key of ['top','calendar','reservations'])assert(Math.abs(afterThird[key]-beforeThird[key])<=1,JSON.stringify({key,beforeThird,afterThird}));
 assert.deepEqual(afterThird.visible,[true,true,true],'three complete rows fit initially: '+JSON.stringify(afterThird));
 assert(afterThird.height>=beforeThird.height,'tray grows only to the third row');
 if(engine===webkit){
   // A viewport-fixed tray inside a translated picker was clipped by the
   // Overview scrollport even with non-zero geometry and visible:true.
   const trayHitState=()=>inlineList.evaluate(list=>{
     const overview=document.querySelector('#bellaOverviewScrollV454'),picker=document.querySelector('#bookingPickerV37'),sheet=list.closest('#bookingSelectionTrayV498');
     const hit=node=>{
       const r=node.getBoundingClientRect();
       return r.width>0&&r.height>0&&node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
     };
     return {bottom:sheet.getBoundingClientRect().bottom,viewport:innerHeight,
       pickerTranslate:getComputedStyle(picker).translate,position:getComputedStyle(sheet).position,
       hits:[...list.querySelectorAll('.bella-selected-compact'),sheet.querySelector('#bookingPickerSubmitV37')].map(hit),
       dockHidden:getComputedStyle(document.querySelector('.bottom-nav')).visibility==='hidden',
       separated:overview.getBoundingClientRect().bottom<=sheet.getBoundingClientRect().top+2};
   });
   try{
     for(const [phase,offset] of [['rubber-drag-v468','26px'],['rubber-return-v468','0px']]){
       await page.evaluate(([phase,offset])=>{
         const overview=document.querySelector('#bellaOverviewScrollV454');
         overview.classList.remove('rubber-drag-v468','rubber-return-v468');
         overview.classList.add(phase);
         overview.style.setProperty('--overview-rubber-y-v468',offset);
       },[phase,offset]);
       const actual=await trayHitState();
       assert.equal(actual.pickerTranslate,'none','fixed sheet ancestor must not be transformed during '+phase);
       assert(actual.position==='fixed'&&Math.abs(actual.bottom-actual.viewport)<=4&&actual.dockHidden&&actual.separated,
         'selected days stays anchored to the viewport during '+phase+': '+JSON.stringify(actual));
       assert.deepEqual(actual.hits,[true,true,true,true],'all three row centers and the real swipe CTA must hit the sheet during '+phase+': '+JSON.stringify(actual));
     }
   }finally{
     await page.evaluate(()=>{
       const overview=document.querySelector('#bellaOverviewScrollV454');
       overview.classList.remove('rubber-drag-v468','rubber-return-v468');overview.style.removeProperty('--overview-rubber-y-v468');
     });
   }
 }
 await inlineDate('17').evaluate(date=>date.click());
 assert.deepEqual(await dateOrder(),['2026-12-17','2026-12-18','2026-12-14','2026-12-16']);
 const fourth=await inlineGeometry();
 assert.deepEqual(fourth.visible,[true,true,true,false],'only first three of four days visible initially');
 await inlineList.evaluate(list=>list.scrollTop=list.scrollHeight);
 const fourthScrolled=await inlineGeometry();
 assert(fourthScrolled.scroll>0&&fourthScrolled.visible[3]&&fourthScrolled.top===fourth.top,'fourth day accessible by scrolling only the list');
 await inlineList.locator('[data-bella-remove-day="2026-12-17"]').click();
 assert.deepEqual(await dateOrder(),['2026-12-18','2026-12-14','2026-12-16']);

 const beforeRemove=await page.evaluate(()=>JSON.stringify([state.data.requests,state.data.reservations]));
 await inlineList.locator('[data-bella-remove-day="2026-12-16"]').click();
 assert.deepEqual(await dateOrder(),['2026-12-18','2026-12-14']);
 assert.equal(await page.evaluate(()=>JSON.stringify([state.data.requests,state.data.reservations])),beforeRemove);
 await inlineDate('16').evaluate(date=>date.click());
 assert.deepEqual(await dateOrder(),['2026-12-16','2026-12-18','2026-12-14']);
 const reselected=await inlineGeometry();
 assert(reselected.scroll===0&&reselected.visible[0]&&reselected.top===afterThird.top,'reselecting a day makes it visible at the top');
 if(process.env.CAR_PROOF)await tr('#bookingSelectionTrayV498').screenshot({path:process.env.CAR_PROOF+'/selected-days-'+engine.name()+'-'+dogs+'-'+width+'.png'});
 const taxiFor=date=>inlineList.locator('[data-taxi-toggle="'+date+'"]');
 await taxiFor('2026-12-14').evaluate(button=>button.click());
 const earlierTransport=inlineList.locator('[data-taxi-date="2026-12-14"][data-taxi-dog="1"][data-taxi-mode=pickup]');
 await earlierTransport.evaluate(button=>button.click());
 assert.equal(await earlierTransport.getAttribute('aria-pressed'),'true');
 assert.equal(await taxiFor('2026-12-16').getAttribute('aria-pressed'),'false','transport stays attached to the earlier date');
 assert.deepEqual(await dateOrder(),['2026-12-16','2026-12-18','2026-12-14']);
 const trayAtDock=await inlineList.evaluate(n=>{
   const sheet=n.closest('#bookingSelectionTrayV498'),box=sheet.getBoundingClientRect(),dock=document.querySelector('.bottom-nav').getBoundingClientRect();
   const swipe=sheet.querySelector('#bookingPickerSubmitV37').getBoundingClientRect();
   return {bottom:box.bottom,top:box.top,dockHidden:getComputedStyle(document.querySelector('.bottom-nav')).visibility==='hidden',position:getComputedStyle(sheet).position,swipe:swipe.top,rows:n.getBoundingClientRect().bottom,viewport:innerHeight};
 });
 assert(await inlineList.evaluate(n=>document.querySelector('#bellaOverviewScrollV454').getBoundingClientRect().bottom<=n.closest('#bookingSelectionTrayV498').getBoundingClientRect().top+2),'selection tray reserves a separate scroll viewport');
 assert(trayAtDock.position==='fixed'&&trayAtDock.top>=0&&trayAtDock.dockHidden&&Math.abs(trayAtDock.viewport-trayAtDock.bottom)<=4&&trayAtDock.swipe>=trayAtDock.rows-1,
   'selection replaces dock with swipe below rows: '+JSON.stringify(trayAtDock));
 assert(await tr('#bookingPickerDaysV37[data-bellin-section=calendar]').evaluate(cal=>{
   const shape=cal.querySelector(':scope > .bellin-cutout-shape path'),icon=cal.querySelector(':scope > .bellin-state-icon');
   return shape&&icon&&getComputedStyle(shape.parentElement).display==='none'&&getComputedStyle(cal,'::before').content!=='none'&&icon.getBoundingClientRect().width===0;
 }),'selecting days preserves the glass grid without reintroducing a contour or icon');
 assert.equal(await tr('.bellin-selection-close').count(),0);
 const swipeMargins=await tr('#bookingPickerSubmitV37').evaluate(el=>{
   const bar=el.getBoundingClientRect(),tray=el.parentElement.getBoundingClientRect(),list=document.querySelector('#bookingPickerTaxiByDayV91 .bella-selected-compact').getBoundingClientRect();
   return [bar.left-tray.left,tray.right-bar.right,list.left-tray.left,tray.right-list.right];
 });
 assert(swipeMargins.every(m=>Math.abs(m-16)<=1),'centered list and swipe with 8px extra on each side '+JSON.stringify(swipeMargins));
 if(dogs===1){
   await page.evaluate(()=>{
     window.__draftAllocationFixture=[state.data.passes,state.data.requests,state.data.reservations];
     state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:9,total_entries:10,valid_from:'2026-11-03',valid_until:'2026-12-23'}];
     state.data.requests=[];state.data.reservations=[];window.customerDesignRefreshCalendarV351();
   });
   const draftPass=day=>inlineList.locator('.bella-selected-compact').filter({has:page.locator('[data-bella-remove-day="'+day+'"]')}).locator('.bella-selected-pass');
   assert.match(await draftPass('2026-12-14').innerText(),/Vstup 10 z 10/);
   assert.match(await draftPass('2026-12-16').innerText(),/Jednorazový vstup/);
   await page.evaluate(()=>{
     [state.data.passes,state.data.requests,state.data.reservations]=window.__draftAllocationFixture;
     delete window.__draftAllocationFixture;window.customerDesignRefreshCalendarV351();
   });
 }
 const remaining=await dateOrder();
 for(const day of remaining.slice(0,-1))await inlineList.locator('[data-bella-remove-day="'+day+'"]').click();
 await inlineList.locator('[data-bella-remove-day="'+remaining[remaining.length-1]+'"]').evaluate(button=>button.click());
 assert(await tr('#bookingSelectionTrayV498').evaluate(el=>el.hidden&&!el.inert&&el.getAnimations().length===0),'last removed day immediately closes the selection tray and restores the dock');
 assert.equal(await page.evaluate(()=>window.__bellaSheetMotion.filter(m=>m.target==='bookingSelectionTrayV498').length),0,'selection tray close does not depend on animation completion');
 await tr('#bookingSelectionTrayV498').waitFor({state:'hidden',timeout:4500});
 await inlineDate('28').evaluate(date=>date.click());
 await visible('#passRenewalModalV38[data-bellin-draft-renewal]');
 assert.match(await tr('#passRenewalDayV38').innerText(),/nebude platiť.*jednorazový vstup/);
 assert(await tr('#passRenewalModalV38').evaluate(m=>{
   const bubble=m.querySelector('.bellin-renewal-bubble'),h=m.querySelector('h2'),
     n=m.querySelector('#passRenewalLaterV38'),yes=m.querySelector('#passRenewalRequestV38');
   const a=n.getBoundingClientRect(),b=yes.getBoundingClientRect();
   const card=m.querySelector('.legal-card'),close=m.querySelector('#passRenewalCloseV38'),r=card.getBoundingClientRect(),x=close.getBoundingClientRect();return m.getAttribute('aria-labelledby')===h.id&&h.innerText==='Obnova permanentky'&&h.scrollWidth<=h.clientWidth+1&&
     bubble.contains(m.querySelector('.pass-renewal-validity-v38'))&&bubble.contains(n)&&bubble.contains(yes)&&
     getComputedStyle(card).backgroundColor!=='rgba(0, 0, 0, 0)'&&x.width>=44&&x.height>=44&&x.right<=r.right&&x.top>=r.top&&
     getComputedStyle(m.querySelector('.pass-interest-disclaimer-v44')).display!=='none'&&getComputedStyle(bubble,'::before').content==='none'&&
     a.right<b.left&&Math.abs(a.top-b.top)<1&&Math.abs((b.width/a.width)-7/3)<=.15&&
     a.height>=44&&b.height>=44&&yes.scrollWidth<=yes.clientWidth+1&&getComputedStyle(n).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(n).borderTopWidth==='0px'&&yes.textContent==='Mám záujem';
 }),'the portrait bubble owns the copy and the same-row actions fit without losing an accessible title');
 assert(await tr('#passRenewalLaterV38').evaluate(el=>el===document.activeElement));
 await tr('#passRenewalModalV38').getByRole('button',{name:'Neskôr'}).click();
 await inlineDate('29').evaluate(date=>date.click());
 assert.deepEqual(await dateOrder(),['2026-12-29','2026-12-28']);
 assert.match(await inlineList.innerText(),/Jednorazový vstup/);
 assert(await tr('#passRenewalModalV38').isHidden(),'23 December expiry offers renewal once for the 28/29 draft');
 await page.evaluate(()=>{void window.showPostBookingPassChoicesV281([{dogId:1,passId:81,date:'2026-12-18',reason:'last',total:10}]);});
 assert(await tr('#passRenewalModalV38').isHidden(),'unverified direct invocation without a committed final reservation stays silent');
 await page.evaluate(()=>{void window.showPostBookingPassChoicesV281([{dogId:1,date:'2026-12-29',reason:'expiry',total:10}]);});
 await visible('#passRenewalModalV38[data-bellin-draft-renewal]');
 assert.match(await tr('#passRenewalModalV38 .bellin-renewal-bubble').innerText(),/už permanentka nebude platiť, pretože jej skončila platnosť\. Ide preto o jednorazový vstup\..*Ak vyberiete Neskôr, vybraný termín zostane jednorazovým vstupom/s);
 const renewLater=tr('#passRenewalLaterV38'),renewYes=tr('#passRenewalRequestV38');
 assert(await renewLater.evaluate(el=>document.activeElement===el));
 await page.keyboard.press('Shift+Tab');
 assert(await tr('#passRenewalCloseV38').evaluate(el=>document.activeElement===el));
 await page.keyboard.press('Shift+Tab');
 assert(await renewYes.evaluate(el=>document.activeElement===el));
 await page.keyboard.press('Tab');
 assert(await tr('#passRenewalCloseV38').evaluate(el=>document.activeElement===el));
 await page.keyboard.press('Tab');
 assert(await renewLater.evaluate(el=>document.activeElement===el));
 const beforeLastLater=await page.evaluate(()=>JSON.stringify([state.data.requests,state.data.reservations,state.data.pass_requests]));
 await renewLater.click();
 await tr('#passRenewalModalV38').waitFor({state:'hidden',timeout:4500});
 assert.equal(await page.evaluate(()=>JSON.stringify([state.data.requests,state.data.reservations,state.data.pass_requests])),beforeLastLater);

 assert.equal(await tr('#bellinDraftPassOffer').count(),0);
 for(const day of await dateOrder())await inlineList.locator('[data-bella-remove-day="'+day+'"]').click();
 if(await tr('#bellaAriaDock .bella-aria-close').isVisible())await tr('#bellaAriaDock .bella-aria-close').click();
 await tr('#bellaReservationsDock').evaluate(button=>button.click());
 await visible('#bellaBookingsDog');
 await visible('#bellaBookingsDog + #bellaBookingsFriends');
 assert.doesNotMatch(await tr('#designNearest').innerText(),/Čaká sa/);
 assert.match(await tr('#designNearest').innerText(),/Čaká na schválenie/);
 assert.match(await tr('#designNearest > #bookingOverviewActionV485').innerText(),/Pridať rezerváciu/);
 assert(await tr('#designNearest > #bookingOverviewActionV485').evaluate(b=>{const p=b.parentElement,css=getComputedStyle(p),inner=p.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);return Math.abs(b.getBoundingClientRect().width/inner-.8)<.025}),'centered 80% add-reservation action');
 assert(await tr('#designNearest > #bookingOverviewActionV485').evaluate(el=>el.parentElement.querySelector('.design-overview-carousel').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING),'archive CTA remains after its carousel even with the decorative icon');

 const archivedPending=tr('#designNearest [data-status=pending]');
 assert.equal(await archivedPending.getByText('Čaká na schválenie',{exact:true}).count(),1);
 assert.equal(await archivedPending.locator('.design-visit-entries').innerText(),'');
 assert.equal(await archivedPending.locator('.bella-booking-actions button').count(),1);
 assert.equal((await archivedPending.locator('[data-bella-action=cancel]').innerText()).trim().replace(/\s+/g,' '),'× Storno');
 assert.equal(await archivedPending.locator('[data-bella-action=taxi],.bella-booking-action-note').count(),0);
 const archivedApproved=tr('#designNearest [data-status=approved]');
 assert.equal(await archivedApproved.locator('.design-nearest-head .design-visit-edit').isVisible(),false);
 assert.equal(await archivedApproved.locator('.bella-booking-actions button').count(),2);
 assert.equal(await archivedApproved.locator('[data-bella-action=taxi]').getAttribute('aria-label'),'Pridať odvoz');
 assert.equal(await archivedApproved.getByRole('button',{name:'Zrušiť rezerváciu',exact:true}).count(),1);
 const heights=await tr('#designNearest .bella-booking-actions button').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().height));
 assert(heights.every(height=>height>=44),JSON.stringify(heights));
 for(const [mode,label] of [['dropoff','S odvozom zo škôlky'],['pickup_dropoff','S odvozom do/zo škôlky'],['pickup','S odvozom do škôlky']]){
   await page.evaluate(mode=>{state.data.requests[0].taxi_mode=state.data.reservations[0].taxi_mode=mode;renderAll();},mode);
   const item=archivedApproved.locator('.bella-booking-directions');
   assert.equal((await item.locator('span').innerText()).trim(),dogs===2?'Bella · '+label:label);
   assert(await item.evaluate(el=>el.parentElement.classList.contains('design-nearest-head')));
   assert.equal(await item.locator('svg.bella-taxi-icon path').count(),1,'approved direction detail keeps its car icon');
   assert.equal(await archivedApproved.locator('[data-bella-action=taxi]').getAttribute('aria-label'),'Upraviť odvoz');
 }
 await page.evaluate(()=>{state.data.requests[0].taxi_mode=state.data.reservations[0].taxi_mode='none';renderAll();});
 assert(!/Bez odvozu/.test(await tr('#designNearest').innerText()));
 await cutout('#designNearest [data-status=approved]','valid','end');
 await cutout('#designNearest [data-status=pending]','pending','end');
 const shownColors=await tr('#designNearest :is([data-status=approved],[data-status=pending])[data-bella-card] > .bellin-cutout-shape path').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).fill));
 assert.deepEqual(shownColors,['rgb(237, 247, 239)','rgb(255, 241, 229)']);
 assert.equal(await tr('#designNearest [data-status=approved] .bellin-state-icon').getAttribute('aria-label'),'Potvrdená rezervácia');
 assert.equal(await tr('#designNearest [data-status=pending] .bellin-state-icon').getAttribute('aria-hidden'),'true');
 const actionFace=await tr('#designNearest [data-status=approved] .bella-booking-actions button').evaluateAll(nodes=>nodes.map(el=>[getComputedStyle(el).color,getComputedStyle(el,'::before').borderTopColor,getComputedStyle(el,'::before').top]));
 assert.deepEqual(actionFace,[['rgb(121, 83, 0)','rgb(184, 129, 6)','5px'],['rgb(166, 37, 58)','rgb(196, 81, 98)','5px']]);
 if(dogs===1){
   const image=await tr('#bellaBookingsDog .bella-compact-photo').boundingBox();
   assert(image.width>=38&&Math.abs(image.width-image.height)<=1,'reservation photo is a larger square on narrow screens');
 }
 assert.equal(await tr('#bellaBookingsDog .bella-all-vaccines-valid').innerText(),'Všetky očkovania platné');
 assert.equal(await tr('#bellaBookingsDog .passport-overview-status').count(),0);
 await page.evaluate(()=>{state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies').valid_until=vaccineDateAddV470(bratislavaToday(),7);renderAll();});
 assert.equal(await tr('#bellaBookingsDog .passport-overview-status').count(),3);
 assert.equal(await tr('#bellaBookingsDog .passport-overview-status[data-status=expired]').count(),1);
 await page.evaluate(()=>{state.data.vaccinations.push({dog_id:1,vaccination_type:'lepto_l4',valid_until:vaccineDateAddV470(bratislavaToday(),14)});renderAll();});
 const compact=tr('#bellaBookingsDog .bella-compact-vaccines');
 await compact.locator('[data-vaccine=lepto_l4]').waitFor({timeout:4500});
 assert.deepEqual(await compact.locator('[data-vaccine]').evaluateAll(nodes=>nodes.map(el=>[el.dataset.vaccine,el.dataset.status])),
   [['rabies','expired'],['infectious','valid'],['lepto_l4','soon'],['kennel_cough','valid']]);
 assert(await compact.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1)));
 await page.evaluate(()=>{state.data.vaccinations.pop();renderAll();});
 await page.evaluate(()=>{state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies').valid_until='2099-12-31';renderAll();});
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
 assert(await tr('#customerDesignModal [data-cancel-reason]').evaluateAll(([first,a,b])=>{
   const style=getComputedStyle(first),[one,two,three]=[first,a,b].map(el=>el.getBoundingClientRect());
   return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.borderTopWidth==='0px'&&one.bottom<=two.top&&two.top===three.top&&two.right<=three.left&&document.elementFromPoint(one.x+10,one.y+12)===first;
 }));
 await modalProof('zrusit-rezervaciu');
 await tr('#customerDesignModal .design-modal-close').click();
 assert.deepEqual(await page.evaluate(()=>window.__previewActions.map(a=>[a[0],!!(a[1]||a[2])])),[['taxi',true],['cancel',true]]);
 await page.evaluate(two=>{
   if(two)Object.assign(state.data.passes[0],{is_shared:true,dog_ids:[1,2],used_entries:0});
   for(const row of [...state.data.requests,...state.data.reservations])row.entry_type='single';
 },dogs===2);
 await tr('#designNearest #bookingOverviewActionV485').click();
 await visible('#bookingPickerV37 .booking-day-v37:visible');
 // The separate calendar remains reachable through the existing dock entry.
 await page.evaluate(()=>window.openBookingPickerV37());
 await visible('#bellaCalendarDogs');
 assert.equal(await tr('#bellaCalendarDogs .bella-all-vaccines-valid').innerText(),'Všetky očkovania platné');
 assert.equal(await tr('#bellaCalendarDogs .passport-overview-status').count(),0);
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
 const monthAligned=async name=>rail.evaluate((el,name)=>{
   const area=el.getBoundingClientRect(),pane=el.querySelector('[data-month="'+name+'"]');
   const box=pane.getBoundingClientRect();
   const visible=[...el.querySelectorAll(':scope > [data-month]')].filter(p=>{
     const x=p.getBoundingClientRect();return Math.min(x.right,area.right)-Math.max(x.left,area.left)>2;
   });
   return Math.abs(box.left-area.left)<2&&Math.abs(box.right-area.right)<2&&visible.length===1;
 },name);
 assert(await monthAligned('2027-01'),'January fills the rail without a second month or clipped edge');

 assert.equal(await month('2027-01','next').isDisabled(),true);
 await month('2027-01','previous').click();
 await page.waitForFunction(()=>document.querySelector('#bookingPickerDaysV37 .calendar-month-rail-v445').scrollLeft<2);
 assert(await monthAligned('2026-12'),'return to December realigns the whole month');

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
 assert.match(await selected.locator('.bella-selected-pass').innerText(),/Jednorazový vstup/);
 const interest=tr('#passRenewalModalV38');
 assert(await interest.isHidden(),'a refresh without a day selection does not open a modal');
 const requestCount=()=>page.evaluate(()=>window.__calls.filter(url=>url.includes('portal_request_pass')).length);
 const beforeOffer=await requestCount();
 const reselect=async()=>{await nextDate.evaluate(e=>{e.click();});await nextDate.evaluate(e=>{e.click();});};
 await page.evaluate(()=>{state.data.pass_requests=[{id:555,dog_id:1,dog_ids:state.data.dogs.map(d=>d.id),status:'pending'}];window.customerDesignRefreshCalendarV351();});
 await reselect();
 assert(await interest.isHidden(),'active interest suppresses duplicate offer');
 await page.evaluate(()=>{state.data.pass_requests=[];state.data.passes.push({...state.data.passes[0],id:99,valid_until:'2027-01-31'});window.customerDesignRefreshCalendarV351();});
 await reselect();
 assert(await interest.isHidden(),'another pass covers the selected date');
 await page.evaluate(()=>{state.data.passes=state.data.passes.filter(p=>p.id!==99);window.customerDesignRefreshCalendarV351();});
 await reselect();
 await interest.waitFor({state:'visible'});
 assert.match(await interest.innerText(),/nebude platiť/);
 await interest.getByRole('button',{name:'Neskôr'}).click();
 assert(await interest.isHidden());
 assert.equal(await requestCount(),beforeOffer,'select, render, open and dismiss never write interest');
 await page.evaluate(()=>{state.data.passes[0].valid_until='2026-12-23';window.customerDesignRefreshCalendarV351();});
 assert.equal(await tr('#bookingPickerTaxiByDayV91 [data-taxi-none]').count(),0);
 assert.equal(await tr('#bookingPickerTaxiByDayV91 [data-taxi-mode]').count(),0);
 await firstTaxi.click();
 assert.equal(await firstTaxi.getAttribute('aria-expanded'),'true');
 const choices=tr('#bookingPickerTaxiByDayV91 .bella-selected-directions .taxi-dog-v459').first().locator('[data-taxi-mode]');
 assert.deepEqual((await choices.allTextContents()),['Do škôlky','Do/zo škôlky','Zo škôlky']);
 assert.equal(await firstTaxi.evaluate(el=>getComputedStyle(el,'::before').backgroundColor),'rgb(255, 207, 71)');
 await choices.first().click();
 assert.equal(await choices.first().getAttribute('aria-pressed'),'true');
 await choices.first().click();
 assert.equal(await choices.first().getAttribute('aria-pressed'),'false');
 await tr('#bookingPickerCloseV37').click();
 await tr('#bookingPickerV37[data-bellin-inline]').waitFor({state:'attached'});
 if(await tr('#bookingPickerV37').evaluate(e=>e.hasAttribute('data-calendar-collapsed-v621')))await tr('#bookingOverviewActionV485').click();
 await visible('#bookingPickerV37[data-bellin-inline]');
 assert.equal(await tr('#navBooking').getAttribute('aria-current'),'page');
 await tr('#bellaReservationsDock').evaluate(button=>button.click());
 await visible('#bellaBookingsDog');
 await visible('#bellaBookingsDog + #bellaBookingsFriends');
 assert.equal(await tr('#bellaCalendarDock').getAttribute('aria-current'),null);
 assert.equal(await tr('#bellaReservationsDock').getAttribute('aria-current'),'page');
 await tr('#bookingDockSettingsV485').click();
 await visible('#bookingDockMenuV485[data-bella-menu]');
 let menu=tr('#bookingDockMenuV485');
 const dockTop=await tr('.bottom-nav').evaluate(el=>el.getBoundingClientRect().top);
 assert(await page.evaluate(()=>!document.dispatchEvent(new Event('chvo-native-back',{cancelable:true}))));
 await menu.waitFor({state:'hidden',timeout:3000});
 assert.equal(await tr('.bottom-nav').evaluate(el=>el.getBoundingClientRect().top),dockTop);
 await page.emulateMedia({reducedMotion:'reduce'});
 await tr('#bookingDockSettingsV485').click();
 await visible('#bookingDockMenuV485[data-bella-menu]');
 assert(await menu.evaluate(el=>el.getAnimations().length===0));
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const name of ['Žiacka knižka','Podmienky škôlky','E-shop','Nastavenia aplikácie','Odhlásiť sa'])assert((await menu.innerText()).includes(name));
 assert.equal(await tr('#bookingDockMenuV485 .bella-menu-social a').count(),2);
 assert.equal(await menu.locator('.booking-dock-card > .booking-dock-row,.booking-dock-card > details > summary').evaluateAll(rows=>rows.map(r=>r.querySelector('span').textContent).join('|')),'Moje údaje|Žiacka knižka|Podmienky škôlky|E-shop|Kontakt|Nastavenia aplikácie|Odhlásiť sa');
 const shop=new URL(await menu.getByRole('link',{name:/E-shop/}).getAttribute('href'));
 assert.equal(shop.origin+shop.pathname,'https://chvostikovo.sk/produkty/');
 assert.deepEqual(Object.fromEntries(shop.searchParams),{utm_source:'chvostikovo_app',utm_medium:'referral',utm_campaign:'eshop',utm_content:'menu'});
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
 const prefs=menu.locator('.booking-dock-app-settings:has([data-dock-action=appSettings])');
 for(const label of ['Upozornenia','Jazyk','Vzhľad','Súkromie'])assert((await prefs.innerText()).includes(label),label);
 assert.equal(await prefs.locator('.bella-menu-social,.booking-dock-footer').count(),0);
 assert(await menu.locator('[data-dock-action=menuLogout]').evaluate(el=>el.nextElementSibling?.matches('.bella-menu-social')&&el.nextElementSibling.nextElementSibling?.matches('.booking-dock-footer')));
 for(const label of ['Facebook','Instagram','Zákaznícka appka'])assert((await menu.innerText()).includes(label),label);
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
 assert(await menu.locator('.booking-dock-app-settings[open]').evaluate(row=>row.scrollWidth<=row.clientWidth+1&&[...row.querySelectorAll('.booking-dock-theme-choices button,.customer-menu-locale-buttons button')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.offsetHeight>=44)));
 for(const name of ['Report card','Daycare terms','App settings','Privacy','Customer app'])assert((await menu.innerText()).includes(name),name);
 assert.equal(await archivedPending.locator('.bella-booking-status').innerText(),'Awaiting approval');
 await slovakChoice.press('Enter');
 await page.waitForFunction(()=>document.documentElement.lang==='sk');
 assert.equal(await slovakChoice.getAttribute('aria-pressed'),'true');
 await menu.locator('[data-dock-action=appSettings]').click();
 assert.equal(await tr('#navBooking').isVisible(),false,'approved menu overlay hides the bottom dock');
 await menu.locator('.booking-dock-close').click();await menu.waitFor({state:'hidden',timeout:4500});
 assert(await tr('#bookingDockSettingsV485').evaluate(el=>document.activeElement===el),'menu close restores its trigger before navigating');
 await tr('#navBooking').click();
 await page.evaluate(()=>{
   state.data.messages=[{id:907,sender_role:'staff',body:'Syntetická správa',created_at:new Date().toISOString()}];
   updateUnread();
 });
 assert.equal(await tr('#bellaOverviewMessages i').innerText(),'1');
 assert.match(await tr('#bellaOverviewMessages').getAttribute('aria-label'),/1 neprečítaných/);
 const activeTone=id=>tr(id).evaluate(el=>{
   const style=getComputedStyle(el);
   return [style.backgroundColor,style.color];
 });
 const activeDock=()=>tr('.bottom-nav [aria-current=page]').evaluateAll(nodes=>nodes.map(node=>node.id));
 const savedTheme=await tr('html').getAttribute('data-customer-theme');
 for(const theme of ['light','dark']){
   await page.evaluate(theme=>document.documentElement.dataset.customerTheme=theme,theme);
   const overviewTone=await activeTone('#navBooking');
   assert.deepEqual(await activeDock(),['navBooking']);
   await tr('#customerMessagesV363').click();
   await visible('#supportChatModalV52');
   assert.deepEqual(await activeTone('#customerMessagesV363'),overviewTone,theme+' active dock colour');
   assert.deepEqual(await activeDock(),['customerMessagesV363']);
   assert(await tr('.bottom-nav').isHidden());
   await tr('#supportChatCloseV52').click();
   await tr('#supportChatModalV52').waitFor({state:'hidden',timeout:4500});
   assert(await tr('.bottom-nav').isVisible());
   assert.deepEqual(await activeDock(),['navBooking']);
 }
 await page.evaluate(theme=>theme===null?document.documentElement.removeAttribute('data-customer-theme'):document.documentElement.dataset.customerTheme=theme,savedTheme);
 await tr('#customerMessagesV363').click();
 await visible('#supportChatModalV52');
 await page.evaluate(()=>{
   state.data.monthly_totals=[{dog_id:1,month:'2026-01-01',visits:2},{dog_id:1,month:'2026-02-01',visits:0},{dog_id:1,month:'2026-10-01',visits:7},{dog_id:1,month:'2026-11-01',visits:5},{dog_id:1,month:'2026-12-01',visits:3},{dog_id:2,month:'2026-05-01',visits:83},{dog_id:1,month:'2025-11-01',visits:99}];
   state.data.visits=[{id:511,dog_id:1,visit_date:'2026-09-10'},{id:512,dog_id:1,visit_date:'2026-09-10'},{id:513,dog_id:1,visit_date:'2026-11-10'}];
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 await tr("#supportChatCloseV52").click();
 await tr("#supportChatModalV52").waitFor({state:"hidden",timeout:4500});
 await tr('#bookingDockDogV485').click();
 await visible('#customerPassportPageV500');
 const passportCaptions=await page.evaluate(()=>{
  const html=document.documentElement,previous=html.dataset.customerTheme;
  const result={};for(const theme of ['light','dark']){html.dataset.customerTheme=theme;result[theme]=[...document.querySelectorAll('#customerPassportV500 :is(.passport-heading h3,.passport-details-heading h3)')].map(e=>{const c=getComputedStyle(e);return [c.color,c.fontSize,c.fontWeight,c.textTransform,e.closest('.passport-details-heading')!==null];});}
  if(previous===undefined)delete html.dataset.customerTheme;else html.dataset.customerTheme=previous;return result;
 });
 assert(passportCaptions.light.length>=1,'real passport section captions exist');
 assert(passportCaptions.light.every(c=>c[0]==='rgb(103, 99, 107)'&&c[1]==='13px'&&c[2]===(c[4]?'850':'750')&&c[3]==='uppercase'),'approved lighter captions, light mode');
 assert(passportCaptions.dark.every(c=>c[0]==='rgb(188, 183, 194)'&&c[1]==='13px'&&c[2]===(c[4]?'850':'750')&&c[3]==='uppercase'),'approved lighter captions, dark mode');
 assert.equal(await tr('.customer-winter-lights-v479:visible').count(),0,'Bellin Passport has no winter light strand behind the panel');
 const sections=tr('.bella-passport-sections button');
 assert.deepEqual(await sections.allTextContents(),['Psík','Očkovania','Veterinár','Návštevy']);
 const sectionOrder=()=>tr('#customerPassportV500').evaluate(root=>[...root.children].map(node=>node.id||node.className));
 const initialOrder=await sectionOrder();
 const checkManualSection=async(id,index)=>{
   await sections.nth(index).click();
   const ids=['passportDogDetails','passportOwnerDetails','customerPassportVaccinesV501','passportVet','passportVisitsV503'];
   for(const name of ids)assert.equal(await tr('#'+name).isVisible(),name===id,name);
   assert.equal(await tr('.bella-passport-sections [aria-pressed=true]').count(),1);
   await page.evaluate(()=>$('customerPassportPageV500').scrollTop=$('customerPassportPageV500').scrollHeight);
   assert.equal(await sections.nth(index).getAttribute('aria-pressed'),'true');
   assert.deepEqual(await sectionOrder(),initialOrder,'tabs never reorder or remount sections');
 };
 await checkManualSection('customerPassportVaccinesV501',1);
 for(const theme of ['light','dark']){
   assert(await tr('#customerPassportVaccinesV501').evaluate((e,t)=>{
     const html=document.documentElement,previous=html.dataset.customerTheme;
     try{html.dataset.customerTheme=t;const s=getComputedStyle(e);return s.backgroundImage==='none'&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.boxShadow==='none';}
     finally{if(previous===undefined)delete html.dataset.customerTheme;else html.dataset.customerTheme=previous;}
   },theme),theme+' health section has no enclosing surface');
 }
 const chatOrigin=await page.evaluateHandle(()=>document.getElementById('customerPassportPageV500'));
 const originalScroll=await chatOrigin.evaluate(e=>e.scrollTop);
 for(const useBack of [false,true]){
   if(useBack)await page.evaluate(()=>switchTab('messages'));else await tr('#customerMessagesV363').click();
   await visible('#supportChatModalV52');
   assert(await chatOrigin.evaluate(e=>e.isConnected&&e.inert&&document.getElementById('appView').inert));
   assert.deepEqual(await activeDock(),['customerMessagesV363']);
   await page.evaluate(()=>{switchTab('messages');dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
   if(useBack)await page.evaluate(()=>document.dispatchEvent(new Event('chvo-native-back',{cancelable:true})));else await tr('#supportChatCloseV52').click();
   await tr('#supportChatModalV52').waitFor({state:'hidden',timeout:4500});
   assert(await chatOrigin.evaluate((e,top)=>e.isConnected&&!e.inert&&e.scrollTop===top&&document.getElementById('appView').inert,originalScroll));
   assert.deepEqual(await activeDock(),['bookingDockDogV485']);
   assert.equal(await sections.nth(1).getAttribute('aria-pressed'),'true');
 }
 await chatOrigin.dispose();
 await checkManualSection('passportVet',2);await checkManualSection('passportVisitsV503',3);
 await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 assert.equal(await sections.nth(3).getAttribute('aria-pressed'),'true');
 await page.evaluate(()=>$('customerPassportPageV500').scrollTo({top:0,behavior:'instant'}));
 assert.equal(await sections.nth(3).getAttribute('aria-pressed'),'true');await sections.first().click();
 await page.evaluate(()=>document.fonts.ready);
 const top=(await tr('#passportDogDetails').boundingBox()).y;
 const passportGeometry=()=>tr('#passportDogDetails').evaluate(form=>[...form.querySelectorAll('.passport-details-heading h3,.passport-photo,[data-passport-dog-fields] dl>div,[data-passport-dog-fields] dt,[data-passport-dog-fields] dd')].map(e=>{
   const r=e.getBoundingClientRect();const css=getComputedStyle(e);
   return [[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10),css.fontSize,css.fontWeight,css.lineHeight];
 }));
 const passportReadBounds=await passportGeometry();
 const dogFormScroll=()=>tr('#customerPassportPageV500').evaluate(el=>el.scrollTop);
 const previousScroll=await dogFormScroll();
 await tr('[data-passport-action=details]').click();
 assert.equal(await dogFormScroll(),previousScroll);
 assert.equal(await tr('#passportDogDetails :is(input,textarea,select):focus').count(),0);
 assert.deepEqual(await passportGeometry(),passportReadBounds,'title, photo, labels and field text slots do not move on edit');
 await tr('#passportDogDetails [name=breed]').fill('Unsubmitted draft');
 const originalForm=await tr('#passportDogDetails').elementHandle();
 await page.keyboard.press('Tab');
 await sections.first().focus();
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 assert(await sections.first().evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='solid'&&getComputedStyle(el).outlineColor==='rgb(152, 36, 97)'&&(!CSS.supports('-webkit-tap-highlight-color','transparent')||getComputedStyle(el).webkitTapHighlightColor==='rgba(0, 0, 0, 0)')),'resume keeps visible keyboard focus without tap tint');
 const groups=[['passportOwnerDetails'],['passportVet'],['passportDogDetails']];
 for(const [index,ids] of [[1,['customerPassportVaccinesV501']],[2,groups[1]],[0,groups[2]]]){
   await sections.nth(index).press('Enter');
   assert.deepEqual(await sectionOrder(),initialOrder);for(const id of ["passportDogDetails","passportOwnerDetails","customerPassportVaccinesV501","passportVet","passportVisitsV503"])assert.equal(await tr("#"+id).isVisible(),ids.includes(id));
   assert.equal(await sections.nth(index).getAttribute('aria-pressed'),'true');
   assert.equal(await tr('.bella-passport-sections [aria-pressed=true]').count(),1);
   const section=tr('#'+ids[0]),position=await section.boundingBox();
   const scrollTop=await tr('#customerPassportPageV500').evaluate(node=>node.scrollTop);
   assert(Math.abs(position.y-top)<=1&&position.y>=0&&position.y<844,'section '+ids[0]+' y='+position.y+' expected '+top+' scroll='+scrollTop);
   assert(await section.locator('h3').first().evaluate(node=>node===document.activeElement));
   assert.equal(await section.evaluate(node=>node.getAnimations().length),0,'reduced motion is immediate');
 }
 assert.deepEqual(await sectionOrder(),initialOrder);
 assert(await originalForm.evaluate(node=>node===document.getElementById('passportDogDetails')));
 assert.equal(await tr('#passportDogDetails [name=breed]').inputValue(),'Unsubmitted draft');
 const fields=tr('#passportDogDetails [data-passport-dog-fields]>dl').first();
 assert.deepEqual(await fields.locator('dt').allTextContents(),['Meno','Plemeno','Pohlavie','Kastrácia / sterilizácia','Váha','Narodenie']);
 const weightInput=tr('#passportPreview-weight_kg'),originalWeight=await weightInput.inputValue();
 const savedWeight=await page.evaluate(()=>state.data.dogs[0].weight_kg??null);
 assert.equal(await weightInput.getAttribute('readonly'),'');
 await weightInput.click();
 const weightDialog=tr('[data-passport-weight-dialog][open]');
 await weightDialog.getByLabel('Kilogramy',{exact:true}).selectOption('12');
 await weightDialog.getByLabel('Desatinná časť',{exact:true}).selectOption('0.7');
 await weightDialog.getByRole('button',{name:'Použiť',exact:true}).click();
 assert.equal(await weightInput.inputValue(),'12.7');
 assert.equal(await page.evaluate(()=>state.data.dogs[0].weight_kg??null),savedWeight,'picker never writes the dog before the passport is saved');
 assert.equal(await tr('[data-passport-weight-dialog]').count(),0);
 assert.equal(await tr('#passportDogDetails [data-passport-chip-preview] strong').textContent(),'—','public screenshot layout shows only an empty chip preview');
 await sections.nth(1).click(); assert.equal(await tr('.passport-prevention-cards button:disabled').count(),2);
 assert.deepEqual(await tr('.passport-prevention-cards h5').allTextContents(),['Odčervenie','Ochrana proti kliešťom']);
 assert(await tr('.passport-prevention-cards').evaluate(el=>{
   const shot=document.querySelector('#passportVaccine-lepto_l4'),c=shot.getBoundingClientRect();
   return [...el.querySelectorAll('article')].every(card=>{
     const b=card.getBoundingClientRect(),h=card.querySelector('h5'),btn=card.querySelector('button');
     return Math.abs(b.height-c.height)<=1&&Math.abs(b.width-c.width)<=1&&getComputedStyle(h).textAlign==='center'&&
       !!card.querySelector('.bellin-state-icon')&&getComputedStyle(btn).borderTopStyle==='solid'&&btn.disabled;
   });
 }),'prevention uses the vaccine geometry and remains preview-only');
 await sections.first().click(); const birth=tr('#passportPreview-birth_date'),select=tr('#passportPreview-sex');
 for(const control of [birth,tr('#passportPreview-breed'),tr('#passportPreview-allergies'),tr('#passportPreview-temperament')]){
   assert(await control.evaluate(el=>{
     const r=el.getBoundingClientRect(),field=el.closest('dd'),b=field.getBoundingClientRect(),css=getComputedStyle(el);
     const label=el.labels[0],value=field.querySelector('[data-preview-read]');
     return r.height>=44&&b.height>=44&&r.left>=b.left-.5&&r.right<=b.right+.5&&r.top>=b.top-.5&&r.bottom<=b.bottom+.5&&
       !!label&&label.control===el&&label.getBoundingClientRect().bottom<=r.top+1&&css.opacity==='1'&&css.backgroundColor==='rgb(255, 255, 255)'&&
       parseFloat(css.fontSize)>=16&&getComputedStyle(value).visibility==='hidden';
   }),'native input fits its stable row and masks the former read value '+await control.getAttribute('id'));
 }
 assert.equal(await select.inputValue(),'female');
 assert(await select.isHidden());
 const pair=tr('#passportDogDetails [data-choice=male]');
 assert((await pair.boundingBox()).height>=44);
 assert(await pair.evaluate(el=>{
   const field=el.closest('.passport-preview-field'),second=el.nextElementSibling;
   return getComputedStyle(field,'::after').content==='none'&&getComputedStyle(field).boxShadow==='none'&&
     el.getBoundingClientRect().right<second.getBoundingClientRect().left;
 }));
 await pair.click();assert.equal(await pair.getAttribute('aria-pressed'),'true');
 assert.equal(await select.inputValue(),'male');
 const notes=tr('#passportDogDetails [data-passport-dog-fields] .passport-identity-notes');
 assert.deepEqual(await notes.locator('dt').allTextContents(),['Alergie','Povaha']);
 assert(await notes.evaluate(el=>{
   const [health,nature]=el.children;
   return health.getBoundingClientRect().right<=nature.getBoundingClientRect().left&&health.offsetTop===nature.offsetTop&&
     [...el.querySelectorAll('dd')].every(box=>Math.abs(box.getBoundingClientRect().width*2-el.getBoundingClientRect().width)<12);
 }),'both side-by-side notes belong to the same information card');
 await tr('#passportDogDetails [data-preview-cancel]').click();
 assert.equal(await select.inputValue(),'female','cancel restores the native selection');
 assert.equal(await weightInput.inputValue(),originalWeight,'cancelling the passport edit restores the former weight');
 assert.deepEqual(await passportGeometry(),passportReadBounds,'cancel restores the original stable field slots');
 assert(await fields.evaluate(el=>{
   if(el.querySelector('select[name=neutered]').closest('.passport-preview-data-tile')!==el.children[3])return false;
   const [name,breed,sex,n,w,birth]=[...el.children].map(node=>node.getBoundingClientRect());
   return name.right<=breed.left&&name.top===breed.top&&sex.right<=n.left&&sex.top===n.top&&
     w.right<=birth.left&&w.top===birth.top&&breed.bottom<n.top&&n.bottom<birth.top;
 }),'sex and neutering share the second row, birth and weight fit in equal two-column rows');
 await originalForm.dispose();
 await page.emulateMedia({reducedMotion:'no-preference'});
 const dogWidth=(await tr('#passportDogDetails').boundingBox()).width;await page.locator('#bookingDockSettingsV485').click();await page.locator('[data-dock-action=passportOwnerDetails]').click();await page.locator('.bella-menu-owner-summary').waitFor();assert.equal(await page.locator('.bella-menu-owner-summary dd').count(),3);await page.locator('.bella-menu-owner-edit').click();await page.locator('#customerPassportPageV500[data-owner-details] #passportOwnerDetails dialog[open]').waitFor();await page.locator('#passportOwnerDetails dialog button[type=button]').first().click();await page.locator('#passportOwnerDetails dialog').waitFor({state:'detached'});assert(Math.abs((await tr('#customerPassportV500 .passport-contact').boundingBox()).width-dogWidth)<1);
 assert.equal(await tr('#customerPassportV500 .passport-contact h3 svg').count(),1);
 const owner=tr('#passportOwnerDetails');
 await modalProof('preukaz-data');
 assert(await owner.evaluate(e=>e.open));
 await owner.locator('summary').click();assert.equal(await owner.locator('[data-passport-owner-read]').isVisible(),true,'owner stays expanded');
 await owner.locator('summary').click();assert.equal(await owner.locator('[data-passport-owner-read]').isVisible(),true);
 const ownerGeometry=()=>owner.evaluate(section=>[section.offsetHeight,section.querySelector('.passport-owner-email').offsetTop]);
 const ownerBefore=await ownerGeometry();
 const editOwner=owner.getByRole('button',{name:'Upraviť meno a telefón'});
 await editOwner.tap();
 assert.deepEqual(await ownerGeometry(),ownerBefore,'owner edit keeps email and section geometry');
 assert.equal(await owner.locator('input:focus').count(),0,'opening contact edit does not request the keyboard');
 assert.equal(await owner.locator('input[type=email]').count(),0);
 assert(await owner.locator('.passport-owner-email').isVisible());
 const ownerCancel=owner.getByRole('button',{name:'Zrušiť'});
 await ownerCancel.focus();
 await page.keyboard.press('Tab');
 await page.keyboard.press('Tab');
 assert(await owner.locator('#passportOwnerForm [name=full_name]').evaluate(el=>el===document.activeElement));
 assert(await page.evaluate(()=>{const html=document.documentElement;
   return getComputedStyle(html).backgroundColor==='rgb(225, 201, 230)'&&getComputedStyle(html,'::after').backgroundColor==='rgb(225, 201, 230)'&&document.querySelector('meta[name=theme-color]').content==='#e1c9e6';
 }),'passport keeps the same light status-bar surface as Overview');
 assert.equal(await owner.getByRole('textbox',{name:'Medzinárodná telefónna predvoľba'}).inputValue(),'+421');
 await owner.locator('#passportOwnerForm [name=full_name]').fill('Neuložené meno');
 await ownerCancel.tap();
 assert(await editOwner.evaluate(el=>document.activeElement===el));
 assert.doesNotMatch(await owner.innerText(),/Neuložené meno/);
 assert.equal(await owner.locator('dl>div').nth(1).evaluate(e=>getComputedStyle(e).borderTopLeftRadius),'0px');

 await page.locator('#bookingDockDogV485').click();await page.locator('#customerPassportPageV500:not([data-owner-details])').waitFor();await sections.first().click(); await tr('#customerPassportV500 .passport-photo img').evaluate(img=>img.decode());
 assert(await tr('#customerPassportV500').evaluate(root=>['#passportDogDetails','#customerPassportVaccinesV501'].every(selector=>getComputedStyle(root.querySelector(selector),'::after').content==='none')),'no left decorative divider');
 assert(await tr('#customerPassportV500 .passport-identity').evaluate(el=>{
   const portrait=el.querySelector('.passport-photo'),photo=portrait.getBoundingClientRect(),fields=el.querySelector('[data-passport-dog-fields]');
   const data=fields.getBoundingClientRect(),img=portrait.querySelector('img'),original=getComputedStyle(img);
   const form=el.closest('form'),shell=getComputedStyle(el,'::before'),title=el.querySelector('.passport-details-heading');
   const overlap=photo.bottom-data.top;
   return photo.height>=170&&photo.height<=221&&overlap>=20&&overlap<=40&&data.top>=photo.top+photo.height*.75&&Math.abs(data.left-photo.left)<1&&Math.abs(data.right-photo.right)<1&&
     fields.querySelectorAll('dl>div').length===8&&getComputedStyle(fields).backgroundColor==='rgb(255, 253, 253)'&&
     shell.maskImage.includes('data:image/svg+xml')&&getComputedStyle(title,'::before').content==='none'&&form.dataset.passportTone==='female'&&
     getComputedStyle(portrait).borderTopWidth==='0px'&&getComputedStyle(portrait,'::before').content==='none'&&
     title.querySelector('button').getBoundingClientRect().width>=44&&original.filter==='none'&&original.maskImage==='none'&&original.objectFit==='cover';
 }), 'compact sharp portrait with the original 20–40px overlapping information card; the scattered brand paw is on the surrounding surface');
 for(const [delta,status] of [[31,'valid'],[30,'soon'],[29,'soon'],[15,'soon'],[14,'soon'],[13,'soon'],[8,'soon'],[7,'expired'],[6,'expired'],[-1,'expired'],[90,'valid']]){
   await tr('#customerPassportBackV500').click();
   await page.evaluate(delta=>{state.data.vaccinations.find(row=>row.dog_id===1&&row.vaccination_type==='rabies').valid_until=vaccineDateAddV470(bratislavaToday(),delta);renderAll();},delta);
   await tr('#bookingDockDogV485').click();
   await sections.nth(1).click();await cutout('#customerPassportVaccinesV501 .passport-vaccine[data-status='+status+']',status);
   assert.equal(await tr('#passportVaccine-rabies .passport-vaccine-cta').innerText(),delta>30?'Platné':'Aktualizovať');
   assert(await tr('#passportVaccine-rabies').evaluate(card=>{
     const center=e=>{const r=e.getBoundingClientRect();return r.x+r.width/2;};
     return ['.passport-vaccine-head strong','.passport-validity','.passport-validity b'].every(selector=>Math.abs(center(card.querySelector(selector))-center(card))<1);
   }),'date and heading centered within card');
   if(status==='soon')await verifyCardLip(tr('#passportVaccine-rabies'),'rgb(179, 82, 11)');
   const passportCard=tr('#passportVaccine-rabies');
   await checkCareOutline(passportCard,delta>30,delta<=7);
   const palette={valid:['rgb(24, 91, 62)','rgba(24, 91, 62, 0.19)'],soon:['rgb(155, 75, 23)','rgb(229, 190, 162)'],expired:['rgb(149, 47, 69)','rgb(228, 183, 193)']}[status];
   for(const card of [passportCard,tr('#overviewVaccine-rabies')]){
     const meter=await card.evaluate(el=>{
       const style=getComputedStyle(el.querySelector('progress'));
       return [style.color,style.backgroundColor,style.height,getComputedStyle(el,'::after').backgroundImage.includes('linear-gradient')];
     });
     assert.deepEqual(meter,[...palette,'5px',true]);
   }
   assert.deepEqual(await careSurface(passportCard),await careSurface(tr('#overviewVaccine-rabies')),'same card face and status symbol in Passport and Overview');
   assert(await passportCard.locator('.passport-vaccine-cta').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'expiry/renewal label fits its action');
 }
 const vaccineRail=tr('#customerPassportV500 .bellin-vaccine-carousel');
 assert(await vaccineRail.evaluate(el=>{
   const [a,b,c,d]=[...el.children].map(x=>x.getBoundingClientRect());
   return a.right<=b.left&&a.bottom<=c.top&&b.bottom<=d.top&&c.right<=d.left&&d.right<=el.getBoundingClientRect().right+1&&el.scrollWidth<=el.clientWidth+1&&Math.abs(a.width-c.width)<1;
 }),'four equally wide cards in two rows');
 await tr('#customerPassportBackV500').click();
 await page.evaluate(()=>{
   window.__vaccineLayoutFixture=state.data.vaccinations;
   const today=bratislavaToday();
   state.data.vaccinations=state.data.vaccinations.filter(row=>row.dog_id!==1||row.vaccination_type!=='kennel_cough').map(row=>{
     if(row.dog_id!==1)return row;
     return {...row,valid_until:vaccineDateAddV470(today,row.vaccination_type==='rabies'?366:-1)};
   });
   renderAll();
 });
 await tr('#bookingDockDogV485').click();
 await sections.nth(1).click();const vaccinationCards=vaccineRail.locator('.passport-vaccine');
 for(const card of await vaccinationCards.all()){
   const status=await card.getAttribute('data-status');
   if(status==='missing'){
     const neutral=await card.evaluate(row=>{const lip=row.querySelector('.bellin-flat-edge'),probe=document.createElement('span');row.append(probe);
       try{probe.style.color='var(--tone)';return getComputedStyle(lip).fill===getComputedStyle(probe).color}finally{probe.remove()}
     });
     assert(neutral,'missing vaccine evidence has a neutral lip');
   }else await verifyCardLip(card,{valid:'rgb(35, 117, 77)',soon:'rgb(179, 82, 11)',expired:'rgb(174, 48, 72)'}[status]);
 }
 if(capture&&process.env.V535_PROOF)await vaccineRail.screenshot({path:process.env.V535_PROOF+'/Ockovania-spodny-lem.png'});
 const vaccineGeometry=await vaccineRail.locator('.passport-vaccine').evaluateAll(cards=>cards.map(card=>{
   const box=card.getBoundingClientRect();
   const at=q=>card.querySelector(q).getBoundingClientRect();
   const title=card.querySelector('strong'),range=document.createRange();range.selectNodeContents(title);
   const lines=[...range.getClientRects()];
   const titleInside=lines.every(line=>line.left>=box.left+3&&line.right<=box.right-3&&line.bottom<=at('.passport-validity').top);
   const detail=at('.passport-validity'),status=at('.care-remaining'),cta=at('.passport-vaccine-cta');
   const track=card.querySelector('.passport-progress'),p=track?.getBoundingClientRect();
   const dot=track&&getComputedStyle(track,'::after');
   const offset=dot&&parseFloat(dot.insetInlineStart),radius=dot&&parseFloat(dot.width)/2;
   return {name:title.textContent,tone:card.dataset.status,value:track?.firstElementChild?.value??null, titleInside,
     dateTop:detail.top-box.top,statusTop:status.top-box.top,ctaTop:cta.top-box.top,ctaHeight:cta.height,
     inside:detail.left>=box.left+3&&detail.right<=box.right-3&&status.bottom<=detail.top+1&&
       (!p||p.left>=box.left+3&&p.right<=box.right-3&&p.top>=detail.bottom-1&&p.bottom<=cta.top&&
         dot.content==='none'&&p.width>0)};
 }));
 assert.deepEqual(vaccineGeometry.map(x=>[x.name,x.value]),[['Infekčné ochorenia',100],['Besnota',0],['Leptospiróza',null],['Kotercový kašeľ',null]]);
 for(const key of ['infectious','kennel_cough']){
   assert(await tr('#passportVaccine-'+key+' strong').evaluate(el=>{
     const lines=[...el.querySelectorAll('[data-bellin-two-line]>span')];
     return lines.length===2&&getComputedStyle(el).textAlign==='center'&&lines[0].getBoundingClientRect().bottom<=lines[1].getBoundingClientRect().top+.5;
   }),'long Slovak vaccine names use two centered lines');
 }
 assert(vaccineGeometry.every(x=>x.titleInside&&x.inside&&x.ctaHeight>=44&&
   ['dateTop','statusTop','ctaTop'].every(key=>Math.abs(x[key]-vaccineGeometry[0][key])<=1)),JSON.stringify(vaccineGeometry));
 await tr('#customerPassportBackV500').click();
 await page.evaluate(()=>{state.data.vaccinations=window.__vaccineLayoutFixture;delete window.__vaccineLayoutFixture;renderAll()});
 await tr('#bookingDockDogV485').click();
 await sections.nth(1).click();const colors=await tr('#customerPassportVaccinesV501 .passport-vaccine').first().evaluate(row=>{
   const root=document.documentElement,theme=root.getAttribute('data-customer-theme'),status=row.dataset.status;
   const probe=document.createElement('span');row.append(probe);
   try{return ['light','dark'].flatMap(mode=>{
     root.setAttribute('data-customer-theme',mode);
     return Object.entries({valid:'success',soon:'warning-emphasis',expired:'error'}).map(([state,token])=>{
       row.dataset.status=state;
       probe.style.color='var(--chv-'+token+')';
       return [state,getComputedStyle(row.querySelector('.passport-validity')).color,getComputedStyle(row.querySelector('progress')).color,getComputedStyle(row.querySelector('.passport-progress'),'::after').content,getComputedStyle(row.querySelector('.bellin-flat-edge')).fill];
     });
   });}finally{row.dataset.status=status;probe.remove();if(theme===null)root.removeAttribute('data-customer-theme');else root.setAttribute('data-customer-theme',theme);}
 });
 assert(colors.every(([state,date,fill,dot,token],index)=>date===token&&fill===(index<3?{valid:'rgb(24, 91, 62)',soon:'rgb(155, 75, 23)',expired:'rgb(149, 47, 69)'}[state]:token)&&dot==='none'),JSON.stringify(colors));
 assert.equal(await tr('.passport-shortcuts button').count(),0);
 await sections.nth(2).click();assert.equal(await tr('#passportVet a[href^="tel:"],#passportVet button').count(),0);
 assert.match(await tr('#passportVet .passport-vet-contact').innerText(),/nie je k dispozícii/);
 assert.equal(await tr('#customerPassportV500 [data-passport-dog-fields] > .passport-identity-notes').count(),1);
 assert.equal(await tr('.passport-photo').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 await sections.nth(3).click();assert.equal(await tr('#passportVisitYearV595').inputValue(),'2026');
 const stats=tr('#passportVisitsV503'),chart=tr('#bellaOverviewVisitsV610');
 assert.equal(await stats.locator('svg.passport-visit-chart-v595').count(),1);
 assert.equal(await chart.locator('.passport-visit-metrics-v595').count(),0);
 assert.equal(await chart.locator('.passport-visit-month-v595').count(),12);
 assert.equal(await chart.locator('dl.passport-year-counts').count(),0,'no duplicate month list');
 assert.deepEqual(await chart.locator('[data-visit-month-v595]').evaluateAll(rows=>rows.map(r=>r.dataset.count)),['2','0','','','','','','','1','7','5','3']);
 assert.equal(await stats.locator('[data-visit-total-v595]').innerText(),'18');
 assert.equal(await stats.locator('[data-visit-weekday-v595]').innerText(),'—','aggregated historical visits cannot imply weekdays');
 assert.equal(await chart.locator('.passport-visit-zero-v595').count(),1);
 assert.equal(await chart.locator('.passport-visit-bar-v595').count(),5);
 assert.equal(await chart.locator('[data-state=unknown]').count(),6);
 assert.equal(await chart.locator('.passport-friends-preview,[class*=pie]').count(),0);
 await tr('#passportVisitYearV595').selectOption('2025');
 await chart.locator('select').evaluate(e=>{e.value='2025';e.dispatchEvent(new Event('change',{bubbles:true}))});
 assert.equal(await stats.locator('[data-visit-total-v595]').innerText(),'99');
 assert.equal(await stats.locator('[data-visit-weekday-v595]').innerText(),'—');
 assert.equal(await chart.locator('[data-visit-month-v595="11"]').getAttribute('data-count'),'99');
 await tr('#passportVisitYearV595').selectOption('2026');
 await chart.locator('select').evaluate(e=>{e.value='2026';e.dispatchEvent(new Event('change',{bubbles:true}))});
 assert.equal(await stats.locator('[data-visit-total-v595]').innerText(),'18');

 assert.equal(await tr('#supportChatModalV52').isVisible(),false);
 await tr('#navBooking').click();
 await visible('#bookingDogProfile');
 await page.evaluate(()=>{state.data.dogs[0].sex='male';});
 await tr('#bookingDockDogV485').click();await visible('#customerPassportPageV500');
 assert.equal(await tr('.passport-photo').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 await tr('#navBooking').click();
 await page.evaluate(()=>{state.data.dogs[0].sex='female';renderAll();});
 if(dogs===1){
   assert.equal(await tr('#designTicket').evaluate(e=>e.classList.contains('male')),false);
   assert.equal(await tr('#designTicket .design-paws .used svg').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(223, 119, 175)');
 }

 assert.equal(await tr('#customerPassportPageV500').count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(capture&&process.env.BELLA_SHOT_DIR){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-home.png',fullPage:true});
  await tr('#bookingDockDogV485').click();await visible('#customerPassportPageV500');
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-passport.png'});
  await tr('#passportVisitsV503').scrollIntoViewIfNeeded();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-visits.png'});
  await tr('#navBooking').click();
  await tr('#bellaReservationsDock').evaluate(button=>button.click());await visible('#bellaBookingsDog');
 await visible('#bellaBookingsDog + #bellaBookingsFriends');
  assert.equal(await tr('.design-visit-card[data-visit-date="2026-12-10"] [data-bella-action=taxi]').innerText(),'Pridať odvoz');
  assert.equal(await tr('.design-visit-card[data-visit-date="2026-12-11"] .bella-booking-directions').isVisible(),false);
  assert(await tr('.design-visit-card[data-visit-date="2026-12-10"] .design-friends-button').isVisible());
  await page.evaluate(html=>{const b=document.createElement('section');b.id='bellaFriendsLayoutProof';b.className='friends-layout-proof';b.innerHTML=html;document.querySelector('#designNearest').before(b);},friendsDemo);
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-bookings.png'});
  await page.evaluate(()=>document.querySelector('#bellaFriendsLayoutProof').remove());
  await page.evaluate(()=>{document.documentElement.dataset.customerTheme='dark';});
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-bookings-dark.png'});
  await page.evaluate(()=>{document.documentElement.dataset.customerTheme='light';});
  await page.evaluate(()=>window.openBookingPickerV37());await visible('#bellaCalendarDogs');
  await tr('#bookingPickerV37 .booking-day-v37[data-date="2026-12-16"]').click();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-calendar.png'});
  await tr('#bookingPickerTaxiByDayV91 .bella-taxi-trigger').first().click();
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-calendar-odvoz.png'});
  await tr('#bookingPickerCloseV37').click();
  await tr('#bookingDockSettingsV485').click();await visible('#bookingDockMenuV485[data-bella-menu]');
  await page.screenshot({path:process.env.BELLA_SHOT_DIR+'/'+engine.name()+'-menu.png',animations:'disabled'});
  await tr('#bookingDockSettingsV485').click();
  await tr('#bookingDockMenuV485').waitFor({state:'hidden',timeout:4500});
  await tr('#navBooking').click();
  await visible('#bookingDockDogV485');
 }
 if(dogs===2){
   await page.evaluate(()=>{state.selectedDogId=2;renderAll()});
   assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
   assert.equal(await tr('#bellaReservationsDock').count(),0);
   await page.evaluate(()=>{state.selectedDogId=1;renderAll()});
   await visible('#customerMessagesV363');
 }

 await page.evaluate(()=>{
   history.replaceState(null,'','/?bella_nahlad=preukaz');
   window.__trialActions=[];window.__proofReads=[];window.__pendingReadScopes=[];window.__extrasReadScopes=[];
   window.__trialRealVaccines=JSON.stringify(state.data.vaccinations);
   const realApi=api;
   api=(payload,...rest)=>{window.__trialActions.push(payload?.action||'bootstrap');if(payload?.action==='get_passport_vaccine')window.__proofReads.push([payload.dog_id,payload.vaccination_type]);if(payload?.action==='get_passport_extras_pilot')window.__extrasReadScopes.push([payload.dog_id,state.data.passport_vaccine_pilot_dog_id]);if(payload?.action==='get_passport_pending_classmates')window.__pendingReadScopes.push({dog:payload.dog_id,pilot:state.data.passport_vaccine_pilot_dog_id,allowed:state.data.passport_classmates_and_name===true,pending:[...state.data.requests,...state.data.reservations].some(r=>r.status==='pending'&&r.can_manage===true&&Number(r.dog_id)===payload.dog_id&&r.reservation_date===payload.date)});return realApi(payload,...rest);};
 });
 await tr('#bookingDockDogV485').click();
 await visible('#customerPassportV500 [data-passport-trial]');
 await tr('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();
  const rabies=tr('#passportVaccine-rabies');
 const otherDate=await tr('#passportVaccine-infectious .passport-validity').textContent();
 await rabies.locator('button').click();
 const sample=tr('#passportVaccineDialogV503');
 await sample.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
 const assertVaccineSheet=()=>sample.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=14&&Math.abs(r.bottom-innerHeight)<=2&&Math.abs(r.width-innerWidth)<=2&&getComputedStyle(el).borderTopLeftRadius==='22px'&&getComputedStyle(document.querySelector('.bottom-nav')).visibility==='hidden';});
 assert(await assertVaccineSheet(),'valid vaccine opens as a bottom sheet');
 await sample.getByRole('img',{name:'Skúšobný doklad: Besnota'}).waitFor();
 // WebKit can report the responsive SVG viewport as its natural size. Verify the source and decoded aspect ratio separately.
 const proof=await sample.getByRole('img',{name:'Skúšobný doklad: Besnota'}).evaluate(async el=>{
   await el.decode();
   const svg=new DOMParser().parseFromString(decodeURIComponent(el.getAttribute('src').split(',').slice(1).join(',')),'image/svg+xml').documentElement;
   return {svg:svg.localName,width:svg.getAttribute('width'),height:svg.getAttribute('height'),viewBox:svg.getAttribute('viewBox'),decoded:el.complete&&el.naturalWidth>0&&el.naturalHeight>0&&Math.abs(el.naturalWidth/el.naturalHeight-640/232)<.04};
 });
 assert.deepEqual(proof,{svg:'svg',width:'640',height:'232',viewBox:'0 0 640 232',decoded:true});
 assert.equal(await sample.locator('input[type=file]').count(),0);
 const closeVaccine=sample.getByRole('button',{name:'Zavrieť'});
 const frame=()=>closeVaccine.evaluate(el=>({width:el.offsetWidth,border:getComputedStyle(el).borderTopWidth,outline:getComputedStyle(el).outlineStyle}));
 assert.deepEqual(await frame(),{width:44,border:'0px',outline:'none'});
 await page.keyboard.press('Tab');
 assert.equal((await frame()).outline,'solid');
 await sample.getByRole('button',{name:'Použiť skúšobnú fotografiu'}).click();
 assert(await assertVaccineSheet(),'vaccine update is a bottom sheet too');
 const expiry=sample.getByLabel('Nový dátum platnosti');
 assert(await expiry.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.closest('fieldset').getBoundingClientRect();return r.left>=p.left&&r.right<=p.right&&r.height>=44;}));
 await expiry.fill('2097-01-21');
 await sample.getByRole('button',{name:'Uložiť skúšobnú zmenu'}).click();
 assert.match(await sample.getByRole('status').textContent(),/Žiadny doklad sa neodoslal/);
 await sample.getByRole('button',{name:'Zavrieť'}).click();
 await sample.waitFor({state:'detached'});
 assert.match(await rabies.locator('.passport-validity').textContent(),/21\.\s*1\.\s*2097/);
 assert.equal(await tr('#passportVaccine-infectious .passport-validity').textContent(),otherDate);
 await rabies.locator('button').click();
 await sample.waitFor({state:'visible'});
 await sample.locator('header').evaluate(target=>{
   const point=x=>({clientX:x,clientY:100,identifier:1});
   function event(type,x,end=false){const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:end?[]:[point(x)]});Object.defineProperty(e,'changedTouches',{value:[point(x)]});target.dispatchEvent(e);}
   event('touchstart',5);event('touchmove',50);event('touchend',110,true);
 });
 await sample.waitFor({state:'detached'});
 assert(await tr('#customerPassportPageV500').isVisible(),'one edge swipe closes vaccine only, not the passport');
 await tr('#customerPassportPageV500 nav').getByRole('button',{name:'Veterinár'}).click();
 const vet=tr('#passportVet');
 await vet.getByRole('button',{name:'Upraviť veterinára'}).click();
 assert.equal(await vet.locator('dl input:visible').count(),4,'vet phone has a separate dialling code in the same card');
 await vet.getByLabel('Názov ambulancie').fill('Testovacia ambulancia');
 await vet.getByLabel('Adresa ambulancie').fill('Ukážková 1');
 await vet.getByLabel('Telefón na recepciu').fill('1234');
 await vet.getByRole('button',{name:'Uložiť'}).click();
 assert.equal(await vet.locator('input[name=name]').isVisible(),true,'reject invalid phone');
 await vet.getByLabel('Telefón na recepciu').fill('0905 000 000');
 await vet.getByRole('button',{name:'Uložiť'}).click();
 assert.equal(await vet.locator('input[name=name]').isVisible(),false);
 assert.deepEqual(await vet.locator('[data-vet-value]').allTextContents(),['Testovacia ambulancia','Ukážková 1']);
 assert.equal(await vet.locator('.passport-vet-contact>span').count(),0,'saved vet number is only in the call action, not written above it');
 assert(!await vet.locator('.passport-vet-phone dt').isVisible(),'phone label is hidden in read mode only');
 assert.equal(await vet.locator('.passport-vet-contact a').innerText(),'Zavolať na recepciu');
 assert.equal(await vet.locator('.passport-vet-contact a').getAttribute('href'),'tel:+421905000000');
 await vet.getByRole('button',{name:'Upraviť veterinára'}).click();
 const intl=vet.getByRole('textbox',{name:'Medzinárodná telefónna predvoľba'});
 assert.equal(await intl.inputValue(),'+421');
 assert.equal(await vet.getByLabel('Telefón na recepciu').inputValue(),'905000000');
 await vet.getByLabel('Krajina predvoľby').selectOption('+44');
   assert.equal(await intl.inputValue(),'+44');
 await vet.getByLabel('Telefón na recepciu').fill('20 7946 0958');
 await vet.getByRole('button',{name:'Uložiť'}).click();
 assert.equal(await vet.locator('.passport-vet-contact a').getAttribute('href'),'tel:+442079460958');
 await vet.getByRole('button',{name:'Upraviť veterinára'}).click();
 assert.equal(await vet.getByLabel('Telefón na recepciu').inputValue(),'2079460958','international number is split without loss');
 await vet.getByRole('button',{name:'Uložiť'}).click();
 assert.equal(await vet.locator('.passport-vet-contact a').getAttribute('href'),'tel:+442079460958','saving without editing preserves the foreign number');
 await vet.getByRole('button',{name:'Upraviť veterinára'}).click();
 await vet.getByLabel('Názov ambulancie').fill('Neuložené');
 await vet.getByRole('button',{name:'Zrušiť'}).click();
 assert.equal(await vet.locator('[data-vet-value]').first().textContent(),'Testovacia ambulancia');
 await tr('#navBooking').click();
 await tr('#bookingDockDogV485').click();
 assert.equal(await vet.locator('[data-vet-value]').first().textContent(),'Testovacia ambulancia');
 assert.deepEqual(await page.evaluate(()=>window.__trialActions),[],'the trial must not call any Portal API');
 await page.evaluate(()=>{
   history.replaceState(null,'','/');
   state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;
   const original=window.fetch;
   window.fetch=async(url,opts={})=>{
     const body=opts.body&&JSON.parse(opts.body);
     if(!body&&String(url)===API&&opts.method==='GET')return {ok:true,status:200,text:async()=>JSON.stringify({...state.data,dogs:state.data.dogs.map(d=>{const fresh={...d,temperament:d.temperament??null};if(window.__freshCareAvailable)fresh.allergies='Pôvodná poznámka';else delete fresh.allergies;return fresh;})})};
     if(body?.action!=='save_dog')return original(url,opts);
     window.__savedDogName=body;
     await new Promise(resolve=>{window.__releaseDogSave=resolve;});
     return {ok:true,status:200,text:async()=>JSON.stringify({data:{dog_id:1,customer_name:body.customer_name}})};
   };
 });
 await tr('#navBooking').tap();
 await tr('#bookingDockDogV485').tap();
 await tr('[data-passport-action=details]').tap();
 const dogName=tr('#passportPreview-customer_name');
 const originalSex=await tr('#passportPreview-sex').inputValue();
 await dogName.fill('Bella Skúšobná');
 const dateGeometry=await tr('#passportPreview-birth_date').evaluate(el=>{
   const hit=el.getBoundingClientRect();
   const field=el.closest('dd'),tile=field.parentElement,grid=tile.parentElement;
   const label=field.previousElementSibling.getBoundingClientRect();
   const labelText=field.previousElementSibling.textContent;
   const [name,breed,sex,neutered,birth,weight]=[...grid.children].map(node=>node.getBoundingClientRect());
   const helper=tile.querySelector('small');
   return {
     compact: hit.height>=44&&hit.bottom-birth.top<=88&&hit.left>=birth.left&&hit.right<=birth.right+1,
     noAgeHelper: !helper,
     label:label.top>=birth.top-1&&label.bottom<=hit.top+1&&labelText==='Dátum narodenia',
     fieldOrder:breed.top>name.bottom&&Math.abs(name.width-breed.width)<1&&sex.top>breed.bottom&&neutered.left>=sex.right&&Math.abs(neutered.top-sex.top)<1&&birth.top>=neutered.bottom&&weight.left>=birth.right&&Math.abs(birth.top-weight.top)<1,
     native:el.getAttribute('type')==='date'&&(el.type==='date'||(el.type==='text'&&el.pattern&&el.placeholder==='YYYY-MM-DD'))&&getComputedStyle(el).opacity==='1'&&getComputedStyle(el).visibility==='visible',
     modal:!!el.closest('dialog[open]')&&el.clientWidth>0
   };
 });
 assert(Object.values(dateGeometry).every(Boolean),JSON.stringify(dateGeometry));
 if(capture&&process.env.V535_PROOF)await tr('#passportDogDetails .passport-identity').screenshot({path:process.env.V535_PROOF+'/03-uprava-preukazu.png'});
 const sheet=tr('.passport-editor[open]');
 const profileCta=sheet.locator(':scope > button[type=submit]');
 assert(await profileCta.evaluate(b=>{const g=b.getBoundingClientRect(),d=b.closest('dialog').getBoundingClientRect();const c=getComputedStyle(b);return g.width<d.width&&g.height>=44&&c.paddingLeft==='24px'&&c.paddingRight==='24px'&&c.paddingTop==='12px'&&c.paddingBottom==='12px'&&Math.abs((g.left+g.right-d.left-d.right)/2)<=2;}),'standalone save is centered with shared natural CTA padding');
 assert(await sheet.evaluate(el=>{const r=el.getBoundingClientRect();return Math.abs(r.bottom-innerHeight)<=2&&r.left>=-1&&r.right<=innerWidth+1&&getComputedStyle(document.querySelector('.bottom-nav')).visibility==='hidden';}),'dog editor is a bottom sheet with hidden navigation');
 assert(await page.evaluate(()=>!document.dispatchEvent(new Event('chvo-native-back',{cancelable:true}))),'dirty editor consumes back');
 assert.equal(await sheet.count(),1,'back must not discard dirty fields');
 assert.equal(await dogName.inputValue(),'Bella Skúšobná');
 const savingForm=await tr('#passportDogDetails').elementHandle();
 await tr('#passportDogDetails').getByRole('button',{name:'Uložiť'}).tap();
 // An incomplete bootstrap must not overwrite an untouched allergy record.
 await tr('[data-passport-dog-status]').filter({hasText:'Nepodarilo sa overiť aktuálne alergie.'}).waitFor({timeout:5000});
 assert.equal(await page.evaluate(()=>window.__savedDogName),undefined);
 assert.equal(await dogName.inputValue(),'Bella Skúšobná');
 await page.evaluate(()=>window.__freshCareAvailable=true);
 await tr('#passportDogDetails').getByRole('button',{name:'Uložiť'}).tap();
 await page.waitForFunction(()=>typeof window.__releaseDogSave==='function');
 assert.equal(await page.evaluate(()=>window.__savedDogName.allergies),'Pôvodná poznámka');
 assert(await page.evaluate(()=>!document.dispatchEvent(new Event('chvo-native-back',{cancelable:true}))),'pending save consumes back');
 assert.equal(await sheet.count(),1,'back must not close a pending save');
 assert.equal(await tr('[data-passport-dog-status]').innerText(),'');
 assert.notEqual(await page.evaluate(()=>state.data.dogs[0].name),'Bella Skúšobná');
 await page.evaluate(()=>window.__releaseDogSave());
 await page.waitForFunction(()=>state.data.dogs[0].name==='Bella Skúšobná');
 assert.equal(await page.evaluate(()=>window.__savedDogName.sex),originalSex);
 assert.equal(await page.evaluate(()=>Object.hasOwn(window.__savedDogName,'chip_number')),false);
 assert(await savingForm.evaluate(el=>el===document.getElementById('passportDogDetails')),'saving keeps the same Passport DOM');
 assert.deepEqual(await page.evaluate(()=>[window.__savedDogName.dog_id,window.__savedDogName.dog_name,window.__savedDogName.customer_name]),[1,'Bella','Bella Skúšobná']);
 await page.evaluate(()=>{
   state.data={...state.data,dogs:state.data.dogs.map(dog=>dog.id===1?{...dog,name:window.__savedDogName.customer_name}:dog)};
   renderAll();
 });
 await tr('#navBooking').tap();
 await tr('#bookingDockDogV485').tap();
 assert.match(await tr('#passportDogDetails').innerText(),/Bella Skúšobná/);
 await page.evaluate(()=>{state.data.dogs[0].name='Bella';delete state.data.passport_vaccine_pilot_dog_id;delete state.data.passport_classmates_and_name;});
 assert(await page.evaluate(()=>JSON.stringify(state.data.vaccinations)===window.__trialRealVaccines),'practice must not change actual vaccine data');
 const reads=await page.evaluate(()=>window.__proofReads);
 assert(reads.every(([dog,type])=>dog===1&&['rabies','infectious','kennel_cough'].includes(type)),'preload only for the authorized dog and supported proofs');
 assert.equal(new Set(reads.map(row=>row[1])).size,reads.length,'no repeated preloads for unchanged proofs');
 assert(await page.evaluate(()=>window.__pendingReadScopes.every(r=>r.dog===1&&r.pilot===1&&r.allowed&&r.pending)),'incidental roster reads retain pilot ownership and pending-date gate');
 assert(await page.evaluate(()=>window.__extrasReadScopes.every(([dog,pilot])=>dog===1&&pilot===1)),'scoped extras reads remain read-only for the authorized dog');
 assert.deepEqual(await page.evaluate(()=>window.__trialActions.filter(action=>!['bootstrap','get_passport_extras_pilot','get_passport_vet','get_passport_vaccine','get_passport_pending_classmates'].includes(action))),['save_dog'],'only the intended pilot write was sent');
 await tr('#navBooking').click();
 await tr('#bookingDockSettingsV485').click();
 await visible('#bookingDockMenuV485[data-bella-menu]');
 await page.evaluate(()=>{state.session.user.id='synthetic-browser';renderAll()});
 assert.equal(await tr('[data-passport-trial]').count(),0,'ordinary account cannot activate practice via pasted URL');

 assert.equal(await tr('#bookingDockMenuV485').isVisible(),false);
 assert.equal(await tr('html').getAttribute('data-bella-redesign'),null);
 assert.equal(await tr('#bellaReservationsDock').count(),0);
 assert.equal(await tr('#bellaAriaDock').count(),0);
 if(dogs===1)await verifyBellinStartup(page,engine,width);
 if(dogs===1&&width===390){await verifyRememberedBellinFirstPaint(page,engine);await verifySignedOutBellinEntry(page);}
 assert(!errors.length,errors.join('\n'));
 console.log(engine.name(), dogs+' dog(s)', width+'px', 'confirmed');
 await context.close();
 }
 }finally{await browser?.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});

async function verifyMonthSwipe(page,engine,width){
 const rail=page.locator('#bookingPickerDaysV37 .calendar-month-rail-v445');
 await rail.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 const cdp=engine===chromium?await page.context().newCDPSession(page):null;
 const box=await rail.boundingBox(),y=Math.round(box.y+box.height*.52);
 for(const dir of [1,-1]){
   const x=Math.round(box.x+box.width*(dir===1?.79:.21));
   await rail.evaluate((e,dir)=>{
     e.scrollTo({left:dir===1?0:e.scrollWidth,behavior:'instant'});
     window.__swipeChecks=[];
     e.onScrollProbe=()=>{
       const r=e.getBoundingClientRect(),last=e.scrollWidth-e.clientWidth;
       if(e.scrollLeft<9||e.scrollLeft>last-9)return;
       const heading=e.querySelector('.calendar-month-v438'),h=heading.getBoundingClientRect(),mid=h.top+h.height/2;
       const clipped=[r.left-1,r.right+1].every(x=>!document.elementsFromPoint(x,mid).some(node=>node.closest('.calendar-month-v438')));
       const arrows=e.parentElement.querySelector('.bella-month-arrows-fixed').getBoundingClientRect();
       window.__swipeChecks.push([e.scrollLeft,clipped,getComputedStyle(e).maskImage.includes('linear-gradient'),Math.abs(mid-arrows.top-arrows.height/2)]);
     };
     e.addEventListener('scroll',e.onScrollProbe);
   },dir);
   if(cdp){
     const gesture=(type,delta)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-dir*delta,y}]});
     await gesture('touchStart',0);
     for(const delta of [12,30,54,76,96]){await gesture('touchMove',delta);await page.waitForTimeout(34);}
     await rail.evaluate(e=>e.onScrollProbe());
     if(process.env.BELLA_REVIEW_DIR&&width===390)await page.screenshot({path:process.env.BELLA_REVIEW_DIR+'/swipe-'+dir+'.png'});
     await gesture('touchEnd',0);
   }else{
     // Desktop WebKit sends a discrete wheel which snaps synchronously. Hold its intermediate offset until release.
     const previous=await rail.evaluate(e=>{const style=e.style.cssText;e.style.setProperty('scroll-snap-type','none','important');return style;});
     await page.mouse.move(x,y);await page.mouse.wheel(92*dir,0);
     await page.waitForFunction(()=>window.__swipeChecks.length>0,null,{timeout:1600});
     await rail.evaluate((e,style)=>{e.style.cssText=style;},previous);
   }
   const frames=await rail.evaluate(e=>{e.removeEventListener('scroll',e.onScrollProbe);return window.__swipeChecks;});
   assert(frames.length>0&&frames.every(([,clip,mask,delta])=>clip&&mask&&delta<=4),JSON.stringify({width,dir,frames:frames.slice(0,4)}));
   await rail.evaluate((e,dir)=>e.scrollTo({left:dir===1?e.scrollWidth:0,behavior:'instant'}),dir);
   await page.waitForTimeout(320);
 }
 await cdp?.detach();
}

async function verifyBellinStartup(page,engine,width){
 const modes=['ready','quick','slow','reduced','offline','error','ordinary','ordinary-ready','login'];
 const setup=(mode,account)=>{
   localStorage.removeItem('chvostikovo_customer_session');
   if(mode!=='login')localStorage.setItem('chvostikovo_customer_session',JSON.stringify({user:{id:account},access_token:'fixture',refresh_token:'session',expires_at:4102444800}));
   const original=window.fetch;
   window.__bellinOverviewReveals=[];
   document.addEventListener('animationstart',event=>{
     if(event.target.id!=='bookingTab'||event.animationName!=='bellinOverviewArrival')return;
     const overview=event.target,dock=document.querySelector('.bottom-nav');
     const anim=overview.getAnimations().find(a=>a.animationName===event.animationName);
     const bounds=dock.getBoundingClientRect();
     window.__bellinOverviewReveals.push({frames:anim.effect.getKeyframes(),duration:anim.effect.getTiming().duration,
       dock:[bounds.x,bounds.y,bounds.width,bounds.height],dockTransform:getComputedStyle(dock).transform,
       loadingHidden:document.getElementById('loading').classList.contains('hidden'),
       underlyingReady:!document.getElementById('appView').classList.contains('hidden')&&overview.getClientRects().length>0});
   });
   let release;
   const response=new Promise(resolve=>{release=resolve;});
   window.__finishBoot=()=>release();
   if(mode==='offline')Object.defineProperty(navigator,'onLine',{value:false});
   window.fetch=async(url,opts={})=>{
     if(!String(url).includes('/customer-portal-api')||opts.method==='POST')return original(url,opts);
     await response;
     if(['error','offline','ordinary'].includes(mode))return new Response('{"error":"Fixture unavailable"}',{status:503});
     return new Response(JSON.stringify({profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:[{id:1,name:'Bella',owner_id:1}],messages:[],passes:[],requests:[],reservations:[],notifications:[],vaccinations:[],vaccination_proofs:[],visits:[],monthly_totals:[],availability:{days:[]}}),{status:200});
   };
 };
 for(const mode of modes){
   const account=mode.startsWith('ordinary')?'synthetic-browser':'synthetic-overview-owner';
   const source='('+setup.toString()+')('+JSON.stringify(mode)+','+JSON.stringify(account)+');\n'+fs.readFileSync('app.js','utf8');
   await page.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:source}),{times:1});
   await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'});
   await page.goto('https://inbox.fixture/?startup='+mode);
   const pilot=['ready','quick','slow','reduced','error'].includes(mode);
   if(mode==='quick'){
     await page.locator('#loading .bellin-intro').waitFor({timeout:3800});
   }else if(pilot){
     await page.locator('#loading .bellin-intro').waitFor({timeout:3800});
     assert(await page.locator('.customer-boot-aria-v482').first().isHidden());
     const brand=page.locator('.bellin-mark img'),wordmark=page.locator('.bellin-mark div');
     assert.equal(await brand.evaluate(el=>getComputedStyle(el).animationName==='none'),mode==='reduced');
     assert(await brand.evaluate(async img=>{await img.decode();return img.naturalWidth===192&&img.getBoundingClientRect().width<=64;}));
     assert.equal(await wordmark.locator('b').textContent(),'Chvostíkovo');
     assert.equal(await wordmark.evaluate(el=>getComputedStyle(el).textAlign),'left');
     if(mode!=='reduced'){
       assert.equal(await wordmark.evaluate(el=>getComputedStyle(el).animationDelay),'0.49s');
       assert.equal(await brand.evaluate(el=>getComputedStyle(el).animationDuration),'0.7s');
     }
     assert(await wordmark.evaluate(el=>{
       const [title,line]=el.children;
       return getComputedStyle(el).fontFamily.includes('Bella Jakarta')&&
         parseFloat(getComputedStyle(title).fontSize)>=16&&parseFloat(getComputedStyle(line).fontSize)>=12&&
         Math.abs(title.getBoundingClientRect().left-line.getBoundingClientRect().left)<1;
     }), 'same family, larger and left-aligned two-line lockup');
     assert(await wordmark.evaluate(async el=>{
       await document.fonts.ready;
       await Promise.all(el.parentElement.getAnimations({subtree:true}).map(a=>a.finished));
       const [title,line]=el.children, img=el.parentElement.querySelector('img');
       const context=document.createElement('canvas').getContext('2d');
       function ink(node){
         const style=getComputedStyle(node), box=node.getBoundingClientRect();
         context.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
         const text=context.measureText(node.textContent);
         return [box.left-text.actualBoundingBoxLeft,box.left+text.actualBoundingBoxRight];
       }
       const [a,right]=ink(title),[b]=ink(line), mark=img.getBoundingClientRect();
       const gap=a-(mark.left+mark.width*162/192);
       const label=el.parentElement.getBoundingClientRect();
       const crosses=[...document.querySelectorAll('.customer-boot-paws-v474 svg[data-lane=cross]')];
       return Math.abs(a-b)<=1&&gap>=6&&gap<=11&&a>0&&right<=innerWidth-12&&
         crosses.every(paw=>paw.getBoundingClientRect().bottom<label.top);
     }), 'painted C/p align and sit 6–11px from the visible paw with no clipping or trail overlap');
     assert(await page.locator('#loading').evaluate(el=>{
       const gradient=getComputedStyle(el).backgroundImage;
       return gradient.includes('rgb(188, 93, 123)')&&gradient.includes('rgb(238, 154, 96)')&&
         getComputedStyle(document.body).backgroundColor==='rgb(119, 55, 98)';
     }), 'icon palette and flush app-controlled top canvas');
     const tracks=page.locator('#loading .customer-boot-paws-v474');
     assert(await tracks.isVisible(),'existing peripheral paw lanes remain visible');
     assert.equal(await tracks.locator('svg').count(),24);
     assert.equal(await tracks.locator('svg[data-lane=cross]').count(),0);
     for(const lane of ['up','down'])assert(await tracks.locator('svg[data-lane='+lane+']').evaluateAll((paws)=>paws.length===12&&paws.every((paw,i)=>!i||((paw.dataset.lane==='up'? -1:1)*(parseFloat(paw.style.top)-parseFloat(paws[i-1].style.top))>0&&parseFloat(paw.style.getPropertyValue('--step'))>parseFloat(paws[i-1].style.getPropertyValue('--step'))))),lane+' sequence moves in original direction');
     assert.equal(await tracks.locator('svg').first().evaluate(el=>getComputedStyle(el).animationName==='none'),mode==='reduced');
     assert.equal(await tracks.locator('svg').first().evaluate(el=>getComputedStyle(el).fill),'rgb(218, 186, 222)');
     assert.equal(await page.locator('.customer-boot-aria-v482').isHidden(),true);
     assert.equal(await page.locator('.bellin-first-mark').count(),0,'no generic launch paw');
     assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#773762');
     assert.deepEqual(await page.evaluate(()=>{const root=document.documentElement;root.style.setProperty('--bellin-launch-safe-top','59px');window.dispatchEvent(new Event('pageshow'));const mask=getComputedStyle(root,'::after');const measured=[getComputedStyle(root).backgroundColor,getComputedStyle(document.body).backgroundColor,mask.backgroundColor,mask.height];root.style.removeProperty('--bellin-launch-safe-top');return measured;}),['rgb(119, 55, 98)','rgb(119, 55, 98)','rgb(119, 55, 98)','59px']);
     if(process.env.BELLA_REVIEW_DIR&&width===390&&engine===webkit&&mode==='ready'){
       await page.locator('.bellin-mark img').evaluate(img=>img.decode());
       await page.screenshot({path:process.env.BELLA_REVIEW_DIR+'/start-motion.png'});
       await page.locator('.bellin-mark').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
       await page.screenshot({path:process.env.BELLA_REVIEW_DIR+'/start.png'});
     }
   }else assert.equal(await page.locator('.bellin-intro').isVisible(),false);
   if(mode==='slow')await page.waitForTimeout(1450);
   assert.equal(await page.evaluate(()=>typeof window.deferBellinBootHide==='function'),false,'authenticated bootstrap has no animation hold');
   await page.evaluate(()=>window.__finishBoot());
   await page.locator(['ready','quick','slow','reduced','ordinary-ready'].includes(mode)?'#appView #bookingTab':mode==='login'?'#authView':'#startupRecoveryV359').waitFor({timeout:6000});
   await page.locator('#loading').waitFor({state:'hidden',timeout:4500});
   assert.equal(await page.locator('.bellin-intro').isVisible(),false);
   assert.notEqual(await page.locator('meta[name=theme-color]').getAttribute('content'),'#773762');
   const willReveal=['ready','quick','slow'].includes(mode);
   if(willReveal)await page.waitForFunction(()=>window.__bellinOverviewReveals.length===1,null,{timeout:3500});
   const reveals=await page.evaluate(()=>window.__bellinOverviewReveals);
   assert.equal(reveals.length,willReveal?1:0,'reveal only after a normal successful pilot cold boot');
   if(willReveal){
     const reveal=reveals[0];
     assert.match(reveal.frames[0].transform,/^scale\(0?\.955\)$/);
     assert.equal(reveal.frames[1].transform,'scale(1)');
     assert.equal(Number(reveal.frames[0].opacity),.14);
     assert.equal(reveal.duration,380);
     assert(reveal.loadingHidden&&reveal.underlyingReady,'visible overview animates after loader is hidden');
     if(process.env.BELLA_REVIEW_DIR&&width===390&&engine===webkit&&mode==='ready')
       await page.screenshot({path:process.env.BELLA_REVIEW_DIR+'/overview-arrival.png'});
     await page.locator('#bookingTab[data-bellin-arrival]').waitFor({state:'detached'});
     const after=await page.locator('.bottom-nav').evaluate(dock=>{
       const bounds=dock.getBoundingClientRect();
       return {rect:[bounds.x,bounds.y,bounds.width,bounds.height],transform:getComputedStyle(dock).transform};
     });
     assert.deepEqual(after.rect,reveal.dock,'bottom dock stays fixed during overview zoom');
     assert.equal(after.transform,reveal.dockTransform);
   }
 }
}



async function verifyRememberedBellinFirstPaint(page,engine){
 const id='synthetic-overview-owner',hintKey='chvo.customer.boot-art.v1',sessionKey='chvostikovo_customer_session';
 await page.addInitScript(({id,hintKey,sessionKey})=>{
  const mode=new URLSearchParams(location.search).get('launchHintTest');if(!mode)return;
  Object.defineProperty(navigator,'standalone',{value:true});
  if(['seed','inline-css','logout-seed'].includes(mode)){localStorage.removeItem(hintKey);localStorage.setItem(sessionKey,JSON.stringify({user:{id},access_token:'fixture',refresh_token:'session',expires_at:4102444800}));}
  if(mode==='mismatch')localStorage.setItem(sessionKey,JSON.stringify({user:{id:'synthetic-browser'},access_token:'fixture',refresh_token:'session',expires_at:4102444800}));
  localStorage.setItem('chvo.customer.theme.v1',mode==='remembered-dark'?'dark':'light');
  let done;const pending=new Promise(resolve=>{done=resolve;});window.__releaseLaunch=done;
  const original=window.fetch;window.__launchWrites=0;
  window.fetch=async(url,opts={})=>{
   if(!String(url).includes('/customer-portal-api'))return original(url,opts);
   if(opts.method==='POST'){window.__launchWrites++;return original(url,opts);}
   await pending;return new Response(JSON.stringify({profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:[{id:1,name:'Bella',owner_id:1}],messages:[],passes:[],requests:[],reservations:[],notifications:[],vaccinations:[],vaccination_proofs:[],visits:[],monthly_totals:[],availability:{days:[]}}),{status:200});
  };
 },{id,hintKey,sessionKey});
 const measure=()=>{
  const root=document.documentElement,el=document.getElementById('loading'),paw=el.querySelector('.bellin-mark img');
  root.style.setProperty('--bellin-launch-safe-top','59px');
  const css=getComputedStyle(el),mask=getComputedStyle(root,'::after'),pc=getComputedStyle(paw);
  const tracks=el.querySelector('.customer-boot-paws-v474');window.__firstTrackNode=tracks;window.__firstTrackAnimation=tracks.querySelector('svg').getAnimations()[0];window.__firstBrandNode=el.querySelector('.bellin-intro');window.__firstRememberedPaint={gradient:css.backgroundImage,root:getComputedStyle(root).backgroundColor,body:getComputedStyle(document.body).backgroundColor,meta:document.querySelector('meta[name=theme-color]').content,status:document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]').content,mask:mask.backgroundColor,maskHeight:mask.height,paw:paw.getAttribute('src').startsWith('data:image/png;base64,'),pawWidth:paw.offsetWidth,center:getComputedStyle(el.querySelector('.bellin-intro')).display,aria:getComputedStyle(el.querySelector('.customer-boot-aria-v482')).display,tracks:getComputedStyle(tracks.parentElement).display,trackCount:tracks.querySelectorAll('svg').length,trackAnimation:getComputedStyle(tracks.querySelector('svg')).animationName,pilot:root.hasAttribute('data-bella-redesign'),hint:localStorage.getItem('chvo.customer.boot-art.v1')};
  root.style.removeProperty('--bellin-launch-safe-top');
 };
 for(const mode of ['seed','remembered','remembered-dark','mismatch','inline-css','logout-seed','logout']){
  const explicit=['seed','inline-css','logout-seed'].includes(mode),dark=mode==='remembered-dark',brand=!['mismatch','logout'].includes(mode);
  if(mode==='inline-css')await page.route('**/loading-design.css*',r=>r.abort(),{times:1});
  await page.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:'('+measure.toString()+')();\n'+fs.readFileSync('app.js','utf8')}),{times:1});
  await page.goto('https://inbox.fixture/?launchHintTest='+mode+(explicit?'&bellin-start=1':''),{waitUntil:'domcontentloaded'});
  const first=await page.evaluate(()=>window.__firstRememberedPaint);
  assert(!first.pilot,'launch art is never a presentation entitlement');
  if(brand){
   assert(first.gradient.includes('rgb(119, 55, 98)')&&first.root==='rgb(119, 55, 98)'&&first.body==='rgb(119, 55, 98)'&&first.meta==='#773762'&&first.mask==='rgb(119, 55, 98)'&&first.maskHeight==='59px'&&first.status==='black-translucent'&&first.paw===true&&first.pawWidth>=48&&first.center==='grid'&&first.aria==='none'&&first.tracks==='block'&&first.trackCount===24&&first.trackAnimation==='customer-boot-walk-v474',JSON.stringify({mode,first}));
   await page.locator('#loading .bellin-intro').waitFor({timeout:3800});
   assert.equal(await page.evaluate(()=>window.__firstBrandNode===document.querySelector('#loading .bellin-intro')),true,'parser and JS use the same brand node');
   assert.equal(await page.evaluate(()=>window.__firstTrackNode===document.querySelector('#loading .customer-boot-paws-v474')&&window.__firstTrackAnimation===window.__firstTrackNode.querySelector('svg').getAnimations()[0]),true,'the original paw lanes and animation survive parser handoff');
   assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#773762');
   assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(119, 55, 98)');
   if(process.env.BELLA_LAUNCH_SHOTS&&mode==='remembered')await page.screenshot({path:process.env.BELLA_LAUNCH_SHOTS+'/'+engine.name()+'-remembered-brand.png'});
  }else{
   assert.equal(first.meta,'#e1c9e6');assert.equal(first.hint,null,'different account or logout cannot reuse the old hint');
  }
  await page.evaluate(()=>window.__releaseLaunch());
  await page.locator('#loading').waitFor({state:'hidden',timeout:6500});
  assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),dark?'#131216':'#e1c9e6',mode+' route palette after real loading');
  await page.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await page.locator('#loading .bellin-intro').isVisible(),false,'resume never replays launch');
  assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),dark?'#131216':'#e1c9e6');
  if(brand){
   await page.waitForFunction(()=>window.customerBellinBookingPreview?.()===true);
   const hint=await page.evaluate(k=>localStorage.getItem(k),hintKey);assert.match(hint,/^[a-f0-9]{16}$/);assert(!hint.includes(id)&&!hint.includes('fixture'),'no raw account or credential persisted in artwork hint');
  }else assert.equal(await page.locator('html').getAttribute('data-bella-redesign'),null);
  if(mode==='logout-seed'){
   await page.evaluate(()=>{const original=state.session;saveSession({...original,user:{id:'synthetic-other-owner'}},true);});
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),hintKey),null,'actual account change clears artwork hint');
   await page.evaluate(()=>clearSession());
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),hintKey),null,'actual logout clears artwork hint');
  }
  assert.equal(await page.evaluate(()=>window.__launchWrites),0,'no write required to remember artwork');
  console.log('PASS actual remembered first paint',engine.name(),mode,JSON.stringify({first,route:dark?'dark':'light'}));
 }
}

async function verifySignedOutBellinEntry(page){
 const csp=JSON.parse(fs.readFileSync('vercel.json','utf8')).headers.find(rule=>rule.source==='/').headers.find(item=>item.key==='Content-Security-Policy').value;
 // Exact v591 already fell back on slow local WebKit asset delivery. Freeze fixture time during parser delivery and advance existing timeouts explicitly.
 const clockStart=new Date('2026-12-29T10:00:00Z');await page.clock.install({time:clockStart});await page.clock.pauseAt(new Date(clockStart.getTime()+100));
 await page.route('**/?entryTest=*',r=>r.fulfill({body:fs.readFileSync('index.html'),contentType:'text/html',headers:{'Content-Security-Policy':csp}}));
 await page.addInitScript(()=>{
   const mode=new URLSearchParams(location.search).get('entryTest');
   localStorage.removeItem('chvostikovo_customer_session');
   localStorage.removeItem('chvostikovo_pending_login_email');
   sessionStorage.removeItem('chvostikovo_customer_session');
   Object.defineProperty(navigator,'standalone',{value:mode!=='regular-tab'});
   if(mode==='offline')Object.defineProperty(navigator,'onLine',{value:false});
   if(mode==='pending-login')localStorage.setItem('chvostikovo_pending_login_email','fixture@example.test');
 });
 for(const mode of ['standalone','pending-login','go-offline','reduced','offline','recovery-error','ordinary-entry','regular-tab','missing-design','late-design']){
   await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'});
   if(mode==='missing-design')await page.route('**/customer-design.js*',r=>r.abort(),{times:1});
   if(mode==='late-design'){
     let reached,release;const requested=new Promise(resolve=>{reached=resolve;});const hold=new Promise(resolve=>{release=resolve;});
     await page.route('**/customer-design.js*',async r=>{reached();await hold;return r.fulfill({contentType:'text/javascript',body:syntheticDesign});},{times:1});
     await page.goto('https://inbox.fixture/?entryTest=late-design&bellin-start=1',{waitUntil:'commit'});await requested;
     assert(await page.locator('#loading').isVisible(),'optional design has not arrived; real watchdog is pending');
     await page.clock.runFor(219);assert(await page.locator('#loading').isVisible(),'watchdog cannot fire before 220ms');
     await page.clock.runFor(1);assert(!await page.locator('#loading').isVisible(),'real 220ms design watchdog reveals auth');
     release();await page.waitForLoadState('domcontentloaded');assert(await page.locator('#authView').isVisible());assert.equal(await page.locator('#loading .bellin-intro').isVisible(),false,'late optional script cannot replay entry');continue;
   }
   if(mode==='standalone'){
     const measure=()=>{
       const el=document.querySelector('#loading');
       window.__firstLoader=[getComputedStyle(el).backgroundImage.includes('rgb(119, 55, 98)'),getComputedStyle(el.querySelector('.customer-boot-aria-v482')).display,getComputedStyle(el.querySelector('.bellin-intro')).display,el.querySelector('.bellin-mark img').getAttribute('src').startsWith('data:image/png;base64,'),document.querySelector('meta[name=theme-color]').content,getComputedStyle(document.documentElement).backgroundColor];
     };
     await page.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:'('+measure.toString()+')();\n'+fs.readFileSync('app.js','utf8')}),{times:1});
   }
   const marker=mode==='ordinary-entry'?'':'&bellin-start=1';
   const hash=mode==='recovery-error'?'#error=1':'';
   await page.goto('https://inbox.fixture/?entryTest='+mode+marker+hash,{waitUntil:'domcontentloaded'});
   const splash=page.locator('#loading .bellin-intro');
   const auth=page.locator('#authView');
   if(['standalone','pending-login','go-offline'].includes(mode)){
     await splash.waitFor({timeout:3500});
     assert(await auth.evaluate(el=>el.inert),'auth is shown underneath, but cannot take focus during splash');
     assert.equal(await page.locator('#loading .customer-boot-paws-v474 svg[data-lane]').count(),24);assert.equal(await page.locator('.customer-boot-v474').isVisible(),true);assert.equal(await page.locator('.customer-boot-aria-v482').isHidden(),true);
     assert.equal(await page.locator('meta[name=apple-mobile-web-app-status-bar-style]').getAttribute('content'),'black-translucent');
     assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#773762');
     assert.equal(await splash.locator('.bellin-mark b').textContent(),'Chvostíkovo');
     assert.equal(await page.evaluate(()=>state.session),null,'presentation never creates a session');
     if(mode==='go-offline')await page.evaluate(()=>dispatchEvent(new Event('offline')));
   }
   await page.clock.runFor(1500);
   await page.locator('#loading').waitFor({state:'hidden',timeout:3600});
   await auth.waitFor({state:'visible'});
   assert.equal(await splash.isVisible(),false);
   assert.equal(await auth.evaluate(el=>el.inert),false);
   assert.equal(await auth.getAttribute('data-auth-mode'),'login',mode);
   assert(await page.locator('#loginForm').isVisible(),mode);
   assert(!await page.locator('#signupForm').isVisible(),mode);
   if(mode==='standalone'){
     assert.deepEqual(await page.evaluate(()=>window.__firstLoader),[true,'none','grid',true,'#773762','rgb(119, 55, 98)'],'gradient, centered paw and native canvas before the app script starts');
     await page.locator('#showSignup').click();
     assert(await page.locator('#signupForm').isVisible());
     assert.equal(await auth.getAttribute('data-auth-mode'),'signup');
     await page.evaluate(()=>dispatchEvent(new Event('pageshow')));
     assert.equal(await splash.isVisible(),false,'resume and changing auth modes never replay the intro');
   }
 }
}
