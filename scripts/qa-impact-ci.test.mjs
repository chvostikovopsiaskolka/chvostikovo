import test from 'node:test';
import assert from 'node:assert/strict';
import {preparePlan,parseDiff,planFromGit,runCI} from './qa-impact-ci.mjs';
import {dirname,join} from 'node:path';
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
const adapter={approvedScopeVersion:1,snapshot:async({ref})=>ref===base?input.before:input.after,inventory:async()=>inventory,selectedCommand:tests=>['node','--test',...tests]};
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
