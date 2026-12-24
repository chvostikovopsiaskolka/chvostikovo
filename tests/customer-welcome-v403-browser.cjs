const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
(async()=>{
 const type=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 const browser=await type.launch(type===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
 try{
  for(const width of process.env.AUTH_TEST_WIDTH?[Number(process.env.AUTH_TEST_WIDTH)]:[320,360,390,430,844,1280]){
   const outboundFont=[],localFont=[];
   const {page,context,errors}=await fixture(browser,1,width,type.name(),'',{beforeNavigate:page=>{
     page.on('request',req=>{
       const u=new URL(req.url());
       if(/(^|\.)(?:googleapis|gstatic)\.com$/i.test(u.hostname)&&/font/.test(u.hostname))outboundFont.push(req.url());
       if(u.pathname==='/portal-auth-plus-jakarta.woff2')localFont.push(req.url());
     });
   }});
   assert.equal(await page.locator('#authView').getAttribute('data-auth-mode'),'login','cold unauthenticated startup opens login');
   await page.evaluate(()=>{state.session=null;showAuth('login');loading(false)});
   for(const selector of ['.auth-aria-login-v554','#authSloganV554','#loginForm','.auth-paw-cutout-v582','#authAccountSwitchV403'])assert(await page.locator(selector).isVisible(),selector);
   assert.equal(await page.locator('#authWelcomeBrandV403 img').count(),1,'retain exact original brand source for scoped menu');assert(await page.locator('#authWelcomeBrandV403').isHidden(),'bottom login wordmark removed as approved');
   assert(!await page.locator('#signupForm').isVisible());
   if(width===390){
     const result=await page.evaluate(async()=>{
       const copy='ÁäČďÉÍĽĺŇÓôŔŠťÚÝŽ € Škôlka',c=document.createElement('canvas').getContext('2d');
       const widths=[];
       for(const weight of [200,800]){
         const spec=weight+' 28px ChvoAuthJakarta';
         const faces=await document.fonts.load(spec,copy);
         if(!faces.some(face=>face.status==='loaded'&&face.weight==='200 800'))return null;
         c.font=spec;widths.push(c.measureText(copy).width);
       }
       return widths;
     });
     assert(result&&Math.abs(result[0]-result[1])>1,'the browser loads the real local range, not a single static 800 face');
     assert(localFont.length>0&&localFont.every(url=>url.startsWith('https://inbox.fixture/')),'the portal loads the local WOFF2');
     assert.deepEqual(outboundFont,[],'no Google Fonts request on customer login');
   }
   assert.equal(await page.evaluate(()=>__calls.filter(u=>u.includes('/auth/v1/')).length),0,'auth view makes no authentication request');
   const loginButton=page.locator('#showLogin'),signupButton=page.locator('#showSignup');
   assert((await loginButton.boundingBox()).width>(await signupButton.boundingBox()).width);
   await page.locator('#customerLocaleSwitchV408 summary').click();await page.locator('#customerLocaleSwitchV408 [data-customer-locale=en]').click();
   await page.waitForFunction(()=>document.querySelector('#authSloganV554')?.textContent.trim()==='Daycare in your pocket');
   await signupButton.click();
   assert((await signupButton.boundingBox()).width>(await loginButton.boundingBox()).width);
   await page.waitForFunction(()=>document.querySelector('label[for=signupPasswordAgain]')?.textContent==='Confirm password');
   assert(await page.locator('#customerLocaleSwitchV408').isVisible());
   assert.equal(await page.locator('#privacyInfoBtn').textContent(),'privacy policy');
   assert.match(await page.locator('.privacy-ack-row').textContent(),/I have read the/);
   assert(await page.locator('#signupForm').isVisible());
   assert.equal(await page.locator('#signupName').getAttribute('placeholder'),'Janko Hraško');
   assert.equal(await page.locator('#signupEmail').getAttribute('placeholder'),'jankohrasko@email.sk');
   assert.equal(await page.locator('#signupForm button[type=submit]').evaluate(el=>getComputedStyle(el).textShadow),'none');
   assert(await page.locator('.auth-aria-signup-v554').evaluate(el=>el.getBoundingClientRect().top>=0),'registration starts at Aria');
   assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),'#e1c9e6');

   for(const id of ['signupName','signupEmail','signupPhone','signupDogName','signupPassword','signupPasswordAgain'])assert(await page.locator('#'+id).isVisible(),id+' retained');
   await page.locator('#signupName').fill('Synthetic owner');
   await page.locator('#customerLocaleSwitchV408 summary').click();await page.locator('#customerLocaleSwitchV408 [data-customer-locale=sk]').click();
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
    const instruction=page.locator('#signupConfirmInstructionV554'),returnCopy=page.locator('#signupConfirmReturnV554'),help=page.locator('#signupConfirmHelpV554');
    assert.equal(await instruction.textContent(),'Kliknite na „Potvrdiť e-mail“.');
    assert.equal(await returnCopy.textContent(),'Potom sa vráťte sem a prihláste sa.');
    assert.equal(await help.textContent(),'Správa neprišla? Skontrolujte aj spam alebo si vyžiadajte nový odkaz.');
    for(const viewportWidth of [320,390,430]){
      await page.setViewportSize({width:viewportWidth,height:844});
      const hint=await help.evaluate(node=>{
        const text=document.getElementById('signupConfirmReturnV554'),before=document.getElementById('signupConfirmInstructionV554'),rect=node.getBoundingClientRect();
        return {size:parseFloat(getComputedStyle(node).fontSize),primary:parseFloat(getComputedStyle(text).fontSize),follows:text.getBoundingClientRect().top>=before.getBoundingClientRect().bottom,fit:rect.left>=0&&rect.right<=innerWidth&&node.scrollWidth<=node.clientWidth+1};
      });
      assert(hint.size>=12&&hint.size<hint.primary&&hint.follows&&hint.fit,'separate return and readable secondary help at width '+viewportWidth);
    }
    await page.setViewportSize({width,height:844});
    const weights=await page.locator('#signupConfirmV554').evaluate(card=>['#signupConfirmTitleV554','#signupConfirmAddressV554','#signupConfirmInstructionV554','#signupConfirmReturnV554','#signupConfirmHelpV554'].map(s=>Number(getComputedStyle(card.querySelector(s)).fontWeight)));
    assert(weights[0]>=750&&weights[1]>=750&&weights.slice(2).every(w=>w<weights[0]&&w<weights[1]),'signup instructions are lighter than title and shown address');
    assert(await page.locator('#signupConfirmInstructionV554').evaluate(p=>getComputedStyle(p).fontFamily!==getComputedStyle(document.getElementById('signupConfirmTitleV554')).fontFamily),'body avoids the static ExtraBold font');
    await page.screenshot({path:path.join(dir,'confirm-sent-'+type.name()+'-sk.png'),fullPage:true});
    assert(await page.locator('#customerLocaleSwitchV408').isHidden(),'language switch is absent on email confirmation');
    await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('en'));
    await page.waitForFunction(()=>document.getElementById('signupConfirmReturnV554')?.textContent==='Then return here and sign in.');
    assert.equal(await instruction.textContent(),'Click “Confirm email”.');
    assert.equal(await help.textContent(),'Didn’t get the email? Check your spam folder or request a new link.');
    await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('sk'));
    await page.waitForFunction(()=>document.getElementById('signupConfirmReturnV554')?.textContent==='Potom sa vráťte sem a prihláste sa.');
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
      const contentTypes={'/email-confirmed.html':'text/html','/email-confirmed.js':'text/javascript','/styles.css':'text/css','/customer-auth-v554.css':'text/css','/email-logo-800-v1.png':'image/png','/portal-auth-plus-jakarta.woff2':'font/woff2'};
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
      for(const locale of ['sk','en'])for(const callbackWidth of [320,390]){
        await callback.setViewportSize({width:callbackWidth,height:844});
        await callback.goto('https://inbox.fixture/email-confirmed.html?lang='+locale+'#type=signup&access_token=synthetic-fixture');
        await callback.waitForFunction(locale=>document.getElementById('confirmationTitle')?.textContent===(locale==='sk'?'Váš e-mail je potvrdený':'Your email is verified'),locale);
        assert(await callback.locator('.email-confirmation-card .auth-email-logo-v554').isVisible());
        assert(await callback.evaluate(async()=>document.fonts.load('800 28px ChvoAuthJakarta','Potvrdený €').then(faces=>faces.some(face=>face.status==='loaded'))),'email callback uses the same local family');
        assert.match(await callback.locator('#confirmationMessage').textContent(),locale==='sk'?/Vráťte sa do aplikácie/:/Return to Chvostíkovo/);
        const metrics=await callback.locator('.email-confirmation-card').evaluate(el=>{
          const title=el.querySelector('h1'),message=el.querySelector('#confirmationMessage');
          return {heading:Number(getComputedStyle(title).fontWeight),body:Number(getComputedStyle(message).fontWeight),separateFace:getComputedStyle(message).fontFamily!==getComputedStyle(title).fontFamily,gap:message.getBoundingClientRect().top-title.getBoundingClientRect().bottom,fit:document.documentElement.scrollWidth<=innerWidth,controls:el.querySelectorAll('button,a').length};
        });
        assert(metrics.heading>=750&&metrics.body<=400&&metrics.separateFace&&metrics.gap>=11&&metrics.fit&&metrics.controls===0,'clear, action-free callback hierarchy at '+locale+' '+callbackWidth);
        assert(await callback.evaluate(()=>!location.hash&&!sessionStorage.getItem('chvostikovo_customer_session')&&!localStorage.getItem('chvostikovo_customer_session')),'callback leaves no session or hash tokens');
        if(callbackWidth===390)await callback.screenshot({path:path.join(dir,'email-confirmed-'+type.name()+'-'+locale+'.png'),fullPage:true});
      }
      await callback.goto('https://inbox.fixture/email-confirmed.html?lang=en#error=expired');
      assert.match(await callback.locator('#confirmationMessage').textContent(),/invalid or has expired/);
    }finally{await callbackContext.close();}

   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');assert.deepEqual(errors,[]);
   await context.close();console.log('PASS welcome/forms/drafts/back/validation',type.name(),width);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
