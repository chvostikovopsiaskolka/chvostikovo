// Actual workflow inventory, including historical and security fixtures.
import {createSourceAdapter} from './qa-source-graph.mjs';
import {workflowInventory} from './qa-workflow-inventory.mjs';
const adapter=createSourceAdapter({groups:{unit:ctx=>workflowInventory(ctx,'.github/workflows/admin-stability.yml','verify'),browser:ctx=>workflowInventory(ctx,'.github/workflows/admin-stability.yml','liquid-v3-browser')},runner:['node','scripts/qa-run-list.mjs']});
export const {approvedScopeVersion,scopeAccepted,reviewGroups,inventory,snapshot,selectedCommand}=adapter;
// Keep the existing workflow's build prerequisites, environment variants and
// full fallback. The generic command must never silently omit them.
export async function fullCommand(){throw Error('customer full execution is owned by admin-stability.yml; use that verified workflow');}
