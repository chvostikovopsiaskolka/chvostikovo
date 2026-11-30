/* v436 poll regression: direct poll UI + already-voted compact Menu (including native WebView). */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
(async()=>{
 const root=path.resolve(__dirname,'..');
 const original=fs.readFileSync(path.join(root,'customer-polls-pilot-v432.js'),'utf8');
 const css=fs.readFileSync(path.join(root,'customer-polls-pilot-v432.css'),'utf8');
 const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const version=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
 assert.match(version.build,/^v[0-9]+$/);
 assert.match(version.version,/^[0-9]+\.[0-9]+\.[0-9]+$/);
 assert.ok(index.includes('/customer-polls-pilot-v432.js?v='+version.build));
 assert.ok(index.includes('/customer-polls-pilot-v432.css?v='+version.build));
 assert.ok(sw.includes('portal-shell-'+version.build));
 assert.match(original,/portal_poll_votes_v433/);
 assert.match(original,/ensureCustomerSessionV357/);
 assert.doesNotMatch(original,/localStorage\.setItem|service_role|admin\.rpc/);
 const source=original;
 assert.doesNotMatch(source,/data\.pollExpand|matchesOwner/);
 assert.match(source,/pollPlus|pollMinus/);
 const html=[
  '<!doctype html><html class="customer-design"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
  '<style>body{font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:10px;background:#fcefee}',
  '#menuTab .customer-menu-group{display:block;min-height:55px;margin:0 0 10px;background:#fff;border-radius:16px;padding:8px}',
  '.customer-social-v223{padding:12px;background:#fff}',
  '.bottom-nav{position:fixed;bottom:0;left:0;right:0;height:60px;background:#fff;display:flex;align-items:center;justify-content:center}',
  '</style><style>',css,'</style></head><body>',
  '<section id="bookingTab"><div id="upcomingBookings"></div><section id="customerNoticeOverviewV376">Oznamy</section></section>',
  '<section id="menuTab"><h1>Menu</h1><details id="menuDogGroup" class="customer-menu-group">',
  '<summary>Môj psík</summary><button id="menuBulletinV229">Oznamy</button></details>',
  '<button id="menuContact" class="customer-menu-group">Moje kontaktné údaje</button>',
  '<details id="menuSettingsGroup" class="customer-menu-group"><summary>Nastavenia</summary></details>',
  '<button id="menuMessage" class="customer-menu-group">Správy</button>',
  '<div class="customer-social-v223">Sociálne siete</div></section>',
  '<div class="bottom-nav"><button id="navDog">Menu</button></div>',
  '<button data-customer-locale="en">English</button>',
  '<script>',
  'const SUPABASE_URL="https://synthetic.supabase.co",SUPABASE_KEY="synthetic-anon";',
  'window.__hooks={};window.__lang="sk";window.__calls=[];',
  'window.state={session:{user:{id:new URLSearchParams(location.search).get("account")||"synthetic-customer-school-v433"},access_token:"synthetic-token"},data:{dogs:[]}};',
  'window.addCustomerHook=(name,fn)=>{(window.__hooks[name]??=[]).push(fn)};',
  'window.switchTab=tab=>{window.__selectedTab=tab};',
  'window.ChvostikovoLocale={getLanguage:()=>window.__lang};',
  'window.ensureCustomerSessionV357=async()=>window.state.session;',
  'window.customerReadJsonV391=async(url,id)=>{',
  ' let rows=[];const vote=JSON.parse(localStorage.getItem("__synthetic_server_vote_v433")||"null");',
  ' if(url.includes("/portal_polls_v433?")&&(id==="synthetic-customer-school-v433"||id==="synthetic-owner-preview"))rows=[{id:window.__newPoll?"new-poll-test":"poll-test",title:"Škôlkarsky kalendár",question:"Mali by ste záujem o kalendár Chvostíkova?",description:"Pripravujeme nápad na kalendár so škôlkarmi. Chceli by sme ním podporiť OZ Zvieratá východu.",price_note:"Predbežná cena je 15 € za kus. Celý výťažok poputuje OZ Zvieratá východu."}];',
  ' if(url.includes("/portal_poll_votes_v433?"))rows=(vote||id==="synthetic-owner-preview")?[{id:"vote1",poll_id:"poll-test"}]:[];',
  ' if(url.includes("/portal_poll_options_v433?"))rows=[{id:"yes",label:"Áno, mám záujem",position:1,asks_quantity:true},{id:"no",label:"Nie, nemám záujem",position:2,asks_quantity:false}];',
  ' window.__calls.push({type:"read",url,id});return {response:{ok:true,status:200},rows};',
  '};',
  'window.fetch=async(url,options)=>{if(!String(url).includes("/portal_poll_votes_v433")||options.method!=="POST")throw new Error("Unexpected API call");',
  ' const data=JSON.parse(options.body);window.__calls.push({type:"write",data});',
  ' localStorage.setItem("__synthetic_server_vote_v433",JSON.stringify(data));',
  ' return {ok:true,status:201};};',
  '</script><script src="/pilot.js"></script></body></html>'
 ].join('');
 const server=http.createServer((req,res)=>{
  if(req.url.startsWith('/pilot.js')){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});res.end(source);return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch({headless:true});
 try{
  for(const width of [320,360,375,390,430]){
   const context=await browser.newContext({viewport:{width,height:750}});
   const page=await context.newPage();
   await page.goto(url);
   const bubble=page.locator('#customerPollMenuV432');
   await bubble.locator('[data-poll-choice="yes"]').waitFor();
   assert.equal(await bubble.locator('[data-poll-expand]').count(),0);
   assert.match(await bubble.textContent(),/Škôlkarsky kalendár/);
   assert.equal(await bubble.locator('h2').evaluate(el=>getComputedStyle(el).color),'rgb(17, 17, 17)');
   assert.equal(await page.locator('#customerPollOverviewV432').count(),0);
   assert.equal(await bubble.evaluate(el=>el.parentElement.id==='bookingTab'&&el.previousElementSibling.id==='customerNoticeOverviewV376'),true);
   await page.evaluate(()=>document.getElementById('customerNoticeOverviewV376').remove());
   await page.evaluate(()=>window.customerPollRefreshLayoutV454());
   assert.equal(await bubble.evaluate(el=>el.previousElementSibling.id),'upcomingBookings');
   await page.evaluate(()=>{window.customerBellaPilotEnabledV453=()=>true;window.customerOverviewPilotEnabledV457=()=>true;const s=document.createElement('div');s.id='bellaOverviewScrollV454';s.style.cssText='height:140px;overflow:auto';const spacer=document.createElement('div');spacer.style.height='300px';s.append(spacer);document.getElementById('bookingTab').append(s);window.__pollNode=document.getElementById('customerPollMenuV432');window.customerPollRefreshLayoutV454();});
   assert.equal(await bubble.evaluate(el=>el===window.__pollNode&&el.parentElement.id==='bellaOverviewScrollV454'),true);
   assert.equal(await page.evaluate(()=>window.customerPollPriorityV454()?.id),'poll-test');
   await page.evaluate(()=>window.customerPollOpenOverviewV454());
   await page.waitForFunction(()=>document.getElementById('bellaOverviewScrollV454').scrollTop>200);
   await page.evaluate(()=>{window.customerBellaPilotEnabledV453=()=>false;window.customerOverviewPilotEnabledV457=()=>false;window.customerPollRestoreMenuV454();document.getElementById('bellaOverviewScrollV454').remove();window.scrollTo(0,0);});
   assert.equal(await bubble.evaluate(el=>el===window.__pollNode&&el.parentElement.id==='bookingTab'),true);
   assert.equal(await page.locator('#customerMenuPrimaryV432>.customer-menu-group').count(),4);
   assert.equal(await page.locator('#customerPollNavBadgeV432').isVisible(),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.equal(await bubble.locator('[data-poll-expand]').count(),0);
   assert.match(await bubble.textContent(),/Zvieratá východu/);
   assert.match(await bubble.textContent(),/15 € za kus/);
   await bubble.locator('[data-poll-choice="yes"]').click();
   const quantity=bubble.locator('#customerPollQuantityV433');
   assert.equal(await quantity.textContent(),'1');
   const outline=await bubble.locator('.customer-poll-stepper-v434').evaluate(group=>{
    const [minus,count,plus]=group.children;
    const rect=node=>node.getBoundingClientRect();
    const border=node=>Number.parseFloat(getComputedStyle(node).borderLeftWidth)||0;
    return {frame:border(group),minus:border(minus),count:border(count),plus:border(plus),
     order:rect(minus).right<rect(count).left&&rect(count).right<rect(plus).left,
     touch:Math.min(rect(minus).width,rect(minus).height,rect(plus).width,rect(plus).height)};
   });
   assert.equal(outline.frame,0);
   assert.ok(outline.minus>=1&&outline.plus>=1);
   assert.equal(outline.count,0);
   assert.equal(outline.order,true);
   assert.ok(outline.touch>=44);
   assert.equal(await bubble.locator('[data-poll-minus]').isDisabled(),true);
   await bubble.locator('[data-poll-plus]').click();
   await bubble.locator('[data-poll-plus]').click();
   assert.equal(await quantity.textContent(),'3');
   assert.equal(await bubble.locator('.customer-poll-quantity-controls-v434').evaluate(el=>getComputedStyle(el).display),'flex');
   await bubble.locator('[data-poll-submit]').click();
   await bubble.locator('.customer-poll-complete-v432').waitFor();
   assert.match(await bubble.textContent(),/Ďakujeme za váš hlas!/);
   const posted=await page.evaluate(()=>window.__calls.filter(v=>v.type==='write'));
   assert.equal(posted.length,1);
   assert.equal(posted[0].data.quantity,3);
   assert.equal(posted[0].data.option_id,'yes');
   assert.equal(await page.locator('#customerPollNavBadgeV432').isVisible(),false);
   await bubble.locator('[data-poll-done]').click();
   await page.waitForFunction(()=>!document.querySelector('#customerPollMenuV432'));
   assert.equal(await page.locator('#customerMenuPrimaryV432>.customer-menu-group').count(),4,
     'standard compact Menu must remain after an owner votes');
   assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('customer-menu-compact-v436')),true);
   assert.equal(await page.locator('#customerPollNavBadgeV432').count(),0,
     'already-voted owner must not have an unread poll badge');

   await page.reload();
   await page.waitForFunction(()=>!!document.querySelector('#customerMenuPrimaryV432')&&!document.querySelector('#customerPollMenuV432'));

   assert.equal(await page.locator('#customerPollMenuV432').count(),0);
   assert.equal(await page.locator('#customerMenuPrimaryV432>.customer-menu-group').count(),4,
     'compact Menu remains after native WebView relaunch / page reload');
   assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('customer-menu-compact-v436')),true);
   await page.evaluate(()=>{window.state.session.user.id="outsider-v433";window.__hooks.afterBootstrap.forEach(fn=>fn())});
   await bubble.waitFor({state:'detached'});
   await page.locator('#customerMenuPrimaryV432').waitFor();
   assert.equal(await page.locator('#customerMenuPrimaryV432>.customer-menu-group').count(),4,
     'switching to a non-targeted account must retain standard compact Menu');
   assert.equal(await page.locator('#customerPollNavBadgeV432').count(),0);
   const outsider=await context.newPage();
   await outsider.goto(url+'?account=outsider-v433');
   await outsider.waitForTimeout(60);
   assert.equal(await outsider.locator('#customerPollMenuV432').count(),0);
   await outsider.locator('#customerMenuPrimaryV432').waitFor();
   assert.equal(await outsider.locator('#customerMenuPrimaryV432>.customer-menu-group').count(),4,
     'all logged-in customers must receive the new compact Menu even with no polls');
   assert.equal(await outsider.locator('.customer-social-v223').evaluate(el=>Boolean(document.querySelector('#customerMenuPrimaryV432').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)),true);
   assert.equal(await outsider.evaluate(()=>document.documentElement.classList.contains('customer-menu-compact-v436')),true);
   assert.equal(await outsider.locator('#customerPollNavBadgeV432').count(),0);
   assert.equal(await outsider.evaluate(()=>window.__calls.some(c=>c.type==='write')),false);
   await context.close();
   console.log((process.env.V3_ENGINE||'chromium')+' v436 poll '+width+'px PASS');
  }
  const previewContext=await browser.newContext({viewport:{width:320,height:780}});
  const previewPage=await previewContext.newPage();await previewPage.goto(url+'?account=synthetic-owner-preview');
  const preview=previewPage.locator('#customerPollMenuV432');
  await previewPage.waitForFunction(()=>window.__calls.some(x=>x.type==='read'&&x.url.includes('/portal_poll_votes_v433?')));
  assert.equal(await preview.count(),0,'already-voted owner has no poll, just like every customer');
  assert.equal(await previewPage.locator('#customerPollNavBadgeV432').count(),0);
  assert.equal(await previewPage.evaluate(()=>window.__calls.some(x=>x.url?.includes('/portal_poll_options_v433?'))),false,'do not load options for completed polls');
  await previewPage.evaluate(()=>{window.__newPoll=true;window.__hooks.afterSwitchTab.forEach(fn=>fn('booking'))});
  await preview.locator('[data-poll-choice="yes"]').waitFor();
  assert.equal(await preview.locator('[data-poll-choice="yes"]').isEnabled(),true,'owner can participate in a genuinely new poll normally');
  assert.equal(await preview.locator('.customer-poll-preview-v463').count(),0);
  assert.equal(await previewPage.evaluate(()=>window.__calls.filter(x=>x.type==='write').length),0);
  await previewPage.evaluate(()=>{window.state.session.user.id='outsider-v433';window.__hooks.afterBootstrap.forEach(fn=>fn())});
  await preview.waitFor({state:'detached'});await previewContext.close();
  const context=await browser.newContext({viewport:{width:390,height:780}});
  const page=await context.newPage();
  await page.goto(url);
  await page.locator('[data-poll-choice="no"]').waitFor();
  await page.evaluate(()=>{window.__lang="en";document.querySelector('[data-customer-locale="en"]').click()});
  await page.waitForFunction(()=>document.querySelector('#customerPollMenuV432')?.textContent.includes('Poll'));
  await page.locator('[data-poll-choice="no"]').click();
  await page.locator('.customer-poll-complete-v432').waitFor();
  const rows=await page.evaluate(()=>window.__calls.filter(x=>x.type==='write'));
  assert.equal(rows.length,1);
  assert.equal(rows[0].data.quantity,null);
  assert.equal(rows[0].data.option_id,'no');
  assert.match(await page.locator('#customerPollMenuV432').textContent(),/Thank you for voting!/);
  await context.close();
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1});
