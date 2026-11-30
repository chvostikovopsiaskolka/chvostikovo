// Candidate-bound assertion review, used by both pre-push and CI. No network.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseDiff,planFromGit} from './qa-impact-ci.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const sha=s=>/^[a-f0-9]{40}$/.test(s||'');
const receipt='.qa/test-sync.json';
const infra=p=>p===receipt||p==='.gitattributes'||p==='.qa/baseline.json'||p.startsWith('.github/')||p.startsWith('.githooks/')||/^scripts\/qa-/.test(p)||/^tests\/qa-/.test(p)||p.endsWith('.md')&&!/^(?:src|site|dist|public)\//.test(p);
const testFile=p=>/(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[^.]+$/.test(p);
export function assessTestSync(input={}){
 try{return assess(input);}catch(e){return {complete:false,status:'blocked',reason:'invalid or incomplete review evidence: '+e.message};}
}
function assess({base,head,changes,read,review,expectedTests}={}){
 const blocked=reason=>({complete:false,status:'blocked',reason});
 if(!sha(base)||!sha(head)||base===head||!Array.isArray(changes)||!changes.length)return blocked('exact non-empty Git diff required');
 const product=changes.filter(c=>!infra(c.path));
 if(!product.length)return {complete:true,status:'pass',reason:'infrastructure/documentation only; product assertions unchanged',tests:[]};
 const files=product.map(c=>({path:c.path,status:c.status,digest:c.status==='D'?null:hash(read(c.path))})).sort((a,b)=>a.path.localeCompare(b.path));
 const fingerprint=hash(JSON.stringify({base,files}));
 if(!review||review.version!==1||review.base!==base||review.fingerprint!==fingerprint)return {...blocked('missing or stale .qa/test-sync.json for this exact content'),fingerprint};
 if(!Array.isArray(review.tests)||!review.tests.length||review.tests.some(t=>!t||!testFile(t.path)&&!expectedTests?.includes(t.path)||!['current','updated'].includes(t.status)||typeof t.evidence!=='string'||t.evidence.trim().length<12||t.digest!==hash(read(t.path))||(t.status==='updated'&&(!t.approvedContract||t.securityPreserved!==true))))return blocked('missing current assertion evidence, approved contract or preserved security');
 if(!Array.isArray(expectedTests)||!expectedTests.length||expectedTests.some(p=>!review.tests.some(t=>t.path===p)))return blocked('affected test inventory missing or not fully reviewed');
 if(new Set(review.tests.map(t=>t.path)).size!==review.tests.length)return blocked('duplicate reviewed tests');
 for(const c of product.filter(c=>testFile(c.path)&&c.status!=='D'))if(!review.tests.some(t=>t.path===c.path&&t.status==='updated'&&t.approvedContract&&t.securityPreserved===true))return blocked('changed test requires an approved update with preserved security: '+c.path);
 for(const c of product.filter(c=>testFile(c.path)&&c.status==='D'))if(!review.removedTests?.some(t=>t.path===c.path&&typeof t.evidence==='string'&&t.evidence.length>=20&&t.approvedContract&&t.securityPreserved===true))return blocked('deleted regression needs proven duplication/retirement evidence: '+c.path);
 if(review.complete!==true||review.unresolved!==0||typeof review.scopeEvidence!=='string'||review.scopeEvidence.trim().length<20)return blocked('affected historical regression review incomplete');
 return {complete:true,status:'pass',reason:'current candidate-bound assertion review',fingerprint,tests:review.tests.map(t=>t.path)};
}
export async function checkFromGit(base,head,{git=execFileSync}={}){
 const immutableReads=new Map();
 const cachedGit=(file,args,options)=>{
  const immutable=args[0]==='show'&&/^[a-f0-9]{40}:/.test(args[1]||'')||args[0]==='ls-tree'&&sha(args.at(-1));
  const key=immutable?JSON.stringify(args):null;if(key&&immutableReads.has(key))return immutableReads.get(key);
  const value=git(file,args,options);if(key)immutableReads.set(key,value);return value;
 };
 const run=args=>cachedGit('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
 try{
  for(const s of [base,head]){if(!sha(s))throw Error('exact commits missing');run(['cat-file','-e',s+'^{commit}']);}
  if(run(['rev-parse','HEAD']).trim()!==head||run(['diff','--name-only',head,'--']).trim())throw Error('candidate mismatch or uncommitted tracked changes');
  const changes=parseDiff(run(['diff','--name-status','-z','--no-renames',base,head,'--']));
  let expectedTests=[];
  if(changes.some(c=>!infra(c.path))){
   const adapter=await import(pathToFileURL(resolve('scripts/qa-project-adapter.mjs')).href);
   const ctx={ref:head,listPaths:()=>run(['ls-tree','-r','--name-only','-z',head]).split('\0').filter(Boolean),read:p=>run(['show',head+':'+p])};
   for(const group of adapter.reviewGroups||['unit']){
    const plan=await planFromGit(base,head,{git:cachedGit,group});
    expectedTests.push(...(plan.mode==='scoped'?plan.tests:await adapter.inventory(ctx,group)));
   }
   expectedTests=[...new Set(expectedTests)];
  }
  let review;try{review=JSON.parse(run(['show',head+':'+receipt]));}catch{}
  return assessTestSync({base,head,changes,read:p=>run(['show',head+':'+p]),review,expectedTests});
 }catch(e){return {complete:false,status:'blocked',reason:e.message};}
}
// Compare the whole candidate against its configured PR target on every push.
// The remote feature tip is not the PR base, including after the first push.
export function pushReviewBase(head,target='origin/main',{git=execFileSync,remoteRef,remoteHead,remoteName}={}){
 if(!sha(head)||!/^[-a-zA-Z0-9_./]+$/.test(target)||target.startsWith('-'))throw Error('invalid push target');
 const targetBranch=target.replace(/^[^/]+\//,'');
 const advertisedTarget=remoteRef==='refs/heads/'+targetBranch&&sha(remoteHead)&&!/^0+$/.test(remoteHead);
 const ref=advertisedTarget?remoteHead:target;
 const options={encoding:'utf8',stdio:['pipe','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}};
 let base,bootstrapped=false;
 try{base=git('git',['rev-parse','--verify',ref+'^{commit}'],options).trim();}
 catch{
  // Only a Starter-created neutral root and a verified empty remote permit
  // the first project push. Missing/stale refs in existing repos still block.
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(remoteName||''))throw Error('missing PR target; fetch the configured target before push');
  try{
   base=git('git',['config','--local','--get','qa.bootstrapSeed'],options).trim();
   if(!sha(base)||git('git',['rev-list','--max-parents=0',base],options).trim()!==base)throw Error('invalid neutral seed');
   const paths=git('git',['ls-tree','-r','--name-only',base],options).trim().split('\n');
   if(['.qa/baseline.json','.github/workflows/qa-ci.yml','.githooks/pre-push','scripts/qa-test-sync.mjs','scripts/qa-impact-core.mjs'].some(p=>!paths.includes(p))||paths.some(p=>!/^scripts\/qa-[\w.-]+\.[cm]js$/.test(p)&&!['.qa/baseline.json','.github/workflows/qa-ci.yml','.githooks/pre-push','.gitattributes'].includes(p)))throw Error('seed contains product or unknown source');
   if(git('git',['ls-remote','--heads',remoteName],options).trim())throw Error('remote is not empty');
   bootstrapped=true;
  }catch{throw Error('bootstrap requires a neutral Starter root and a verified empty remote; fetch existing production instead');}
 }
 if(!sha(base))throw Error('unresolved PR target');
 if(!bootstrapped&&!advertisedTarget&&remoteName){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(remoteName))throw Error('invalid remote name');
  let line;try{line=git('git',['ls-remote','--heads',remoteName,'refs/heads/'+targetBranch],options).trim();}catch{throw Error('cannot verify current production target; resolve Git access before push');}
  const match=/^([a-f0-9]{40})\s+(refs\/heads\/[^\r\n]+)$/.exec(line);
  if(!match||match[2]!=='refs/heads/'+targetBranch)throw Error('production target is absent or ambiguous on configured remote');
  if(match[1]!==base){
   try{git('git',['cat-file','-e',match[1]+'^{commit}'],options);}catch{throw Error('fetch current production target before push');}
   base=match[1];
  }
 }
 try{git('git',['merge-base','--is-ancestor',base,head],options);}catch{throw Error('candidate must integrate current PR target before push');}
 return base;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 let [base,head]=process.argv.slice(2);
 if(base==='--pre-push'){
  const lines=readFileSync(0,'utf8').trim().split('\n').filter(Boolean);
  let failed=false;
  for(const line of lines){
   const fields=line.trim().split(/\s+/);head=fields[1];base=fields[3];
   if(/^0+$/.test(head))continue;
   try{base=pushReviewBase(head,process.argv[3]||'origin/main',{remoteRef:fields[2],remoteHead:fields[3],remoteName:process.argv[4]});}catch(e){console.error('qa.testSync '+JSON.stringify({complete:false,status:'blocked',reason:e.message}));failed=true;continue;}
   const result=await checkFromGit(base,head);console.error('qa.testSync '+JSON.stringify(result));failed ||= !result.complete;
  }
  process.exitCode=failed?1:0;
 }else{
  const result=await checkFromGit(base,head);console.log(JSON.stringify(result));process.exitCode=result.complete?0:1;
 }
}
