const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('customer-design.js','utf8');
const range=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const predicate=range('  function passportExtrasCurrentV585','  function startPassportExtrasWarmV585');
const owner={id:'fixture-owner'},session={user:owner,access_token:'fixture-token'},data={profile:{status:'active'},scope:{passport_classmates_and_name:true,passport_vaccine_pilot_dog_id:1}},entry={session,owner:owner.id,token:session.access_token,data,dogId:1,started:0};
const eligible=new Function('state','entry','passportExtrasWarmV585','customerSessionNeedsRefreshV357','passportDogV500','passportScopeV623','document','Date','allowHidden','const passportExtrasLifetimeV585=90000;'+predicate+'return passportExtrasCurrentV585(entry,allowHidden)');
const check=(time=1000,visibilityState='visible',allowHidden=false,dog=1,actualSession=session,needsRefresh=false)=>eligible({session:actualSession,data},entry,entry,()=>needsRefresh,()=>({id:dog}),d=>d.scope,{visibilityState},{now:()=>time},allowHidden);
assert.equal(check(),true);assert.equal(check(89999,'hidden',true),true);assert.equal(check(90001,'hidden',true),false);assert.equal(check(89999,'hidden'),false);assert.equal(check(1000,'hidden',true,2),false);assert.equal(check(1000,'hidden',true,1,{...session}),false);assert.equal(check(1000,'hidden',true,1,session,true),false);
const handler=range("  document.addEventListener('visibilitychange',()=>{\n    if(document.hidden){if(!passportExtrasWarmV585", "  window.addEventListener('pagehide'");
function wake({valid=false,hidden=false,result=false,refresh=false,alreadyOpen=false}={}){
 let call=0,clear=0;const listeners={};const document={hidden,addEventListener:(name,fn)=>listeners[name]=fn},window={customerPreloadPassportExtrasV585:()=>call++};
 new Function('document','window','state','passportExtrasWarmV585','passportExtrasBootV585','passportExtrasCurrentV585','clearPassportExtrasWarmV585','customerSessionNeedsRefreshV357','byId',handler)(document,window,{session,data},result?{result:{}}:null,null,()=>valid,()=>clear++,()=>refresh,()=>alreadyOpen?{}:null);listeners.visibilitychange();return {call,clear};
}
assert.deepEqual(wake({valid:true}),{call:0,clear:0});assert.deepEqual(wake(),{call:1,clear:1});assert.deepEqual(wake({refresh:true}),{call:0,clear:0});assert.deepEqual(wake({hidden:true}),{call:0,clear:1});assert.deepEqual(wake({hidden:true,result:true}),{call:0,clear:0});assert.deepEqual(wake({alreadyOpen:true}),{call:0,clear:0});
const block=range('  const removeGrade=','  entry.refreshVet=');const dom=new JSDOM('<body><section id="grade"><p>Previously confirmed</p></section></body>');const d=dom.window.document;
let allowed=true,refreshRequired=false,active=true,pending=[],placed=0;const grade=d.getElementById('grade'),scopeEntry={nodes:[{},grade]},dog={id:1};
const make=(tag,txt,cls)=>{const x=d.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;return x};const header=(section,title,sub)=>{const x=make('header',title,'overview-care-heading');section.append(x);};const action=()=>make('button');const fixtureModule={validateCatalog:x=>x,validateEntries:x=>x};
const run=new Function('grade','entry','dog','current','gradebookPilotDogV1','customerSessionNeedsRefreshV357','window','state','gradebookWarmCurrentV585','gradebookWarmV585','gradebookFetchV585','make','header','markImage','action','tr','skDate','gradebookWarmLifetimeV585','openGradebookPilotV1','let gradeRead=0,gradeConfirmedAt=Date.now();'+block+'return refreshGrade;')(grade,scopeEntry,dog,()=>active,()=>allowed,()=>refreshRequired,{customerPreloadGradebookV585(){},customerPlaceBellinSectionsV524(){placed++;}}, {data},()=>false,null,()=>new Promise((resolve,reject)=>pending.push({resolve,reject})),make,header,()=>make('img'),action,x=>x,x=>x,90000,()=>{});
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{run();assert(grade.isConnected);assert.equal(grade.textContent,'Previously confirmed');assert.equal(scopeEntry.nodes[1],grade);assert.equal(grade.getAttribute('aria-busy'),'true');
 pending.shift().resolve([fixtureModule,{data:{subjects:[],entries:[{date:'2027-01-01',marks:{},note:'New confirmed',day_bee:true,visit_id:1}]}}]);await tick();assert.match(grade.textContent,/New confirmed/);assert.equal(placed,1);assert(!grade.hasAttribute('aria-busy'));
 run();pending.shift().reject(Error('synthetic'));await tick();assert(grade.isConnected);assert.match(grade.textContent,/Zápis sa nepodarilo obnoviť/);
 run();pending.shift().resolve([fixtureModule,{data:{subjects:[],entries:[]}}]);await tick();assert(!grade.isConnected);assert.equal(scopeEntry.nodes[1],null);
 d.body.append(grade);scopeEntry.nodes[1]=grade;allowed=false;run();assert(!grade.isConnected);assert.equal(pending.length,0);
 const orderBlock=range("        const urgent=vaccines.hasAttribute('data-bellin-vaccine-urgent');","\n      }");
 const layout=(urgent,hidden)=>{const prompt={},nearest={},vet={},picker={},notice={},grade={hidden},vaccines={hasAttribute:()=>urgent};const order=[prompt,nearest,grade,vet,picker,notice,null];new Function('vaccines','order','grade','picker',orderBlock)(vaccines,order,grade,picker);return {next:order[order.indexOf(vaccines)+1]===grade,index:order.indexOf(grade),count:order.filter(x=>x===grade).length};};
 assert.deepEqual(layout(true,false),{next:true,index:4,count:1});assert.equal(layout(false,false).index,2);assert.equal(layout(true,true).index,2);console.log('PASS actual resume cache, authorized grade refresh/empty/failure/revocation, urgent grade placement');
})().catch(e=>{console.error(e);process.exitCode=1;});
