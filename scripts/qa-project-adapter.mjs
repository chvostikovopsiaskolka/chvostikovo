// Actual workflow inventory, including historical and security fixtures.
import {createSourceAdapter} from './qa-source-graph.mjs';
import {workflowInventory} from './qa-workflow-inventory.mjs';
import {readFileSync} from 'node:fs';
import {dependencyRuntime,dependencyInventory,dependencySnapshot} from './qa-customer-dependencies.mjs';
const adapter=createSourceAdapter({groups:{unit:ctx=>workflowInventory(ctx,'.github/workflows/admin-stability.yml','verify'),browser:ctx=>workflowInventory(ctx,'.github/workflows/admin-stability.yml','liquid-v3-browser')},runner:['node','scripts/qa-run-list.mjs']});
export const approvedScopeVersion=1,scopeAccepted=true;
// Assertion review always covers real physical fixtures, including every
// native case in a reviewed file; execution may select individual native cases.
export const reviewGroups=['review-unit','review-browser'];
export {dependencyRuntime};
function rows(ctx,group){
 const location=process.env.QA_DEPENDENCY_EVIDENCE;
 if(!location)throw Error('Dependency evidence path not configured');
 let source;
 try{source=readFileSync(location,'utf8');}catch(error){
  if(error.code==='ENOENT')throw Error('Dependency evidence cache miss: file absent');
  throw Error('Dependency evidence cannot be read');
 }
 let evidence;
 try{evidence=JSON.parse(source);}catch{throw Error('Dependency evidence cache contains invalid JSON');}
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
