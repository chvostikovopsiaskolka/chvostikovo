// Genuine live layout/provider availability only. No token collection, no
// CAPTCHA solving, no contact or application submission, no analytics writes.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base='https://chvostikovo.sk';
async function verify(engine,name){
 const browser=await engine.launch();
 try{
  for(const [home,application] of [['/','/prihlaska-do-skolky/'],['/en/dog-daycare-kosice/','/en/daycare-application/']]){
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   try{
    const blockedWrites=[];
    await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
    await context.route('**/*',r=>{const req=r.request(),url=new URL(req.url());
      if(url.origin==='https://challenges.cloudflare.com')return r.continue();
      if(url.origin===base&&['GET','HEAD'].includes(req.method()))return r.continue();
      if(/\/functions\/v1\/(web-form-submit|mini-survey-submit)/.test(url.pathname)&&req.method()==='POST')blockedWrites.push(url.pathname);
      return r.abort();
    });
    const page=await context.newPage();await page.goto(base+home,{waitUntil:'domcontentloaded'});
    await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
    const mini=page.locator('[data-mini-intake]');await mini.waitFor();assert.equal(await mini.count(),1);
    await page.locator('[data-mini-announcement] a').waitFor();assert.match(await page.locator('[data-mini-announcement] a').getAttribute('href'),/#mini-zaujem$/);
    await mini.locator('.mini-intake__choices button').first().click();
    await mini.locator('[data-managed-turnstile="mini_survey"] iframe').waitFor({state:'visible',timeout:30000});
    assert.equal(await mini.locator('button[type=submit]').count(),1);
    await page.goto(base+application,{waitUntil:'domcontentloaded'});
    const form=page.locator('[data-application-form]');await form.waitFor();
    // Values are synthetic and never submitted externally. Only next-step UI
    // is exercised, with all application/lead writes blocked at context level.
    for(const [field,value] of [['pes','Fixture dog'],['plemeno','Labrador'],['vek','2 years'],['vaha','25 kg'],['povaha','Fixture only']])await form.locator('[name="'+field+'"]').fill(value);
    for(const field of ['pohlavie','kastrovana'])await form.locator('label:has(input[name="'+field+'"])').first().click();
    await form.locator('button[type=submit]:visible').click();
    await form.locator('[data-managed-turnstile="web_application"] iframe').waitFor({state:'visible',timeout:30000});
    assert.deepEqual(blockedWrites,[],'live smoke must never attempt a submission');
    console.log('PASS '+name+' '+home+' live protected widget availability; no submission');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
(async()=>{for(const [name,engine] of [['chromium',chromium],['webkit',webkit]])await verify(engine,name);})().catch(error=>{console.error(error);process.exitCode=1;});
