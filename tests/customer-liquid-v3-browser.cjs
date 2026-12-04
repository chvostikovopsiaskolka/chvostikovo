const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
const out=process.env.V3_SCREENSHOTS||'/tmp/chvo-v3-screenshots';fs.mkdirSync(out,{recursive:true});
const launch=type=>type.launch(type===chromium?{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.PACKED_CHROMIUM?require(process.env.PACKED_CHROMIUM).args:['--no-sandbox']}:{headless:true,executablePath:process.env.WEBKIT_PATH||undefined});
const typeName=page=>page.context().browser().browserType().name();
// Synthetic Bratislava season boundaries; no real user, storage or booking calls.
async function assertWinter({page,errors},w,locale='sk'){
  page.setDefaultTimeout(7500);
  await page.route('**/storage/fixture-friend-b.png',route=>route.fulfill({path:'bella-pilot-v453.webp',contentType:'image/webp'}));
  if(locale==='en'){await page.locator('#navDog').click();await page.locator('#menuSettingsGroup summary').click();await page.locator('#customerLocaleInMenuV409 [data-customer-locale="en"]').click();await page.locator('#navBooking').click();}
  await page.emulateMedia({reducedMotion:'reduce'});
  const render=async date=>{
   await page.clock.setFixedTime(new Date(date));
   await page.evaluate(()=>{
    state.data.dogs.forEach((dog,i)=>{dog.photo_path='fixture/winter-'+i;dog.photo_url='https://inbox.fixture/storage/fixture-dog-'+i+'.png';});
    state.data.requests=[{id:901,dog_id:1,status:'approved',reservation_date:'2026-12-07',entry_type:'single'}];
    state.data.availability.days=[{date:'2026-12-07',available:4,capacity:8,occupied:4,dogs:[{dog_id:12,name:'Aria',photo_url:'https://inbox.fixture/storage/fixture-dog.png',sex:'female'},{dog_id:14,name:'Bella',photo_url:'https://inbox.fixture/storage/fixture-friend-b.png',sex:'female'},{dog_id:13,name:'Psík bez fotky',sex:'male'}],anonymous_dogs:2,bookings_open:true},{date:'2026-12-08',available:7,capacity:8,occupied:1,bookings_open:true}];
    renderAll();loading(false);
   });
  };
  await render('2026-11-30T22:59:59Z');
  const overview=page.locator('#customerWinterLights-overview'), profile=page.locator('#bookingDogProfile');
  assert.equal(await overview.count(),0,'still November in Bratislava');
  const baseNav=await page.locator('.bottom-nav').boundingBox();
  await render('2026-11-30T23:00:00Z');
  await overview.waitFor();
  assert.equal(await overview.count(),1);
  assert.equal(await overview.evaluate(el=>el.previousElementSibling.id),'bookingDogProfile');
  assert.equal(await overview.evaluate(el=>Math.abs(el.getBoundingClientRect().top-el.previousElementSibling.getBoundingClientRect().bottom)<=1),true,'decorative wire stays vertically below the overview card');
  assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),baseNav,'seasonal activation never moves the viewport dock');
  const light=await overview.evaluate(el=>({bg:getComputedStyle(el).backgroundImage,h:el.getBoundingClientRect().height,hit:getComputedStyle(el).pointerEvents,aria:el.getAttribute('aria-hidden'),nodes:el.children.length}));
  assert.match(light.bg,/data:image\/svg/);assert.equal(light.h,32);assert.equal(light.hit,'none');assert.equal(light.aria,'true');assert.equal(light.nodes,0);
  const touchesEdges=async(line,host)=>line.evaluate((el,host)=>{const a=el.getBoundingClientRect(),b=document.querySelector(host).getBoundingClientRect();return Math.abs(a.left-b.left)<1&&Math.abs(a.right-b.right)<1;},host);
  assert(await touchesEdges(overview,'#appView'),'overview strand reaches both real app edges without changing card gutters');
  const ownPhotos=profile.locator('#bookingDogDetailsOpenV242:visible,.dual-dog-picture-v241:visible');
  assert.equal(await ownPhotos.count(),await page.evaluate(()=>state.data.dogs.length));
  for(const photo of await ownPhotos.all()){
   const hat=await photo.evaluate(e=>{const s=getComputedStyle(e,'::after');return{position:s.position,hit:s.pointerEvents,bg:s.backgroundImage,w:parseFloat(s.width),top:s.top,right:s.right,animation:s.animationName}});
   assert.equal(hat.position,'absolute');assert.equal(hat.hit,'none');assert.match(hat.bg,/data:image\/svg/);assert(hat.w>=35);assert(parseFloat(hat.top)<=-15);assert(parseFloat(hat.right)<0);assert.equal(hat.animation,'none');
  }
  assert.equal(await profile.evaluate(e=>getComputedStyle(e,'::before').backgroundImage),'none','no hat on the card corner');
  const wreath=await page.locator('#designNearest').evaluate(e=>{const s=getComputedStyle(e,'::after');return{image:s.backgroundImage,width:parseFloat(s.width),right:parseFloat(s.right),transform:s.transform};});
  assert.match(wreath.image,/data:image\/svg/,'one wreath belongs to reservation card');
  assert(wreath.width>=44&&Math.abs(wreath.right)<=4&&wreath.transform!=='none','wreath sits tilted on the actual corner');
  assert.equal(await overview.evaluate(e=>getComputedStyle(e,'::after').content),'none','no inner card attachments on the edge-to-edge wire');
  const shadow=await page.locator('#designNearest').evaluate(e=>getComputedStyle(e).boxShadow);
  assert.match(shadow,/30px -7px/,'reservation card outer shadow fades without a narrow contour');
  assert.equal(await overview.evaluate(e=>getComputedStyle(e,'::before').animationName),'none','reduced motion uses static glow');
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await overview.evaluate(e=>getComputedStyle(e,'::before').animationName),'customer-winter-glow');
  await page.emulateMedia({reducedMotion:'reduce'});
  const verifyRosterHats=async selector=>{
    const roster=page.locator(selector),portraits=roster.locator('.design-friend-photo:has(img)'),ready=roster.locator('.design-friend-photo.design-photo-ready-v404');
    await ready.nth(1).waitFor();
    assert.equal(await portraits.count(),2,'multiple real portraits included in the fixture');
    const hats=await ready.evaluateAll(photos=>photos.map(photo=>({hat:getComputedStyle(photo,'::after').backgroundImage,w:parseFloat(getComputedStyle(photo,'::after').width),pixels:photo.querySelector('img')?.naturalWidth})));
    assert.equal(hats.length,2);
    assert(hats.every(i=>i.w>=25&&i.pixels>0&&i.hat.includes('data:image/svg+xml')),'every visible portrait gets the same hat');
    assert(await roster.locator('.design-friend-photo:not(:has(img))').count()>=1,'fixture includes a visible no-photo tile');
    assert((await roster.locator('.design-friend-photo:not(:has(img))').evaluateAll(photos=>photos.map(photo=>getComputedStyle(photo,'::after').backgroundImage))).every(image=>image==='none'),'paw-only and anonymous tiles remain undecorated');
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
  await page.locator('#navBookAddV220').click();
  const date=page.locator('.booking-day-v37:not(:disabled)').first(),cal=page.locator('#customerWinterLights-calendar');
  await cal.waitFor();assert.equal(await cal.count(),1);
  const top=page.locator('#customerWinterStockings');assert.equal(await top.count(),1);
  assert.equal(await page.locator('#customerWinterLights-calendar-top').count(),0,'pine strip removed completely');
  assert.equal(await top.evaluate(el=>el.nextElementSibling.id),'bookingPickerDaysV37');
  const boot=await top.evaluate(async el=>{
   const r=el.getBoundingClientRect(),s=getComputedStyle(el),urls=[...s.backgroundImage.matchAll(/url\("([^"\n]+)"\)/g)].map(m=>m[1]);
   const raster=async(url,width,height)=>{
    const image=new Image();image.src=url;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,width,height);
    const {data}=ctx.getImageData(0,0,width,height),points=[];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>16)points.push([x,y]);
    return {columns:new Set(points.map(p=>p[0])).size,minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minY:Math.min(...points.map(p=>p[1])),maxY:Math.max(...points.map(p=>p[1]))};
   };
   const cord=await raster(urls[1],Math.round(r.width),12),stockings=await raster(urls[0],80,44);
   const [size]=s.backgroundSize.split(','),[position]=s.backgroundPosition.split(','),stockingWidth=parseFloat(size);
   const rightGap=parseFloat(position.match(/(?:100% - |right )([0-9.]+)px/)?.[1]||'0');
   return{width:r.width,left:r.left,right:r.right,top:r.top,bottom:r.bottom,hit:s.pointerEvents,cord,stockings,stockingWidth,rightGap,bg:s.backgroundImage,overflow:document.documentElement.scrollWidth>innerWidth||document.querySelector('#bookingPickerV37').scrollWidth>document.querySelector('#bookingPickerV37').clientWidth};
  });
  assert.match(decodeURIComponent(boot.bg),/linearGradient id="fur"/,'original complete illustrated stockings retained');
  assert(await touchesEdges(top,'#bookingPickerV37 .booking-picker-card-v37'),'stocking cord reaches both real booking surface edges');
  assert.equal(boot.cord.columns,Math.round(boot.width),'visible cord pixels cross every horizontal column with no gap');
  assert.equal(boot.cord.minX,0);assert.equal(boot.cord.maxX,Math.round(boot.width)-1);
  assert(boot.cord.minY>0&&boot.cord.maxY<11,'entire stroked cord remains within the painted area');
  assert(boot.stockingWidth>79&&boot.stockingWidth<81&&boot.stockings.minX>0&&boot.stockings.maxX<79&&boot.stockings.minY>0&&boot.stockings.maxY<43,'both stockings keep their original size and uncropped painted bounds');
  assert(boot.rightGap>=15&&boot.rightGap<=17&&boot.hit==='none','stockings remain at the original right-hand inset without intercepting controls: '+JSON.stringify({rightGap:boot.rightGap,hit:boot.hit}));
  assert(boot.left>=0&&boot.right<=w+1&&!boot.overflow,'December picker has no horizontal clipping or scroll');
  const {bg:paintedAssets,...geometry}=boot;
  console.log('GEOMETRY stocking cord',typeName(page),w,locale,JSON.stringify(geometry));
  assert(await touchesEdges(cal,'#bookingPickerV37 .booking-picker-card-v37'),'strand extends to the booking surface edges including padded gutters');
  assert.equal(await cal.evaluate(el=>el.previousElementSibling.id),'bookingPickerDaysV37');
  assert.equal(await cal.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await date.click();
  assert.equal(await cal.count(),1,'calendar redraw retains one strand');
  assert.equal(await top.count(),1,'calendar redraw retains one stockings ornament');
  assert.equal(await date.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(184, 70, 0)','selected date uses the approved darker orange'
  );
  assert.equal(await date.locator('strong').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
  await page.screenshot({path:path.join(out,`calendar-${typeName(page)}-${w}-${locale}.png`),animations:'disabled'});
  assert.equal(await cal.evaluate(el=>el.previousElementSibling.id),'bookingPickerDaysV37');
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
(async()=>{
 for(const type of process.env.V3_ENGINE==='webkit'?[webkit]:process.env.V3_ENGINE==='chromium'?[chromium]:[chromium,webkit]){
 let browser;const engine=type.name();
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
 for(const id of ['navDog','navBooking']){await page.locator('#'+id).click();await page.waitForTimeout(120);assert.deepEqual(await page.locator('.bottom-nav').boundingBox(),nav,'fixed dock survives tab switching');}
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
  for(const winterDogs of [1,2])for(const winterWidth of [320,390])for(const winterLocale of ['sk','en']){
   const winter=await fixture(browser,winterDogs,winterWidth,engine,'',{syntheticPhotos:true});
   try{await assertWinter(winter,winterWidth,winterLocale);}finally{await winter.context.close();}
  }
 }
 await browser.close();
 }}finally{await browser?.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
