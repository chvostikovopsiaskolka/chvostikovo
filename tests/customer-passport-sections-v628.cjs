const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const design=fs.readFileSync('customer-design.js','utf8'),css=fs.readFileSync('customer-design.css','utf8');
const tabCode=design.slice(design.indexOf('    const motion=matchMedia',design.indexOf('function openPassportV500(focusVaccine,ownerOnly=false)')),design.indexOf('    const app=byId(\'appView\');passportReturnV500=',design.indexOf('function openPassportV500(focusVaccine,ownerOnly=false)')));
assert(tabCode.includes('selectSection(switches[0],false)'));
const dom=new JSDOM('<style>'+css.slice(css.lastIndexOf('/* Explicit passport sections.'))+'</style><main id="customerPassportPageV500"></main>',{pretendToBeVisual:true,runScripts:'outside-only'});
const w=dom.window,d=w.document,page=d.querySelector('main'),root=d.createElement('section'),sections=d.createElement('nav');
root.id='customerPassportV500';sections.className='bella-passport-sections';root.innerHTML='<form id="passportDogDetails"><h3>Dog</h3><input value="draft"></form><section class="passport-reminders"><h3>Notes</h3></section><details id="passportOwnerDetails" open><summary><h3>Owner</h3></summary></details><section id="customerPassportVaccinesV501"><h3>Vaccines</h3><div id="prevention">Prevention</div></section><section id="passportVet"><h3>Vet</h3><button>Vet action</button></section><section id="passportVisitsV503"><h3>Visits</h3></section>';
page.scrollTo=({top})=>page.scrollTop=top;page.scrollTop=0;w.matchMedia=()=>({matches:true});Object.assign(w,{page,root,sections,dog:{id:1},state:{data:{}},passportDogV500:()=>({id:1}),bellaAccountV450:()=>'synthetic-owner',passportScopeV623:()=>({passport_vaccine_pilot_dog_id:1}),tr:(sk,en)=>sk});
w.eval('(function(){const ownerOnly=false;'+tabCode+'})()');
const controls=[...sections.querySelectorAll('button')],groups=['passportDogDetails','passportOwnerDetails','customerPassportVaccinesV501','passportVet','passportVisitsV503'];
const actualVisible=()=>groups.filter(id=>w.getComputedStyle(d.getElementById(id)).display!=='none');
const originalNodes=[...root.children];const form=originalNodes[0];form.querySelector('input').value='changed but not submitted';
assert.deepEqual(actualVisible(),['passportDogDetails']);
const chip=d.createElement('div');chip.dataset.passportPrivateChipMount='';chip.textContent='chip';form.after(chip);
const vet=d.getElementById('passportVet'),appointment=d.createElement('section');appointment.className='vet-appointment-card';appointment.textContent='appointment';vet.after(appointment);
const visible=node=>w.getComputedStyle(node).display!=='none';
assert.equal(controls.length,4);assert(!controls.some(b=>b.getAttribute('aria-controls')==='passportOwnerDetails'));
for(const id of ['customerPassportVaccinesV501','passportVet','passportVisitsV503','passportDogDetails']){
 const button=controls.find(b=>b.getAttribute('aria-controls')===id);button.click();
 assert.deepEqual(actualVisible(),[id]);assert.equal(controls.filter(b=>b.getAttribute('aria-pressed')==='true').length,1);assert.equal(d.activeElement,d.getElementById(id).querySelector('h3'));
 assert.equal(visible(chip),id==='passportDogDetails');assert.equal(visible(appointment),id==='passportVet');
 assert.equal(visible(root.querySelector('.passport-reminders')),id==='passportDogDetails');
 assert.equal(root.querySelector('#passportDogDetails'),form);assert.equal(form.querySelector('input').value,'changed but not submitted');
 page.scrollTop=100;page.dispatchEvent(new w.Event('scroll'));assert.equal(button.getAttribute('aria-pressed'),'true');
}
assert.deepEqual([...root.children].filter(n=>n!==chip&&n!==appointment),originalNodes);
page.selectPassportSectionV595('passportVet');assert.deepEqual(actualVisible(),['passportVet']);
page.dataset.assignedGuide='vaccinations';assert.deepEqual(actualVisible(),groups,'existing guide owns visibility outside tab filter');delete page.dataset.assignedGuide;
page.disposeSectionSpyV595();dom.window.close();
const start=design.indexOf('  function vaccineRail('),end=design.indexOf('  function recordSubmission(',start);
const c={passportCopyV500:(sk,en)=>sk,passportL4AllowedV607:()=>true,careDays:n=>n+' dní',esc:x=>x,skDate:x=>x,document:{documentElement:{lang:'sk'}}};vm.createContext(c);vm.runInContext(design.slice(start,end),c);
for(const [days,expected] of [[31,'Platné'],[30,'Aktualizovať'],[29,'Aktualizovať'],[7,'Aktualizovať'],[-1,'Aktualizovať']]){
 const output=c.vaccineRail([{key:'rabies',label:'Besnota',meter:{days,percent:40},until:'2027-02-01',tone:days>30?'valid':days>7?'soon':'expired'}],false);
 assert(output.includes('>'+expected+'</button>'));assert(output.includes('data-view-only="'+(days>30)+'"'));assert.equal(output.includes('data-urgent-action'),days<=7);
}
const pending=c.vaccineRail([{key:'kennel_cough',label:'Kotercový kašeľ',meter:{days:30,percent:10},until:'2027-02-01',submitted:'2027-03-01',tone:'soon'}],false);
assert(pending.includes('>Doklad uložený</button>'));assert(pending.includes('data-status="submitted"'));
assert.equal((design.match(/meter\?\.days>30/g)||[]).length,4,'all CTA and read/write/appointment gates use same horizon');
console.log('PASS actual passport tab binding: only selected section visible, focus and selected state, late chip/vet DOM, stable draft/order, guide exemption; D31/D30/D29/urgent/pending gate copy');
