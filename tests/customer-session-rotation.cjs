const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
const code=source.slice(source.indexOf('let sessionRefreshInFlight='),source.indexOf('// A quote is read-only:'));
const key='chvostikovo_customer_session';
const fixture=(token='old')=>({access_token:token,refresh_token:'refresh-'+token,expires_at:1,user:{id:'synthetic-owner'}});
function storage(){const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}
function mutex(){let tail=Promise.resolve();return {request:(_,fn)=>{const run=tail.then(fn);tail=run.catch(()=>{});return run}}}
function client({store=storage(),locks,fetch=async()=>({...fixture('new'),expires_at:9999999999})}={}){
 if(!store.getItem(key))store.setItem(key,JSON.stringify(fixture()));
 const ctx={SESSION_KEY:key,localStorage:store,sessionStorage:storage(),navigator:{locks},state:{storage:store,session:JSON.parse(store.getItem(key))},authFetch:fetch,startCustomerLive(){},Date,atob};
 ctx.clearSession=()=>{store.removeItem(key);ctx.state.session=null};ctx.saveSession=s=>{store.setItem(key,JSON.stringify(s));ctx.state.session=s};vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,run:s=>vm.runInContext(s,ctx),store};
}
// Exercise the real resync, editor and receipt. Only the clock, API and device
// primitives are synthetic. No network, camera, browser or persistent media.
async function checkProofResume(){
 const {JSDOM}=require('./shared-v244/node_modules/jsdom');
 const ui=fs.readFileSync('customer-design.js','utf8');
 function section(text,begin,end){
   const start=text.indexOf(begin),stop=text.indexOf(end,start+begin.length);
   assert(start>=0&&stop>start,begin);return text.slice(start,stop);
 }
 const flow=[
   section(source,'function passportScopeV623','function gradebookNoticeDogV623'),
   section(source,'function customerDataFingerprintV18','function nextPaintV18'),
   section(source,'let customerLiveSocket=','function customerScopeForMessage'),
   section(source,'async function refreshOnResume()', "window.addEventListener('focus',refreshOnResume)"),
   section(ui,'const bellaAccountV450=', 'const bellaReadyV450='),
   section(ui,'function passportDogV500()', 'window.customerBellinBookingPreview'),
   section(ui,'function recordSubmission(', 'function bindProofIntent'),
   section(ui,'function mountPassportVaccineUpdate(', 'let passportReturnV500='),
   section(ui,'window.customerRefreshPilotWarmV594=', "addCustomerHook('afterSwitchTab',tab=>{"),
   section(ui,'function syncBellaShell(dog)', 'const root=document.documentElement;')+'}'
 ].join('\n');
 async function scenario({change,render=false,rotate=false,save=false,held=false,denied=false}={}){
   const {ctx,run,store}=client(),{state}=ctx;
   const access={passport_classmates_and_name:true,passport_vaccine_pilot_dog_id:1,passport_pending:{}};
   state.data={dogs:[{id:1,active:true}],profile:{status:'active'},passport_scope_v623:{account_id:state.session.user.id,dogs:[access]},
     vaccinations:[{dog_id:1,vaccination_type:'rabies',valid_until:'2030-01-01'}],
     vaccination_proofs:[{dog_id:1,id:31,storage_path:'sample/1',image_url:'signed-1'}]};
   state.selectedDogId=1;state.session.expires_at=9999999999;
   const {window:w}=new JSDOM('<button id="open"></button>',{pretendToBeVisual:true});
   const document=w.document,byId=id=>document.getElementById(id);
   w.HTMLDialogElement.prototype.showModal=function(){assert(!this.open);this.open=true};
   w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
   w.HTMLElement.prototype.scrollIntoView=()=>{};
   w.HTMLImageElement.prototype.decode=async()=>{};
   let timer=null,detailReads=0,uploads=0,submits=0,completed=false,releaseDetail;
   const noop=()=>{},date=()=>6000,next=structuredClone(state.data);
   next.vaccination_proofs[0].image_url='signed-2';
   const api=async body=>{
     if(body===null)return next;
     assert.equal(body.dog_id,1);assert.equal(body.vaccination_type,'rabies');
     if(body.action==='get_passport_vaccine'){detailReads++;if(held)await new Promise(resolve=>releaseDetail=resolve);return {data:{writes_enabled:!denied}}}
     if(body.action==='upload_passport_vaccine_proof'){uploads++;return {data:{upload_id:'draft'}}}
     assert.equal(body.action,'submit_passport_vaccine');assert.equal(body.upload_id,'draft');assert.equal(body.valid_until,'2031-02-01');
     if(++submits===1)throw Error('response lost');
     return {data:{pending_until:body.valid_until}};
   };
   Object.assign(ctx,{window:ctx,addEventListener:noop,Date:{now:date,parse:Date.parse},performance:{now:date},lastResumeRefresh:0,bootstrapInFlight:null,
     document,customerPassSummaryDate:'2029-12-31',bratislavaToday:()=> '2029-12-31',checkCustomerRelease:noop,$:()=>({classList:{contains:()=>true}}),
     setTimeout:(fn,delay)=>{if(delay===40)timer=fn},clearTimeout:noop,navigator:{onLine:false},api,customerMutationRevisionV145:0,dogSaveInFlightV145:false,
     customerLastApiTimingV423:null,customerResumeStartedV423:0,customerStartupTimingV423:({status})=>{completed=status==='complete'},
     authorizeOwnThumbsV474:noop,scheduleWaitingDogFallbackV101:noop,syncCustomerAppBadgeV186:noop,loadAnnouncements:noop,
     selectedDog:()=>state.data.dogs.find(d=>d.id===state.selectedDogId),bellaReadyV450:()=>true,bellaPassportAllowedV500:true,
     bellaAllowedV450:state.session.user.id,byId,passportCopyV500:sk=>sk,syncGradebookPilotV1:noop,clearPassportExtrasWarmV585:noop,
     startPassportExtrasWarmV585:noop,passportExtrasWarmV585:null,passportExtrasBootV585:null,gradebookWarmV585:null,gradebookBootV585:null,
     passportExtrasCurrentV585:()=>true,gradebookWarmCurrentV585:()=>true,bindPassportSwipe:noop,skDate:x=>x,bellinPassportTrial:()=>null,
     bellinCutoutSymbols:{submitted:''},matchMedia:()=>({matches:false}),v105VaccinationPhotoCandidate:()=>true,
     v105BlobToDataUrl:async()=> 'data:image/jpeg;base64,AA==',v105PrepareProof:async()=>({dataUrl:'synthetic'}),
     preloadDogVisualV56:noop,nextPaintV18:fn=>fn(),renderWeekHeader:noop,renderUpcoming:noop,renderDays:noop,renderMessages:noop,
     updateUnread:noop,renderPassSummary:noop,renderDogSelector:noop,renderProfile:noop,renderDog:()=>run('syncBellaShell(passportDogV500())'),
     renderNotifications:noop,renderStaff:noop});
   try{
     run(flow);
     const dialog=()=>byId('passportVaccineDialogV503');
     await ctx.showPassportVaccineV503({key:'rabies',label:'Fixture'},byId('open'));
     const parent=dialog(),form=parent.querySelector('form'),file=form.querySelector('input[type=file]');
     if(held){
       const fieldset=file.closest('fieldset');
       assert(!fieldset.hidden&&file.matches(':disabled'),'missing-record editor is visible but disabled while authorization is pending');
       assert.equal(form.getAttribute('aria-busy'),'true');
       await form.onsubmit(new w.Event('submit'));
       assert.equal(uploads+submits,0,'a visible placeholder cannot submit');
       assert.equal(typeof releaseDetail,'function');releaseDetail();
       await new Promise(resolve=>setImmediate(resolve));
       assert.equal(detailReads,1);
       if(denied){assert(fieldset.hidden&&file.matches(':disabled'));assert.equal(uploads+submits,0);}
       else assert(!fieldset.hidden&&!file.matches(':disabled'),'fresh permission alone unlocks the editor');
       parent.querySelector('header button').click();return;
     }
     const draft=new w.File(['fixture'],'sample.jpg',{type:'image/jpeg'});
     Object.defineProperty(file,'files',{value:[draft]});await file.onchange();
     const preview=form.querySelector('[data-passport-selected-photo]');
     assert(parent.proofCurrent()&&!preview.hidden&&preview.hasAttribute('src'));
     if(rotate)state.session.expires_at=1;
     change?.(next,ctx,store);
     if(render)next.announcements=[{}];
     await run('refreshOnResume()');assert(timer,'expected scheduled resume');await timer();
     assert(completed,'resync completed');assert.equal(state.data,next);
     assert.equal(uploads+submits,0);
     if(change){
       assert(!parent.open&&!parent.isConnected&&!preview.hasAttribute('src'),'stale proof removed: '+change);
       return;
     }
     assert(parent.proofCurrent()&&parent.open&&dialog()===parent,'same proof survives re-sign and repaint');
     assert.equal(file.files[0],draft);assert(!preview.hidden&&preview.hasAttribute('src'));
     assert.equal(detailReads,rotate?2:1,'only authorized rotation needs a fresh grant');
     if(save){
       const submit=()=>form.onsubmit(new w.Event('submit'));
       await submit();const expiry=form.querySelector('input[type=date]');
       assert(!expiry.disabled);expiry.value='2031-02-01';form.querySelector('[type=checkbox]').checked=true;
       await submit();assert(parent.open&&dialog()===parent&&expiry.value==='2031-02-01');
       await submit();assert(!parent.isConnected&&!parent.open);
       assert.equal(uploads,1);assert.equal(submits,2);
       assert(dialog().open&&dialog().proofCurrent()&&!dialog().querySelector('form,input'));
       assert.match(dialog().textContent,/Doklad uložený.*Očkovanie čaká na kontrolu/s);
     }
     dialog().querySelector('header button').click();assert.equal(dialog(),null);
   }finally{w.close()}
 }
 await scenario({held:true});await scenario({held:true,denied:true});await scenario();await scenario({render:true});await scenario({rotate:true,save:true});
 for(const change of [
   d=>d.vaccination_proofs[0].storage_path='sample/2',d=>d.vaccination_proofs[0].id++,
   d=>d.vaccination_proofs[0].image_url=null,d=>d.vaccinations[0].valid_until=null,
   d=>d.passport_scope_v623.dogs[0].passport_pending.rabies='2031-01-01',
   d=>d.passport_scope_v623.dogs=[],d=>d.passport_scope_v623.account_id='other',d=>d.dogs[0].active=false,
   (d,ctx)=>{d.dogs.push({id:2,active:true});d.passport_scope_v623.dogs.push({passport_classmates_and_name:true,passport_vaccine_pilot_dog_id:2});ctx.state.selectedDogId=2;},
   d=>{d.profile.status='blocked';},
   (_,ctx)=>ctx.customerMutationRevisionV145++,
   (_,ctx,store)=>store.setItem(key,JSON.stringify({...fixture('replaced'),expires_at:9999999999}))
 ])await scenario({change});
 console.log('PASS proof resume: signed URL, repaint, rotation, explicit close, retry, receipt, document, grant and session invalidation');
}
(async()=>{
 await checkProofResume();
 const store=storage(),locks=mutex();let calls=0;
 const fetch=async()=>{calls++;await new Promise(r=>setTimeout(r,10));return {...fixture('new'),expires_at:9999999999}};
 const a=client({store,locks,fetch}),b=client({store,locks,fetch});
 const results=await Promise.all([a.run('ensureCustomerSessionV357()'),a.run('ensureCustomerSessionV357()'),b.run('ensureCustomerSessionV357()')]);
 assert.equal(calls,1);assert(results.every(x=>x.access_token==='new'));
 const suspended=client();suspended.store.setItem(key,JSON.stringify({...fixture('rotated-elsewhere'),expires_at:9999999999}));
 assert.equal((await suspended.run('ensureCustomerSessionV357()')).access_token,'rotated-elsewhere');
 for(const status of [400,401,429,503]){const c=client({fetch:async()=>{throw Object.assign(Error('temporary'),{status,code:'temporary'})}});await assert.rejects(c.run('refreshSession()'),e=>e.authRefreshTransient&&!e.sessionInvalid);assert(c.store.getItem(key));}
 for(const tokenCode of ['refresh_token_not_found','refresh_token_already_used','user_banned']){const c=client({fetch:async()=>{throw Object.assign(Error('invalid'),{status:400,code:tokenCode})}});await assert.rejects(c.run('refreshSession()'),e=>e.sessionInvalid);}
 const offline=client({fetch:async()=>{throw TypeError('offline')}});await assert.rejects(offline.run('refreshSession()'),e=>e.authRefreshTransient);offline.ctx.authFetch=fetch;assert.equal((await offline.run('refreshSession()')).access_token,'new');
 let release;const logout=client({fetch:async()=>{await new Promise(r=>release=r);return fixture('late')}});const pending=logout.run('refreshSession()');logout.run('clearSession()');release();await assert.rejects(pending,e=>e.code==='session_changed');assert.equal(logout.store.getItem(key),null);
 const fallback=client();fallback.store.setItem(key,JSON.stringify({...fixture('fallback'),expires_at:9999999999}));assert.equal((await fallback.run('ensureCustomerSessionV357()')).access_token,'fallback');
 assert(source.includes("'/auth/v1/logout?scope=local'"));assert(!fs.readFileSync('sw.js','utf8').includes('localStorage'));
 const memory=client();memory.store.removeItem(key);memory.ctx.state.session={access_token:'memory-only',expires_at:9999999999,user:{id:'synthetic-owner'}};
 assert.equal((await memory.run('ensureCustomerSessionV357()')).access_token,'memory-only');
 const removed=client();removed.store.removeItem(key);await assert.rejects(removed.run('ensureCustomerSessionV357()'),e=>e.sessionInvalid);assert.equal(removed.ctx.state.session,null);
 console.log('PASS customer: shared rotation, suspended tab, transient vs invalid, offline/online, late logout, legacy fallback, scoped logout and update storage');
})().catch(e=>{console.error(e);process.exitCode=1});
