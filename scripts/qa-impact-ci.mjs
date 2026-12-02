// Shared QA-SCOPE-01 CI entrypoint for npm projects.
// A project adapter must establish graph completeness and runner inventory.
// Missing, changed or unvalidated evidence runs the full existing npm suite.
import {planImpact} from './qa-impact-core.mjs';
import {assessTestSync} from './qa-test-sync.mjs';
import assertionTools from './qa-assertions.cjs';
import {execFileSync,spawnSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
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
export async function planFromGit(base,head,{git=execFileSync,group='unit',shadow=false,loadAdapter=()=>import(pathToFileURL(resolve('scripts/qa-project-adapter.mjs')).href)}={}){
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
  const policyResult=policyPlan(changes);if(policyResult)return policyResult;
  const adapter=await loadAdapter();
  if(adapter.approvedScopeVersion!==1||typeof adapter.snapshot!=='function'||typeof adapter.inventory!=='function'||typeof adapter.selectedCommand!=='function')return full('no accepted adapter');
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
  if(plan.mode!=='scoped')return plan;
  const command=adapter.selectedCommand([...plan.tests],group);
  if(!Array.isArray(command)||!command.length||command.some(v=>typeof v!=='string'||/[\r\n\0]/.test(v))||!command[0].trim())return full('invalid selected command');
  return {...plan,command};
 }catch(e){return full('adapter or Git proof unavailable: '+e.message);}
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
