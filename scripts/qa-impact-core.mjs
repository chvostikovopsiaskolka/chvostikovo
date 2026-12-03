// QA-SCOPE-01 portable dependency planner, v1. No network, repository secrets,
// shell commands or project names. Adapters must derive complete before/after
// graphs from the exact candidate and existing test discovery; imports alone
// are not proof that behavior has been asserted. Unknown inputs fail closed.
export const IMPACT_VERSION=1;
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40,64}$/.test(s);
const sort=items=>[...new Set(items)].sort();
const validId=s=>typeof s==='string'&&s.length>0&&s.length<2048&&!/[\r\n\0]/.test(s);
function index(snapshot){
 if(!snapshot||snapshot.complete!==true||!Array.isArray(snapshot.nodes)||!Array.isArray(snapshot.tests))throw Error('incomplete graph or test inventory');
 const map=new Map();
 for(const n of snapshot.nodes){
  if(!n||!validId(n.id)||map.has(n.id)||!sha(n.digest)||!['source','test','policy'].includes(n.kind)||!['local','shared','critical','unknown'].includes(n.risk)||!Array.isArray(n.deps)||n.deps.some(d=>!validId(d))||typeof n.opaque!=='boolean')throw Error('invalid graph node');
  map.set(n.id,{...n,deps:sort(n.deps)});
 }
 for(const n of map.values())for(const dep of n.deps)if(!map.has(dep))throw Error('unresolved dependency: '+dep);
 const tests=sort(snapshot.tests);
 if(tests.length!==snapshot.tests.length||tests.some(id=>map.get(id)?.kind!=='test')||[...map.values()].filter(n=>n.kind==='test').length!==tests.length)throw Error('test inventory mismatch');
 return {map,tests};
}
function signature(n){return n&&JSON.stringify([n.digest,n.kind,n.risk,n.opaque,n.deps]);}
export function planImpact(input){
 const full=reason=>({version:IMPACT_VERSION,mode:'full',tests:sort([...(Array.isArray(input?.after?.tests)?input.after.tests:[])]),affected:[],reasons:[reason]});
 try{
  if(!input||!sha(input.base)||!sha(input.head)||input.base===input.head||input.exactDiff!==true)return full('unverified Git commit pair');
  const a=index(input.before),b=index(input.after);
  if(!b.tests.length)return full('no test inventory');
  const ids=sort([...a.map.keys(),...b.map.keys()]);
  const changed=ids.filter(id=>signature(a.map.get(id))!==signature(b.map.get(id)));
  if(!changed.length)return full('empty or unexplained diff');
  // A test or policy edit is never used to prove a reduced regression suite.
  if(changed.some(id=>[a.map.get(id),b.map.get(id)].some(n=>n&&n.kind!=='source')))return full('test or policy changed');
  if(changed.some(id=>!b.map.has(id)))return full('deleted source requires full regression');
  // Union of dependency edges at base and head catches removed imports,
  // changed consumers and cycles, not just the new dependency graph.
  const reverse=new Map(ids.map(id=>[id,new Set()]));
  for(const graph of [a.map,b.map])for(const n of graph.values())for(const dep of n.deps)reverse.get(dep).add(n.id);
  const affected=new Set(changed),queue=[...changed];
  const opaqueTests=new Set();
  for(const graph of [a.map,b.map])for(const n of graph.values())if(n.opaque){
   if(n.kind==='test')opaqueTests.add(n.id);
   else if(n.kind==='source')return full('opaque runtime dependency: '+n.id);
  }
  for(let i=0;i<queue.length;i++)for(const id of reverse.get(queue[i])||[])if(!affected.has(id)){affected.add(id);queue.push(id);}
  for(const id of affected)for(const n of [a.map.get(id),b.map.get(id)])if(n&&(n.risk==='critical'||n.risk==='unknown'||n.kind==='policy'))return full('critical or unclassified impact: '+id);
  const knownTests=b.tests.filter(id=>affected.has(id));
  // Every changed source must be connected to an existing test via known
  // edges. Opaque integration tests are included, not used as coverage proof.
  const covered=new Set(),pending=[...knownTests];
  for(let i=0;i<pending.length;i++){
   const id=pending[i];if(covered.has(id))continue;covered.add(id);
   for(const n of [a.map.get(id),b.map.get(id)])if(n)for(const dep of n.deps)pending.push(dep);
  }
  if(changed.some(id=>!covered.has(id)))return full('test dependency coverage gap: '+changed.filter(id=>!covered.has(id)).join(', '));
  const tests=sort([...knownTests,...b.tests.filter(id=>opaqueTests.has(id))]);
  if(!tests.length)return full('no proven affected tests');
  return {version:IMPACT_VERSION,mode:tests.length===b.tests.length?'full':'scoped',tests,affected:sort(affected),reasons:['exact graph diff; union of old/new reverse dependencies',...changed.map(id=>'changed: '+id),...opaqueTests].map(String)};
 }catch(e){return full('invalid or incomplete graph: '+e.message);}
}

// Pure release evidence guard. Provider adapters supply actual evidence;
// this function does not perform CI, merge, deployment or wait in background.
export function assessReleaseCompletion(input={}){
 const result=(status,stage,reason)=>({complete:status==='live',status,stage,reason});
 if(!sha(input.candidate)||!sha(input.testedTree)||!input.target)return result('blocked','candidate','missing candidate/tree/target');
 // The optional v2 provider binding distinguishes PR head, CI checkout and
 // production base. It is not a substitute for provider readback.
 const bound=input.version===2||input.base!==undefined||input.testedCommit!==undefined||input.currentBase!==undefined;
 if(bound&&(!sha(input.base)||!sha(input.testedCommit)||!sha(input.currentBase)||input.base!==input.currentBase))return result('blocked','base','current pre-merge production base differs or is unverified');
 const review=input.review;
 if(bound&&review?.base!==input.base)return result('blocked','test-review','review not bound to current base');
 if(!review||review.head!==input.candidate||review.complete!==true||review.unresolved!==0||
    !Array.isArray(review.tests)||!review.tests.length||review.tests.some(t=>!t||!validId(t.id)||!['current','updated'].includes(t.status)||typeof t.evidence!=='string'||!t.evidence.trim()||(t.status==='updated'&&(!t.approvedContract||t.securityPreserved!==true))))
  return result('blocked','test-review','affected regression review missing or unresolved');
 if(input.requiredChecksVerified!==true||!Array.isArray(input.requiredChecks)||!input.requiredChecks.length||input.requiredChecks.some(x=>!validId(x))||sort(input.requiredChecks).length!==input.requiredChecks.length)
  return result('blocked','ci','required check inventory not verified');
 if(!Array.isArray(input.checks))return result('pending','ci','await actual required check results');
 const checks=new Map();
 for(const c of input.checks){
  if(!c||!validId(c.id)||checks.has(c.id))return result('blocked','ci','ambiguous evidence');
  checks.set(c.id,c);
 }
 for(const id of input.requiredChecks){
  const c=checks.get(id);
  if(!c||c.candidate!==input.candidate||c.tree!==input.testedTree||bound&&(c.base!==input.base||c.testedCommit!==input.testedCommit))return result('pending','ci','missing current check: '+id);
  if(['failure','cancelled','timed_out','action_required','skipped','neutral'].includes(c.status))return result('blocked','ci','required check not successful: '+id);
  if(c.status!=='success')return result('pending','ci','required check pending: '+id);
 }
 const m=input.merge;
 if(!m)return result('pending','merge','checked merge not confirmed');
 if(!sha(m.commit)||m.candidate!==input.candidate||m.tree!==input.testedTree||m.checked!==true||bound&&m.base!==input.base)return result('blocked','merge','merge evidence mismatch');
 const d=input.deployment;
 if(!d)return result('pending','deployment','production deployment not confirmed');
 if(d.commit!==m.commit||d.target!==input.target)return result('blocked','deployment','deployment target/commit mismatch');
 if(['failed','cancelled','error'].includes(d.status))return result('blocked','deployment','deployment failed');
 if(d.status!=='ready')return result('pending','deployment','deployment pending');
 if(!input.live)return result('pending','live-readback','independent LIVE readback pending');
 if(input.live.commit!==m.commit||input.live.target!==input.target||input.live.independent!==true||input.live.status!=='pass')return result('blocked','live-readback','LIVE evidence mismatch or failure');
 return result('live','complete','verified CI, merge, production deployment and LIVE');
}
