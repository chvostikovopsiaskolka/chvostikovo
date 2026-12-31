const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const host='https://usage.fixture';
const pilotHash=require('node:crypto').createHash('sha256').update('synthetic-consenting-account').digest('hex');
const design=fs.readFileSync('customer-design.js','utf8').replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+pilotHash+"'");
async function runUsage(browser,engine){
 const {prepareUsageLifecycleV623:prepare}=await import('../app-usage-v1.mjs');
 const {build}=JSON.parse(fs.readFileSync('version.json','utf8'));
 const context={eligible:true,consent:true,visible:true,maintenance:false,phase:'cold_start',platform:'ios_pwa',build};
 for(const value of [{eligible:false},{consent:false},{visible:false},{maintenance:true},{maintenance:undefined},{phase:'unknown'},{build:'untrusted'},{platform:'other'}]){
  assert.equal(prepare({...context,...value}),null);
 }
 for(const phase of ['cold_start','warm_start','resume']){
  assert.deepEqual(prepare({...context,phase,dog:1,account:'fixture',route:'private'}),{phase,platform:'ios_pwa',build});
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),file=path.join(process.cwd(),u.pathname==='/'?'index.html':u.pathname);if(u.origin!==host||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();return r.fulfill({body:u.pathname==='/customer-design.js'?design:fs.readFileSync(file),contentType:/\.(mjs|js)$/.test(file)?'text/javascript':/\.css$/.test(file)?'text/css':/\.png$/.test(file)?'image/png':/\.webp$/.test(file)?'image/webp':/\.svg$/.test(file)?'image/svg+xml':/\.ttf$/.test(file)?'font/ttf':/\.woff2$/.test(file)?'font/woff2':'text/html'});});
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'serviceWorker',{value:undefined});sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');
  window.fixtureUsage={active:false,consent:null,pilot:true,calls:[],telemetry:[],failWithdrawal:false,hold:false};
  window.fetch=async(url,opts={})=>{
   const name=String(url).split('/').pop(),a=window.fixtureUsage,reply=x=>new Response(JSON.stringify(x),{status:200,headers:{'Content-Type':'application/json'}});
   if(name==='portal_telemetry_ingest_v345'){a.telemetry.push(opts.body);return reply(true);}
   if(!/^portal_app_usage_(status|consent|record)_v1$/.test(name))return reply([]);
   const body=JSON.parse(opts.body);a.calls.push({name,body,token:opts.headers.Authorization});
   if(name.includes('status'))return reply({version:1,eligible:a.active&&a.pilot,consent:a.consent});
   if(name.includes('consent')){if(!body.p_allowed&&a.failWithdrawal)throw Error('offline');a.consent=body.p_allowed;return reply({version:1,eligible:a.active&&a.pilot,consent:a.consent});}
   if(a.hold)await new Promise(r=>a.release=r);
   return reply(a.active&&a.pilot&&a.consent===true);
  };
 });
 await page.goto(host);await page.waitForFunction(()=>typeof bootstrap==='function'&&typeof renderAll==='function');
 await page.evaluate(async()=>{
  queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};startCustomerLive=()=>{};ensurePushState=async()=>{};
  const data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:[{id:1,name:'Synthetic',photo_url:'/bella-pilot-v450.webp',photo_path:'synthetic-fixture',share_name_photo_at:'2026-01-01',sex:'female',default_entry_type:'single',birth_date:'2023-12-09',breed:'Fixture'}],messages:[],conversation_id:7,vaccinations:['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:1,vaccination_type,valid_until:'2030-01-01'})),vaccination_proofs:[{id:1,dog_id:1,storage_path:'synthetic-fixture'}],dog_onboarding:[{dog_id:1,details_prompt_answered_at:'2026-01-01'}],passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]},passport_classmates_and_name:true,passport_vaccine_pilot_dog_id:1};
  window.syntheticUsageData=data;api=async()=>data;
  state.session={user:{id:'synthetic-consenting-account'},access_token:'synthetic-token-a',expires_at:Date.now()/1000+3600};
  state.selectedDogId=1;await bootstrap(false);window.__customerOnboardingCompleteV75=true;
 });
 const calls=()=>page.evaluate(()=>window.fixtureUsage.calls),records=async()=> (await calls()).filter(c=>c.name.includes('record'));
 await page.waitForFunction(()=>window.fixtureUsage.calls.some(c=>c.name.includes('status')));
 assert.equal((await records()).length,0,'hard-off cannot record');
 assert.equal(await page.locator('.app-usage-preference-v1').count(),1);
 assert.equal(await page.locator('.app-usage-preference-v1').evaluate(e=>e.hidden),true);
 await page.evaluate(()=>{window.fixtureUsage.active=true;});
 await page.locator('#bookingDockSettingsV485').click({timeout:8000});await page.locator('#bookingDockMenuV485 summary[data-dock-action=appSettings]').click();
 await page.waitForFunction(()=>document.querySelector('.app-usage-preference-v1')?.hidden===false);
 assert.equal((await records()).length,0,'not opted in');
 assert(await page.locator('#bookingDockMenuV485 .app-usage-preference-v1').isVisible());assert.equal(await page.locator('.app-usage-preference-v1').count(),1);await page.locator('#bookingDockMenuV485 button[data-customer-locale=en]').click();await page.waitForFunction(()=>document.querySelector('#bookingDockMenuV485 .app-usage-preference-v1 h3')?.textContent==='Help us improve the app');assert.equal(await page.locator('.app-usage-preference-v1').count(),1);await page.locator('#bookingDockMenuV485 button[data-customer-locale=sk]').click();await page.waitForFunction(()=>document.documentElement.lang==='sk');
 await page.locator('#bookingDockMenuV485 .app-usage-consent-options-v1 button').first().click();
 await page.waitForFunction(()=>window.fixtureUsage.calls.some(c=>c.name.includes('record')));
 const first=(await records())[0];assert.deepEqual(Object.keys(first.body),['p_section']);assert.equal(first.token,'Bearer synthetic-token-a');
 await page.evaluate(()=>{document.getElementById('bookingDockMenuV485')?.close();Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));switchTab('booking');document.getElementById('bellaReservationsDock').click();});
 await page.waitForTimeout(100);assert.equal((await records()).length,1,'hidden screen must not send');
 await page.evaluate(()=>{document.getElementById('bookingDockMenuV485')?.close();Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
 await page.waitForFunction(()=>window.fixtureUsage.calls.some(c=>c.body.p_section==='reservations'),null,{timeout:8000});
 await page.evaluate(()=>{window.fixtureUsage.hold=true;const el=document.createElement('main');el.id='customerPassportPageV500';document.body.append(el);});
 await page.waitForFunction(()=>typeof window.fixtureUsage.release==='function');
 await page.evaluate(()=>{window.fixtureUsage.failWithdrawal=true;document.getElementById('customerPassportPageV500')?.remove()});await page.locator('#bookingDockSettingsV485').click({timeout:8000});await page.locator('#bookingDockMenuV485 summary[data-dock-action=appSettings]').click();assert.equal(await page.locator('.app-usage-preference-v1').count(),1);await page.locator('#bookingDockMenuV485 .app-usage-consent-options-v1 button:nth-child(2)').click();
 await page.waitForFunction(()=>document.querySelector('.app-usage-preference-v1 [role=status]')?.textContent.length>0&&document.querySelector('.app-usage-consent-options-v1 button:nth-child(2)')?.disabled===false);
 const before=(await records()).length;
 await page.evaluate(()=>{document.getElementById('customerPassportPageV500')?.remove();const chat=document.getElementById('supportChatModalV52');if(chat)chat.classList.remove('hidden');else{const el=document.createElement('div');el.id='supportChatModalV52';document.body.append(el)}});
 await page.waitForTimeout(100);assert.equal((await records()).length,before,'withdrawal failure stops local records');
 await page.evaluate(()=>{window.fixtureUsage.failWithdrawal=false;document.getElementById('supportChatModalV52')?.classList.add('hidden');});assert.equal(await page.locator('.app-usage-preference-v1').count(),1);await page.locator('#bookingDockMenuV485 .app-usage-consent-options-v1 button:nth-child(2)').click();await page.waitForFunction(()=>window.fixtureUsage.consent===false);
 await page.evaluate(()=>{clearSession();window.fixtureUsage.pilot=false;state.session={user:{id:'synthetic-ordinary'},access_token:'synthetic-token-b',expires_at:Date.now()/1000+3600};state.data={...window.syntheticUsageData,passport_classmates_and_name:false};window.customerUsageReadyIdV1=state.session.user.id;showApp();runCustomerHooks('afterBootstrap');window.fixtureUsage.release();});
 await page.waitForTimeout(150);assert.equal((await calls()).filter(c=>c.token==='Bearer synthetic-token-b'&&c.name.includes('record')).length,0,'ordinary account cannot send events');
 await page.evaluate(()=>window.ChvoTelemetry?.flush?.());assert(!(await page.evaluate(()=>JSON.stringify(window.fixtureUsage.telemetry))).includes('portal_app_usage_'),'optional analytics failures must not pollute operational diagnostics');assert.deepEqual(errors,[]);await ctx.close();
 console.log('PASS actual v587 customer app bootstrap, hard-off/consent/visibility/slow withdrawal/account isolation',engine.name());
}
module.exports=runUsage;
if(require.main===module){const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;(async()=>{const b=await engine.launch({headless:true,executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH});try{await runUsage(b,engine)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});}