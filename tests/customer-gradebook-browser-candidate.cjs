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
 const {defaultCatalog}=await import('../bella-gradebook-v1.mjs');let browser;try{
 browser=await engine.launch(engine===webkit?{headless:true,executablePath:process.env.WEBKIT_PATH||undefined}:{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const dogs of [2])for(const width of [320,390]){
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
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),...(url.pathname==='/'?{headers:{'Content-Security-Policy':require(path.join(process.cwd(),'vercel.json')).headers.find(entry=>entry.source!=='/version.json'&&entry.headers?.some(h=>h.key==='Content-Security-Policy')).headers.find(h=>h.key==='Content-Security-Policy').value}}:{}),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.__ordinaryGradebookRequests=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));try{if(JSON.parse(opts.body||"{}").action==="get_gradebook_pilot")window.__ordinaryGradebookRequests.push(String(url));}catch{}let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.__assignedRun=window.runCustomerOnboardingV75;window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);



 assert.equal(await page.locator('#navGradebook').isVisible(),false);assert.equal(await page.locator('#bellaOverviewGradeV589').count(),0,'ordinary account has no overview gradebook');
 const ordinaryTheme=await page.locator('meta[name=theme-color]').getAttribute('content');assert.equal(ordinaryTheme,'#e1c9e6');
 const ordinaryCalls=await page.evaluate(()=>{const before=window.__calls.length;window.customerPreloadGradebookV585(state.data);return {before,after:window.__calls.length};});assert.equal(ordinaryCalls.after,ordinaryCalls.before,'nonpilot preload must start no request');
 await page.waitForTimeout(100);assert.deepEqual(await page.evaluate(()=>window.__ordinaryGradebookRequests),[],'nonpilot never requests gradebook (including async background work)');
 await page.evaluate(({id,subjects})=>{state.session.user.id=id;state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;state.data.gradebook_pilot=true;state.data.gradebook_badge=2;state.data.notifications=[{id:77,notification_type:"gradebook_entry",entity_id:42,read_at:null,created_at:"2026-12-24T10:00:00Z"}];window.__gradebookCalls=[];window.__gradebookFail=false;window.__gradebookDelay=false;window.__gradebookEmpty=false;window.__gradebookHold=new Promise(resolve=>window.__releaseGradebookHold=resolve);const original=window.fetch;
 window.fetch=async (url,opts={})=>{let p;try{p=JSON.parse(opts.body)}catch{};if(!p&&String(url)===API&&opts.method==='GET')return new Response(JSON.stringify(state.data));if(p?.action==='mark_gradebook_read'){window.__gradebookCalls.push(p);return new Response(JSON.stringify({data:{badge:0}}));}if(!p||p.action!=='get_gradebook_pilot')return original(url,opts);
 const activeGradeRead=state.activeTab==='gradebook';if(activeGradeRead)window.__gradebookActiveReads=(window.__gradebookActiveReads||0)+1;
 window.__gradebookCalls.push(p);if(window.__gradebookHold)await window.__gradebookHold;else if(window.__gradebookDelay)await new Promise(r=>setTimeout(r,350));if(window.__gradebookFail)return new Response('{"error":"fixture failure"}',{status:503});
 if(activeGradeRead&&window.__gradebookRotate>0){window.__gradebookRotate--;state.session={...state.session,access_token:'fixture-rotated-'+window.__gradebookCalls.length};return new Response(JSON.stringify({data:{subjects,entries:[]}}));}
 return new Response(JSON.stringify({data:{subjects,entries:window.__gradebookEmpty?[]:[{date:bratislavaToday(),visit_id:42,revision:2,marks:{civics:{mark:'pig',note:'Synthetic comment'}},note:'Synthetic note',day_bee:false}]}}));};renderAll();},{id:preview,subjects:defaultCatalog});
 await page.waitForFunction(()=>window.customerBellinBookingPreview());await page.locator('#navGradebook').waitFor();assert.equal(await page.locator('#gradebookBadgeV1').innerText(),'2');
 const nav=page.locator('.bottom-nav'),grade=page.locator('#navGradebook'),before=await nav.boundingBox();
 const publishedNote=page.locator('#bellaOverviewGradeV589').getByText('Synthetic note',{exact:true}),entryNote=page.locator('#gb-panel-entries').getByText('Synthetic note',{exact:true});assert.equal(await publishedNote.count(),0,'unresolved preload never fabricates an overview note');if(process.env.DARK_GRADE_ONLY){await page.waitForFunction(()=>typeof window.__releaseGradebookHold==='function');await page.evaluate(()=>{window.__releaseGradebookHold();window.__gradebookHold=null;});await publishedNote.waitFor();const proof=await page.locator('#bellaOverviewGradeV589 .overview-care-mark').first().evaluate(e=>{document.documentElement.dataset.customerTheme='light';const light=getComputedStyle(e).borderBottomColor;document.documentElement.dataset.customerTheme='dark';const dark=getComputedStyle(e).borderBottomColor;return {light,dark,width:getComputedStyle(e).borderBottomWidth};});assert.equal(proof.dark,'rgba(255, 255, 255, 0.22)');assert.notEqual(proof.light,proof.dark);assert.equal(proof.width,'1px');console.log('PASS actual overview grade separator',engine.name(),width,JSON.stringify(proof));await context.close();continue;}const buttons=await nav.locator('button:visible').count();
 assert.equal(buttons,5);assert.ok((await grade.boundingBox()).height>=44);
 const assertGradebookDock=async(active=false,language='sk')=>{
   // The shared dock icon deliberately scales during its finite tap feedback.
   // Measure the settled layout, not an arbitrary frame of the animation.
   await grade.locator('svg').evaluate(async svg=>{await Promise.allSettled(svg.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished));});
   const g=await grade.evaluate(el=>{const label=el.querySelector('.gradebook-dock-label'),svg=el.querySelector('svg'),path=svg.querySelector('path'),button=el.getBoundingClientRect(),dock=el.parentElement.getBoundingClientRect(),r=label.getBoundingClientRect(),sr=svg.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(label);const lines=[...range.getClientRects()].filter(r=>r.width>0);return {text:label.textContent,lines:lines.map(line=>({top:line.top,bottom:line.bottom,left:line.left,right:line.right})),pathFill:getComputedStyle(path).fill,pathStroke:getComputedStyle(path).stroke,bounds:[button.left,button.top,button.right,button.bottom],dock:[dock.left,dock.right],label:[r.left,r.top,r.right,r.bottom],icon:[sr.top,sr.bottom]};});
   assert.equal(g.text,language==='en'?'Report\ncard':'Žiacka\nknižka');assert.equal(g.lines.length,2,JSON.stringify(g));assert.equal(g.pathFill,'none');assert.equal(g.pathStroke,active?'rgb(255, 255, 255)':'rgb(43, 32, 42)');
   assert(g.lines.every(l=>l.left>=g.bounds[0]-1&&l.right<=g.bounds[2]+1&&l.top>=g.bounds[1]-1&&l.bottom<=g.bounds[3]+1)&&g.icon[0]>=g.bounds[1]-1&&g.icon[1]<=g.label[1]+1&&g.bounds[0]>=g.dock[0]&&g.bounds[2]<=g.dock[1],JSON.stringify(g));
 };
 await assertGradebookDock();
 const paint=()=>page.evaluate(()=>({meta:document.querySelector('meta[name=theme-color]').content,mask:getComputedStyle(document.documentElement,'::after').backgroundColor,canvas:getComputedStyle(document.body).backgroundImage,root:getComputedStyle(document.documentElement).backgroundColor,body:getComputedStyle(document.body).backgroundColor,route:document.documentElement.hasAttribute('data-bellin-passport-chrome')}));
 const overview=await paint();assert.equal(overview.meta,'#e1c9e6');assert.equal(overview.mask,'rgb(225, 201, 230)');assert.match(overview.canvas,/linear-gradient/);
 await page.evaluate(()=>{document.documentElement.dataset.bellinSplash='';window.ChvostikovoTheme.paintChrome();});const splash=await paint();assert.equal(splash.meta,'#773762');assert.equal(splash.mask,'rgb(119, 55, 98)');assert.equal(splash.root,'rgb(119, 55, 98)');assert.equal(splash.body,'rgb(119, 55, 98)');assert.equal(splash.canvas,'none');
 const splashInset=await page.evaluate(()=>{const root=document.documentElement;root.style.setProperty('--bellin-launch-safe-top','59px');window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));const c=getComputedStyle(root,'::after');const out={height:c.height,paint:c.backgroundColor,meta:document.querySelector('meta[name=theme-color]').content};root.style.removeProperty('--bellin-launch-safe-top');return out});assert.deepEqual(splashInset,{height:'59px',paint:'rgb(119, 55, 98)',meta:'#773762'});
 await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:'dark'})));assert.equal((await paint()).meta,'#773762');assert.equal((await paint()).body,'rgb(119, 55, 98)');await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:'light'})));
 await page.evaluate(()=>{delete document.documentElement.dataset.bellinSplash;window.ChvostikovoTheme.paintChrome();});assert.equal((await paint()).meta,'#e1c9e6');
 await page.locator('#bookingDockDogV485').click();await page.locator('#customerPassportPageV500').waitFor();assert.equal((await paint()).mask,'rgb(225, 201, 230)');assert.deepEqual(await paint(),{meta:'#e1c9e6',mask:'rgb(225, 201, 230)',canvas:'none',root:'rgb(225, 201, 230)',body:'rgb(225, 201, 230)',route:true});await assertGradebookDock();
 // The browser fixture cannot reproduce the iOS native status bar: exercise a 59px inset explicitly.
 const safe=await page.evaluate(()=>{const html=document.documentElement,p=document.querySelector('#customerPassportPageV500');html.style.setProperty('--bellin-passport-safe-top','59px');const r=p.querySelector('header').getBoundingClientRect();const result={height:getComputedStyle(html,'::after').height,paint:getComputedStyle(html,'::after').backgroundColor,headerTop:r.top,viewportTop:p.getBoundingClientRect().top};html.style.removeProperty('--bellin-passport-safe-top');return result;});assert.equal(safe.height,'59px');assert.equal(safe.paint,'rgb(225, 201, 230)');assert.ok(safe.headerTop>=59&&safe.viewportTop===0,JSON.stringify(safe));
 const inspectStatus=async(theme)=>{
   await page.evaluate(()=>document.documentElement.style.setProperty('--bellin-passport-safe-top','59px'));
   for(const stage of ['top','sticky','resume']){
     const y=await page.evaluate(stage=>{
       const p=document.getElementById('customerPassportPageV500');
       p.scrollTop=stage==='top'?0:p.scrollHeight;
       if(stage==='resume')window.dispatchEvent(new Event('pageshow'));
       return p.scrollTop;
     },stage);
     await page.waitForTimeout(170);
     const bytes=await page.screenshot(process.env.PASSPORT_SCREENSHOTS?{path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-safe-'+theme+'-'+stage+'.png'}:{});
     const result=await page.evaluate(async data=>{
       const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
       const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
       const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
       const rgb=getComputedStyle(document.documentElement,'::after').backgroundColor.match(/\d+/g).slice(0,3).map(Number);
       return [5,29,55].every(y=>[6,Math.floor(canvas.width/2),canvas.width-6].every(x=>rgb.every((v,i)=>Math.abs(ctx.getImageData(x,y,1,1).data[i]-v)<=1)));
     },bytes.toString('base64'));
     assert(result,theme+' status paint '+stage+' scroll='+y);
     if(stage==='sticky')assert(y>0,'passport actually scrolled');
   }
   await page.evaluate(()=>{document.getElementById('customerPassportPageV500').scrollTop=0;document.documentElement.style.removeProperty('--bellin-passport-safe-top');});
 };
 await inspectStatus('light');
 await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:'dark'})));assert.equal((await paint()).meta,'#131216');assert.equal((await paint()).mask,'rgb(19, 18, 22)');assert.equal((await paint()).body,'rgb(19, 18, 22)');
 await inspectStatus('dark');
 await page.locator('#customerPassportBackV500').click();assert.equal((await paint()).meta,'#131216');assert.equal((await paint()).route,false);
 await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:'light'})));assert.equal((await paint()).meta,'#e1c9e6');
 const inactiveIcon=await grade.locator('svg').evaluate(e=>({fill:getComputedStyle(e).fill,stroke:getComputedStyle(e).stroke}));assert.equal(inactiveIcon.fill,'none');assert.equal(inactiveIcon.stroke,'rgb(43, 32, 42)');
 await page.evaluate(()=>{window.customerPreloadGradebookV585(state.data);window.customerPreloadGradebookV585(state.data);});await page.waitForFunction(()=>window.__gradebookCalls.some(c=>c.action==='get_gradebook_pilot'));
 assert.equal(await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length),1);
 assert.equal(await page.evaluate(()=>window.__gradebookCalls.some(c=>c.action==='mark_gradebook_read')),false);
 await grade.click();await page.locator('.gradebook-loading-v585').waitFor({state:'visible'});await page.evaluate(()=>{window.__releaseGradebookHold();window.__gradebookHold=null;});await page.locator('.gradebook-day-v2 summary').waitFor();assert.equal(await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length),1,'one warm request, consumed by opening');assert.equal(await page.locator('.gradebook-loading-v585').count(),0);assert.equal(await page.locator('#gradebookViewV1').getAttribute('aria-busy'),null);await page.evaluate(()=>window.__gradebookDelay=false);assert.equal(await entryNote.isVisible(),false);assert.equal(await page.evaluate(()=>window.__gradebookCalls.some(c=>c.action==='mark_gradebook_read')),false);assert.equal(await page.locator('.gradebook-overall-v1 .gradebook-count-v1').count(),2);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('.gradebook-day-v2 summary').click();await entryNote.waitFor();await page.locator('#gradebookBadgeV1').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__gradebookCalls.some(c=>c.action==='mark_gradebook_read'&&c.visit_ids[0]===42)),true);assert.equal(await page.locator('#bookingTab').isVisible(),false);assert.equal(await page.locator('#gradebookTab').isVisible(),true);assert.equal(await grade.getAttribute('aria-current'),'page');assert.equal(await grade.locator('xpath=..').locator('button[aria-current=page]').count(),1);await page.locator('.gradebook-count-v1 img').evaluateAll(async imgs=>{if(imgs.length!==2)throw Error('missing approved top mascots');await Promise.all(imgs.map(img=>img.decode()));});const colors=await page.evaluate(()=>[getComputedStyle(document.getElementById('navBooking')).backgroundColor,getComputedStyle(document.getElementById('navGradebook')).backgroundColor]);assert.notEqual(colors[0],colors[1],'only gradebook has selected dock background');assert.equal(await page.locator('#navBooking').getAttribute('aria-current'),null);
 // Opening the passport from the gradebook must not retain its selected dock styling.
 const activeDock=()=>page.locator('.bottom-nav button[aria-current=page]').evaluateAll(buttons=>buttons.map(b=>b.id));
 await page.locator('#bookingDockDogV485').click();await page.locator('#customerPassportPageV500').waitFor();
 assert.deepEqual(await activeDock(),['bookingDockDogV485'],'only passport is current over gradebook');
 await page.locator('#customerPassportBackV500').click();await page.locator('#customerPassportPageV500').waitFor({state:'detached'});
 assert.deepEqual(await activeDock(),['navGradebook'],'return to gradebook restores exactly one selected dock item');
 console.log('PASS gradebook → passport → gradebook current page',engine.name(),width);
 const checkMonth=async panel=>{
   const toolbar=page.locator('#gb-panel-'+panel+' .gradebook-month-tools');
   await toolbar.waitFor();
   assert(await toolbar.evaluate(bar=>{
     const select=bar.querySelector('select'),ctx=document.createElement('canvas').getContext('2d'),css=getComputedStyle(select);
     ctx.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
     const heading=document.createRange();heading.selectNodeContents(document.querySelector('#gradebookViewV1 h1'));
     const compact=getComputedStyle(bar,'::after').content!=='none';
     const text=compact?bar.dataset.shortMonth:select.selectedOptions[0].label;
     return (!compact||text===select.value.slice(5)+'/'+select.value.slice(0,4))&&ctx.measureText(text).width<=select.clientWidth+1&&
       heading.getClientRects().length===1&&heading.getBoundingClientRect().right<=bar.getBoundingClientRect().left+1&&
       [...bar.children].every(c=>c.clientWidth>=44&&c.clientHeight>=44)&&bar.getBoundingClientRect().right<=innerWidth;
   }),'selected month fits next to the heading with two full touch targets');
   if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-book-'+panel+'.png'});
 };
 await checkMonth('entries');
 const headingTracking=await page.locator('#gradebookViewV1 h1').evaluate(e=>{const s=getComputedStyle(e);return parseFloat(s.letterSpacing)/parseFloat(s.fontSize)});assert(Math.abs(headingTracking+.04)<.002,'large heading tracking: '+headingTracking);
 const bookPaint=await paint();assert.equal(bookPaint.meta,overview.meta);assert.equal(bookPaint.mask,overview.mask);assert.equal(bookPaint.canvas,overview.canvas,'gradebook shares the exact overview canvas');
 const navPaint=await page.evaluate(()=>{const home=document.getElementById('navBooking'),book=document.getElementById('navGradebook');const c=e=>getComputedStyle(e);return {homeStroke:c(home.querySelector('svg')).stroke,homeShadow:c(home.querySelector('span:last-child')).textShadow,bookFill:c(book.querySelector('svg')).fill,bookStroke:c(book.querySelector('svg')).stroke,bookBg:c(book).backgroundColor,homeColor:c(home).color};});
 assert.deepEqual(navPaint,{homeStroke:'rgb(43, 32, 42)',homeShadow:'none',bookFill:'none',bookStroke:'rgb(255, 255, 255)',bookBg:'rgb(184, 46, 127)',homeColor:'rgb(43, 32, 42)'});
 await assertGradebookDock(true);
 await page.locator('#gb-tab-subjects').click();await checkMonth('subjects');
 await page.locator('.gradebook-subject-v2 summary').first().click();
 const saved=await page.evaluate(()=>{const box=document.querySelector('#gradebookTab');box.scrollTop=60;return box.scrollTop;});
 await page.locator('#bookingDockSettingsV485').click();await page.locator('#bookingDockMenuV485[open]').waitFor();
 assert.equal(await page.evaluate(()=>state.activeTab),'gradebook');
 await page.keyboard.press('Escape');await page.locator('#bookingDockMenuV485').waitFor({state:'hidden'});
 assert(await page.locator('#gb-panel-subjects details[open]').first().isVisible());
 assert.equal(await page.locator('#gradebookTab').evaluate(e=>e.scrollTop),saved);
 await page.locator('#gb-tab-entries').click();
 const after=await nav.boundingBox();assert.ok(Math.abs(before.y-after.y)<2&&Math.abs(before.height-after.height)<2);assert.equal(await page.evaluate(()=>window.__gradebookCalls[0].dog_id),1);
 await page.locator('#gb-tab-report').click();await page.locator('#gb-panel-report .gradebook-report-result-v2').first().waitFor();const cardHeadingTracking=await page.locator('#gb-panel-report h2').first().evaluate(e=>{const s=getComputedStyle(e);return parseFloat(s.letterSpacing)/parseFloat(s.fontSize)});assert(Math.abs(cardHeadingTracking+.03)<.002,'small heading tracking: '+cardHeadingTracking);await page.locator('#navBooking').click();await publishedNote.waitFor({state:'visible'});const overviewDarkDividerV635=await page.locator('#bellaOverviewGradeV589 .overview-care-mark').first().evaluate(e=>{const h=document.documentElement,previous=h.dataset.customerTheme;h.dataset.customerTheme='light';const light=getComputedStyle(e).borderBottomColor;h.dataset.customerTheme='dark';const dark=getComputedStyle(e).borderBottomColor;const width=getComputedStyle(e).borderBottomWidth;if(previous===undefined)delete h.dataset.customerTheme;else h.dataset.customerTheme=previous;return {light,dark,width};});assert.equal(overviewDarkDividerV635.dark,'rgba(255, 255, 255, 0.22)');assert.notEqual(overviewDarkDividerV635.light,overviewDarkDividerV635.dark);assert.equal(overviewDarkDividerV635.width,'1px');assert.equal(await publishedNote.count(),1,'one latest published note in overview');assert.equal(await page.locator('#gradebookTab').isVisible(),false);assert.equal(await page.locator('#gradebookViewV1').innerText(),'');await assertGradebookDock();
 // Resume and an identical authenticated live resync must not discard the verified warm result.
 const beforeWarmSync=await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length);
 await page.evaluate(async()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
   document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));
   customerPendingScopes.add('all');await flushCustomerSync();
 });
 assert.equal(await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length),beforeWarmSync);
 // Reopen a resolved, authorized snapshot while the fixture's server is slow.
 const warmReopen=await page.evaluate(()=>{
   window.__gradebookHold=new Promise(resolve=>window.__releaseGradebookHold=resolve);
   const started=performance.now(),reads=window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length;
   document.getElementById('navGradebook').click();
   return {ms:performance.now()-started,reads,ready:!!document.querySelector('#gb-panel-entries .gradebook-day-v2'),skeleton:!!document.querySelector('.gradebook-loading-v585')};
 });
 assert.ok(warmReopen.ready&&!warmReopen.skeleton,JSON.stringify(warmReopen));
 assert.equal(await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length),warmReopen.reads,'ready reopen does not re-read');
 console.log('PERF ready gradebook repeat',engine.name(),width,warmReopen);
 await page.evaluate(()=>{window.__releaseGradebookHold();window.__gradebookHold=null;});
 await page.locator('#navBooking').click();
 // Error test explicitly introduces a new authoritative data generation.
 await page.evaluate(()=>{window.__gradebookFail=true;state.data={...state.data};});await grade.click();await page.getByText('Žiacku knižku sa nepodarilo načítať.',{exact:true}).waitFor();await page.evaluate(()=>window.__gradebookFail=false);await page.getByRole('button',{name:'Skúsiť znova'}).click();await page.locator('.gradebook-day-v2 summary').click();await entryNote.waitFor();await page.locator('#navBooking').click();
 // A new bootstrap snapshot, dog change and account change must invalidate the unused warm payload.
 await page.evaluate(()=>{window.__gradebookDelay=true;state.data={...state.data};window.customerPreloadGradebookV585(state.data);});
 await page.waitForFunction(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length>=4);
 const staleWarmCount=await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length);
 await page.evaluate(()=>{state.data={...state.data,gradebook_badge:3};});await grade.click();await page.waitForFunction(n=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length>n,staleWarmCount);await page.evaluate(()=>{state.selectedDogId=2;renderDog();});await page.waitForTimeout(500);
 assert.equal(await grade.isVisible(),false);assert.equal(await page.locator('#gradebookViewV1').innerText(),'');assert.equal(await page.locator('#gradebookTab').isVisible(),false);assert.equal(await page.locator('#bellaOverviewGradeV589').count(),0,'other dog cannot retain previous published overview entry');
 await page.evaluate(()=>{state.selectedDogId=1;state.data.gradebook_pilot=true;renderDog();});await grade.waitFor();await grade.click();await page.locator('.gradebook-day-v2 summary').waitFor();assert.equal(await entryNote.isVisible(),false);assert.equal(await page.locator('.gradebook-overall-v1 .gradebook-count-v1').count(),2);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('.gradebook-day-v2 summary').click();await entryNote.waitFor();await page.evaluate(()=>{state.data.gradebook_pilot=false;renderDog();});assert.equal(await grade.isVisible(),false);assert.equal(await page.locator('#gradebookViewV1').innerText(),'');

 await page.evaluate(id=>{state.data.gradebook_pilot=true;state.data.gradebook_badge=2;state.data.notifications=[{id:77,notification_type:'gradebook_entry',entity_id:42,read_at:null,created_at:'2026-12-24T10:00:00Z'}];history.replaceState(null,'','/?open=gradebook&visit=42&recipient='+id);renderDog();window.dispatchEvent(new Event('pageshow'));},preview);
 await page.locator('.gradebook-day-v2[open] summary').waitFor();await entryNote.waitFor();assert.equal(await page.evaluate(()=>location.search),'');await page.locator('#navBooking').click();
 await page.evaluate(()=>{history.replaceState(null,'','/?open=gradebook&visit=42&recipient=other-account');window.dispatchEvent(new Event('pageshow'));});await page.waitForTimeout(100);assert.equal(await page.locator('#gradebookTab').isVisible(),false);assert.equal(await page.evaluate(()=>location.search),'');

 await publishedNote.waitFor({state:'visible'});const overviewDivider=await page.locator('#bellaOverviewGradeV589 .overview-care-mark').first().evaluate(e=>{const h=document.documentElement,previous=h.dataset.customerTheme;h.dataset.customerTheme='light';const light=getComputedStyle(e).borderBottomColor;h.dataset.customerTheme='dark';const dark=getComputedStyle(e).borderBottomColor;const width=getComputedStyle(e).borderBottomWidth;if(previous===undefined)delete h.dataset.customerTheme;else h.dataset.customerTheme=previous;return {light,dark,width};});assert.equal(overviewDivider.dark,'rgba(255, 255, 255, 0.22)');assert.notEqual(overviewDivider.light,overviewDivider.dark);assert.equal(overviewDivider.width,'1px');
 const priorEmptyRead=await page.evaluate(()=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length);await page.evaluate(()=>{window.__gradebookEmpty=true;state.data={...state.data};renderAll();window.customerPreloadGradebookV585(state.data);});await page.waitForFunction(n=>window.__gradebookCalls.filter(c=>c.action==='get_gradebook_pilot').length>n,priorEmptyRead);await page.locator('#bellaOverviewGradeV589').waitFor({state:'detached'});assert.equal(await grade.isVisible(),true,'empty overview must not remove the gradebook navigation');
 await page.evaluate(()=>document.querySelector('#customerLocaleInMenuV409 button[data-customer-locale="en"]')?.click());await page.waitForFunction(()=>document.querySelector('#navGradebook .gradebook-dock-label')?.textContent==='Report\ncard');await assertGradebookDock(false,'en');
 await page.evaluate(()=>document.querySelector('#customerLocaleInMenuV409 button[data-customer-locale="sk"]')?.click());await page.waitForFunction(()=>document.querySelector('#navGradebook .gradebook-dock-label')?.textContent==='Žiacka\nknižka');await assertGradebookDock();
 // A fresh data read may trigger token renewal. Drop its old-scope response and make one fresh read.
 const readCount=()=>page.evaluate(()=>window.__gradebookActiveReads||0);
 // Invalidate and dispatch the actual dock handler in the same task. Otherwise an
 // asynchronous overview prefetch can legitimately finish before Playwright's
 // actionability wait, making this a ready-cache hit instead of a renewal test.
 assert.equal(await grade.isVisible(),true);let beforeRead=await readCount();await page.evaluate(()=>{window.__gradebookEmpty=false;window.__gradebookRotate=1;state.data={...state.data};document.getElementById('navGradebook').click();});
 await page.locator('.gradebook-day-v2 summary').waitFor();assert.equal(await readCount(),beforeRead+2,'exactly one same-owner reauthorized read');assert.equal(await page.locator('.gradebook-loading-v585').count(),0);
 await page.locator('#navBooking').click();
 assert.equal(await grade.isVisible(),true);beforeRead=await readCount();await page.evaluate(()=>{window.__gradebookRotate=2;state.data={...state.data};document.getElementById('navGradebook').click();});
 await page.getByText('Žiacku knižku sa nepodarilo načítať.',{exact:true}).waitFor();assert.equal(await readCount(),beforeRead+2,'second rotation is bounded and offers retry');assert.equal(await page.locator('.gradebook-loading-v585').count(),0);
 await page.getByRole('button',{name:'Skúsiť znova'}).click();await page.locator('.gradebook-day-v2 summary').waitFor();
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS actual PWA pilot nav and content, gated scope, mobile geometry, retry, tab switch, JWT rotation and stale response disposal',engine.name(),width);await context.close();
 }
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
