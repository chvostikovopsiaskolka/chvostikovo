const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const fixture=require('./liquid-v3-fixture.cjs');
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const design=fs.readFileSync('customer-design.js','utf8');const pilotHash=createHash('sha256').update('synthetic-browser').digest('hex');
const syntheticDesign=design.replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,`BELLA_PILOT_ACCOUNT_SHA256_V450='${pilotHash}'`);
const historical=[1,2].map(n=>{const body=`${n}. Synthetic historical terms\n\nPrivacy-safe fixture only.`;return {terms_version:`995.${n}`,accepted_at:`2026-10-${15+n}T19:39:00Z`,title:'Synthetic school terms',body,document_hash:createHash('sha256').update(body).digest('hex')}});
(async()=>{const browser=await engine.launch(engine===chromium?{args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH}:{});try{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[320,390,1280])){
  const surface=width<720?browser:{newContext:options=>browser.newContext({...options,hasTouch:false,isMobile:false,userAgent:undefined})};
  const {page,context,errors}=await fixture(surface,1,width,engine.name(),'',{beforeNavigate:async p=>{if(process.env.TERMS_ORDINARY!=='1')await p.route('**/customer-design.js*',r=>r.fulfill({body:syntheticDesign,contentType:'text/javascript'}))}});
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('html').getAttribute('data-bella-redesign')!==null,process.env.TERMS_ORDINARY!=='1');
  await page.evaluate(rows=>{
   const version='995.2';let accept=true;window.__termsAccepted=()=>accept;window.__setTermsAccepted=x=>{accept=x};
   const body=Array.from({length:12},(_,i)=>`${i+1}. Synthetic heading ${i+1}\n\nSynthetic content for rendering and scrolling only, without any real customer data.`).join('\n\n');
   readActiveCustomerTermsV146=async()=>({version,title:'Podmienky psej \u0161k\u00f4lky Chvost\u00edkovo',body});
   window.readCustomerTermsAcceptance=async()=>accept?{accepted_at:'2026-10-17T19:39:00Z'}:null;
   const prior=window.fetch;window.__pdfCalls=[];window.fetch=async(url,opts)=>{if(String(url).includes('portal_sync_owner_terms_v254')){assertNotReal();window.__termsSyncRequest=JSON.parse(opts.body);const v=window.__termsSyncRequest.p_terms_version;return new Response(JSON.stringify(accept&&v===version?[{dog_id:1,terms_version:v,accepted_at:'2026-10-17T19:39:00Z'}]:[]));}if(String(url).includes('portal_owner_terms_history_v256')){assertNotReal();window.__historyRequest=JSON.parse(opts.body);return new Response(JSON.stringify(rows));}return prior(url,opts)};
   function assertNotReal(){if(state.session?.user?.id!=='synthetic-browser')throw Error('wrong fixture account')}
   window.open=(url,target)=>{window.__pdfCalls.push({kind:'open',url,target});return {document:{body:{}},location:{replace(url){window.__pdfCalls.push({kind:'replace',url})}},close(){window.__pdfCalls.push({kind:'closed'})}}};
   const rawURL=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{window.__pdfCalls.push({kind:'blob',type:blob.type,size:blob.size});return rawURL(blob)};
   Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});
   const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download?.endsWith('.pdf')){window.__pdfCalls.push({kind:'download',filename:this.download});return}return click.call(this)};
  },historical);
  // The actual delayed onboarding evaluator also reads this document. Its
  // owner-sync RPC must agree with the accepted synthetic menu record, not [].
  const synchronized=await page.evaluate(()=>syncCustomerOwnerTermsV423('995.2'));
  assert.equal(synchronized[0]?.dog_id,1);assert.equal(synchronized[0]?.terms_version,'995.2');
  await page.waitForFunction(()=>performance.now()>1200&&window.__customerOnboardingCompleteV75===true&&document.getElementById('schoolTermsModal').classList.contains('hidden'));
  const menu=page.locator('#bookingDockSettingsV485');await menu.click();
  const row=page.locator('#bookingDockMenuV485').getByText('Podmienky \u0161k\u00f4lky',{exact:true});await row.click();
  const modal=page.locator('#schoolRulesModalV55[data-confirmed-sheet]:not(.hidden)'),card=modal.locator('.legal-card'),scroll=modal.locator('.school-rules-scroll-v595');await modal.waitFor();
  if(process.env.TERMS_DARK_ONLY){await page.evaluate(()=>document.documentElement.dataset.customerTheme='dark');const boxes=await modal.locator('.terms-point-v97,.terms-history-row').evaluateAll(nodes=>nodes.map(e=>({border:getComputedStyle(e).borderBottomColor,width:getComputedStyle(e).borderBottomWidth})));assert(boxes.length>=12&&boxes.every(b=>b.border==='rgba(255, 255, 255, 0.22)'&&b.width==='1px'),JSON.stringify(boxes));await modal.locator('#schoolRulesCloseV55').click();await modal.waitFor({state:'hidden'});console.log('PASS actual confirmed terms dark boundaries',engine.name(),width);await context.close();continue;}
  assert.equal(await modal.locator('.legal-kicker').isVisible(),false);assert.equal(await modal.locator('#schoolRulesDoneV55').isVisible(),false);assert.equal(await page.locator('.bottom-nav').isVisible(),false);
  const geom=await card.evaluate(e=>{const r=e.getBoundingClientRect(),c=e.querySelector('#schoolRulesCloseV55').getBoundingClientRect(),s=e.querySelector('.school-rules-scroll-v595');return {r:{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width},close:[c.width,c.height],height:innerHeight,width:innerWidth,scroll:[s.scrollHeight,s.clientHeight,s.scrollWidth,s.clientWidth]}});assert.equal(geom.r.width,width>=720?(process.env.TERMS_ORDINARY==='1'?560:400):width);assert(Math.abs(geom.r.bottom-geom.height)<=1&&geom.r.left>=0&&geom.r.right<=geom.width+1&&geom.close.every(n=>n>=44)&&geom.scroll[0]>geom.scroll[1]&&geom.scroll[2]<=geom.scroll[3]+1,JSON.stringify(geom));
  assert.equal(await modal.locator('#schoolRulesCloseV55').evaluate(e=>document.activeElement===e),true);
  assert.equal(await modal.locator('.terms-history-row').count(),2);
  assert.equal(await modal.locator('.terms-pdf-item-v595 svg').count(),2);
  const primary=modal.locator('.terms-current-pdf');
  if(process.env.TERMS_ORDINARY==='1'){
    assert.equal(await modal.locator('.terms-history').evaluate(e=>e.open),true);
    assert.equal(await primary.count(),0);
  }else{
    assert.equal(await modal.locator('.terms-history-compact>summary').count(),0);
    const meta=modal.locator('#schoolRulesTitleV55 + .school-rules-meta');
    assert.equal(await meta.locator('#schoolRulesVersionV55').innerText(),'Verzia '+historical[1].terms_version);
    const badge=meta.locator('#schoolRulesAcceptedV55');
    assert.match(await badge.innerText(),/Potvrdené dňa.*21:39/);
    assert(await badge.evaluate(e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'&&Math.abs(e.getBoundingClientRect().right-e.parentElement.getBoundingClientRect().right)<2));
    const download=primary.locator('[data-terms-pdf="1"]:not([data-open])');
    assert(await download.isVisible());
    assert(await download.evaluate(e=>{const r=e.getBoundingClientRect(),pdf=e.closest('.terms-current-pdf'),scroll=pdf.nextElementSibling,meta=pdf.previousElementSibling;
      return !e.closest('.school-rules-scroll-v595')&&scroll.classList.contains('school-rules-scroll-v595')&&meta.classList.contains('school-rules-meta')&&scroll.firstElementChild.id==='schoolRulesBodyV55'&&r.height>=44&&pdf.getBoundingClientRect().top>=meta.getBoundingClientRect().bottom-1&&pdf.getBoundingClientRect().bottom<=scroll.getBoundingClientRect().top+1;}));
    assert.deepEqual(await modal.locator('.terms-history-meta>strong').allTextContents(),['Verzia '+historical[0].terms_version]);
    assert.equal(await modal.locator('.terms-history-meta small').count(),1);
    assert(await modal.locator('.terms-history-meta small').evaluateAll(nodes=>nodes.every(e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'&&e.textContent.includes('Potvrdené dňa'))));
  }
  if(process.env.TERMS_SHOTS){fs.mkdirSync(process.env.TERMS_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.TERMS_SHOTS,`${engine.name()}-${width}-top.png`),animations:'disabled'})}
  const fixedPdfTop=await primary.count()?await primary.evaluate(e=>e.getBoundingClientRect().top):null;
  await scroll.evaluate(e=>e.scrollTop=e.scrollHeight);assert(await modal.locator('.terms-history-row').last().isVisible());
  if(fixedPdfTop!==null){assert(Math.abs(await primary.evaluate(e=>e.getBoundingClientRect().top)-fixedPdfTop)<=1);assert(await primary.locator('[data-terms-pdf]:not([data-open])').isVisible());}

  if(process.env.TERMS_SHOTS)await page.screenshot({path:path.join(process.env.TERMS_SHOTS,`${engine.name()}-${width}-pdf.png`),animations:'disabled'});
  await page.keyboard.press('Shift+Tab');assert.equal(await modal.locator('[data-terms-pdf]:not([data-open])').last().evaluate(e=>document.activeElement===e),true);await page.keyboard.press('Tab');assert.equal(await modal.locator('#schoolRulesCloseV55').evaluate(e=>document.activeElement===e),true);
  await modal.locator('[data-terms-pdf="0"][data-open]').click();await page.waitForFunction(()=>window.__pdfCalls.some(x=>x.kind==='replace'));
  await modal.locator('[data-terms-pdf="1"]:not([data-open])').click();await page.waitForFunction(()=>window.__pdfCalls.some(x=>x.kind==='download'));
  const calls=await page.evaluate(()=>window.__pdfCalls);assert.equal(calls.filter(x=>x.kind==='blob'&&x.type==='application/pdf'&&x.size>100).length,2);assert.equal(await page.evaluate(()=>window.__historyRequest.p_dog_id),1);
  await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});assert(await page.locator('.bottom-nav').isVisible());assert.equal(await menu.evaluate(e=>document.activeElement===e),true);
  await page.evaluate(()=>{window.__setTermsAccepted(false)});await menu.click();await row.click();const unconfirmed=page.locator('#schoolRulesModalV55:not(.hidden)');await unconfirmed.waitFor();assert.equal(await unconfirmed.getAttribute('data-confirmed-sheet'),null);assert(await unconfirmed.locator('#schoolRulesDoneV55').isVisible());assert.equal(await page.locator('#schoolTermsConfirm').count(),1);await unconfirmed.locator('#schoolRulesDoneV55').click();
  assert.deepEqual(errors,[]);await context.close();console.log('PASS confirmed menu sheet, geometry, two PDF versions, open/download, focus, unconfirmed gate',engine.name(),width,JSON.stringify(geom));
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
