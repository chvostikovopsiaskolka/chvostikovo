const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const pilot='synthetic-bella-owner',preview='synthetic-overview-owner',ordinary='synthetic-browser';
const hash=createHash('sha256').update(pilot).digest('hex');
const baseline=process.env.BELLIN_AUDIT_BASE||null;const sourceFile=name=>baseline&&fs.existsSync(path.join(baseline,name))?path.join(baseline,name):name;
const design=fs.readFileSync(sourceFile('customer-design.js'),'utf8');
let syntheticDesign=design.replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+createHash('sha256').update(preview).digest('hex')+"'").replace("BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''","BELLA_ASSISTANT_ACCOUNT_SHA256_V457='"+hash+"'");
const syntheticApp=fs.readFileSync(sourceFile('app.js'),'utf8');const css=fs.readFileSync(sourceFile('customer-design.css'),'utf8');
(async()=>{const {defaultCatalog}=await import('../bella-gradebook-v1.mjs');let b;
try{b=await engine.launch(engine===webkit?{headless:true,executablePath:process.env.WEBKIT_PATH}:{headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const width=Number(process.env.WIDTH||390),context=await b.newContext({viewport:{width,height:process.env.VET_DETAILS==='1'?844:600},hasTouch:width<700,serviceWorkers:'block',...(engine===webkit&&width<700?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[],mapRequests=[];const archive=fs.readFileSync('vendor/vet-map-v1/kosice-okolie-20261220.pmtiles');page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',async r=>{const url=new URL(r.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);if(url.pathname.endsWith('.pmtiles')){const req=r.request(),m=/^bytes=(\d+)-(\d+)$/.exec(req.headers().range||'');assert(m);assert.equal(req.headers().authorization,undefined);assert.equal(req.headers().cookie,undefined);const a=Number(m[1]),b=Number(m[2]);mapRequests.push([a,b]);if(a===0)await new Promise(resolve=>setTimeout(resolve,300));return r.fulfill({status:206,headers:{'content-range':`bytes ${a}-${b}/${archive.length}`,'accept-ranges':'bytes'},body:archive.subarray(a,b+1),contentType:'application/octet-stream'});}if(url.pathname.includes('/storage/fixture-dog.png'))return r.fulfill({body:fs.readFileSync('bella-pilot-v450.webp'),contentType:'image/webp'});if(url.hostname==='inbox.fixture'&&fs.existsSync(f)){const body=url.pathname==='/customer-design.js'?syntheticDesign:url.pathname==='/app.js'?syntheticApp:url.pathname==='/customer-design.css'?css:fs.readFileSync(f);return r.fulfill({body,contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.ttf')?'font/ttf':f.endsWith('.woff2')?'font/woff2':'text/html'});}return r.fulfill({body:'[]',contentType:'application/json'});});
await page.addInitScript(()=>{const Native=Date;window.__fixtureNow='2026-12-25T10:00:00Z';window.Date=class extends Native{constructor(...a){super(...(a.length?a:[window.__fixtureNow]));}static now(){return Native.parse(window.__fixtureNow);}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];const nativeFetch=window.fetch.bind(window);window.fetch=async(url,opts={})=>{if(String(url).includes('/vendor/vet-map-v1/'))return nativeFetch(url,opts);window.__calls.push(String(url));let d=[];if(String(url).includes('portal_announcements?'))d=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else d=window.__noticeReads.map(announcement_id=>({announcement_id}));}return new Response(JSON.stringify(d),{status:200});};});
await page.goto('https://inbox.fixture/');await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(300);
await page.evaluate(({preview,subjects,details,audit,twoDog})=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:preview},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:[{id:1,name:'Bella',sex:'female',breed:'Írsky vlkodav',birth_date:'2023-08-03',default_entry_type:'single',photo_path:'fixture/dog',photo_url:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'}],messages:[],conversation_id:7,vaccinations:['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:1,vaccination_type,valid_until:'2099-12-31'})),vaccination_proofs:[{id:1,dog_id:1,storage_path:'fixture'}],dog_onboarding:[{dog_id:1,details_prompt_answered_at:'2026-01-01'}],passes:[{id:81,dog_id:1,status:'active',used_entries:3,total_entries:10,valid_from:'2026-12-01',valid_until:'2027-01-02'}],requests:[{id:901,dog_id:1,status:'approved',reservation_date:'2026-12-28',entry_type:'pass',can_manage:true}],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:Array.from({length:42},(_,i)=>{const d=new Date(Date.UTC(2026,11,25+i));return {date:d.toISOString().slice(0,10),capacity:10,available:7,occupied:3,bookings_open:d.getUTCDay()>0&&d.getUTCDay()<6,dogs:[]}}).filter(d=>new Date(d.date+'T12:00Z').getUTCDay()>0&&new Date(d.date+'T12:00Z').getUTCDay()<6)},passport_vaccine_pilot_dog_id:1,passport_classmates_and_name:true,gradebook_pilot:true,gradebook_badge:2,passport_vet_appointment_pilot:true};
window.__noticeFixture=[{id:101,title:'Škôlka medzi sviatkami',body:'Tešíme sa na škôlkarov od 28. decembra. Nezabudnite si vybrať dni.',overview_text:'Od 28. decembra sme opäť spolu.',show_in_overview:true,status:'published',published_at:'2026-12-24T11:00:00Z',created_at:'2026-12-24T11:00:00Z',audience_scope:'all'},{id:102,title:'Nový školský rok',body:'Tešíme sa na ďalšie spoločné zážitky.',overview_text:'Tešíme sa na ďalšie spoločné zážitky.',show_in_overview:true,status:'published',published_at:'2026-12-20T11:00:00Z',created_at:'2026-12-20T11:00:00Z',audience_scope:'all'}];window.__noticeReads=[102];window.__fixtureVet={name:'Klinika malých zvierat UVLF',address:'Komenského 73, Košice',phone:'+421915991474'};window.__fixtureEntries=[{date:'2026-12-18',visit_id:42,revision:1,marks:Object.fromEntries(subjects.map((s,i)=>[s.id,{mark:i===1?'pig':'bee',note:i===1?'Pri maškrtách ešte trochu trénujeme trpezlivosť.':''}])),note:'Syntetický denný zápis.',day_bee:false},{date:'2026-12-17',visit_id:41,revision:1,marks:{civics:{mark:'pig',note:'Starší zápis – nezobraziť.'}},note:'',day_bee:false}];
const old=window.fetch;window.__actions=[];window.__passEligibilityCalls=[];window.fetch=async(url,opts={})=>{if(String(url).includes('portal_pass_renewal_eligible')){window.__passEligibilityCalls.push({method:opts.method||'GET',body:opts.body});return new Response('false',{status:200});}let p;try{p=JSON.parse(opts.body)}catch{};if(!p?.action)return old(url,opts);window.__actions.push(p);let d=null;if(p.action==='get_gradebook_pilot')d={subjects,entries:window.__fixtureEntries};else if(p.action==='get_passport_vet')d=window.__fixtureVet;else if(p.action==='get_passport_vet_appointment_pilot')d={writes_enabled:true,reminders_enabled:true,appointment:window.__fixtureAppointment||null};else if(p.action==='save_passport_vet_appointment_pilot'){window.__fixtureAppointment={appointment_id:p.appointment_id,revision:1,status:'planned',scheduled_on:p.scheduled_on,scheduled_time:p.scheduled_time,purpose:p.purpose,clinic_name:window.__fixtureVet.name};d={writes_enabled:true,reminders_enabled:true,appointment:window.__fixtureAppointment};}else if(p.action==='get_passport_extras_pilot')d={chip_number:null,prevention:[],writes_enabled:false};else return old(url,opts);return new Response(JSON.stringify({data:d}),{status:200});};
if(details){
  state.data.passport_vet_appointment_details_pilot=true;
  const legacy=window.fetch;
  window.fetch=async (url,opts={})=>{
    let p;try{p=JSON.parse(opts.body)}catch{}
    if(p?.action==='get_passport_vaccine')return Response.json({data:{proof_url:null,pending_until:null,writes_enabled:true}});
    if(p?.action==='upload_passport_vaccine_proof'){
      window.__uploadKind=p.vaccination_type;
      return Response.json({data:{upload_id:'fixture'}});
    }
    if(!p?.action?.endsWith('_details_v1'))return legacy(url,opts);
    window.__actions.push(p);
    if(p.action==='resolve_passport_vet_notice_details_v1'){
      const id=p.notice_id;
      return Response.json({data:id===100?null:{route:id===101?'appointment':'vaccines',vaccination_type:['rabies','infectious','kennel_cough'][id-103]??null}});
    }
    if(p.action==='save_passport_vet_appointment_details_v1'){
      const code=window.__failSave;window.__failSave=0;
      if(code===409){
        window.__fixtureAppointment={...p,revision:p.expected_revision+1,clinic_name:window.__fixtureVet.name,status:'planned',vaccination_type:'kennel_cough'};
        window.__conflict=true;
      }
      if(code)return Response.json({error:code===409?'Appointment changed':'failure'},{status:code});
      window.__fixtureAppointment={...p,revision:p.expected_revision+1,clinic_name:window.__fixtureVet.name,status:'planned'};
    }else if(p.action==='cancel_passport_vet_appointment_details_v1'){
      window.__fixtureAppointment={...p,revision:p.expected_revision+1,status:'cancelled'};
    }else if(window.__conflict)window.__readAfterConflict=true;
    return Response.json({data:{appointment:window.__fixtureAppointment||null,writes_enabled:true,reminders_enabled:true}});
  };
}
if(twoDog){
  state.data.dogs.push({id:2,name:'Iris',sex:'female',breed:'Írsky vlkodav',birth_date:'2023-08-03',default_entry_type:'single',photo_path:'fixture/iris',photo_url:null,share_name_photo_at:'2026-01-01'});
  state.data.vaccinations.push(...['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:2,vaccination_type,valid_until:'2099-12-31'})));
  state.data.dog_onboarding.push({dog_id:2,details_prompt_answered_at:'2026-01-01'});
  state.data.vaccination_proofs.push({id:2,dog_id:2,storage_path:'fixture/iris-proof'});
  Object.assign(state.data.passes[0],{is_shared:true,dog_ids:[1,2],used_entries:9});
}
if(audit){
  const read=window.fetch,clock=performance.now();window.__perfAudit={start:clock,events:[],marks:{}};
  const watched=/^get_(?:gradebook_pilot|passport_vet(?:_appointment(?:_pilot|_details_v1))?|passport_extras_pilot)$/;
  window.fetch=async (url,opts={})=>{
    let action='';try{action=JSON.parse(opts.body).action}catch{}
    if(!watched.test(action))return read(url,opts);
    const event={action,start:Math.round(performance.now()-clock)};window.__perfAudit.events.push(event);
    await new Promise(resolve=>setTimeout(resolve,350));
    try{return await read(url,opts)}finally{event.end=Math.round(performance.now()-clock)}
  };
  const measure=()=>{const checks={profile:()=>document.querySelector('#bookingDogProfile')?.getBoundingClientRect().height>0,booking:()=>document.querySelector('#designNearest .design-visit-card')?.getBoundingClientRect().height>0,
    vet:()=>document.querySelector('#bellaOverviewVetV589 .overview-care-name'),gradebook:()=>document.querySelector('#bellaOverviewGradeV589 .overview-care-mark'),map:()=>{const m=document.querySelector('#bellaOverviewVetV589 .vet-overview-map-v595');return m?.hasAttribute('data-loaded')||m?.hasAttribute('data-map-error')}};
    for(const [key,ready] of Object.entries(checks))if(window.__perfAudit.marks[key]===undefined&&ready())window.__perfAudit.marks[key]=Math.round(performance.now()-clock);
    if(Object.keys(window.__perfAudit.marks).length<5&&performance.now()-clock<20000)requestAnimationFrame(measure);
  };requestAnimationFrame(measure);
}
window.__fixturePushEnabled=true;Object.defineProperty(navigator,"serviceWorker",{configurable:true,value:{ready:Promise.resolve({pushManager:{getSubscription:async()=>window.__fixturePushEnabled?{}:null}})}});Object.defineProperty(Notification,"permission",{configurable:true,get:()=>window.__fixturePushEnabled?"granted":"denied"});ensurePushState=async()=>{state.pushChecked=true;state.pushEnabled=window.__fixturePushEnabled;return state.pushEnabled;};state.pushChecked=true;state.pushEnabled=true;showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;window.customerPreloadGradebookV585(state.data);return loadAnnouncements(true);},{preview,subjects:defaultCatalog,details:process.env.VET_DETAILS==='1',audit:process.env.BELLIN_PERF_AUDIT==='1',twoDog:process.env.BELLIN_TWO_DOG_AUDIT==='1'});
if(process.env.BELLIN_TWO_DOG_AUDIT==='1'){
  await page.setViewportSize({width,height:844});
  await page.locator('#bookingDogProfile .dual-dog-photo-v254').first().waitFor({timeout:15000});
  const profile=await page.locator('#bookingDogProfile').evaluate(e=>{
    const names=[...e.querySelectorAll('.dual-dog-photo-v254')].map(n=>n.getAttribute('aria-label')||n.textContent);
    const ticket=e.querySelector('#designTicket')||document.getElementById('designTicket'),r=e.getBoundingClientRect(),t=ticket?.getBoundingClientRect();
    return {names,pass:ticket?.textContent,paws:ticket?.querySelectorAll('.design-paws > *').length,contained:!!t&&t.left>=r.left-2&&t.right<=r.right+2&&t.bottom<=r.bottom+2};
  });
  assert.equal(profile.names.length,2);assert(profile.contained,'both dogs and shared pass fit: '+JSON.stringify(profile));assert.match(profile.pass,/9/);
  if(process.env.BELLIN_TWO_DOG_SHOT)await page.screenshot({path:process.env.BELLIN_TWO_DOG_SHOT,animations:'disabled'});
  await page.locator('#bookingDockDogV485').click();await page.locator('#customerPassportV500').waitFor();
  if(process.env.BELLIN_TWO_DOG_SHOT)await page.screenshot({path:process.env.BELLIN_TWO_DOG_SHOT.replace(/\.png$/,'-passport.png'),animations:'disabled'});
  console.log('BELLIN TWO DOG AUDIT',JSON.stringify(profile));assert.deepEqual(errors,[]);await context.close();return;
}
if(process.env.VET_DETAILS==='1'){await testAppointmentDetails(page,width,engine);assert.deepEqual(errors,[]);await context.close();return;}
await page.locator('#bellaOverviewGradeV589 .overview-care-mark').first().waitFor({timeout:15000});await page.locator('#bellaOverviewVetV589 .overview-care-name').waitFor({timeout:15000});await page.waitForTimeout(250);
const snapshot=()=>page.evaluate(()=>({order:[...document.querySelector('#bellaOverviewScrollV454').children].map(e=>[e.id,!e.hidden&&getComputedStyle(e).display!=='none']),scroll:[document.querySelector('#bellaOverviewScrollV454').scrollHeight,document.querySelector('#bellaOverviewScrollV454').clientHeight],actions:window.__actions,notices:[...document.querySelectorAll('.customer-notice-title-v381')].map(e=>e.textContent),reads:window.__noticeReads}));
const earlyMap=page.locator('#bellaOverviewVetV589 .vet-overview-map-v595');await earlyMap.waitFor();const beforeScroll=await earlyMap.evaluate(e=>{const sc=document.getElementById('bellaOverviewScrollV454');return {top:sc.scrollTop,height:e.getBoundingClientRect().height,distance:e.getBoundingClientRect().top-sc.getBoundingClientRect().bottom};});assert.equal(beforeScroll.top,0,'map warm-up starts without user scrolling');assert(beforeScroll.height>0&&beforeScroll.distance> -beforeScroll.height&&beforeScroll.distance<800,JSON.stringify(beforeScroll));await page.waitForFunction(()=>{const e=document.querySelector('#bellaOverviewVetV589 .vet-overview-map-v595');return e?.hasAttribute('data-loaded')||e?.hasAttribute('data-map-error');},{},{timeout:20000});const mapReady=await earlyMap.evaluate(e=>({loaded:e.hasAttribute('data-loaded'),error:e.hasAttribute('data-map-error'),canvas:e.querySelectorAll('.maplibregl-canvas').length,top:document.getElementById('bellaOverviewScrollV454').scrollTop}));assert.equal(mapReady.top,0);assert(mapReady.loaded||mapReady.error&&mapReady.canvas===0,'loaded or explicit WebGL fallback, never false readiness');if(mapReady.loaded){assert(mapRequests.some(([a])=>a!==0),'real map tile ranges fetched before scroll');assert.equal(mapReady.canvas,1);await page.waitForFunction(()=>document.querySelector('#bellaOverviewVetV589 .vet-overview-map-v595')?.hasAttribute('data-settled'));}console.log('PASS early overview map warm/display',JSON.stringify({beforeScroll,mapReady,requests:mapRequests.length}));
if(process.env.BELLIN_PERF_AUDIT==='1'){
 await page.waitForFunction(()=>window.__perfAudit?.marks.map!==undefined,{},{timeout:20000});
 const first=await page.evaluate(()=>structuredClone(window.__perfAudit));
 const relevant=first.events.filter(e=>['get_passport_vet','get_gradebook_pilot','get_passport_vet_appointment_pilot'].includes(e.action));
 assert(relevant.every(e=>Number.isFinite(e.end)&&e.end-e.start>=340),'controlled delayed reads actually completed');
 const vetCount=relevant.filter(e=>e.action==='get_passport_vet').length,gradeCount=relevant.filter(e=>e.action==='get_gradebook_pilot').length;
 assert.equal(vetCount,1,'one scoped initial clinic read');assert.equal(gradeCount,1,'one scoped initial gradebook read');
 assert(relevant.find(e=>e.action==='get_passport_vet').start<relevant.find(e=>e.action==='get_gradebook_pilot').end&&relevant.find(e=>e.action==='get_gradebook_pilot').start<relevant.find(e=>e.action==='get_passport_vet').end,'independent authorized reads overlap');
 await page.evaluate(()=>{renderAll();});await page.waitForTimeout(500);
 const repeat=await page.evaluate(()=>structuredClone(window.__perfAudit));
 console.log('BELLIN PERF AUDIT',JSON.stringify({engine:engine.name(),width,source:baseline?'baseline':'candidate',first,repeatedRequests:repeat.events.length-first.events.length,mapReady}));
 assert.deepEqual(errors,[]);await context.close();return;
}
await page.setViewportSize({width,height:844});
const passportShortcuts=await page.evaluate(()=>{const a=document.querySelector('#bellaOverviewVaccines .care-link'),b=document.querySelector('#bellaOverviewVetV589 .overview-vet-passport-v595');const info=e=>{const s=getComputedStyle(e),title=e.parentElement.querySelector('h2,h3'),r=e.getBoundingClientRect(),t=title.getBoundingClientRect();return {style:[s.color,s.fontSize,s.fontWeight],aligned:Math.abs(r.top+r.height/2-t.top-t.height/2)<3,right:r.right>=t.right}};return [info(a),info(b)];});assert.deepEqual(passportShortcuts[0].style,passportShortcuts[1].style);assert(passportShortcuts.every(x=>x.aligned&&x.right),JSON.stringify(passportShortcuts));
const first=await snapshot();console.log('PRODUCT',JSON.stringify(first));assert.deepEqual(first.order.filter(([,visible])=>visible).slice(0,4).map(x=>x[0]),['designNearest','bellaOverviewVetV589','customerNoticeOverviewV376','bellaOverviewGradeV589']);assert.equal(await page.locator('#bookingPickerV37').getAttribute('data-calendar-collapsed-v621'),'');assert.equal(await page.locator('#bellinOverviewBook').count(),0);assert.equal(await page.locator('#designNearest .design-visits-title>#bookingOverviewActionV485').count(),1);await page.locator('#designNearest .design-visits-title>#bookingOverviewActionV485').click();await page.locator('#bookingPickerV37').waitFor({state:'visible'});assert.deepEqual((await snapshot()).order.filter(([,visible])=>visible).slice(0,4).map(x=>x[0]),['designNearest','bellaOverviewVetV589','customerNoticeOverviewV376','bookingPickerV37']);await page.locator('#bellaOverviewScrollV454').evaluate(e=>e.scrollTop=0);const out=process.env.OVERVIEW_SCREENSHOTS?path.join(process.env.OVERVIEW_SCREENSHOTS,engine.name()+'-'+width):null;if(out)fs.mkdirSync(out,{recursive:true});
const hintStates=await page.evaluate(()=>{const original=[state.data.requests,state.data.reservations],theme=document.documentElement.dataset.customerTheme,results=[];for(const t of ['light','dark']){document.documentElement.dataset.customerTheme=t;for(const count of [1,2,3,4,5]){state.data.requests=Array.from({length:count},(_,i)=>({id:900+i,dog_id:1,reservation_date:'2026-12-'+(26+i),status:'approved',entry_type:'single',can_manage:true}));state.data.reservations=[];renderAll();const hint=document.querySelector('#designNearest .design-visits-title small');results.push({theme:t,count,shown:!!hint&&!hint.hidden&&getComputedStyle(hint).display!=='none'});}}[state.data.requests,state.data.reservations]=original;document.documentElement.dataset.customerTheme=theme;renderAll();return results;});assert(hintStates.every(x=>x.shown===(x.count>=4)),JSON.stringify(hintStates));

// Verify the real h2 and h3 elements without changing the saved account theme.
const captions=await page.evaluate(()=>{
 const root=document.documentElement,attr='data-customer-theme',previous=root.getAttribute(attr);
 const scope=document.getElementById('bellaOverviewScrollV454');
 const headings=['#designNearest .design-visits-title h2','#customerNoticeOverviewV376 .customer-notice-title-v381',
  '#bellaOverviewVetV589 .overview-care-heading h2','#bookingPickerV37 h2:not(.calendar-month-v438)',
  '#bellaOverviewGradeV589 .overview-care-heading h2','#bellaOverviewVaccines .overview-vaccine-heading h3',
  '#bellaOverviewVisitsV610 .overview-care-heading h2'];
 try{return ['light','dark'].map(theme=>{
   root.setAttribute(attr,theme);
   return headings.map(selector=>{const el=scope.querySelector(selector);return el?[selector,getComputedStyle(el).color,parseFloat(getComputedStyle(el).letterSpacing)/parseFloat(getComputedStyle(el).fontSize)]:[selector,null,null];});
 });}finally{if(previous===null)root.removeAttribute(attr);else root.setAttribute(attr,previous);}
});
for(const [i,tone] of ['rgb(103, 99, 107)','rgb(188, 183, 194)'].entries()){
 for(const [selector,color,tracking] of captions[i]){assert.equal(color,tone,selector+' overview section tone');assert(Math.abs(tracking-.045)<.002,selector+' tiny uppercase caption tracking stays readable: '+tracking);}
}
// Full-card geometry refers to the settled header, not its deliberately smaller moving state.
const waitForExpandedProfile=async()=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.waitForFunction(()=>{const profile=document.querySelector('#bookingDogProfile'),portrait=profile?.querySelector('#bellaOverviewPortrait'),banner=profile?.querySelector('#bellaOverviewSingleV589');return profile&&portrait&&banner&&[profile,portrait,banner].every(el=>el.getAnimations().length===0);});};
const shot=async(name,scroll=0,waitForExpanded=false)=>{await page.evaluate(y=>{document.querySelector('#bellaOverviewScrollV454').scrollTop=y},scroll);await page.waitForTimeout(130);if(waitForExpanded)await waitForExpandedProfile();if(out)await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});};
await shot('07-overview-revised-top');const y=await page.locator('#bellaOverviewVetV589').evaluate(e=>e.offsetTop);await shot('08-overview-revised-vet-gradebook',Math.max(0,y-18));const g=await page.locator('#bellaOverviewGradeV589').evaluate(e=>e.offsetTop);await shot('09-overview-revised-gradebook-calendar',Math.max(0,g-18));
assert.equal(await page.locator('#bellaOverviewGradeV589 .overview-care-mark').count(),8);assert.equal(await page.getByText('Starší zápis – nezobraziť.').count(),0);assert.equal(await page.locator('#bellaOverviewGradeV589').getByText('Syntetický denný zápis.').count(),1);assert.equal(await page.evaluate(()=>window.__actions.filter(x=>x.action==='get_gradebook_pilot').length),1);
assert.equal(await page.locator('#bellaOverviewVetV589 a[href^="tel:"]').getAttribute('href'),'tel:+421915991474');assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-actions > *').count(),2);assert.equal(await page.locator('#bellaOverviewVetV589').getByText('+421915991474').count(),0);assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-schedule').textContent(),'Pohotovostný režim');assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-schedule').evaluate(e=>getComputedStyle(e).color),'rgb(161, 40, 68)');const vetPresentation=await page.locator('#bellaOverviewVetV589').evaluate(e=>{const title=e.querySelector('.overview-care-hours-title-v594'),divider=e.querySelector('.overview-care-divider-v592'),status=e.querySelector('.overview-care-schedule'),[add,call]=e.querySelector('.overview-care-actions').children;return {heading:title.textContent,order:title.nextElementSibling===status&&status.parentElement.classList.contains('vet-hours-box-v595')&&status.parentElement.children.length===2&&!divider&&Math.abs(title.getBoundingClientRect().top-status.getBoundingClientRect().top)<10&&parseFloat(getComputedStyle(status.parentElement).borderBottomWidth)>0,center:getComputedStyle(status).textAlign,add:add.tagName==='BUTTON'&&getComputedStyle(add).borderTopWidth==='0px',call:call.tagName==='A'&&getComputedStyle(call).backgroundColor!=='rgba(0, 0, 0, 0)'&&getComputedStyle(call).color==='rgb(255, 255, 255)',targets:[add,call].every(x=>x.getBoundingClientRect().height>=44),notes:e.textContent.includes('Dostupnosť overte telefonicky')}});assert.deepEqual(vetPresentation,{heading:'Ordinačné hodiny',order:true,center:'right',add:true,call:true,targets:true,notes:false});const activeProfile=await page.locator('#bookingDogProfile').evaluate(e=>({width:e.getBoundingClientRect().width,background:getComputedStyle(e).backgroundColor}));
// Same authorized bootstrap, expired vet cache and delayed server response:
await page.evaluate(()=>{window.__holdVetRead=new Promise(resolve=>window.__releaseVetRead=resolve);const before=window.fetch;window.fetch=async(url,opts={})=>{let body;try{body=JSON.parse(opts.body)}catch{}if(body?.action==='get_passport_vet'&&window.__holdVetRead){window.__vetRefreshing=true;await window.__holdVetRead;}return before(url,opts);};window.__fixtureNow='2026-12-25T10:02:00Z';window.__oldVetNode=document.querySelector('#bellaOverviewVetV589');window.__oldVetMap=window.__oldVetNode.querySelector('.vet-overview-map-v595');state.data={...state.data};renderAll();});
await page.waitForFunction(()=>window.__vetRefreshing);
assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-name').textContent(),'Klinika malých zvierat UVLF');
assert.equal(await page.locator('#bellaOverviewVetV589').getByText('Načítavam údaje…').count(),0);
assert.equal(await page.evaluate(()=>window.__oldVetNode===document.querySelector('#bellaOverviewVetV589')&&window.__oldVetMap===window.__oldVetNode.querySelector('.vet-overview-map-v595')),true);
await page.evaluate(()=>{window.__releaseVetRead();window.__holdVetRead=null;});
await page.waitForFunction(()=>window.__actions.filter(a=>a.action==='get_passport_vet').length>=2);
const overviewMap=page.locator('#bellaOverviewVetV589 .vet-overview-map-v595');await overviewMap.waitFor();const passportLink=page.locator('#bellaOverviewVetV589').getByRole('button',{name:'Preukaz psíka'});const oldShortcut=await passportLink.elementHandle();await page.evaluate(()=>{window.__vetRefreshing=false;window.__holdVetRead=new Promise(resolve=>window.__releaseVetRead=resolve);});await passportLink.click();await page.locator('#customerPassportPageV500 #passportVet').waitFor();await page.waitForFunction(()=>window.__vetRefreshing);assert.match(await page.locator('#passportVet').innerText(),/Klinika malých zvierat UVLF/);assert.equal(await page.locator('#passportVet').getByText('Načítavam údaje ambulancie…').count(),0);assert.equal(await page.locator('#passportVet [data-passport-action=trial-vet]').isDisabled(),true,'cached record cannot edit before fresh authoritative read');await page.evaluate(()=>{window.__releaseVetRead();window.__holdVetRead=null;});assert.equal(await page.locator('#bellaVetDialog').count(),0,'overview passport shortcut does not edit');assert.equal(await overviewMap.locator('.maplibregl-canvas').count(),0,'overview map context released before passport');if(mapReady.loaded){assert.equal(await overviewMap.locator('.vet-map-snapshot-v606 canvas').count(),1,'settled same-clinic Overview retains its painted frame without second WebGL context');assert(await overviewMap.locator('.vet-map-snapshot-v606 canvas').evaluate(c=>c.width>0&&c.height>0&&c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data[3]>0));}const editVet=page.locator('#passportVet').getByRole('button',{name:'Upraviť veterinára'});await editVet.waitFor();await page.waitForFunction(()=>!document.querySelector('#passportVet [data-passport-action=trial-vet]')?.disabled);await editVet.click();await page.locator('#bellaVetDialog').waitFor();await page.locator('#bellaVetClose').click();await page.locator('#bellaVetDialog').waitFor({state:'detached'});await page.locator('#customerPassportBackV500').click();await page.waitForFunction(old=>old.isConnected,oldShortcut);await page.waitForFunction(()=>document.querySelector('#bellaOverviewVetV589 .overview-vet-passport-v595')===document.activeElement);await page.locator('#bellaOverviewVetV589 a[href^="tel:"]').waitFor();if(mapReady.loaded){const beforeReturn=mapRequests.length;const snapshot=await overviewMap.locator('.vet-map-snapshot-v606').elementHandle();await page.waitForTimeout(500);assert.equal(await overviewMap.locator('.maplibregl-canvas').count(),0);assert(await snapshot.evaluate(n=>n.isConnected));assert.equal(mapRequests.length,beforeReturn,'return to same static clinic does not re-fetch map tile ranges');await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(150);assert(await snapshot.evaluate(n=>n.isConnected));assert.equal(mapRequests.length,beforeReturn,'same-clinic foreground reuses static frame');await page.locator('#navGradebook').click();await page.locator('#navBooking').click();await page.waitForFunction(()=>document.querySelector('#navBooking')?.classList.contains('active'));assert(await snapshot.evaluate(n=>n.isConnected));assert.equal(mapRequests.length,beforeReturn,'another tab does not remount same-clinic Overview snapshot');}
 const call=page.locator('#bellaOverviewVetV589 a[href^="tel:"]');await page.evaluate(()=>window.__fixtureNow='2026-12-25T18:59:00Z');await call.focus();assert.equal(await call.getAttribute('href'),'tel:+421915991474');assert.equal(await call.textContent(),'Denná pohotovosť');await page.evaluate(()=>window.__fixtureNow='2026-12-25T19:00:00Z');await call.dispatchEvent('pointerdown');assert.equal(await call.getAttribute('href'),'tel:+421905579559');assert.equal(await call.textContent(),'Nočná pohotovosť');
await page.evaluate(()=>{window.__fixtureNow='2026-12-26T07:00:00Z';document.addEventListener('click',e=>{if(e.target.closest('#bellaOverviewVetV589 a'))e.preventDefault();},{capture:true,once:true});});await call.dispatchEvent('click');assert.equal(await call.getAttribute('href'),'tel:+421915991474');assert.equal(await call.textContent(),'Denná pohotovosť');await page.evaluate(()=>window.__fixtureNow='2026-12-25T10:00:00Z');
await page.evaluate(()=>window.__fixtureNow='2026-12-28T10:00:00Z');await call.dispatchEvent('pointerdown');assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-schedule').textContent(),'Otvorené do 12:00');await page.evaluate(()=>window.__fixtureNow='2026-12-28T11:00:00Z');await call.dispatchEvent('pointerdown');assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-schedule').textContent(),'Otvorí o 13:00');assert(await page.locator('#bellaOverviewVetV589 .overview-vet-hours-v595').evaluate(e=>{const [a,b]=e.children;return a.getBoundingClientRect().right<=b.getBoundingClientRect().left&&Math.abs(a.getBoundingClientRect().top-b.getBoundingClientRect().top)<5}));await page.evaluate(()=>window.__fixtureNow='2026-12-25T10:00:00Z');
const addAppointment=page.locator('#bellaOverviewVetV589 [data-overview-appointment]');await addAppointment.scrollIntoViewIfNeeded();const scrollBefore=await page.locator('#bellaOverviewScrollV454').evaluate(e=>e.scrollTop);await addAppointment.click();await page.locator('#vetAppointmentDialog[open]').waitFor({timeout:15000});assert.equal(await page.locator('#customerPassportPageV500').count(),0);assert.equal(await page.locator('.bottom-nav').evaluate(e=>getComputedStyle(e).visibility),'hidden');assert.equal(await page.locator('#vetAppointmentDialog .vet-appointment-clinic').textContent(),'Klinika malých zvierat UVLF');assert.equal(await page.locator('#vetAppointmentDialog input[type=date]').getAttribute('min'),'2026-12-25');await page.locator('#vetAppointmentDialog button[aria-label="Zavrieť"]').click();await page.locator('#vetAppointmentDialog').waitFor({state:'detached'});assert.equal(await page.locator('#customerPassportPageV500').count(),0);assert.equal(await page.locator('#bellaOverviewScrollV454').evaluate(e=>e.scrollTop),scrollBefore);assert.equal(await addAppointment.evaluate(e=>document.activeElement===e),true);
await addAppointment.click();const appointmentSheet=page.locator('#vetAppointmentDialog[open]');await appointmentSheet.waitFor();const bounds=await appointmentSheet.evaluate(el=>{const box=e=>e.getBoundingClientRect(),r=box(el),header=box(el.querySelector('header')),title=box(el.querySelector('h2')),clinic=box(el.querySelector('.vet-appointment-clinic')),x=box(el.querySelector('.vet-appointment-close')),date=box(el.querySelector('#vetAppointmentDate')),time=box(el.querySelector('#vetAppointmentTime'));return{title:title.left>=header.left&&title.bottom<=clinic.top+1&&title.right<=x.left+1&&clinic.right<=x.left+1,fields:date.left>=r.left&&date.right<=time.left-1&&time.right<=r.right-12,controls:date.height>=44&&time.height>=44,flow:!el.querySelector('.vet-appointment-note br')&&el.querySelector('.vet-appointment-next').parentElement===el.querySelector('button[type=submit]').parentElement}});assert.deepEqual(bounds,{title:true,fields:true,controls:true,flow:true});const larger=await appointmentSheet.evaluate(el=>{const children=[...el.querySelectorAll('header h2,header p, label,input,select')];for(const child of children)child.style.setProperty('font-size',(parseFloat(getComputedStyle(child).fontSize)*1.5)+'px','important');const box=e=>e.getBoundingClientRect(),r=box(el),d=box(el.querySelector('#vetAppointmentDate')),t=box(el.querySelector('#vetAppointmentTime')),x=box(el.querySelector('.vet-appointment-close')),clinic=box(el.querySelector('.vet-appointment-clinic'));const result=el.scrollWidth<=el.clientWidth+1&&d.right<t.left&&t.right<=r.right-12&&clinic.right<=x.left+1;for(const child of children)child.style.removeProperty('font-size');return result;});assert(larger,'larger text cannot overlap native date/time or X');if(out)await page.screenshot({path:path.join(out,'12-direct-appointment.png'),animations:'disabled'});
await appointmentSheet.locator('#vetAppointmentDate').fill('2026-12-29');await appointmentSheet.locator('#vetAppointmentTime').fill('14:20');await appointmentSheet.getByRole('button',{name:'Pokračovať'}).click();await appointmentSheet.locator('#vetAppointmentPurpose-other').check();assert.equal(await appointmentSheet.locator('.vet-appointment-notify').textContent(),'Termín vám pripomenieme deň vopred o 16:00.');await appointmentSheet.locator('#vetAppointmentPurpose-vaccination').check();assert.match(await appointmentSheet.locator('.vet-appointment-notify').textContent(),/Po očkovaní vám pripomenieme zápis do preukazu psíka/);await appointmentSheet.locator('button[type=submit]').click();await appointmentSheet.getByText('Uložené ✓',{exact:true}).first().waitFor();await page.locator('#vetAppointmentDialog').waitFor({state:'detached'});assert.equal(await page.locator('#customerPassportPageV500').count(),0);assert.match(await page.locator('#bellaOverviewVetV589 .overview-care-appointment').textContent(),/29\. 12\. 2026.*14:20/);assert.equal(await page.locator('#bellaOverviewVetV589 .overview-care-appointment').evaluate(e=>e===document.activeElement),true);const saveActions=await page.evaluate(()=>window.__actions.filter(a=>a.action==='save_passport_vet_appointment_pilot'));assert.equal(saveActions.length,1);assert.deepEqual(Object.fromEntries(['dog_id','scheduled_on','scheduled_time','purpose','expected_revision'].map(k=>[k,saveActions[0][k]])),{dog_id:1,scheduled_on:'2026-12-29',scheduled_time:'14:20',purpose:'vaccination',expected_revision:0});
// Actual overview projection expires at the clinic-local +1h boundary, never consumes or rewrites the planned row.
await page.evaluate(()=>{window.__fixtureNow='2026-12-29T14:19:59Z';renderAll();});assert(await page.locator('#bellaOverviewVetV589 .overview-care-appointment').isVisible());
await page.evaluate(()=>{window.__fixtureNow='2026-12-29T14:20:00Z';renderAll();});await page.locator('#bellaOverviewVetV589 .overview-care-appointment').waitFor({state:'detached'});await addAppointment.waitFor();assert(await call.isVisible());assert(await addAppointment.evaluate(e=>e.getBoundingClientRect().right<=e.nextElementSibling.getBoundingClientRect().left));assert.equal(await page.evaluate(()=>window.__actions.filter(a=>a.action==='save_passport_vet_appointment_pilot').length),1);assert.equal(await page.evaluate(()=>window.__fixtureAppointment.status),'planned');
// Today's entry has priority throughout the Bratislava day;
// yesterday's entry remains visible below, regardless of reservation status.
const isGradeBefore=()=>page.evaluate(()=>!!($('bellaOverviewGradeV589').compareDocumentPosition($('bookingPickerV37'))&Node.DOCUMENT_POSITION_FOLLOWING));
const retained=await page.evaluate(()=>{const existing=$('bellaOverviewGradeV589');window.__oldGradeEntries=window.__fixtureEntries;window.__fixtureEntries=[{...window.__fixtureEntries[0],date:'2026-12-25'}];window.__fixtureNow='2026-12-25T15:59:00Z';state.data={...state.data};renderAll();window.customerPreloadGradebookV585(state.data);return existing?.isConnected&&existing===$('bellaOverviewGradeV589');});assert(retained,'same authorized report remains mounted during refreshed read');
await page.waitForFunction(()=>document.querySelector('#bellaOverviewGradeV589')?.dataset.publishedDate==='2026-12-25');
assert.equal(await isGradeBefore(),true);
await page.evaluate(()=>{window.__fixtureNow='2026-12-25T16:00:00Z';window.customerPlaceBellinSectionsV524();});
assert.equal(await isGradeBefore(),true);
// Exercise calendar boundaries without advancing the independent proof TTL scenario below.
await page.evaluate(()=>{window.realNow=Date.now;const stamp=Date.now();Date.now=()=>stamp;});
for(const [stamp,before,visible] of [['2026-12-25T22:59:59Z',true,true],['2026-12-25T23:00:00Z',false,true],['2027-01-01T22:59:59Z',false,true],['2027-01-01T23:00:00Z',false,false]]){
 await page.evaluate(now=>{window.__fixtureNow=now;window.customerPlaceBellinSectionsV524();},stamp);
 assert.equal(await isGradeBefore(),before);assert.equal(await page.locator('#bellaOverviewGradeV589').isVisible(),visible);
}
await page.evaluate(()=>{Date.now=window.realNow;delete window.realNow;window.__fixtureNow='2026-12-26T08:00:00Z';window.customerPlaceBellinSectionsV524();});
assert.equal(await isGradeBefore(),false);
await page.evaluate(()=>{window.__fixtureEntries=window.__oldGradeEntries;window.__fixtureNow='2026-12-25T10:00:00Z';state.data={...state.data};renderAll();window.customerPreloadGradebookV585(state.data);});
await page.waitForFunction(()=>document.querySelector('#bellaOverviewGradeV589')?.dataset.publishedDate==='2026-12-18');
// No-reservation and no-permanentka variant, same actual photo component.
await page.evaluate(()=>{state.data={...state.data,passes:[],requests:[]};renderAll();window.customerPreloadGradebookV585(state.data);});await page.locator('#bellaOverviewGradeV589 .overview-care-mark').first().waitFor();await page.waitForTimeout(250);const emptyOrder=(await snapshot()).order.map(x=>x[0]);assert(emptyOrder.indexOf('bookingPickerV37')>emptyOrder.indexOf('bellaOverviewVetV589')&&emptyOrder.indexOf('bookingPickerV37')<emptyOrder.indexOf('bellaOverviewGradeV589'),JSON.stringify(emptyOrder));console.log('EMPTY',JSON.stringify(await snapshot()));
const gap=await page.evaluate(()=>document.querySelector('#bellaOverviewVetV589').getBoundingClientRect().top-document.querySelector('#bellinOverviewBook .booking-overview-cta').getBoundingClientRect().bottom);
assert(Math.abs(gap-24)<=1,'24px between the empty-state booking CTA and vet card, measured '+gap);// A return scroll now contracts the photo in either direction. Inspect full-card geometry only after the actual idle expansion ends; the existing size and alignment assertions below remain unchanged.
await shot('10-no-pass-revised',0,true);assert.equal(await page.locator('#bellaOverviewSingleV589').count(),1);assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-offer-date,#bellaOverviewSingleV589 button').count(),0);assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-offer-title').textContent(),'S permanentkou');assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-amount b').textContent(),'až 50 €','owner-only final design remains stable in December');const geom=await page.locator('#bookingDogProfile').evaluate(e=>{const p=e.querySelector('#bellaOverviewPortrait').getBoundingClientRect(),c=e.querySelector('#bellaOverviewSingleV589').getBoundingClientRect(),a=e.querySelector('.banner-offer-art').getBoundingClientRect();return {photo:[p.x,p.width,p.height],card:[c.x,c.width,c.height],art:[a.width,a.height],profile:e.getBoundingClientRect().width};});assert(geom.photo[0]+geom.photo[1]<=geom.card[0]+1,JSON.stringify(geom));assert(Math.abs(geom.art[1]-geom.photo[2])<=3&&Math.abs(geom.art[0]-geom.card[1])<=1,JSON.stringify(geom));assert(Math.abs(geom.profile-activeProfile.width)<=1,JSON.stringify({geom,activeProfile}));assert.equal(await page.locator('#bookingDogProfile').evaluate(e=>getComputedStyle(e).backgroundColor),activeProfile.background);assert.ok(await page.locator('#bellaOverviewPortrait #bookingDogName').isVisible());assert.equal(await page.locator('#bookingDogAvatar').evaluate(e=>parseFloat(getComputedStyle(e).outlineWidth))>=2,true);console.log('no pass full-card geometry',geom);await page.locator('#bellaOverviewSingleV589 .banner-offer-art').click();assert.equal(await page.locator('#dogDetailsModal').isVisible(),false);assert.equal(await page.locator('#bellaOverviewPassInterestV589').count(),0);assert.deepEqual(await page.evaluate(()=>window.__passEligibilityCalls),[],'passive advertisement does not send eligibility request');assert.equal(await page.locator('#customerNoticeOverviewV376').count(),1);
const originalNotice=await page.locator('#customerNoticeOverviewV376').elementHandle();await page.evaluate(async()=>{window.__noticeReads.push(101);await loadAnnouncements(true)});await page.waitForFunction(()=>{const n=$('customerNoticeOverviewV376'),p=$('bookingPickerV37');return n?.dataset.bellinUnread!=='true'&&!!(p.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)});assert.equal(await page.locator('#customerNoticeOverviewV376').count(),1);assert.ok(await originalNotice.evaluate(n=>n===$('customerNoticeOverviewV376')));const readOrder=(await snapshot()).order.map(x=>x[0]);assert(readOrder.indexOf('bookingPickerV37')<readOrder.indexOf('customerNoticeOverviewV376')&&readOrder.indexOf('customerNoticeOverviewV376')<readOrder.indexOf('bellaOverviewGradeV589')&&readOrder.indexOf('bellaOverviewVetV589')<readOrder.indexOf('bookingPickerV37')&&readOrder.indexOf('bellaOverviewGradeV589')<readOrder.indexOf('bellaOverviewVaccines'),JSON.stringify(readOrder));assert.equal(await page.locator('#bellaOverviewScrollV454').evaluate(e=>e.firstElementChild.id),'bellinOverviewBook');
await page.evaluate(async()=>{window.__noticeReads=[102];await loadAnnouncements(true)});await page.waitForFunction(()=>{const n=$('customerNoticeOverviewV376'),p=$('bookingPickerV37');return n?.dataset.bellinUnread==='true'&&!!(n.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING)});assert.ok(await originalNotice.evaluate(n=>n===$('customerNoticeOverviewV376')));
const calendar=page.locator('#bookingPickerV37');await calendar.locator('[data-date="2026-12-28"]').evaluate(e=>e.click());await calendar.locator('[data-date="2026-12-29"]').evaluate(e=>e.click());await page.locator('#bookingSelectionTrayV498').waitFor();await page.waitForTimeout(250);console.log('SELECT',JSON.stringify(await snapshot()));await page.locator('#bookingPickerV37').evaluate(e=>e.scrollIntoView({block:'start'}));await page.waitForTimeout(100);if(out)await page.screenshot({path:path.join(out,'11-selection-revised.png'),animations:'disabled'});
const dateActionStart=await page.evaluate(()=>window.__actions.length);await page.evaluate(()=>{window.__fixtureNow='2027-01-01T10:00:00Z';renderAll();});await page.locator('#bellaOverviewSingleV589[data-offer]').waitFor();assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-offer-date').count(),0);await waitForExpandedProfile();const january=await page.locator('#bookingDogProfile').evaluate(e=>{const p=e.querySelector('#bellaOverviewPortrait').getBoundingClientRect(),card=e.querySelector('#bellaOverviewSingleV589'),c=card.getBoundingClientRect();const result={photo:[p.width,p.height],card:[c.width,c.height]};if(c.height>p.height+3){const box=r=>[r.x,r.y,r.width,r.height];result.diagnostic={viewport:[innerWidth,innerHeight,visualViewport?.width,visualViewport?.height,visualViewport?.scale],devicePixelRatio,lang:document.documentElement.lang,fontsStatus:document.fonts.status,cardStyle:{width:card.clientWidth,scrollWidth:card.scrollWidth,padding:getComputedStyle(card).padding,gap:getComputedStyle(card).gap,boxSizing:getComputedStyle(card).boxSizing},children:[...card.children].map(child=>{const style=getComputedStyle(child),range=document.createRange();range.selectNodeContents(child);return {tag:child.tagName,text:child.textContent,box:box(child.getBoundingClientRect()),font:[style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight,style.letterSpacing],whiteSpace:style.whiteSpace,textSizeAdjust:style.webkitTextSizeAdjust||style.textSizeAdjust,rects:[...range.getClientRects()].map(box)};})};}return result;});assert(january.card[1]<=january.photo[1]+(width<=340?1:3),JSON.stringify(january));assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-amount b').textContent(),'až 50 €');assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-amount small').textContent(),'ušetríte pri 10 vstupoch');console.log('January geometry',january);await shot('12-banner-january',0,true);if(out)await page.locator('#bookingDogProfile').screenshot({path:path.join(out,'12-banner-crop.png'),animations:'disabled'});
// At normal text size retain the original compact photo invariant in both locales;
// increased text must remain readable and grow the measured overlay instead of clipping.
const assertOfferGeometry=async(compact=true)=>{await waitForExpandedProfile();const a=await page.locator('#bookingDogProfile').evaluate(e=>{const box=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};const photo=e.querySelector('#bellaOverviewPortrait'),card=e.querySelector('#bellaOverviewSingleV589'),art=card.querySelector('.banner-offer-art'),copy=art.querySelector('.banner-offer-copy'),texts=[...copy.querySelectorAll('strong,small,b')],bounds=box(art);const safe=texts.every(text=>{const range=document.createRange();range.selectNodeContents(text);return [...range.getClientRects()].filter(r=>r.width>0&&r.height>0).every(r=>r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.bottom<=bounds.bottom+1)});return {photo:box(photo),card:box(card),profile:box(e),art:bounds,safe,scroll:getComputedStyle(document.querySelector('#bellaOverviewScrollV454')).paddingTop,overflow:[copy.scrollWidth,copy.clientWidth],paws:art.querySelectorAll('.banner-pass-paws svg').length,interactive:art.querySelectorAll('button,a,[role=button]').length};});assert(a.safe&&a.overflow[0]<=a.overflow[1]+1&&a.paws===10&&!a.interactive&&a.photo.right<=a.card.left+1&&a.card.bottom<=a.profile.bottom+1&&a.card.top>=a.profile.top-1&&Math.abs(a.art.width-a.card.width)<=1,JSON.stringify(a));assert(Math.abs(a.photo.width-a.photo.height)<=1,JSON.stringify(a));if(compact){assert(Math.abs(a.art.height-a.photo.height)<=3,JSON.stringify(a));}else assert(parseFloat(a.scroll)>=a.profile.height,JSON.stringify(a));return a;};
await page.evaluate(()=>document.fonts.ready);await assertOfferGeometry();
// Jumping the fixture clock by a week expires the existing 45s vaccine proof
// warm cache. The date-driven rail rebind schedules three authorized reads
// after paint (350ms). Latch those exact reads BEFORE starting native locale
// checks, rather than confusing their async completion with a locale effect.
await page.waitForFunction(start=>window.__actions.length>=start+3,dateActionStart).catch(async error=>{console.error('date refresh reads',await page.evaluate(start=>window.__actions.slice(start).map(a=>a.action),dateActionStart));throw error;});
const dateActions=await page.evaluate(start=>window.__actions.slice(start),dateActionStart);
assert.deepEqual(dateActions.slice().sort((a,b)=>a.vaccination_type?.localeCompare(b.vaccination_type)||0),['infectious','kennel_cough','rabies'].map(type=>({action:'get_passport_vaccine',dog_id:1,vaccination_type:type})),JSON.stringify(dateActions));
console.log('January date-triggered authorized warm reads',JSON.stringify(dateActions));
const localeBaseline=await page.evaluate(()=>({actions:window.__actions.slice(),eligibility:window.__passEligibilityCalls.slice(),reads:window.__noticeReads.slice()}));assert.deepEqual(localeBaseline.eligibility,[],'passive banner never calls eligibility');assert.deepEqual(localeBaseline.reads,[102],'date-driven revalidation does not mark any notice read');
const assertLocaleNoOps=async()=>{const observed=await page.evaluate(()=>({actions:window.__actions.slice(),eligibility:window.__passEligibilityCalls.slice(),reads:window.__noticeReads.slice()}));assert.deepEqual(observed,localeBaseline,'native locale and text repaint must not issue extra API actions, pass eligibility RPC or notice read write');};await page.evaluate(()=>{document.querySelector('#customerLocaleInMenuV409 button[data-customer-locale="en"]').click();});await page.waitForFunction(()=>document.documentElement.lang==='en'&&document.querySelector('#bellaOverviewSingleV589 .banner-amount b')?.textContent==='up to €50');assert.equal(await page.locator('#bellaOverviewSingleV589').count(),1);await assertOfferGeometry();
await page.evaluate(()=>{document.querySelector('#customerLocaleInMenuV409 button[data-customer-locale="sk"]').click();});await page.waitForFunction(()=>document.documentElement.lang==='sk'&&document.querySelector('#bellaOverviewSingleV589 .banner-amount b')?.textContent==='až 50 €');assert.equal(await page.locator('#bellaOverviewSingleV589').count(),1);await assertLocaleNoOps();await assertOfferGeometry();
await page.locator('#bellaOverviewSingleV589').evaluate(e=>{for(const child of e.querySelectorAll('.banner-offer-copy strong,.banner-offer-copy small,.banner-offer-copy b'))child.style.setProperty('font-size',parseFloat(getComputedStyle(child).fontSize)*2+'px','important');});await page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('#bellaOverviewScrollV454')).paddingTop)>=document.querySelector('#bookingDogProfile').getBoundingClientRect().height);await assertOfferGeometry(false);
await page.locator('#bellaOverviewSingleV589').evaluate(e=>{for(const child of e.querySelectorAll('.banner-offer-copy strong,.banner-offer-copy small,.banner-offer-copy b'))child.style.removeProperty('font-size');});await page.waitForTimeout(100);await assertOfferGeometry();await assertLocaleNoOps();
assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-offer-title').textContent(),'S permanentkou');assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-amount').isVisible(),true);assert.equal(await page.locator('#bellaOverviewSingleV589 img').count(),0,'native artwork text does not rely on an image fetch');
await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.customerTheme==='dark');await assertOfferGeometry();
assert.equal(await page.locator('#bellaOverviewSingleV589 .banner-offer-title').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
if(out)await page.locator('#bookingDogProfile').screenshot({path:path.join(out,'12-banner-dark.png'),animations:'disabled'});
await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>document.documentElement.dataset.customerTheme==='light');await assertOfferGeometry();await assertLocaleNoOps();
await page.evaluate(()=>{window.__fixtureNow='2027-01-03T10:00:00Z';window.__fixtureVet=null;window.__fixtureAppointment=null;window.__fixtureEntries=[];window.__gradeReadsBeforeEmpty=window.__actions.filter(a=>a.action==='get_gradebook_pilot').length;state.data={...state.data};renderAll();window.customerPreloadGradebookV585(state.data);});await page.locator('#bellaOverviewVetV589').getByText('Zatiaľ nemáte vybraného veterinára.').waitFor();const emptyVet=page.locator('#bellaOverviewVetV589 .overview-care-add-vet-empty');assert(await emptyVet.isVisible());assert(await emptyVet.evaluate(e=>{const b=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),style=getComputedStyle(e.parentElement);return b.height>=44&&Math.abs(p.right-parseFloat(style.paddingRight)-b.right)<=2&&b.right<=innerWidth;}));assert(await page.locator('#bellaOverviewVetV589 .overview-vet-passport-v595').isVisible());await page.waitForFunction(()=>window.__actions.filter(a=>a.action==='get_gradebook_pilot').length>window.__gradeReadsBeforeEmpty&&!document.querySelector('#bellaOverviewGradeV589'));assert.equal(await page.locator('#bellaOverviewGradeV589').count(),0);assert.equal(await page.locator('#navGradebook').isVisible(),true);assert.equal(await page.locator('#bellaOverviewVetV589 a[href^="tel:"]').count(),0);assert.equal(await page.locator('#bellaOverviewVetV589 .vet-map-snapshot-v606').count(),0,'removed clinic invalidates its static frame');assert.equal(await page.locator('#bellaOverviewGradeV589 .overview-care-mark').count(),0);
// Actual published notice: only when push is known disabled; opening the exact article records its existing receipt.
await page.evaluate(async()=>{window.__noticeFixture=[{...window.__noticeFixture[0],id:777,title:'Fixture school announcement',show_in_overview:true}];window.__noticeReads=[];window.__fixturePushEnabled=false;state.pushChecked=true;state.pushEnabled=false;await loadAnnouncements(true);window.customerRefreshBellinAria();});
const schoolAria=page.locator('#bellaAriaDock[open][aria-modal=true]');await schoolAria.getByRole('heading',{name:'V appke bol uverejnený nový oznam'}).waitFor();await schoolAria.getByRole('button',{name:'Zobraziť oznam'}).click();const article=page.locator('#customerBulletinArticleV229');await article.waitFor({state:'visible'});assert.match(await article.innerText(),/Fixture school announcement/);await page.waitForFunction(()=>window.__noticeReads.includes(777));await page.waitForFunction(()=>{const n=document.getElementById("customerNoticeOverviewV376"),p=document.getElementById("bookingPickerV37");return n?.dataset.bellinUnread!=='true'&&!!(p.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)});await article.locator('.customer-bulletin-close-v229').click();await article.waitFor({state:'hidden'});
await page.evaluate(async()=>{window.__fixturePushEnabled=true;state.pushChecked=true;state.pushEnabled=true;window.__noticeFixture=[{...window.__noticeFixture[0],id:778}];await loadAnnouncements(true);window.customerRefreshBellinAria();});assert.equal(await page.locator('#bellaAriaDock[open]').getByRole('button',{name:'Zobraziť oznam'}).count(),0,'push enabled prevents duplicate notice popup');assert.equal(await page.evaluate(()=>window.__noticeReads.includes(778)),false);await page.waitForFunction(()=>{const n=document.getElementById("customerNoticeOverviewV376"),p=document.getElementById("bookingPickerV37");return n?.dataset.bellinUnread==='true'&&!!(n.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING)});
// Read-only fail-closed / empty variant; no UI claim of confirmed appointment.
// Explicit vaccination choice uses the exact existing editor; no proof, call,
// appointment, or notification is actually sent by the fixture.
await page.evaluate(()=>{window.__fixtureVet={name:'Klinika mal\u00fdch zvierat UVLF',address:'Komensk\u00e9ho 73, Ko\u0161ice',phone:'+421915991474'};window.__fixtureNow='2027-01-03T10:01:01Z';state.data={...state.data,vaccinations:state.data.vaccinations.map(v=>v.vaccination_type==='kennel_cough'?{...v,valid_until:'2027-01-07'}:v)};renderAll();});
await page.evaluate(()=>{state.data={...state.data,vaccinations:state.data.vaccinations.map(v=>v.vaccination_type==='kennel_cough'?{...v,valid_until:'2027-01-11'}:v)};renderAll();});
await page.waitForFunction(()=>!document.querySelector('#bellaOverviewVaccines')?.hasAttribute('data-bellin-vaccine-urgent')&&(document.querySelector('#bookingPickerV37').compareDocumentPosition(document.querySelector('#bellaOverviewVaccines'))&Node.DOCUMENT_POSITION_FOLLOWING));
await page.evaluate(()=>{state.data={...state.data,vaccinations:state.data.vaccinations.map(v=>v.vaccination_type==='kennel_cough'?{...v,valid_until:'2027-01-10'}:v)};renderAll();});
await page.waitForFunction(()=>document.querySelector('#bellaOverviewVaccines')?.hasAttribute('data-bellin-vaccine-urgent')&&(document.querySelector('#bellaOverviewVaccines').compareDocumentPosition(document.querySelector('#bookingPickerV37'))&Node.DOCUMENT_POSITION_FOLLOWING));
assert.equal(await page.locator('#overviewVaccine-kennel_cough button[data-urgent-action]').count(),1);
await page.evaluate(()=>{window.__fixtureEntries=[{...window.__oldGradeEntries[0],date:'2027-01-03'}];state.data={...state.data};renderAll();window.customerPreloadGradebookV585(state.data);});
await page.waitForFunction(()=>{const v=$('bellaOverviewVaccines'),g=$('bellaOverviewGradeV589');return g?.dataset.publishedDate==='2027-01-03'&&!g.hidden&&v?.nextElementSibling===g;});
await page.evaluate(()=>{window.__fixtureEntries=[];state.data={...state.data};renderAll();window.customerPreloadGradebookV585(state.data);});
await page.waitForFunction(()=>!$('bellaOverviewGradeV589'));

await page.evaluate(()=>{state.data={...state.data,vaccinations:state.data.vaccinations.map(v=>v.vaccination_type==='kennel_cough'?{...v,valid_until:'2027-01-07'}:v)};renderAll();});
await page.locator('#overviewVaccine-kennel_cough [data-overview-vaccine]').waitFor();
const choose=page.locator('#overviewVaccine-kennel_cough [data-overview-vaccine]');
await choose.evaluate(e=>e.click());const choiceSheet=page.locator('#bellaVaccineVisitChoiceV591[open]');await choiceSheet.waitFor();
assert.equal(await page.locator('.bottom-nav').evaluate(e=>getComputedStyle(e).visibility),'hidden');
assert.equal(await choiceSheet.locator('a[href^="tel:"]').getAttribute('href'),'tel:+421915991474');
// Native dialog.close() clears [open] before the queued close handler removes the node. Wait for actual teardown before opening it again.
 await choiceSheet.locator('.vaccine-choice-close').click();await page.locator('#bellaVaccineVisitChoiceV591').waitFor({state:'detached'});
await choose.evaluate(e=>e.click());await choiceSheet.waitFor();await choiceSheet.locator('.vaccine-choice-option.primary').click();await page.locator('#passportVaccineDialogV503[open]').waitFor();await page.locator('#passportVaccineDialogV503 header button').click();
await page.locator('#passportVaccineDialogV503[open]').waitFor({state:'detached'});
await choose.evaluate(e=>e.click());await choiceSheet.waitFor();await choiceSheet.locator('a[href^="tel:"]').waitFor();await page.evaluate(()=>{document.addEventListener('click',e=>{if(e.target.closest('#bellaVaccineVisitChoiceV591 a'))e.preventDefault();},{capture:true,once:true});});
const actionsBeforeCall=await page.evaluate(()=>window.__actions.length);await choiceSheet.locator('a[href^="tel:"]').click();await page.locator('#bellaVaccineVisitChoiceV591').waitFor({state:'detached'});await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));});await page.waitForTimeout(200);
assert.equal(await page.evaluate(start=>window.__actions.slice(start).some(x=>/^submit_|^save_|^create_|^send_/.test(x.action)),actionsBeforeCall),false);
await page.locator('#bellaAriaDock[open] .bella-aria-vet-actions[data-returning]').waitFor({timeout:5000});await page.locator('#bellaAriaDock[open] .bella-aria-vet-actions button').last().click();
await page.evaluate(()=>{state.session.user.id='synthetic-browser';renderAll();});await page.waitForTimeout(200);assert.equal(await page.locator('#bellaOverviewVetV589').count(),0);assert.equal(await page.locator('#bellaOverviewGradeV589').count(),0);assert.equal(await page.locator('#prototypeOldNotice').count(),0);
assert.deepEqual(errors,[]);console.log('PASS actual synthetic source-backed overview product: reserved/empty/selected/ordinary & most recent only',engine.name(),width,'errors',errors);await context.close();
}finally{await b?.close()}})().catch(e=>{console.error(e);process.exitCode=1;});

async function testAppointmentDetails(page,width,engine){
  page.setDefaultTimeout(7500);
  const sheet=page.locator('#vetAppointmentDialog[open]'), save=sheet.locator('[type=submit]');
  const vaccine=sheet.locator('#vetAppointmentKind'),reason=sheet.locator('#vetAppointmentReason');
  const fill=async()=>{
    await sheet.locator('#vetAppointmentDate').fill('2026-12-29');
    await sheet.locator('#vetAppointmentTime').fill('14:20');await sheet.getByRole('button',{name:'Pokračovať'}).click();
  };
  const closed=()=>sheet.waitFor({state:'hidden'});
  const calls=()=>page.evaluate(()=>__actions.filter(p=>p.action==='save_passport_vet_appointment_details_v1'));
  const card=page.locator('.vet-appointment-card');
  const menu=async cancel=>{
    await card.locator('.vet-appointment-edit').click();
    await page.locator('#vetAppointmentOptions button').nth(cancel?1:0).click();if(!cancel)await sheet.getByRole('button',{name:'Pokračovať'}).click();
  };
  const add=page.locator('#bellaOverviewVetV589 [data-overview-appointment]');
  await add.click();
  await fill();
  // Native top layer and drafts must survive actual page show + data snapshot refresh.
  const readSheet=()=>sheet.evaluate(d=>{const r=d.getBoundingClientRect();return {modal:d.matches(':modal'),data:d.querySelector('#vetAppointmentDate').value,time:d.querySelector('#vetAppointmentTime').value,focus:document.activeElement?.id,nav:getComputedStyle(document.querySelector('.bottom-nav')).visibility,bounds:[r.x,r.y,r.width,r.height]};});
  const before=await readSheet();assert(before.modal&&before.nav==='hidden');
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));state.data={...state.data};renderAll();});
  await page.waitForFunction(()=>document.querySelector('#vetAppointmentDialog[open] [type=submit]')?.disabled===false);
  assert.deepEqual(await readSheet(),before,'same authority resume keeps native top layer, focus, draft and dock geometry');
  assert.equal(await page.locator('#customerPassportPageV500').count(),0);
  await sheet.locator('#vetAppointmentPurpose-other').check();await reason.fill('synthetic draft');
  await page.evaluate(()=>{state.data={...state.data};renderAll();dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
  await page.waitForFunction(()=>document.querySelector('#vetAppointmentDialog[open] [type=submit]')?.disabled===false);
  assert.equal(await reason.inputValue(),'synthetic draft');assert.equal(await sheet.evaluate(d=>d.matches(':modal')),true);
  // Revoking typed appointment access disposes the draft, with no write and no leaking value to another scope.
  const writesBeforeRevoke=(await calls()).length;
  await page.evaluate(()=>{state.data={...state.data,passport_vet_appointment_pilot:false};renderAll();});
  await page.locator('#vetAppointmentDialog').waitFor({state:'detached'});assert.equal((await calls()).length,writesBeforeRevoke);
  assert.equal(await page.locator('.bottom-nav').evaluate(e=>getComputedStyle(e).visibility),'visible');
  await page.evaluate(()=>{state.data={...state.data,passport_vet_appointment_pilot:true};renderAll();});
  await add.click();await fill();assert.equal(await reason.inputValue(),'');
  await sheet.locator('#vetAppointmentPurpose-vaccination').check();
  assert.deepEqual(await vaccine.evaluate(e=>Array.from(e.querySelectorAll('input'),o=>o.value)),['rabies','infectious','kennel_cough']);
  assert(await vaccine.evaluate(e=>e.required&&!e.querySelector('input').validity.valid));
  await save.click();assert.equal((await calls()).length,0);
  await vaccine.locator('[value=infectious]').check();
  assert(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1));
  if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+width+'.png'});
  await page.evaluate(()=>window.__failSave=503);
  await save.click();await sheet.getByText(/nepodarilo uložiť/).waitFor();
  assert.equal(await vaccine.evaluate(e=>e.value),'infectious');
  await save.click();await closed();
  const [a,b]=await calls();assert.deepEqual(a,b);assert.equal(a.expected_revision,0);
  assert.equal(a.dog_id,1);assert.equal(a.vaccination_type,'infectious');assert(!('other_reason' in a));
  await page.locator('#bookingDockDogV485').click();
  await menu(false);assert.equal(await vaccine.evaluate(e=>e.value),'infectious');
  await vaccine.locator('[value=rabies]').check();
  await page.evaluate(()=>window.__failSave=409);
  await save.click();await sheet.getByText(/medzitým zmenil/).waitFor();
  assert(await save.isDisabled());await sheet.locator('.vet-appointment-close').click();
  await closed();await page.waitForFunction(()=>window.__readAfterConflict);
  await menu(false);assert.equal(await vaccine.evaluate(e=>e.value),'kennel_cough');
  await sheet.locator('#vetAppointmentPurpose-other').check();
  assert(!await vaccine.isVisible());assert.equal(await reason.getAttribute('maxlength'),'200');
  await reason.fill('x'.repeat(201));assert.equal((await reason.inputValue()).length,200);
  await reason.fill('  synthetic private  ');await save.click();await closed();
  const other=(await calls()).at(-1);assert.equal(other.expected_revision,2);
  assert.equal(other.other_reason,'synthetic private');assert(!('vaccination_type' in other));
  await menu(false);assert.equal(await reason.inputValue(),'synthetic private');
  await sheet.locator('.vet-appointment-close').click();
  await menu(true);await sheet.locator('button.vet-appointment-primary:visible').click();await closed();
  await card.locator('.vet-appointment-primary:visible').click();
  await fill();await sheet.locator('#vetAppointmentPurpose-other').check();
  assert.equal(await reason.inputValue(),'');assert(await sheet.locator('form').evaluate(e=>e.checkValidity()));
  await sheet.locator('#vetAppointmentPurpose-vaccination').check();
  await vaccine.locator('[value=rabies]').check();await save.click();await closed();
  const fresh=(await calls()).at(-1);assert.equal(fresh.expected_revision,4);assert.notEqual(fresh.appointment_id,a.appointment_id);
  assert.equal(await page.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]).includes('synthetic private')),false);
  const back=()=>page.locator('#customerPassportBackV500').click();
  await back();
  const route=async id=>{
    await page.evaluate(id=>{
      history.replaceState(null,'','/?open=vet-appointment&dog=1&section=vet&vaccination_type=bogus&notice='+id+'&recipient='+state.session.user.id);
      window.dispatchEvent(new Event('chvo-native-notification-v426'));
    },id);
    await page.waitForFunction(()=>!location.search.includes('open='));
  };
  await route(100);assert.equal(await page.locator('#customerPassportPageV500').count(),0);
  await route(101);await card.waitFor();await back();
  await route(102);await page.locator('#customerPassportVaccinesV501').waitFor();
  const proof=page.locator('#passportVaccineDialogV503');
  assert.equal(await proof.count(),0);await back();
  for(const [id,title] of [[103,/Besnota/i],[104,/Infekčné/i],[105,/Kotercový/i]]){
    if(id===104){
      await page.evaluate(()=>{
        state.data.notifications=[{id:104,notification_type:'vet_appointment_vaccination',entity_type:'dog',entity_id:1,title:'Fixture',body:'Fixture'}];
        renderNotifications();
      });
      await page.locator('#notificationPopup [data-popup-vet="104"]').click();
    }else await route(id);
    await proof.waitFor();
    assert.match(await proof.locator('h2').textContent(),title);
    const step=proof.locator('progress[max="2"]');await step.waitFor();
    assert.equal(await step.evaluate(e=>e.value),1);
    const png=await page.evaluate(()=>{
      const c=document.createElement('canvas');c.width=640;c.height=480;
      const ctx=c.getContext('2d');ctx.fillStyle='navy';ctx.fillRect(0,0,640,480);
      return c.toDataURL().split(',')[1];
    });
    await proof.locator('input[type=file]').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await proof.locator('[data-passport-selected-photo]').waitFor();
    await proof.locator('fieldset:visible button[type=submit]').press('Enter');
    await proof.locator('#passportVaccineUntil').waitFor();
    assert.equal(await step.evaluate(e=>e.value),2);
    assert.equal(await page.evaluate(()=>window.__uploadKind),['rabies','infectious','kennel_cough'][id-103]);
    await proof.locator('header button').click();await proof.waitFor({state:'detached'});await back();
  }
  // A concurrent create from another session wins after the overview sheet is opened.
  await page.locator('#bookingDockDogV485').click();
  await menu(true);await sheet.locator('button.vet-appointment-primary:visible').click();await closed();
  await back();await add.click();await fill();await vaccine.locator('[value=rabies]').check();
  await page.evaluate(()=>window.__failSave=409);await save.click();
  await sheet.getByText(/medzitým zmenil/).waitFor();
  assert(await save.isDisabled());
  await sheet.locator('.vet-appointment-close').click();await closed();
  await page.locator('#bellaOverviewVetV589 .overview-care-appointment').waitFor();
  assert.equal(await add.count(),0);
  const resolves=await page.evaluate(()=>window.__actions.filter(a=>a.action==='resolve_passport_vet_notice_details_v1'));
  assert.deepEqual(resolves,[100,101,102,103,104,105].map(notice_id=>({action:'resolve_passport_vet_notice_details_v1',dog_id:1,notice_id})));
  assert.equal(await page.evaluate(()=>window.__actions.some(a=>a.action.endsWith('vet_appointment_pilot'))),false);
  await page.locator('#bookingDockDogV485').click();await menu(false);await fill();
  const writesBeforeClinic=(await calls()).length;
  await page.evaluate(()=>{window.__fixtureVet={...window.__fixtureVet,name:'Changed clinic'};dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
  await closed();assert.equal((await calls()).length,writesBeforeClinic,'changed clinic cannot retain or submit the previous draft');
  assert.equal(await sheet.count(),0);
  console.log('PASS assembled overview, Passport, required kind, retry, conflict, private reason, cancel, current/legacy/stale routes and exact proof',engine.name(),width);
}
