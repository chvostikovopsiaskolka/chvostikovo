const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function passportAdminBrowser(browser,dist,post,rpc,readImage){
 const root=path.resolve(dist);
 assert.equal(JSON.parse(fs.readFileSync(path.join(root,'migration-build.json'))).network,'disabled');
 const context=await browser.newContext({viewport:{width:Number(process.env.PASSPORT_ADMIN_WIDTH||480),height:880},serviceWorkers:'block'});
 const page=await context.newPage();
 page.setDefaultTimeout(10000);
 const mime={'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!=='https://admin.fixture')return route.abort();
  if(url.pathname==='/__fixture/proof'){
   const photo=readImage(url.searchParams.get('fixture'));
   assert(photo?.length,'a signed draft resolves only to uploaded fixture bytes');
   return route.fulfill({contentType:'image/jpeg',body:photo});
  }
  const source=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!source.startsWith(root+path.sep)||!fs.existsSync(source))return route.fulfill({status:404});
  return route.fulfill({contentType:mime[path.extname(source)]||'text/html',body:fs.readFileSync(source)});
 });
 await page.exposeFunction('passportAdminApi',post);
 await page.exposeFunction('passportAdminRpc',rpc);
 await page.goto('https://admin.fixture/');
 await page.waitForFunction(()=>document.documentElement.classList.contains('chvo-v465-ready')&&window.__chvostikovoAdminRuntime);
 await page.evaluate(async()=>{
  const rt=window.__chvostikovoAdminRuntime;
  const realFetch=window.fetch;
  window.fetch=(url,options)=>{
   if(!String(url).endsWith('/functions/v1/customer-portal-api'))return realFetch(url,options);
   return window.passportAdminApi(options.headers.Authorization.slice(7),JSON.parse(options.body))
    .then(result=>new Response(JSON.stringify(result.body),{status:result.status}));
  };
  // Patch the existing client object so both the native lexical references and
  // the later runtime facade exercise the same fixture transport.
  Object.assign(rt.client,{
   auth:{getSession:async()=>({data:{session:{user:{id:'synthetic-staff-browser'},access_token:'fixture-staff'}}}),onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}}},
   rpc:(name,args)=>window.passportAdminRpc(name,args),
   from(table){
    const result={data:table==='staff'?{active:true,role:'owner'}:[],error:null};
    return {select(){return this},eq(){return this},order(){return this},limit(){return this},in(){return this},gte(){return this},lte(){return this},maybeSingle:async()=>result,single:async()=>result,then(ok,fail){return Promise.resolve(result).then(ok,fail)}};
   },
  });
  document.getElementById('loginView').classList.add('hidden');
  document.getElementById('appBoot')?.remove();
  document.getElementById('mainView').classList.remove('hidden','loading');
  document.getElementById('bottomNav').classList.remove('hidden');
  for(const tab of ['today','week','dogs','stats','menu','social','campaigns'])document.getElementById(tab+'Section')?.classList.toggle('hidden',tab!=='today');
  rt.state.currentTab='today';
  rt.state.dogs=[{id:1,name:'Synthetic Dog',active:true}];
  window.__chvostikovoAdminDataReadyV63=true;
  await window.refreshAdminDashboardV63?.();
 });
 const group=page.locator('#vaccReviewCardV290 details').filter({hasText:'Synthetic Dog'});
 return {context,page,group,async open(){
  const modal=page.locator('#adminDashboardModalV41');
  if(await modal.isVisible())await page.locator('#adminDashboardModalCloseV41').click();
  const entry=page.locator('#chvoOverviewV426 [data-v426-source="vaccinations"]');
  await entry.click();
  await group.waitFor();
  if(!await group.evaluate(el=>el.open))await group.locator('summary').click();
 }};
};
