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
// Device wrapper contract: false prevents App.minimizeApp(), true leaves root native.
async function nativeBackProof(page){
 const back=()=>page.evaluate(()=>document.dispatchEvent(new CustomEvent('chvo-native-back',{cancelable:true})));
 const dock=page.locator('#bookingDockMenuV485');
 for(const id of ['bookingDockSettingsV485','bookingDockDogV485']){
  const button=page.locator('#'+id);await button.click();assert(await dock.evaluate(el=>el.open));
  assert.equal(await back(),false,'Android Back handles the dock dialog');
  await dock.waitFor({state:'hidden'});
  await page.waitForFunction(id=>document.getElementById(id)?.getAttribute('aria-expanded')==='false',id);
 }
 const home=page.locator('#navBooking'),settings=page.locator('#bookingDockSettingsV485'),dog=page.locator('#bookingDockDogV485'),messages=page.locator('#customerMessagesV363'),shop=page.locator('#customerShopV414');
 for(const mode of ['light','dark']){
   await page.evaluate(m=>window.dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:m})),mode);
   await settings.click();
   assert.equal(await home.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','not two highlighted destinations');
   assert.equal(await shop.getAttribute('aria-current'),null,'external shop never active');
   await dog.click();assert.equal(await dog.getAttribute('aria-expanded'),'true','dock above scrim remains actionable');
   await messages.click();
   await page.locator('#supportChatModalV52').waitFor();
   assert.equal(await messages.getAttribute('aria-current'),'page');
   assert(await home.isVisible(),'messages keeps the dock visible');
   await home.click();
   await page.locator('#supportChatModalV52').waitFor({state:'hidden'});
   assert.equal(await home.getAttribute('aria-current'),'page');
 }
 await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:'light'})));
 await dog.click();
 await dock.locator('[data-dock-action=menuBulletinV229]').click();
 const notices=page.locator('#customerBulletinHistoryV229');
 await notices.waitFor();
 assert.equal(await back(),false,'Android Back handles announcements');
 await notices.waitFor({state:'hidden'});
 await page.evaluate(()=>window.openBookingPickerV37(1));
 const booking=page.locator('#bookingPickerV37');await booking.waitFor();
 await page.evaluate(()=>openCustomerChat());
 const chat=page.locator('#supportChatModalV52');await chat.waitFor();
 assert.equal(await back(),false,'Android Back handles chat above reservation');
 await chat.waitFor({state:'hidden'});assert(await booking.isVisible(),'one Back closes only the top layer');
 assert.equal(await back(),false,'Android Back handles reservation');
 await booking.waitFor({state:'hidden'});
 assert.equal(await back(),true,'root allows the native minimize behavior');
 await page.evaluate(()=>{
  if(document.getElementById('rememberLoginDialogV500'))return;
  const dialog=document.createElement('dialog');dialog.id='rememberLoginDialogV500';document.body.append(dialog);
  dialog.addEventListener('cancel',e=>e.preventDefault(),{once:true});dialog.showModal();
 });
 const reminder=page.locator('#rememberLoginDialogV500');
 if(await reminder.evaluate(el=>el.open)){
  assert.equal(await back(),false,'Android Back honors a native dialog cancel guard');
  assert(await reminder.evaluate(el=>el.open));
  assert.equal(await back(),false,'Android Back dismisses a native prompt without minimizing');
  assert.equal(await reminder.evaluate(el=>el.open),false);
 }
 await page.evaluate(()=>document.getElementById('loading').classList.remove('hidden','in-app'));
 assert.equal(await back(),false,'loading is guarded, not delegated to root');
 await page.evaluate(()=>loading(false));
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
if(type===chromium){assert.equal(style.renderer,'fallback');assert.match(style.image,/linear-gradient/);assert.match(style.blur,/blur\(15px\) saturate\(1\.15\)/);assert.equal(style.background,'rgba(255, 255, 255, 0.92)');assert.equal(await nav.locator('.lg-v3-output').count(),0);}
else{
 const host=await nav.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).backdropFilter||getComputedStyle(el).webkitBackdropFilter}));
 assert.equal(host.bg,'rgba(0, 0, 0, 0)');assert.match(host.blur,/blur\(8px\) saturate\(1\.12\)/);
 assert.equal(style.renderer,'webgl');assert.equal(style.background,'rgba(255, 252, 250, 0.9)');assert.equal(style.blur,'none');
 const material=await nav.locator(':scope>.lg-v3-material').evaluate(el=>({output:getComputedStyle(el.querySelector('.lg-v3-output')).display,opacity:getComputedStyle(el.querySelector('.lg-v3-output')).opacity,milk:getComputedStyle(el,'::after').backgroundColor,after:getComputedStyle(el,'::after').display}));
 assert.equal(material.output,'block');assert.equal(material.opacity,'0.13');assert.equal(material.milk,'rgba(255, 255, 255, 0.24)');assert.equal(material.after,'block');
 assert.equal(await nav.locator('.lg-v3-output').count(),1);
 assert((await page.evaluate(()=>customerLiquidV3Diagnostics())).contexts<=2);
}
assert.equal(await nav.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'19px');assert.equal(await page.locator('#bookingDockSettingsV485').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'13px');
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
 await page.evaluate(()=>document.getElementById('loading').classList.remove('hidden','in-app'));
 const boot=page.locator('.customer-boot-v474');
 assert(await boot.isVisible());
 for(const language of ['sk','en']){
  await page.evaluate(l=>window.ChvostikovoLocale.setLanguage(l),language);
  const line=await boot.locator('.customer-boot-message-v474').evaluate(n=>{
   const r=document.createRange();r.selectNodeContents(n.firstElementChild);
   const text=r.getBoundingClientRect(),dots=n.querySelector('.customer-boot-dots-v474').getBoundingClientRect(),box=n.getBoundingClientRect();
   return {textFits:text.left>=box.left+8&&text.right<=box.right-8,bubbleToRight:(box.left+box.right)/2>innerWidth/2+12,inside:box.left>=0&&box.right<=innerWidth&&dots.left>=box.left+8&&dots.right<=box.right-8&&dots.bottom<=box.bottom};
  });
  assert(line.textFits&&line.bubbleToRight&&line.inside,'staggered Aria bubble and inline loading dots fit '+language+' '+width+': '+JSON.stringify(line));
 }
 await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('sk'));
 assert.equal(await boot.locator('[data-lane=down]').count(),12);assert.equal(await boot.locator('[data-lane=up]').count(),12);
 const measure=()=>boot.evaluate(async n=>{
  const paws=[...n.querySelectorAll('[data-lane=up]')],dots=[...n.querySelectorAll('.customer-boot-dots-v474 i')],anim=dots.flatMap(el=>{const name=getComputedStyle(el).animationName;return name==='none'?[]:el.getAnimations().filter(a=>a.animationName===name)}),paw=paws[0].getAnimations()[0];
  const active=[...anim,paw].filter(Boolean);
  await Promise.all(active.map(x=>x.ready));active.forEach(x=>x.pause());
  const sample=t=>{anim.forEach(x=>x.currentTime=t);return dots.map(x=>Number(getComputedStyle(x).opacity));};
  const phases=[sample(500),sample(1000),sample(1500),sample(1990)];if(paw)paw.currentTime=900;
  const opacity=Number(getComputedStyle(paws[0]).opacity);active.forEach(x=>x.play());
  return {phases,animations:anim.length,pawAnimated:!!paw,opacity,up:parseFloat(paws[0].style.top)>parseFloat(paws.at(-1).style.top),shapes:n.querySelectorAll('.customer-boot-shapes-v474').length,background:getComputedStyle(n.closest('#loading')).backgroundImage};
 });
 for(const reducedMotion of ['reduce','no-preference']){await page.emulateMedia({reducedMotion});await page.waitForFunction(mode=>matchMedia('(prefers-reduced-motion: reduce)').matches===(mode==='reduce')&&([...document.querySelectorAll('#loading .customer-boot-dots-v474 i')].filter(e=>getComputedStyle(e).animationName!=='none').length===(mode==='reduce'?0:2)),reducedMotion);const v=await measure();assert.deepEqual(v.phases,reducedMotion==='reduce'?Array.from({length:4},()=>[1,1,1]):[[1,0,0],[1,1,0],[1,1,1],[1,0,0]]);assert.equal(v.animations,reducedMotion==='reduce'?0:2);assert.equal(v.pawAnimated,reducedMotion==='no-preference');assert(reducedMotion==='reduce'?Math.abs(v.opacity-.18)<.001:v.opacity>.5,JSON.stringify(v));assert(v.up&&v.shapes===0&&/^linear-gradient\((?:180deg, )?rgb\(225, 201, 230\), rgb\(250, 229, 213\)\)$/.test(v.background),JSON.stringify(v));}
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>loading(false));
 if(width===390)await rubberProof(page,true);
}
await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(100);assert.deepEqual(await nav.boundingBox(),before);
if(width===390){
 const newDock=page.locator('#bookingDockSettingsV485'),icon=newDock.locator('>:is(svg,.nav-icon-v36)');
 await newDock.click();
 await page.waitForFunction(()=>{const button=document.getElementById('bookingDockSettingsV485'),icon=button?.querySelector(':scope>:is(svg,.nav-icon-v36)');return button?.getAttribute('aria-expanded')==='true'&&document.getElementById('bookingDockMenuV485')?.open&&!button.classList.contains('nav-feedback-v476')&&icon&&parseFloat(getComputedStyle(icon).scale)>=1.19;},null,{timeout:3500});
 assert.deepEqual(await nav.boundingBox(),before);
 assert.equal(await icon.count(),1);assert.equal(await newDock.locator('svg').count(),1);
 assert(parseFloat(await icon.evaluate(el=>getComputedStyle(el).scale))>=1.19);
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>getComputedStyle(document.querySelector('#bookingDockSettingsV485>:is(svg,.nav-icon-v36)')).scale==='none');
 assert.equal(await icon.evaluate(el=>getComputedStyle(el).scale),'none');assert.deepEqual(await nav.boundingBox(),before);
 await page.keyboard.press('Escape');await page.locator('#bookingDockMenuV485').waitFor({state:'hidden'});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await nativeBackProof(page);
}
await require('./liquid-v3-fixture.cjs').openLegacySettings(page);await page.waitForTimeout(250);assert.deepEqual(await nav.boundingBox(),before);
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
if(type===webkit){await page.waitForFunction(()=>document.querySelector('.bottom-nav>.lg-v3-material')?.dataset.renderer==='fallback');assert.equal(await nav.locator('.lg-v3-output').count(),0);assert.equal(await nav.locator(':scope>.lg-v3-material').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(255, 252, 250, 0.91)');}
assert.deepEqual(errors,[]);assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#e1c9e6');
console.log('PASS dock milk/platform isolation/notice scroll/menu geometry',type.name(),width);
await context.close();}
}finally{await browser.close();}}
const manifest=require('node:fs').readFileSync('manifest.webmanifest','utf8');assert.equal(JSON.parse(manifest).background_color,'#e1c9e6');assert.equal(JSON.parse(manifest).theme_color,'#e1c9e6');
})().catch(e=>{console.error(e);process.exitCode=1});
