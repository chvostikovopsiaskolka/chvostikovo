const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.V3_SCREENSHOTS||'/tmp/chvo-v3-screenshots';fs.mkdirSync(out,{recursive:true});
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
// The fixture already serves the real portrait. Wait for the lazy image's
// current request before decoding: WebKit can cancel an earlier pending decode.
async function waitForSignupPortrait(page){
 await page.waitForFunction(()=>{const img=document.querySelector('.auth-aria-signup-v554 img');return img?.complete&&img.naturalWidth===1024&&img.naturalHeight===893;});
}
async function coldBootProof(browser,engine){
 const records=[],failures=[],observe=process.argv.includes('--cold-observe');
 const check=(ok,message)=>{if(!ok)failures.push(message);};
 for(const width of [320,390])for(const motion of ['reduce','no-preference'])for(const asset of ['delayed','broken','late']){
  let releaseImage,requested;
  const imageGate=new Promise(resolve=>releaseImage=resolve),imageRequested=new Promise(resolve=>requested=resolve);
  let imageDone;
  const {page,context,errors}=await fixture(browser,0,width,engine,'',{
   coldBoot:true,reducedMotion:motion,beforeNavigate:async page=>{
    await page.route('**/customer-aria-welcome-v478.webp',async route=>{
     requested();await imageGate;
     if(asset==='broken')await route.fulfill({status:404,body:''});
     else await route.fulfill({path:'customer-aria-welcome-v478.webp',contentType:'image/webp',headers:{'cache-control':'no-store'}});
     imageDone=true;
    });
   }
  });
  const key=`${engine}-${width}-${motion}-${asset}`;
  const sample=()=>page.evaluate(()=>{
   const group=document.querySelector('.customer-boot-aria-v482'),head=group.querySelector('.customer-boot-portrait-v483'),image=head.querySelector('img'),bubble=group.querySelector('.customer-aria-bubble-v482'),paws=[...document.querySelectorAll('.customer-boot-paws-v474 svg')],dots=[...group.querySelectorAll('.customer-boot-dots-v474 i')];
   const visible=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.visibility==='hidden'||s.display==='none'||Number(s.opacity)===0)return false;}return true;};
   return {decoded:image.complete&&image.naturalWidth>0,head:visible(head),hat:visible(head)&&getComputedStyle(head,'::after').content!=='none',bubble:visible(bubble),paws:paws.map(e=>Number(getComputedStyle(e).opacity)),pawAnimations:paws.flatMap(e=>e.getAnimations()).length,dotAnimations:dots.flatMap(e=>e.getAnimations()).length,headAnimations:head.getAnimations().length,bubbleAnimations:bubble.getAnimations().length,loading:!document.getElementById('loading').classList.contains('hidden')};
  });
  try{
   await imageRequested;
   // Longer than the entrance: reproduces the former orphaned hat/bubble even
   // when the portrait transport has not returned a single byte.
   await page.waitForTimeout(650);
   const pending=await sample();
   check(pending.loading&&!pending.decoded&&!pending.head&&!pending.hat&&!pending.bubble,key+' orphaned decoration before image readiness');
   if(motion==='reduce')check(pending.pawAnimations===0&&pending.dotAnimations===0&&pending.headAnimations===0&&pending.bubbleAnimations===0,key+' reduced cold start must be static');
   if(process.env.V3_COLD_SCREENSHOTS)await page.screenshot({path:path.join(out,`cold-${key}-pending.png`),animations:'allow'});
   if(asset==='late'){
    // Product startup must finish while the portrait is STILL unresolved.
    await page.evaluate(()=>window.__coldBootRelease());
    await page.waitForFunction(()=>document.getElementById('loading').classList.contains('hidden'));
    check(!(await sample()).loading,key+' slow portrait held application startup');
   }
   releaseImage();
   await page.waitForFunction(()=>{const e=document.querySelector('.customer-boot-portrait-v483 img');return e.complete;});
   if(asset!=='broken')await page.locator('.customer-boot-portrait-v483 img').evaluate(e=>e.decode());
   // Capture the first reveal, then its unchanged final composition.
   if(asset==='delayed'&&!observe){
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.customer-boot-aria-v482')).visibility==='visible');
    const reveal=await sample();
    check(reveal.decoded&&reveal.head&&reveal.hat,key+' portrait/hat must share readiness');
    if(motion==='reduce')check(reveal.bubble&&reveal.headAnimations===0&&reveal.bubbleAnimations===0,key+' reduced composition must appear together statically');
    else {
     const entered=await page.locator('.customer-boot-portrait-v483').evaluate(async e=>{const a=e.getAnimations()[0];await a.ready;a.pause();a.currentTime=120;return e.getBoundingClientRect().left<e.parentElement.getBoundingClientRect().left;});
     check(entered,key+' normal entry starts only after portrait decode');
     const bubble=page.locator('.customer-boot-aria-v482 .customer-aria-bubble-v482');
     check(await bubble.evaluate(e=>{const a=e.getAnimations()[0];a.pause();a.currentTime=120;return Number(getComputedStyle(e).opacity)===0;}),key+' bubble precedes normal head entry');
     await page.locator('.customer-boot-aria-v482').evaluate(e=>e.querySelectorAll('.customer-boot-portrait-v483,.customer-aria-bubble-v482').forEach(n=>n.getAnimations().forEach(a=>a.finish())));
    }
   }
   await page.waitForTimeout(650);
   const settled=await sample();
   if(asset==='broken')check(!settled.head&&!settled.hat&&!settled.bubble,key+' broken portrait leaves orphaned decoration');
   if(asset==='delayed')check(settled.decoded&&settled.head&&settled.hat&&settled.bubble,key+' decoded composition not visible');
   if(motion==='reduce'&&asset!=='late'){
    check(settled.pawAnimations===0&&settled.dotAnimations===0,key+' reduced progress still animates');
    check(JSON.stringify(pending.paws)===JSON.stringify(settled.paws),key+' reduced paw trail changed between frames');
   }
   if(process.env.V3_COLD_SCREENSHOTS)await page.screenshot({path:path.join(out,`cold-${key}-settled.png`),animations:'allow'});
   if(asset!=='late'){
    await page.evaluate(()=>window.__coldBootRelease());
    await page.waitForFunction(()=>document.getElementById('loading').classList.contains('hidden'));
   }
   check(errors.length===0,key+' page errors: '+errors.join('; '));
   records.push({key,pending,settled,errors,imageDone});
  }finally{releaseImage();await context.close();}
 }
 fs.writeFileSync(path.join(out,`cold-${engine}.json`),JSON.stringify({records,failures},null,2));
 if(!observe)assert.deepEqual(failures,[],'real cold-start regression');
 console.log((observe?'OBSERVED':'PASS')+' real cold boot cache-miss/delayed/broken/late portrait, 320/390, reduce/normal '+engine+': '+records.length+' cases, '+failures.length+' violated expectations');
}
async function authControlFidelity(browser,engine){
 const approvedLogo=fs.readFileSync('email-logo-800-v1.png').toString('base64');
 for(const width of [320,390])for(const locale of ['sk','en'])for(const theme of ['light','dark']){
  const {page,context}=await fixture(browser,1,width,engine);
  try{
   await page.evaluate(({locale,theme})=>{
    window.ChvostikovoLocale.setLanguage(locale);showAuth('login');loading(false);
    dispatchEvent(new StorageEvent('storage',{key:'chvo.customer.theme.v1',newValue:theme}));
   },{locale,theme});
   const logo=page.locator('.auth-bottom-brand-v554 > img');
   assert.equal(await logo.getAttribute('src'),'data:image/png;base64,'+approvedLogo);
   assert.equal(await logo.getAttribute('alt'),'Chvostíkovo');
   assert.equal(await page.locator('#loginForm #resendConfirmationV418').count(),0);
   assert.equal(await page.locator('#loginForm button[type=submit]').evaluate(el=>getComputedStyle(el).textShadow),'none');
   assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),theme==='dark'?'#17131c':'#e1c9e6');
   const lang=page.locator('#customerLocaleSwitchV408');
   assert(await lang.evaluate(el=>{const pill=el.querySelector('.auth-language-pill'),summary=el.querySelector('summary');return el.tagName==='DETAILS'&&!el.open&&pill.getBoundingClientRect().width===76&&summary.getBoundingClientRect().height>=44;}));
   await lang.locator('summary').click();assert(await lang.evaluate(el=>{const option=el.querySelector('button[aria-pressed=false]'),pill=el.querySelector('.auth-language-pill'),o=option.getBoundingClientRect(),p=pill.getBoundingClientRect();return el.open&&o.height>=44&&o.width===p.width&&o.x===p.x;}));await lang.locator('summary').click();
   const selected=async(active,inactive)=>assert(await page.evaluate(([active,inactive])=>{
    const a=document.getElementById(active),b=document.getElementById(inactive),s=getComputedStyle(b);
    return a.classList.contains('active')&&!b.classList.contains('active')&&a.getBoundingClientRect().width>b.getBoundingClientRect().width*1.25&&b.scrollWidth<=b.clientWidth+1&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.boxShadow==='none';
   },[active,inactive]));
   await selected('showLogin','showSignup');
   await page.locator('#showSignup').click();await selected('showSignup','showLogin');
   await page.locator('#showLogin').click();await selected('showLogin','showSignup');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   if(width===390&&locale==='sk')await page.screenshot({path:path.join(out,'auth-fidelity-'+engine+'-'+theme+'.png'),animations:'disabled'});
  }finally{await context.close();}
 }
 console.log('PASS existing sign-in, signup and auth controls: '+engine+' 320/390, SK/EN, light/dark');
}
// Real interactive sign-in, storage and boot. Only remote data is synthetic.
async function rememberLoginProof(browser,engine){
 const secret='SyntheticRememberPassword1',sessionKey='chvostikovo_customer_session',choiceKey='chvostikovo_customer_remember_choice';
 const json=(data,status=200)=>({status,contentType:'application/json',headers:{
  'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'},body:JSON.stringify(data)});
 const cookieFreeData={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2099-01-01',push_prompt_answered_at:'2099-01-01'},dogs:[],notifications:[],passes:[],requests:[],reservations:[],messages:[],vaccinations:[],vaccination_proofs:[],availability:{days:[]}};
 for(const kind of ['yes','no','checked','failed','dismiss']){
  const context=await browser.newContext({viewport:{width:320,height:620},hasTouch:true,serviceWorkers:'block',colorScheme:kind==='yes'?'dark':'light'});
  let authCalls=0,portalCalls=0,authBody,releaseAuth;
  const waitForAuthPreview=kind==='checked'?new Promise(resolve=>{releaseAuth=resolve}):null;
  try{
   await context.addInitScript(()=>{Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true});sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');});
   await context.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.hostname==='remember.fixture'){
     const f=path.join(process.cwd(),u.pathname==='/'?'index.html':u.pathname);
     if(fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({path:f});
     return route.fulfill(json({}));
    }
    if(req.method()==='OPTIONS')return route.fulfill(json({}));
    if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'){
     authCalls++;authBody=req.postDataJSON();
     if(authCalls===1&&waitForAuthPreview)await waitForAuthPreview;
     if(kind==='failed')return route.fulfill(json({code:'invalid_credentials',msg:'Invalid login credentials'},400));
     return route.fulfill(json({access_token:'synthetic-remember',refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'synthetic-remember-owner'}}));
    }
    if(u.pathname.endsWith('/customer-portal-api')){portalCalls++;return route.fulfill(json(cookieFreeData));}
    return route.fulfill(json([]));
   });
   const open=async()=>{const p=await context.newPage();await p.goto('https://remember.fixture/');await p.waitForFunction(()=>document.querySelector('#loading').classList.contains('hidden'));return p;};
   const logIn=async(p,checked)=>{
    if(!await p.locator('#loginForm').isVisible())await p.locator('#authHaveAccountV403').click();
    await p.locator('#loginEmail').fill('Synthetic.Remember@example.invalid');
    await p.locator('#loginPassword').fill(secret);
    const checkbox=p.locator('#rememberLogin');
    if(checked)await checkbox.check();else await checkbox.uncheck();
    await p.locator('#loginForm button[type=submit]').click();
   };
   const stored=async p=>p.evaluate(({sessionKey,choiceKey,secret})=>({local:!!localStorage.getItem(sessionKey),session:!!sessionStorage.getItem(sessionKey),choice:localStorage.getItem(choiceKey),leaked:[...Object.values(localStorage),...Object.values(sessionStorage)].some(x=>String(x).includes(secret))}),{sessionKey,choiceKey,secret});
   let page=await open();
   assert.equal(await page.locator('#rememberLogin').isChecked(),true,kind+' retains previous default');
   if(kind==='yes')await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('en'));
   await logIn(page,kind==='checked');
   if(releaseAuth){
    try{
     const loader=page.locator('#loading.auth-signin-v558');
     await loader.waitFor({state:'visible'});
     assert(await loader.locator('.customer-boot-aria-v482').isHidden(),'old Aria is absent from the sign-in loader');
     const artwork=await loader.evaluate(async el=>{
      const img=el.querySelector('.bellin-mark img'),wordmark=el.querySelector('.bellin-mark div'),stage=el.querySelector('.bellin-intro');
      const paw=getComputedStyle(el.querySelector('.customer-boot-v474'),'::after');await img.decode();
      return {source:img.getAttribute('src'),sameAsset:paw.backgroundImage.includes(img.getAttribute('src')),natural:[img.naturalWidth,img.naturalHeight],width:parseFloat(paw.width),height:parseFloat(paw.height),white:/brightness\(0(?:%|\.0+)?\).*invert\(1(?:\.0+)?\)|brightness\(0(?:%|\.0+)?\).*invert\(100%\)/.test(paw.filter),gradient:getComputedStyle(el).backgroundImage.includes('linear-gradient'),stageHidden:getComputedStyle(stage).display==='none',wordmarkHidden:wordmark.getBoundingClientRect().width===0&&wordmark.getBoundingClientRect().height===0};
     });
     assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(artwork.source.split(',')[1],'base64')).digest('hex'),'1306ce0f4bff9e6f5c0bf16782638e2e1940dd74d61a8f988f3b7ec44e16cbb5','same existing exact branded PNG');
     assert(artwork.sameAsset&&artwork.natural[0]===192&&artwork.natural[1]===192&&artwork.width>=64&&artwork.width<=94&&Math.abs(artwork.width-artwork.height)<=1&&artwork.white&&artwork.gradient&&artwork.stageHidden&&artwork.wordmarkHidden,'sign-in paints the same white paw without a visible wordmark');
    }finally{releaseAuth()}
   }

   let dialog=page.locator('#rememberLoginDialogV500');
   if(kind==='failed'){
    await page.waitForFunction(()=>document.querySelector('#authMessage')?.textContent.includes('Nesprávny e-mail'));
    assert.equal(await dialog.isVisible(),false);
    assert.deepEqual(await stored(page),{local:false,session:false,choice:null,leaked:false});
    assert.equal(portalCalls,0);
   }else{
    if(kind!=='checked'){
     await dialog.waitFor({state:'visible'});
     assert.equal(await dialog.locator('h2').textContent(),kind==='yes'?'Stay signed in on this device?':'Zapamätať prihlásenie na tomto zariadení?');
     assert.deepEqual(await stored(page),{local:false,session:false,choice:null,leaked:false},'no session is persisted while choice is pending');
     assert.equal(await page.locator('#loginPassword').inputValue(),'');
     assert(await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&el.contains(document.activeElement)&&[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)}),'dialog fits 320 px with focus and touch targets');
     if(kind==='dismiss')await page.keyboard.press('Escape');
     else await dialog.locator('button[value="'+kind+'"]').click();
    }
    await page.waitForFunction(()=>!document.querySelector('#appView').classList.contains('hidden')&&document.querySelector('#loading').classList.contains('hidden'));
    const remember=kind==='yes'||kind==='checked';
    assert.deepEqual(await stored(page),{local:remember,session:!remember,choice:['yes','no'].includes(kind)?kind:null,leaked:false});
    assert.equal(authCalls,1);
    assert.equal(authBody.email,'synthetic.remember@example.invalid');
    await page.close();
    page=await open();dialog=page.locator('#rememberLoginDialogV500');
    assert.equal(await page.locator('#appView').evaluate(e=>!e.classList.contains('hidden')),remember,kind+' fresh page selection');
    assert.equal(await dialog.isVisible(),false,kind+' startup is never an interactive prompt');
    assert.equal(await page.locator('#rememberLogin').isChecked(),kind!=='no');
    if(kind==='no'){
     await logIn(page,false);
     await page.waitForFunction(()=>!document.querySelector('#appView').classList.contains('hidden')&&document.querySelector('#loading').classList.contains('hidden'));
     assert.equal(await dialog.isVisible(),false,'explicit decline suppresses the prompt after reopening');
     assert.deepEqual(await stored(page),{local:false,session:true,choice:'no',leaked:false});
     await page.close();
     page=await open();dialog=page.locator('#rememberLoginDialogV500');
     await logIn(page,true);
     await page.waitForFunction(()=>!document.querySelector('#appView').classList.contains('hidden')&&document.querySelector('#loading').classList.contains('hidden'));
     assert.equal(await dialog.isVisible(),false,'checkbox overrides earlier decline without another prompt');
     assert.deepEqual(await stored(page),{local:true,session:false,choice:'no',leaked:false});
    }
   }
  }finally{await context.close();}
 }
 console.log('PASS '+engine+' interactive remember login: accept/decline/checked/auth failure/Escape, cold restart and manual override');
}
(async()=>{
 const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{executablePath:process.env.WEBKIT_PATH||undefined});
 try{
  if(process.argv.includes('--controls-only')){await authControlFidelity(browser,engine.name());return;}
  if(process.argv.includes('--remember-only')){await rememberLoginProof(browser,engine.name());return;}
  if(process.argv.includes('--cold-only')||process.argv.includes('--cold-observe')){await coldBootProof(browser,engine.name());return;}
  if(!process.argv.includes('--aria-only'))await authControlFidelity(browser,engine.name());
  if(!process.argv.includes('--aria-only'))await rememberLoginProof(browser,engine.name());
  if(!process.argv.includes('--aria-only'))for(const width of [320,360,390,430]){
   const {page}=await fixture(browser,1,width,engine.name());
   await page.setViewportSize({width,height:540});
   const welcome=page.locator('.auth-aria-signup-v554');
   assert(await welcome.isHidden(),'signup welcome does not appear on the existing customer app');
   await page.evaluate(()=>{showAuth('signup');loading(false)});
   assert(await welcome.isVisible());
   await waitForSignupPortrait(page);
   await welcome.locator('img').evaluate(async img=>{await img.decode();await Promise.all(img.getAnimations().map(a=>a.finished.catch(()=>{})));});
   const welcomeLayout=await welcome.evaluate(el=>{
    const row=el.getBoundingClientRect(),image=el.querySelector('img'),im=image.getBoundingClientRect(),bubble=el.querySelector('p').getBoundingClientRect();
    return {decoded:image.naturalWidth===1024&&image.naturalHeight===893,portraitFits:im.left>=row.left&&bubble.left-im.right<=12&&bubble.width<=206,static:getComputedStyle(image).animationName==='none',fit:bubble.left>=0&&bubble.right<=innerWidth,controls:el.querySelectorAll('button,a,input').length,access:image.alt};
   });
   assert.deepEqual(welcomeLayout,{decoded:true,portraitFits:true,static:true,fit:true,controls:0,access:''});
   assert.equal(await welcome.locator('p').textContent(),'Už len pár údajov a ste v škôlke.');
   if(width===390){
    await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('en'));
    await page.waitForFunction(()=>document.querySelector('.auth-aria-signup-v554 p').textContent==='Just a few more details and you’re in daycare.');
    await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('sk'));
    await page.waitForFunction(()=>document.querySelector('.auth-aria-signup-v554 p').textContent==='Už len pár údajov a ste v škôlke.');
   }
   await page.locator('#signupForm [type="submit"]').scrollIntoViewIfNeeded();
   assert(await page.locator('#signupForm [type="submit"]').isVisible(),'long signup stays scrollable and submit reachable at '+width);
   const menu=await page.locator('#customerLocaleInMenuV409').evaluate(el=>({direction:getComputedStyle(el).flexDirection,align:getComputedStyle(el).alignItems}));
   assert.equal(menu.direction,'row');assert.equal(menu.align,'center');
   const ordered=await page.evaluate(()=>{const language=document.getElementById('customerLocaleInMenuV409');return document.getElementById('menuNotifications').nextElementSibling===language&&Boolean(language.compareDocumentPosition(document.getElementById('menuLogout'))&Node.DOCUMENT_POSITION_FOLLOWING)&&language.firstElementChild.matches('span')&&language.lastElementChild.classList.contains('customer-menu-locale-buttons')});
   assert(ordered,'locale below notifications, before logout, switch on the left at '+width);
   if(width===390){
    await page.evaluate(()=>{
     window.__v418AuthCalls=[];
     authFetch=async (path,opts)=>{
      __v418AuthCalls.push({path,payload:JSON.parse(opts.body)});
      if(path.includes('/token'))throw Object.assign(new Error('Email not confirmed'),{code:'email_not_confirmed',status:400});
      return {};
     };
     showAuth('login');loading(false);
    });
    assert(await welcome.isHidden(),'welcome stays absent on returning login');
    await page.locator('#loginEmail').fill('  GaJl.TEST@GMAIL.com  '.trim());
    await page.locator('#loginPassword').fill('SyntheticPassword1');
    await page.locator('#loginForm button[type="submit"]').click();
    await page.waitForFunction(()=>document.querySelector('#signupConfirmTitleV554')?.textContent.includes('E-mail ešte nie je potvrdený'));
    assert.equal(await page.evaluate(()=>__v418AuthCalls[0].payload.email),'gajl.test@gmail.com','mixed case normalized before Supabase login');
    await page.locator('#signupResendV554').click();
    await page.waitForFunction(()=>__v418AuthCalls.length===2);
    assert.equal(await page.evaluate(()=>__v418AuthCalls[1].payload.type),'signup');
    await page.locator('#signupResendV554').click();
    assert.equal(await page.evaluate(()=>__v418AuthCalls.length),2,'cooldown prevents duplicate emails');
    await page.evaluate(()=>{showAuth('signup');loading(false)});
    assert.equal(await page.locator('.password-eye-v19').count(),0,'legacy signup eye is removed');
    for(const inputId of ['signupPassword','signupPasswordAgain']){
     const input=page.locator('#'+inputId),eye=page.locator('#'+inputId+' + button.password-eye-btn');
     assert.equal(await eye.count(),1,inputId+' has exactly one shared eye');
     assert.equal(await input.getAttribute('type'),'password',inputId+' starts masked');
     await eye.click();
     assert.equal(await input.getAttribute('type'),'text',inputId+' click reveals password');
     assert.equal(await eye.getAttribute('aria-pressed'),'true',inputId+' exposed toggled state');
     await eye.click();
     assert.equal(await input.getAttribute('type'),'password',inputId+' second click masks password');
     assert.equal(await eye.getAttribute('aria-pressed'),'false',inputId+' restored toggled state');
    }
   }
   await page.close();
  }
  // Independent contexts: loading/motion/input probes cannot alter the original auth scenario.
  for(const width of [320,390])for(const locale of ['sk','en'])for(const motion of ['no-preference','reduce']){
   const {page,context,errors}=await fixture(browser,1,width,engine.name());
   try{
    await page.emulateMedia({reducedMotion:motion});
    await page.evaluate(locale=>{window.ChvostikovoLocale.setLanguage(locale);showAuth('signup');loading(false)},locale);
    const row=page.locator('.auth-aria-signup-v554'),head=row.locator('img'),bubble=row.locator('p');
    await waitForSignupPortrait(page);
    await head.evaluate(img=>img.decode());
    await page.waitForTimeout(420);
    assert.equal(await bubble.textContent(),locale==='en'?'Just a few more details and you’re in daycare.':'Už len pár údajov a ste v škôlke.');
    assert.equal(await head.evaluate(e=>getComputedStyle(e).animationName),'none');
    assert.equal(await bubble.evaluate(e=>getComputedStyle(e).textAlign),'center');
    assert.equal(await bubble.getByText(locale==='en'?/Just a few more details/:/Už len pár údajov/).count(),1);
    assert.equal(await bubble.locator('svg path').count(),1,'one unbroken fill and stroke');

    const geometry=await row.evaluate(el=>{const r=el.getBoundingClientRect(),h=el.querySelector('img').getBoundingClientRect(),b=el.querySelector('p').getBoundingClientRect(),field=document.getElementById('signupName').getBoundingClientRect();return{fit:h.left>=r.left&&b.left-h.right<=12&&b.right<=innerWidth,clear:field.top>=r.bottom,overflow:document.documentElement.scrollWidth>innerWidth}});
    assert.deepEqual(geometry,{fit:true,clear:true,overflow:false});
    await head.evaluate(e=>{window.__ariaHead=e;window.__ariaStarts=0;e.addEventListener('animationstart',()=>__ariaStarts++);});
    await page.locator('#signupName').fill('Synthetic Test');
    await page.locator('#signupEmail').fill('synthetic@example.invalid');
    await page.waitForTimeout(80);
    assert.equal(await head.evaluate(e=>e===window.__ariaHead&&window.__ariaStarts===0),true,'typing preserves the portrait without replay');
    if(motion==='no-preference')await page.screenshot({path:path.join(out,`signup-${engine.name()}-${width}-${locale}.png`),animations:'disabled'});
    // Synthetic December decoration: independent of the month CI happens to run.
    await page.evaluate(()=>{document.documentElement.classList.add('customer-boot-winter-v483');showAuth('login');loading(true);});
    const boot=page.locator('#loading .customer-boot-aria-v482');
    await boot.locator('img').evaluate(e=>e.decode());
    assert.equal(await boot.locator('.customer-boot-message-v474>span:first-child').textContent(),locale==='en'?'Just a few more steps to daycare':'Už len pár krokov a ste v škôlke');
    assert.equal(await boot.locator('.customer-boot-portrait-v483').evaluate(e=>getComputedStyle(e).animationName),motion==='reduce'?'none':'customer-aria-entry-v482');
    assert.equal(await page.locator('.customer-boot-paws-v474 svg').count(),24);
    assert.equal(await boot.locator('strong').textContent(),locale==='en'?'Just a few more steps':'Už len pár krokov');
    const finish=await boot.locator('.customer-aria-bubble-v482').evaluate(e=>{
      const path=e.querySelector('path'),stroke=getComputedStyle(path),outline=path.parentElement;
      const first=e.querySelector('strong'),last=e.querySelector('.customer-aria-copy-end-v483'),dots=e.querySelector('.customer-boot-dots-v474');
      return {ink:Number(getComputedStyle(e).fontWeight),stroke:parseFloat(stroke.strokeWidth),fill:stroke.fill,edge:stroke.stroke,shadow:getComputedStyle(outline).filter,portrait:getComputedStyle(document.querySelector('.customer-boot-portrait-v483 img')).filter,lineBreak:first.getBoundingClientRect().bottom<=last.getBoundingClientRect().top+3,dotsInline:Math.abs(dots.getBoundingClientRect().bottom-last.getBoundingClientRect().bottom)<=6};
    });
    assert(finish.ink>=750&&finish.stroke===1.65&&finish.fill==='rgb(255, 245, 218)'&&finish.edge==='rgb(199, 155, 66)'&&finish.shadow.includes('drop-shadow')&&finish.portrait.includes('drop-shadow'),'cream speech bubble keeps one softly shadowed gold border');
    assert(finish.lineBreak&&finish.dotsInline,'bold first line, closing text and dots on the second line');
    assert.equal(await boot.locator('.customer-aria-outline-v483 path').getAttribute('d'),'M40 3H211Q237 3 237 26V46Q237 69 211 69H40Q14 69 14 46V45L3 37Q1 35 3 33L14 25Q15 3 40 3Z','startup retains the exact approved winter outline');
    assert.equal(await bubble.locator('svg path').getAttribute('d'),'M37 3H214Q237 3 237 24V48Q237 69 214 69H37Q14 69 14 52C14 47 7 44 2 40Q.5 39.5 2 39C9 39 14 36 14 31V24Q14 3 37 3Z','registration uses the separately approved curved and mouth-directed continuous outline');
    await boot.evaluate(async (el,motion)=>{
     const head=el.querySelector('.customer-boot-portrait-v483'),bubble=el.querySelector('.customer-aria-bubble-v482');
     const ha=head.getAnimations()[0], ba=bubble.getAnimations()[0];
     const settled=()=>{const h=head.getBoundingClientRect(),b=bubble.getBoundingClientRect(),g=el.getBoundingClientRect();
      return h.left>=g.left&&h.left>=innerWidth*.07&&h.right-b.left>=8&&h.right-b.left<=13&&b.top>=h.top+12&&b.top<h.bottom&&b.width<=194&&b.right<=innerWidth&&getComputedStyle(el).pointerEvents==='none';
     };
     if(motion==='reduce'){
      if(ha||ba||getComputedStyle(bubble).opacity!=='1'||!settled())throw Error('reduced motion is static and visible');
     } else {
      await Promise.all([ha.ready,ba.ready]);ha.pause();ba.pause();ha.currentTime=120;ba.currentTime=120;
      if(getComputedStyle(bubble).opacity!=='0'||head.getBoundingClientRect().left>=el.getBoundingClientRect().left)throw Error('bubble has to wait until the moving head arrives');
      ha.finish();ba.finish();
      if(getComputedStyle(bubble).opacity!=='1'||!settled())throw Error('loader settles the portrait near the center with the connected bubble below its eye line');
     }
     document.querySelectorAll('.customer-boot-paws-v474 svg').forEach(e=>e.getAnimations().forEach(a=>{a.pause();a.currentTime=1200}));
    },motion);
    assert(await page.locator('.customer-boot-paws-v474 svg').evaluateAll(nodes=>nodes.some(e=>parseFloat(getComputedStyle(e).opacity)>.1)),'paws remain visible in both motion modes');
    const hat=await boot.locator('.customer-boot-portrait-v483').evaluate(e=>{const s=getComputedStyle(e,'::after'),r=e.getBoundingClientRect(),m=new DOMMatrix(s.transform);return{top:parseFloat(s.top)+.41*r.height,angle:Math.atan2(m.b,m.a)*180/Math.PI,art:s.backgroundImage,width:1.28*r.width-parseFloat(s.width),height:.70*r.height-parseFloat(s.height)};});
    assert(Math.abs(hat.top-2)<.1&&Math.abs(hat.angle+11)<.01&&Math.abs(hat.width-2)<.1&&Math.abs(hat.height-2)<.1&&hat.art.includes('svg'),'existing cold-start hat sits above the eyes and follows the head tilt: '+JSON.stringify(hat));
    await page.screenshot({path:path.join(out,`loading-${engine.name()}-${width}-${locale}-${motion}.png`),animations:'allow'});
    assert.equal(await page.evaluate(()=>{loading(false);return document.getElementById('loading').classList.contains('hidden')}),true,'loading finishes synchronously without waiting for Aria');
    assert.deepEqual(errors,[]);
    console.log('PASS Aria app portrait, copy, motion, input stability and real loading lifecycle',engine.name(),width,locale,motion);
   }finally{await context.close();}
  }
  console.log('PASS v418 signup actual scroll, menu layout + mock auth error/resend with SK on Chromium/WebKit');
  if(!process.argv.includes('--auth-only')&&!process.argv.includes('--aria-only'))await coldBootProof(browser,engine.name());
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
