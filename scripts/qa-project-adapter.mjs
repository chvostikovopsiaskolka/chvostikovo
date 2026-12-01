// QA-SCOPE-01 v2: inventory mirrors this project's existing runner, no component names.
import {createSourceAdapter} from './qa-source-graph.mjs';
export const {approvedScopeVersion,scopeAccepted,reviewGroups,inventory,snapshot,selectedCommand,fullCommand}=createSourceAdapter({groups:{unit:/^scripts\/public-web-impact\.test\.cjs$/,browser:/^scripts\/check-web-runtime\.cjs$/},runner:["node","--test"],fallback:{"unit":["node","--test","scripts/public-web-impact.test.cjs"]}});
