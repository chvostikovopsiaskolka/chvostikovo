const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const fixture=require('./liquid-v3-fixture.cjs');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const owner='synthetic-bella-owner',ordinary='synthetic-ordinary-owner';
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const design=fs.readFileSync('customer-design.js','utf8');
assert.match(design,/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/);
const syntheticDesign=design.replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+createHash('sha256').update(owner).digest('hex')+"'");
(async()=>{
 let browser;try{
 browser=await engine.launch(engine===webkit?{headless:true,executablePath:process.env.WEBKIT_PATH||undefined}:{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const [width,theme] of [[320,'dark'],[390,'light']]){
  const {context,page,errors}=await fixture(browser,2,width,engine.name(),'',{beforeNavigate:page=>page.route('**/customer-design.js*',r=>r.fulfill({body:syntheticDesign,contentType:'text/javascript'}))});
  await page.evaluate(({owner,theme})=>{
   const live=api;
   window.__preventionCalls=[];
   window.__preventionRecords={
    deworming:{valid_until:'2098-04-15',updated_at:'2025-01-15T12:00:00Z',photo_url:'https://inbox.fixture/storage/existing-photo.png'},
    external_parasites:{valid_until:null,updated_at:null,photo_url:null}
   };
   api=async body=>{
    if(!['get_passport_prevention','save_passport_prevention'].includes(body?.action))return live(body);
    window.__preventionCalls.push(body);
    if(body.dog_id!==1||state.session.user.id!==owner||!Object.hasOwn(window.__preventionRecords,body.kind))throw Error('wrong pilot scope');
    if(body.action==='save_passport_prevention'){
     if(window.__preventionFailOnce){window.__preventionFailOnce=false;throw Error('synthetic save failure');}
     const old=window.__preventionRecords[body.kind];
     window.__preventionRecords[body.kind]={valid_until:body.valid_until,updated_at:'2026-01-15T12:00:00Z',photo_url:body.photo_base64?'https://inbox.fixture/storage/new-photo.png':old.photo_url};
    }
    return {data:{...window.__preventionRecords[body.kind]}};
   };
   state.session.user.id=owner;document.documentElement.dataset.customerTheme=theme;renderAll();
  },{owner,theme});
  const trigger=page.locator('#customerPassportOpenV500');
  const dialog=page.locator('#passportPreventionDialog');
  const actions=()=>page.evaluate(()=>window.__preventionCalls);
  const rows=page.locator('#customerPassportVaccinesV501 [data-prevention-row]');
  const back=page.locator('#customerPassportBackV500');
  await trigger.waitFor();await trigger.click();
  assert.equal(await rows.count(),0,'no server flag means no editor');
  assert.equal((await actions()).length,0);
  await back.click();
  await page.evaluate(()=>{state.data.passport_prevention_pilot_dog_id=2;renderAll();});
  await trigger.click();
  assert.equal(await rows.count(),0,'selected Bella and unrelated flagged dog never match');
  assert.equal((await actions()).length,0);
  await back.click();
  await page.evaluate(()=>{state.data.passport_prevention_pilot_dog_id=1;state.selectedDogId=2;renderAll();});
  await trigger.waitFor({state:'hidden'});
  assert.equal((await actions()).length,0,'other selected dog cannot trigger a read');
  await page.evaluate(()=>{state.selectedDogId=1;renderAll();});
  await trigger.waitFor();await trigger.click();
  await rows.first().waitFor();
  assert.equal(await rows.count(),2);
  assert.equal(await rows.locator('input, img, form, time, details').count(),0,'table remains compact, no inline form or dates');
  assert.equal(await rows.first().evaluate(row=>[...row.children].map(c=>c.tagName).join('/')),'STRONG/PROGRESS/BUTTON');
  await page.waitForFunction(()=>window.__preventionCalls.length===2);
  const all=await actions();
  assert.deepEqual(all.map(({dog_id,kind})=>[dog_id,kind]),[[1,'deworming'],[1,'external_parasites']]);
  assert(await rows.first().locator('progress').evaluate(el=>el.value>0),'known record has a measurable progress bar');
  assert.equal(await rows.last().locator('progress').evaluate(el=>el.value),0);
  await rows.first().getByRole('button',{name:/Aktualizovať/}).click();
  const date=dialog.locator('input[type=date]');
  const file=dialog.locator('input[type=file]');
  await date.waitFor();
  assert.equal(await date.inputValue(),'2098-04-15');
  assert(await dialog.locator('img:not([hidden])').count(),'attached proof is shown only in the modal');
  assert.equal(await file.getAttribute('required'),null);
  await page.evaluate(()=>{window.__preventionFailOnce=true;});
  await date.fill('2098-05-01');
  await dialog.getByRole('button',{name:'Uložiť'}).click();
  await dialog.getByRole('status').getByText(/Záznam sa nepodarilo/).waitFor();
  assert.equal(await date.inputValue(),'2098-05-01','failed save retains edit');
  await dialog.getByRole('button',{name:'Uložiť'}).click();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await rows.first().locator('button').evaluate(btn=>btn===document.activeElement),true,'focus returns to its row');
  const saved=(await actions()).filter(r=>r.action==='save_passport_prevention');
  assert.equal(saved.length,2);
  assert(saved.every(r=>r.kind==='deworming'&&r.valid_until==='2098-05-01'&&!Object.hasOwn(r,'photo_base64')));
  assert.equal(await page.evaluate(()=>window.__preventionRecords.deworming.photo_url),'https://inbox.fixture/storage/existing-photo.png');
  await rows.last().getByRole('button',{name:/Aktualizovať/}).click();
  await date.waitFor();
  assert.equal(await date.inputValue(),'');
  assert.equal(await dialog.locator('img:not([hidden])').count(),0);
  await file.setInputFiles('bella-pilot-v450.webp');
  await date.fill('2098-06-10');
  await dialog.getByRole('button',{name:'Uložiť'}).click();
  await dialog.waitFor({state:'hidden'});
  const jpeg=(await actions()).at(-1);
  assert.equal(jpeg.kind,'external_parasites');
  assert.equal(jpeg.valid_until,'2098-06-10');
  const bytes=Buffer.from(jpeg.photo_base64,'base64');
  assert(bytes.length>100&&bytes[0]===0xff&&bytes[1]===0xd8,'the genuine photo pipeline submits raw JPEG base64');
  await rows.first().getByRole('button',{name:/Aktualizovať/}).click();
  await date.waitFor();
  const before=(await actions()).length;
  await page.evaluate(next=>{state.session.user.id=next;},ordinary);
  await date.fill('2098-06-12');
  await dialog.getByRole('button',{name:'Uložiť'}).click();
  assert.equal((await actions()).length,before,'stale modal cannot save after account change even with stale server flag');
  await page.evaluate(()=>renderAll());
  await dialog.waitFor({state:'hidden'});
  await trigger.waitFor({state:'hidden'});
  assert.equal(await rows.count(),0);
  assert.equal((await actions()).length,before);
  assert.deepEqual(errors,[]);
  console.log('PASS prevention gated reads, compact UI, optional JPEG, write safety and focus',engine.name(),width,theme);
  await context.close();
 }
 }finally{await browser?.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
