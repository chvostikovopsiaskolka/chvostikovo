// Actual workflow inventory, including historical and security fixtures.
import {createSourceAdapter} from './qa-source-graph.mjs';
import {workflowInventory} from './qa-workflow-inventory.mjs';
import {readFileSync} from 'node:fs';
import {dependencyRuntime,dependencyInventory,dependencySnapshot,inlineShadowContext} from './qa-customer-dependencies.mjs';
const adapter=createSourceAdapter({groups:{unit:ctx=>workflowInventory(ctx,'.github/workflows/admin-stability.yml','verify'),browser:ctx=>{const file='.github/workflows/admin-stability.yml';return workflowInventory(ctx,file,/^  customer-browser-lanes:\s*$/m.test(ctx.read(file))?'customer-browser-lanes':'liquid-v3-browser');}},runner:['node','scripts/qa-run-list.mjs']});
export const approvedScopeVersion=1,scopeAccepted=true;
// Assertion review always covers real physical fixtures, including every
// native case in a reviewed file; execution may select individual native cases.
export const reviewGroups=['review-unit','review-browser'];
export {dependencyRuntime};
function rows(ctx,group){
 const file=process.env.QA_DEPENDENCY_EVIDENCE;
 if(!file)throw Error('Dependency evidence unavailable: no configured file');
 let raw;try{raw=readFileSync(file,'utf8');}catch(error){
  throw Error('Dependency evidence unavailable: '+(error.code==='ENOENT'?'cache file missing':'cannot read cache file'));
 }
 let evidence;try{evidence=JSON.parse(raw);}catch{throw Error('Dependency evidence unavailable: malformed JSON');}
 return dependencyInventory(ctx,group,evidence,dependencyRuntime(group));
}
export function inventory(ctx,group='unit'){
 if(group.startsWith('review-'))return adapter.inventory(ctx,group.slice(7));
 return rows(ctx,group).map(r=>r.id).sort();
}
// All operations below are synchronous. Throw synchronously so the planner can
// catch missing evidence before constructing promises; avoid an orphan rejection
// when the subsequent inventory call also throws.
export function snapshot(ctx,group='unit'){
 // Pre-push review always includes the complete physical assertion inventory.
 // A cold execution cache must not prevent review or masquerade as coverage.
 if(group.startsWith('review-'))return {complete:false,nodes:[],tests:inventory(ctx,group)};
 return dependencySnapshot(ctx,rows(ctx,group));
}
export function selectedCommand(tests,group='unit'){return ['node','scripts/qa-customer-run.mjs','--group='+group,...tests];}
// Keep the existing workflow's build prerequisites, environment variants and
// full fallback. The generic command must never silently omit them.
export async function fullCommand(){throw Error('customer full execution is owned by admin-stability.yml; use that verified workflow');}

// The unmodified portable planner accepts an explicit adapter loader. Shadow
// snapshots use the same inventory and runner but never own execution output.
export const inlineShadowAdapter={approvedScopeVersion,scopeAccepted,
 snapshot:(ctx,group)=>snapshot(inlineShadowContext(ctx),group),
 inventory:(ctx,group)=>inventory(inlineShadowContext(ctx),group),selectedCommand};
