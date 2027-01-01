const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const design=fs.readFileSync('customer-design.js','utf8').replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,`BELLA_PILOT_ACCOUNT_SHA256_V450='${createHash('sha256').update('synthetic-browser').digest('hex')}'`);
(async()=>{const browser=await engine.launch(engine===chromium?{args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH}:{executablePath:process.env.WEBKIT_PATH});try{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[320,390,430,1280])){
  const surface=width<720?browser:{newContext:options=>browser.newContext({...options,hasTouch:false,isMobile:false,userAgent:undefined})};
  const {page,context,errors}=await fixture(surface,2,width,engine.name(),'',{beforeNavigate:async p=>{if(process.env.VISITS_ORDINARY!=='1')await p.route('**/customer-design.js*',r=>r.fulfill({body:design,contentType:'text/javascript'}));await p.addInitScript(()=>{const Native=Date;window.Date=class extends Native{constructor(...a){super(...(a.length?a:['2026-10-12T23:30:00Z']))}static now(){return Native.parse('2026-10-12T23:30:00Z')}}});}});
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('html').getAttribute('data-bella-redesign')!==null,process.env.VISITS_ORDINARY!=='1');
  if(process.env.VISITS_ORDINARY==='1'){assert.equal(await page.locator('#passportVisitsV503').count(),0);assert.equal(await page.locator('#bellaOverviewVisitsV610').count(),0);await context.close();console.log('PASS ordinary account no Bellin chart',engine.name(),width);continue;}
  assert.equal(await page.evaluate(()=>state.data.passport_classmates_and_name),undefined);await page.locator('#bellaOverviewVisitsV610').waitFor();
  await page.evaluate(()=>{
   state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;
   state.data.monthly_totals=[{dog_id:1,month:'2026-08-01',visits:0},{dog_id:1,month:'2026-09-01',visits:1},{dog_id:1,month:'2026-10-01',visits:3},{dog_id:1,month:'2025-11-01',visits:99},{dog_id:1,month:'2026-11-01',visits:999},{dog_id:2,month:'2026-05-01',visits:100}];
   state.data.visits=[['2026-09-10',1],['2026-10-01',1],['2026-10-08',1],['2026-10-13',1],['2026-10-08',1],['2026-10-14',1],['2026-10-05',2]].map(([visit_date,dog_id],id)=>({id,dog_id,visit_date}));
   state.data.passes=[{id:89,dog_id:1,status:'active',used_entries:5,total_entries:10,valid_from:'2026-10-01',valid_until:'2026-11-10'}];
   state.data.reservations=[{id:90,dog_id:1,status:'booked',reservation_date:'2026-10-15',entry_type:'pass'}];renderAll();
  });
  assert.equal(await page.evaluate(()=>bratislavaToday()),'2026-10-13');
  const chart=page.locator('#bellaOverviewVisitsV610');await chart.waitFor();assert.equal(await chart.locator('.passport-visit-metrics-v595').count(),0);
  const order=await chart.evaluate(e=>[...e.parentElement.children].filter(x=>!x.hidden&&getComputedStyle(x).display!=='none'&&x.getBoundingClientRect().height>0).map(x=>x.id||x.className));assert.equal(order.at(-1),'bellaOverviewVisitsV610',JSON.stringify(order));
  const overviewYear=chart.locator('#overviewVisitYearV610');await overviewYear.selectOption('2025');assert.equal(await chart.locator('[data-visit-month-v595="11"]').getAttribute('data-count'),'99');await overviewYear.selectOption('2026');
  await page.locator('#bookingDockDogV485').click();const passport=page.locator('#customerPassportPageV500');await passport.waitFor();
  // The tabs select exactly one section without remounting or reordering the DOM.
  const groups=['passportDogDetails','passportOwnerDetails','customerPassportVaccinesV501','passportVet','passportVisitsV503'];
  const originalOrder=await passport.locator('#customerPassportV500').evaluate(e=>Array.from(e.children).map(x=>x.id||x.className));
  for(const id of groups.slice(1,4)){
   await passport.locator('.bella-passport-sections button[aria-controls='+id+']').click();
   for(const name of groups)assert.equal(await passport.locator('#'+name).isVisible(),name===id,name);
   await passport.evaluate(panel=>{panel.scrollTop=panel.scrollHeight});
   assert.equal(await passport.locator('.bella-passport-sections button[aria-controls='+id+']').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await passport.locator('#customerPassportV500').evaluate(e=>Array.from(e.children).map(x=>x.id||x.className)),originalOrder);
  }
  await passport.getByRole('button',{name:'N\u00e1v\u0161tevy',exact:true}).click();
  const stats=passport.locator('#passportVisitsV503'),year=stats.locator('#passportVisitYearV595'),metric=stats.locator('[data-visit-total-v595]'),weekday=stats.locator('[data-visit-weekday-v595]');await stats.waitFor();assert.equal(await stats.locator('svg.passport-visit-chart-v595').count(),1);assert.equal(await page.locator('svg.passport-visit-chart-v595').count(),2);assert.equal(await page.locator('#passportVisitBarGradientV599Passport').count(),1);assert.equal(await page.locator('#passportVisitBarGradientV599Overview').count(),1);assert.deepEqual(await stats.locator('[data-visit-month-v595]').evaluateAll(items=>items.map(el=>[el.dataset.state,el.dataset.count])),await chart.locator('[data-visit-month-v595]').evaluateAll(items=>items.map(el=>[el.dataset.state,el.dataset.count])));const selectYear=async value=>{await year.selectOption(value);await overviewYear.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},value);};
  assert.equal(await year.inputValue(),'2026');assert.deepEqual(await year.locator('option').allTextContents(),['2026','2025']);assert.equal(await metric.textContent(),'4');assert.equal(await weekday.textContent(),'\u0160tvrtok');
  const rows=await chart.locator('[data-visit-month-v595]').evaluateAll(items=>items.map(el=>[el.dataset.state,el.dataset.count]));assert.equal(rows.length,12);assert.deepEqual(rows.slice(7),[['zero','0'],['value','1'],['value','3'],['future',''],['future','']]);assert.equal(rows.filter(r=>r[0]==='unknown').length,7);
  assert.equal(await chart.locator('.passport-visit-count-v595').count(),2);assert.equal(await chart.locator('.passport-visit-zero-v595').count(),1);assert.equal(await chart.locator('.passport-year-counts').count(),0);
  const geom=await page.evaluate(()=>{const box=x=>{const r=x.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom,r.width,r.height]},s=document.querySelector('#passportVisitsV503'),c=document.querySelector('#bellaOverviewVisitsV610');return {card:box(c),h:box(c.querySelector('h2')),select:box(c.querySelector('select')),metrics:[...s.querySelectorAll('.passport-visit-metrics-v595>div')].map(box),svg:box(c.querySelector('svg')),scroll:[c.scrollWidth,c.clientWidth],stats:[s.scrollWidth,s.clientWidth]}});assert(geom.h[1]<=geom.select[0]+1&&geom.select[5]>=44&&Math.abs(geom.metrics[0][4]-geom.metrics[1][4])<=1&&geom.svg[0]>=geom.card[0]&&geom.svg[1]<=geom.card[1]+1&&geom.scroll[0]<=geom.scroll[1]+1&&geom.stats[0]<=geom.stats[1]+1,JSON.stringify(geom));
  if(process.env.VISIT_SHOTS){fs.mkdirSync(process.env.VISIT_SHOTS,{recursive:true});await chart.screenshot({path:path.join(process.env.VISIT_SHOTS,`${engine.name()}-${width}-visits.png`),animations:'disabled'});await page.screenshot({path:path.join(process.env.VISIT_SHOTS,`${engine.name()}-${width}-screen.png`),animations:'disabled'})}
  await selectYear('2025');assert.equal(await stats.locator('[data-visit-month-v595="11"]').getAttribute('data-count'),'99');assert.equal(await metric.textContent(),'99');assert.equal(await weekday.textContent(),'—');assert.equal(await chart.locator('[data-visit-month-v595="11"]').getAttribute('data-count'),'99');assert.equal(await chart.locator('[data-state=future]').count(),0);
  await selectYear('2026');assert.equal(await metric.textContent(),'4');assert.equal(await weekday.textContent(),'\u0160tvrtok');
  await page.locator('html').evaluate(el=>el.setAttribute('data-customer-theme','dark'));assert.equal(await chart.locator('.passport-visit-bar-v595').count(),2);assert.equal(await metric.textContent(),'4');
  // Imported total changed without matching dates must stop claiming a weekday.
  await page.evaluate(()=>state.data.monthly_totals.find(x=>x.month==='2026-10-01').visits=9);await selectYear('2025');await selectYear('2026');assert.equal(await metric.textContent(),'10');assert.equal(await weekday.textContent(),'—');
  // Three tied weekdays are compact without dismissing any tie. Historical large counts stay within the plot.
  await page.evaluate(()=>{state.data.visits=[['2026-10-01',1],['2026-10-05',1],['2026-10-07',1]].map(([visit_date,dog_id],id)=>({id,dog_id,visit_date}));state.data.monthly_totals=[{dog_id:1,month:'2026-10-01',visits:3},...Array.from({length:12},(_,i)=>({dog_id:1,month:'2025-'+String(i+1).padStart(2,'0')+'-01',visits:20}))];});await selectYear('2025');assert.equal(await metric.textContent(),'240');assert.equal(await chart.locator('.passport-visit-bar-v595').count(),12);assert(await chart.locator('.passport-visit-bar-v595').evaluateAll(bars=>bars.every(b=>b.getAttribute('height')==='76'&&b.getBBox().y>=0&&b.getBBox().y+b.getBBox().height<=128&&getComputedStyle(b).fill.includes('passportVisitBarGradientV599'))));assert.equal(await chart.locator('.passport-visit-legend-v595').count(),0);if(process.env.VISIT_SHOTS)await chart.screenshot({path:path.join(process.env.VISIT_SHOTS,engine.name()+'-'+width+'-20-visits.png'),animations:'disabled'});await selectYear('2026');assert.equal(await weekday.textContent(),'Po / St / \u0160t');assert.equal(await weekday.getAttribute('aria-label'),'Pondelok / Streda / \u0160tvrtok');assert.equal(await chart.locator('.passport-visit-legend-v595').count(),0);
  assert.deepEqual(errors,[]);await context.close();console.log('PASS assembled Visits year, Bratislava boundary, complete date weekday, archive, missing data, other dog, no billing, geometry',engine.name(),width,JSON.stringify(geom));
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
