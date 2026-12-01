const fs=require('fs'),assert=require('assert/strict');
const {fixture,tick,row}=require('./shared-v244/customer-dom-fixture.cjs');
(async()=>{




 for(const dogs of [1,2]){
  const f=await fixture('',dogs);try{
   f.login();assert.equal(f.w.document.getElementById('designTicket'),null);
   assert.equal(f.w.document.getElementById('customerInboxV363').nextElementSibling.id,'customerVaccineRenewalV470');assert.equal(f.w.document.getElementById('customerVaccineRenewalV470').nextElementSibling.id,'designNearest');assert.match(f.w.document.getElementById('customerVaccineRenewalV470').textContent,/Doplňte očkovania/);
   const before=f.run('JSON.stringify([state.data.requests,state.data.reservations,state.data.visits])');
   for(const status of ['active','queued']){
    f.run(`state.data.passes=[{id:1,dog_id:1,dog_ids:[1,2],total_entries:10,used_entries:${status==='queued'?0:6},status:'${status}',valid_until:'2099-12-31'}];renderPassSummary();renderDog();`);
    assert(f.w.document.getElementById('designTicket'),status+' pass preserved');assert.equal(f.w.document.getElementById('customerInboxV363').nextElementSibling.id,'designTicket');assert.equal(f.w.document.getElementById('designTicket').nextElementSibling.id,'customerVaccineRenewalV470');assert.equal(f.w.document.getElementById('customerVaccineRenewalV470').nextElementSibling.id,'designNearest');
    assert(f.w.document.getElementById('designTicket').textContent.includes('10'));
   }
   f.run("state.data.passes=[];renderPassSummary();renderDog();");assert.equal(f.w.document.getElementById('designTicket'),null);assert.equal(f.w.document.getElementById('customerInboxV363').nextElementSibling.id,'customerVaccineRenewalV470');assert.equal(f.w.document.getElementById('customerVaccineRenewalV470').nextElementSibling.id,'designNearest');assert.match(f.w.document.getElementById('customerVaccineRenewalV470').textContent,/Doplňte očkovania/);
   assert(f.w.document.documentElement.classList.contains('customer-liquid-v364'));
   f.run("switchTab('menu')");assert(f.w.document.documentElement.classList.contains('customer-liquid-v364'));
   f.run("switchTab('booking')");assert(f.w.document.documentElement.classList.contains('customer-liquid-v364'));
   assert.equal(f.run('JSON.stringify([state.data.requests,state.data.reservations,state.data.visits])'),before);
   f.run('clearSession()');assert(!f.w.document.documentElement.classList.contains('customer-liquid-v364'));
   assert.deepEqual(f.errors,[]);console.log('PASS Liquid DOM: no single card/gap, active/queued pass, 1/2 dogs, menu/logout scope, unchanged operational data',dogs);
  }finally{f.w.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
