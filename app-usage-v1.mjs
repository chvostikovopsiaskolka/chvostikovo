// v623 shape only. No listener, persistence or transport until separately approved.
// This is independent of the existing daily section counts and technical telemetry.
export function prepareUsageLifecycleV623({eligible,consent,visible,maintenance,phase,platform,build}={}){
 if(eligible!==true||consent!==true||visible!==true||maintenance!==false)return null;
 if(!['cold_start','warm_start','resume'].includes(phase)||
    !['web','ios_pwa','android_pwa','android_native'].includes(platform)||
    typeof build!=='string'||!/^v[1-9]\d{0,6}$/.test(build))return null;
 return Object.freeze({phase,platform,build});
}
const SECTIONS=Object.freeze(['app_open','overview','reservations','passport','messages','gradebook']);
const dateInBratislava=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function createAppUsage({session,rpc,visible=()=>true,day=dateInBratislava,render=()=>{}}){
 let actor=null, epoch=0, status=null, stopLocally=false, pending=false, recordedDay='', recorded=new Set(), inFlight=new Set(), lastSection=null;
 const ident=()=>session()?.userId??null;
 const reset=()=>{actor=ident();epoch++;status=null;stopLocally=false;pending=false;recordedDay='';recorded.clear();inFlight.clear();lastSection=null;render({loading:true,eligible:false,consent:null});};
 const checkActor=()=>{if(actor!==ident())reset();return actor};
 const current=(capture)=>!!capture&&capture.actor===ident()&&capture.epoch===epoch;
 const capture=()=>{const id=checkActor(),s=session();return id&&s?.token?{actor:id,token:s.token,epoch}:null};
 const report=(error=null)=>render({loading:false,pending,eligible:status?.eligible===true,consent:status?.consent??null,withdrawPending:stopLocally&&status?.consent===true,error});
 async function refresh(){
  const req=capture();if(!req||!visible()||pending)return null;
  try{const response=await rpc('portal_app_usage_status_v1',{},req.token);if(!current(req)||pending)return null;status=response?.version===1?response:null;report();return status;}
  catch{if(current(req)){status=null;report('unavailable')}return null;}
 }
 async function choose(allowed){
  if(typeof allowed!=='boolean'||pending)return false;
  const req=capture();if(!req)return false;
  if(allowed&&status?.eligible!==true)return false;
  epoch++;req.epoch=epoch;inFlight.clear();recorded.clear();pending=true;
  // Stop local collection immediately, even if server mutation fails.
  stopLocally=!allowed||stopLocally;report();
  try{const response=await rpc('portal_app_usage_consent_v1',{p_allowed:allowed,p_version:1},req.token);
   if(!current(req))return false;
   if(response?.version!==1||response.consent!==allowed)throw new Error('unconfirmed');
   status=response;stopLocally=!allowed;pending=false;report();
   if(allowed&&lastSection)void record(lastSection);
   return true;
  }catch{if(current(req)){pending=false;report('save_failed')}return false;}
 }
 async function record(section){
  if(!SECTIONS.includes(section)||!visible())return false;
  const req=capture();if(!req)return false;lastSection=section;
  if(pending||stopLocally||status?.eligible!==true||status?.consent!==true)return false;
  const d=day();if(d!==recordedDay){recordedDay=d;recorded.clear();inFlight.clear()}
  if(recorded.has(section)||inFlight.has(section))return false;
  inFlight.add(section);
  try{const success=await rpc('portal_app_usage_record_v1',{p_section:section},req.token);if(!current(req)||d!==recordedDay)return false;
   if(success===true){recorded.add(section);recorded.add('app_open');return true}
   return false;
  }catch{return false;}finally{if(current(req)&&d===recordedDay)inFlight.delete(section)}
 }
 async function entered(section){
  if(!SECTIONS.includes(section)||!visible())return false;
  const req=capture();if(!req)return false;lastSection=section;
  if(!status&&!pending)await refresh();
  if(!current(req)||lastSection!==section)return false;
  return record(section);
 }
 return Object.freeze({refresh,choose,entered,record,clear:reset});
}
export function normalizeUsageSummary(raw){
 if(raw?.mode!=='pilot'||typeof raw.enabled!=='boolean'||raw.minimum_group!==3)return null;
 const result={mode:'pilot',enabled:raw.enabled,asOf:typeof raw.as_of==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.as_of)?raw.as_of:null,rows:[]};
 for(const section of SECTIONS){const x=raw.sections?.[section];if(!x)return null;
  const counts=['d1','d7','d30'].map(k=>Number.isSafeInteger(x[k])&&x[k]>=3?x[k]:null);
  if(counts[0]!==null&&counts[1]!==null&&counts[0]>counts[1]||counts[1]!==null&&counts[2]!==null&&counts[1]>counts[2])return null;
  result.rows.push({section,counts});
 }
 return result;
}
