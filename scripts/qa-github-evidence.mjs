// GitHub transport for QA-SCOPE-01 dependency observations. The project
// adapter still validates producer, runtime, graph and inventory independently.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const slug=s=>typeof s==='string'&&/^[\w.-]+\/[\w.-]+$/.test(s);
const key=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const group=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(s);
const workflow=s=>typeof s==='string'&&/^\.github\/workflows\/[\w.-]+\.ya?ml$/.test(s);
const repoIs=(value,expected)=>typeof value==='string'&&value.toLowerCase()===expected.toLowerCase();
export function evidenceArtifactName(groupId,keyId){
 if(!group(groupId)||!key(keyId))throw Error('invalid observation artifact identity');
 return 'qa-observations-'+groupId+'-'+keyId;
}
export async function recoverEvidence({repository,workflowPath,branch,base,baseTree,groupId,keyId,api,download}){
 if(!slug(repository)||!workflow(workflowPath)||!branch||!sha(base)||!sha(baseTree)||typeof api!=='function'||typeof download!=='function')throw Error('invalid recovery inputs');
 const name=evidenceArtifactName(groupId,keyId),prefix='repos/'+repository;
 const pullRequests=await api(prefix+'/commits/'+base+'/pulls');
 if(!Array.isArray(pullRequests))throw Error('invalid associated PR response');
 const candidates=pullRequests.filter(p=>typeof p?.merged_at==='string'&&p.merged_at&&p.merge_commit_sha===base&&p.base?.ref===branch&&repoIs(p.base.repo?.full_name,repository)&&repoIs(p.head?.repo?.full_name,repository)&&sha(p.head.sha));
 if(candidates.length!==1||!Number.isSafeInteger(candidates[0].number))return {result:'no-exact-merged-pr'};
 const pr=candidates[0],file=path.posix.basename(workflowPath);
 const response=await api(prefix+'/actions/workflows/'+file+'/runs?event=pull_request&status=success&head_sha='+pr.head.sha+'&per_page=5');
 if(!Array.isArray(response?.workflow_runs))throw Error('invalid prior workflow response');
 const runs=response.workflow_runs.filter(r=>Number.isSafeInteger(r?.id)&&r.id>0&&r.head_sha===pr.head.sha&&r.event==='pull_request'&&r.status==='completed'&&r.conclusion==='success'&&r.path===workflowPath&&repoIs(r.head_repository?.full_name,repository)&&(!r.pull_requests?.length||(Array.isArray(r.pull_requests)&&r.pull_requests.some(p=>p.number===pr.number))));
 for(const run of runs.slice(0,2)){
  const payload=await download(run.id,name);
  if(!payload)continue;
  if(payload.pullRequest===pr.number&&payload.testedTree===baseTree&&payload.artifactKey===keyId&&Object.keys(payload.groups??{}).length===1&&Array.isArray(payload.groups[groupId]))return {result:'recovered',payload,run:run.id};
 }
 return {result:'no-matching-successful-artifact'};
}
async function main(){
 const [workflowPath,groupId,keyId]=process.argv.slice(2);
 const {GITHUB_REPOSITORY:repository,GITHUB_BASE_REF:branch,BASE_SHA:base,QA_DEPENDENCY_EVIDENCE:target}=process.env;
 if(!target)throw Error('missing observation target');
 if(fs.existsSync(target)){console.log('QA recovery: exact cache already present');return;}
 const exec=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',timeout:8500,maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe']});
 if(!sha(base))throw Error('exact base missing');
 const baseTree=exec('git',['rev-parse',base+'^{tree}']).trim();
 const plan=await recoverEvidence({repository,workflowPath,branch,base,baseTree,groupId,keyId,
  api:route=>JSON.parse(exec('gh',['api',route])),
  download:(run,name)=>{
   const tmp=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'qa-observations-'));
   try{
    exec('gh',['run','download',String(run),'--repo',repository,'--name',name,'--dir',tmp]);
    const file=path.join(tmp,'evidence.json'),st=fs.lstatSync(file);
    if(!st.isFile()||st.size>4*1024*1024)return null;
    return JSON.parse(fs.readFileSync(file,'utf8'));
   }catch{return null;}finally{fs.rmSync(tmp,{recursive:true,force:true});}
  }});
 console.log('QA recovery: '+plan.result+(plan.run?' (verified run '+plan.run+')':''));
 if(plan.payload){
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,JSON.stringify(plan.payload)+'\n',{flag:'wx'});
 }
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main().catch(()=>console.log('QA recovery: unavailable; original full fallback retained'));
