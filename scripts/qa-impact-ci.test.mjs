import test from 'node:test';
import assert from 'node:assert/strict';
import {preparePlan,parseDiff,planFromGit,runCI,scenarioEvidenceFingerprint,assessIndependentScenarios} from './qa-impact-ci.mjs';
import {dirname,join} from 'node:path';
import {createSourceAdapter} from './qa-source-graph.mjs';
import {assessTestSync} from './qa-test-sync.mjs';
import {createHash} from 'node:crypto';
const hash=c=>c.repeat(40),base=hash('a'),head=hash('b');
const n=(id,path,deps=[],kind='source',risk='local')=>({id,path,deps,kind,risk,opaque:false,digest:base});
const nodes=[n('hero','src/hero.js'),n('crm','src/crm.js',[],'source','critical'),n('nav','src/nav.js'),n('page','src/page.js',['hero','nav']),n('other','src/other.js',['nav']),n('tests/hero.test.js','tests/hero.test.js',['page'],'test'),n('tests/other.test.js','tests/other.test.js',['other'],'test'),n('tests/crm.test.js','tests/crm.test.js',['crm'],'test')];
const inventory=nodes.filter(n=>n.kind==='test').map(n=>n.id),snap=nodes=>({complete:true,nodes,tests:inventory});
const changes=(...paths)=>paths.map(path=>({status:'M',path}));
const edit=(...paths)=>nodes.map(n=>paths.includes(n.path)?{...n,digest:head}:n);
const input={base,head,changes:changes('src/hero.js'),before:snap(nodes),after:snap(edit('src/hero.js')),inventory};
test('isolated Hero does not run independent CRM',()=>{assert.equal(preparePlan(input).mode,'scoped');assert.deepEqual(preparePlan(input).tests,['tests/hero.test.js']);});
test('the independently validated assertion receipt does not turn every reviewed edit into full regression',()=>{
 assert.deepEqual(preparePlan({...input,changes:[...input.changes,...changes('.qa/test-sync.json')]}).tests,['tests/hero.test.js']);
 assert.equal(preparePlan({...input,changes:changes('.qa/test-sync.json')}).mode,'full');
 assert.equal(preparePlan({...input,changes:[...input.changes,...changes('.qa/baseline.json')]}).mode,'full');
});
test('multi-section and shared navigation union without duplicates',()=>{assert.deepEqual(preparePlan({...input,changes:changes('src/hero.js','src/nav.js'),after:snap(edit('src/hero.js','src/nav.js'))}).tests,['tests/hero.test.js','tests/other.test.js']);});
test('new component needs no named exception',()=>{
 const next=nodes.map(n=>n.id==='page'?{...n,digest:head,deps:[...n.deps,'new']}:n).concat(n('new','src/new.js'));
 assert.deepEqual(preparePlan({...input,changes:[{status:'A',path:'src/new.js'},...changes('src/page.js')],after:snap(next)}).tests,['tests/hero.test.js']);
});
test('unknown, critical, build, missing inventory and policy fail closed',()=>{
 for(const patch of [{changes:changes('src/unknown.js')},{changes:changes('src/hero.js','package.json')},{changes:changes('src/hero.js','.github/workflows/ci.yml')},...['tools/customer-ci-impact.cjs','scripts/public-web-impact.cjs','vercel.json','wrangler.toml','vite.config.pages.ts'].map(p=>({changes:changes('src/hero.js',p)})),{inventory:['tests/hero.test.js']},{after:{...input.after,complete:false}},{changes:changes('src/crm.js'),after:snap(edit('src/crm.js'))},{changes:changes('src/hero.js'),after:snap(edit('src/hero.js','src/nav.js'))}])assert.equal(preparePlan({...input,...patch}).mode,'full');
});
test('NUL diff parser rejects unsafe or incomplete Git evidence',()=>{assert.deepEqual(parseDiff('M\0src/hero.js\0'),changes('src/hero.js'));assert.throws(()=>parseDiff('M\0../escape\0'));assert.throws(()=>parseDiff('T\0src/a\0'));assert.throws(()=>parseDiff('M\0src/a'));});
const git=(_cmd,args)=>args[0]==='rev-parse'?head+'\n':args[0]==='status'?'':args[0]==='diff'?'M\0src/hero.js\0':'';
const adapter={approvedScopeVersion:1,scopeAccepted:true,snapshot:async({ref})=>ref===base?input.before:input.after,inventory:async()=>inventory,selectedCommand:tests=>['node','--test',...tests]};
test('both adapter snapshots receive the same verified base/head pair for versioned dependency evidence',async()=>{
 const seen=[],loadAdapter=async()=>({...adapter,snapshot:async ctx=>{seen.push({ref:ctx.ref,base:ctx.base,head:ctx.head});return ctx.ref===base?input.before:input.after;}});
 assert.equal((await planFromGit(base,head,{git,loadAdapter})).mode,'scoped');assert.deepEqual(seen,[{ref:base,base,head},{ref:head,base,head}]);
});

test('Git planner partitions an assertion update only with exact positive candidate approval',async()=>{
 const before={'src/hero.mjs':'export function hero(){return "old"}', 'src/crm.mjs':'export function crm(){return "crm"}', 'tests/hero.test.js':'import {strictEqual} from "node:assert";import {hero} from "../src/hero.mjs";strictEqual(hero(),"old");', 'tests/crm.test.js':'import {crm} from "../src/crm.mjs";console.assert(crm());'};
 const after={...before,'src/hero.mjs':before['src/hero.mjs'].replace('"old"','"approved"'),'tests/hero.test.js':before['tests/hero.test.js'].replace('"old"','"approved"')};
 const changes=[{path:'src/hero.mjs',status:'M'},{path:'tests/hero.test.js',status:'M'},{path:'.qa/test-sync.json',status:'A'}],digest=s=>createHash('sha256').update(s).digest('hex');
 const review={version:1,base,fingerprint:assessTestSync({base,head,changes,read:p=>after[p]}).fingerprint,complete:true,unresolved:0,scopeEvidence:'Actual heading and literal expectation changed; independent CRM source and regression unchanged',tests:[{path:'tests/hero.test.js',digest:digest(after['tests/hero.test.js']),status:'updated',approvedContract:'approved heading contract',securityPreserved:true,evidence:'literal heading expectation matches approved implementation'}]};
 const sourceAdapter=createSourceAdapter({accepted:true,groups:{unit:/^tests\/.*\.test\.js$/}});
 const plan=async(receipt,next=after)=>planFromGit(base,head,{loadAdapter:async()=>sourceAdapter,git:(_cmd,args)=>{
  if(args[0]==='rev-parse')return head+'\n';if(args[0]==='status'||args[0]==='cat-file')return '';
  if(args[0]==='diff')return changes.map(c=>c.status+'\0'+c.path+'\0').join('');
  if(args[0]==='ls-tree')return Object.keys(args.at(-1)===base?before:next).join('\0')+'\0';
  if(args[0]==='show'){const [ref,...parts]=args[1].split(':'),p=parts.join(':');if(p==='.qa/test-sync.json')return JSON.stringify(receipt);if(!(p in (ref===base?before:next)))throw Error('missing blob');return (ref===base?before:next)[p];}
  throw Error('unexpected Git command');
 }});
 assert.deepEqual((await plan(review)).tests,['tests/hero.test.js']);
 for(const receipt of [{...review,fingerprint:'stale'},{...review,tests:[{...review.tests[0],status:'current'}]},{...review,tests:[{...review.tests[0],securityPreserved:false}]}])assert.equal((await plan(receipt)).mode,'full');
 const structural={...after,'tests/hero.test.js':after['tests/hero.test.js'].replace('strictEqual(hero(),','strictEqual(true,')};
 const structuralReview={...review,fingerprint:assessTestSync({base,head,changes,read:p=>structural[p]}).fingerprint,tests:[{...review.tests[0],digest:digest(structural['tests/hero.test.js'])}]};
 assert.equal((await plan(structuralReview,structural)).mode,'full');
});
test('verified adapter runs scoped command; missing adapter runs full; dirty checkout cannot narrow',async()=>{
 const options={git,loadAdapter:async()=>adapter};
 assert.deepEqual((await planFromGit(base,head,options)).command,['node','--test','tests/hero.test.js']);
 assert.equal((await planFromGit(base,head,{git,loadAdapter:async()=>{throw Error('absent')}})).mode,'full');
 assert.equal((await planFromGit(base,head,{git,loadAdapter:async()=>({...adapter,scopeAccepted:false})})).mode,'full');
 assert.equal((await planFromGit(base,head,{git,shadow:true,loadAdapter:async()=>({...adapter,scopeAccepted:false})})).mode,'scoped');
 assert.equal((await planFromGit(base,head,{...options,git:(_c,args)=>args[0]==='status'?'dirty':git(_c,args)})).mode,'full');
 const calls=[],spawn=(cmd,args)=>{calls.push([cmd,...args]);return {status:0}};
 assert.equal(await runCI(base,head,{...options,spawn}),0);
 assert.equal(await runCI(base,head,{git,loadAdapter:async()=>({}),spawn}),0);
 await assert.rejects(()=>runCI(base,head,{git,loadAdapter:async()=>({fullCommand:()=>{throw Error('unmapped full runner')}}),spawn}),/unmapped full runner/);
 const fallback=process.platform==='win32'?[process.execPath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),'test']:['npm','test'];
 assert.deepEqual(calls,[['node','--test','tests/hero.test.js'],fallback]);
});

test('PR624 policy fallback reports the exact blocker, not an ambiguous empty diff',async()=>{
 const paths=['.qa/test-sync.json','scripts/check-web-runtime.cjs','scripts/mobile-dock-contract.cjs','scripts/public-content-impact.cjs','scripts/public-web-impact.test.cjs','src/components/site/Hero.tsx','src/components/site/Reviews.tsx','src/routes/en.dog-daycare-kosice.tsx','src/routes/index.tsx','src/routes/test-aria.tsx'];
 const result=await planFromGit(base,head,{git:(_cmd,args)=>args[0]==='diff'?paths.map(p=>'M\0'+p+'\0').join(''):git(_cmd,args),loadAdapter:async()=>{throw Error('policy must stop before graph construction')}});
 assert.equal(result.mode,'full');assert.deepEqual(result.policyPaths,['scripts/public-content-impact.cjs','scripts/public-web-impact.test.cjs']);assert.match(result.reasons[0],/public-content-impact/);
 const empty=await planFromGit(base,head,{git:(_cmd,args)=>args[0]==='diff'?'':git(_cmd,args)});
 assert.equal(empty.mode,'full');assert.deepEqual(empty.reasons,['empty Git diff']);
});
test('a missing explicit acceptance flag cannot narrow production tests',async()=>{
 assert.equal((await planFromGit(base,head,{git,loadAdapter:async()=>({...adapter,scopeAccepted:undefined})})).mode,'full');
 assert.equal((await planFromGit(base,head,{git,shadow:true,loadAdapter:async()=>({...adapter,scopeAccepted:undefined})})).mode,'scoped');
});

test('portable shadow presentation proof works without an adapter but never skips required runner',async()=>{
 const p='src/Card.tsx',before='export const Card=()=> <section><p>Old review</p></section>',after=before.replace('Old','New');
 const read=(_cmd,args)=>args[0]==='rev-parse'?head+'\n':args[0]==='status'||args[0]==='cat-file'?'':args[0]==='diff'?'M\0'+p+'\0':args[0]==='show'?(args[1].startsWith(base+':')?before:after):'';
 const options={git:read,loadAdapter:async()=>{throw Error('missing adapter')}};
 const normal=await planFromGit(base,head,options);
 const shadow=await planFromGit(base,head,{...options,shadow:true});
 assert.equal(normal.mode,'full');assert.equal(shadow.mode,'full');
 assert.equal(normal.semanticImpact,undefined);
 assert.equal(shadow.semanticImpact.classification,'presentation-candidate');
 assert.deepEqual(shadow.semanticImpact.families,['content','visual']);
 assert.equal(shadow.presentationSelection.mode,'candidate-only');
});

test('semantic FULL veto is advisory and does not change accepted graph-only execution',async()=>{
 const p='src/Card.tsx',before='export const Card=()=> <section>{enabled?<p>Old</p>:<p>Other</p>}</section>',after=before.replace('Old','New');
 const read=(_cmd,args)=>args[0]==='rev-parse'?head+'\n':args[0]==='status'||args[0]==='cat-file'?'':args[0]==='diff'?'M\0'+p+'\0':args[0]==='show'?(args[1].startsWith(base+':')?before:after):'';
 const oldNodes=[n('card',p),n('other','src/other.tsx'),n('tests/card.test.js','tests/card.test.js',['card'],'test'),n('tests/other.test.js','tests/other.test.js',['other'],'test')],newNodes=oldNodes.map(x=>x.path===p?{...x,digest:head}:x);
 const testInventory=['tests/card.test.js','tests/other.test.js'];
 const snap=nodes=>({complete:true,nodes,tests:testInventory});
 const actual={approvedScopeVersion:1,scopeAccepted:true,snapshot:async({ref})=>snap(ref===base?oldNodes:newNodes),inventory:async()=>testInventory,selectedCommand:tests=>['node','--test',...tests]};
 const options={git:read,loadAdapter:async()=>actual};
 const normal=await planFromGit(base,head,options);
 const shadow=await planFromGit(base,head,{...options,shadow:true});
 assert.equal(normal.mode,'scoped',JSON.stringify(normal));assert.deepEqual(normal.tests,['tests/card.test.js']);assert.equal(normal.presentationSelection,undefined);
 assert.equal(shadow.mode,'scoped');assert.deepEqual(shadow.tests,normal.tests);
 assert.equal(shadow.semanticImpact.classification,'full');assert.equal(shadow.presentationSelection.mode,'vetoed');
 assert.equal(shadow.presentationSelection.reason,shadow.semanticImpact.reason);
 const incomplete=await planFromGit(base,head,{...options,shadow:true,loadAdapter:async()=>({...actual,snapshot:async()=>{throw Error('missing graph')}})});
 assert.equal(incomplete.mode,'full');assert.equal(incomplete.presentationSelection.mode,'vetoed');
 const pending=await planFromGit(base,head,{...options,loadAdapter:async()=>({...actual,scopeAccepted:false})});
 assert.equal(pending.mode,'full');assert.equal(pending.presentationSelection,undefined);
});

test('shadow policy changes expose presentation veto before adapter construction',async()=>{
 const result=await planFromGit(base,head,{shadow:true,git:(_cmd,args)=>args[0]==='diff'?'M\0.github/workflows/checks.yml\0':git(_cmd,args),loadAdapter:async()=>{throw Error('policy must stop before graph construction')}});
 assert.equal(result.mode,'full');assert.equal(result.semanticImpact.classification,'full');assert.equal(result.presentationSelection.mode,'vetoed');
 assert.deepEqual(result.policyPaths,['.github/workflows/checks.yml']);
});

function scenarioCase(){
 const card='src/Card.tsx',owner='src/Page.tsx',form='src/Form.tsx',fixture='tests/browser.mjs';
 const source='export const Card=()=> <p>Old</p>',updated=source.replace('Old','New');
 const text='import assert from "node:assert/strict";\nassert.equal(card(), "ready");\nassert.equal(form(), "saved");\n';
 const hashText=s=>createHash('sha256').update(s).digest('hex');
 const assertion=(id,call)=>({id,start:text.indexOf(call),end:text.indexOf(call)+call.length,digest:hashText(call)});
 const visual=assertion('visual','assert.equal(card(), "ready")'),functional=assertion('functional','assert.equal(form(), "saved")');
 const fixtureDigest=hashText(text),runtime=hashText('runtime'),artifact=hashText('artifact');
 const oldNodes=[n(card,card),n(owner,owner,[card]),n(form,form),{...n(fixture,fixture,[],'test'),opaque:true}];
 const before={complete:true,nodes:oldNodes,tests:[fixture]},after={...before,nodes:oldNodes.map(x=>x.id===card?{...x,digest:head}:x)};
 const readBefore=p=>p===fixture?text:p===card?source:'export {};',readAfter=p=>p===card?updated:readBefore(p);
 const gates=['full security checks','build'];
 const phase=(id,assertions,claims)=>{
  const command=['node',fixture,'--phase='+id],env={BROWSER:'chromium'},setup={strategy:'fresh-context',inputs:[{path:fixture,digest:fixtureDigest}]};
  return {id,fixture,command,env,setup,assertions,claims,observation:{status:'pass',complete:true,base,head,artifact,runtime,fixtureDigest,command,env,setup,assertions,claims}};
 };
 const visualClaims=[{source:card,assertions:[visual.id]},{source:owner,assertions:[visual.id]}],functionalClaims=[{source:form,assertions:[functional.id]}];
 const manifest={version:1,base,head,group:'browser',fullRun:{status:'pass',complete:true,base,head,runtime,artifact,gates},
  fixtures:[{path:fixture,digest:fixtureDigest,assertions:[visual,functional],claims:[...visualClaims,...functionalClaims]}],
  scenarios:[phase('presentation',[visual],visualClaims),phase('accepted',[functional],functionalClaims)]};
 const input={base,head,group:'browser',changes:changes(card),before,after,inventory:[fixture],gates,manifest,readBefore,readAfter};
 manifest.fingerprint=scenarioEvidenceFingerprint(input);
 const rebind=(mutate)=>{const copy=structuredClone({...input,readBefore:undefined,readAfter:undefined});mutate(copy);copy.readBefore=readBefore;copy.readAfter=readAfter;copy.manifest.fingerprint=scenarioEvidenceFingerprint(copy);return copy;};
 return {input,rebind,card,owner,form,fixture,readBefore,readAfter};
}
test('independent scenario manifest proves graph closure and exact observed assertion partition, advisory only',()=>{
 const {input,card,owner}=scenarioCase();
 const result=assessIndependentScenarios(input);
 assert.equal(result.mode,'candidate-only',JSON.stringify(result));assert.deepEqual(result.scenarios,['presentation']);
 assert.deepEqual(result.affected,[card,owner]);assert.equal(result.advisoryOnly,true);assert.equal(result.evidenceFingerprint,input.manifest.fingerprint);
});
test('scenario evidence retains full for stale, missing, unknown, dynamic, unobserved, shared or non-independent claims',()=>{
 const {input,rebind,card,owner,form}=scenarioCase();
 const veto=(label,mutate)=>{const r=assessIndependentScenarios(rebind(mutate));assert.equal(r.mode,'full',label+': '+JSON.stringify(r));assert.deepEqual(r.scenarios,[],label);};
 assert.equal(assessIndependentScenarios({...input,manifest:{...input.manifest,fingerprint:'0'.repeat(64)}}).mode,'full');
 veto('missing full gate',x=>{x.manifest.fullRun.gates=x.manifest.fullRun.gates.slice(0,-1)});
 veto('stale full observation',x=>{x.manifest.fullRun.head=base});
 veto('different artifact',x=>{x.manifest.scenarios[0].observation.artifact='0'.repeat(64)});
 veto('failed observation',x=>{x.manifest.scenarios[0].observation.status='fail'});
 veto('unobserved command',x=>{x.manifest.scenarios[0].observation.command=['node','other.mjs']});
 veto('same invocation',x=>{const a=x.manifest.scenarios[0],b=x.manifest.scenarios[1];b.command=a.command;b.env=a.env;b.setup=a.setup;b.observation.command=b.command;b.observation.env=b.env;b.observation.setup=b.setup});
 veto('missing setup',x=>{x.manifest.scenarios[0].setup.inputs=[]});
 veto('unknown claim',x=>{x.manifest.scenarios[0].claims[0].source='src/missing.tsx'});
 veto('dynamic source',x=>{x.after.nodes.find(n=>n.id===card).opaque=true});
 veto('missing assertion phase',x=>{x.manifest.scenarios.pop()});
 veto('changed assertion bytes',x=>{x.manifest.fixtures[0].assertions[0].digest='0'.repeat(64)});
 veto('missing recognized full assertion',x=>{x.manifest.fixtures[0].assertions.pop()});
 veto('full observed assertion lacks consumer mapping',x=>{x.manifest.fixtures[0].claims=x.manifest.fixtures[0].claims.filter(c=>c.source!==form)});
 veto('missing consumer closure even with internally consistent claims',x=>{
  x.manifest.fixtures[0].claims=x.manifest.fixtures[0].claims.filter(c=>c.source!==owner);
  const a=x.manifest.scenarios[0];a.claims=a.claims.filter(c=>c.source!==owner);a.observation.claims=a.claims;
 });
 veto('shared consumer needs all scenarios',x=>{
  for(const snapshot of [x.before,x.after])snapshot.nodes.find(n=>n.id===form).deps=[card];
 });
 veto('unexplained Git path',x=>{x.changes=changes(card,'src/unknown.tsx')});
 // Existing static dependencies are never erased merely to obtain a subset.
 veto('existing shared static fixture ref',x=>{for(const snap of [x.before,x.after])snap.nodes.find(n=>n.kind==='test').deps=[card]});
});
test('existing planner exposes independent claim validation only for semantic presentation shadow',async()=>{
 const {input,card,readBefore,readAfter}=scenarioCase();
 let calls=0;
 const actual={approvedScopeVersion:1,scopeAccepted:false,snapshot:async({ref})=>ref===base?input.before:input.after,inventory:async()=>input.inventory,selectedCommand:tests=>['node',...tests],requiredIndependentGates:input.gates,scenarioManifest:async()=>{calls++;return input.manifest}};
 const git=(_cmd,args)=>args[0]==='rev-parse'?head+'\n':args[0]==='status'||args[0]==='cat-file'?'':args[0]==='diff'?'M\0'+card+'\0':args[0]==='show'?(args[1].startsWith(base+':')?readBefore:readAfter)(args[1].split(':')[1]):'';
 const opts={git,group:'browser',loadAdapter:async()=>actual};
 const normal=await planFromGit(base,head,opts);
 assert.equal(normal.mode,'full');assert.equal(normal.independentScenarioSelection,undefined);assert.equal(calls,0);
 const shadow=await planFromGit(base,head,{...opts,shadow:true});
 assert.equal(shadow.mode,'full');assert.equal(shadow.independentScenarioSelection?.mode,'candidate-only',JSON.stringify(shadow));assert.equal(calls,1);
 const structural=await planFromGit(base,head,{...opts,shadow:true,git:(cmd,args)=>args[0]==='show'&&args[1].startsWith(head+':')&&args[1].endsWith(card)?'export const Card=()=> <button>New</button>':git(cmd,args)});
 assert.equal(structural.independentScenarioSelection?.mode,'full');assert.equal(structural.presentationSelection.mode,'vetoed');assert.equal(calls,1);
});
