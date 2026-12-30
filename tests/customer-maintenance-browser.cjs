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
  assert.equal(calls.filter(n=>external.includes(n)).length,0,'customer runtime not fetched');assert.equal(network.length,0,'no private or auth network');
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
(async()=>{for(const t of process.env.V3_ENGINE?[process.env.V3_ENGINE==='webkit'?webkit:chromium]:[chromium,webkit]){const b=await t.launch();try{for(const f of fixtures)await test(b,f,390,844,false,false);await test(b,fixtures[0],390,844,false,false,false,true);await test(b,fixtures[0],320,520,true,false);await test(b,fixtures[0],430,844,false,false);await test(b,fixtures[0],844,390,false,false);await test(b,fixtures[1],390,844,true,false);await test(b,fixtures[0],390,844,true,true);await test(b,fixtures[0],320,520,true,true,true);await test(b,fixtures.find(f=>f.name==='android-native'),390,844,false,true,true);}finally{await b.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
