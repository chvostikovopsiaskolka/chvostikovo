const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
// Controlled touch events exercise the real boundary handler, not a standalone animation.
async function rubberProof(page,enabled){
 const sc=page.locator('#bellaOverviewScrollV454'),nav=page.locator('.bottom-nav');
 const fixed=await page.evaluate(()=>({nav:document.querySelector('.bottom-nav').getBoundingClientRect().toJSON(),profile:document.getElementById('bookingDogProfile').getBoundingClientRect().toJSON()}));
 const fire=async(type,dx=0,dy=0,multi=false,cancelable=true)=>sc.evaluate((el,{type,dx,dy,multi,cancelable})=>{
  const r=el.getBoundingClientRect(),t={identifier:1,clientX:r.left+40+dx,clientY:r.top+50+dy,target:el};
  const e=new Event(type,{bubbles:true,cancelable});
  Object.defineProperty(e,'touches',{value:type==='touchend'||type==='touchcancel'?[]:multi?[t,{...t,identifier:2}]:[t]});
  el.dispatchEvent(e);return e.defaultPrevented;
 },{type,dx,dy,multi,cancelable});
 const value=()=>sc.evaluate(el=>parseFloat(el.style.getPropertyValue('--overview-rubber-y-v468'))||0);
 const reset=async()=>{await fire('touchend');await page.waitForTimeout(330);assert.equal(await value(),0);assert(!(await sc.evaluate(el=>el.classList.contains('rubber-return-v468'))));};
 const short=await sc.evaluate(el=>{
  const originals=[...el.children].map(c=>[c,c.style.display]);window.__rubberOriginals=originals;
  for(const [c]of originals)c.style.display='none';
  const probe=document.createElement('div');probe.id='rubberFixture';probe.style.cssText='height:35px;background:#aa8855';el.append(probe);el.scrollTop=0;
  return {scroll:el.scrollHeight,client:el.clientHeight,y:probe.getBoundingClientRect().top};
 });
 assert(short.scroll<=short.client+1,'short fixture has no native scroll range');
 if(enabled){await page.waitForFunction(()=>document.getElementById('bellaOverviewScrollV454').classList.contains('rubber-short-v469'));assert.match(await sc.evaluate(el=>getComputedStyle(el).touchAction),/pan-x/);}
 for(const dy of [180,-180]){
  await fire('touchstart');assert.equal(await fire('touchmove',0,dy),true);
  const delta=await value();if(enabled){assert(Math.sign(delta)===Math.sign(dy)&&Math.abs(delta)>28&&Math.abs(delta)<=48,'bounded elasticity in both directions');const y=await page.locator('#rubberFixture').evaluate(el=>el.getBoundingClientRect().top);assert(Math.abs(y-short.y-delta)<1,'actual card pixels move');}else assert.equal(delta,0);
  assert.deepEqual(await page.evaluate(()=>({nav:document.querySelector('.bottom-nav').getBoundingClientRect().toJSON(),profile:document.getElementById('bookingDogProfile').getBoundingClientRect().toJSON()})),fixed,'fixed surfaces do not move');
  await reset();
 }
 if(enabled){await fire('touchstart');assert.equal(await fire('touchmove',0,160,false,false),false,'noncancelable short gesture');assert(await value()>28,'short edge feedback survives noncancelable WebKit move');await reset();}
 await fire('touchstart');assert.equal(await fire('touchmove',100,3),false);assert.equal(await value(),0);await reset();
 await fire('touchstart');assert.equal(await fire('touchmove',0,100,true),false);assert.equal(await value(),0);await reset();
 if(enabled){
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches,null,{timeout:5000});
  await fire('touchstart');assert.equal(await fire('touchmove',0,100),false,'reduced motion must not intercept edge gestures');assert.equal(await value(),0);assert(await sc.evaluate(el=>el.classList.contains('rubber-feedback-v477')),'opacity response remains with reduced motion');await reset();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: no-preference)').matches,null,{timeout:5000});
 }
 await sc.evaluate(el=>{const probe=document.getElementById('rubberFixture');probe.style.height='1500px';el.scrollTop=200;});
 if(enabled){await page.waitForFunction(()=>!document.getElementById('bellaOverviewScrollV454').classList.contains('rubber-short-v469'));assert.equal(await sc.evaluate(el=>getComputedStyle(el).touchAction),'auto');}
 await fire('touchstart');assert.equal(await fire('touchmove',0,-100),false,'interior scroll is native');assert.equal(await value(),0);await reset();
 await sc.evaluate(el=>el.scrollTop=el.scrollHeight);
 await fire('touchstart');assert.equal(await fire('touchmove',0,-120),true);if(enabled)assert(await value()<-10);await reset();
 await sc.evaluate(el=>{document.getElementById('rubberFixture').remove();for(const [c,display]of window.__rubberOriginals)c.style.display=display;delete window.__rubberOriginals;el.scrollTop=0;});
 assert.deepEqual(await nav.boundingBox(),{x:fixed.nav.x,y:fixed.nav.y,width:fixed.nav.width,height:fixed.nav.height});
}
(async()=>{
for(const type of [chromium,webkit]){
const browser=await type.launch(type===chromium?{args:['--no-sandbox']}:{});
try{for(const width of [320,360,390,430,844]){
const {page,context,errors}=await fixture(browser,1,width,type.name());
await page.waitForSelector('.bottom-nav>.lg-v3-material',{state:'attached'});
const nav=page.locator('.bottom-nav'),before=await nav.boundingBox();
if(type===webkit)await page.waitForFunction(()=>document.querySelector('.bottom-nav>.lg-v3-material')?.dataset.renderer==='webgl',null,{timeout:15000});
const style=await nav.locator(':scope>.lg-v3-material').evaluate(el=>({background:getComputedStyle(el).backgroundColor,image:getComputedStyle(el).backgroundImage,blur:getComputedStyle(el).backdropFilter,renderer:el.dataset.renderer}));
if(type===chromium){assert.equal(style.renderer,'fallback');assert.match(style.image,/linear-gradient/);assert.match(style.blur,/blur\(20px\)/);assert.equal(style.background,'rgba(255, 255, 255, 0.92)');assert.equal(await nav.locator('.lg-v3-output').count(),0);}
else{
 const host=await nav.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).backdropFilter||getComputedStyle(el).webkitBackdropFilter}));
 assert.equal(host.bg,'rgba(0, 0, 0, 0)');assert.match(host.blur,/blur\(3px\)/);
 assert.equal(style.renderer,'webgl');assert.equal(style.background,'rgba(0, 0, 0, 0)');assert.equal(style.blur,'none');
 const material=await nav.locator(':scope>.lg-v3-material').evaluate(el=>({output:getComputedStyle(el.querySelector('.lg-v3-output')).display,opacity:getComputedStyle(el.querySelector('.lg-v3-output')).opacity,milk:getComputedStyle(el,'::after').backgroundColor,after:getComputedStyle(el,'::after').display}));
 assert.equal(material.output,'block');assert.equal(material.opacity,'0.35');assert.equal(material.milk,'rgba(255, 255, 255, 0.24)');assert.equal(material.after,'block');
 assert.equal(await nav.locator('.lg-v3-output').count(),1);
 assert((await page.evaluate(()=>customerLiquidV3Diagnostics())).contexts<=2);
}
assert.equal(await nav.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'19px');assert.equal(await page.locator('#navBookAddV220').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'13px');
await page.evaluate(()=>{window.__noticeFixture=[{id:51,active:true,show_in_overview:true,title:'Syntetický oznam',body:'Obrázok pod lištou',valid_from:'2020-01-01'}];return loadAnnouncements(true)});
// Use the real public Overview scrollport and prove both overlap and end reachability.
if(width!==844){
 await page.locator('#bellaOverviewScrollV454').waitFor({state:'visible'});
 const geometry=await page.evaluate(()=>{
  const sc=document.getElementById('bellaOverviewScrollV454'),dock=document.querySelector('.bottom-nav'),r=sc.getBoundingClientRect(),d=dock.getBoundingClientRect();
  const spacer=document.createElement('div');spacer.id='dockFixtureStripe';spacer.style.cssText='height:900px;min-height:900px;background:#ff2200';
  const end=document.createElement('button');end.id='dockFixtureEnd';end.type='button';end.textContent='Fixture end';end.style.cssText='display:block;width:100%;height:44px;min-height:44px';sc.append(spacer,end);
  sc.scrollTop+=spacer.getBoundingClientRect().top-sc.getBoundingClientRect().top;
  return {scrollBottom:r.bottom,dockTop:d.top,dockBottom:d.bottom,profileTop:document.getElementById('bookingDogProfile').getBoundingClientRect().top};
 });
 if(type===webkit){
  assert(geometry.scrollBottom>=geometry.dockBottom-1,'iOS scroll viewport extends behind the dock');
  assert(await page.locator('#dockFixtureStripe').evaluate(el=>{const r=el.getBoundingClientRect(),d=document.querySelector('.bottom-nav').getBoundingClientRect();return r.top<=d.top&&r.bottom>=d.bottom}),'actual scroll content behind glass');
  if(width===390){
   const {PNG}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/pngjs');
   await page.waitForTimeout(100);
   const red=PNG.sync.read(await nav.screenshot({animations:'disabled'}));
   await page.locator('#dockFixtureStripe').evaluate(el=>el.style.background='#0033ff');await page.waitForTimeout(100);
   const blue=PNG.sync.read(await nav.screenshot({animations:'disabled'}));
   assert.equal(red.width,blue.width);assert.equal(red.height,blue.height);
   let changed=0;for(let i=0;i<red.data.length;i+=4){if(Math.abs(red.data[i]-blue.data[i])+Math.abs(red.data[i+2]-blue.data[i+2])>30)changed++;}
   assert(changed>red.width*red.height*.04,'real content contributes visible pixels through iOS dock');
  }
 }else assert(geometry.scrollBottom<=geometry.dockTop+3,'Android scroll boundary unchanged');
 await page.evaluate(()=>{const sc=document.getElementById('bellaOverviewScrollV454');sc.scrollTop=sc.scrollHeight;});
 const end=await page.locator('#dockFixtureEnd').boundingBox();
 assert(end.y+end.height<=geometry.dockTop+1,'last control clears dock at end of scroll');
 assert.equal(await page.locator('#bookingDogProfile').evaluate(el=>el.getBoundingClientRect().top),geometry.profileTop);
 await page.evaluate(()=>{document.getElementById('dockFixtureStripe').remove();document.getElementById('dockFixtureEnd').remove();document.getElementById('bellaOverviewScrollV454').scrollTop=0;});
 assert.deepEqual(await nav.boundingBox(),before);
}
if([320,390].includes(width)){
 await page.route('**/customer-aria-welcome-v478.webp',route=>route.fulfill({path:'customer-aria-welcome-v478.webp',contentType:'image/webp'}));
 await page.evaluate(()=>document.getElementById('loading').classList.remove('hidden','in-app'));
 const boot=page.locator('.customer-boot-v474'),aria=boot.locator('.customer-boot-aria-v479'),head=aria.locator('img'),bubble=aria.locator('.customer-boot-message-v474');
 assert(await boot.isVisible());assert(await aria.isVisible());
 assert.equal(await head.getAttribute('loading'),'lazy');assert.equal(await head.getAttribute('decoding'),'async');assert.equal(await head.getAttribute('alt'),'');
 await head.evaluate(img=>img.decode());
 for(const language of ['sk','en']){
  const copy=language==='sk'?'Už len pár krokov a ste v škôlke.':'Just a few more steps to daycare.';
  await page.evaluate(l=>window.ChvostikovoLocale.setLanguage(l),language);
  await page.waitForFunction(t=>document.querySelector('.customer-boot-message-v474')?.textContent===t,copy);
 }
 await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('sk'));
 await page.emulateMedia({reducedMotion:'reduce'});
 const scene=await aria.evaluate(n=>{const box=n.getBoundingClientRect(),img=n.querySelector('img'),r=img.getBoundingClientRect(),p=n.querySelector('p').getBoundingClientRect(),d=n.querySelector('.customer-boot-indicator-v479').getBoundingClientRect();return {decoded:img.naturalWidth===1024&&img.naturalHeight===893,peek:r.left<box.left&&r.right>box.left+35,center:Math.abs((box.left+box.right-p.left-p.right)/2)<1,fit:p.left>=0&&p.right<=innerWidth,indicator:d.top>=p.bottom&&d.left>=0&&d.right<=innerWidth,motion:getComputedStyle(img).animationName,passive:n.querySelectorAll('button,a,input').length};});
 assert.deepEqual(scene,{decoded:true,peek:true,center:true,fit:true,indicator:true,motion:'none',passive:0});
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.equal(await head.evaluate(img=>getComputedStyle(img).animationName),'customer-boot-aria-enter-v479');
 await page.evaluate(()=>document.getElementById('loading').classList.add('in-app'));
 assert(await aria.isHidden(),'in-app action loader never shows cold-boot Aria');
 await page.evaluate(()=>document.getElementById('loading').classList.remove('in-app'));
 assert.equal(await boot.locator('[data-lane=down]').count(),12);assert.equal(await boot.locator('[data-lane=up]').count(),12);
 const measure=()=>boot.evaluate(async n=>{const paws=[...n.querySelectorAll('[data-lane=up]')],dots=[...n.querySelectorAll('.customer-boot-dots-v474 i')],anim=[...dots,paws[0]].map(el=>el.getAnimations()[0]);if(anim.some(x=>!x))return {};await Promise.all(anim.map(x=>x.ready));anim.forEach(x=>x.pause());const sample=async t=>{anim.forEach(x=>x.currentTime=t);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return dots.map(x=>Number(getComputedStyle(x).opacity));};const first=await sample(150),all=await sample(950);anim[3].currentTime=900;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const opacity=Number(getComputedStyle(paws[0]).opacity);anim.forEach(x=>x.play());return {first,all,opacity,up:parseFloat(paws[0].style.top)>parseFloat(paws.at(-1).style.top),shapes:n.querySelectorAll('.customer-boot-shapes-v474').length,background:getComputedStyle(n.closest('#loading')).backgroundColor};});
 for(const reducedMotion of ['no-preference','reduce']){await page.emulateMedia({reducedMotion});const v=await measure();assert.deepEqual(v.first,[1,0,0]);assert.deepEqual(v.all,[1,1,1]);assert(v.opacity>.5&&v.up&&v.shapes===0&&v.background==='rgb(255, 255, 255)',JSON.stringify(v));}
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>loading(false));
 if(width===390)await rubberProof(page,true);
}
await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(100);assert.deepEqual(await nav.boundingBox(),before);
await page.locator('#navDog').click();await page.waitForTimeout(440);assert.deepEqual(await nav.boundingBox(),before);if(width===390){const icon=page.locator('#navDog>:is(svg,.nav-icon-v36)');assert.equal(await icon.count(),1);assert.equal(await page.locator('#navDog svg').count(),1);assert(parseFloat(await icon.evaluate(el=>getComputedStyle(el).scale))>=1.19);await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#navDog').click();await page.waitForFunction(()=>getComputedStyle(document.querySelector('#navDog>:is(svg,.nav-icon-v36)')).scale==='none');assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#navDog>:is(svg,.nav-icon-v36)')).scale),'none');assert.equal(await page.evaluate(()=>Number(getComputedStyle(document.querySelector('#navDog>:is(svg,.nav-icon-v36)')).opacity)),.64);assert.deepEqual(await nav.boundingBox(),before);await page.emulateMedia({reducedMotion:'no-preference'});}
if(width===390){
 const menuItem=page.locator('#menuDogGroup > summary');await menuItem.scrollIntoViewIfNeeded();
 const get=()=>menuItem.evaluate(el=>{const s=getComputedStyle(el);return {width:el.getBoundingClientRect().width,scale:s.scale==='none'?1:Number(s.scale),opacity:Number(s.opacity),filter:s.filter,bg:s.backgroundColor,border:s.borderColor};});
 await page.waitForFunction(()=>{const s=getComputedStyle(document.querySelector('#menuDogGroup > summary')).scale;return s==='none'||s==='1'});
 const resting=await get(),box=await menuItem.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 await page.waitForFunction(()=>Math.abs(Number(getComputedStyle(document.querySelector('#menuDogGroup > summary')).scale)-.975)<.0006);
 const held=await get();assert(held.scale>=.972&&held.scale<=.978&&Math.abs(held.width/resting.width-.975)<.009,JSON.stringify({resting,held}));assert.equal(held.opacity,resting.opacity);assert.equal(held.filter,resting.filter);assert.equal(held.bg,resting.bg);assert.equal(held.border,resting.border);
 await page.mouse.up();await page.waitForFunction(()=>{const s=getComputedStyle(document.querySelector('#menuDogGroup > summary')).scale;return s==='none'||s==='1'});
 assert.deepEqual(await nav.boundingBox(),before,'whole-menu press leaves permanent dock fixed');
}
if(type===webkit){await page.waitForFunction(()=>document.querySelector('.bottom-nav>.lg-v3-material')?.dataset.renderer==='fallback');assert.equal(await nav.locator('.lg-v3-output').count(),0);assert.equal(await nav.locator(':scope>.lg-v3-material').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(255, 255, 255, 0.24)');}
assert.deepEqual(errors,[]);assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#ffffff');
console.log('PASS dock milk/platform isolation/notice scroll/menu geometry',type.name(),width);
await context.close();}
}finally{await browser.close();}}
const manifest=require('node:fs').readFileSync('manifest.webmanifest','utf8');assert.equal(JSON.parse(manifest).background_color,'#ffffff');assert.equal(JSON.parse(manifest).theme_color,'#ffffff');
})().catch(e=>{console.error(e);process.exitCode=1});
