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
   assert.equal(await modal.getAttribute('data-vaccine-view'),'summary');assert(await page.locator('#rabiesUntil').isDisabled());assert(await page.locator('#rabiesUntil').isHidden());assert(await del.isHidden());
   assert.equal(await page.locator('#dogDetailsTitle').textContent(),dogs===1?'Očkovania':'Očkovania · Bella');
   assert(await page.locator('#rabiesStatusV96 .vacc-expiry-track-v471').isVisible());assert.match(await page.locator('#rabiesStatusV96 .vacc-expiry-date-v471').textContent(),/Platnosť do/);
   await page.evaluate(()=>{state.data.vaccination_proofs.push({id:103,dog_id:1,storage_path:'fixture-extra',image_url:'https://inbox.fixture/storage/proof-extra.png'});renderVaccinationProofsV104(1);});
   const gridGeometry=()=>{const tiles=[...document.querySelectorAll('#vaccProofCurrentV104 .vacc-proof-row-v470')];const [a,b]=tiles.map(t=>t.getBoundingClientRect());return {sameRow:Math.abs(a.top-b.top)<2,sideBySide:a.right<=b.left,within:b.right<=innerWidth,overflow:document.querySelector('#vaccProofCurrentV104').scrollWidth>document.querySelector('#vaccProofCurrentV104').clientWidth+2};};
   assert.deepEqual(await page.evaluate(gridGeometry),{sameRow:true,sideBySide:true,within:true,overflow:false});
   await page.evaluate(()=>{state.data.vaccination_proofs=state.data.vaccination_proofs.filter(p=>p.id!==103);renderVaccinationProofsV104(1);});
   await page.locator('#vaccWizardEditV470').click();assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');assert(await next.isEnabled());assert(await page.locator('#rabiesUntil').isHidden());
   assert.equal(await page.locator('#vaccWizardStepV470').textContent(),'Krok 1 z 2');assert.equal(await page.locator('#vaccProofMessageV104').textContent(),'');
   const box=await del.boundingBox();assert(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1);
   const tile=await page.locator('#vaccProofCurrentV104 .vacc-proof-row-v470').boundingBox();assert(box.x>=tile.x&&box.x+box.width<=tile.x+tile.width+1&&box.y>=tile.y&&box.y-tile.y<8);
   await page.evaluate(()=>{api=async p=>{window.deleted=p;return {data:{proofs:[]}}}});
   page.once('dialog',d=>d.accept());await del.click();await page.waitForFunction(()=>state.data.vaccination_proofs.length===0);assert(await next.isDisabled());
   await page.evaluate(()=>{v105PrepareProof=async()=>({dataUrl:'data:image/jpeg;base64,fixture'});api=()=>new Promise(r=>window.finishVaccineUpload=r);window.pendingVaccine=addVaccinationProofFilesV104([{name:'fixture.jpg'}]);});
   await page.waitForFunction(()=>typeof window.finishVaccineUpload==='function');assert(await next.isDisabled());assert.equal(await next.getAttribute('aria-busy'),'true');
   await page.evaluate(async()=>{window.finishVaccineUpload({data:{proofs:[{id:102,dog_id:1,storage_path:'fixture-new',image_url:'https://inbox.fixture/storage/proof-2.png'}]}});await window.pendingVaccine;});
   await page.waitForFunction(()=>!document.getElementById('vaccWizardNextV470').disabled);await next.click();assert.equal(await modal.getAttribute('data-vaccine-view'),'dates');assert(await page.locator('#rabiesUntil').isEnabled());assert(await del.isHidden());assert.equal(await page.locator('#vaccWizardStepV470').textContent(),'Krok 2 z 2');assert(await page.locator('#rabiesStatusV96').isHidden());assert(await page.locator('#infectiousStatusV96').isHidden());
   const dateGeometry=await page.evaluate(()=>{const input=$('infectiousUntil').getBoundingClientRect(),hint=document.querySelector('.vaccine-disease-hint-v96').getBoundingClientRect();return {hintLeft:hint.right<=input.left+1,noOverflow:input.right<=innerWidth,hintWidth:hint.width};});assert(dateGeometry.hintLeft&&dateGeometry.noOverflow&&dateGeometry.hintWidth>0,JSON.stringify(dateGeometry));
   await page.locator('#vaccWizardBackV470').click();assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');
   await page.evaluate(()=>{closeDogDetails(true);state.data.vaccinations=state.data.vaccinations.map(v=>({...v,valid_until:'2099-12-31'}));state.data.vaccination_proofs=Array.from({length:state.data.dogs.length},(_,i)=>({id:102+i,dog_id:i+1,storage_path:'fixture-new',image_url:'https://inbox.fixture/storage/proof-2.png'}));window.customerVaccineRenewalRefreshV470();});
   assert.equal(await page.locator('#customerVaccineRenewalV470').count(),0);
   await page.evaluate(()=>{state.data.vaccinations=state.data.vaccinations.filter(v=>v.dog_id!==1);window.customerVaccineRenewalRefreshV470();});
   assert.match(await page.locator('#customerVaccineRenewalV470 h2').textContent(),/Doplňte očkovania/);assert.match(await page.locator('#customerVaccineRenewalV470').textContent(),/pre sprístupnenie rezervácií/);
   await page.evaluate(()=>{state.data.vaccinations.push(...['rabies','infectious','kennel_cough'].map((vaccination_type,i)=>({dog_id:1,vaccination_type,valid_until:['2026-11-29','2026-12-07','2026-12-08'][i]})));window.customerVaccineRenewalRefreshV470();});
   assert.match(await page.locator('#customerVaccineRenewalV470 h2').textContent(),/Aktualizujte očkovania/);assert.match(await page.locator('.vacc-renewal-expired-v471 strong').textContent(),/Besnota/);assert.match(await page.locator('.vacc-renewal-upcoming-v471 strong').textContent(),/Infekčné ochorenia/);assert.doesNotMatch(await page.locator('#customerVaccineRenewalV470').textContent(),/Kotercový kašeľ/);
   assert(await page.locator('#customerVaccineRenewalV470 button').first().isVisible());await page.locator('#customerVaccineRenewalV470 button').first().click();assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');assert.equal(await page.locator('#dogId').inputValue(),'1');
   if(dogs===2){
    await page.evaluate(()=>{closeDogDetails(true);bratislavaClockV95=()=>({date:'2026-11-30',minutes:660});state.data.vaccinations=state.data.vaccinations.map(v=>({...v,valid_until:'2026-11-29'}));state.data.vaccination_proofs=[{id:102,dog_id:1,storage_path:'fixture-one',image_url:'https://inbox.fixture/storage/proof-2.png'},{id:201,dog_id:2,storage_path:'fixture-two',image_url:'https://inbox.fixture/storage/proof-3.png'}];window.customerVaccineRenewalRefreshV470();window.savedV470=[];api=async p=>{if(p.action==='save_dog'){window.savedV470.push(p.dog_id);return {data:{vaccinations_atomic_v287:true}}}return {data:{}}};});
    const card=page.locator('#customerVaccineRenewalV470');assert.equal(await card.count(),1);assert.equal(await card.locator('button').count(),1);assert.equal(await card.locator('h2').count(),1);assert.match(await card.textContent(),/Bella/);assert.match(await card.textContent(),/Iris/);
    await card.locator('button').click();assert.equal(await page.locator('#dogId').inputValue(),'1');assert.equal(await page.locator('#dogDetailsTitle').textContent(),'Očkovania · Bella');assert.equal(await page.locator('#vaccProofCurrentV104 img').count(),1);
    await next.click();await page.evaluate(async()=>{for(const id of ['rabiesUntil','infectiousUntil','kennelUntil'])$(id).value='2099-12-31';await saveDog({preventDefault(){}});});
    assert.equal(await modal.getAttribute('data-vaccine-view'),'photos');assert.equal(await page.locator('#dogId').inputValue(),'2');assert.equal(await page.locator('#dogDetailsTitle').textContent(),'Očkovania · Iris');assert.deepEqual(await page.evaluate(()=>window.savedV470),[1]);assert.equal(await page.locator('#vaccProofCurrentV104 img').count(),1);assert.match(await page.locator('#vaccProofCurrentV104 img').getAttribute('src'),/proof-3/);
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
