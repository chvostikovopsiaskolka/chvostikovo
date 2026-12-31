// Shared QA-SCOPE-01 CI entrypoint for npm projects.
// A project adapter must establish graph completeness and runner inventory.
// Missing, changed or unvalidated evidence runs the full existing npm suite.
import {planImpact} from './qa-impact-core.mjs';
import {classifyPresentationDiff} from './qa-source-graph.mjs';
import {assessTestSync} from './qa-test-sync.mjs';
import assertionTools from './qa-assertions.cjs';
import {execFileSync,spawnSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const validPath=s=>typeof s==='string'&&s.length>0&&s.length<2048&&!/[\\\r\n\0]/.test(s)&&!s.startsWith('/')&&s.split('/').every(p=>p&&p!=='.'&&p!=='..');
const uniq=x=>[...new Set(x)].sort();
const policy=p=>p.startsWith('.github/')||p==='.gitattributes'||p==='AGENTS.md'||/^(package(?:-lock)?\.json|npm-shrinkwrap\.json|[a-z]+\.lock(?:b)?|pnpm-lock\.yaml|vercel\.json|wrangler\.(?:toml|jsonc?)|vite\.config(?:\.[\w-]+)?\.[cm]?[jt]s|tsconfig(?:\.[\w-]+)?\.json)$/.test(p)||/^scripts\/qa-/.test(p)||/^(?:scripts|tools)\/[^/]*(?:impact|selector)(?:[.-]|$)/.test(p);
const full=reason=>({mode:'full',tests:[],reasons:[reason]});
const policyPlan=changes=>{const paths=uniq(changes.filter(c=>policy(c.path)).map(c=>c.path));return paths.length?{...full('policy changed: '+paths.join(', ')),policyPaths:paths}:null;};
export function parseDiff(raw){
 const fields=raw.split('\0');
 if(fields.pop()!==''||fields.length%2)throw Error('incomplete diff');
 const changes=[];
 for(let i=0;i<fields.length;i+=2){
  if(!['A','M','D'].includes(fields[i])||!validPath(fields[i+1]))throw Error('unsupported path or status');
  changes.push({status:fields[i],path:fields[i+1]});
 }
 if(uniq(changes.map(c=>c.path)).length!==changes.length)throw Error('duplicate paths');
 return changes;
}
export function preparePlan({base,head,changes,before,after,inventory}={}){
 try{
  if(!sha(base)||!sha(head)||base===head||!Array.isArray(changes)||!changes.length)return full('unverified diff');
  if(changes.some(c=>!c||!validPath(c.path)||!['A','M','D'].includes(c.status)))return full('unknown change');
  const policyResult=policyPlan(changes);if(policyResult)return policyResult;
  // The independently required qa.testSync guard validates this receipt.
  // Updating candidate-bound assertion evidence is not a product dependency;
  // otherwise every properly reviewed product edit would silently run full.
  changes=changes.filter(c=>c.path!=='.qa/test-sync.json');
  if(!changes.length)return full('assertion review metadata only');
  if(!Array.isArray(inventory)||!inventory.length||inventory.some(id=>!validPath(id))||uniq(inventory).length!==inventory.length)return full('invalid runner inventory');
  if(JSON.stringify(uniq(inventory))!==JSON.stringify(uniq(after?.tests||[])))return full('inventory mismatch');
  if(!before?.complete||!after?.complete||!Array.isArray(before.nodes)||!Array.isArray(after.nodes))return full('incomplete graph');
  const a=new Map(before.nodes.map(n=>[n.id,n])),b=new Map(after.nodes.map(n=>[n.id,n]));
  const sig=n=>n&&JSON.stringify([n.digest,n.kind,n.risk,n.opaque,uniq(n.deps||[]),n.path]);
  const delta=uniq([...a.keys(),...b.keys()]).filter(id=>sig(a.get(id))!==sig(b.get(id)));
  const paths=new Set(changes.map(c=>c.path));
  for(const id of delta)for(const n of [a.get(id),b.get(id)])if(n&&(!validPath(n.path)||!paths.has(n.path)))return full('graph delta outside exact diff');
  for(const p of paths)if(!delta.some(id=>a.get(id)?.path===p||b.get(id)?.path===p))return full('unexplained Git path: '+p);
  const plan=planImpact({base,head,exactDiff:true,before,after});
  if(plan.mode!=='scoped'||!plan.tests.length||plan.tests.some(id=>!inventory.includes(id)))return full(plan.reasons?.join('; ')||'no verified scope');
  return plan;
 }catch(e){return full('invalid evidence: '+e.message);}
}
// Optional independent phase evidence belongs to the existing adapter. This
// is a shadow-only consistency check, not an execution or acceptance gate.
// Observations must come from a verified producer; hashes bind evidence but
// cannot prove that a provider actually executed commands or saw all states.
const hex64=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const byteDigest=value=>createHash('sha256').update(value).digest('hex');
const fingerprint=value=>byteDigest(JSON.stringify(value));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ids=x=>Array.isArray(x)&&x.length>0&&x.every(validPath)&&uniq(x).length===x.length;
const argv=x=>Array.isArray(x)&&x.length>0&&x.every(v=>typeof v==='string'&&v.length>0&&!/[\r\n\0]/.test(v));
const env=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([k,v])=>/^[A-Z_][A-Z0-9_]*$/.test(k)&&typeof v==='string'&&!/[\r\n\0]/.test(v));
const sorted=x=>[...x].sort((a,b)=>a.id.localeCompare(b.id));
export function scenarioEvidenceFingerprint({base,head,group,before,after,inventory,gates,manifest}){
 // Includes the exact two graphs (source digests and edges), runner and gate
 // inventories, and all observed commands/runtime/assertion evidence.
 const graph=x=>({complete:x.complete,nodes:sorted(x.nodes).map(n=>({...n,deps:uniq(n.deps)})),tests:uniq(x.tests)});
 const {fingerprint:ignored,...body}=manifest;
 return fingerprint({base,head,group,before:graph(before),after:graph(after),inventory:uniq(inventory),gates:[...gates].sort(),manifest:body});
}
export function assessIndependentScenarios({base,head,group,changes,before,after,inventory,gates,manifest,readBefore,readAfter}={}){
 const fail=reason=>({mode:'full',scenarios:[],reason,advisoryOnly:true});
 try{
  if(!manifest||manifest.version!==1||manifest.base!==base||manifest.head!==head||manifest.group!==group||!sha(base)||!sha(head)||base===head||!before?.complete||!after?.complete||!ids(inventory)||!same(uniq(before.tests),uniq(inventory))||!same(uniq(after.tests),uniq(inventory)))return fail('missing or stale exact scenario inventory');
  if(!Array.isArray(gates)||!gates.length||gates.some(g=>typeof g!=='string'||!g.trim()||/[\r\n\0]/.test(g))||uniq(gates).length!==gates.length||!Array.isArray(manifest.fixtures)||!Array.isArray(manifest.scenarios)||!manifest.scenarios.length||typeof readBefore!=='function'||typeof readAfter!=='function')return fail('missing scenario, gate or source inventory');
  if(!hex64(manifest.fingerprint)||manifest.fingerprint!==scenarioEvidenceFingerprint({base,head,group,before,after,inventory,gates,manifest}))return fail('scenario evidence fingerprint mismatch');
  const a=new Map(before.nodes.map(n=>[n.id,n])),b=new Map(after.nodes.map(n=>[n.id,n]));
  const fullRun=manifest.fullRun;
  if(!fullRun||fullRun.status!=='pass'||fullRun.complete!==true||fullRun.base!==base||fullRun.head!==head||!hex64(fullRun.runtime)||!hex64(fullRun.artifact)||!Array.isArray(fullRun.gates)||uniq(fullRun.gates).length!==fullRun.gates.length||!same(uniq(fullRun.gates),uniq(gates)))return fail('missing exact full run, runtime, artifact or retained gates');
  const fixtures=new Map(),catalog=new Map(),phaseIds=new Set(),commands=new Set();
  for(const entry of manifest.fixtures){
   if(!entry||!inventory.includes(entry.path)||fixtures.has(entry.path)||!hex64(entry.digest)||!Array.isArray(entry.assertions)||!entry.assertions.length||!Array.isArray(entry.claims)||!entry.claims.length)return fail('invalid full fixture evidence');
   const fixtureText=readAfter(entry.path);
   if(byteDigest(readBefore(entry.path))!==entry.digest||byteDigest(fixtureText)!==entry.digest)return fail('fixture bytes changed: '+entry.path);
   if(!/\.(?:[cm]?js|jsx|tsx?)$/.test(entry.path))return fail('unsupported assertion fixture syntax');
   // Catalog records stable assertion IDs/digests from the independently
   // observed full fixture, not just literal expectation masks.
   const byId=new Map(),positions=new Set();
   for(const assertion of entry.assertions){
    if(!assertion||!validPath(assertion.id)||!hex64(assertion.digest)||byId.has(assertion.id)||!Number.isSafeInteger(assertion.start)||!Number.isSafeInteger(assertion.end)||assertion.start<0||assertion.end<=assertion.start||assertion.end>fixtureText.length||byteDigest(fixtureText.slice(assertion.start,assertion.end))!==assertion.digest)return fail('invalid full assertion catalog');
    const span=assertion.start+':'+assertion.end;
    if(positions.has(span))return fail('duplicate assertion span');
    positions.add(span);byId.set(assertion.id,assertion);
   }
   // The existing assertion parser recognizes literal expectation sites,
   // not arbitrary helper/assert calls. Require at least every recognized
   // site in the producer's full inventory; complete observation of other
   // assertion forms remains a separate provider acceptance requirement.
   for(const site of assertionTools.splitAssertions(fixtureText,entry.path).sites)if(!positions.has(site.start+':'+site.end))return fail('recognized assertion absent from full catalog');
   const pairs=claims=>claims.flatMap(c=>{
    if(!c||!validPath(c.source)||!ids(c.assertions)||c.assertions.some(id=>!byId.has(id))||a.get(c.source)?.kind!=='source'||b.get(c.source)?.kind!=='source'||a.get(c.source).opaque||b.get(c.source).opaque)throw Error('unknown, dynamic or unproved consumer claim');
    return c.assertions.map(id=>JSON.stringify([c.source,id]));
   });
   const expected=pairs(entry.claims);
   if(uniq(expected).length!==expected.length||!same(uniq(expected.map(pair=>JSON.parse(pair)[1])),uniq([...byId.keys()])))return fail('missing or duplicate full consumer assertion claims');
   fixtures.set(entry.path,{entry,byId,pairs,expected,observed:new Set(),assertions:new Set()});
  }
  if(!same(uniq([...fixtures.keys()]),uniq(inventory)))return fail('full fixture inventory incomplete');
  const scenarios=[];
  for(const phase of manifest.scenarios){
   const fixture=fixtures.get(phase?.fixture),obs=phase?.observation;
   if(!fixture||!validPath(phase.id)||phaseIds.has(phase.id)||a.has(phase.id)||b.has(phase.id)||!argv(phase.command)||!env(phase.env)||!phase.setup||!['fresh-context','reset','not-stateful'].includes(phase.setup.strategy)||!Array.isArray(phase.setup.inputs)||!phase.setup.inputs.length||!Array.isArray(phase.assertions)||!phase.assertions.length||!Array.isArray(phase.claims)||!phase.claims.length)return fail('invalid independent scenario identity, invocation or assertions');
   const setupPaths=new Set();
   for(const input of phase.setup.inputs){
    if(!input||!validPath(input.path)||setupPaths.has(input.path)||!hex64(input.digest)||byteDigest(readBefore(input.path))!==input.digest||byteDigest(readAfter(input.path))!==input.digest)return fail('missing or changed scenario setup input');
    setupPaths.add(input.path);
   }
   if(!setupPaths.has(phase.fixture))return fail('setup is not bound to exact fixture');
   const executionKey=JSON.stringify([phase.command,Object.entries(phase.env).sort()]);
   const invocation=JSON.stringify([executionKey,phase.setup]);
   if(commands.has(executionKey))return fail('scenario invocation is not independently distinguishable');
   commands.add(executionKey);phaseIds.add(phase.id);
   if(!obs||obs.status!=='pass'||obs.complete!==true||obs.base!==base||obs.head!==head||obs.artifact!==fullRun.artifact||obs.runtime!==fullRun.runtime||obs.fixtureDigest!==fixture.entry.digest||!same(obs.command,phase.command)||!same(obs.env,phase.env)||!same(obs.setup,phase.setup)||!same(obs.assertions,phase.assertions)||!same(obs.claims,phase.claims))return fail('unverified or stale independent scenario observation');
   const idsSeen=new Set();
   for(const assertion of phase.assertions){
    if(!assertion||idsSeen.has(assertion.id)||!same(fixture.byId.get(assertion.id),assertion))return fail('scenario assertion identity mismatch');
    idsSeen.add(assertion.id);fixture.assertions.add(assertion.id);
   }
   const pairs=fixture.pairs(phase.claims);
   if(uniq(pairs).length!==pairs.length||!same(uniq(pairs.map(pair=>JSON.parse(pair)[1])),uniq([...idsSeen]))||pairs.some(pair=>!fixture.expected.includes(pair)||!idsSeen.has(JSON.parse(pair)[1])))return fail('unproved scenario consumer/assertion claim');
   for(const pair of pairs)fixture.observed.add(pair);
   for(const c of phase.claims)catalog.set(c.source,true);
   scenarios.push({id:phase.id,path:phase.fixture,kind:'test',risk:'local',opaque:false,digest:fingerprint([fixture.entry.digest,invocation,phase.assertions,phase.claims]),deps:uniq(phase.claims.map(c=>c.source))});
  }
  for(const fixture of fixtures.values())if(!same(uniq([...fixture.assertions]),uniq([...fixture.byId.keys()]))||!same(uniq([...fixture.observed]),uniq(fixture.expected)))return fail('scenario coverage does not partition full observed assertions/consumers');
  // Replace only the declared runner entries, retaining ALL existing static
  // fixture dependencies in each phase. Existing graph delta/closure/risk
  // rules remain authoritative; an unresolved or opaque source is full.
  const expand=snapshot=>{
   const tests=new Map(snapshot.nodes.filter(n=>n.kind==='test').map(n=>[n.id,n]));
   if(!same(uniq([...tests.keys()]),uniq(inventory)))throw Error('fixture graph inventory mismatch');
   return {complete:true,tests:scenarios.map(n=>n.id),nodes:[...snapshot.nodes.filter(n=>n.kind!=='test'),...scenarios.map(n=>({...n,deps:uniq([...n.deps,...tests.get(n.path).deps])}))]};
  };
  const plan=preparePlan({base,head,changes,before:expand(before),after:expand(after),inventory:scenarios.map(n=>n.id)});
  if(plan.mode!=='scoped')return fail(plan.reasons.join('; '));
  const affected=plan.affected.filter(id=>b.get(id)?.kind==='source');
  if(affected.some(id=>!catalog.has(id)))return fail('missing positive consumer/assertion coverage: '+affected.filter(id=>!catalog.has(id)).join(', '));
  return {mode:'candidate-only',scenarios:plan.tests,affected,reason:'exact scenario claims and graph closure consistent; producer and real execution acceptance still required',evidenceFingerprint:manifest.fingerprint,advisoryOnly:true};
 }catch(e){return fail('invalid or incomplete scenario evidence: '+e.message);}
}

export async function planFromGit(base,head,{git=execFileSync,group='unit',shadow=false,loadAdapter=()=>import(pathToFileURL(resolve('scripts/qa-project-adapter.mjs')).href)}={}){
 let semanticImpact=null,independentScenarioSelection=null;
 const diagnostic=plan=>semanticImpact?{...plan,semanticImpact,...(independentScenarioSelection?{independentScenarioSelection}:{}),presentationSelection:semanticImpact.classification==='full'?{mode:'vetoed',reason:semanticImpact.reason}:{mode:'candidate-only',reason:'semantic evidence is advisory; runner acceptance and coverage remain required'}}:plan;
 try{
  if(!sha(base)||!sha(head)||base===head)return full('exact commits missing');
  const immutableReads=new Map();
  const run=args=>{
   const immutable=args[0]==='show'&&/^[a-f0-9]{40}:/.test(args[1]||'')||args[0]==='ls-tree'&&sha(args.at(-1));
   const key=immutable?JSON.stringify(args):null;
   if(key&&immutableReads.has(key))return immutableReads.get(key);
   const value=git('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
   if(key)immutableReads.set(key,value);return value;
  };
  for(const s of [base,head])run(['cat-file','-e',s+'^{commit}']);
  if(run(['rev-parse','HEAD']).trim()!==head||run(['status','--porcelain','--untracked-files=normal']).trim())return full('checkout not exact or clean');
  const changes=parseDiff(run(['diff','--name-status','-z','--no-renames',base,head,'--']));
  if(!changes.length)return full('empty Git diff');
  // The same exact Git diff can carry portable semantic proof in shadow mode,
  // even when a project has not yet mapped its runner to the common adapter.
  // Never use this diagnostic to change the required execution plan.
  semanticImpact=shadow?classifyPresentationDiff({changes,readBefore:p=>run(['show',base+':'+p]),readAfter:p=>run(['show',head+':'+p])}):null;
  const policyResult=policyPlan(changes);if(policyResult)return diagnostic(policyResult);
  let adapter;
  try{adapter=await loadAdapter();}catch(e){return diagnostic(full('adapter or Git proof unavailable: '+e.message));}
  if(adapter.approvedScopeVersion!==1||typeof adapter.snapshot!=='function'||typeof adapter.inventory!=='function'||typeof adapter.selectedCommand!=='function')return diagnostic(full('no accepted adapter'));
  if(adapter.scopeAccepted!==true&&!shadow)return full('project shadow/full acceptance pending; preserve original runner');
  // Only an exact candidate review can partition changed literal expectations
  // from the test program. Unreviewed/structural edits retain full regression.
  const modifiedTests=changes.filter(c=>c.status==='M'&&/(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[^.]+$/.test(c.path)).map(c=>c.path);
  let approvedTestUpdates=[];
  if(modifiedTests.length){
   let review;try{review=JSON.parse(run(['show',head+':.qa/test-sync.json']));}catch{}
   const assessment=assessTestSync({base,head,changes,review,read:p=>run(['show',head+':'+p]),expectedTests:modifiedTests});
   if(assessment.complete)approvedTestUpdates=modifiedTests.filter(p=>{
    if(!review.tests.some(t=>t.path===p&&t.status==='updated'&&t.approvedContract&&t.securityPreserved===true))return false;
    const old=assertionTools.splitAssertions(run(['show',base+':'+p]),p),next=assertionTools.splitAssertions(run(['show',head+':'+p]),p);
    return old.sites.length>0&&old.shapeDigest===next.shapeDigest;
   });
  }
  approvedTestUpdates=Object.freeze(approvedTestUpdates);
  const context=ref=>Object.freeze({ref,base,head,approvedTestUpdates,listPaths:()=>run(['ls-tree','-r','--name-only','-z',ref]).split('\0').filter(Boolean),read:path=>{if(!validPath(path))throw Error('invalid path');return run(['show',ref+':'+path]);}});
  const [before,after,inventory]=await Promise.all([adapter.snapshot(context(base),group),adapter.snapshot(context(head),group),adapter.inventory(context(head),group)]);
  const plan=preparePlan({base,head,changes,before,after,inventory});
  if(shadow&&typeof adapter.scenarioManifest==='function'){
   if(semanticImpact.classification!=='presentation-candidate')independentScenarioSelection={mode:'full',scenarios:[],reason:'semantic FULL veto',advisoryOnly:true};
   else try{
    const manifest=await adapter.scenarioManifest(context(base),context(head),group);
    independentScenarioSelection=assessIndependentScenarios({base,head,group,changes,before,after,inventory,gates:adapter.requiredIndependentGates,manifest,readBefore:context(base).read,readAfter:context(head).read});
   }catch(e){independentScenarioSelection={mode:'full',scenarios:[],reason:'scenario evidence unavailable: '+e.message,advisoryOnly:true};}
  }
  if(plan.mode!=='scoped')return diagnostic(plan);
  const command=adapter.selectedCommand([...plan.tests],group);
  if(!Array.isArray(command)||!command.length||command.some(v=>typeof v!=='string'||/[\r\n\0]/.test(v))||!command[0].trim())return diagnostic(full('invalid selected command'));
  return diagnostic({...plan,command});
 }catch(e){return diagnostic(full('adapter or Git proof unavailable: '+e.message));}
}
export async function runCI(base,head,options={}){
 const plan=await planFromGit(base,head,options);
 const summary=JSON.stringify({base,head,mode:plan.mode,tests:plan.tests,reasons:plan.reasons});
 console.log('QA-SCOPE-01 '+summary);
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,'\nQA-SCOPE-01: '+summary+'\n');
 let command=plan.mode==='scoped'?plan.command:options.fullCommand;
 if(!command){
  let adapter;try{adapter=await (options.loadAdapter||(()=>import(pathToFileURL(resolve('scripts/qa-project-adapter.mjs')).href)))();}catch{}
  if(adapter?.fullCommand)command=await adapter.fullCommand(options.group||'unit');
 }
 command||=['npm','test'];
 if(process.platform==='win32'&&command[0]==='npm')command=[process.execPath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),...command.slice(1)];
 const result=(options.spawn||spawnSync)(command[0],command.slice(1),{stdio:'inherit',shell:false});
 if(result.error)throw result.error;
 return result.status===null?1:result.status;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv.includes('--plan'))console.log(JSON.stringify(await planFromGit(process.argv[2],process.argv[3],{group:process.argv[4]?.startsWith('--')?'unit':process.argv[4],shadow:process.argv.includes('--shadow')})));
 else process.exitCode=await runCI(process.argv[2],process.argv[3],{group:process.argv[4]||'unit'});
}
