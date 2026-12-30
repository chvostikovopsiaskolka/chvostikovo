const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const output=process.env.V3_SCREENSHOTS||'/tmp';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const packed=process.env.PACKED_CHROMIUM?require(process.env.PACKED_CHROMIUM):null;
 const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:packed?packed.args:['--no-sandbox']});
 let browser;try{browser=await launch();for(const dogs of [1,2])for(const width of [320,360,390,430,844,1280]){
  const height=width===844?390:844,context=await browser.newContext({viewport:{width,height},hasTouch:true,serviceWorkers:'block',userAgent:dogs===1?'Mozilla/5.0 (Linux; Android 14) Chrome/138':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);if(url.hostname==='inbox.fixture'&&fs.existsSync(f))await route.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'});else if(url.pathname.includes('/storage/'))await route.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4AWP4DwQACfsD/c8LaHIAAAAASUVORK5CYII=','base64'),contentType:'image/png'});else await route.fulfill({body:'[]',contentType:'application/json'});});
  await page.addInitScript(()=>{const Native=Date,base=Native.parse('2026-12-29T10:00:00Z'),start=Number(sessionStorage.getItem('fixture-v621-clock-origin'))||Native.now();sessionStorage.setItem('fixture-v621-clock-origin',String(start));window.Date=class extends Native{constructor(...a){super(...(a.length?a:[base+Native.now()-start]));}static now(){return base+Native.now()-start;}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.now()/1000+3600};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);
  assert.equal(await page.locator('#customerBulletinV229').count(),0);
  // The approved optics keep Android fallback and use the existing iOS WebGL dock.
  await page.waitForFunction(renderer=>document.querySelector(`.bottom-nav.lg-v3-host > .lg-v3-material[data-renderer="${renderer}"]`),dogs===1?'fallback':'webgl');
  const profile=await page.locator('#bookingDogProfile').boundingBox(),next=await page.locator('#designNearest').boundingBox();assert(next.y>=profile.y+profile.height);assert.equal(await page.locator('#designTicket').count(),0);assert.equal(await page.locator('#customerInboxV363').isVisible(),false,'historical inbox anchor is hidden');
  const a=await page.locator('#customerShopV414').boundingBox(),m=await page.locator('#customerMessagesV363').boundingBox();assert(a.height>=44&&Math.abs(a.width-m.width)<1&&a.height===m.height);assert(a.height<60,'compact actions');
  assert.equal(await page.locator('#customerShopV414').evaluate(el=>getComputedStyle(el).webkitTapHighlightColor),'rgba(0, 0, 0, 0)');
  const nav=await page.locator('.bottom-nav').boundingBox();if(width===390)await page.screenshot({path:path.join(output,'inbox-v363-overview-'+dogs+'.png')});
  const shopUrl=new URL(await page.locator('#customerShopV414').getAttribute('href'));
  assert.equal(shopUrl.origin+shopUrl.pathname,'https://chvostikovo.sk/produkty/');
  assert.deepEqual(Object.fromEntries(shopUrl.searchParams),{utm_source:'chvostikovo_app',utm_medium:'referral',utm_campaign:'eshop',utm_content:'bottom_nav'});assert.equal(await page.locator('#customerShopV414').getAttribute('target'),'_blank');
  await require('./liquid-v3-fixture.cjs').openLegacySettings(page);await page.locator('#menuDogGroup > summary').click();await page.locator('#menuBulletinV229').click();assert(await page.locator('#customerBulletinHistoryV229').isVisible());assert((await page.locator('#customerBulletinHistoryV229').textContent()).includes('Zatiaľ nemáte žiadne oznamy.'));
  await page.evaluate(()=>{window.__noticeFixture=Array.from({length:10},(_,i)=>({id:i+1,active:true,title:i===0?'Veľmi dlhý názov oznamu '.repeat(7):'Oznam '+(i+1),body:'Úplný text oznamu '.repeat(30),image_path:i===1?'synthetic/photo.png':null,valid_from:'2020-01-01',valid_until:i===0?'2021-01-01':null}));return loadAnnouncements(true);});
  await page.locator('#customerBulletinHistoryV229 .customer-bulletin-dialog-v229').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
  assert.equal(await page.locator('.customer-bulletin-history-row-v229').count(),10);assert.equal(await page.locator('#customerAnnouncementsCountV363').textContent(),'10');assert.equal(await page.evaluate(()=>window.__noticeReads.length),0);
  const sheet=await page.locator('#customerBulletinHistoryV229 .customer-bulletin-dialog-v229').boundingBox();assert(Math.abs(sheet.height-height*.75)<2);assert(sheet.y>height*.2&&sheet.y+sheet.height<=height+1);
  const metrics=await page.locator('#customerBulletinHistoryV229 .customer-bulletin-scroll-v229').evaluate(el=>({height:el.clientHeight,scroll:el.scrollHeight,width:el.clientWidth,inner:el.scrollWidth}));assert(metrics.scroll>metrics.height);assert(metrics.inner<=metrics.width+1);
  assert(await page.locator('#appView').evaluate(el=>el.inert));await page.locator('#customerBulletinHistoryV229 .customer-bulletin-scroll-v229').evaluate(el=>el.scrollTop=el.scrollHeight);assert(await page.locator('[data-announcement-id="10"]').isVisible());assert.equal(await page.evaluate(()=>scrollY),0);
  if(width===390&&dogs===1)await page.screenshot({path:path.join(output,'inbox-v363-notices.png')});
  await page.locator('[data-announcement-id="10"]').click();await page.waitForTimeout(80);assert(await page.locator('#customerBulletinArticleV229').isVisible());assert.equal(await page.locator('#customerAnnouncementsCountV363').textContent(),'9');
  await page.goBack();await page.waitForTimeout(80);assert(await page.locator('#customerBulletinHistoryV229').isVisible());
  await page.locator('#customerBulletinHistoryV229 .customer-bulletin-close-v229').click();await page.waitForTimeout(80);assert(!await page.locator('#customerBulletinHistoryV229').isVisible());assert(!await page.locator('#appView').evaluate(el=>el.inert));
  await page.locator('#customerMessagesV363').click();assert(await page.locator('#supportChatModalV52').isVisible());await page.locator('#supportChatCloseV52').click();
  // The actual notification route used to bypass the dock chat hook.
  await page.evaluate(()=>{history.replaceState(null,'','/?open=messages&conversation=7&recipient=synthetic-browser');window.dispatchEvent(new Event('chvo-native-notification-v426'));});
  const direct=page.locator('#supportChatModalV52');
  await direct.waitFor();
  assert.equal(await direct.getAttribute('aria-modal'),'false');
  assert.equal(await page.locator('#customerMessagesV363').getAttribute('aria-current'),'page');
  assert(await page.locator('.bottom-nav').isVisible());
  if(width<=520){const box=await direct.locator('.support-chat-card-v52').boundingBox();assert(box.y<=12&&box.height>=height-110);}
  await page.locator('#navBooking').click();
  assert(!await direct.isVisible());
  await page.evaluate(()=>window.openCustomerLateBookingMessage(1,'2026-12-09','Doplnková rezervácia',true));
  assert.equal(await direct.getAttribute('aria-modal'),'true','explicit booking composition preserves modal isolation');
  assert(!await page.locator('.bottom-nav').isVisible());
  await page.locator('#supportChatCloseV52').click();
  const after=await page.locator('.bottom-nav').boundingBox();assert.deepEqual(after,nav);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  console.log('PASS browser inbox/sheet/ten/cards/read/back/scroll/chat/nav',dogs,width);await context.close();
 }}finally{await browser?.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
