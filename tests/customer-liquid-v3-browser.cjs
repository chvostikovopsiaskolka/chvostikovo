const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
const {PNG}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/pngjs');
const luminance=rgb=>rgb.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
const out=process.env.V3_SCREENSHOTS||'/tmp/chvo-v3-screenshots';fs.mkdirSync(out,{recursive:true});
const launch=type=>type.launch(type===chromium?{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.PACKED_CHROMIUM?require(process.env.PACKED_CHROMIUM).args:['--no-sandbox']}:{headless:true,executablePath:process.env.WEBKIT_PATH||undefined});
const typeName=page=>page.context().browser().browserType().name();
// Synthetic Bratislava season boundaries; no real user, storage or booking calls.
async function assertWinter({page,errors},w,locale='sk'){
  page.setDefaultTimeout(7500);
  await page.route('**/storage/fixture-friend-b.png',route=>route.fulfill({path:'bella-pilot-v453.webp',contentType:'image/webp'}));
  if(locale==='en'){await require('./liquid-v3-fixture.cjs').openLegacySettings(page);await page.locator('#menuSettingsGroup summary').click();await page.locator('#customerLocaleInMenuV409 [data-customer-locale="en"]').click();await page.locator('#navBooking').click();}
  await page.emulateMedia({reducedMotion:'reduce'});
  const render=async date=>{
   await page.clock.setFixedTime(new Date(date));
   await page.evaluate(()=>{
    state.data.dogs.forEach((dog,i)=>{dog.name=i?'Psík B':'Psík A';dog.photo_path='fixture/winter-'+i;dog.photo_url='https://inbox.fixture/storage/fixture-dog-'+i+'.png';});
    state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-23',valid_until:'2026-12-23'}];
    state.data.requests=[{id:901,dog_id:1,status:'approved',reservation_date:'2026-12-07',entry_type:'single'}];
    state.data.availability.days=[{date:'2026-12-07',available:4,capacity:8,occupied:4,dogs:[{dog_id:12,name:'Aria',photo_url:'https://inbox.fixture/storage/fixture-dog.png',sex:'female'},{dog_id:14,name:'Bella',photo_url:'https://inbox.fixture/storage/fixture-friend-b.png',sex:'female'},{dog_id:13,name:'Psík bez fotky',sex:'male'}],anonymous_dogs:2,bookings_open:true},{date:'2026-12-08',available:7,capacity:8,occupied:1,bookings_open:true},{date:'2026-12-09',available:2,capacity:8,occupied:6,bookings_open:true}];
    renderAll();loading(false);
   });
  };
  await render('2026-11-30T22:59:59Z');
  const overview=page.locator('#customerWinterLights-overview'), profile=page.locator('#bookingDogProfile');
  assert.equal(await overview.count(),0,'still November in Bratislava');
  const baseNav=await page.locator('.bottom-nav').boundingBox();
  const baseDogPadding=await profile.evaluate(el=>[el,...el.querySelectorAll('.dual-dog-panel-v254')].map(n=>getComputedStyle(n).paddingBlockStart));
  await render('2026-11-30T23:00:00Z');
  await overview.waitFor();
  assert.equal(await overview.count(),1);
  assert.equal(await overview.evaluate(el=>el.parentElement.id),'bellaOverviewScrollV454');
  assert.equal(await overview.evaluate(el=>el.parentElement.firstElementChild===el),true,'strand belongs to the same scrollport before content, not a fixed masking band');
  assert.equal(await overview.evaluate(el=>{const sc=el.parentElement.getBoundingClientRect(),p=document.querySelector('#bookingDogProfile').getBoundingClientRect();return sc.top-p.bottom<=12&&sc.top>=p.bottom-1}),true,'scrollport starts directly below profile, with no separate decorative clip band');
  assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),baseNav,'seasonal activation never moves the viewport dock');
  const light=await overview.evaluate(el=>({bg:getComputedStyle(el).backgroundImage,h:el.getBoundingClientRect().height,hit:getComputedStyle(el).pointerEvents,aria:el.getAttribute('aria-hidden'),nodes:el.children.length}));
  assert.match(light.bg,/data:image\/svg/);assert.equal(light.h,32);assert.equal(light.hit,'none');assert.equal(light.aria,'true');assert.equal(light.nodes,8);
  const touchesEdges=async(line,host)=>line.evaluate((el,host)=>{const a=el.getBoundingClientRect(),b=document.querySelector(host).getBoundingClientRect();return Math.abs(a.left-b.left)<1&&Math.abs(a.right-b.right)<1;},host);
  assert(await touchesEdges(overview,'#appView'),'overview strand reaches both real app edges without changing card gutters');
  // Real rendered transparency: a diagnostic checker behind the strand must show through its gaps.
  const scroller=page.locator('#bellaOverviewScrollV454'),oldStyle=await scroller.getAttribute('style');
  await scroller.evaluate(el=>{el.style.setProperty('background-image','linear-gradient(90deg,#123456 50%,#d9e8f7 50%)','important');el.style.backgroundSize='40px 40px';});
  // Locale switching and the December render can both alter the scrollport
  // height. Wait for the diagnostic paint and anchor the final scanline at
  // the strand's lower edge, below the intentional bulb halos.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const lightBox=await overview.boundingBox();
  const y=Math.ceil(lightBox.y),bottom=Math.floor(lightBox.y+lightBox.height);
  const clip={x:lightBox.x,y,width:Math.floor(lightBox.width),height:bottom-y};
  const checkerCoverage=async()=>{
   const probe=PNG.sync.read(await page.screenshot({clip,animations:'disabled',scale:'css'}));
   let clear=0;
   for(let x=0;x<probe.width;x++){
    const i=((probe.height-1)*probe.width+x)*4,expected=x%40<20?[18,52,86]:[217,232,247];
    if(expected.every((v,c)=>Math.abs(probe.data[i+c]-v)<25))clear++;
   }
   return clear/probe.width;
  };
  const clear=await checkerCoverage();
  if(clear<=.8)await page.screenshot({path:path.join(out,`winter-transparency-${typeName(page)}-${w}-${locale}.png`),animations:'disabled'});
  assert(clear>.8,`rendered strand has transparent gaps, with no continuous pale backing or mask (${typeName(page)} ${w} ${locale}: ${clear.toFixed(3)})`);
  // A known opaque strip must fail the same pixel check (not just computed CSS).
  const oldLightStyle=await overview.getAttribute('style');
  await overview.evaluate(el=>el.style.setProperty('background-color','#fff','important'));
  try{assert(await checkerCoverage()<=.8,'opaque negative control covers the checker');}
  finally{await overview.evaluate((el,style)=>{if(style===null)el.removeAttribute('style');else el.setAttribute('style',style);},oldLightStyle);}
  await scroller.evaluate((el,style)=>{if(style===null)el.removeAttribute('style');else el.setAttribute('style',style);},oldStyle);
  const validity=page.locator('#designTicket>.design-validity');await validity.waitFor();
  await scroller.evaluate(el=>{const tail=document.createElement('div');tail.id='winterScrollProbe';tail.style.height='700px';tail.setAttribute('aria-hidden','true');el.append(tail);const badge=el.querySelector('#designTicket>.design-validity');el.scrollTop=badge.getBoundingClientRect().top-el.getBoundingClientRect().top-8;});
  const badgeBox=await validity.boundingBox(),scrollBox=await scroller.boundingBox();
  assert(badgeBox.y>=scrollBox.y&&badgeBox.y+badgeBox.height<=scrollBox.y+scrollBox.height,'whole expiry badge fits at the scrollport top');
  assert((await overview.boundingBox()).y+32<=scrollBox.y,'decoration scrolls away instead of covering the incoming text');
  const badgePaint=PNG.sync.read(await page.screenshot({clip:badgeBox,animations:'disabled'}));await validity.evaluate(el=>el.style.visibility='hidden');
  const badgeHidden=PNG.sync.read(await page.screenshot({clip:badgeBox,animations:'disabled'}));await validity.evaluate(el=>el.style.removeProperty('visibility'));
  let ink=0;for(let i=0;i<Math.min(badgePaint.data.length,badgeHidden.data.length);i+=4)if(Math.abs(badgePaint.data[i]-badgeHidden.data[i])+Math.abs(badgePaint.data[i+1]-badgeHidden.data[i+1])+Math.abs(badgePaint.data[i+2]-badgeHidden.data[i+2])>60)ink++;
  assert(ink>20,'real rendered expiry copy remains visible, not masked by the decorative layer');
  if(w===390&&locale==='sk')await page.screenshot({path:path.join(out,`overview-scrolled-${typeName(page)}-${await page.evaluate(()=>state.data.dogs.length)}dogs.png`),animations:'disabled'});
  await scroller.evaluate(el=>{el.querySelector('#winterScrollProbe').remove();el.scrollTop=0;});
  assert.deepEqual(await profile.evaluate(el=>[el,...el.querySelectorAll('.dual-dog-panel-v254')].map(n=>getComputedStyle(n).paddingBlockStart)),baseDogPadding,'seasonal hat does not add padding or stretch the dog card');
  const ownPhotos=profile.locator('#bookingDogDetailsOpenV242:visible,.dual-dog-picture-v241:visible');
  assert.equal(await ownPhotos.count(),await page.evaluate(()=>state.data.dogs.length));
  for(const photo of await ownPhotos.all()){
   const hat=await photo.evaluate(e=>{const s=getComputedStyle(e,'::after');return{position:s.position,hit:s.pointerEvents,bg:s.backgroundImage,w:parseFloat(s.width),top:s.top,right:s.right,animation:s.animationName}});
   assert.equal(hat.position,'absolute');assert.equal(hat.hit,'none');assert.match(hat.bg,/data:image\/svg/);assert(hat.w>=35);assert(parseFloat(hat.top)>=-8&&parseFloat(hat.top)<=-6);assert(parseFloat(hat.right)<=-9);assert.equal(hat.animation,'none');
  }
  assert.equal(await profile.evaluate(e=>getComputedStyle(e,'::before').backgroundImage),'none','no hat on the card corner');
  const wreath=await page.locator('#designNearest').evaluate(e=>{const s=getComputedStyle(e,'::after');return{image:s.backgroundImage,width:parseFloat(s.width),right:parseFloat(s.right),transform:s.transform};});
  assert.match(wreath.image,/data:image\/svg/,'one wreath belongs to reservation card');
  assert(wreath.width>=44&&Math.abs(wreath.right)<=4&&wreath.transform!=='none','wreath sits tilted on the actual corner');
  assert.equal(await overview.evaluate(e=>getComputedStyle(e,'::after').content),'none','no inner card attachments on the edge-to-edge wire');
  const shadow=await page.locator('#designNearest').evaluate(e=>getComputedStyle(e).boxShadow);
  assert.match(shadow,/30px -7px/,'reservation card outer shadow fades without a narrow contour');
  const restrained=await overview.evaluate(e=>{
    const bulb=e.firstElementChild,s=getComputedStyle(bulb);
    const frames=[...document.styleSheets].flatMap(sheet=>{try{return [...sheet.cssRules]}catch{return []}}).find(rule=>rule.name===s.animationName);
    const limits=frames?[...frames.cssRules].map(k=>Number(k.style.opacity)):[];
    return {name:s.animationName,time:parseFloat(s.animationDuration)*Number(s.animationIterationCount),limits};
  });
  assert.equal(restrained.name,'customer-winter-glow-soft','overview uses dedicated reduced-motion intensity curve');
  assert(restrained.time<=5&&restrained.limits.length>=3&&restrained.limits.every(v=>v>=.78&&v<=.94),'overview halo stays subtle and settles before five seconds');
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await overview.evaluate(e=>getComputedStyle(e.firstElementChild).animationName),'customer-winter-glow');
  assert.equal(await overview.evaluate(e=>getComputedStyle(e.firstElementChild).animationIterationCount),'infinite','overview keeps glowing with Reduce Motion off');
  await page.emulateMedia({reducedMotion:'reduce'});
  const verifyRosterHats=async selector=>{
    const roster=page.locator(selector),portraits=roster.locator('.design-friend-photo:has(img)'),ready=roster.locator('.design-friend-photo.design-photo-ready-v404');
    await ready.nth(1).waitFor();
    assert.equal(await portraits.count(),2,'multiple real portraits included in the fixture');
    const hats=await ready.evaluateAll(photos=>photos.map(photo=>({hat:getComputedStyle(photo,'::after').backgroundImage,w:parseFloat(getComputedStyle(photo,'::after').width),pixels:photo.querySelector('img')?.naturalWidth})));
    assert.equal(hats.length,2);
    assert(hats.every(i=>i.w>=25&&i.pixels>0&&i.hat.includes('data:image/svg+xml')),'every visible portrait gets the same hat');
    assert(await roster.locator('.design-friend-photo:not(:has(img))').count()>=1,'fixture includes a visible no-photo tile');
    const placeholders=await roster.locator('.design-friend-photo:not(:has(img))').evaluateAll(photos=>photos.map(photo=>({named:photo.dataset.namedFallback==='true',hat:getComputedStyle(photo,'::after').backgroundImage})));
    assert(placeholders.some(p=>p.named),'a visible dog without a photo keeps its named fallback');
    assert(placeholders.every(p=>p.named?p.hat.includes('data:image/svg+xml'):p.hat==='none'),'named fallback gets a hat; anonymous markers remain unchanged');
  };
  await verifyRosterHats('.design-friend-strip');
  await page.screenshot({path:path.join(out,`winter-${typeName(page)}-${w}-${locale}-${await ownPhotos.count()}dogs.png`),animations:'disabled'});
  await page.locator('.design-friends-button').first().click();
  await verifyRosterHats('.design-classmates-v477');
  const anonymous=page.locator('.design-classmates-v477 [data-anonymous=true]');
  assert.equal(await anonymous.count(),1,'anonymous count excludes the fixture owner already in this booking');
  assert.equal(await anonymous.locator('img').count(),0,'privacy placeholder contains no photo');
  assert.equal(await anonymous.locator('.design-friend-photo').evaluate(el=>getComputedStyle(el,'::after').backgroundImage),'none','anonymous placeholder never gets a hat');
  if(w===390&&locale==='sk')await page.screenshot({path:path.join(out,`classmates-${typeName(page)}.png`),animations:'disabled'});
  await page.locator('#customerDesignModal .design-modal-close').click();
  await page.locator('#bookingOverviewActionV485').click();
  const date=page.locator('.booking-day-v37:not(:disabled)').first(),cal=page.locator('#customerWinterStockings');
  assert.equal(await cal.count(),1,'one stocking strand below the calendar');
  const top=page.locator('#customerWinterLights-calendar');assert.equal(await top.count(),1);
  assert.equal(await page.locator('#customerWinterLights-calendar-top').count(),0,'pine strip removed completely');
  assert.equal(await top.evaluate(el=>el.nextElementSibling.id),'bookingPickerDaysV37');
  const paintStrand=async(line,calendar)=>line.evaluate(async(el,calendar)=>{
   const r=el.getBoundingClientRect(),s=getComputedStyle(el),url=s.backgroundImage.match(/url\("([^"\n]+)"\)/)[1];
   const image=new Image();image.src=url;await image.decode();
   const w=calendar?Math.round(r.width):144,h=calendar?42:34,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h).data;
   const point=(x,y)=>(y*w+x)*4;
   const alpha=(x,y)=>pixels[point(x,y)+3];
   const row=Array.from({length:w},(_,x)=>Array.from({length:12},(_,y)=>y).filter(y=>alpha(x,y)>30));
   const centers=row.map(ys=>(ys[0]+ys.at(-1))/2);
   const slots=calendar?[40,120,200,280,360].map(x=>x/400):[.125,.375,.625,.875],start=calendar?30:20;
   const peak=slots.map((fraction,i)=>{
    const x=Math.floor(w*fraction), low=Math.max(0,x-8),high=Math.min(w-1,x+8);
    const joined=Array.from({length:(start)-Math.ceil(centers[x])+1},(_,j)=>Math.ceil(centers[x])+j)
     .every(y=>[x-1,x,x+1].some(cx=>alpha(cx,y)>60));
    let floor=0;for(let y=16;y<h;y++)for(let cx=low;cx<=high;cx++)if(alpha(cx,y)>140)floor=Math.max(floor,y);
    return{joined,floor};
   });
   return {hit:s.pointerEvents,width:r.width,edge:r.left>=0&&r.right<=innerWidth+1,
    columns:row.filter(ys=>ys.length).length,svgWidth:w,wave:Math.max(...centers)-Math.min(...centers),peak,
    transparent:s.backgroundColor==='rgba(0, 0, 0, 0)'};
  },calendar);
  const ovArt=await paintStrand(overview,false);
  assert(ovArt.peak.every(slot=>slot.joined),'each overview socket touches the wire and the bulb, no floating stalks');
  assert(await touchesEdges(top,'#bookingPickerV37 .booking-picker-card-v37'));
  assert.equal(await cal.evaluate(el=>el.previousElementSibling.id),'bookingPickerDaysV37');
  for(const line of [cal]){
   assert(await touchesEdges(line,'#bookingPickerV37 .booking-picker-card-v37'),'the top strand covers the real booking surface edges');
   const art=await paintStrand(line,true);
   assert.equal(art.columns,art.svgWidth,'painted continuous cord has no gaps');
   assert(art.wave>=4&&art.wave<=7,'one continuous gently wavy cord');
   assert(art.peak.every(slot=>slot.joined),'all ornaments are connected to the cord at its actual height '+JSON.stringify(art));
   assert.deepEqual(art.peak.map(slot=>slot.floor>=34),[true,true,true,true,true],'five stockings hang across the full width');
   assert(art.peak.every(slot=>slot.floor<=40)&&art.edge&&art.hit==='none'&&art.transparent,'ornaments are not clipped and do not mask other controls');
  }
  assert.equal(await cal.count(),1,'one stocking strand below the calendar');
  const month=page.locator('#bookingPickerDaysV37 .calendar-month-pane-v445[data-month$="-12"],#bookingPickerDaysV37:has(> .calendar-month-v438[data-month$="-12"])');
  assert.match(await month.evaluate(el=>getComputedStyle(el).backgroundImage),/data:image\/svg/,'static snow is behind the December dates');
  assert((await page.locator('#bookingPickerDaysV37 .calendar-month-pane-v445:not([data-month$="-12"])').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).backgroundImage))).every(image=>image==='none'),'other months do not get snow');
  await date.click();
  assert.equal(await cal.count(),1,'one stocking strand below the calendar');
  assert.equal(await top.count(),1,'calendar redraw retains one stockings ornament');
  for(const strand of [top,cal])assert(await touchesEdges(strand,'#bookingPickerV37 .booking-picker-card-v37'),'selection does not shrink the festive line');
  const selectedDate=await date.getAttribute('data-date');
  // Leave the clicked control through the real UI, then re-query the rendered replacement on each frame.
  await page.locator('#bookingPickerV37 h2').first().click();
  try{await page.waitForFunction(date=>{const el=document.querySelector('#bookingPickerDaysV37 .booking-day-v37[data-date="'+date+'"]');return el?.isConnected&&!el.classList.contains('tap-feedback-v477')&&!el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='none';},selectedDate);}
  catch(error){console.error('RESTING PAINT DIAGNOSTICS',await page.evaluate(date=>{const el=document.querySelector('#bookingPickerDaysV37 .booking-day-v37[data-date="'+date+'"]'),s=el&&getComputedStyle(el);return{date,connected:el?.isConnected,classes:el?.className,active:document.activeElement?.outerHTML.slice(0,200),focus:el?.matches(':focus-visible'),outline:s?.outline,opacity:s?.opacity};},selectedDate));throw error;}
  const selected=await date.evaluate(el=>{const s=getComputedStyle(el),label=el.querySelector('strong'),bar=el.querySelector('.bella-capacity-v450'),fill=bar.querySelector('i'),r=bar.getBoundingClientRect();return{bg:s.backgroundColor,ink:getComputedStyle(label).color,stroke:getComputedStyle(label).webkitTextStrokeColor,strokeWidth:parseFloat(getComputedStyle(label).webkitTextStrokeWidth),border:s.borderColor,outline:s.outlineWidth,outlineStyle:s.outlineStyle,shadow:s.boxShadow,bar:getComputedStyle(bar).backgroundColor,fill:getComputedStyle(fill).backgroundColor,fillPercent:parseFloat(fill.style.width),barWidth:r.width,barHeight:r.height,label:el.querySelector(':scope>span')?.textContent,labelInk:getComputedStyle(el.querySelector(':scope>span')).color,level:el.dataset.capacityLevel,date:el.dataset.date};});
  const dock=await page.locator('#navBooking').evaluate(el=>getComputedStyle(el).backgroundColor);
  assert.equal(dock,'rgb(204, 73, 5)');assert.equal(selected.bg,dock);assert.equal(selected.border,dock,'no new contrasting selected outline');assert.equal(selected.outlineStyle,'none','no painted resting outline; Chrome 151 retains a nonzero computed width even for none');assert.equal(selected.ink,'rgb(255, 255, 255)');assert.equal(selected.strokeWidth,0,'selected white date has no glyph outline');
  assert.equal(selected.labelInk,'rgb(255, 255, 255)');
  assert.equal(selected.bar,'rgb(141, 60, 9)');
  assert.equal(selected.fill,'rgb(255, 245, 232)');
  assert(selected.barWidth>15&&selected.barHeight>=4&&contrast(selected.bar,selected.fill)>=3,'capacity fill stays distinct on the warm selection track');
  const capacity=await page.evaluate(date=>state.data.availability.days.find(d=>d.date===date),selected.date);
  assert(Math.abs(selected.fillPercent-capacity.occupied/capacity.capacity*100)<.1,'selected bar retains the actual fixture capacity ratio');assert(selected.label.includes(String(capacity.available)),'available count stays visible');
  const day=page.locator('#bookingPickerTaxiByDayV91 .selected-day-v459').first();
  const firstDog=day.locator('.taxi-dog-v459').first();
  const taxi=firstDog.locator('[data-taxi-none]');
  const group=firstDog.locator('.taxi-switch-v479'),head=day.locator('.selected-day-head-v462>strong');
  const whitePaint=el=>({bg:el.closest('.taxi-switch-v479')?getComputedStyle(el,'::before').backgroundColor:getComputedStyle(el).backgroundColor,ink:getComputedStyle(el).color,stroke:parseFloat(getComputedStyle(el).webkitTextStrokeWidth)});
  assert.deepEqual(await taxi.evaluate(whitePaint),{bg:dock,ink:selected.ink,stroke:0});
  const [toggleBox,headingBox]=await Promise.all([group.boundingBox(),head.boundingBox()]);
  if(await day.locator('.taxi-dog-v459').count()===1){
   assert(headingBox.x+headingBox.width<=toggleBox.x,'larger date and compact toggle share the same row without collision');
   assert(headingBox.y+headingBox.height>toggleBox.y&&toggleBox.y+toggleBox.height>headingBox.y,'date is vertically aligned with compact toggle');
  }else assert.equal(await day.locator('.taxi-dog-v459>strong').count(),2,'pair mode keeps both dog names and independent transport controls');
  assert.equal(await group.evaluate(el=>[...el.children].every(b=>b.getBoundingClientRect().height>=44)),true,'compact switches retain 44 px tap targets');
  const withTransport=firstDog.locator('[data-taxi-toggle]');
  assert.equal((await withTransport.textContent()).includes('🚕'),false);
  assert(await withTransport.evaluate(button=>getComputedStyle(button).whiteSpace==='nowrap'));
  await withTransport.click();
  const dirs=firstDog.locator('.taxi-directions-v459>button');
  assert.equal(await dirs.count(),3);
  // A real click can scroll the picker before replacing its selected-day DOM.
  // Compare every option and the replacement switch in the same viewport frame.
  const layout=await firstDog.evaluate(el=>{
   const bottom=el.querySelector('.taxi-switch-v479').getBoundingClientRect().bottom;
   const tops=[...el.querySelectorAll('.taxi-directions-v459>button')].map(button=>button.getBoundingClientRect().top);
   return {bottom,tops};
  });
  assert(layout.tops.length===3&&layout.tops.every(top=>top>=layout.bottom),'directions appear inline below transport switch: '+JSON.stringify(layout));
  await dirs.nth(1).click();
  assert.equal(await firstDog.locator('[data-taxi-toggle]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await firstDog.locator('[data-taxi-mode=pickup_dropoff][aria-pressed=true]').evaluate(whitePaint),{bg:dock,ink:selected.ink,stroke:0});
  await taxi.click();
  assert.equal(await taxi.getAttribute('aria-pressed'),'true');
  assert.equal(await dirs.count(),0,'switching back closes the options and clears taxi without submitting a reservation');
  const limited=page.locator('.booking-day-v37[data-date="2026-12-09"]');
  await limited.click();
  const limitedFill=await limited.locator('.bella-capacity-v450>i').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,width:el.style.width}));
  assert.deepEqual(limitedFill,{bg:'rgb(255, 245, 232)',width:'75%'},'limited selected date has the same ivory fill at the actual capacity ratio');
  console.log('PAINT selected booking',typeName(page),w,locale,JSON.stringify(selected));
  await page.screenshot({path:path.join(out,`calendar-${typeName(page)}-${w}-${locale}.png`),animations:'disabled'});
  assert.equal(await cal.count(),1,'one stocking strand below the calendar');
  assert.equal(await page.locator('#bookingPickerTaxiSectionV91').isVisible(),true,'day selection still reveals its existing action panel');
  await page.locator('#bookingPickerCloseV37').click();
  await render('2026-12-31T23:00:00Z');
  assert.equal(await overview.count(),0,'January removes the decoration on render');
  assert.equal(await page.locator('.customer-winter-lights-v479,#customerWinterStockings').count(),0);
  for(const photo of await ownPhotos.all())assert.equal(await photo.evaluate(el=>getComputedStyle(el,'::after').backgroundImage),'none');
  if(w===390&&locale==='sk')await page.screenshot({path:path.join(out,`january-${typeName(page)}.png`),animations:'disabled'});
  assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('customer-winter-v480')),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log('PASS customer winter decoration and calendar invariants',w,locale);
}
async function assertOverviewDock({page,errors}){
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.clock.setFixedTime(new Date('2026-12-04T10:00:00Z'));
 const dock=page.locator('.bottom-nav'),cta=page.locator('#bookingOverviewActionV485');
 const buttons=await dock.locator(':scope>:is(button,a)').evaluateAll(els=>els.filter(e=>e.getBoundingClientRect().width>0).map(e=>[e.id,e.getBoundingClientRect().width]));
 assert.deepEqual(buttons.map(b=>b[0]),['navBooking','bookingDockDogV485','customerMessagesV363','customerShopV414','bookingDockSettingsV485']);
 assert(buttons.every(b=>b[1]>=44));
 assert.equal(await dock.locator('#bookingDockDogV485 use').getAttribute('href'),'#ci-dock-paw','only the dock uses the simpler dedicated paw');
 for(const id of ['bookingDockDogV485','customerMessagesV363','customerShopV414','bookingDockSettingsV485']){
  const ink=await dock.locator('#'+id).evaluate(e=>getComputedStyle(e).color);
  assert.equal(ink,'rgb(57, 68, 82)','stronger inactive dock contrast: '+id);
 }
 await dock.locator('.lg-v3-material').waitFor({state:'attached'});
 const material=await dock.locator('.lg-v3-material').evaluate(e=>{
  const style=getComputedStyle(e),canvas=e.querySelector('.lg-v3-output');
  const ios=document.documentElement.classList.contains('customer-ios-v171');
  const liquidAllowed=matchMedia('not all and (prefers-reduced-transparency: reduce)').matches&&matchMedia('not all and (prefers-contrast: more)').matches;
  return {face:style.background,output:canvas?Number(getComputedStyle(canvas).opacity):null,ios,liquidAllowed,renderer:e.dataset.renderer};
 });
 if(material.ios&&material.liquidAllowed){
  const alpha=material.renderer==='webgl'?'.56':'.66';
  assert(material.face.includes('rgba(255, 252, 250, 0'+alpha+')'),'gentle iOS liquid surface: '+material.face);
  assert(material.output===null||material.output===.28,'approved live refraction without the old opaque face');
 }else{
  assert(/0[.]9[0162]?\b/.test(material.face)||material.face.includes('rgb(255, 255, 255)'),'brighter dock material cuts bleed-through: '+material.face);
  assert(material.output===null||material.output<=.13,'subtle live refraction remains when available');
 }
 const assertLightActiveInk=async id=>{
  const paint=await dock.locator(id).evaluate(el=>{
   const label=getComputedStyle(el.lastElementChild),tile=getComputedStyle(el);
   return {ink:label.color,label:label.backgroundColor,tile:tile.backgroundColor};
  });
  assert.equal(paint.tile,'rgb(204, 73, 5)','light active tile uses one readable orange');
  assert.equal(paint.ink,'rgb(255, 255, 255)','light active label is white');
  assert.equal(paint.label,'rgba(0, 0, 0, 0)','no second painted backing behind the label');
  const backing=paint.label==='rgba(0, 0, 0, 0)'?paint.tile:paint.label;
  assert.match(backing,/^rgb\(/,'contrast is measured on the opaque surface actually painted behind the label');
  assert(contrast(paint.ink,backing)>=4.5,'small active dock label contrast: '+JSON.stringify(paint));
 };
 await assertLightActiveInk('#navBooking');
 const dockBox=await dock.boundingBox();
 assert.equal(await cta.textContent(),'Prihlásiť psíka');
 const fill=await cta.evaluate(e=>getComputedStyle(e).backgroundColor);
 await cta.click();await page.locator('#bookingPickerV37').waitFor();
 await page.locator('#bookingPickerCloseV37').click();
 await page.evaluate(()=>{
  state.data.requests=[{id:984,dog_id:1,status:'approved',reservation_date:'2026-12-09',entry_type:'single'}];
  state.data.availability.days=[{date:'2026-12-09',available:4,capacity:8,occupied:4,bookings_open:true}];
  renderAll();loading(false);
 });
 assert.equal(await cta.textContent(),'Pridať rezerváciu +');
 assert.equal(await cta.evaluate(e=>e.parentElement.classList.contains('design-visits-title')),true);
 const add=await cta.evaluate(e=>{const s=getComputedStyle(e),h=e.getBoundingClientRect().height;return [s.backgroundColor,s.color,h,h-parseFloat(s.borderBlockStartWidth)-parseFloat(s.borderBlockEndWidth)];});
 assert.equal(add[0],fill);assert.equal(add[1],'rgb(255, 255, 255)');assert(add[2]>=44&&add[3]<=34);
 assert.equal(await page.locator('#bookingTab .customer-social-v223').count(),1);
 assert.equal(await page.locator('#bookingTab .customer-social-subtitle-v224').count(),0);
 assert(await page.locator('#bookingTab .customer-social-links-v223>a').evaluateAll(nodes=>nodes.length===2&&nodes.every(el=>{const h=el.getBoundingClientRect().height;return h>=44&&h<=48;})));
 const settings=page.locator('#bookingDockSettingsV485'),panel=page.locator('#bookingDockMenuV485');
 await page.evaluate(()=>{window.__dockPushToggles=0;window.ChvoNative={...window.ChvoNative,active:true,togglePush:async()=>{state.pushEnabled=!state.pushEnabled;window.__dockPushToggles++;}};});
 // Native focus return is defined from the focused invoker; WebKit touch does not focus buttons.
 await settings.focus();await page.keyboard.press('Enter');
 assert.deepEqual(await panel.locator('[data-dock-action]').evaluateAll(nodes=>nodes.map(el=>el.dataset.dockAction)),['menuContact','menuPrivacy','menuRules','menuGuideV358','appSettings','menuLogout']);
 const deletion=panel.getByRole('link',{name:'Požiadať o vymazanie účtu'});
 assert.equal(await deletion.getAttribute('href'),'https://chvostikovo.sk/ochrana-osobnych-udajov#vymazanie-uctu');
 assert.equal(await deletion.getAttribute('rel'),'noopener noreferrer');
 assert.equal(await panel.locator('[data-dock-action=menuLogout]').evaluate(el=>getComputedStyle(el).color),'rgb(172, 37, 70)');
 assert.match(await panel.locator('footer').innerText(),/Beta [0-9.]+[\s\S]*© 20[0-9][0-9] Chvostíkovo/);
 const closeGeometry=await panel.getByRole('button',{name:'Zavrieť'}).evaluate(el=>{const box=el.getBoundingClientRect(),card=el.closest('.booking-dock-card').getBoundingClientRect();return{font:getComputedStyle(el).fontSize,top:box.top-card.top,right:card.right-box.right,width:box.width,height:box.height}});
 assert.equal(closeGeometry.font,'23px','approved slightly larger close glyph');
 assert(closeGeometry.top>=0&&closeGeometry.top<=8&&closeGeometry.right>=0&&closeGeometry.right<=9&&closeGeometry.width>=44&&closeGeometry.height>=44,'close remains in the upper corner with its whole touch target: '+JSON.stringify(closeGeometry));
 const appSettings=panel.locator('details.booking-dock-app-settings');
 assert.equal(await appSettings.evaluate(e=>e.open),false);
 await appSettings.locator('summary').click();
 await panel.getByRole('button',{name:'EN',exact:true}).click();
 await panel.getByRole('heading',{name:'Menu'}).waitFor();
 assert.equal(await panel.getByRole('button',{name:'Privacy',exact:true}).count(),1);
 assert.equal(await panel.getByRole('button',{name:'Daycare terms',exact:true}).count(),1);
 assert.equal(await panel.getByRole('button',{name:'EN',exact:true}).getAttribute('aria-pressed'),'true');
 await panel.getByRole('button',{name:'SK',exact:true}).click();
 await panel.getByRole('heading',{name:'Menu'}).waitFor();
 const sw=panel.getByRole('switch',{name:'Upozornenia'});
 assert.equal(await sw.getAttribute('aria-checked'),'false');
 for(const active of ['true','false']){await sw.click();await sw.locator('xpath=self::*[@aria-checked="'+active+'"]').waitFor();}
 assert.equal(await page.evaluate(()=>window.__dockPushToggles),2,'same native permission/write path, mocked in fixture');
 await page.locator('#navBooking').focus();
 assert(await page.locator('#navBooking').evaluate(el=>el===document.activeElement),'dock can hold focus outside the open Menu');
 await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
 assert(await settings.evaluate(e=>document.activeElement===e),await page.evaluate(()=>JSON.stringify({active:document.activeElement?.outerHTML.slice(0,600),open:document.getElementById('bookingDockMenuV485').open})));
 await page.locator('#bookingDockDogV485').click();
 await panel.locator('[data-dock-action=menuDogDetails]').waitFor();
 await assertLightActiveInk('#bookingDockDogV485');
 await panel.locator('[data-dock-action=menuDogDetails]').click();
 await page.locator('#dogDetailsModal').waitFor();
 await page.locator('#dogDetailsClose').click();
 await settings.click();
 await panel.locator('[data-dock-action=menuContact]').click();
 await page.locator('#customerContactModal').waitFor();
 await page.locator('#customerContactClose').click();
 await settings.click();
 await page.evaluate(()=>{
  readActiveCustomerTermsV146=async()=>({version:'2026-10-03',title:'Podmienky škôlky',body:'1. Pravidlá\n\nText skúšobného dokumentu.'});
  window.seedCustomerTermsAcceptancesV396(state.session.user.id,'2026-10-03',[{dog_id:1,terms_version:'2026-10-03',accepted_at:'2026-12-05T19:24:00Z'}]);
 });
 await panel.getByRole('button',{name:'Podmienky škôlky',exact:true}).click();
 const rules=page.locator('#schoolRulesModalV55');await rules.waitFor();
 assert.equal(await rules.locator('#schoolRulesTitleV55 + .school-rules-meta #schoolRulesVersionV55').innerText(),'Verzia 1.0');
 assert.match(await rules.locator('#schoolRulesAcceptedV55').innerText(),/Potvrdené dňa.*20:24/);
 assert.equal(await rules.locator('input').count(),0,'reading never asks for rules approval');
 await rules.locator('#schoolRulesCloseV55').click();
 await page.locator('#designNearest .design-visit-edit').first().click();
 const edit=page.locator('#customerDesignModal.design-booking-compact-v486');
 assert((await edit.locator('.design-modal-card').boundingBox()).height<=180,'compact booking edit fits in a short card');
 assert(await edit.locator('.design-edit-actions>button').evaluateAll(nodes=>nodes.length===2&&nodes.every(el=>el.getBoundingClientRect().height>=44&&el.getBoundingClientRect().height<=52)));
 await edit.locator('.design-modal-close').click();
 assert.deepEqual(await dock.boundingBox(),dockBox);
 assert.deepEqual(errors,[]);
 console.log('PASS reservation actions, settings, push and dog routing',typeName(page));
}
async function assertHotfixV487(browser,engine){
 for(const width of [320,390])for(const locale of ['sk','en']){
  const {page,context,errors}=await fixture(browser,1,width,engine);
  try{
   await page.evaluate(locale=>window.ChvostikovoLocale.setLanguage(locale),locale);
   const social=page.locator('#bookingTab .customer-social-v223'),heading=social.locator('h2');
   await page.waitForFunction(()=>document.querySelector('#bookingTab .customer-social-v223>h2').textContent.startsWith('👍'));
   assert.equal(await heading.textContent(),locale==='en'?'👍 Follow Chvostíkovo':'👍 Sledujte Chvostíkovo');
   await social.locator(':scope>.lg-v3-material').waitFor({state:'attached'});
   const style=await heading.evaluate(e=>{const props=['fontSize','fontFamily','fontWeight','lineHeight','color'],a=getComputedStyle(e),b=getComputedStyle(document.querySelector('#designNearest h2'));return props.map(p=>[p,a[p],b[p]]);});
   assert(style.every(([,a,b])=>a===b),'social heading matches the actual card heading: '+JSON.stringify(style));
   await social.scrollIntoViewIfNeeded();
   assert(await social.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&e.scrollWidth<=e.clientWidth;}));
   assert.equal(await social.locator('.customer-social-subtitle-v224').count(),0);
   assert.equal(await social.locator('a').count(),2);
   await social.screenshot({path:path.join(out,`social-${engine}-${width}-${locale}.png`)});
   for(const id of ['bookingDockDogV485','bookingDockSettingsV485']){
    const trigger=page.locator('#'+id),panel=page.locator('#bookingDockMenuV485');
    const clean=async()=>{const v=await panel.locator('.booking-dock-close').evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return{outline:s.outlineStyle,border:s.borderTopWidth,bg:s.backgroundColor,shadow:s.boxShadow,w:r.width,h:r.height,text:e.textContent,label:e.getAttribute('aria-label')};});assert.equal(v.outline,'none');assert.equal(v.border,'0px');assert.equal(v.bg,'rgba(0, 0, 0, 0)');assert.equal(v.shadow,'none');assert(v.w>=44&&v.h>=44);assert.equal(v.text,'×');assert.equal(v.label,locale==='en'?'Close':'Zavrieť');};
    await trigger.tap();await clean();
    if(id==='bookingDockSettingsV485'){
     assert.equal((await trigger.innerText()).trim(),'Menu');
     assert(await panel.locator('#bookingDockPushV485').isHidden(),'preferences stay collapsed by default');
     await panel.locator('[data-dock-action=appSettings]').click();await clean();
     assert(await panel.locator('.booking-dock-locale').evaluate(e=>e.previousElementSibling.contains(document.getElementById('bookingDockPushV485'))&&e.nextElementSibling.matches('.booking-dock-theme')&&e.firstElementChild.matches('span')&&(()=>{const t=e.lastElementChild.getBoundingClientRect(),n=document.getElementById('bookingDockPushV485').getBoundingClientRect();return e.firstElementChild.getBoundingClientRect().left<t.left&&t.width===n.width&&t.height===n.height&&Math.abs(t.right-n.right)<1&&[...e.querySelectorAll('button')].every(b=>b.getBoundingClientRect().width>=24&&b.getBoundingClientRect().height>=44);})()),'Language label left, same track geometry on right below notifications and before Appearance');
     assert(await panel.locator('details.booking-dock-app-settings').evaluate(e=>e.open&&e.contains(document.getElementById('bookingDockPushV485'))));
     await panel.locator('[data-dock-action=appSettings]').click();
     assert(await panel.locator('#bookingDockPushV485').isHidden());
     assert(await panel.locator('[data-dock-action=appSettings]').evaluate(e=>e===document.activeElement));
    }
    await panel.screenshot({path:path.join(out,`menu-${id}-${engine}-${width}-${locale}.png`)});
    await panel.locator('.booking-dock-close').tap();assert(await panel.isHidden());
    await trigger.evaluate(e=>e.click());await clean();
    await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
    assert(await panel.locator('.booking-dock-close').evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')&&getComputedStyle(e).outlineStyle==='none'&&getComputedStyle(e).textDecorationLine.includes('underline')),'real keyboard focus remains visible');
    await page.keyboard.press('Enter');assert(await panel.isHidden());
    // Keyboard activation of the invoker must also retain the initial indicator.
    await trigger.focus();await page.keyboard.press('Enter');
    assert(await panel.locator('.booking-dock-close').evaluate(e=>e===document.activeElement&&getComputedStyle(e).outlineStyle==='none'&&getComputedStyle(e).textDecorationLine.includes('underline')));
    await page.keyboard.press('Escape');assert(await panel.isHidden());assert(await trigger.evaluate(e=>document.activeElement===e),'keyboard invoker focus restored');
   }
   assert.deepEqual(errors,[]);console.log('PASS v487 social glass/heading + both close controls touch/programmatic/keyboard',engine,width,locale);
  }finally{await context.close();}
 }
}
async function assertDogVisibilityV488(browser,engine){
 const {page,context,errors}=await fixture(browser,2,320,engine);
 try{
  await page.evaluate(()=>{state.data.dogs[0].share_name_photo=true;state.data.dogs[1].share_name_photo=false;window.__visibilityWrites=[];window.__rejectVisibility=false;const old=window.fetch;window.fetch=async (url,options={})=>{let body=null;try{body=JSON.parse(options.body)}catch{}if(body?.action!=='set_photo_visibility')return old(url,options);window.__visibilityWrites.push(body);return new Response(JSON.stringify(window.__rejectVisibility?{error:'synthetic refusal'}:{ok:true}),{status:window.__rejectVisibility?400:200});};});
  const panel=page.locator('#bookingDockMenuV485'),dialog=page.locator('#dogDetailsModal'),toggle=dialog.locator('#privacyToggle');
  async function open(id){await page.evaluate(id=>{state.selectedDogId=id;renderAll();},id);await page.locator('#bookingDockDogV485').tap();await panel.locator('[data-dock-action=menuDogDetails]').tap();const chooser=page.locator('#dogChoiceModalV276');if(await chooser.isVisible())await chooser.getByRole('button',{name:id===1?'Bella':'Iris'}).click();await dialog.waitFor();}
  await open(2);
  assert.equal(await dialog.locator('#dogName').inputValue(),'Iris');assert.equal(await toggle.getAttribute('aria-checked'),'false');
  const dogSwitch=await toggle.evaluate(e=>{const row=e.closest('.privacy-row'),name=document.getElementById('dogName'),r=e.getBoundingClientRect(),s=getComputedStyle(e),p=e.querySelector('.dog-visibility-hit-area')?.getBoundingClientRect();return {beforeName:row.nextElementSibling.contains(name),afterLabel:row.firstElementChild.getBoundingClientRect().left<r.left,width:r.width,height:r.height,hitHeight:p?.height,hitWidth:p?.width,minW:s.minWidth,minH:s.minHeight,flex:s.flex};});
  assert(dogSwitch.beforeName&&dogSwitch.afterLabel&&dogSwitch.width===52&&dogSwitch.height===31&&dogSwitch.hitHeight>=44&&dogSwitch.hitWidth>=44,JSON.stringify(dogSwitch));
  const hit=await toggle.locator('.dog-visibility-hit-area').boundingBox();await page.touchscreen.tap(hit.x+hit.width/2,hit.y+3);await toggle.locator('xpath=self::*[@aria-checked="true" and not(@disabled)]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.__visibilityWrites),[{action:'set_photo_visibility',dog_id:2,granted:true}]);
  await page.evaluate(()=>{window.__rejectVisibility=true});await toggle.click();await toggle.locator('xpath=self::*[@aria-checked="true" and not(@disabled)]').waitFor();
  assert.deepEqual(await page.evaluate(()=>state.data.dogs.map(d=>d.share_name_photo)),[true,true]);
  assert.deepEqual(await page.evaluate(()=>window.__visibilityWrites[1]),{action:'set_photo_visibility',dog_id:2,granted:false});
  await dialog.locator('#dogDetailsClose').tap();await open(1);assert.equal(await toggle.getAttribute('aria-checked'),'true');await dialog.locator('#dogDetailsClose').tap();
  await page.evaluate(()=>{state.data.profile.privacy_notice_acknowledged_at='2026-12-05T19:24:00Z';});
  await page.locator('#bookingDockSettingsV485').tap();
  assert.equal(await panel.getByRole('button',{name:'Súhlasy a podmienky'}).count(),0);
  await panel.getByRole('button',{name:'Súkromie',exact:true}).tap();
  const privacy=page.locator('#privacyInfoModal');await privacy.waitFor();
  assert.match(await privacy.locator('footer').innerText(),/Oboznámenie potvrdené dňa.*20:24/s);
  assert.equal(await privacy.locator('#privacyToggle, input, #settingsPrivacyToggleV99').count(),0,'the notice is read-only and has no copy of the switch');
  await privacy.locator('#privacyInfoClose').tap();await privacy.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);console.log('PASS v488 dog #2 privacy scope, rollback, original dog and legal menu',engine);
 }finally{await context.close();}
}
async function assertCalendarGlow(browser,engine){
 for(const width of [320,390])for(const locale of ['sk','en']){
  const {page,context,errors}=await fixture(browser,1,width,engine);
  try{
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.clock.setFixedTime(new Date('2026-12-05T10:00:00Z'));
   await page.evaluate(locale=>{window.ChvostikovoLocale.setLanguage(locale);state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-23',valid_until:'2026-12-23'}];renderAll();loading(false);},locale);
   const overview=page.locator('#customerWinterLights-overview .winter-lit-bulb');
   assert.equal(await overview.count(),8);
   const margins=await page.locator('#bellaOverviewScrollV454>:is(#designTicket,#designNearest)').evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e).marginBlockStart));
   assert.deepEqual(margins,['12px','12px'],'only the overview section starts get 2px more breathing room');
   assert(await overview.evaluateAll(ns=>ns.every(e=>getComputedStyle(e).animationName==='customer-winter-glow-soft')));
   for(const motion of ['no-preference','reduce']){
    await page.emulateMedia({reducedMotion:motion});
    await page.locator('#bookingDockSettingsV485').click();
    const settings=page.locator('#bookingDockMenuV485');
    assert.equal(await settings.getByRole('checkbox',{name:locale==='en'?'Twinkling lights':'Preblikávanie svetielok'}).count(),0);
    const appSettings=settings.locator('details.booking-dock-app-settings');
    const notifications=settings.getByRole('switch',{name:locale==='en'?'Notifications':'Upozornenia'});
    await appSettings.locator('summary').waitFor();
    assert.equal(await appSettings.evaluate(e=>e.open),false,'app preferences are collapsed when opening Menu');
    await appSettings.locator('summary').click();
    await notifications.waitFor({state:'visible'});
    assert(await appSettings.evaluate(e=>e.open),'the notifications switch is inside the expanded app preferences');
    await settings.locator('.booking-dock-close').click();
   }
   await page.locator('#bookingOverviewActionV485').click();
   const strand=page.locator('#customerWinterLights-calendar'),glows=strand.locator('.winter-lit-bulb');
   await strand.waitFor();assert.equal(await glows.count(),8);
   assert(await strand.evaluate(e=>e.getAttribute('aria-hidden')==='true'&&getComputedStyle(e).pointerEvents==='none'));
   const geometry=await strand.boundingBox(),background=await strand.evaluate(e=>getComputedStyle(e).backgroundImage);
   const soft=await glows.evaluateAll(async ns=>{await Promise.all(ns.map(e=>e.getAnimations()[0].ready));return ns.map(e=>{
    const a=e.getAnimations()[0],t=a.effect.getTiming(),opacities=a.effect.getKeyframes().map(k=>Number(k.opacity)),rect=e.getBoundingClientRect().toJSON();
    a.pause();a.currentTime=900;const first=Number(getComputedStyle(e).opacity);
    a.currentTime=2600;const second=Number(getComputedStyle(e).opacity);
    return {duration:t.duration,iterations:t.iterations,opacities,rect,first,second,stable:JSON.stringify(rect)===JSON.stringify(e.getBoundingClientRect().toJSON())};
   });});
   assert(soft.every(v=>v.duration*v.iterations<=5000&&v.opacities.every(o=>o>=.78&&o<=.94)&&v.stable));
   assert(soft.some(v=>Math.abs(v.first-v.second)>.025),'reduced motion retains only a restrained change in intensity');
   await strand.screenshot({path:path.join(out,`glow-${engine}-${width}-${locale}-reduce.png`),animations:'allow'});
   await page.emulateMedia({reducedMotion:'no-preference'});
   const timings=await glows.evaluateAll(async ns=>{await Promise.all(ns.map(e=>e.getAnimations()[0].ready));return ns.map(e=>{const a=e.getAnimations()[0];a.pause();const t=a.effect.getTiming();return{duration:t.duration,delay:t.delay,iterations:t.iterations,total:t.duration*t.iterations+t.delay};});});
   assert.equal(new Set(timings.map(t=>t.delay)).size,8,'each bulb has a distinct rhythm');
   assert(timings.every(t=>t.duration>=1800&&t.iterations===Infinity),'ordinary calendar glow repeats beyond startup');
   const sample=t=>glows.evaluateAll((ns,t)=>{ns.forEach(e=>e.getAnimations()[0].currentTime=t);return ns.map(e=>Number(getComputedStyle(e).opacity));},t);
   const calls=await page.evaluate(()=>window.__calls.length);
   const longFirst=await sample(8900),longSecond=await sample(10600);
   assert(longFirst.some((v,i)=>Math.abs(v-longSecond[i])>.08),'visible calendar glow is still changing after ten seconds');
   const first=await sample(900),a=PNG.sync.read(await strand.screenshot({path:path.join(out,`glow-${engine}-${width}-${locale}-phase-a.png`),animations:'allow'}));
   const second=await sample(2600),b=PNG.sync.read(await strand.screenshot({path:path.join(out,`glow-${engine}-${width}-${locale}-phase-b.png`),animations:'allow'}));
   assert(new Set(first.map(v=>v.toFixed(3))).size>=3&&first.some((v,i)=>Math.abs(v-second[i])>.08),'visible, differing bulb opacity phases');
   let changed=0,outside=0;
   for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const i=(y*a.width+x)*4,d=Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]);if(d>6){changed++;if(!(y>=4&&y<=33&&[0,1,2,3,4,5,6,7].some(n=>Math.abs(x-a.width*((n+.5)/8))<=a.width*.05+2)))outside++;}}
   assert(changed>12&&outside===0,'only halo pixels change; cable/stockings remain static: '+JSON.stringify({changed,outside}));
   assert.equal(await page.evaluate(()=>window.__calls.length),calls,'visual phases cause no network requests');
   assert.deepEqual(await strand.boundingBox(),geometry);
   assert.equal(await strand.evaluate(e=>getComputedStyle(e).backgroundImage),background,'original SVG remains static and unchanged');
   await glows.evaluateAll(ns=>window.__winterGlowNodes=ns);
   await page.evaluate(()=>renderAll());
   assert(await glows.evaluateAll(ns=>ns.length===8&&ns.every((e,i)=>e===window.__winterGlowNodes[i]&&e.getAnimations()[0]?.playState==='paused')),'redraw preserves nodes without restarting the sampled animation');
   await page.emulateMedia({reducedMotion:'reduce'});
   assert(await glows.evaluateAll(ns=>ns.every(e=>getComputedStyle(e).animationName==='customer-winter-glow-soft')));
   await glows.evaluateAll(ns=>ns.forEach(e=>e.getAnimations()[0]?.finish()));
   assert(await glows.evaluateAll(ns=>ns.every(e=>!e.getAnimations().length&&Math.abs(Number(getComputedStyle(e).opacity)-.88)<.01)),'halos settle at constant opacity');
   await page.clock.setFixedTime(new Date('2027-01-01T10:00:00Z'));await page.evaluate(()=>renderAll());
   assert.equal(await page.locator('.winter-lit-bulb').count(),0,'outside December both strand and halos are removed');
   assert.deepEqual(errors,[]);console.log('PASS repeated ordinary glow, static stockings, softer reduced motion, no switch, redraw/no requests',engine,width,locale,JSON.stringify({changed,outside}));
  }finally{await context.close();}
 }
}
async function assertDarkAppearance(browser,engine){
 const sample=await fixture(browser,1,390,engine,'',{syntheticPhotos:true});
 const {page,context,errors}=sample;
 const theme=()=>page.locator('html').getAttribute('data-customer-theme');
 const bg=()=>page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
 const nav=await page.locator('.bottom-nav').boundingBox();
 try{
  await page.emulateMedia({colorScheme:'dark'});await page.locator('html[data-customer-theme="dark"]').waitFor();
  assert.equal(await bg(),'rgb(33, 25, 35)');
  const activeHome=await page.locator('#navBooking').evaluate(e=>{
    const fg=getComputedStyle(e.lastElementChild).color;
    return {fg,stroke:getComputedStyle(e.querySelector('svg path')).stroke,active:e.matches('.active,[aria-current=page]')};
  });
  assert.deepEqual(activeHome,{fg:'rgb(40, 24, 14)',stroke:'rgb(40, 24, 14)',active:true});
  await page.waitForSelector('.bottom-nav>.lg-v3-material',{state:'attached'});
  assert.match(await page.locator('.bottom-nav>.lg-v3-material').evaluate(e=>getComputedStyle(e).backgroundColor),/^rgba?\((42, 35, 48|49, 37, 52)/,'dark material cannot be a white dock underneath dark labels');
  await page.locator('#bookingDockSettingsV485').evaluate(b=>b.click());
  const menu=page.locator('#bookingDockMenuV485[open]');
  await menu.locator('[data-dock-action=appSettings]').click();
  assert.equal(await menu.locator('[data-customer-theme-choice="dark"]').getAttribute('aria-pressed'),'true');
  await menu.locator('[data-customer-theme-choice="light"]').evaluate(b=>b.click());
  assert.equal(await theme(),'light');
  await page.emulateMedia({colorScheme:'light'});await page.emulateMedia({colorScheme:'dark'});
  assert.equal(await theme(),'light','saved user choice wins');
  await menu.locator('[data-customer-theme-choice="dark"]').evaluate(b=>b.click());
  assert.equal(await menu.locator('[data-customer-theme-choice="dark"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>localStorage.getItem('chvo.customer.theme.v1')),'dark');
  await page.locator('#bookingDockMenuV485').evaluate(e=>e.close());
  assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav);
  await page.route(/\/storage\/v1\/object\/public\/chvostikovo-bulletin-public\/fixture\/dark-notice\.png$/,r=>r.fulfill({body:fs.readFileSync('loading-brand.png'),contentType:'image/png'}));
  await page.evaluate(async()=>{window.__noticeFixture=[{id:61,active:true,title:'Oznam',body:'Text oznamu',image_path:'fixture/dark-notice.png',overview_text:'Podrobnosti',valid_from:'2020-01-02',show_in_overview:true}];await loadAnnouncements(true);});
  const overview=await page.locator('#customerNoticeOverviewV376').evaluate(e=>{
    const panel=e.querySelector('.customer-notice-panel-v383');
    return [getComputedStyle(e).backgroundColor,getComputedStyle(panel).backgroundColor,getComputedStyle(panel).boxShadow];
  });
  assert.notEqual(overview[0],overview[1]);
  assert.match(overview[2],/inset/);
  await page.getByText('Otvoriť oznam',{exact:false}).first().evaluate(e=>e.click());
  const close=page.locator('#customerBulletinArticleV229 .customer-bulletin-close-v229');
  const paint=await close.evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return [s.outlineStyle,s.borderTopWidth,s.backgroundColor,r.height]});
  assert.deepEqual(paint.slice(0,3),['none','0px','rgba(0, 0, 0, 0)']);assert(paint[3]>=44);
  assert.equal(await page.locator('#customerBulletinArticleV229 .customer-bulletin-photo-v229').evaluate(e=>getComputedStyle(e).filter),'brightness(0.84)');
  await close.evaluate(b=>b.click());
  await page.locator('#menuBulletinV229').evaluate(e=>e.click());
  const history=page.locator('#customerBulletinHistoryV229');
  await history.waitFor();
  const noticePaint=await history.evaluate(e=>{
   const title=e.querySelector('h2'),row=e.querySelector('.customer-bulletin-history-row-v229'),excerpt=row.querySelector('.customer-notice-excerpt-v363'),panel=row.querySelector('.customer-notice-panel-v383');
   return [getComputedStyle(title).color,getComputedStyle(title.closest('header')||title.parentElement).backgroundColor,getComputedStyle(excerpt).color,getComputedStyle(panel).backgroundColor];
  });
  assert(contrast(...noticePaint.slice(0,2))>=4.5&&contrast(...noticePaint.slice(2))>=4.5,'modal heading and notice excerpt must contrast on their actual dark surfaces');
  await history.locator('.customer-bulletin-close-v229').evaluate(b=>b.click());
  await page.evaluate(()=>openDogDetails('details'));
  const detail=page.locator('#dogDetailsModal');
  await detail.waitFor();
  for(const id of ['dogName','dogAge']){
   const colors=await detail.locator('#'+id).evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor]});
   assert(contrast(...colors)>=4.5&&luminance(colors[1])<.15,'readonly fields must remain dark and legible: '+id);
  }
  for(const selector of ['#dogDetailsPhotoControl','#privacyToggle']){
   const color=await detail.locator(selector).evaluate(e=>getComputedStyle(e).backgroundColor);
   assert(luminance(color)<.15,'no white dog photo panel or privacy toggle: '+selector);
  }
  assert.equal(await detail.locator('.dog-birthdate-paw-v500 use').getAttribute('href'),'#ci-paw');
  await page.evaluate(()=>closeDogDetails(true));
  await page.evaluate(()=>showAuth('login'));
  const login=await page.locator('#loginForm').evaluate(f=>({back:!!document.getElementById('authBackV403').getClientRects().length,signup:!!document.getElementById('showSignup').getClientRects().length,
   diff:Math.abs(f.querySelector('.remember-row').getBoundingClientRect().top-document.getElementById('forgotPasswordBtn').getBoundingClientRect().top),
   color:getComputedStyle(document.querySelector('#customerLocaleSwitchV408 button')).color}));
  assert.equal(await bg(),'rgb(33, 25, 35)','pinned iPhone wallpaper stays on dark canvas in auth');
  assert(!login.back&&login.signup&&login.diff<2);assert(contrast(login.color,'rgb(255, 255, 255)')>=4.5,'brand auth language control stays legible');
  await page.evaluate(()=>showAuth('signup'));
  assert.equal(await page.locator('#signupPhonePrefix').evaluate(e=>getComputedStyle(e).borderLeftWidth),'0px');
  const privacyColors=await page.locator('#privacyInfoBtn').evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e.closest('.auth-card')||e).backgroundColor]);
  assert(contrast(...privacyColors)>=4.5,'dark signup action is legible: privacyInfoBtn');
  // The inactive login switch is transparent; sample its actually painted
  // gradient backdrop, without the glyphs, rather than treating transparent black as black.
  const loginSwitch=page.locator('#showLogin');
  const loginColors=await loginSwitch.evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor]});
  assert.equal(loginColors[1],'rgba(0, 0, 0, 0)');
  const loginInlineStyle=await loginSwitch.evaluate(el=>{
   const style=el.getAttribute('style');
   el.style.setProperty('color','transparent','important');el.style.setProperty('text-shadow','none','important');
   if(getComputedStyle(el).color!=='rgba(0, 0, 0, 0)')throw Error('Auth backdrop probe left the foreground painted');
   return style;
  });
  let loginBackground;
  try{loginBackground=PNG.sync.read(await loginSwitch.screenshot({animations:'disabled',scale:'css'}));}
  finally{await loginSwitch.evaluate((el,style)=>style===null?el.removeAttribute('style'):el.setAttribute('style',style),loginInlineStyle);}
  const loginRatios=[];
  for(const x of [.25,.5,.75])for(const y of [.35,.5,.65]){
   const off=(Math.floor(loginBackground.width*x)+Math.floor(loginBackground.height*y)*loginBackground.width)*4;
   const rgb=Array.from(loginBackground.data.subarray(off,off+3)).join(', ');
   loginRatios.push(contrast(loginColors[0],'rgb('+rgb+')'));
  }
  assert(Math.min(...loginRatios)>=4.5,'dark signup action is legible over the actual gradient: showLogin '+loginRatios.join(', '));
  await page.emulateMedia({colorScheme:'light'});
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await theme(),'dark','saved setting is applied on the next page load');
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
 const boot=await fixture(browser,0,320,engine,'',{coldBoot:true,beforeNavigate:p=>p.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'})});
 try{
  assert.equal(await boot.page.locator('html').getAttribute('data-customer-theme'),'dark');
  const paws=boot.page.locator('#loading .customer-boot-paws-v474 svg');
  assert.equal(await paws.count(),24);
  assert(await paws.evaluateAll(nodes=>nodes.every(e=>getComputedStyle(e).animationName==='none'&&Number(getComputedStyle(e).opacity)===.33)));
  await boot.page.emulateMedia({colorScheme:'dark',reducedMotion:'no-preference'});
  assert(await paws.evaluateAll(nodes=>{
   const late=nodes.at(-1),a=late.getAnimations()[0];if(!a)return false;
   a.pause();a.currentTime=0;
   return Number(getComputedStyle(late).opacity)===0;
  }),'dark late paw is invisible before its first animation step (no all-paws flash)');

  assert.equal(await boot.page.locator('#loading').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(33, 25, 35)');
 }finally{await boot.context.close();}
 console.log('PASS dark preference, independent device scheme, Settings, login/signup, notice focus and original boot paws',engine);
}
async function assertPlumSurfaces(browser,engine){
 const sample=await fixture(browser,2,390,engine,'',{syntheticPhotos:true});
 const {page,context,errors}=sample;
 try{
  const avatar=page.locator('#bookingDockDogV485 .booking-dock-dog-photo img');
  const nav=page.locator('.bottom-nav'),initial=await nav.boundingBox();
  await avatar.waitFor();
  assert.equal((await avatar.boundingBox()).width,26,'28px avatar ring without changing dock height');
  assert.equal((await page.locator('#bookingDockDogV485').innerText()).trim(),'Môj psík');
  const old=await avatar.elementHandle();
  await page.evaluate(()=>{state.data.dogs[0].photo_url+='?rotated=1';renderAll();});
  assert(await old.evaluate(e=>e.isConnected),'unchanged owned photo does not flash on token renewal');
  await page.evaluate(()=>{state.selectedDogId=2;renderAll();});
  assert.equal(await avatar.count(),0,'dog with no photo shows paw, not other dog');
  assert.equal(await page.locator('#bookingDockDogV485 svg').evaluate(e=>getComputedStyle(e).visibility),'visible');
  await page.evaluate(()=>{state.selectedDogId=1;state.data.dogs=state.data.dogs.slice(0,1);renderAll();});
  assert.deepEqual(await nav.boundingBox(),initial);
  await page.clock.setFixedTime(new Date('2026-12-06T10:00:00Z'));
  const check=async(level,date)=>{
   await page.evaluate(date=>{state.data.vaccinations=state.data.vaccinations.filter(v=>v.dog_id===1);state.data.vaccinations.forEach(v=>v.valid_until=date);state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-11-23',valid_until:'2026-12-23'}];renderAll();},date);
   const selector='#bookingVaccinationStatus.'+level+'>span:last-child';
   await page.waitForFunction(selector=>{const e=document.querySelector(selector);return e?.isConnected&&/^rgb/.test(getComputedStyle(e).color);},selector);
   const colors=await page.evaluate(selector=>{const e=document.querySelector(selector);return [getComputedStyle(e).color,getComputedStyle(e.closest('.dog-overview-content')||document.getElementById('bookingDogProfile')).backgroundColor];},selector);
   if(colors[1].startsWith('rgb('))assert(contrast(...colors)>=4.5,'status text reads on the card: '+colors);
   return colors[0];
  };
  for(const mode of ['light','dark']){
   await page.emulateMedia({colorScheme:mode});await page.locator('html[data-customer-theme="'+mode+'"]').waitFor();
   const valid=await check('valid','2027-03-06');
   const warning=await check('warning','2026-12-31');
   const invalid=await check('invalid','2026-12-05');
   assert.equal(new Set([valid,warning,invalid]).size,3,mode+': '+[valid,warning,invalid].join(' | '));
   const badge=await page.locator('#designTicket .design-validity').evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);
   assert(contrast(...badge)>=4.5,'pass date reads on both schemes');
  }
  await page.locator('#bookingVaccinationStatus').click();
  const vaccine=page.locator('#dogDetailsModal[data-mode=vaccinations]');
  await vaccine.waitFor();
  assert.equal(await vaccine.locator('.vaccine-box').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(48, 38, 51)');
  await page.evaluate(()=>openDogDetails('vaccinations',false,'dates'));
  assert.equal(await vaccine.locator('#rabiesUntil').evaluate(e=>getComputedStyle(e).color),'rgb(248, 237, 247)');
  await page.evaluate(()=>document.getElementById('dogDetailsModal').classList.add('hidden'));
  await page.evaluate(()=>window.openDogVisitsV99());
  const visits=page.locator('#dogVisitsModalV99');
  await visits.waitFor();
  const visitPanel=await visits.locator('.dog-visits-card-v99').evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e.closest('#dogVisitsModalV99')).getPropertyValue('--theme-panel').trim()]);
  assert.equal(visitPanel[0],'rgb(56, 44, 59)','brighter matte visit surface');
  // The visits refresh can replace the tile after Playwright resolves a locator.
  // Read its live node and both painted colors in the same browser turn.
  const painted=await page.waitForFunction(()=>{
   const label=document.querySelector('#dogVisitsModalV99:not(.hidden) .dog-visits-total-v99>span');
   if(!label?.isConnected||!label.getClientRects().length)return false;
   const colors=[getComputedStyle(label).color,getComputedStyle(label.parentElement).backgroundColor];
   return colors.every(color=>/^rgb\(\d+, \d+, \d+\)$/.test(color))?colors:false;
  });
  const total=await painted.jsonValue();
  await painted.dispose();
  assert(contrast(...total)>=4.5,'visit label reads on its tile: '+total.join(' / '));
  await visits.locator('#dogVisitsCloseV99').click();
  await page.evaluate(()=>{
   state.data.requests=[{id:901,dog_id:1,status:'approved',reservation_date:'2026-12-08',entry_type:'single',can_manage:true}];
   state.data.availability.days=[{date:'2026-12-08',available:4,capacity:8,occupied:4,bookings_open:true,dogs:[{dog_id:12,name:'Fixture Photo',photo_url:'https://inbox.fixture/storage/fixture-classmate.png',sex:'female'},{dog_id:13,name:'Fixture No Photo',sex:'male'}]}];
   renderAll();
  });
  const upcoming=page.locator('#designNearest .design-visit-card:not(.design-visit-empty)').first();
  await page.emulateMedia({colorScheme:'light'});await page.locator('html[data-customer-theme="light"]').waitFor();
  const lightCard=await upcoming.evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundColor,shadow:s.boxShadow,outer:getComputedStyle(e.closest('#designNearest')).backgroundColor,ink:getComputedStyle(e.querySelector('.design-nearest-head strong')).color};});
  assert.equal(lightCard.background,'rgb(255, 243, 232)');
  assert.notEqual(lightCard.background,lightCard.outer,'the light visit card must not merge with its parent');
  assert.match(lightCard.shadow,/inset/);assert(contrast(lightCard.ink,lightCard.background)>=4.5);
  await page.emulateMedia({colorScheme:'dark'});await page.locator('html[data-customer-theme="dark"]').waitFor();
  assert.equal(await upcoming.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(48, 49, 57)','approved graphite raised card on dark Overview');
  await upcoming.locator('.design-friends-button').click();
  const classmate=page.locator('#customerDesignModal .design-classmates-v477 .design-roster-row').first();
  await classmate.waitFor();
  const peer=await classmate.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);
  assert(contrast(...peer)>=4.5,'classmates are legible, with a matte surface');
  assert.equal(await page.locator('#customerDesignModal .design-modal-card>header').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(48, 38, 51)');
  const withoutPhoto=page.locator('#customerDesignModal .design-roster-row').filter({hasText:'Fixture No Photo'}).locator('.design-friend-photo');
  await page.locator('html.customer-winter-v480').waitFor();
  assert.match(await withoutPhoto.evaluate(e=>getComputedStyle(e,'::after').backgroundImage),/data:image\/svg/,'named fallback paw gets a seasonal hat without disclosing any photo');
  assert.equal(await withoutPhoto.locator('img').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS plum vaccination statuses, progress/date contrast, owned avatar and visits',engine);
 }finally{await context.close();}
}
async function assertBookingTrayV498(browser,engine){
const days=Array.from({length:31},(_,i)=>new Date(Date.UTC(2026,11,i+1))).filter(d=>d.getUTCDay()>0&&d.getUTCDay()<6).map(d=>({date:d.toISOString().slice(0,10),capacity:11,available:8,occupied:3,bookings_open:true}));
 for(const [width,height,theme,locale] of [[320,640,'dark','en'],[320,640,'light','sk'],[390,844,'light','sk'],[430,932,'dark','sk']]){
  const {context,page}=await fixture(browser,1,width,engine);
  try{
   await page.setViewportSize({width,height});
   await page.emulateMedia({reducedMotion:'reduce',colorScheme:theme});
   // MediaQueryList change is asynchronous: await the real theme paint before freezing time/rendering.
   await page.locator(`html[data-customer-theme="${theme}"]`).waitFor();
   await page.clock.setFixedTime(new Date('2026-12-01T08:38:00Z'));
   await page.evaluate(({days,locale})=>{
    window.ChvostikovoLocale.setLanguage(locale);state.data.availability.days=days;state.data.availability.opening_preview=[{date:'2027-01-01',bookings_open:false}];
    state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:0,total_entries:10,valid_from:'2026-12-01',valid_until:'2026-12-31'}];
    renderAll();
    document.getElementById('bookingOverviewActionV485').click();
   },{days,locale});
   const tray=page.locator('#bookingSelectionTrayV498'), list=page.locator('#bookingPickerTaxiByDayV91');
   const cell=d=>page.locator('#bookingPickerV37 .booking-day-v37[data-date="2026-12-'+d+'"]');
   await cell('07').waitFor();
   assert(await tray.isHidden(),'zero days');
   for(const d of ['07','10','16','30'])await cell(d).evaluate(b=>b.click());
   await tray.waitFor();
   await page.waitForFunction(()=>document.querySelector('#bookingPickerTaxiByDayV91').style.getPropertyValue('--booking-list-cap-v498'));
   // A real booking surface previously also triggered the global touch-back handler.
   const gesture=await page.locator('#bookingPickerSubmitV37').evaluate(button=>{
    const rect=button.getBoundingClientRect(),x=rect.left+18,y=rect.top+rect.height/2;
    const touch=(type,px)=>{
     const item={identifier:7,clientX:px,clientY:y,target:button};
     const event=new Event(type,{bubbles:true,cancelable:true});
     Object.defineProperties(event,{touches:{value:type==='touchend'?[]:[item]},changedTouches:{value:[item]}});
     button.dispatchEvent(event);
    };
    const pointer=(type,px)=>button.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:7,button:0,clientX:px,clientY:y}));
    touch('touchstart',x);pointer('pointerdown',x);pointer('pointermove',x+100);
    touch('touchmove',x+100);pointer('pointerup',x+100);touch('touchend',x+100);
    return {idle:button.dataset.swipeState==='ready'&&!button.classList.contains('booking-swipe-drag-v474'),
     selected:document.querySelectorAll('#bookingPickerDaysV37 .booking-day-v37.selected').length,
     hidden:document.getElementById('bookingPickerV37').classList.contains('hidden')};
   });
   assert.deepEqual(gesture,{idle:true,selected:4,hidden:false},'an incomplete swipe neither submits nor closes or clears the draft');
   if(theme==='dark'){
    const [ink,bg]=await list.locator('.selected-day-head-v462>strong').first().evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e.closest('.design-selected-day')).backgroundColor]);
    assert(contrast(ink,bg)>=4.5,'dark selected date contrast');
    const calendarColors=await cell('07').evaluate(e=>[getComputedStyle(e.querySelector('strong')).color,getComputedStyle(e).backgroundColor]);
    assert(contrast(...calendarColors)>=4.5,'dark selected calendar tile date contrast');
    assert.equal(calendarColors[1],'rgb(72, 52, 66)','selected dark dates use the approved muted plum surface with a rose border');

   }
   const heading=page.locator('#bookingPickerDaysV37 .calendar-month-v438').first();
   assert.equal(await heading.textContent(),'December 2026');
   const scroller=page.locator('#bookingCalendarScrollV498');
   const outer=await scroller.evaluate(el=>{
    el.scrollLeft=80;
    const r=el.querySelector('.calendar-month-rail-v445');
    return [el.scrollLeft,el.scrollWidth<=el.clientWidth+1,r.scrollWidth>r.clientWidth,r.clientWidth<=el.clientWidth+1];
   });
   assert.deepEqual(outer,[0,true,true,true],'only the month rail can overflow horizontally');
   const monthControls=page.locator('#bookingPickerDaysV37 .calendar-controls-v459 button');
   const monthRail=page.locator('#bookingPickerDaysV37 .calendar-month-rail-v445');
   await monthControls.last().evaluate(b=>b.click());
   assert(await monthRail.evaluate(el=>el.scrollLeft>0),'January stays reachable with the tray open');
   await monthControls.first().evaluate(b=>b.click());
   assert.equal(await monthRail.evaluate(el=>el.scrollLeft),0);
   assert.equal(await page.locator('#bookingPickerSubmitV37').evaluate(e=>parseFloat(getComputedStyle(e,'::before').width)),62);

   // 320 stays in one row with a wider fallback font; the wider iPhone
   // viewport also has a stronger font stress because its text scales up.
   const spacing=width===320?.25:width===430?.55:0;
   const widerFont=spacing?await page.addStyleTag({content:'#bookingSelectionTrayV498 .selected-day-single-v499 *{font-family:DejaVu Sans, sans-serif!important;letter-spacing:'+spacing+'px}'}):null;
   const layouts=await list.locator('.selected-day-single-v499').evaluateAll(rows=>rows.map(row=>{
    const d=row.querySelector('time'),p=row.querySelector('.selected-pass-badge-v462'),taxi=row.querySelector('.taxi-switch-v479'),box=e=>e.getBoundingClientRect();
    const [a,b,c]=[d,p,taxi].map(box),r=box(row);
    return {geometry:[a,b,c,r].map(x=>[x.left,x.right,x.width,x.height]),cli:taxi.clientWidth,scroll:taxi.scrollWidth,buttons:[...taxi.children].map(e=>{const span=e.querySelector('span');return [box(e).width,box(e).height,e.scrollWidth,span?.scrollWidth,span?getComputedStyle(span).fontSize:null,span?getComputedStyle(span).letterSpacing:null]}),date:d.textContent,badge:p.textContent,sameLine:Math.abs((a.y+a.height/2)-(b.y+b.height/2))<2&&Math.abs((a.y+a.height/2)-(c.y+c.height/2))<2,
     room:a.right<=b.left&&b.right<=c.left&&c.right<=r.right&&taxi.scrollWidth<=taxi.clientWidth+1&&[...taxi.children].every(e=>box(e).height>=44&&box(e).width>=44)};
   }));
   assert.equal(layouts.length,4);
   assert.equal(layouts[0].date,locale==='en'?'Mon 7/12':'Po. 7. 12.');
   assert.equal(layouts[0].badge,locale==='en'?'Visit 1 of 10':'Vstup 1 z 10');
   assert(layouts.every(layout=>layout.sameLine&&layout.room),JSON.stringify(layouts));
   await widerFont?.evaluate(el=>el.remove());
   const measure=()=>page.evaluate(()=>{
    let q=s=>document.querySelector(s),box=s=>q(s).getBoundingClientRect();
    let list=q('#bookingPickerTaxiByDayV91'), scroll=q('#bookingCalendarScrollV498');
    return {trayTop:box('#bookingSelectionTrayV498').top,trayBottom:box('#bookingSelectionTrayV498').bottom,calendarBottom:box('#bookingCalendarScrollV498').bottom,dockTop:box('.bottom-nav').top,submitTop:box('#bookingPickerSubmitV37').top,listTop:box('#bookingPickerTaxiByDayV91').top,visible:[...list.children].filter(row=>row.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+.5).length,scroll:list.scrollHeight-list.clientHeight,overflow:list.scrollWidth>list.clientWidth,calendarScroll:scroll.scrollHeight-scroll.clientHeight};
   });
   const first=await measure();
   assert(first.trayBottom<first.dockTop);assert(first.calendarBottom<=first.trayTop);assert(first.submitTop<first.listTop);
   assert.equal(first.visible,2);assert(first.scroll>0);assert(!first.overflow);
   const reached=await page.locator('#bookingCalendarScrollV498').evaluate(el=>{el.scrollTop=el.scrollHeight;const day=el.querySelector('[data-date="2026-12-31"]');return day.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom;});
   assert(reached);
   await list.evaluate(el=>el.scrollTop=el.scrollHeight);
   const taxi=list.locator('[data-taxi-toggle="2026-12-30"]');
   await taxi.focus();await taxi.press('Enter');
   assert.equal(await list.locator('.taxi-directions-v459 [data-taxi-mode]').count(),3);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.taxiToggle),'2026-12-30');
   const second=await measure();
   assert(second.calendarBottom<=second.trayTop);assert(second.trayBottom<second.dockTop);assert(!second.overflow);
   await list.locator('.taxi-directions-v459 [data-taxi-mode]').last().click();
   assert.equal(await list.locator('.taxi-directions-v459 [aria-pressed=true]').count(),1);
   console.log('PASS booking tray, month-end, transport and keyboard',engine,width,theme,locale);
  }finally{await context.close();}

 }
}
(async()=>{
 for(const type of process.env.V3_ENGINE==='webkit'?[webkit]:process.env.V3_ENGINE==='chromium'?[chromium]:[chromium,webkit]){
 let browser;const engine=type.name();
 if(process.argv.includes('--booking-tray-only')){browser=await launch(type);try{await assertBookingTrayV498(browser,engine);}finally{await browser.close();}continue;}
 if(process.argv.includes('--plum-only')){browser=await launch(type);try{await assertPlumSurfaces(browser,engine);}finally{await browser.close();}continue;}
 if(process.argv.includes('--theme-only')){browser=await launch(type);try{await assertDarkAppearance(browser,engine);}finally{await browser.close();}continue;}
 if(process.argv.includes('--glow-only')){browser=await launch(type);try{await assertCalendarGlow(browser,engine);}finally{await browser.close();}continue;}
 if(process.argv.includes('--dog-switch-only')){browser=await launch(type);try{await assertDogVisibilityV488(browser,engine);}finally{await browser.close();}continue;}
 if(process.argv.includes('--hotfix-only')){browser=await launch(type);try{await assertHotfixV487(browser,engine);await assertDogVisibilityV488(browser,engine);}finally{await browser.close();}continue;}
 if(process.argv.includes('--dock-only')){
  browser=await launch(type);
  try{for(const width of [320,390]){const sample=await fixture(browser,1,width,engine);try{await assertOverviewDock(sample);}finally{await sample.context.close();}}}
  finally{await browser.close();}
  continue;
 }
 if(process.argv.includes('--seasonal-only')){
  browser=await launch(type);
  try{
   for(const dogs of process.env.V3_TWO_DOGS_ONLY?[2]:[1,2])for(const w of [320,390])for(const locale of ['sk','en']){
    const sample=await fixture(browser,dogs,w,engine,'',{syntheticPhotos:true});
    try{await assertWinter(sample,w,locale);}finally{await sample.context.close();}
   }
  }finally{await browser.close();}
  continue;
 }

 const {PNG}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/pngjs');
 try{for(const dogs of process.env.V3_LOW_CONTEXT?[1]:[1,2])for(const width of process.env.V3_LOW_CONTEXT?[390]:[320,360,390,430,844]){
 browser=await launch(type);const {page,context,errors}=await fixture(browser,dogs,width,engine);
 await page.evaluate(()=>{state.data.passes=[{id:1,dog_id:1,dog_ids:[1,2],total_entries:10,used_entries:6,status:'active',valid_until:'2099-12-31'}];renderPassSummary();renderDog();});await page.waitForTimeout(500);
 const nav=await page.locator('.bottom-nav').boundingBox();
 if(engine==='webkit'&&!process.env.V3_LOW_CONTEXT)await page.waitForFunction(()=>{const d=window.customerLiquidV3Diagnostics?.();return d?.surfaces.some(s=>s.renderer==='webgl'||s.reason);},null,{timeout:15000});
 const diag=await page.evaluate(()=>window.customerLiquidV3Diagnostics?.());
 console.log('READY DIAGNOSTICS',engine,dogs,width,JSON.stringify(diag));
 if(!process.env.V3_BASELINE){assert(diag);assert(diag.contexts<=2);assert(diag.mapGenerations<30);if(process.env.V3_LOW_CONTEXT){assert.equal(diag.contexts,0);assert.equal(diag.mapGenerations,0);}else if(engine==='webkit'){assert(diag.surfaces.some(s=>s.renderer==='webgl'),'WebKit must really render the WebGL output');assert(diag.contexts>=1&&diag.contexts<=2);}console.log('DIAGNOSTICS',engine,dogs,width,JSON.stringify(diag));}
 if(width===390)await page.screenshot({path:path.join(out,`${process.env.V3_LOW_CONTEXT?'fallback':process.env.V3_BASELINE?'before':'after'}-${engine}-${dogs}.png`),animations:'disabled'});
 for(const id of ['navDog','navBooking']){if(id==='navDog')await require('./liquid-v3-fixture.cjs').openLegacySettings(page);else await page.locator('#'+id).click();await page.waitForTimeout(120);assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'fixed dock survives tab switching');}
 await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(120);assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'scroll does not reposition dock');
 await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(120);
 if(!process.env.V3_BASELINE&&engine==='chromium'&&width===390){
 // Pixel proof: compare the actual SVG backdrop lens to identical blur without
 // displacement. A supported CSS property alone is deliberately insufficient.
 const wallpaperStyle=await page.locator('body').getAttribute('style');
 // A controlled high-frequency QA backdrop makes this independent of whether
 // the sparse paw tile happens to intersect an edge in a runner's font layout.
 await page.locator('body').evaluate(el=>el.style.setProperty('background-image','repeating-linear-gradient(90deg,#123456 0 3px,#fff 3px 8px)','important'));
 const lens=page.locator('#designNearest>.lg-v3-material');
 const a=PNG.sync.read(await lens.screenshot());
 await lens.evaluate(el=>el.style.backdropFilter='blur(.65px) saturate(115%)');
 const b=PNG.sync.read(await lens.screenshot());
 await lens.evaluate(el=>el.style.removeProperty('backdrop-filter'));
 let changed=0;for(let i=0;i<a.data.length;i+=4)if(Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2])>6)changed++;
 await page.locator('body').evaluate((el,s)=>{if(s===null)el.removeAttribute('style');else el.setAttribute('style',s)},wallpaperStyle);
 assert(changed>100,'actual backdrop pixels must move with the lens');console.log('PASS SVG pixel refraction',dogs,changed);
 // Reduced transparency must release outputs and keep touchable sharp content.
 const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'},{name:'prefers-reduced-motion',value:'reduce'}]});await page.waitForTimeout(120);
 assert.equal(await page.locator('#designNearest>.lg-v3-material').evaluate(el=>getComputedStyle(el).backdropFilter),'none');assert.equal((await page.evaluate(()=>customerLiquidV3Diagnostics())).contexts,0);await cdp.detach();
 }
 if(!process.env.V3_BASELINE&&engine==='webkit'&&width===390&&!process.env.V3_LOW_CONTEXT){
  // Execute the SAME vendored WebGL optics over an explicit striped test source.
  // Compare scale20 with scale0 while keeping blur, material and content fixed.
  await page.evaluate(async()=>{
   const {createWebGLSurface}=await import('/vendor/simple-liquid-glass/webgl.js');
   const source=document.createElement('canvas');source.width=300;source.height=180;source.style.cssText='position:fixed;left:10px;top:30px;width:300px;height:180px';document.body.append(source);source.dataset.liquidGlassRevision='1';
   const c=source.getContext('2d');for(let x=0;x<300;x+=4){c.fillStyle=x%8?'#ffffee':'#123456';c.fillRect(x,0,4,180);}
   const panel=document.createElement('div');panel.id='v3-webgl-proof';panel.style.cssText='position:fixed;left:10px;top:30px;width:300px;height:180px;z-index:99999;overflow:hidden';document.body.append(panel);
   const opts={map:LiquidLens.makeDisplacementMap(300,180,24,18),scale:20,dispersion:0,specular:0,classic:false,neutralPoint:128/255,radius:24,blur:0,saturation:100};
   let active;const ready=new Promise(r=>active=r);const engine=createWebGLSurface(panel,panel,source,opts,status=>{if(status==='active')active();});await ready;
   window.__v3Proof={engine,source,panel,opts};
  });
  const proof=page.locator('#v3-webgl-proof');const a=PNG.sync.read(await proof.screenshot());
  await page.evaluate(()=>__v3Proof.engine.update({...__v3Proof.opts,scale:0}));await page.waitForTimeout(120);
  const b=PNG.sync.read(await proof.screenshot());let edge=0,centre=0;
  for(let y=25;y<a.height-25;y++)for(let x=2;x<a.width-2;x++){const i=(y*a.width+x)*4,d=Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]);if(d>15){if(x<20||x>a.width-20)edge++;else if(x>40&&x<a.width-40)centre++;}}
  assert(edge>100,'WebGL must bend pixels at the edge');assert(centre<20,'lens centre must remain identity');console.log('PASS WebKit actual WebGL edge pixels/identity centre',edge,centre);
  await page.evaluate(()=>{__v3Proof.engine.destroy();__v3Proof.source.remove();__v3Proof.panel.remove();delete window.__v3Proof;});
  // Deterministic lifecycle events: release GPU resources while backgrounded,
  // then rebuild once on foreground without changing the dock geometry.
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(150);assert.equal((await page.evaluate(()=>customerLiquidV3Diagnostics())).contexts,0);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(500);assert((await page.evaluate(()=>customerLiquidV3Diagnostics())).contexts<=2);assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav);
 }

 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);console.log('PASS actual runtime/nav/scroll/overflow',engine,dogs,width);
 await context.close();
 if(dogs===1&&width===390&&!process.env.V3_BASELINE&&
    ((engine==='webkit'&&process.env.V3_LOW_CONTEXT)||engine==='chromium')){
  await assertBookingTrayV498(browser,engine);
  await assertDarkAppearance(browser,engine);
  await assertPlumSurfaces(browser,engine);
  await assertCalendarGlow(browser,engine);
  await assertHotfixV487(browser,engine);
  await assertDogVisibilityV488(browser,engine);
  const dockSample=await fixture(browser,1,390,engine);
  try{await assertOverviewDock(dockSample);}finally{await dockSample.context.close();}
  for(const winterDogs of [1,2])for(const winterWidth of [320,390])for(const winterLocale of ['sk','en']){
   const winter=await fixture(browser,winterDogs,winterWidth,engine,'',{syntheticPhotos:true});
   try{await assertWinter(winter,winterWidth,winterLocale);}finally{await winter.context.close();}
  }
 }
 await browser.close();
 }}finally{await browser?.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
