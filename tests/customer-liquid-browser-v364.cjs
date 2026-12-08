const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const {PNG}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/pngjs');
async function assertPawsTransmit(page,selector,background){
 const target=page.locator(selector).first();await target.scrollIntoViewIfNeeded();
 const a=PNG.sync.read(await target.screenshot({animations:'disabled'}));
 const saved=await page.locator(background).evaluate(el=>{const previous=el.getAttribute('style');el.style.setProperty('background-image','none','important');return previous;});
 const b=PNG.sync.read(await target.screenshot({animations:'disabled'}));
 await page.locator(background).evaluate((el,saved)=>{if(saved===null)el.removeAttribute('style');else el.setAttribute('style',saved);},saved);
 assert.equal(a.width,b.width);assert.equal(a.height,b.height);let visible=0,max=0;
 for(let y=12;y<a.height-12;y++)for(let x=12;x<a.width-12;x++){let delta=0;for(let c=0;c<3;c++)delta+=Math.abs(a.data[(y*a.width+x)*4+c]-b.data[(y*b.width+x)*4+c]);max=Math.max(max,delta);if(delta>=8)visible++;}
 assert(visible>=20&&max>=8,selector+' must visibly transmit actual background paws: '+JSON.stringify({visible,max}));console.log('PASS actual paw transmission',selector,{visible,max});
}

const {test,after}=require('node:test');
const output=process.env.V3_SCREENSHOTS||'/tmp';fs.mkdirSync(output,{recursive:true});
 const packed=process.env.PACKED_CHROMIUM?require(process.env.PACKED_CHROMIUM):null;
 const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:packed?packed.args:['--no-sandbox']});
let browserPromise;
async function createScenario(dogs,width){
 const browser=await(browserPromise||=launch());
  const height=width===844?390:844,context=await browser.newContext({viewport:{width,height},isMobile:width<1280,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/138.0.0.0 Mobile Safari/537.36'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);if(url.hostname==='inbox.fixture'&&fs.existsSync(f))await route.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'});else if(url.pathname.includes('/storage/'))await route.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4AWP4DwQACfsD/c8LaHIAAAAASUVORK5CYII=','base64'),contentType:'image/png'});else await route.fulfill({body:'[]',contentType:'application/json'});});
  await page.addInitScript(()=>{const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);
  // The optical host adds the approved final dock dimensions asynchronously.
  // Capture the baseline only after that real DOM state, not a fixed delay.
  await page.waitForFunction(()=>document.querySelector('.bottom-nav.lg-v3-host > .lg-v3-material[data-renderer="fallback"]'));
 const nav=await page.locator('.bottom-nav').boundingBox();
 return {page,context,height,errors,nav};
}
async function prepareNotice(page){
  await page.evaluate(()=>{window.__noticeFixture=[{id:1,active:true,title:'Zbierka',body:'Synthetic full article',valid_from:'2020-01-01'}];return loadAnnouncements(true);});
}
const scenarios={
"navigation":async({page,context,height,errors,nav},dogs,width)=>{
  assert.equal(await page.locator('#designTicket').count(),0,'no single entry card in the DOM');
  assert.equal(await page.locator('#navBooking').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(204, 73, 5)','light overview and reservation share the unified selection orange');
  const dogDock=page.locator('#bookingDockDogV485'),homeDock=page.locator('#navBooking');
  const dogPaint=()=>dogDock.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el.lastElementChild).color]);
  await dogDock.click();
  await page.locator('#bookingDockMenuV485[open]').waitFor();
  assert.deepEqual(await dogPaint(),['rgb(204, 73, 5)','rgb(255, 255, 255)'],'light My dog uses the calendar orange and white label for regular users');
  assert.equal(await homeDock.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','only one destination is highlighted');
  await homeDock.click();
  await page.locator('#bookingDockMenuV485[open]').waitFor({state:'hidden'});

  const visibleDock=await page.locator('.bottom-nav>:is(button,a)').evaluateAll(els=>els.filter(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(e=>({id:e.id,h:e.getBoundingClientRect().height,w:e.getBoundingClientRect().width})));assert.deepEqual(visibleDock.map(e=>e.id),['navBooking','bookingDockDogV485','customerMessagesV363','customerShopV414','bookingDockSettingsV485']);assert(visibleDock.every(e=>e.h>=44&&e.h<=48&&e.w>=44),'five original accessible targets');assert.equal(await page.locator('#customerMessagesV363 use').getAttribute('href'),'#ci-dock-message-v442');
  assert(Math.max(...visibleDock.map(e=>e.w))-Math.min(...visibleDock.map(e=>e.w))<2,'equal widths after moving booking out of the dock');assert.equal(await page.locator('.bottom-nav').evaluate(el=>el.parentElement.tagName),'BODY');
  assert.equal(await page.locator('#navBookAddV220').isVisible(),false);
  assert(await page.locator('#bookingOverviewActionV485').isVisible());
  assert(await page.locator('#bookingDockDogV485>span:last-child').evaluate(el=>el.scrollWidth<=el.clientWidth),'dog label fits');


},
"profile":async({page,context,height,errors,nav},dogs,width)=>{
  for(const sex of ['female','male']){
   await page.evaluate(sex=>{state.data.dogs[0].sex=sex;renderDog();},sex);await page.waitForTimeout(60);
   const style=await page.locator('#bookingDogProfile').evaluate(el=>({frame:getComputedStyle(el).borderColor,width:getComputedStyle(el).borderWidth,bg:getComputedStyle(el).backgroundColor}));
   assert.equal(style.width,'0px');
   if(dogs===1)assert.equal(style.bg,sex==='male'?'rgba(135, 190, 240, 0.39)':'rgba(245, 154, 201, 0.39)');
   const name=await page.locator(dogs===1?'#bookingDogName':'.dual-dog-name-v241').first().evaluate(el=>({stroke:getComputedStyle(el).webkitTextStrokeWidth,color:getComputedStyle(el).color,size:getComputedStyle(el).fontSize}));assert.equal(name.stroke,'0px');assert(name.color!=='rgb(255, 255, 255)');
  }
  if(dogs===1){
   const photo=await page.locator('#bookingDogAvatar').boundingBox(),image=await page.locator('#bookingDogAvatar img').boundingBox(),info=await page.locator('.dog-overview-content').boundingBox();assert(Math.abs(photo.height-info.height)<1,'photo and information equal height');assert(image.width>=photo.width-8&&image.height>=photo.height-8,'photo fills frame including corners');assert.equal(await page.locator('#bookingDogAvatar img').evaluate(el=>getComputedStyle(el).borderRadius),'0px');assert(Math.abs(photo.y-info.y)<1,'aligned profile panels');
   const layout=await page.locator('.dog-overview-content').evaluate(el=>{
    const b=el.getBoundingClientRect();return [...el.querySelectorAll('#bookingDogName,button,button svg,button .overview-icon')].filter(x=>x.getBoundingClientRect().width).map(x=>{const r=x.getBoundingClientRect();return {id:x.id||x.tagName,left:r.left-b.left,right:b.right-r.right,top:r.top-b.top,bottom:b.bottom-r.bottom};});
   });
   assert(layout.every(x=>x.left>=-1&&x.right>=-1&&x.top>=-1&&x.bottom>=-1),JSON.stringify(layout));
   const fonts=await page.locator('#bookingVaccinationStatus>span:last-child,#bookingVisitCount>span:last-child,#bookingGradebook>span:last-child').evaluateAll(els=>els.map(el=>getComputedStyle(el).fontSize));assert.equal(fonts.length,3);assert.equal(new Set(fonts).size,1,'three equal information fonts');
  }
  if(dogs===2){const fonts=await page.locator('.dual-dog-info-v254').first().evaluate(el=>[...el.querySelectorAll('.dual-dog-status-v254>span:last-child,.dual-dog-visits-v254,.dual-dog-grades-v254')].map(x=>getComputedStyle(x).fontSize));assert.equal(fonts.length,2,'dual dog overview keeps only vaccination and visits');assert.equal(await page.locator('.dual-dog-grades-v254').count(),0,'gradebook remains in My dog menu, not in paired cards');assert.equal(new Set(fonts).size,1,'dual information font parity');
   for(const panel of await page.locator('.dual-dog-panel-v254').all()){
    const metrics=await panel.evaluate(el=>{const box=el.getBoundingClientRect(),info=el.querySelector('.dual-dog-info-v254'),i=info.getBoundingClientRect(),photo=el.querySelector('.dual-dog-picture-v241').getBoundingClientRect(),name=el.querySelector('.dual-dog-name-v241').getBoundingClientRect();return {width:box.width,info:i.width,topGap:photo.top-box.top,photo:photo.width,nameOverlap:name.top<photo.bottom&&name.bottom>photo.bottom,align:[...info.querySelectorAll('button')].map(b=>getComputedStyle(b).textAlign)}});
    assert(Math.abs(metrics.width-metrics.info-14)<2,'info fills panel width with equal gutters');assert(metrics.topGap>=9,'tinted padding extends above photo');assert(metrics.nameOverlap,'name plaque overlaps photo bottom');assert(metrics.align.every(a=>a==='left'),'information aligned left');if(width===390||width===430)assert(metrics.photo>128,'larger dual photos');
    const visual=await panel.evaluate(el=>{const p=el.querySelector('.dual-dog-picture-v241').getBoundingClientRect(),name=el.querySelector('.dual-dog-name-v241'),n=name.getBoundingClientRect(),info=el.querySelector('.dual-dog-info-v254');return{square:Math.abs(p.width-p.height),bg:getComputedStyle(info).backgroundColor,nameBg:getComputedStyle(name).backgroundColor,center:Math.abs(n.left+n.width/2-p.left-p.width/2),nameWidth:n.width,photoWidth:p.width};});assert(visual.square<1,'photo and placeholder stay square');assert.equal(visual.bg,'rgba(0, 0, 0, 0)','refractive card transparent white base, with bright sheen');assert.equal(visual.nameBg,'rgba(255, 255, 255, 0.94)','white name plaque');assert(visual.center<1,'centered name plaque');assert(visual.nameWidth<visual.photoWidth*.9,'content-width name plaque');
   }
  }
  await page.waitForFunction(single=>!!document.querySelector(single?'.dog-overview-content':'.dual-dog-info-v254')?.querySelector('.lg-v3-material'),dogs===1);
  const panel=await page.locator(dogs===1?'.dog-overview-content':'.dual-dog-info-v254').first().evaluate((el,single)=>({border:getComputedStyle(el).borderLeftWidth,blur:getComputedStyle(el.querySelector('.lg-v3-material')).backdropFilter}),dogs===1);if(dogs===1)assert.equal(panel.border,'0px');assert.match(panel.blur,/blur\((?:3|0\.65)px\)/,'information panel uses Safari fallback or measured SVG refraction');
  await page.evaluate(()=>{state.data.dogs[0].sex='female';state.data.dogs[0].name='Alexandriana Veľmi dlhé meno';renderDog();});
  // afterRenderDog schedules the actual presentation update in rAF.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'long name no horizontal overflow');if(dogs===1){const p=await page.locator('#bookingDogAvatar').boundingBox(),i=await page.locator('.dog-overview-content').boundingBox();assert(Math.abs(p.height-i.height)<1,'long name keeps matching panel heights');}

},
"menu":async({page,context,height,errors,nav},dogs,width)=>{
  await page.evaluate(()=>{state.data.dogs[0].sex='male';renderDog();});
  const backgrounds=await page.evaluate(()=>[document.documentElement,document.body].map(el=>getComputedStyle(el).backgroundColor));assert.equal(backgrounds[0],backgrounds[1]);
  await require('./liquid-v3-fixture.cjs').openLegacySettings(page);assert(await page.evaluate(()=>document.documentElement.classList.contains('customer-liquid-v364')));
  await page.waitForSelector('#menuContact>.lg-v3-material',{state:'attached'});
  const menu=await page.locator('#menuContact').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderWidth,blur:getComputedStyle(el).backdropFilter}));assert.equal(menu.bg,'rgba(0, 0, 0, 0)');assert.equal(await page.locator('#menuContact>.lg-v3-material').count(),1,'menu has its own optical layer');assert.equal(menu.border,'1px','new compact liquid Menu cards have their approved white outline');assert.equal(await page.locator('#customerMenuPrimaryV432').evaluate(el=>getComputedStyle(el).borderWidth),'1px','the grouped Menu has a single white outer frame');assert.equal(menu.blur,'none');const railStyle=await page.locator('.bottom-nav').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).backdropFilter}));assert.equal(railStyle.bg,'rgba(0, 0, 0, 0)','unfiltered fixed nav uses a paint-only glass layer');assert.equal(railStyle.blur,'none');const railGlass=await page.locator('.bottom-nav>.lg-v3-material').evaluate(el=>getComputedStyle(el).backdropFilter);assert.equal(railGlass,'blur(15px) saturate(1.15)','the dock keeps its approved lighter inner backdrop glass while Menu is open');assert.equal(await page.locator('.bottom-nav>.lg-v3-material').getAttribute('data-renderer'),'fallback');assert.equal(await page.locator('.bottom-nav .lg-v3-output').count(),0);assert.equal(await page.locator('.bottom-nav').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'19px');assert.equal(await page.locator('#bookingDockSettingsV485').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'13px');assert((await page.locator('.customer-social-instagram-v223').evaluate(el=>getComputedStyle(el).boxShadow)).includes('inset'));assert((await page.locator('.customer-social-facebook-v223').evaluate(el=>getComputedStyle(el).boxShadow)).includes('inset'));
  assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'menu rail stable');
  await page.locator('#menuSettingsGroup>summary').click();assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'expanded menu rail stable');await page.locator('#menuSettingsGroup>summary').click();
  assert.equal(await page.locator('#menuBuildVersion').textContent(),'Beta '+JSON.parse(fs.readFileSync('version.json')).version);
  assert(await page.locator('#menuBuildVersion').evaluate(el=>!!el.closest('#menuSettingsGroup')));
  if(dogs===1){
   // The social card moved to Overview. Give the now-shorter Menu a
   // synthetic tail so native swipe/scroll-lock recovery can still be measured.
   await page.evaluate(()=>{const tail=document.createElement('div');tail.id='menuScrollFixture';tail.style.height='800px';tail.setAttribute('aria-hidden','true');document.getElementById('menuTab').append(tail);});
   await page.locator('#menuDogGroup>summary').click();
   for(const mode of ['details','vaccinations']){
    await page.locator(mode==='details'?'#menuDogDetails':'#menuVaccinations').click();await page.waitForTimeout(70);
    const modal=await page.locator('#dogDetailsModal').boundingBox();assert.equal(modal.y,0);assert.equal(modal.height,height);assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).display),'block','root stays block while editor opens');
    assert.equal(await page.locator('.bottom-nav').evaluate(el=>getComputedStyle(el).visibility),'hidden');
    const editorScrolls=await page.locator('#dogDetailsModal .dog-details-card').evaluate(async el=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));el.scrollTop=el.scrollHeight;return el.scrollHeight<=el.clientHeight||el.scrollTop>0;});assert(editorScrolls,'long editor scrolls');
    await page.locator('#dogDetailsClose').click();await page.waitForTimeout(70);
    await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(40);const touch=await context.newCDPSession(page),start=Math.round(height*.7),x=Math.round(width/2);await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});for(let y=start-10;y>=Math.max(50,start-260);y-=10){await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});await page.waitForTimeout(16);}await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();await page.waitForTimeout(90);
    assert(await page.evaluate(()=>scrollY>0),'Menu scroll restored after '+mode);assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'rail stable after '+mode);
   }
   await page.evaluate(()=>{document.getElementById('menuScrollFixture').remove();window.scrollTo(0,0);});
  }
  if(width===390){await assertPawsTransmit(page,'#menuContact','body');await page.evaluate(()=>scrollTo(0,0));}
  if(width===390)await page.screenshot({path:path.join(output,'glass-v369-menu-'+dogs+'.png')});
  await page.locator('#navBooking').click();


},
"pass":async({page,context,height,errors,nav},dogs,width)=>{
  await page.evaluate(()=>{state.data.dogs[0].sex='female';renderDog();});
  for(const status of ['active','queued']){
   await page.evaluate(status=>{state.data.passes=[{id:1,dog_id:1,dog_ids:[1,2],total_entries:10,used_entries:status==='queued'?0:6,status,valid_until:'2099-12-31'}];renderPassSummary();renderDog();},status);
   assert(await page.locator('#designTicket').isVisible());
   const validity=page.locator('#designTicket .design-validity');if(await validity.count()){const st=await validity.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderTopWidth,color:getComputedStyle(el).color}));assert.equal(st.color,'rgb(36, 118, 70)');assert.notEqual(st.bg,'rgba(0, 0, 0, 0)','approved green validity badge');assert.equal(st.border,'1px');assert.equal(await validity.evaluate(el=>el.parentElement.id),'designTicket');}
   for(const selector of ['#designTicket','#designNearest'])assert.match(await page.locator(selector).evaluate(el=>getComputedStyle(el).boxShadow),/rgba\(89, 58, 40, 0\.16\)/);assert((await page.locator('#designTicket').textContent()).includes('10'));assert.equal(await page.locator('.design-paws>span').count(),10);const divider=await page.locator('.design-paws').evaluate(el=>({style:getComputedStyle(el).borderBottomStyle,width:getComputedStyle(el).borderBottomWidth}));assert.equal(divider.style,'dashed');assert.equal(divider.width,'2px');if(width===390&&status==='active')await page.screenshot({path:path.join(output,'glass-v369-pass-active-'+dogs+'.png')});
  }
  assert(await page.locator('#customerMessagesV363').isVisible()&&await page.locator('#customerShopV414').isVisible(),'messages and external shop dock actions remain visible after pass changes');
  if(width===390){await assertPawsTransmit(page, dogs===1?'.dog-overview-content':'.dual-dog-info-v254','body');await assertPawsTransmit(page,'#designTicket','body');await assertPawsTransmit(page,'#designNearest','body');await page.evaluate(()=>scrollTo(0,0));}
  await page.waitForTimeout(80);if(width===390){
   await page.screenshot({path:path.join(output,'customer-liquid-v3-overview-'+dogs+'.png'),animations:'disabled'});
  }
  await page.evaluate(()=>{state.data.passes=[];renderPassSummary();renderDog();state.data.dogs[0].name='Alexandriana Veľmi dlhé meno';renderDog();});assert.equal(await page.locator('#designTicket').count(),0);

},
"calendar":async({page,context,height,errors,nav},dogs,width)=>{
  await page.evaluate(()=>{state.data.dogs[0].sex='female';state.data.dogs[0].name='Alexandriana Veľmi dlhé meno';renderDog();});
  await page.evaluate(()=>{window.__calendarTestNowV442='2099-01-01T09:00:00.000Z';bratislavaToday=()=> '2099-01-01';state.data.availability={days:Array.from({length:15},(_,i)=>({date:'2099-01-'+String(5+i+Math.floor(i/5)*2).padStart(2,'0'),available:8,capacity:10,occupied:2,bookings_open:true,dogs:[]}))};});await page.locator('#bookingOverviewActionV485').click();await page.waitForTimeout(100);
  assert.equal(await page.locator('#navBooking').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(204, 73, 5)','overview remains the active dock destination while the booking overlay is open');
  assert.equal(await page.locator('#designCapacityLegend').count(),0);assert.equal(await page.locator('#designMyBookings').count(),0,'booking page does not repeat Overview reservations');assert(await page.locator('#bookingPickerDaysV37').isVisible());assert.equal(await page.locator('#bookingPickerV37').evaluate(el=>getComputedStyle(el).backgroundColor),await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor));
  assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'reservation rail stable');const firstWeekFrame=page.locator('#bookingPickerDaysV37');const frame=await firstWeekFrame.evaluate(el=>({padding:parseFloat(getComputedStyle(el).paddingTop),shadow:getComputedStyle(el).boxShadow}));assert(frame.padding>=10,'calendar group has safe outer inset');
  const bounds=await page.locator('#bookingPickerDaysV37').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));assert(bounds.scroll<=bounds.width+1);assert(frame.shadow.includes('inset'),'visible week/group boundary');assert((await page.locator('.booking-day-v37').first().evaluate(el=>getComputedStyle(el).boxShadow)).includes('inset'),'day boundary');
  if(width===390){await assertPawsTransmit(page,'#bookingPickerDaysV37','#bookingPickerV37');assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'nav stable after calendar pixel check');assert(await page.locator('.bottom-nav').isVisible(),'nav visible after calendar pixel check');}
  // A full next month is a real five-column calendar, including split month boundaries.
  await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-26T09:00:00.000Z';bratislavaToday=()=> '2026-11-26';const days=[];for(let d=new Date('2026-11-23T12:00:00Z');d<=new Date('2026-12-31T12:00:00Z');d.setUTCDate(d.getUTCDate()+1)){if(d.getUTCDay()>=1&&d.getUTCDay()<=5)days.push({date:d.toISOString().slice(0,10),available:8,capacity:10,occupied:2,bookings_open:true,dogs:[]});}state.data.visits=[];state.data.availability={days};window.customerDesignRefreshCalendarV351();});
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-month-v438').count(),2);
  assert.equal(await page.locator('[data-date="2026-12-31"].booking-day-v37').count(),1);
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-later-v438').count(),0,'no merged bingo block');assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-row-v438').count(),6);
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-empty-v438').count(),1,'only the trailing Friday slot is empty');assert.equal(await page.locator('[data-week-from="2026-12-28"] .booking-day-v37').count(),4);assert.equal(await page.locator('[data-week-from="2026-12-28"] .calendar-empty-v438[aria-hidden=true]').count(),1);assert.equal(await page.locator('[data-week-from="2026-11-30"] .booking-day-v37').count(),5);assert.equal(await page.locator('[data-week-from="2026-11-30"] .booking-day-v37').first().getAttribute('data-date'),'2026-11-30');
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-weekletters-v438').count(),6);
  const weekly=await page.locator('#bookingPickerDaysV37 .calendar-row-v438').evaluateAll(rows=>rows.map(row=>{const letters=[...row.querySelectorAll('.calendar-weekletters-v438 span')],days=[...row.querySelectorAll('.booking-picker-week-days-v127>*')];return {letters:letters.map(x=>x.textContent).join(''),aligned:letters.length===days.length&&letters.every((el,i)=>Math.abs((el.getBoundingClientRect().left+el.getBoundingClientRect().width/2)-(days[i].getBoundingClientRect().left+days[i].getBoundingClientRect().width/2))<2),shadow:getComputedStyle(row).boxShadow,padding:parseFloat(getComputedStyle(row).paddingTop),line:parseFloat(getComputedStyle(row).borderTopWidth),adjacent:row.previousElementSibling?.classList.contains('calendar-row-v438')||false,y:row.getBoundingClientRect().top,bottom:row.getBoundingClientRect().bottom};}));
  assert(weekly.every(r=>r.letters==='PoUtStŠtPi'&&r.aligned&&r.shadow==='none'&&r.padding<=3),'each week has aligned labels without duplicated liquid frame');
  assert(weekly.slice(1).every((r,i)=>!r.adjacent||r.y-weekly[i].bottom>=5),'weekly rows visibly separated');
  assert(weekly.every(r=>r.line===(r.adjacent?1:0)),'subtle separator only between adjacent weekly rows, no full frames');
  // Thursday cutoff, delayed next-month unlock, and the crossing week stay consistent for one/two dogs.
  await page.evaluate(()=>{const days=state.data.availability.days;for(let d=new Date('2027-01-01T12:00:00Z');d<=new Date('2027-01-31T12:00:00Z');d.setUTCDate(d.getUTCDate()+1))if(d.getUTCDay()>=1&&d.getUTCDay()<=5)days.push({date:d.toISOString().slice(0,10),available:8,capacity:10,occupied:2,bookings_open:true,dogs:[]});window.__calendarTestNowV442='2026-11-26T18:59:00.000Z';window.customerDesignRefreshCalendarV351();});
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-row-v438[data-week-from="2026-11-23"]').count(),1,'Thursday 19:59 retains ending week');
  await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-26T19:00:00.000Z';document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-row-v438[data-week-from="2026-11-23"]').count(),0,'Thursday 20:00 hides ending week');
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-row-v438').first().getAttribute('data-week-from'),'2026-11-30');
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-month-v438').count(),1);
  assert.equal(await page.locator('[data-date="2026-12-31"].booking-day-v37').count(),1);
  assert.equal(await page.locator('[data-date="2027-01-01"].booking-day-v37').count(),0);
  await page.evaluate(()=>{window.__calendarTestNowV442='2026-11-27T09:00:00.000Z';state.data.availability.opening_preview=[{date:'2027-01-01',bookings_open:false},{date:'2027-01-06',bookings_open:null},{date:'2027-01-07',bookings_open:true}];window.customerDesignRefreshCalendarV351();});
  const rail=page.locator('.calendar-month-rail-v445');assert.equal(await rail.count(),1);assert.equal(await page.locator('.calendar-opening-preview-v445 [data-preview-date]').count(),21);assert.equal(await page.locator('[data-preview-date="2027-01-01"]').getAttribute('data-opening'),'closed');assert.equal(await page.locator('[data-preview-date="2027-01-06"]').getAttribute('data-opening'),'usual');assert.equal(await page.locator('.calendar-opening-preview-v445 button').count(),0);assert.equal(await page.locator('[data-date="2027-01-01"].booking-day-v37').count(),0);
  const controls=page.locator('.calendar-month-controls-v445');
  assert.equal(await controls.locator('button').count(),2,'approved month navigation has two arrows');
  assert.equal(await controls.locator('span').innerText(),'Posuňte doľava pre ďalší mesiac');
  const prev=controls.getByRole('button',{name:'Predchádzajúci mesiac'}),next=controls.getByRole('button',{name:'Nasledujúci mesiac'});
  assert(await rail.evaluate(el=>el.scrollWidth>el.clientWidth));
  await rail.evaluate(el=>{el.scrollLeft=0});
  await page.waitForFunction(()=>Math.abs(document.querySelector('.calendar-month-rail-v445').scrollLeft)<2);
  assert(await prev.isDisabled());assert(await next.isEnabled());
  await next.click();
  await page.waitForFunction(()=>{const el=document.querySelector('.calendar-month-rail-v445');return Math.abs(el.scrollLeft-(el.scrollWidth-el.clientWidth))<2});
  assert(await next.isDisabled());assert(await prev.isEnabled());
  await prev.click();
  await page.waitForFunction(()=>Math.abs(document.querySelector('.calendar-month-rail-v445').scrollLeft)<2);
  assert(await prev.isDisabled());
  // Scroll to the actual last snap point and assert geometry, not merely a positive scrollLeft.
  await rail.evaluate(el=>{el.scrollLeft=el.scrollWidth-el.clientWidth});
  await page.waitForFunction(()=>{const el=document.querySelector('.calendar-month-rail-v445'),pane=el.lastElementChild,r=el.getBoundingClientRect(),p=pane.getBoundingClientRect();return Math.abs(p.left-r.left)<2&&Math.abs(p.right-r.right)<2});
  const finalBounds=await rail.evaluate(el=>{const r=el.getBoundingClientRect(),tiles=[...el.lastElementChild.querySelectorAll('[data-preview-date]')];return tiles.every(t=>{const b=t.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1})});
  assert(finalBounds,'all five columns of January are visible at the final snap point');
  const paneWidths=await rail.evaluate(el=>[...el.children].map(p=>Math.abs(p.getBoundingClientRect().width-el.clientWidth)));
  assert(paneWidths.every(d=>d<1),'full-width month panes; no visible adjacent month at rest');
  assert.equal(await page.locator('#designNearest .compact-overview-grid-v437').count(),0,'overview keeps real reservation cards, not the duplicate availability grid');
  if(dogs===1){const style=await page.locator('#bookingVaccinationStatus>span:last-child').evaluate(el=>getComputedStyle(el,'::after').content);assert(style.includes('↗'),'vaccination action is visibly indicated');assert.equal(await page.locator('#bookingGradebook').evaluate(el=>getComputedStyle(el).color),'rgb(185, 75, 9)');}
  const headerGeometry=await rail.evaluate(el=>{const panes=[...el.children],dec=panes[0],jan=panes[panes.length-1],header=p=>p.querySelector('.calendar-month-header-v447'),rows=p=>[...p.querySelectorAll('.calendar-row-v438')],a=header(dec).getBoundingClientRect(),b=header(jan).getBoundingClientRect(),title=header(jan).querySelector('h3').getBoundingClientRect(),note=header(jan).querySelector('.calendar-preview-note-v445').getBoundingClientRect();return {headerHeightDelta:Math.abs(a.height-b.height),rowDeltas:rows(dec).map((r,i)=>Math.abs(r.getBoundingClientRect().top-rows(jan)[i].getBoundingClientRect().top)),noteBeside:note.left>=title.right&&note.top>=b.top-1&&note.bottom<=b.bottom+1&&note.right<=b.right+1}});
  assert(headerGeometry.headerHeightDelta<1&&headerGeometry.rowDeltas.every(y=>y<1)&&headerGeometry.noteBeside,'month headers and all week rows align; preview note stays beside title '+JSON.stringify(headerGeometry));
  const previewGeometry=await rail.evaluate(el=>{const pane=el.lastElementChild,tiles=[...pane.querySelectorAll('[data-preview-date]')],dec=el.firstElementChild.querySelector('.booking-day-v37');return {rows:pane.querySelectorAll('.calendar-row-v438').length,aligned:[...pane.querySelectorAll('.calendar-row-v438')].every(row=>{const letters=[...row.querySelectorAll('.calendar-weekletters-v438 span')],days=[...row.querySelectorAll('.booking-picker-week-days-v127>*')];return letters.length===5&&days.length===5&&letters.every((label,i)=>Math.abs((label.getBoundingClientRect().left+label.getBoundingClientRect().width/2)-(days[i].getBoundingClientRect().left+days[i].getBoundingClientRect().width/2))<2)}),sameHeight:tiles.every(t=>Math.abs(t.getBoundingClientRect().height-dec.getBoundingClientRect().height)<1),backgrounds:tiles.map(t=>getComputedStyle(t).backgroundColor),closed:tiles[0].textContent,open:pane.querySelector('[data-preview-date="2027-01-07"]').textContent,usual:pane.querySelector('[data-preview-date="2027-01-06"]').textContent,buttons:pane.querySelectorAll('button,[data-date]').length}});
  assert.equal(previewGeometry.rows,5);assert(previewGeometry.aligned&&previewGeometry.sameHeight,'January uses December week geometry');assert(previewGeometry.backgrounds.every(c=>c==='rgb(237, 240, 243)'||c==='rgb(232, 235, 239)'),'all preview dates remain gray including explicitly open days');
  assert.equal(previewGeometry.closed,'1.1.Zatvorené');assert.equal(previewGeometry.usual,'6.1.');assert.equal(previewGeometry.open,'7.1.');assert.equal(previewGeometry.buttons,0,'preview cannot create a booking');
  await rail.evaluate(el=>{el.scrollLeft=0});
  await page.waitForFunction(()=>{const el=document.querySelector('.calendar-month-rail-v445');return Math.abs(el.scrollLeft)<2});
  await page.evaluate(()=>{delete state.data.availability.opening_preview;});
  await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-10T18:59:00.000Z';window.customerDesignRefreshCalendarV351();});
  assert.equal(await page.locator('[data-date="2027-01-01"].booking-day-v37').count(),0,'January stays hidden until second Thursday 20:00');
  await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-10T19:00:00.000Z';document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await page.locator('#bookingPickerDaysV37 .calendar-row-v438').first().getAttribute('data-week-from'),'2026-12-14');
  assert.equal(await page.locator('[data-date="2027-01-01"].booking-day-v37').count(),1);
  assert.equal(await page.locator('[data-date="2027-01-29"].booking-day-v37').count(),1);
  assert.deepEqual(await page.locator('#bookingPickerDaysV37 .calendar-month-v438').allTextContents(),['December 2026','Január 2027']);
  assert.equal(await page.locator('[data-week-from="2026-12-28"] .booking-day-v37').count(),5);
  await page.evaluate(()=>{const days=state.data.availability.days;for(let d=new Date('2027-02-01T12:00:00Z');d<=new Date('2027-02-28T12:00:00Z');d.setUTCDate(d.getUTCDate()+1))if(d.getUTCDay()>=1&&d.getUTCDay()<=5)days.push({date:d.toISOString().slice(0,10),available:8,capacity:10,occupied:2,bookings_open:true,dogs:[]});window.__calendarTestNowV442='2027-01-07T19:00:00.000Z';window.customerDesignRefreshCalendarV351();});
  assert.equal(await page.locator('[data-date="2027-02-01"].booking-day-v37').count(),0,'January begins Friday; December crossing row does not count toward January two rows');
  await page.evaluate(()=>{window.__calendarTestNowV442='2027-01-14T19:00:00.000Z';window.customerDesignRefreshCalendarV351();});
  assert.equal(await page.locator('[data-date="2027-02-01"].booking-day-v37').count(),1,'February opens after two January rows');

  await page.evaluate(()=>{state.data.availability.days=state.data.availability.days.filter(d=>d.date<='2026-12-31');window.__calendarTestNowV442='2026-11-26T09:00:00.000Z';window.customerDesignRefreshCalendarV351();});
  await page.evaluate(()=>{for(const [date,occupied] of [['2026-12-07',0],['2026-12-08',5],['2026-12-09',6],['2026-12-10',10],['2026-12-11',11]]){const d=state.data.availability.days.find(x=>x.date===date);Object.assign(d,{occupied,capacity:11,available:11-occupied});}window.customerDesignRefreshCalendarV351();});
  const tiles=await page.locator('[data-week-from="2026-12-07"] .booking-day-v37').evaluateAll(nodes=>nodes.map(el=>({h:el.getBoundingClientRect().height,level:el.dataset.capacityLevel,bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el.querySelector('strong')).color,count:getComputedStyle(el.querySelector(':scope > span')).display,label:el.querySelector(':scope > span').textContent,full:el.dataset.full,contact:el.dataset.contact,fit:el.querySelector(':scope > span').scrollWidth<=el.querySelector(':scope > span').clientWidth+1,dot:!!el.querySelector('.design-capacity-dot')})));
  assert.equal(tiles.length,5);assert(tiles.every(t=>Math.abs(t.h-tiles[0].h)<1&&!t.dot),'identical tile heights and no dots');
  for(const t of tiles.slice(0,2)){assert.equal(t.level,'free');assert.equal(t.bg,'rgb(33, 131, 78)');assert.equal(t.fg,'rgb(255, 255, 255)');assert.notEqual(t.count,'none');assert(t.fit);}
  for(const t of tiles.slice(2,4)){assert.equal(t.level,'limited');assert.equal(t.bg,'rgb(255, 223, 117)');assert.notEqual(t.count,'none');}
  assert.equal(tiles[4].level,'full');assert.notEqual(tiles[4].count,'none');
  assert.deepEqual(tiles.slice(0,4).map(t=>t.label),['Voľné: 11','Voľné: 6','Voľné: 5',dogs===2?'Plno':'Voľné: 1']);
  assert.equal(tiles[3].full,String(dogs===2),'one remaining place cannot accept two selected dogs');assert.equal(tiles[3].contact,String(dogs===2));
  const dec=page.locator('.booking-day-v37[data-date="2026-12-02"]');if(!await dec.evaluate(el=>el.classList.contains('selected')))await dec.click();
  const selectedStyle=await dec.evaluate(el=>{const tile=getComputedStyle(el),date=getComputedStyle(el.querySelector('strong'));return {bg:tile.backgroundColor,border:tile.borderTopWidth,date:[date.color,parseFloat(date.webkitTextStrokeWidth),date.textShadow],labels:[...el.querySelectorAll('small')].map(x=>[getComputedStyle(x).color,getComputedStyle(x).textShadow])};});
  assert.equal(selectedStyle.bg,'rgb(204, 73, 5)');assert.deepEqual(selectedStyle.date,['rgb(255, 255, 255)',0,'none']);assert(selectedStyle.labels.length>=1&&selectedStyle.labels.every(([color,shadow])=>color==='rgb(255, 255, 255)'&&shadow==='none'));assert(parseFloat(selectedStyle.border)>=1);assert.match(await dec.locator('strong').evaluate(el=>getComputedStyle(el,'::before').content),/✓/);
  const wrapper=await page.locator('#bookingPickerTaxiSectionV91').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderTopWidth,shadow:getComputedStyle(el).boxShadow}));assert.equal(wrapper.bg,'rgba(0, 0, 0, 0)');assert.equal(wrapper.border,'0px');assert.equal(wrapper.shadow,'none');
  const taxiToggle=page.locator('#bookingPickerTaxiByDayV91 [data-taxi-toggle="2026-12-02"]').first();await taxiToggle.scrollIntoViewIfNeeded();
  const row=page.locator('.selected-day-v459').filter({has:page.locator('[data-taxi-toggle="2026-12-02"]')});await taxiToggle.click();
  const popup=row.locator('.taxi-directions-v459');assert.equal(await popup.count(),dogs);
  assert.equal(await popup.locator('[data-taxi-mode]').count(),dogs*3);
  assert(await popup.evaluateAll(rows=>rows.every(el=>{const r=[...el.querySelectorAll('button')].map(b=>b.getBoundingClientRect());return r.length===3&&r.every(b=>Math.abs(b.top-r[0].top)<2&&b.height>=44)&&el.scrollWidth<=el.clientWidth+1})),'three accessible transport choices in one row');
  await popup.locator('[data-taxi-mode="pickup"]').first().click();assert.equal(await popup.locator('[data-taxi-mode="pickup"]').first().getAttribute('aria-pressed'),'true');
  assert.equal(await taxiToggle.getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(80);if(width===390)await page.screenshot({path:path.join(output,'liquid-v364-reservations-'+dogs+'.png')});
  // A short drag cannot submit; preserve the selected day and taxi. Use a synthetic rejected request for the completed gesture.
  const submit=page.locator('#bookingPickerSubmitV37');await submit.scrollIntoViewIfNeeded();assert.equal(await submit.textContent(),'Rezervujte potiahnutím');
  await page.evaluate(()=>{window.__swipeOriginalApiV474=api;window.__swipeCallsV474=0;api=async payload=>{if(payload&&['request_booking','request_bookings','request_dogs_bookings','shared_booking_v257'].includes(payload.action)){window.__swipeCallsV474++;throw Error('Synthetic booking failure');}return window.__swipeOriginalApiV474(payload);};});
  const swipe=async(fraction,cancel=false)=>submit.evaluate((el,{f,cancel})=>{const r=el.getBoundingClientRect(),handle=parseFloat(getComputedStyle(el,'::before').width),start=r.left+handle/2,y=r.top+r.height/2,travel=r.width-handle;const fire=(type,x)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:51,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y}));fire('pointerdown',start);
    const initial=el.style.getPropertyValue('--booking-swipe-fill-v476');fire('pointermove',start+travel*f);
    const fill=parseFloat(el.style.getPropertyValue('--booking-swipe-fill-v476')),shift=parseFloat(el.style.getPropertyValue('--booking-swipe-x-v474')),style=getComputedStyle(el);
    const result={initial,fill,shift,travel,background:style.backgroundImage,opacity:Number(style.opacity),filter:style.filter};fire(cancel?'pointercancel':'pointerup',start+travel*f);return result;},{f:fraction,cancel});
  for(const [fraction,cancel] of [[0,false],[.25,false],[.50,true],[.50,false]]){
    const sample=await swipe(fraction,cancel);assert.equal(sample.initial,'');assert(Math.abs(sample.fill-fraction*100)<1&&Math.abs(sample.shift-fraction*sample.travel)<1,JSON.stringify(sample));
    assert(sample.background.includes('linear-gradient')&&sample.background.includes('rgb(245, 178, 209)'),JSON.stringify(sample));assert.equal(sample.opacity,1);assert.equal(sample.filter,'none');
    assert.equal(await submit.evaluate(el=>el.style.getPropertyValue('--booking-swipe-fill-v476')),'');assert.equal(await page.evaluate(()=>window.__swipeCallsV474),0);
  }
  await swipe(.98);await page.waitForFunction(()=>window.__swipeCallsV474===1&&document.getElementById('bookingPickerSubmitV37').dataset.swipeState==='ready');assert(await submit.isEnabled());assert.equal(await page.locator('#bookingPickerErrorV95').isVisible(),true);assert.equal(await page.locator('#bookingPickerV37').isVisible(),true);
  await page.evaluate(()=>{api=window.__swipeOriginalApiV474;window.closeBookingPickerV305();});

},
"chat":async({page,context,height,errors,nav},dogs,width)=>{
  await prepareNotice(page);
  await page.locator('#customerMessagesV363').click();await page.waitForTimeout(70);
  const chat=await page.locator('.support-chat-card-v52').boundingBox(),dock=await page.locator('.bottom-nav').boundingBox();
  assert(chat.y+chat.height<=dock.y+1,'messages must clear the accessible bottom dock');
  if(width<=520){assert(chat.y<=12&&chat.height>=height-110,'messages fills the available phone screen');}
  else {assert(chat.y>=0&&Math.abs(chat.x+chat.width/2-width/2)<2,'desktop chat stays horizontally centered above dock');}
  assert.equal(await page.locator('#customerMessagesV363').getAttribute('aria-current'),'page');
  await page.evaluate(()=>{window.__originalV370={height:visualViewport.height,top:visualViewport.offsetTop};Object.defineProperty(visualViewport,'height',{configurable:true,value:Math.max(200,innerHeight/2)});Object.defineProperty(visualViewport,'offsetTop',{configurable:true,value:20});visualViewport.dispatchEvent(new Event('resize'));});await page.waitForTimeout(70);
  const keyboardChat=await page.locator('.support-chat-card-v52').boundingBox();assert(keyboardChat.y>=20&&keyboardChat.y+keyboardChat.height<=20+Math.max(200,height/2),'chat fits keyboard viewport');
  await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:window.__originalV370.height});Object.defineProperty(visualViewport,'offsetTop',{configurable:true,value:window.__originalV370.top});visualViewport.dispatchEvent(new Event('resize'));});await page.waitForTimeout(70);
  assert.deepEqual(await page.locator('.support-chat-card-v52').boundingBox(),chat,'chat restores original position after keyboard');await page.locator('#supportChatCloseV52').click();await page.waitForTimeout(70);

},
"announcements":async({page,context,height,errors,nav},dogs,width)=>{
  await prepareNotice(page);
  await require('./liquid-v3-fixture.cjs').openLegacySettings(page);await page.locator('#menuDogGroup > summary').click();await page.locator('#menuBulletinV229').click();await page.locator('[data-announcement-id="1"]').click();
  const heading=await page.locator('#customerBulletinArticleV229 h2').boundingBox(),close=await page.locator('#customerBulletinArticleV229 .customer-bulletin-close-v229').boundingBox();assert(heading.y>=close.y+close.height-1,'public article title sits beneath the close control');assert.equal(await page.locator('#customerBulletinArticleV229 .customer-bulletin-article-box-v460 h2').count(),1);
  await page.locator('#customerBulletinArticleV229 .customer-bulletin-close-v229').click();await page.waitForTimeout(80);await page.locator('#customerBulletinHistoryV229 .customer-bulletin-close-v229').click();await page.waitForTimeout(80);await page.locator('#navBooking').click();

},
"fallback":async({page,context,height,errors,nav},dogs,width)=>{
  const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});assert(await page.evaluate(()=>matchMedia('(prefers-reduced-transparency:reduce)').matches));
  const fallback=await page.locator('#designNearest>.lg-v3-material').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).backdropFilter}));assert.equal(fallback.blur,'none');assert.equal(fallback.bg,'rgb(255, 249, 243)');
  await cdp.send('Emulation.setEmulatedMedia',{features:[]});

}
};
for(const[name,run]of Object.entries(scenarios))for(const dogs of [1,2])for(const width of [320,360,390,430,844,1280]){
 test(name+' / '+dogs+' dogs / '+width+'px',async()=>{
  const f=await createScenario(dogs,width),{page,context,errors,nav}=f;
  try{await run(f,dogs,width);assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav);assert.deepEqual(errors,[]);}
  finally{await context.close();}
 });
}
after(async()=>{if(browserPromise)await(await browserPromise).close();});
