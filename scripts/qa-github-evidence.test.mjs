import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceArtifactName,recoverEvidence} from './qa-github-evidence.mjs';
const repository='owner/project',branch='release',workflowPath='.github/workflows/checks.yml';
const base='a'.repeat(40),baseTree='b'.repeat(40),head='c'.repeat(40),groupId='browser',keyId='f'.repeat(64),prNumber=19;
const ref={repo:{full_name:repository}};
const pr={number:prNumber,merged_at:'2026-12-06T11:10:52Z',merge_commit_sha:base,base:{...ref,ref:branch},head:{...ref,sha:head}};
const success={id:481,path:workflowPath,head_sha:head,head_repository:{full_name:repository},event:'pull_request',status:'completed',conclusion:'success',pull_requests:[]};
const payload={testedTree:baseTree,pullRequest:prNumber,artifactKey:keyId,groups:{browser:[]}};
function setup({prs=[pr],runs=[success],artifact=payload}={}){
 const downloads=[];
 const api=async endpoint=>endpoint.includes('/commits/')?prs:{workflow_runs:runs};
 const download=async(id,name)=>{downloads.push([id,name]);return artifact;};
 return {result:()=>recoverEvidence({repository,branch,workflowPath,base,baseTree,groupId,keyId,api,download}),downloads};
}
test('recover already verified observations for the exact merged tree and key',async()=>{
 const x=setup();
 assert.deepEqual(await x.result(),{result:'recovered',payload,run:success.id});
 assert.deepEqual(x.downloads,[[success.id,evidenceArtifactName(groupId,keyId)]]);
});
test('reject unmerged, foreign, ambiguous and unrelated PRs before fetching artifact',async()=>{
 for(const prs of [[{...pr,merged_at:null}],[{...pr,head:{...pr.head,repo:{full_name:'other/project'}}}],[{...pr,merge_commit_sha:head}],[pr,pr],[{...pr,base:{...pr.base,ref:'wrong'}}]]){
  const x=setup({prs});
  assert.equal((await x.result()).result,'no-exact-merged-pr');assert.deepEqual(x.downloads,[]);
 }
});
test('reject failed, ongoing, wrong workflow, different head and wrong PR runs',async()=>{
 for(const run of [{conclusion:'failure'},{status:'in_progress'},{path:'.github/workflows/other.yml'},{head_sha:base},{pull_requests:[{number:999}]},{event:'push'},{head_repository:{full_name:'other/project'}}]){
  const x=setup({runs:[{...success,...run}]});
  assert.equal((await x.result()).result,'no-matching-successful-artifact');assert.deepEqual(x.downloads,[]);
 }
});
test('artifact missing or bound to other tree, key, PR or group cannot narrow scope',async()=>{
 for(const artifact of [null,{testedTree:head},{artifactKey:'e'.repeat(64)},{pullRequest:20},{groups:{unit:[]}},{groups:{browser:[],unit:[]}}]){
  const x=setup({artifact:artifact&&{...payload,...artifact}});
  assert.equal((await x.result()).result,'no-matching-successful-artifact');
 }
});
