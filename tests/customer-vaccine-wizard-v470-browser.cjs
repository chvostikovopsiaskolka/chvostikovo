const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
(async()=>{
 const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch(engine===chromium?{args:['--no-sandbox']}:{});
 try{
 for(const dogs of [1,2])for(const width of [320,390,430]){
  const {page,context,errors}=await require('./liquid-v3-fixture.cjs')(browser,dogs,width,engine.name());
  try{
   await page.evaluate(()=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};bratislavaToday=()=> '2026-11-30';state.selectedDogId=1;state.data.vaccination_proofs=[{id:101,dog_id:1,storage_path:'fixture-one',image_url:'https://inbox.fixture/storage/proof-1.png'}];state.data.vaccinations=state.data.vaccinations.map(v=>Number(v.dog_id)===1?{...v,valid_until:'2026-11-30'}:v);state.data.visits=[{dog_id:1,visit_date:'2026-11-29'}];window.customerVaccineRenewalRefreshV470();openDogDetails('vaccinations',false,'summary');});
   const modal=page.locator('#dogDetailsModal'),next=page.locator('#vaccWizardNextV470'),del=page.locator('.vacc-proof-delete-v470');
   assert.equal(await modal.getAttribute('data-vaccine-view'),'summary');assert(await page.locator('#rabiesUntil').isDisabled());assert(await del.isHidden());
   await page.locator('#vaccWizardEditV470').click();assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');assert(await next.isEnabled());assert(await page.locator('#rabiesUntil').isHidden());
   const box=await del.boundingBox();assert(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1);
   await page.evaluate(()=>{api=async p=>{window.deleted=p;return {data:{proofs:[]}}}});
   page.once('dialog',d=>d.accept());await del.click();await page.waitForFunction(()=>state.data.vaccination_proofs.length===0);assert(await next.isDisabled());
   await page.evaluate(()=>{v105PrepareProof=async()=>({dataUrl:'data:image/jpeg;base64,fixture'});api=()=>new Promise(r=>window.finishVaccineUpload=r);window.pendingVaccine=addVaccinationProofFilesV104([{name:'fixture.jpg'}]);});
   await page.waitForFunction(()=>typeof window.finishVaccineUpload==='function');assert(await next.isDisabled());assert.equal(await next.getAttribute('aria-busy'),'true');
   await page.evaluate(async()=>{window.finishVaccineUpload({data:{proofs:[{id:102,dog_id:1,storage_path:'fixture-new',image_url:'https://inbox.fixture/storage/proof-2.png'}]}});await window.pendingVaccine;});
   await page.waitForFunction(()=>!document.getElementById('vaccWizardNextV470').disabled);await next.click();assert.equal(await modal.getAttribute('data-vaccine-view'),'dates');assert(await page.locator('#rabiesUntil').isEnabled());assert(await del.isHidden());
   await page.locator('#vaccWizardBackV470').click();assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');
   await page.evaluate(()=>{closeDogDetails(true);window.customerVaccineRenewalRefreshV470()});assert(await page.locator('#customerVaccineRenewalV470 button').first().isVisible());await page.locator('#customerVaccineRenewalV470 button').first().click();assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');assert.equal(await page.locator('#dogId').inputValue(),'1');
   if(dogs===2){
    await page.evaluate(()=>{closeDogDetails(true);bratislavaClockV95=()=>({date:'2026-11-30',minutes:660});state.data.vaccinations=state.data.vaccinations.map(v=>({...v,valid_until:'2026-11-29'}));state.data.vaccination_proofs=[{id:102,dog_id:1,storage_path:'fixture-one',image_url:'https://inbox.fixture/storage/proof-2.png'},{id:201,dog_id:2,storage_path:'fixture-two',image_url:'https://inbox.fixture/storage/proof-3.png'}];window.customerVaccineRenewalRefreshV470();window.savedV470=[];api=async p=>{if(p.action==='save_dog'){window.savedV470.push(p.dog_id);return {data:{vaccinations_atomic_v287:true}}}return {data:{}}};});
    const card=page.locator('#customerVaccineRenewalV470');assert.equal(await card.count(),1);assert.equal(await card.locator('button').count(),1);assert.equal(await card.locator('h2').count(),1);assert.match(await card.textContent(),/Bella/);assert.match(await card.textContent(),/Iris/);
    await card.locator('button').click();assert.equal(await page.locator('#dogId').inputValue(),'1');assert.match(await page.locator('#vaccWizardDogV470').textContent(),/Bella.*1 z 2/);assert.equal(await page.locator('#vaccProofCurrentV104 img').count(),1);
    await next.click();await page.evaluate(async()=>{for(const id of ['rabiesUntil','infectiousUntil','kennelUntil'])$(id).value='2099-12-31';await saveDog({preventDefault(){}});});
    assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');assert.equal(await page.locator('#dogId').inputValue(),'2');assert.match(await page.locator('#vaccWizardDogV470').textContent(),/Iris.*2 z 2/);assert.deepEqual(await page.evaluate(()=>window.savedV470),[1]);assert.equal(await page.locator('#vaccProofCurrentV104 img').count(),1);assert.match(await page.locator('#vaccProofCurrentV104 img').getAttribute('src'),/proof-3/);
    await page.evaluate(async()=>{api=async()=>{throw Error('Fixture second upload failed')};try{await addVaccinationProofFilesV104([{name:'second.jpg'}])}catch(_){};});assert(await next.isDisabled());assert.equal(await page.locator('#dogId').inputValue(),'2');
    await page.evaluate(()=>{api=async p=>p.action==='upload_vaccination_proofs'?{data:{proofs:[...state.data.vaccination_proofs.filter(x=>x.dog_id===2),{id:202,dog_id:2,storage_path:'second-new',image_url:'https://inbox.fixture/storage/proof-4.png'}]}}:p.action==='save_dog'?(window.savedV470.push(p.dog_id),{data:{vaccinations_atomic_v287:true}}):{data:{}};});
    await page.locator('#vaccProofReplaceV104').click();await page.waitForFunction(()=>!document.getElementById('vaccWizardNextV470').disabled);await next.click();await page.evaluate(async()=>{for(const id of ['rabiesUntil','infectiousUntil','kennelUntil'])$(id).value='2099-12-31';await saveDog({preventDefault(){}});});
    assert(await modal.isHidden());assert.equal(await card.count(),0);assert.deepEqual(await page.evaluate(()=>window.savedV470),[1,2]);assert.equal(await page.evaluate(()=>vaccineRenewalQueueV470),null);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
  console.log('PASS unified vaccination wizard',engine.name(),dogs,width);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
