const fs=require('fs'),path=require('path');
module.exports=async function fixture(browser,dogs,width,engine='chromium',search='',options={}){
  const height=width===844?390:844,context=await browser.newContext({viewport:{width,height},isMobile:width<1280,hasTouch:true,serviceWorkers:'block',userAgent:engine==='webkit'?'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1':'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/138.0.0.0 Mobile Safari/537.36'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);if(url.hostname.endsWith('supabase.co')){await route.abort('blockedbyclient');return;}if(url.hostname==='inbox.fixture'&&fs.existsSync(f))await route.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.woff2')?'font/woff2':'text/html'});else if(url.pathname.includes('/storage/'))await route.fulfill({body:options.syntheticPhotos?fs.readFileSync('customer-aria-welcome-v478.webp'):Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4AWP4DwQACfsD/c8LaHIAAAAASUVORK5CYII=','base64'),contentType:options.syntheticPhotos?'image/webp':'image/png'});else await route.fulfill({body:'[]',contentType:'application/json'});});
  await page.addInitScript(()=>{const Native=Date,base=Native.parse('2026-12-29T10:00:00Z'),start=Number(sessionStorage.getItem('fixture-v621-clock-origin'))||Native.now();sessionStorage.setItem('fixture-v621-clock-origin',String(start));window.Date=class extends Native{constructor(...a){super(...(a.length?a:[base+Native.now()-start]));}static now(){return base+Native.now()-start;}};Object.defineProperty(navigator,'hardwareConcurrency',{value:8,configurable:true});sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];const localFetch=window.fetch.bind(window);window.fetch=async(url,opts={})=>{window.__calls.push(String(url));if(String(url).startsWith(location.origin+'/vendor/vet-map-v1/'))return localFetch(url,opts);let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  if(process.env.V3_LOW_CONTEXT)await page.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:1}));
  // Cold-start probes retain the real init/bootstrap/loading lifecycle. Only the
  // synthetic API response and portrait transport are controlled by the test.
  if(options.coldBoot){
   await page.emulateMedia({reducedMotion:options.reducedMotion||'reduce'});
   await page.addInitScript(()=>{
    // Keep the decorative December case reproducible outside this release date.
    const NativeDate=Date;
    window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:['2026-12-04T12:00:00Z']));}};
    localStorage.setItem('chvostikovo_customer_session',JSON.stringify({access_token:'fixture',expires_at:Date.now()/1000+3600,user:{id:'synthetic-cold-boot'}}));
    const fetchFixture=window.fetch;
    window.fetch=async(url,opts)=>{
     if(String(url).endsWith('/customer-portal-api')){
      await new Promise(resolve=>window.__coldBootRelease=resolve);
      return new Response(JSON.stringify({profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2099-01-01',push_prompt_answered_at:'2099-01-01'},dogs:[],notifications:[],passes:[],requests:[],reservations:[],messages:[],vaccinations:[],vaccination_proofs:[],availability:{days:[]}}));
     }
     return fetchFixture(url,opts);
    };
   });
   await options.beforeNavigate?.(page);
   await page.goto('https://inbox.fixture/'+search,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof window.__coldBootRelease==='function');
   return {context,page,errors};
  }
  await options.beforeNavigate?.(page);
  await page.goto('https://inbox.fixture/'+search);await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.now()/1000+3600};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);

 await page.waitForTimeout(200);return {context,page,errors};
};

// Exercise the preserved legacy settings page in historical regression fixtures.
// Public Settings actions are covered through the visible v486 dialog.
module.exports.openLegacySettings=async page=>{
 await page.locator('#navDog').evaluate(button=>button.click());
 await page.locator('#menuTab').waitFor();
};
