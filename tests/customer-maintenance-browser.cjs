const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require((process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'')+'/playwright');
const origin='https://maintenance.fixture';
const scriptTag='<script src="/customer-maintenance-v1.js?v='+JSON.parse(fs.readFileSync('version.json','utf8')).build+'" async></script>';
const originalTail=fs.readFileSync('customer-design.js','utf8').match(/class="bella-aria-tail"[^>]*><path[^>]*d="([^"]+)"/)[1];
const moduleText=fs.readFileSync('customer-maintenance-v1.js','utf8');
const hardOff='const MAINTENANCE_PRESENTATION_ENABLED=false;';
assert.equal(moduleText.split(hardOff).length,2,'a single immutable release gate remains hard-off');
assert(!/localStorage|sessionStorage|setTimeout|fetch\(|Date\.|location\./.test(moduleText),'presentation cannot create persistence, scheduling or network/API hooks');
const fixtures=[
 {name:'iphone-safari',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1',touch:5,ios:true},
 {name:'iphone-installed',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',touch:5,standalone:true,ios:true},
 {name:'ipad-desktop-ua',ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15',touch:5,ios:true},
 {name:'android-pwa',ua:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/138.0.0.0 Mobile Safari/537.36',touch:5,standalone:true,ios:false},
 {name:'android-native',ua:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Version/4.0 Chrome/138.0.0.0 Mobile Safari/537.36',touch:5,native:'android',ios:false},
 {name:'ios-native-excluded',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',touch:5,native:'ios',ios:false},
 {name:'desktop-mac',ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15',touch:0,ios:false},
];
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.html':'text/html'};
const json=(data,status=200)=>({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'},body:JSON.stringify(data)});
const data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2099-01-01',push_prompt_answered_at:'2099-01-01'},dogs:[],notifications:[],passes:[],requests:[],reservations:[],messages:[],vaccinations:[],vaccination_proofs:[],availability:{days:[]}};
async function scenario(browser,platform,mode,width=390,remember=false,height=844){
 const context=await browser.newContext({viewport:{width,height},isMobile:platform.touch>0,hasTouch:platform.touch>0,serviceWorkers:'block',userAgent:platform.ua,reducedMotion:'reduce'});
 let authCalls=0,portalCalls=0,loadCount=0,helmetCalls=0;const errors=[];let releaseScript;const heldScript=new Promise(resolve=>releaseScript=resolve);
 try{
  await context.addInitScript(({platform,remember})=>{
   Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true});
   Object.defineProperty(navigator,'maxTouchPoints',{value:platform.touch,configurable:true});
   Object.defineProperty(navigator,'standalone',{value:!!platform.standalone,configurable:true});
   if(platform.native)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>platform.native};
   sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');
   if(remember)localStorage.setItem('chvostikovo_customer_session',JSON.stringify({access_token:'synthetic-maintenance',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'synthetic-owner'}}));
  },{platform,remember});
  await context.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.hostname==='maintenance.fixture'){
    const f=path.join(process.cwd(),u.pathname==='/'?'index.html':u.pathname);
    if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill(json({}));
    let body=fs.readFileSync(f);if(u.pathname==='/'&&mode==='baseline'){const text=body.toString('utf8');assert(text.includes(scriptTag));body=text.replace(scriptTag,'');}
    if(u.pathname==='/customer-maintenance-helmet-v1.webp')helmetCalls++;
    if(u.pathname==='/customer-maintenance-v1.js'){loadCount++;if(mode==='held')await heldScript;if(mode==='enabled')body=moduleText.replace(hardOff,hardOff.replace('false','true'));}
    return r.fulfill({body,contentType:types[path.extname(f)]||'application/octet-stream'});
   }
   if(req.method()==='OPTIONS')return r.fulfill(json({}));
   if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'){authCalls++;return r.fulfill(json({code:'invalid_credentials',msg:'Invalid login credentials'},400));}
   if(u.pathname.endsWith('/customer-portal-api')){portalCalls++;return r.fulfill(json(data));}
   return r.fulfill(json([]));
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/',{waitUntil:mode==='held'?'domcontentloaded':'load'});
  await page.waitForFunction(()=>document.querySelector('#loading').classList.contains('hidden'));
  if(mode==='held'){assert.equal(loadCount,1,'held asynchronous source requested');assert.equal(await page.evaluate(()=>document.readyState),'interactive','normal app startup finished while maintenance source still held');assert.equal(await page.locator('#customerMaintenanceV1').count(),0);releaseScript();await page.waitForLoadState('load');}
  const modal=page.locator('#customerMaintenanceV1');
  if(mode==='enabled'&&platform.ios){
   await modal.waitFor();await modal.locator('img').evaluateAll(async xs=>Promise.all(xs.map(x=>x.decode())));
   await page.evaluate(()=>document.fonts.ready);
   const result=await modal.evaluate(e=>{const box=x=>{const b=x.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};const t=e.querySelector('h1'),msg=e.querySelector('p'),bubble=e.querySelector('.maintenance-bubble'),aria=e.querySelector('.maintenance-aria'),a=aria.getBoundingClientRect(),b=bubble.getBoundingClientRect(),tail=bubble.querySelector('.bella-aria-tail'),pointer=tail.getBoundingClientRect(),helmet=e.querySelector('.maintenance-helmet'),thanks=msg.querySelector('strong');return {box:box(e),viewport:[innerWidth,innerHeight],modal:e.matches(':modal'),overflow:e.scrollWidth>e.clientWidth,copy:[t.textContent,msg.childNodes[0].textContent,msg.querySelector('strong').textContent],titleBox:box(t),messageBox:box(msg),bubbleBox:box(bubble),ariaBox:box(aria),pointer:[pointer.left+pointer.width/230,pointer.top+pointer.height*38/42],tailPath:tail.querySelector('path').getAttribute('d'),tailViewBox:tail.getAttribute('viewBox'),weights:[t,msg,thanks].map(x=>[getComputedStyle(x).fontWeight,getComputedStyle(x).fontFamily]),helmetWidth:helmet.naturalWidth,ariaSource:aria.querySelector('img').getAttribute('src'),mouthY:a.top+a.height*.76,verticalOverflow:e.scrollHeight>e.clientHeight+1,image:e.querySelector('.maintenance-aria img').naturalWidth,helmet:box(e.querySelector('.maintenance-helmet')),gradient:getComputedStyle(e).backgroundImage};});
   assert.deepEqual(result.box,[0,0,...result.viewport]);assert(result.modal&&!result.overflow&&result.gradient.includes('119, 55, 98')&&result.image===1024);assert.deepEqual(result.copy,['Usilovne pracujeme na novej verzii aplikácie.','Momentálne sa do aplikácie nedá prihlásiť.','Ďakujeme za trpezlivosť.']);assert(result.titleBox[0]>=0&&result.messageBox[0]>=0&&result.messageBox[0]+result.messageBox[2]<=width&&result.helmet[1]<result.ariaBox[1]);
   assert(result.ariaBox[0]+result.ariaBox[2]<=result.bubbleBox[0]+1&&result.bubbleBox[0]+result.bubbleBox[2]<=width&&result.bubbleBox[1]>=0&&result.bubbleBox[1]+result.bubbleBox[3]<=height+1&&!result.verticalOverflow,'side by side message must fit viewport: '+JSON.stringify(result));assert(result.pointer[0]<=result.bubbleBox[0]&&result.pointer[0]>=result.ariaBox[0]+result.ariaBox[2]-30&&Math.abs(result.pointer[1]-result.mouthY)<=19,'small left pointer points towards Aria mouth: '+JSON.stringify(result));
   assert.equal(result.tailPath,originalTail,'maintenance must reuse the actual app notice path');assert.equal(result.tailViewBox,'0 0 230 42');assert(result.weights[0][0]>=800&&result.weights[2][0]>=800&&result.weights[0][1].includes('Bella Jakarta')&&result.weights[2][1].includes('Bella Jakarta'));assert.equal(result.helmetWidth,420);assert.equal(result.ariaSource,'/customer-aria-welcome-v478.webp');assert.equal(helmetCalls,1);
   assert.equal(await page.locator('#loading').evaluate(e=>e.classList.contains('hidden')),true,'presentation is independent of loader');
   assert.equal(await page.evaluate(()=>!!localStorage.getItem('chvostikovo_customer_session')),remember,'session untouched');assert.equal(authCalls,0);assert.equal(portalCalls,remember?1:0);
   if(process.env.MAINTENANCE_SCREENSHOTS&&platform.name==='iphone-safari')await page.screenshot({path:path.join(process.env.MAINTENANCE_SCREENSHOTS,`${browser.browserType().name()}-${width}.png`),animations:'disabled'});
   assert.equal(loadCount,1);assert.deepEqual(errors,[]);return {active:true};
  }
  assert.equal(await modal.count(),0,'no presentation DOM outside explicitly enabled synthetic iOS web');assert.equal(helmetCalls,0,'hard-off and excluded clients do not request the helmet');assert.equal(loadCount,mode==='baseline'?0:1);
  if(remember){assert.equal(await page.locator('#appView').evaluate(e=>!e.classList.contains('hidden')),true);assert.equal(authCalls,0);assert.equal(portalCalls,1);}
  else{
   if(!await page.locator('#loginForm').isVisible())await page.locator('#authHaveAccountV403').click();
   await page.locator('#loginForm button[type=submit]').waitFor();
   await page.locator('#showSignup').click();assert.equal(await page.locator('#signupForm').isVisible(),true);await page.locator('#showLogin').click();
   await page.locator('#loginEmail').fill('synthetic@example.invalid');await page.locator('#loginPassword').fill('SyntheticPassword123');await page.locator('#loginForm button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#authMessage')?.textContent.includes('Nesprávny e-mail'));
   assert.equal(authCalls,1);assert.equal(portalCalls,0);assert.equal(await page.evaluate(()=>!!localStorage.getItem('chvostikovo_customer_session')),false);
  }
  const result=await page.evaluate(()=>{const isShown=id=>{const e=document.getElementById(id);return e&&!e.classList.contains('hidden')&&getComputedStyle(e).display!=='none'};const r=document.getElementById('loginForm').getBoundingClientRect();return {loading:isShown('loading'),auth:isShown('authView'),app:isShown('appView'),login:isShown('loginForm'),form:[Math.round(r.width),Math.round(r.height)],theme:document.querySelector('meta[name=theme-color]').content,session:!!localStorage.getItem('chvostikovo_customer_session')};});assert.deepEqual(errors,[]);return {result,authCalls,portalCalls};
 }finally{releaseScript();await context.close();}
}
(async()=>{for(const t of process.env.V3_ENGINE?[process.env.V3_ENGINE==='webkit'?webkit:chromium]:[chromium,webkit]){const browser=await t.launch();try{if(process.env.MAINTENANCE_LAYOUT_ONLY){const off=await scenario(browser,fixtures[0],'off');assert(off.authCalls===1&&off.portalCalls===0);const android=await scenario(browser,fixtures[4],'enabled');assert(android.authCalls===1&&android.portalCalls===0);console.log('PASS',t.name(),'hard-off iOS and forced-preview native Android request no helmet');for(const [width,height] of [[320,844],[390,844],[430,844],[844,390]]){assert.deepEqual(await scenario(browser,fixtures[0],'enabled',width,false,height),{active:true});console.log('PASS',t.name(),width,height,'side-by-side layout and pointer');}continue;}for(const platform of fixtures){const baseline=await scenario(browser,platform,'baseline');assert.deepEqual(await scenario(browser,platform,'off'),baseline,platform.name+' disabled path');const enabled=await scenario(browser,platform,'enabled');assert.deepEqual(enabled,platform.ios?{active:true}:baseline,platform.name+' explicit fixture substitution');console.log('PASS',t.name(),platform.name,'signed out baseline/off/preview');if(platform.name==='iphone-safari'){assert.deepEqual(await scenario(browser,platform,'held'),baseline,'held dormant source must not delay normal app startup');console.log('PASS',t.name(),'held asynchronous source');}}for(const platform of fixtures.filter(f=>['iphone-installed','android-native'].includes(f.name))){const baseline=await scenario(browser,platform,'baseline',390,true);assert.deepEqual(await scenario(browser,platform,'off',390,true),baseline);assert.deepEqual(await scenario(browser,platform,'enabled',390,true),platform.ios?{active:true}:baseline);console.log('PASS',t.name(),platform.name,'remembered baseline/off/preview');}for(const [width,height] of [[320,844],[430,844],[844,390]]){assert.deepEqual(await scenario(browser,fixtures[0],'enabled',width,false,height),{active:true});console.log('PASS',t.name(),width,height,'preview responsive');}}finally{await browser.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
