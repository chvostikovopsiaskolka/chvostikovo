const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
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
await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(100);assert.deepEqual(await nav.boundingBox(),before);
await page.locator('#navDog').click();await page.waitForTimeout(100);assert.deepEqual(await nav.boundingBox(),before);
if(type===webkit){await page.waitForFunction(()=>document.querySelector('.bottom-nav>.lg-v3-material')?.dataset.renderer==='fallback');assert.equal(await nav.locator('.lg-v3-output').count(),0);assert.equal(await nav.locator(':scope>.lg-v3-material').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(255, 255, 255, 0.24)');}
assert.deepEqual(errors,[]);assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#ffffff');
console.log('PASS dock milk/platform isolation/notice scroll/menu geometry',type.name(),width);
await context.close();}
}finally{await browser.close();}}
const manifest=require('node:fs').readFileSync('manifest.webmanifest','utf8');assert.equal(JSON.parse(manifest).background_color,'#ffffff');assert.equal(JSON.parse(manifest).theme_color,'#ffffff');
})().catch(e=>{console.error(e);process.exitCode=1});
