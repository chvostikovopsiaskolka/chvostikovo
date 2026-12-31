const fs=require('fs'),assert=require('assert/strict'),vm=require('vm');
const {JSDOM,VirtualConsole}=require('./shared-v244/node_modules/jsdom');
const source=fs.readFileSync('app.js','utf8'),css=fs.readFileSync('styles.css','utf8');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Could not parse CSS|Not implemented:.*(scroll|canvas|navigation)/.test(e.message))errors.push(e.message)});
const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://app.chvostikovo.sk',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc}),w=dom.window,ctx=dom.getInternalVMContext();
let releaseHistory,historyMode='defer';
const history=[{terms_version:'2026-10-03',accepted_at:'2026-10-15T19:39:00Z',body:'Pravidlá test',document_hash:'fixture'}];
w.fetch=async url=>{
 if(String(url).includes('portal_owner_terms_history_v256')){
  if(historyMode==='defer')await new Promise(r=>releaseHistory=r);
  if(historyMode==='fail')return {ok:false};
  return {ok:true,json:async()=>history};
 }
 if(String(url).includes('portal_terms_acceptances'))return {ok:true,json:async()=>[{accepted_at:'2026-10-15T19:39:00Z'}]};
 return {ok:true,status:200,json:async()=>({}),text:async()=>'',headers:{get:()=>''}};
};
Object.assign(w,{matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),scrollTo(){},ResizeObserver:class{observe(){}disconnect(){}},IntersectionObserver:class{observe(){}disconnect(){}}});
new vm.Script(fs.readFileSync("terms-pdf.js","utf8")).runInContext(ctx);
new vm.Script(source).runInContext(ctx);
const run=s=>vm.runInContext(s,ctx),tick=()=>new Promise(r=>setTimeout(r,0));
(async()=>{try{
 await new Promise(r=>setTimeout(r,600));
 run(`state.session={user:{id:'test-owner'},access_token:'fixture'};state.data={dogs:[{id:1,owner_id:7,name:'Iris'}],notifications:[],vaccinations:[]};state.selectedDogId=1;window.__customerOnboardingCompleteV75=true;
 readActiveCustomerTermsV146=async()=>({version:'2026-10-03',title:'Podmienky psej škôlky Chvostíkovo',body:'1. Zdravotný stav psa\\n\\nTest pravidiel.'});`);
 // Vaccine notices use the existing Overview renewal path instead of the generic popup.
 run(`const today=bratislavaToday();state.data.vaccinations=['rabies','infectious','kennel_cough'].map((type,i)=>({id:i+1,dog_id:1,vaccination_type:type,valid_until:today}));
 state.data.notifications=state.data.vaccinations.map(v=>({id:v.id,notification_type:'vaccination_expiry',entity_id:v.id,event_key:'vaccination:1:'+v.vaccination_type+':'+today,title:'Očkovanie čoskoro končí',body:'Iris – '+v.vaccination_type}));renderNotifications();`);
 assert.equal(w.document.querySelectorAll('#notificationList .care-notice').length,0);
 assert.equal(w.document.querySelectorAll('[data-popup-care]').length,0);
 assert(!w.document.getElementById('notificationPopup')||w.document.getElementById('notificationPopup').classList.contains('hidden'));
 assert.equal(w.document.querySelectorAll('#notificationList .care-notice').length,0);
 // Modal is hidden until the delayed history and accepted status are both ready.
 const opening=w.openCustomerRulesV55();await tick();
 assert(w.document.getElementById('schoolRulesModalV55').classList.contains('hidden'));
 assert(!w.document.getElementById('schoolRulesHistoryV141').textContent.includes('Načít'));
 releaseHistory();await opening;
 assert(!w.document.getElementById('schoolRulesModalV55').classList.contains('hidden'));
 assert.equal(w.document.querySelectorAll('[data-terms-pdf]').length,2);
 assert(!w.document.querySelector('[data-terms-pdf]:not([data-open])').classList.contains('secondary'));
 const meta=w.document.querySelector('#schoolRulesTitleV55 + .school-rules-meta');
 assert(meta && meta.nextElementSibling.querySelector('#schoolRulesBodyV55'));
 assert(w.document.getElementById('schoolRulesModalV55').hasAttribute('data-confirmed-sheet'));
 assert(w.document.querySelector('#schoolRulesHistoryV141 .terms-history').open);
 assert.equal(w.document.querySelectorAll('.terms-pdf-item-v595 svg').length,1);
 assert.equal(meta.querySelector('#schoolRulesVersionV55').textContent,'Verzia 1.0');
 assert.match(meta.querySelector('#schoolRulesAcceptedV55').textContent,/Potvrdené dňa.*21:39/);
 assert(!meta.querySelector('#schoolRulesAcceptedV55').classList.contains('hidden'));
 w.document.getElementById('schoolRulesCloseV55').click();
 // A scoped reader gets the exact active version before the legal text.
 w.customerBellinBookingPreview=()=>true;
 history.unshift({...history[0],terms_version:'old'});
 const currentPdf=()=>w.document.querySelector('.terms-current-pdf');
 const openAgain=async()=>{const p=w.openCustomerRulesV55();await tick();releaseHistory();await p};
 await openAgain();
 assert.equal(currentPdf().nextElementSibling.id,'schoolRulesBodyV55');
 assert.equal(currentPdf().querySelector('[data-terms-pdf]:not([data-open])').dataset.termsPdf,'1');
 assert.equal(typeof currentPdf().querySelector('[data-open]').onclick,'function');
 assert.equal(w.document.querySelectorAll('[data-terms-pdf]').length,4);
 assert.equal(w.document.querySelectorAll('#schoolRulesHistoryV141 .terms-history-row').length,1);
 w.document.getElementById('schoolRulesCloseV55').click();
 history[1].accepted_at='2026-10-14T19:39:00Z';await openAgain();
 assert(!currentPdf(),'a different acceptance cannot be presented as the current PDF');
 assert.equal(w.document.querySelectorAll('#schoolRulesHistoryV141 [data-terms-pdf]').length,4);
 w.document.getElementById('schoolRulesCloseV55').click();
 history[1].accepted_at='2026-10-15T19:39:00Z';history.push({...history[1]});await openAgain();
 assert(!currentPdf(),'multiple matches remain in history');
 assert.equal(w.document.querySelectorAll('#schoolRulesHistoryV141 [data-terms-pdf]').length,6);
 w.document.getElementById('schoolRulesCloseV55').click();
 history.pop();history.shift();w.customerBellinBookingPreview=()=>false;
 // An account switch while waiting must never show the old owner's modal.
 const stale=w.openCustomerRulesV55();await tick();run("state.session={user:{id:'other-owner'},access_token:'other'}");releaseHistory();await stale;
 assert(w.document.getElementById('schoolRulesModalV55').classList.contains('hidden'));
 // Failed history still opens with useful error and rules; no indefinite hidden loading.
 historyMode='fail';await w.openCustomerRulesV55();
 assert(!w.document.getElementById('schoolRulesModalV55').classList.contains('hidden'));
 assert.match(w.document.getElementById('schoolRulesHistoryV141').textContent,/nepodarilo načítať/);
 w.document.getElementById('schoolRulesCloseV55').click();
 run('state.selectedDogId=0;state.data.dogs=[]');
 await w.openCustomerRulesV55();
 assert(!w.document.getElementById('schoolRulesModalV55').classList.contains('hidden'));
 assert(w.document.getElementById('schoolRulesAcceptedV55').classList.contains('hidden'),'no date is shown for an unmatched dog');
 assert(!w.document.getElementById('schoolRulesModalV55').hasAttribute('data-confirmed-sheet'));
 assert(w.document.getElementById('schoolTermsConfirm'),'mandatory acceptance remains intact');
 assert.equal(w.document.getElementById('schoolRulesHistoryV141').textContent,'');
 assert.match(css,/#notificationPopup \[data-popup-care\][^}]*margin-left:auto[^}]*min-height:44px/);
 assert.match(css,/#schoolRulesModalV55 \.terms-history-actions\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 const release=JSON.parse(fs.readFileSync('version.json','utf8'));
 assert.equal(run('APP_BUILD'),release.build);assert.equal(run('APP_VERSION'),release.version);
 assert(fs.readFileSync('sw.js','utf8').includes(release.build));assert.deepEqual(errors,[]);
 console.log('PASS no duplicate vaccine popup or dashboard notice; deferred complete rules/PDF panel; orange download; account-switch isolation; history failure; accessible CSS; consistent release markers');
}finally{w.close()}})().catch(e=>{console.error(e);process.exitCode=1});
