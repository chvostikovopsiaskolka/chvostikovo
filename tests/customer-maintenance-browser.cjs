const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,chromium}=require((process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'')+'/playwright');
const root=path.join(__dirname,'..');
const csp=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8')).headers[0].headers.find(x=>x.key==='Content-Security-Policy').value;
const maintenanceCode=fs.readFileSync(path.join(root,'customer-maintenance-v1.js'),'utf8');
const bootUrl=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/src="(\/customer-maintenance-v1\.js\?[^"]+)"/)?.[1];assert(bootUrl&&fs.readFileSync(path.join(root,'sw.js'),'utf8').includes("'"+bootUrl+"'"),'maintenance boot revision matches offline shell');
const flag=maintenanceCode.match(/const maintenanceEnabled=(true|false);/);assert(flag,'explicit deployment maintenance flag');
const deployedActive=flag[1]==='true';
const current=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
const nextBuild='v'+(Number(current.build.slice(1))+1);
const external=['app.js','customer-design.js','customer-locale-v409.js','telemetry-v345.js','customer-polls-pilot-v432.js','dual-dog-overview-v246.js','back-swipe.js'];
const fixtures=[
 {name:'ios-safari',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1',touch:5,pause:true},
 {name:'ios-installed',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',touch:5,pause:true},
 {name:'ipad',ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15',touch:5,pause:true},
 {name:'android',ua:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/138.0.0.0 Mobile Safari/537.36',touch:5,pause:false},
 {name:'desktop',ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15',touch:0,pause:false},
 {name:'android-native',ua:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/138.0.0.0 Mobile Safari/537.36',touch:5,native:true,platform:'android',pause:false},
 {name:'ios-native',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',touch:5,native:true,pause:false}
];
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml','.json':'application/json','.html':'text/html'};
async function test(browser,f,width,height,remember,beforeStart,required=false,production=false){
 const context=await browser.newContext({viewport:{width,height},userAgent:f.ua,hasTouch:f.touch>0,isMobile:f.touch>0,serviceWorkers:'block',reducedMotion:'reduce'});
 try{
 let calls=[],network=[],errs=[],authCalls=0,portalCalls=0;let loads=0,released=false;let now=beforeStart?'2026-12-29T07:30:00Z':'2026-12-30T07:30:00Z';
 await context.addInitScript(({f,remember,now})=>{Object.defineProperty(navigator,'maxTouchPoints',{value:f.touch,configurable:true});Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true});window.__testTime=Number(sessionStorage.getItem('maintenance-test-clock')||Date.parse(now));Date.now=()=>window.__testTime;if(f.native)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> f.platform||'ios'};if(remember)localStorage.setItem('chvostikovo_customer_session',JSON.stringify({access_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'synthetic'}}))},{f,remember,now});
 await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='test.maintenance'){
 network.push(u.pathname);const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
 if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers,body:''});
 if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'){authCalls++;return r.fulfill({status:400,headers,contentType:'application/json',body:JSON.stringify({code:'invalid_credentials',msg:'Invalid login credentials'})});}
 if(u.pathname.endsWith('/customer-portal-api')){portalCalls++;return r.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2099-01-01',push_prompt_answered_at:'2099-01-01'},dogs:[],notifications:[],passes:[],requests:[],reservations:[],messages:[],vaccinations:[],vaccination_proofs:[],availability:{days:[]}})});}
 return r.fulfill({status:200,contentType:'application/json',body:'[]',headers});
 }
 const rel=u.pathname==='/'?'index.html':u.pathname.slice(1);calls.push(rel);if(rel==='index.html')loads++;
 if(rel==='version.json'&&required&&loads===1)return r.fulfill({contentType:'application/json',body:JSON.stringify({build:nextBuild,minimumSupportedBuild:nextBuild,channel:'beta'})});
 let p=path.join(root,rel);
 if(!fs.existsSync(p)||!fs.statSync(p).isFile())return r.fulfill({status:404,body:''});
 // A synthetic enabled variant verifies the exact dormant implementation without pausing real users.
 if(rel==='customer-maintenance-v1.js'&&released)return r.fulfill({body:maintenanceCode.replace('const maintenanceEnabled=true;','const maintenanceEnabled=false;'),contentType:'text/javascript'});
 if(rel==='customer-maintenance-v1.js'&&!production&&!deployedActive)return r.fulfill({body:maintenanceCode.replace('const maintenanceEnabled=false;','const maintenanceEnabled=true;'),contentType:'text/javascript'});
 return r.fulfill({body:fs.readFileSync(p),contentType:types[path.extname(p)]||'application/octet-stream',headers:rel==='index.html'?{'content-security-policy':csp}:{}});
 });
 const p=await context.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('https://test.maintenance/',{waitUntil:'load'});
 const active=(production?deployedActive:true)&&f.pause&&!beforeStart;assert.equal(await p.locator('#customerMaintenanceV1').count(),active?1:0,f.name);
 if(active){
  await p.locator('#customerMaintenanceV1').waitFor();
  await p.locator('#customerMaintenanceV1 img').evaluateAll(async xs=>Promise.all(xs.map(x=>x.decode())));
  const g=await p.locator('#customerMaintenanceV1').evaluate(e=>{const a=e.querySelector('.maintenance-aria').getBoundingClientRect(),b=e.querySelector('.maintenance-bubble').getBoundingClientRect(),z=e.getBoundingClientRect();return {w:z.width,h:z.height,center:Math.abs(a.x+a.width/2-b.x-b.width/2),top:a.bottom<=b.top+1,scroll:e.scrollWidth<=e.clientWidth,modal:e.matches(':modal'),bubble:b.width,aria:a.width}});
  assert.equal(g.center<1,true,JSON.stringify(g));assert(g.top&&g.scroll&&g.modal,JSON.stringify(g));
  const visual=await p.locator('#customerMaintenanceV1').evaluate(e=>{const b=e.querySelector('.maintenance-bubble').getBoundingClientRect(),a=e.querySelector('.maintenance-aria').getBoundingClientRect(),tail=e.querySelector('.bella-aria-tail'),helmet=e.querySelector('.maintenance-helmet'),rotation=new DOMMatrix(getComputedStyle(helmet).transform);return {box:[e.clientWidth,e.clientHeight],viewport:[innerWidth,innerHeight],b:[b.left,b.top,b.right,b.bottom],tailAbsent:tail===null,gap:b.top-a.bottom,ariaWidth:a.width,rotation:Math.atan2(rotation.b,rotation.a)*180/Math.PI,source:e.querySelector('.maintenance-aria img').getAttribute('src'),width:helmet.naturalWidth,copy:[e.querySelector('h1').textContent,e.querySelector('p').childNodes[0].textContent,e.querySelector('strong').textContent],gradient:getComputedStyle(e).backgroundImage};});assert.deepEqual(visual.box,visual.viewport);assert(visual.b[0]>=0&&visual.b[2]<=width&&visual.b[1]>=0&&visual.b[3]<=height+1&&visual.tailAbsent&&visual.gap>=0&&visual.gap<=10&&visual.ariaWidth<=138.1&&Math.abs(visual.rotation-8)<0.1&&visual.width===420&&visual.source==='/customer-aria-welcome-v478.webp'&&visual.gradient.includes('119, 55, 98'),JSON.stringify(visual));assert.deepEqual(visual.copy,['Usilovne pracujeme na novej verzii aplikácie.','Momentálne sa do aplikácie nedá prihlásiť.','Ďakujeme za trpezlivosť.']);
  assert.equal(calls.filter(n=>external.includes(n)).length,0,'customer runtime not fetched');assert.equal(network.length,0,'no private or auth network');assert.equal(await p.locator('.maintenance-owner-toggle,.maintenance-owner-form').count(),remember?0:2,'temporary entry only for empty sessions');
  assert.equal(await p.evaluate(()=>!!localStorage.getItem('chvostikovo_customer_session')),remember);
  if(process.env.MAINTENANCE_SCREENSHOTS)await p.screenshot({path:path.join(process.env.MAINTENANCE_SCREENSHOTS,f.name+'-'+width+'-'+height+'-'+remember+'.png')});
  if(f.name==='ios-installed'&&remember){
    await p.evaluate(()=>{window.__testTime=Date.parse('2027-01-01T07:01:00Z');sessionStorage.setItem('maintenance-test-clock',String(window.__testTime));window.dispatchEvent(new Event('focus'))});
    assert.equal(loads,1,'no timed reopening after the former deadline');assert(await p.locator('#customerMaintenanceV1').isVisible());assert.equal(network.length,0);
    // A public shell reload on genuine foreground return observes the later
    // operator release; no background requests or forced session clearing.
    released=true;
    await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.evaluate(()=>{
      Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));
    })]);
    assert.equal(loads,2,'maintenance recovery reloads exactly once after foreground');assert.equal(await p.locator('#customerMaintenanceV1').count(),0);assert(calls.includes('app.js'));assert(await p.evaluate(()=>!!localStorage.getItem('chvostikovo_customer_session')));console.log('PASS maintenance stays closed until manual release; foreground reopens with remembered session');
  }
 }else if(required&&!f.native){
  const dialog=p.locator('#customerRequiredUpdateV621');await dialog.waitFor();assert.equal(network.length,0,'required update before authentication or private data');assert.equal(await dialog.locator('button').count(),1);assert.equal(await dialog.locator('button').innerText(),'Aktualizovať');assert.equal(await dialog.evaluate(el=>el.matches(':modal')&&el.scrollWidth<=el.clientWidth),true);await p.keyboard.press('Escape');assert(await dialog.isVisible());assert.equal(loads,1,'no automatic reload');await Promise.all([p.waitForNavigation({waitUntil:'load'}),dialog.locator('button').click()]);assert.equal(loads,2);assert.equal(await p.locator('#customerRequiredUpdateV621').count(),0);assert(await p.evaluate(()=>!!localStorage.getItem('chvostikovo_customer_session')));console.log('PASS required update before customer data, no skip, manual single reload');
 }else {assert(calls.includes('app.js'),f.name+' original app boot not fetched');assert(calls.includes('customer-maintenance-v1.js'),'shared boot entry is present');assert(!calls.includes('customer-maintenance-helmet-v1.webp'),'normal clients never load maintenance helmet');
 await p.waitForFunction(()=>document.querySelector('#loading').classList.contains('hidden'));
 if(!remember){
  if(!await p.locator('#loginForm').isVisible())await p.locator('#authHaveAccountV403').click();
  await p.locator('#showSignup').click();assert(await p.locator('#signupForm').isVisible());await p.locator('#showLogin').click();
  await p.locator('#loginEmail').fill('synthetic@example.invalid');await p.locator('#loginPassword').fill('SyntheticPassword123');await p.locator('#loginForm button[type=submit]').click();await p.waitForFunction(()=>document.querySelector('#authMessage')?.textContent.includes('Nesprávny e-mail'));
  assert.equal(authCalls,1);assert.equal(portalCalls,0);assert.equal(await p.evaluate(()=>!!localStorage.getItem('chvostikovo_customer_session')),false);
 }else {assert.equal(authCalls,0);assert.equal(portalCalls,1);assert.equal(await p.locator('#appView').evaluate(e=>!e.classList.contains('hidden')),true);}
 }
 console.log(f.name,width,height,remember,beforeStart,active?'pause':'normal', 'runtime scripts=',calls.filter(n=>external.includes(n)).length, 'errors=',errs.length);
 assert.deepEqual(errs,[]);
 }finally{await context.close()}
}

// Only synthetic IDs/tokens are used. The existing maintenance test already
// substitutes the deployment flag in isolated browser responses; likewise
// substitute just the local prefilter digest (server auth still mandatory).
async function ownerAccess(browser,scenario){
 const f=fixtures[0], context=await browser.newContext({viewport:{width:390,height:844},userAgent:f.ua,hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
 const ownerId='synthetic-owner',otherId='synthetic-other',ownerHash=require('node:crypto').createHash('sha256').update(ownerId).digest('hex');
 const calls=[],requests=[],errors=[];let loads=0,refreshCount=0,authCount=0,bootstrapCount=0,passwordCount=0,logoutCount=0;const fresh=scenario.startsWith('fresh-');
 try{
 await context.addInitScript(({scenario,ownerId,otherId})=>{
   Object.defineProperty(navigator,'maxTouchPoints',{value:5,configurable:true});Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true});
   if(scenario==='offline'||scenario==='fresh-offline')Object.defineProperty(navigator,'onLine',{value:false,configurable:true});
   Date.now=()=>Date.parse('2026-12-30T12:00:00Z');
   if(!scenario.startsWith('guest')&&!scenario.startsWith('fresh-')&&!localStorage.getItem('owner-fixture-once')){
     localStorage.setItem('owner-fixture-once','1');
     localStorage.setItem('chvostikovo_customer_session',JSON.stringify({access_token:scenario.startsWith('expired')?'expired-token':'owner-token',refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+(scenario.startsWith('expired')?-100:3600),user:{id:['other','other-optin'].includes(scenario)?otherId:ownerId}}));
   }
 },{scenario,ownerId,otherId});
 const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
 const respond=(r,data,status=200)=>r.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
 await context.route('**/*',async r=>{
   const u=new URL(r.request().url()),method=r.request().method();
   if(u.hostname!=='test.maintenance'){
     if(method==='OPTIONS')return r.fulfill({status:200,headers,body:''});
     requests.push(u.pathname);const payload=r.request().postDataJSON?.()||{};
     if(u.pathname.endsWith('/customer-portal-api')&&payload.action==='maintenance_access'){
       authCount++;
       if(fresh){assert.equal(r.request().headers().authorization,'Bearer fresh-token');assert.equal(calls.slice(calls.lastIndexOf('index.html')).filter(n=>external.includes(n)).length,0,'no private runtime before fresh pilot verification');}
       if(scenario==='transport'||scenario==='fresh-transport')return r.abort();
       if(scenario==='timeout'||scenario==='fresh-timeout'){await new Promise(resolve=>setTimeout(resolve,7500));return respond(r,{data:{allowed:true}}).catch(()=>{});}
       if(r.request().headers().authorization==='Bearer expired-token')return respond(r,{error:'expired'},401);
       return respond(r,{data:{allowed:!['denied','fresh-denied'].includes(scenario)}});
     }
     if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'){
       passwordCount++;
       assert.equal(payload.email,'synthetic@example.invalid');assert.equal(payload.password,'SyntheticPassword123');
       if(scenario==='fresh-bad')return respond(r,{code:'invalid_credentials'},400);
       return respond(r,{access_token:'fresh-token',refresh_token:'fresh-refresh',expires_at:Math.floor(Date.parse('2026-12-30T12:00:00Z')/1000)+3600,user:{id:scenario==='fresh-other'?otherId:ownerId}});
     }
     if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='refresh_token'){
       refreshCount++;return respond(r,{access_token:'fresh-token',refresh_token:'fresh-refresh',expires_at:Math.floor(Date.parse('2026-12-30T12:00:00Z')/1000)+3600,user:{id:scenario==='expired-wrong'?otherId:ownerId}});
     }
     if(u.pathname==='/auth/v1/logout'){logoutCount++;return respond(r,{});}
     if(u.pathname.endsWith('/customer-portal-api')){bootstrapCount++;return respond(r,{profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2099-01-01',push_prompt_answered_at:'2099-01-01'},dogs:[{id:1,name:"Synthetic",sex:"female"}],notifications:[],passes:[],requests:[],reservations:[],messages:[],vaccinations:[],vaccination_proofs:[],availability:{days:[]}});}
     return respond(r,[]);
   }
   const rel=u.pathname==='/'?'index.html':u.pathname.slice(1);calls.push(rel);if(rel==='index.html')loads++;
   if(rel==='customer-maintenance-v1.js')return r.fulfill({contentType:'text/javascript',body:maintenanceCode.replace(/const ownerDigest='[a-f0-9]{64}';/,`const ownerDigest='${ownerHash}';`)});
   const file=path.join(root,rel);if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404,body:''});
   return r.fulfill({body:fs.readFileSync(file),contentType:types[path.extname(file)]||'application/octet-stream',headers:rel==='index.html'?{'content-security-policy':csp}:{}});
 });
 const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));const query=scenario==='other-optin'||scenario==='fresh-repeat'?'?pilot=1':({'guest-invalid':'?pilot=0','guest-duplicate':'?pilot=1&pilot=0','guest-confirmed':'?pilot=1&email_confirmed=1'}[scenario]||'');await p.goto('https://test.maintenance/'+query,{waitUntil:'load'});
 if(!fresh)assert.equal(await p.locator('.maintenance-owner-toggle,.maintenance-owner-form').count(),scenario==='guest'?2:0,'temporary root entry; malformed URLs and existing sessions remain locked');
 if(fresh){
   await p.locator('#customerMaintenanceV1').waitFor();
   assert.equal(passwordCount,0,'no automatic auth request');assert.equal(authCount,0);assert.equal(bootstrapCount,0);
   assert.equal(await p.locator('.maintenance-owner-form').isVisible(),false);
   assert.equal(await p.locator('#authView').isVisible(),false);
   await p.locator('.maintenance-owner-toggle').click();
   const form=p.locator('.maintenance-owner-form');
   await form.locator('input[name=email]').fill('Synthetic@Example.Invalid');
   await form.locator('input[name=password]').fill('SyntheticPassword123');
   if(scenario==='fresh-remember')await form.locator('input[name=remember]').check();
   if(scenario==='fresh-repeat'){
     await form.evaluate(el=>{el.requestSubmit();el.requestSubmit();});
   }else await form.locator('button[type=submit]').click();
 }
 const allowed=['owner','expired','logout','switch','fresh-owner','fresh-remember','fresh-repeat','fresh-relogin'].includes(scenario);
 if(allowed){
   await p.waitForFunction(()=>document.documentElement.hasAttribute('data-customer-runtime-started')&&!document.documentElement.hasAttribute('data-customer-maintenance')&&document.getElementById('loading')?.classList.contains('hidden')===true,null,{timeout:20000});
   await p.locator('#appView').waitFor({state:'visible',timeout:15000});
   assert.equal(await p.locator('#customerMaintenanceV1').isVisible(),false);assert.equal(authCount,scenario==='expired'?2:1);assert.equal(refreshCount,scenario==='expired'?1:0);assert.equal(bootstrapCount,1);
   assert.deepEqual(calls.filter(n=>external.includes(n)),['telemetry-v345.js','customer-locale-v409.js','app.js','dual-dog-overview-v246.js','back-swipe.js','customer-design.js','customer-polls-pilot-v432.js']);
   if(fresh){
     assert.equal(passwordCount,1,'one password grant');assert.equal(logoutCount,0);
     assert.deepEqual(requests.slice(0,3),['/auth/v1/token','/functions/v1/customer-portal-api','/functions/v1/customer-portal-api']);
     assert.equal(await p.locator('.maintenance-owner-form input[name=password]').inputValue(),'');
     const stored=await p.evaluate(()=>({local:JSON.parse(localStorage.getItem('chvostikovo_customer_session')),session:JSON.parse(sessionStorage.getItem('chvostikovo_customer_session'))}));
     assert.equal(stored[scenario==='fresh-remember'?'local':'session']?.access_token,'fresh-token');
     assert.equal(stored[scenario==='fresh-remember'?'session':'local'],null);
   }
   if(scenario==='fresh-remember'){
     assert.equal(new URL(p.url()).search,'','actual root entry, without pilot query');
     await p.reload({waitUntil:'load'});
     await p.waitForFunction(()=>document.documentElement.hasAttribute('data-customer-runtime-started')&&!document.documentElement.hasAttribute('data-customer-maintenance')&&document.getElementById('loading')?.classList.contains('hidden')===true,null,{timeout:20000});
     await p.locator('#appView').waitFor({state:'visible',timeout:15000});
     assert.equal(passwordCount,1,'remembered root reload never performs a second password grant');
     assert.equal(authCount,2,'remembered root reload verifies approved owner again');assert.equal(bootstrapCount,2);
   }
   if(scenario==='fresh-relogin'){
     await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.locator('#logoutBtn').evaluate(el=>el.click())]);
     await p.locator('#customerMaintenanceV1').waitFor();assert.equal(loads,2);assert.equal(logoutCount,1);
     assert.equal(await p.evaluate(()=>localStorage.getItem('chvostikovo_customer_session')||sessionStorage.getItem('chvostikovo_customer_session')),null);
     await p.locator('.maintenance-owner-toggle').click();const form=p.locator('.maintenance-owner-form');
     await form.locator('input[name=email]').fill('synthetic@example.invalid');await form.locator('input[name=password]').fill('SyntheticPassword123');await form.locator('button[type=submit]').click();
     await p.waitForFunction(()=>document.documentElement.hasAttribute('data-customer-runtime-started')&&!document.documentElement.hasAttribute('data-customer-maintenance')&&document.getElementById('loading')?.classList.contains('hidden')===true,null,{timeout:20000});
     assert.equal(passwordCount,2);assert.equal(authCount,2);assert.equal(bootstrapCount,2);assert.equal(logoutCount,1);
   }
   if(scenario==='expired')assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo_customer_session')).access_token),'fresh-token');
   if(scenario==='logout'){
     await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.locator('#logoutBtn').evaluate(el=>el.click())]);
     await p.locator('#customerMaintenanceV1').waitFor();assert.equal(loads,2);assert.equal(await p.evaluate(()=>localStorage.getItem('chvostikovo_customer_session')),null);assert(requests.includes('/auth/v1/logout'));assert.equal(await p.locator('#authView').isVisible(),false);
   }
   if(scenario==='switch'){
     await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.evaluate(id=>{localStorage.setItem('chvostikovo_customer_session',JSON.stringify({access_token:'other-token',refresh_token:'other-refresh',user:{id}}));window.dispatchEvent(new StorageEvent('storage',{key:'chvostikovo_customer_session'}));},otherId)]);
     await p.locator('#customerMaintenanceV1').waitFor();assert.equal(loads,2);assert.equal(authCount,1);assert.equal(await p.locator('#authView').isVisible(),false);
   }
 }else{
   // Wait for the bounded synthetic decision, without expecting auth for
   // anonymous, non-owner or offline cases.
   await p.locator('#customerMaintenanceV1').waitFor();
   if(fresh){
     await p.locator('.maintenance-owner-form [role=status]').waitFor({state:'visible',timeout:15000});
     await p.waitForFunction(()=>document.querySelector('.maintenance-owner-form [role=status]')?.textContent==='Prihlásenie nie je dostupné. Skúste to neskôr.',null,{timeout:15000});
     assert.equal(passwordCount,scenario==='fresh-offline'?0:1);
     assert.equal(logoutCount,['fresh-other','fresh-denied','fresh-transport','fresh-timeout'].includes(scenario)?1:0);
     assert.equal(await p.locator('.maintenance-owner-form input[name=password]').inputValue(),'');
     assert.equal(await p.evaluate(()=>localStorage.getItem('chvostikovo_customer_session')||sessionStorage.getItem('chvostikovo_customer_session')),null);
     assert.equal(await p.locator('#authView').isVisible(),false);
   }else if(scenario==='timeout')await p.waitForTimeout(7300);else await p.waitForTimeout(350);
   assert.equal(await p.locator('#customerMaintenanceV1').isVisible(),true);assert.equal(calls.filter(n=>external.includes(n)).length,0);assert.equal(bootstrapCount,0);
   assert.equal(authCount,['guest','guest-invalid','guest-duplicate','guest-confirmed','other','other-optin','offline','fresh-offline','fresh-bad','fresh-other'].includes(scenario)?0:1);assert.equal(refreshCount,scenario==='expired-wrong'?1:0);
   if(scenario==='expired-wrong')assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo_customer_session')).access_token),'expired-token');
 }
 assert.deepEqual(errors,[]);console.log('PASS maintenance owner scenario',scenario,'verification',authCount,'refresh',refreshCount,'bootstrap',bootstrapCount);
 }finally{await context.close()}
}
(async()=>{for(const t of process.env.V3_ENGINE?[process.env.V3_ENGINE==='webkit'?webkit:chromium]:[chromium,webkit]){const b=await t.launch();try{for(const scenario of ['guest','guest-invalid','guest-duplicate','guest-confirmed','other','other-optin','offline','denied','transport','timeout','expired-wrong','owner','expired','logout','switch','fresh-owner','fresh-remember','fresh-repeat','fresh-relogin','fresh-bad','fresh-other','fresh-denied','fresh-offline','fresh-transport','fresh-timeout'])await ownerAccess(b,scenario);if(process.env.MAINTENANCE_OWNER_ONLY)continue;for(const f of fixtures)await test(b,f,390,844,false,false);await test(b,fixtures[0],390,844,false,false,false,true);await test(b,fixtures[0],320,520,true,false);await test(b,fixtures[0],430,844,false,false);await test(b,fixtures[0],844,390,false,false);await test(b,fixtures[1],390,844,true,false);await test(b,fixtures[0],390,844,true,true);await test(b,fixtures[0],320,520,true,true,true);await test(b,fixtures.find(f=>f.name==='android-native'),390,844,false,true,true);}finally{await b.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
