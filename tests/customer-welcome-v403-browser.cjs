const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
(async()=>{
 const type=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 const browser=await type.launch(type===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
 try{
  for(const width of process.env.AUTH_TEST_WIDTH?[Number(process.env.AUTH_TEST_WIDTH)]:[320,360,390,430,844,1280]){
   const {page,context,errors}=await fixture(browser,1,width,type.name());
   assert.equal(await page.locator('#authView').getAttribute('data-auth-mode'),'login','cold unauthenticated startup opens login');
   await page.evaluate(()=>{state.session=null;showAuth('login');loading(false)});
   for(const selector of ['.auth-aria-login-v554','#authSloganV554','#loginForm','#authWelcomeBrandV403','#authAccountSwitchV403'])assert(await page.locator(selector).isVisible(),selector);
   assert.equal(await page.locator('#authWelcomeBrandV403 img').count(),1,'one full original brand mark');
   assert(!await page.locator('#signupForm').isVisible());
   assert.equal(await page.evaluate(()=>__calls.filter(u=>u.includes('/auth/v1/')).length),0,'auth view makes no authentication request');
   const loginButton=page.locator('#showLogin'),signupButton=page.locator('#showSignup');
   assert((await loginButton.boundingBox()).width>(await signupButton.boundingBox()).width);
   await page.locator('#customerLocaleSwitchV408 [data-customer-locale=en]').click();
   await page.waitForFunction(()=>document.querySelector('#authSloganV554')?.textContent.trim()==='Daycare in your pocket');
   await signupButton.click();
   assert((await signupButton.boundingBox()).width>(await loginButton.boundingBox()).width);
   await page.waitForFunction(()=>document.querySelector('label[for=signupPasswordAgain]')?.textContent==='Confirm password');
   assert(await page.locator('#customerLocaleSwitchV408').isVisible());
   assert.equal(await page.locator('#privacyInfoBtn').textContent(),'privacy policy');
   assert.match(await page.locator('.privacy-ack-row').textContent(),/I have read the/);
   assert(await page.locator('#signupForm').isVisible());
   for(const id of ['signupName','signupEmail','signupPhone','signupDogName','signupPassword','signupPasswordAgain'])assert(await page.locator('#'+id).isVisible(),id+' retained');
   await page.locator('#signupName').fill('Synthetic owner');
   await page.locator('#customerLocaleSwitchV408 [data-customer-locale=sk]').click();
   await page.waitForFunction(()=>document.querySelector('label[for=signupPasswordAgain]')?.textContent==='Zopakujte heslo');
   await loginButton.click();
   await page.locator('#loginEmail').fill('synthetic@example.invalid');
   await page.evaluate(()=>window.__loginNodeV403=document.getElementById('loginEmail'));
   await page.locator('#showSignup').click();assert.equal(await page.locator('#signupName').inputValue(),'Synthetic owner','switching preserves signup draft');
   await page.locator('#showLogin').click();assert(await page.evaluate(()=>document.getElementById('loginEmail')===__loginNodeV403),'existing form nodes retained');
   assert.equal(await page.locator('#loginEmail').inputValue(),'synthetic@example.invalid');
   await page.locator('#forgotPasswordBtn').click();assert(await page.locator('#forgotForm').isVisible());
   await page.locator('#authBackV403').click();assert(await page.locator('#loginForm').isVisible(),'forgot goes back to login');
   // Edge/system back must use the same visible close action without losing drafts.
   await page.locator('#showSignup').click();
   await page.evaluate(()=>{const start=new Event('touchstart',{bubbles:true,cancelable:true});Object.defineProperty(start,'touches',{value:[{clientX:8,clientY:160,identifier:1}]});document.body.dispatchEvent(start);const end=new Event('touchend',{bubbles:true,cancelable:true});Object.defineProperty(end,'changedTouches',{value:[{clientX:130,clientY:160,identifier:1}]});document.body.dispatchEvent(end)});
   assert(await page.locator('#loginForm').isVisible(),'edge back returns to login');
   if(width===390){
    if(process.env.NATIVE_BACK_CHECK){
     await page.locator('#showSignup').click();
     assert.equal(await page.evaluate(()=>document.dispatchEvent(new CustomEvent('chvo-native-back',{cancelable:true}))),false,'Android back handled inside auth');
     assert(await page.locator('#loginForm').isVisible());
    }
    const dir=process.env.AUTH_EVIDENCE_DIR||path.join(os.tmpdir(),'chvo-v403-auth');fs.mkdirSync(dir,{recursive:true});
    await page.screenshot({path:path.join(dir,'welcome-'+type.name()+'.png'),fullPage:true});
    await page.locator('#showSignup').click();
    await page.locator('#signupEmail').fill('synthetic@example.invalid');await page.locator('#signupPhone').fill('900000000');await page.locator('#signupDogName').fill('Synthetic dog');await page.locator('#signupPassword').fill('Synthetic1!');await page.locator('#signupPasswordAgain').fill('Different1!');await page.locator('#signupPrivacyAck').check();
    const before=await page.evaluate(()=>__calls.length);await page.locator('#signupForm [type=submit]').click();assert((await page.locator('#authMessage').textContent()).includes('Heslá sa nezhodujú.'),JSON.stringify(await page.evaluate(()=>({message:document.getElementById('authMessage').textContent,invalid:[...document.querySelectorAll('#signupForm :invalid')].map(el=>({id:el.id,message:el.validationMessage}))}))));assert.equal(await page.evaluate(()=>__calls.length),before,'password mismatch cannot submit');
    await page.evaluate(()=>{
     window.__signupV403=[];
     authFetch=async(url,options)=>{
      __signupV403.push({url,body:JSON.parse(options.body)});
      return {user:{identities:[{id:'synthetic'}]}};
     };
    });
    await page.locator('#signupPasswordAgain').fill('Synthetic1!');await page.locator('#signupForm [type=submit]').click();
    await page.waitForFunction(()=>document.getElementById('authView').dataset.authMode==='confirm');
    assert.equal(await page.locator('#signupConfirmAddressV554').textContent(),'synthetic@example.invalid');
    assert(!await page.locator('#signupForm').isVisible());assert(!await page.locator('#loginForm').isVisible());
    assert.match(await page.locator('#signupConfirmV554').textContent(),/odkaz na aktiváciu účtu/);
    await page.locator('#signupResendV554').click();
    await page.waitForFunction(()=>__signupV403.length===2);
    assert.deepEqual(await page.evaluate(()=>__signupV403[1].body),{email:'synthetic@example.invalid',type:'signup'});
    await page.locator('#signupResendV554').click();
    assert.equal(await page.evaluate(()=>__signupV403.length),2,'same anti-duplicate resend cooldown');
    await page.locator('#signupBackV554').click();
    assert.equal(await page.locator('#loginEmail').inputValue(),'synthetic@example.invalid');
    assert.equal(await page.evaluate(()=>__signupV403[0].body.data.dog_name),'Synthetic dog');
    await page.screenshot({path:path.join(dir,'login-'+type.name()+'.png'),fullPage:true});
    await page.setViewportSize({width,height:420});await page.locator('#showSignup').click();await page.locator('#signupPasswordAgain').scrollIntoViewIfNeeded();assert(await page.locator('#signupPasswordAgain').isVisible());await page.locator('#signupForm [type=submit]').scrollIntoViewIfNeeded();assert(await page.locator('#signupForm [type=submit]').isVisible());
    await page.reload();assert(await page.locator('#loginForm').isVisible(),'pending signup email bypasses welcome');
    await page.evaluate(()=>{sessionStorage.setItem('chvostikovo_verified_email_return',JSON.stringify({email:'verified@example.invalid',at:Date.now()}));localStorage.removeItem('chvostikovo_pending_login_email')});
    await page.goto('https://inbox.fixture/?email_confirmed=1');assert(await page.locator('#loginForm').isVisible());assert.equal(await page.locator('#loginEmail').inputValue(),'verified@example.invalid','verified email callback goes directly to login');
    await page.goto('https://inbox.fixture/?recovery_fixture=1#access_token=synthetic-recovery&refresh_token=synthetic-refresh&type=recovery&expires_in=3600');assert(await page.locator('#newPasswordForm').isVisible());assert(!await page.locator('#authBackV403').isVisible(),'recovery cannot be hidden behind welcome');
    await page.evaluate(()=>{
      showApp();document.getElementById('appView').inert=false;loading(false);
      ensurePhotoEditor();
      state.selectedDogId=1;state.photoEdit={};
      document.getElementById('photoCropModal').classList.remove('hidden');
      window.__photoCallsV554=0;
      api=async payload=>{if(payload.action==='upload_dog_photo'){++__photoCallsV554;await new Promise((resolve,reject)=>{window.__photoFailV554=()=>reject(Error('synthetic failure'))});}};
    });
    await page.locator('#photoCropSave').click();
    assert.equal(await page.locator('#photoCropModal').getAttribute('aria-busy'),'true');
    assert(await page.locator('#photoCropSave').isDisabled());
    assert(!await page.locator('#loading').isVisible(),'existing editor stays in place without the global paw ring');
    await page.evaluate(()=>{saveCroppedPhoto();window.__photoFailV554()});
    await page.locator('#photoCropErrorV554').waitFor();
    assert.equal(await page.evaluate(()=>__photoCallsV554),1,'duplicate upload was prevented');
    assert(await page.locator('#photoCropSave').isEnabled(),'a failed upload keeps the crop and allows retry');
    await page.evaluate(()=>{
      api=async payload=>{if(payload.action==='upload_dog_photo')++__photoCallsV554;};
      bootstrap=async()=>{};
    });
    await page.locator('#photoCropSave').click();
    await page.locator('#photoCropModal').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>__photoCallsV554),2,'successful retry closes the same crop editor');
    // Dedicated callback context: the shared portal fixture stubs window.fetch for its own data.
    // Serve only the built app's approved assets and synthetic Auth responses, never real Supabase.
    const callbackContext=await browser.newContext({serviceWorkers:'block'});
    try{
      const callback=await callbackContext.newPage();
      const contentTypes={'/email-confirmed.html':'text/html','/email-confirmed.js':'text/javascript','/styles.css':'text/css','/customer-auth-v554.css':'text/css','/email-logo-800-v1.png':'image/png'};
      await callback.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin==='https://inbox.fixture'&&Object.hasOwn(contentTypes,url.pathname)){
          await route.fulfill({contentType:contentTypes[url.pathname],body:fs.readFileSync(url.pathname.slice(1))});return;
        }
        if(url.origin==='https://tlhcqwsluyqpywymjoxn.supabase.co'&&url.pathname==='/auth/v1/user'){
          await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey,authorization','access-control-allow-methods':'GET,OPTIONS'},body:JSON.stringify({email_confirmed_at:'2099-01-01',email:'synthetic@example.invalid'})});return;
        }
        await route.abort();
      });
      await callback.goto('https://inbox.fixture/email-confirmed.html?lang=sk#type=signup&access_token=synthetic-fixture');
      await callback.waitForFunction(()=>document.getElementById('confirmationTitle')?.textContent==='Váš e-mail je potvrdený');
      assert(await callback.locator('.email-confirmation-card .auth-email-logo-v554').isVisible());
      assert.match(await callback.locator('#confirmationMessage').textContent(),/Vráťte sa do aplikácie/);
      assert(await callback.evaluate(()=>!location.hash&&!sessionStorage.getItem('chvostikovo_customer_session')&&!localStorage.getItem('chvostikovo_customer_session')),'callback leaves no session or hash tokens');
      await callback.goto('https://inbox.fixture/email-confirmed.html?lang=en#error=expired');
      assert.match(await callback.locator('#confirmationMessage').textContent(),/invalid or has expired/);
    }finally{await callbackContext.close();}

   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');assert.deepEqual(errors,[]);
   await context.close();console.log('PASS welcome/forms/drafts/back/validation',type.name(),width);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
