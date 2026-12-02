import test from 'node:test';
import assert from 'node:assert/strict';
import {planImpact,assessReleaseCompletion} from './qa-impact-core.mjs';
const hash=c=>c.repeat(40);
const node=(id,deps=[],risk='local',kind='source',opaque=false)=>({id,deps,risk,kind,opaque,digest:hash('a')});
const baseline=[
 node('app.js#permanentka'),node('app.js#oznam'),node('app.js#registration'),node('app.js#vaccines'),
 node('Hero'),node('CRM',[],'critical'),node('Navigation',[],'shared'),
 node('PageA',['Hero','Navigation']),node('PageB',['Navigation']),node('auth',[],'critical'),
 node('pass.test',['app.js#permanentka'],'local','test'),node('news.test',['app.js#oznam'],'local','test'),
 node('register.test',['app.js#registration'],'local','test'),node('vaccines.test',['app.js#vaccines'],'local','test'),
 node('hero.test',['PageA'],'local','test'),node('pageB.test',['PageB'],'local','test'),
 node('crm.test',['CRM'],'local','test'),node('auth.test',['auth'],'local','test')
];
const snapshot=nodes=>({complete:true,nodes,tests:nodes.filter(n=>n.kind==='test').map(n=>n.id)});
const edit=(...ids)=>baseline.map(n=>ids.includes(n.id)?{...n,digest:hash('b')}:n);
const run=(after,before=baseline)=>planImpact({base:hash('a'),head:hash('b'),exactDiff:true,before:snapshot(before),after:snapshot(after)});
test('pass and news in one monolith are isolated by a proven symbol graph',()=>{
 assert.deepEqual(run(edit('app.js#permanentka')).tests,['pass.test']);
 assert.deepEqual(run(edit('app.js#oznam')).tests,['news.test']);
});
test('hero does not select independent CRM; shared navigation reaches both pages',()=>{
 assert.deepEqual(run(edit('Hero')).tests,['hero.test']);
 assert.deepEqual(run(edit('Navigation')).tests,['hero.test','pageB.test']);
});
test('multi-section selection is a deduplicated union',()=>{
 assert.deepEqual(run(edit('Hero','Navigation','app.js#oznam')).tests,['hero.test','news.test','pageB.test']);
});
test('new component needs no special name if an existing tested consumer imports it',()=>{
 const after=baseline.map(n=>n.id==='PageA'?{...n,deps:[...n.deps,'BrandNew'],digest:hash('b')}:n).concat(node('BrandNew'));
 assert.deepEqual(run(after).tests,['hero.test']);
});
test('removed dependency is still followed through the base graph',()=>{
 const after=edit('Hero').map(n=>n.id==='PageA'?{...n,deps:['Navigation'],digest:hash('b')}:n);
 assert.deepEqual(run(after).tests,['hero.test']);
});
test('critical, unknown, policy or changed regression cannot narrow scope',()=>{
 for(const after of [edit('auth'),edit('CRM'),edit('hero.test'),baseline.map(n=>n.id==='Hero'?{...n,risk:'unknown'}:n),baseline.concat(node('uncovered')),baseline.filter(n=>n.id!=='Hero')])assert.equal(run(after).mode,'full');
});
test('incomplete graph, missing commit, opaque runtime and missing inventory fail closed',()=>{
 const input={base:hash('a'),head:hash('b'),exactDiff:true,before:snapshot(baseline),after:snapshot(edit('Hero'))};
 assert.equal(planImpact({...input,exactDiff:false}).mode,'full');
 assert.equal(planImpact({...input,after:{...input.after,complete:false}}).mode,'full');
 assert.equal(planImpact({...input,after:{...input.after,tests:['hero.test']}}).mode,'full');
 assert.equal(run(edit('Hero').map(n=>n.id==='PageA'?{...n,opaque:true}:n)).mode,'full');
});
test('opaque integration tests are always included, never treated as proof',()=>{
 const b=baseline.concat(node('integration.test',[],'local','test',true));
 const a=b.map(n=>n.id==='Hero'?{...n,digest:hash('b')}:n);
 assert.deepEqual(run(a,b).tests,['hero.test','integration.test']);
 assert.equal(run(b.concat(node('uncovered')),b).mode,'full');
});
test('cycles terminate; no repeated checks',()=>{
 const b=baseline.map(n=>n.id==='Hero'?{...n,deps:['PageA']}:n);
 const a=b.map(n=>n.id==='Hero'?{...n,digest:hash('b')}:n);
 assert.deepEqual(run(a,b).tests,['hero.test']);
});

const releaseFixture=()=>{
 const candidate=hash('a'),tree=hash('b'),commit=hash('c'),target='fixture.example.invalid';
 return {candidate,testedTree:tree,target,review:{head:candidate,complete:true,unresolved:0,tests:[{id:'pass.test',status:'updated',evidence:'updated assertion',approvedContract:'approved layout fixture',securityPreserved:true}]},
 requiredChecksVerified:true,requiredChecks:['verify','browser'],checks:['verify','browser'].map(id=>({id,candidate,tree,status:'success'})),
 merge:{commit,candidate,tree,checked:true},deployment:{commit,target,status:'ready'},live:{commit,target,status:'pass',independent:true}};
};
test('stale or unresolved regression review blocks release',()=>{
 const f=releaseFixture();
 for(const review of [null,{...f.review,head:hash('d')},{...f.review,unresolved:1},{...f.review,tests:[{id:'pass.test',status:'updated',evidence:'make it pass'}]}])assert.equal(assessReleaseCompletion({...f,review}).stage,'test-review');
});
test('pending, failed and stale CI evidence cannot finish release',()=>{
 const f=releaseFixture();
 assert.equal(assessReleaseCompletion(f).complete,true);
 assert.equal(assessReleaseCompletion({...f,checks:[]}).status,'pending');
 for(const status of ['in_progress','failure','cancelled','skipped'])assert.equal(assessReleaseCompletion({...f,checks:f.checks.map(c=>({...c,status}))}).complete,false);
 assert.equal(assessReleaseCompletion({...f,checks:f.checks.map(c=>({...c,tree:hash('d')}))}).complete,false);
 assert.equal(assessReleaseCompletion({...f,requiredChecksVerified:false}).complete,false);
});
test('checked merge, matching production deployment and independent readback are mandatory',()=>{
 const f=releaseFixture();
 for(const key of ['merge','deployment','live'])assert.equal(assessReleaseCompletion({...f,[key]:null}).complete,false);
 assert.equal(assessReleaseCompletion({...f,merge:{...f.merge,tree:hash('d')}}).complete,false);
 assert.equal(assessReleaseCompletion({...f,deployment:{...f.deployment,target:'preview.example.invalid'}}).complete,false);
 assert.equal(assessReleaseCompletion({...f,live:{...f.live,independent:false}}).complete,false);
});

test('v2 release rejects stale production base and head/merge checkout confusion',()=>{
 const legacy=releaseFixture(),base=hash('d'),testedCommit=hash('e');
 const f={...legacy,version:2,base,currentBase:base,testedCommit,review:{...legacy.review,base},checks:legacy.checks.map(c=>({...c,base,testedCommit})),merge:{...legacy.merge,base}};
 assert.equal(assessReleaseCompletion(f).complete,true);
 assert.equal(assessReleaseCompletion({...f,currentBase:hash('f')}).stage,'base');
 assert.equal(assessReleaseCompletion({...f,review:{...f.review,base:hash('f')}}).stage,'test-review');
 assert.equal(assessReleaseCompletion({...f,checks:f.checks.map(c=>({...c,testedCommit:f.candidate}))}).stage,'ci');
 assert.equal(assessReleaseCompletion({...f,checks:[]}).status,'pending');
 assert.equal(assessReleaseCompletion({...f,merge:{...f.merge,base:hash('f')}}).stage,'merge');
});
