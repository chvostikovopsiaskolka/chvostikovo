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
 for(const dogs of [2])for(const width of ((process.env.PREVENTION_LAYOUT_ONLY||process.env.PREVENTION_PHOTO_ONLY)?[320,390]:[320,360,390,430]))for(const theme of (process.env.PREVENTION_THEME?[process.env.PREVENTION_THEME]:["light","dark"])){
 const context=await browser.newContext({viewport:{width,height:844},colorScheme:theme,hasTouch:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[];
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
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.__assignedRun=window.runCustomerOnboardingV75;window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);


 const open=async()=>{await page.locator('#bookingDockDogV485').click();await page.locator('.bella-passport-sections button[aria-controls=customerPassportVaccinesV501]').click();};
 page.setDefaultTimeout(7500);
 const close=()=>page.locator('#customerPassportBackV500').click();
 const field=page.getByLabel('Číslo čipu',{exact:true});
 const scanLabel=page.locator('label[for="passportChipStickerFile"]');
 const scanInput=page.locator('#passportChipStickerFile');
 const count=()=>page.evaluate(()=>window.__extrasCalls.length);
 await page.evaluate(()=>{
   window.__extrasCalls=[];window.__extrasMode='denied';window.__extrasData={chip_number:null, prevention:[],writes_enabled:true};
   state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;
   const orig=window.fetch;
   window.fetch=async (url, opts={})=>{
     const action=opts.body&&typeof opts.body==='string'&&JSON.parse(opts.body);
     if(!action&&String(url)===API&&opts.method==='GET'){
       if(window.__temperamentMode==='error')return new Response('{"error":"fixture missing"}',{status:500});
       const latest={...state.data,dogs:state.data.dogs.map(d=>({...d}))};
       if(window.__temperamentMode==='missing')delete latest.dogs[0].temperament;
       else if(Object.hasOwn(window,'__freshTemperament'))latest.dogs[0].temperament=window.__freshTemperament;
       return new Response(JSON.stringify(latest),{status:200});
     }
     if(action?.action==='save_profile'||action?.action==='save_dog'){
       window.__profileCalls??=[];window.__profileCalls.push(action);
       if(window.__holdProfileSave)await new Promise(resolve=>window.__releaseProfileSave=resolve);
       return new Response(JSON.stringify({data:action}),{status:200});
     }
     if(!action||!/(passport_extras|passport_chip|passport_prevention)_pilot|passport_prevention_v2_pilot|passport_prevention_photo_v2/.test(action.action))return orig(url,opts);
     window.__extrasCalls.push({action,token:opts.headers.Authorization});
     if(window.__extrasHold&&action.action==='get_passport_extras_pilot')await window.__extrasHold;
     if(window.__extrasMode==='denied')return new Response('{"error":"unavailable"}',{status:403});
     if(action.action==='save_passport_chip_pilot')window.__extrasData.chip_number=action.chip_number;
     if(action.action==='save_passport_prevention_pilot')window.__extrasData.prevention=[action];
     if(action.action==='get_passport_prevention_photo_v2'){if(window.__photoHold)await new Promise(resolve=>window.__releasePhoto=resolve);return new Response(JSON.stringify({data:{image_data:window.__photoFail?null:action.entry_id.endsWith('0003')?window.__historyPhoto:window.__preventionPhoto||null}}),{status:200});}
     if(action.action==='save_passport_prevention_v2_pilot'){
       if(window.__preventionFail)return new Response('{"error":"fixture fail"}',{status:503});
       if(action.image_data)window.__preventionPhoto=action.image_data;
       window.__extrasData.prevention=[...window.__extrasData.prevention.filter(r=>r.entry_id!==action.entry_id),{entry_id:action.entry_id,kind:action.kind,status:'done',treatment_on:action.treatment_on,next_reminder:action.next_reminder,has_photo:action.photo_mode==='remove'?false:!!window.__preventionPhoto,version:'1870000000:1'}];
     }
     return new Response(JSON.stringify({data:window.__extrasData}),{status:200});
   };
 });

 // Ordinary account remains denied; synthetic Bellin fixture authorizes V2 explicitly.
 assert.equal(await page.evaluate(()=>window.customerBellinBookingPreview()),false);
 await page.evaluate(id=>{state.session.user.id=id;renderAll();},preview);
 await page.waitForFunction(()=>window.customerBellinBookingPreview(),{timeout:8000});
 await page.evaluate(layoutOnly=>{window.__preventionLayoutOnly=layoutOnly;
  window.__calendarTestNowV442='2026-12-26T14:00:00+01:00';window.__extrasMode='available';
  window.__extrasData={chip_number:null,writes_enabled:true,prevention_v2_enabled:true,prevention_v2_writes_enabled:true,prevention:[{entry_id:'00000000-0000-4000-8000-000000000001',kind:'deworming',status:'done',treatment_on:'2026-12-12',next_reminder:'2027-01-12',has_photo:false,version:'1797000000:1'},{entry_id:'00000000-0000-4000-8000-000000000002',kind:'deworming',status:'planned',treatment_on:'2027-02-01',remind_on:'2027-01-31',version:'1797000000:0'},{entry_id:'00000000-0000-4000-8000-000000000003',kind:'deworming',status:'done',treatment_on:'2026-10-12',next_reminder:'2026-12-12',has_photo:true,version:'1787000000:1'}]};if(window.__preventionLayoutOnly)window.__extrasData.prevention.push({entry_id:'00000000-0000-4000-8000-000000000004',kind:'external_parasites',status:'done',treatment_on:'2026-12-11',next_reminder:'2027-01-11',has_photo:false,version:'1797000000:1'});state.data={...state.data};
 },!!(process.env.PREVENTION_LAYOUT_ONLY||process.env.PREVENTION_PHOTO_ONLY));
 await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=280;canvas.height=200;const c=canvas.getContext('2d');c.fillStyle='#eee3df';c.fillRect(0,0,280,200);c.fillStyle='#fff';c.fillRect(22,20,236,160);c.fillStyle='#9c4a78';c.fillRect(22,20,236,35);c.fillStyle='#fff';c.font='bold 14px sans-serif';c.fillText('UKÁŽKOVÁ FOTOGRAFIA',35,42);c.fillStyle='#56384f';c.font='bold 18px sans-serif';c.fillText('Záznam o ošetrení',35,87);c.font='14px sans-serif';c.fillText('Testovacie údaje',35,115);c.fillStyle='#bba1b1';c.fillRect(35,137,180,4);c.fillRect(35,150,130,4);window.__historyPhoto=canvas.toDataURL('image/jpeg',.9);}); if(process.env.PREVENTION_PHOTO_ONLY)await page.evaluate(()=>{window.__preventionPhoto=window.__historyPhoto;for(const row of window.__extrasData.prevention)if(row.entry_id.endsWith('0001')||row.entry_id.endsWith('0004'))row.has_photo=true;});await open();const deworm=page.locator('[data-prevention-edit=deworming]');await deworm.waitFor();await deworm.click();const modal=page.locator('#passportPreventionDialog[open]');await modal.waitFor();assert.equal(await modal.locator('.prevention-v2-summary strong').first().textContent(),'12. 12. 2026');assert.equal(await modal.locator('.prevention-v2-summary strong').nth(1).textContent(),'12. 1. 2027');assert.equal(await modal.locator('.prevention-v2-summary progress').count(),1);assert.equal(await modal.locator('[data-passport-prevention-extras]').isVisible(),false);assert.equal(await modal.getByRole('button',{name:'Upraviť',exact:true}).isVisible(),true);assert.equal(await modal.getByText('Staršie a plánované záznamy').isVisible(),true);

 const checkDateCenter=async()=>{const m=await modal.locator('.prevention-v2-summary').evaluate(e=>{const [a,b]=[...e.querySelectorAll(':scope>.prevention-v2-pair:nth-child(-n+2)>strong')].map(n=>n.getBoundingClientRect());const r=e.getBoundingClientRect();return {delta:Math.abs(a.x+a.width/2-b.x-b.width/2),right:Math.max(a.right,b.right),cardRight:r.right,scroll:e.scrollWidth,width:r.width};});assert(m.delta<=1&&m.right<=m.cardRight&&m.scroll<=m.width+2,JSON.stringify(m));return m;};await checkDateCenter();
 if(process.env.PREVENTION_LAYOUT_ONLY){await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});await page.locator('[data-prevention-edit=external_parasites]').click();await modal.waitFor();const external=await checkDateCenter();assert.equal(await modal.locator('.prevention-v2-summary strong').first().textContent(),'11. 12. 2026');console.log('PASS date center both prevention types',width,theme,JSON.stringify(external));await context.close();continue;}
 if(process.env.PREVENTION_PHOTO_ONLY){
  const load=modal.locator('.prevention-v2-summary-actions .prevention-v2-photo-load'),edit=modal.locator('.prevention-v2-summary-actions [data-prevention-edit-record]');const hold=async fail=>page.evaluate(f=>{window.__photoHold=true;window.__photoFail=f;delete window.__releasePhoto;},fail),release=async()=>{await page.waitForFunction(()=>typeof window.__releasePhoto==='function');await page.evaluate(()=>{window.__photoHold=false;window.__releasePhoto();delete window.__releasePhoto;});};
  for(const kind of ['deworming','external_parasites']){
   if(kind==='external_parasites'){await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});await page.locator('[data-prevention-edit=external_parasites]').click();await modal.waitFor();}
   assert(await load.evaluate(e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect(),other=e.nextElementSibling.getBoundingClientRect();return s.backgroundColor==='rgba(0, 0, 0, 0)'&&b.height>=44&&Math.abs(b.width-other.width)<=1;}));
   await hold(true);await load.click();await load.locator('.prevention-photo-spinner').waitFor();assert(await load.isDisabled());assert.equal(await load.getAttribute('aria-busy'),'true');assert(await load.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.firstElementChild.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<=1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<=1}));assert.equal(await modal.locator('.prevention-v2-summary-photo .prevention-v2-status:not(.design-sr-only)').count(),0);await release();await modal.locator('.prevention-v2-summary-photo .prevention-v2-status:not(.design-sr-only)').waitFor();assert(!await load.isDisabled());
   await hold(false);await load.click();await load.locator('.prevention-photo-spinner').waitFor();await release();await modal.locator('.prevention-v2-summary-photo img').waitFor();assert.equal(await load.count(),0);
   await hold(false);await edit.click();const slot=modal.locator('.proof-choice[data-photo-loading]');await slot.waitFor();assert(await slot.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector('.prevention-photo-spinner').getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<=1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<=1}));await release();await modal.locator('.proof-choice img:not([hidden])').waitFor();assert.equal(await modal.getByText('Fotografia je pripravená.').count(),0);const x=modal.getByLabel('Odstrániť fotografiu');assert(await x.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector('svg').getBoundingClientRect(),color=getComputedStyle(e).color;return a.width>=44&&a.height>=44&&Math.abs(a.x+a.width/2-b.x-b.width/2)<=1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<=1&&color!=='rgb(173, 34, 61)';}));await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});await page.locator('[data-prevention-edit='+kind+']').click();await modal.waitFor();await hold(false);await edit.click();await slot.waitFor();await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});await release();await page.locator('[data-prevention-edit='+kind+']').click();await modal.waitFor();assert.equal(await modal.locator('.proof-choice[data-photo-loading]').count(),0);await checkDateCenter();
  }
  assert.equal(await page.evaluate(()=>window.__extrasCalls.filter(x=>x.action.action==='save_passport_prevention_v2_pilot').length),0);console.log('PASS prevention photo pending/error/retry/cancel both types',width,theme,engine.name());await context.close();continue;
 }
 const dateFits=el=>{const box=x=>x.getBoundingClientRect(),r=box(el),l=box(el.labels[0]),parent=box(el.closest('.prevention-v2-native-date')),sheet=box(el.closest('dialog'));const ok=el.getAttribute('type')==='date'&&r.left>=l.left-1&&r.right<=l.right+1&&r.width<=l.width+1&&r.left>=parent.left-1&&r.right<=parent.right+1&&r.right<=sheet.right-1&&r.left>=sheet.left+1&&r.height>=44&&el.closest('dialog').scrollWidth<=sheet.width+2;if(!ok)throw Error(JSON.stringify({type:el.type,attributeType:el.getAttribute("type"),r,l,parent,sheet,scroll:el.closest('dialog').scrollWidth}));return ok;};
 const shot=async label=>{if(process.env.PASSPORT_SCREENSHOTS)await page.screenshot({path:process.env.PASSPORT_SCREENSHOTS+'/'+engine.name()+'-'+width+'-'+theme+'-'+label+'.png'});};
 await shot('prevention-v2-view');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.customerTheme),theme);
 if(theme==='dark'){
   const colors=await modal.evaluate(e=>{const style=n=>getComputedStyle(n),summary=e.querySelector('.prevention-v2-summary'),button=e.querySelector('.prevention-v2-header-edit');return {modal:style(e).backgroundColor,body:style(e.querySelector('.prevention-v2-body')).backgroundColor,summary:style(summary).backgroundColor,ink:style(e).color,button:style(button).backgroundColor,buttonText:style(button).color};});
   assert.deepEqual(colors,{modal:'rgb(68, 65, 74)',body:'rgba(0, 0, 0, 0)',summary:'rgb(48, 46, 53)',ink:'rgb(246, 244, 247)',button:'rgba(0, 0, 0, 0)',buttonText:'rgb(255, 180, 121)'});
 }
 assert.equal(await modal.locator('header .prevention-v2-header-edit').isVisible(),true);assert.equal(await modal.locator('header .prevention-v2-header-edit').textContent(),'+ Pridať ošetrenie');assert.equal(await modal.locator('.prevention-v2-summary').getByRole('button',{name:'Upraviť',exact:true}).count(),1);assert(await modal.locator('.prevention-v2-summary-due').evaluate(e=>{const [label,value]=e.children,a=label.getBoundingClientRect(),b=value.getBoundingClientRect(),s=getComputedStyle(label);return e.previousElementSibling.tagName==='PROGRESS'&&e.nextElementSibling.classList.contains('prevention-v2-summary-actions')&&a.right<=b.left+1&&parseFloat(s.fontSize)<=12&&parseFloat(s.fontWeight)>=700;}));assert(await modal.locator('.prevention-v2-summary-actions').evaluate(e=>{const edit=e.querySelector('[data-prevention-edit-record]'),photo=[...e.querySelectorAll('button')].find(x=>x!==edit),b=edit.getBoundingClientRect(),p=e.getBoundingClientRect();if(!photo)return b.height>=44&&Math.abs(b.right-p.right)<=2;const a=photo.getBoundingClientRect();return a.right<=b.left+1&&a.left>=p.left&&b.right<=p.right+1&&a.height>=44&&b.height>=44&&Math.abs((a.top+a.height/2)-(b.top+b.height/2))<=2;}));assert.equal(await modal.locator('.prevention-v2-body').getByRole('button',{name:'Pridať nový záznam',exact:true}).count(),0);
 const header=await modal.locator('header').evaluate(el=>{const [title,edit,close]=[...el.children].map(c=>c.getBoundingClientRect());return {fit:title.right<=edit.left+1&&edit.right<=close.left+1,edit:edit.width,close:close.width,closeCss:getComputedStyle(el.lastElementChild).borderWidth};});assert(header.fit&&header.edit>=44&&header.close>=44&&header.closeCss==='0px',JSON.stringify(header));
 await modal.locator('header .prevention-v2-header-edit').click();assert.equal(await modal.locator('#passportPreventionDateV2').inputValue(),'2026-12-26','new action opens a fresh record, not the current one');assert(await modal.locator('#passportPreventionDateV2').evaluate(dateFits),'deworming treatment date fits sheet');await modal.getByRole('button',{name:'Pokračovať'}).click();await modal.locator('.prevention-v2-body select').selectOption('manual');assert(await modal.locator('#passportPreventionReminderV2').evaluate(dateFits),'deworming reminder date fits sheet');assert.equal(await modal.locator('header .prevention-v2-header-edit').isVisible(),false);assert.equal(await page.evaluate(()=>window.__extrasCalls.filter(x=>x.action.action==='save_passport_prevention_v2_pilot').length),0);await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});await deworm.click();await modal.waitFor();assert.equal(await modal.locator('.prevention-v2-summary strong').first().textContent(),'12. 12. 2026');
 assert.equal(await modal.locator('.prevention-v2-history-record').first().isVisible(),false);assert.equal(await page.evaluate(()=>window.__extrasCalls.filter(x=>x.action.action==='get_passport_prevention_photo_v2').length),0);
 await modal.locator('.prevention-v2-history>summary').click();
 const dates=await modal.locator('.prevention-v2-history-record>summary strong').allTextContents();assert.deepEqual(dates,['1. 2. 2027','12. 10. 2026']);
 await modal.locator('.prevention-v2-history-record').last().locator('summary').click();
 await modal.locator('.prevention-v2-history-record img').waitFor();
 assert.equal(await page.evaluate(()=>window.__extrasCalls.filter(x=>x.action.action==='get_passport_prevention_photo_v2').length),1);
 await shot('prevention-v2-history');
 const oldRecord=modal.locator('.prevention-v2-history-record').last();
 await oldRecord.locator('img').tap();
 const viewer=modal.locator('.bellin-proof-viewer[open]');await viewer.waitFor();const proofGeometry=await viewer.evaluate(e=>{const box=e.getBoundingClientRect(),img=e.querySelector('img'),x=e.querySelector('button').getBoundingClientRect();return {fit:box.left>=-1&&box.right<=innerWidth+1&&box.top>=-1&&box.bottom<=innerHeight+1,contain:getComputedStyle(img).objectFit,xVisible:x.right<=innerWidth+1&&x.top>=0&&x.height>=44};});assert(proofGeometry.fit&&proofGeometry.contain==='contain'&&proofGeometry.xVisible,JSON.stringify(proofGeometry));await viewer.getByRole('button',{name:'Zavrieť'}).tap();
 assert.match(await oldRecord.innerText(),/Dátum ošetrenia.*12\. 10\. 2026/s);assert.match(await oldRecord.innerText(),/Pripomienka/);const editRecord=oldRecord.locator('[data-prevention-edit-record]');
 assert.equal(await editRecord.getAttribute('data-prevention-edit-record'),'00000000-0000-4000-8000-000000000003');
 await editRecord.tap();
 assert.equal(await modal.locator('#passportPreventionDateV2').inputValue(),'2026-10-12');
 await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});
 await page.locator('[data-prevention-edit=external_parasites]').click();await modal.waitFor();assert.equal(await modal.locator('#passportPreventionDateV2').isVisible(),true);await modal.locator('#passportPreventionDateV2').fill('2026-12-20');assert(await modal.locator('#passportPreventionDateV2').evaluate(dateFits),'treatment date fits label');
 if(theme==='dark')assert.deepEqual(await modal.locator('#passportPreventionDateV2').evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).color,getComputedStyle(el.labels[0]).color]),['rgb(48, 46, 53)','rgb(246, 244, 247)','rgb(246, 244, 247)'],'date and label remain legible on a dark surface');
 const pair=modal.locator('.passport-photo-choices');
 const nextCta=modal.getByRole('button',{name:'Pokračovať'});const cta=await nextCta.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),m=e.closest('dialog').getBoundingClientRect();return {width:r.width,height:r.height,border:s.borderTopWidth,shadow:s.boxShadow,fit:r.left>=m.left&&r.right<=m.right};});assert(cta.width>=152&&cta.height>=44&&cta.border==='0px'&&cta.shadow!=='none'&&cta.fit,JSON.stringify(cta));

 assert(await pair.evaluate(e=>{const [a,b]=Array.from(e.children,x=>x.getBoundingClientRect());const info=e.previousElementSibling;return a.right<=b.left&&a.height>=44&&a.height<=68&&Math.abs(a.height-b.height)<1&&Math.abs(a.top-b.top)<1&&info.textContent==='Fotografia nie je povinná.'&&info.getBoundingClientRect().bottom<=a.top+1;}));
 await page.evaluate(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{throw new DOMException('Denied','NotAllowedError')}}}));
 await pair.getByText('Odfotiť záznam').tap();
 await modal.getByText(/Kamera nie je dostupná/).waitFor();
 await page.evaluate(()=>{state.data=structuredClone(state.data);renderAll();document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 assert.equal(await modal.locator('#passportPreventionDateV2').inputValue(),'2026-12-20');
 assert(await modal.evaluate(e=>e.open&&e.matches(':modal')));
 await shot('prevention-v2-picker');const png=await page.evaluate(async()=>{const image=new Image();image.src=window.__historyPhoto;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);return canvas.toDataURL('image/png').split(',')[1]});
 await modal.locator('#passportPreventionPhotoV2').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await modal.locator('.proof-choice img:not([hidden])').waitFor();assert.match(await modal.locator('.proof-choice img').getAttribute('src'),/^data:image\/jpeg;base64,/);await shot('prevention-v2-step1');await modal.getByLabel('Odstrániť fotografiu').click();assert.equal(await modal.locator('.proof-choice img').isVisible(),false);await modal.locator('#passportPreventionPhotoV2').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await modal.locator('.proof-choice img:not([hidden])').waitFor();await modal.getByRole('button',{name:'Pokračovať'}).click();await modal.locator('#passportPreventionReminderV2').waitFor({state:'attached'});await modal.locator('.prevention-v2-body select').selectOption('manual');await modal.locator('#passportPreventionReminderV2').fill('2027-02-01');assert(await modal.locator('#passportPreventionReminderV2').evaluate(dateFits),'reminder date fits label');if(theme==='dark'){assert.deepEqual(await modal.getByRole('button',{name:'Uložiť záznam'}).evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]),['rgb(249, 115, 22)','rgb(255, 255, 255)']);}await shot('prevention-v2-step2');
 await page.evaluate(()=>window.__preventionFail=true);await modal.getByRole('button',{name:'Uložiť záznam'}).click();await modal.locator('.prevention-v2-status').getByText(/nepodarilo/).waitFor();await page.evaluate(()=>window.__preventionFail=false);await modal.getByRole('button',{name:'Uložiť záznam'}).click();await modal.locator('.prevention-v2-summary').waitFor();await checkDateCenter();
 const saves=await page.evaluate(()=>window.__extrasCalls.map(c=>c.action).filter(a=>a.action==='save_passport_prevention_v2_pilot'));assert.equal(saves.length,2);assert.equal(saves[0].operation_id,saves[1].operation_id);assert.equal(saves[0].entry_id,saves[1].entry_id);assert.equal(saves[0].next_reminder,'2027-02-01');assert.match(saves[0].image_data,/^data:image\/jpeg;base64,/);assert.equal(saves[0].photo_mode,'replace');assert.equal(saves[0].dog_id,1);assert.equal(await modal.locator('.prevention-v2-summary strong').nth(1).textContent(),'1. 2. 2027');assert.equal(await modal.locator('.prevention-v2-history').count(),0);assert(await modal.locator('.prevention-v2-summary-actions').evaluate(e=>{const edit=e.querySelector('[data-prevention-edit-record]'),photo=[...e.querySelectorAll('button')].find(x=>x!==edit);if(!photo||!edit)return false;const a=photo.getBoundingClientRect(),b=edit.getBoundingClientRect(),p=e.getBoundingClientRect();return a.height>=44&&b.height>=44&&Math.abs(a.left-p.left)<=2&&Math.abs(b.right-p.right)<=2&&a.right<=b.left+1&&Math.abs((a.top+a.height/2)-(b.top+b.height/2))<=2;}));await modal.locator('.prevention-v2-summary').getByRole('button',{name:'Zobraziť fotku'}).click();await modal.locator('.prevention-v2-summary .prevention-v2-photo').waitFor();assert.match(await modal.locator('.prevention-v2-photo').getAttribute('src'),/^data:image\/jpeg;base64,/);await shot('prevention-v2-saved');await modal.locator('.prevention-v2-summary').getByRole('button',{name:'Upraviť',exact:true}).click();await modal.locator('.proof-choice img:not([hidden])').waitFor();assert.equal(await modal.locator('header .prevention-v2-header-edit').isVisible(),false);assert.equal(await modal.getByLabel('Odstrániť fotografiu').isVisible(),true);
 const geometry=await modal.evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,x:r.left,right:r.right,viewport:innerWidth,scroll:e.scrollWidth};});assert(geometry.x>=-1&&geometry.right<=geometry.viewport+1&&geometry.scroll<=geometry.w+2,JSON.stringify(geometry));
 if(width===390&&theme==='light'){
 await modal.getByLabel('Zavrieť').click();await modal.waitFor({state:'hidden'});await close();
 await page.evaluate(()=>{state.data.vaccinations.find(v=>v.dog_id===1&&v.vaccination_type==='rabies').valid_until='2026-12-27';renderAll();});
 await open();
 await page.evaluate(()=>{
  saveSession({...state.session,refresh_token:'fixture-refresh'},false);
  const old=api;
  window.__testReads=0;
  api=(p,...args)=>{
    if(p?.action!=='get_passport_vaccine')return old(p,...args);
    window.__testReads++;
    return Promise.resolve({data:{writes_enabled:true,proof_url:null,pending_until:null}});
  };
  authFetch=async()=>({...state.session,access_token:'fixture-rotated',refresh_token:'fixture-renewed'});
  startCustomerLive=()=>{};
 });
 const vaccineButton=page.locator('#passportVaccine-rabies button').first();
 await vaccineButton.tap();
 const vaccineDialog=page.locator('#passportVaccineDialogV503');
 const oldFile=await vaccineDialog.locator('input[type=file]').elementHandle();
 await vaccineDialog.locator('.proof-camera').waitFor();
 await vaccineDialog.locator('input[type=file]').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await vaccineDialog.locator('[data-upload-slider]').waitFor();
 await page.evaluate(async()=>{
   await refreshSession();
   state.data=structuredClone(state.data);renderAll();
   document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
   renderAll();
 });
 await page.waitForFunction(()=>document.querySelector('#passportVaccineDialogV503 [data-upload-slider]')?.matches(':enabled'));
 assert(await oldFile.evaluate(el=>el.isConnected&&el.files.length===1&&el.closest('dialog').open));
 assert(await page.evaluate(()=>window.__testReads>=2));
 await vaccineDialog.locator('header button').tap();
 await vaccineDialog.waitFor({state:'detached'});
 assert(await vaccineButton.evaluate(el=>document.activeElement===el),'touch restore targets the control, not the grid');
 await vaccineButton.tap();await vaccineDialog.waitFor();
 await page.evaluate(()=>{state.session={...state.session,access_token:'fixture-unverified'};renderAll()});
 await vaccineDialog.waitFor({state:'detached'});
 console.log('PASS authorized rotation retains selected draft; unverified replacement closes it');
 }
 assert.deepEqual(errors,[]);await context.close();console.log('PASS actual Bellin prevention V2, read-only view, two steps, PNG to JPEG, failure retry same operation, private photo, legacy planned',engine.name(),width,theme);
 } }finally{await browser?.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
