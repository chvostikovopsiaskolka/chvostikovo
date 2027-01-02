const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const packed=process.env.PACKED_CHROMIUM?require(process.env.PACKED_CHROMIUM):null;if(packed)packed.setGraphicsMode=false;
(async()=>{
 let browser;
 try{for(const count of [1,2])for(const width of [320,360,390,430,844,1280])for(const modern of count===1&&width===390?[false,true]:[false]){
  browser=await engine.launch(engine===webkit?{headless:true}:{executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:packed?[...packed.args.filter(x=>!x.includes('in-process-gpu')),'--disable-gpu']:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width,height:width===844?390:844},serviceWorkers:'block',hasTouch:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);if(url.hostname==='guide.fixture'&&fs.existsSync(f))await route.fulfill({body:modern&&url.pathname==='/customer-design.js'?fs.readFileSync(f,'utf8').replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+createHash('sha256').update('synthetic-browser').digest('hex')+"'"):fs.readFileSync(f),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':'text/html'});else await route.fulfill({body:'[]',contentType:'application/json'});});
  await page.addInitScript(()=>{sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.WebSocket=class{constructor(){throw Error('disabled fixture network')}};window.fetch=async(url,opts={})=>({ok:true,status:200,json:async()=>String(url).includes('portal_record_guide')?true:[],text:async()=>'[]',headers:{get:()=>''}});});
  await page.goto('https://guide.fixture/');await page.waitForTimeout(500);
  await page.evaluate(({count,modern})=>{
   state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600};state.selectedDogId=1;
   state.data={profile:{status:'active',intro_guide_eligible:true,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:count},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:'female',default_entry_type:'pass',photo_path:'fixture/dog',share_name_photo_at:'2026-01-01'})),vaccinations:Array.from({length:count},(_,i)=>['rabies','infectious','kennel_cough'].map(type=>({dog_id:i+1,vaccination_type:type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:count},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:count},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};
   if(modern){state.data.passport_vaccine_pilot_dog_id=1;state.data.passport_classmates_and_name=true;state.data.dogs[0].active=true;const date=bratislavaToday();state.data.requests=[{id:51,dog_id:1,status:'approved',reservation_date:date}];state.data.reservations=state.data.requests.map(r=>({...r}));}showApp();renderAll();loading(false);return window.runCustomerOnboardingV75();
  },{count,modern});
  await page.waitForTimeout(1300);
  if(!await page.locator('#customerGuideV358').isVisible())console.log('NOT READY',await page.evaluate(()=>({ready:window.__customerOnboardingCompleteV75,modals:[...document.querySelectorAll('[role="dialog"]')].filter(el=>getComputedStyle(el).display!=='none').map(el=>el.id),loading:document.getElementById('loading').className,errors:typeof window.customerGuideAbortV358})),errors);
  await page.locator('#customerGuideV358').waitFor({state:'visible',timeout:10000});
  const welcome=await page.locator('.guide-card').boundingBox(),next=await page.locator('#guideNextV358').boundingBox(),skip=await page.locator('#guideSkipV358').boundingBox();
  assert.equal(await page.locator('#guideProgressV358').textContent(),'');
  assert(skip.y>=next.y+next.height,'welcome skip below primary action');assert(skip.height>=44);
  assert.equal(await page.locator('#guideSkipV358').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  assert(welcome.y>=0&&welcome.y+welcome.height<=(width===844?390:844)+1);

  const nav=await page.locator('.bottom-nav').boundingBox();
  if(count===1&&!modern){const contained=await page.evaluate(()=>{const p=document.querySelector('.dog-overview-content').getBoundingClientRect();return ['designDogName','bookingVaccinationStatus','bookingVisitCount','bookingGradebook'].every(id=>{const b=document.getElementById(id).getBoundingClientRect();return b.left>=p.left&&b.right<=p.right+1;});});assert(contained,'guide profile controls remain inside their panel');}
  await page.locator('#guideNextV358').click();
  for(let i=0;i<5;i++){
   await page.waitForFunction(n=>document.getElementById('guideProgressV358').textContent===(n+1)+' z 5'&&!document.getElementById('guideNextV358').disabled,i);
   const card=await page.locator('.guide-card').boundingBox(),spot=await page.locator('.guide-spot').boundingBox();
   assert(card.x>=0&&card.x+card.width<=width+1&&card.y>=0&&card.y+card.height<=(width===844?390:844)+1,JSON.stringify({width,count,i,card}));
   assert(spot&&spot.width>40&&spot.height>20,JSON.stringify({width,count,i,spot}));
   if(i===1&&!modern){assert.equal(await page.locator('#guidePickerPreviewV360 .booking-day-v37.selected').count(),2);const geometry=await page.locator('#guidePickerPreviewV360').evaluate(el=>({rows:[...el.querySelectorAll('.calendar-row-v438')].map(row=>{const letters=[...row.querySelectorAll('.calendar-weekletters-v438 span')],tiles=[...row.querySelectorAll('.booking-day-v37')];return {labels:letters.map(x=>x.textContent).join(''),aligned:letters.every((x,i)=>Math.abs(x.getBoundingClientRect().left+x.getBoundingClientRect().width/2-tiles[i].getBoundingClientRect().left-tiles[i].getBoundingClientRect().width/2)<2),height:tiles.map(t=>t.getBoundingClientRect().height),free:tiles.filter(t=>t.dataset.capacityLevel==='free'&&!t.classList.contains('selected')).map(t=>({bg:getComputedStyle(t).backgroundColor,label:t.querySelector('span').textContent}))}}),inert:el.inert,dots:el.querySelectorAll('.design-capacity-dot,[data-date]').length}));assert(geometry.inert&&geometry.dots===0);assert(geometry.rows.every(r=>r.labels==='PoUtStŠtPi'&&r.aligned&&r.height.every(h=>Math.abs(h-48)<1)&&r.free.every(t=>t.bg==='rgb(33, 131, 78)'&&t.label.startsWith('Voľné: '))),JSON.stringify(geometry));assert.equal(await page.locator('#guidePickerPreviewV360 [data-taxi-mode]').count(),3);assert(await page.locator('#guidePickerPreviewV360 .booking-picker-submit-v37').isVisible());const bounds=await page.locator('#guidePickerPreviewV360').evaluate(el=>({inner:el.scrollWidth,width:el.clientWidth,height:el.clientHeight,scrollHeight:el.scrollHeight}));assert(bounds.inner<=bounds.width+1,'preview horizontal overflow '+JSON.stringify(bounds));if(width>=360&&width<=430)assert(bounds.scrollHeight<=bounds.height+1,'all preview controls visible together '+JSON.stringify(bounds));}
      if(i===1){assert.match(await page.locator('#guideTextV358').innerText(),/kalendár zmizne.*Pridať rezerváciu/);if(modern){assert.equal(await page.locator('#guidePickerPreviewV360').count(),0);assert(await page.locator('#bookingOverviewActionV485').isVisible());}}
   if(i===3&&modern)assert(await page.locator('#customerPassportPageV500 .bella-passport-sections').isVisible());
   if(i===4&&modern)assert.equal(await page.locator('#customerPassportPageV500').count(),0);
   if(i===4){assert(await page.locator('#guideDemoGradebookV358').evaluate(e=>e.inert));assert.match(await page.locator('#guideDemoGradebookV358').innerText(),/Ukážkový deň/);}assert(await page.locator('#guideNextV358').isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));

   await page.locator('#guideNextV358').click();
  }
  await page.locator('#customerGuideV358').waitFor({state:'hidden'});
  const restored=await page.locator('.bottom-nav').boundingBox();assert.equal(restored.x,nav.x);assert.equal(restored.y,nav.y);assert.equal(restored.width,nav.width);assert.equal(restored.height,nav.height);
  assert.equal(await page.locator('#guideDemoReservationV358').count(),0);assert.equal(await page.locator('#guideDemoGradebookV358').count(),0);assert.deepEqual(errors,[]);
  if(width===390){
   await page.evaluate(()=>{document.documentElement.lang='en';document.getElementById('menuGuideV358').click()});
   await page.locator('#customerGuideV358').waitFor({state:'visible'});
   assert.equal(await page.locator('#guideTitleV358').textContent(),'App guide');
   assert.equal(await page.locator('#guideNextV358').textContent(),'Start guide');
   await page.locator('#guideSkipV358').click();
   await page.locator('#customerGuideV358').waitFor({state:'hidden'});
  }  console.log('PASS browser five steps/spotlight/card/nav/cleanup',count,width,modern);await context.close();await browser.close();
 }}finally{await browser?.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
