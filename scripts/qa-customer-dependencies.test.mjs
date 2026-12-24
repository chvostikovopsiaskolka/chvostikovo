import test from 'node:test';import assert from 'node:assert/strict';
import {basis,styleBasis,cssInputs,blobDigest,producer,commands,dependencyInventory,dependencySnapshot,decodeId,idFor,prerequisites} from './qa-customer-dependencies.mjs';
import {preparePlan} from './qa-impact-ci.mjs';
import {cssReadsAreTransport} from './qa-css-transport.mjs';
import releaseTools from '../tools/customer-ci-impact.cjs';
import {mergeSelectedEntry} from './qa-profile-dependencies.mjs';
const workflow='.github/workflows/admin-stability.yml',base='a'.repeat(40),head='b'.repeat(40),runtime={platform:'fixture',node:'fixture'};
const files={[workflow]:'jobs:\n  verify:\n    steps:\n      - run: node tests/pass.cjs\n      - run: node tests/news.cjs\n      - run: node tests/auth.cjs\n  liquid-v3-browser:\n    steps:\n      - run: node tests/pass-browser.cjs\n','styles.css':'.pass-validity{color:#123456}.news-card{color:#abcdef}.shared-nav{border-color:#aaaaaa}', 'app.js':'current product', 'tests/pass.cjs':'pass regression', 'tests/news.cjs':'news regression', 'tests/auth.cjs':'auth regression', 'tests/pass-browser.cjs':'native regression'};
const plain=f=>({listPaths:()=>Object.keys(f),read:p=>f[p]}),ctx=f=>({...plain(f),baselineCSS:cssInputs(plain(files))}),context=ctx(files),actual=commands(context,'unit'),entries=actual.map(c=>({...c,verified:true,cssReads:[],cases:[{name:null,tokens:c.file.includes('pass')?['pass-validity','shared-nav']:c.file.includes('news')?['news-card','shared-nav']:['auth-card','shared-nav'],opaque:false}]})),evidence={version:2,runtime,producer:producer(context),basis:basis(context),cssInputs:cssInputs(context),styleBasis:styleBasis(context),groups:{unit:entries}},rows=dependencyInventory(context,'unit',evidence,runtime);
function select(css){const next=ctx({...files,'styles.css':css}),afterRows=dependencyInventory(next,'unit',evidence,runtime);return preparePlan({base,head,changes:[{path:'styles.css',status:'M'}],before:dependencySnapshot(context,rows),after:dependencySnapshot(next,afterRows),inventory:afterRows.map(r=>r.id)});}
test('CSS dependencies isolate pass/news and union shared consumers without names in planner',()=>{
 const pass=select(files['styles.css'].replace('#123456','#654321'));assert.equal(pass.mode,'scoped');assert.deepEqual(pass.tests.map(decodeId).map(x=>x.file),['tests/pass.cjs']);
 const news=select(files['styles.css'].replace('#abcdef','#fedcba'));assert.deepEqual(news.tests.map(decodeId).map(x=>x.file),['tests/news.cjs']);
 const both=select(files['styles.css'].replace('#123456','#654321').replace('#abcdef','#fedcba'));assert.deepEqual(both.tests.map(decodeId).map(x=>x.file),['tests/news.cjs','tests/pass.cjs']);
 assert.equal(select(files['styles.css'].replace('#aaaaaa','#bbbbbb')).mode,'full');
});
test('stale source, foreign runtime, structural or global CSS retain full fallback',()=>{
 assert.throws(()=>dependencyInventory(ctx({...files,'app.js':'changed product'}),'unit',evidence,runtime),/stale/);
 assert.throws(()=>dependencyInventory(context,'unit',evidence,{...runtime,node:'different'}),/runtime/);
 assert.throws(()=>select(files['styles.css'].replace('.pass-validity','body')),/stale/);
 assert.throws(()=>select(files['styles.css'].replace('color:#123456','display:none')),/stale/);
});
test('recovered exact baseline scopes an isolated change, but cannot bless different candidate sources',async()=>{
 const {recoverEvidence}=await import('./qa-github-evidence.mjs');
 const repository='team/app',branch='release',testedTree='c'.repeat(40),keyId='d'.repeat(64),pullRequest=11,ref={repo:{full_name:repository}};
 const updated=ctx({...files,'styles.css':files['styles.css'].replace('#123456','#654321')});
 const restored=await recoverEvidence({repository,branch,workflowPath:workflow,base,baseTree:testedTree,groupId:'unit',keyId,
  api:async route=>route.includes('/commits/')?[{...ref,number:pullRequest,merged_at:'2026-12-06',merge_commit_sha:base,base:{...ref,ref:branch},head:{...ref,sha:head}}]:{workflow_runs:[{id:1,path:workflow,head_sha:head,head_repository:{full_name:repository},event:'pull_request',status:'completed',conclusion:'success'}]},
  download:async()=>({...evidence,testedTree,artifactKey:keyId,pullRequest})
 });
 assert.equal(restored.result,'recovered');
 const changes=[{path:'styles.css',status:'M'}],afterRows=dependencyInventory(updated,'unit',restored.payload,runtime);
 const plan=preparePlan({base,head,changes,before:dependencySnapshot(context,dependencyInventory(context,'unit',restored.payload,runtime)),after:dependencySnapshot(updated,afterRows),inventory:afterRows.map(row=>row.id)});
 assert.equal(plan.mode,'scoped');assert.deepEqual(plan.tests.map(decodeId).map(row=>row.file),['tests/pass.cjs']);
 assert.throws(()=>dependencyInventory(ctx({...files,'app.js':'changed product'}),'unit',restored.payload,runtime),/stale source\/test inputs/);
});
test('reports the precise rejected evidence input without weakening the checks',()=>{
 for(const [delta,message] of [[{version:1},'stale schema'],[{producer:'old'},'stale producer'],[{runtime:{...runtime,node:'wrong'}},'runtime differs: node'],[{cssInputs:[]},'stale base stylesheets'],[{basis:[]},'stale source/test inputs'],[{styleBasis:[]},'stale shared/structural CSS inputs']]){
  assert.throws(()=>dependencyInventory(context,'unit',{...evidence,...delta},runtime),error=>error.message.includes(message));
 }
 assert.throws(()=>dependencyInventory(context,'unit',null,runtime),/missing$/);
});
test('reports source, fixture and structural CSS drift together but still runs full',()=>{
 const next=ctx({...files,'app.js':'changed product','tests/pass.cjs':'changed test program','styles.css':files['styles.css'].replace('color:#123456','display:none')});
 assert.throws(()=>dependencyInventory(next,'unit',evidence,runtime),error=>error.message.endsWith('stale source/test inputs: app.js, tests/pass.cjs; stale shared/structural CSS inputs: styles.css'));
});
test('missing observations stay opaque; native IDs preserve exact workflow environment and case',()=>{
 const incomplete={...evidence,groups:{unit:entries.filter(e=>!e.file.includes('auth'))}},unknown=dependencyInventory(context,'unit',incomplete,runtime);assert.equal(unknown.find(e=>e.file.includes('auth')).opaque,true);
 const c={file:'tests/pass-browser.cjs',args:['tests/pass-browser.cjs'],env:{V3_ENGINE:'webkit'}},name='pass | dogs=2 | width=390',id=idFor(c,name);assert.deepEqual(decodeId(id),{...c,name});assert.throws(()=>decodeId('tests/pass.cjs#qa=invalid'));
 const broad=preparePlan({base,head,changes:[{path:'styles.css',status:'M'}],before:dependencySnapshot(context,unknown),after:dependencySnapshot(ctx({...files,'styles.css':files['styles.css'].replace('#123456','#654321')}),unknown),inventory:unknown.map(r=>r.id)});
 assert(broad.tests.map(decodeId).some(c=>c.file==='tests/auth.cjs'));
});
test('only direct unchanged response bodies distinguish transport from CSS source assertions',()=>{
 const check=source=>cssReadsAreTransport(ctx({'tests/fixture.cjs':source}),'tests/fixture.cjs');
 assert.equal(check('route.fulfill({body:fs.readFileSync(file),contentType:"text/css"})'),true);
 assert.equal(check('route.fulfill({body:kind?other:fs.readFileSync(file)})'),true);
 assert.equal(check('const css=fs.readFileSync("styles.css","utf8");assert(css.includes("color"))'),false);
 assert.equal(check('route.fulfill({body:transform(fs.readFileSync(file))})'),false);
 assert.equal(check('const bytes=fs.readFileSync(file);route.fulfill({body:bytes})'),false);
});
test('already executed selector guards are not rescheduled as product regression',()=>{
 const f={...files,[workflow]:'jobs:\n  verify:\n    steps:\n      - run: node tests/guard.cjs\n      - name: Select\n        id: impact\n        run: node tools/selector.cjs\n      - run: node tests/pass.cjs\n'};
 assert.deepEqual(commands(ctx(f),'unit').map(c=>c.file),['tests/pass.cjs']);
});
test('layout literals can scope against their exact baseline; older CSS baselines and producer changes cannot reuse evidence',()=>{
 const layout={...files,'styles.css':files['styles.css'].replace('.pass-validity{','.pass-validity{width:1px;')},context=plain(layout),e={...evidence,basis:basis(context),cssInputs:cssInputs(context),styleBasis:styleBasis(context)},next=plain({...layout,'styles.css':layout['styles.css'].replace('1px','2px')});
 assert.throws(()=>dependencyInventory(next,'unit',e,runtime),/stale/);
 const before=dependencyInventory(context,'unit',e,runtime),after=dependencyInventory({...next,baselineCSS:e.cssInputs},'unit',e,runtime);
 const p=preparePlan({base,head,changes:[{path:'styles.css',status:'M'}],before:dependencySnapshot(context,before),after:dependencySnapshot(next,after),inventory:after.map(r=>r.id)});assert.deepEqual(p.tests.map(decodeId).map(r=>r.file),['tests/pass.cjs']);
 assert.throws(()=>dependencyInventory(ctx({...files,'scripts/qa-profile-io.cjs':'changed collector'}),'unit',evidence,runtime),/stale/);
});
test('binary input identities use raw Git blob bytes, never lossy UTF-8 decoding',()=>{
 const binary=bytes=>({listPaths:()=>['image.png'],read:()=>bytes.toString('utf8'),bytes:()=>bytes}),a=binary(Buffer.from([255])),b=binary(Buffer.from([254]));assert.equal(a.read(),b.read());assert.notEqual(blobDigest(a,'image.png'),blobDigest(b,'image.png'));
});

test('release stamps normalize only exact version metadata; product code, channel and asset drift remain visible',()=>{
 const old={build:'v459',version:'2.0.132',channel:'beta'},next={...old,build:'v460',version:'2.0.133'};
 const sources={'app.js':"const APP_BUILD='v459';\nconst APP_VERSION='2.0.132';\nfunction booking(){return true;}",'index.html':Array(5).fill('<link href="/a.css?v=v459">').join('\n'),'sw.js':"const CACHE='chvostikovo-portal-shell-v459';\n"+Array(5).fill("'/a.css?v=v459'").join(','),'version.json':JSON.stringify(old)};
 for(const [file,source]of Object.entries(sources)){const updated=source.replaceAll('v459','v460').replaceAll('2.0.132','2.0.133');assert.equal(releaseTools.normalizeRelease(file,source,old),releaseTools.normalizeRelease(file,updated,next));}
 for(const [file,mutant]of [['app.js',sources['app.js'].replace('return true','return false')],['index.html',sources['index.html']+'<script>changed()</script>'],['sw.js',sources['sw.js']+'fetch("other")'],['version.json',sources['version.json'].replace('beta','production')]])assert.notEqual(releaseTools.normalizeRelease(file,sources[file],old),releaseTools.normalizeRelease(file,mutant,old));
 assert.throws(()=>releaseTools.normalizeRelease('app.js',sources['app.js']+"\nconst APP_BUILD='v459';",old),/ambiguous/);
 assert.throws(()=>releaseTools.normalizeRelease('index.html',sources['index.html'].replace('v459','v458'),old),/inconsistent/);
 assert.throws(()=>releaseTools.normalizeRelease('sw.js',"const CACHE='chvostikovo-portal-shell-v459';",old),/missing/);
 assert.throws(()=>releaseTools.releaseVersion('{"build":"bad","version":"bad"}'),/invalid/);
});

test('partial refresh observes new selected DOM states and retains unaffected native cases and inputs',()=>{
 const command={file:'tests/pass-browser.cjs',args:['tests/pass-browser.cjs'],env:{}},a={name:'a',tokens:['old'],opaque:false},b={name:'b',tokens:['news-card'],opaque:false},old={...command,verified:true,cases:[a,b],cssReads:['legacy.css'],sourceReads:['version.json']},next={...command,verified:true,cases:[{...a,tokens:['new-class']}],cssReads:[],sourceReads:[]};
 const merged=mergeSelectedEntry(command,old,next,[idFor(command,'a')]);assert.deepEqual(merged.cases[0].tokens,['new-class']);assert.deepEqual(merged.cases[1],b);assert.deepEqual(merged.cssReads,['legacy.css']);assert.deepEqual(merged.sourceReads,['version.json']);
 const f={...files,'styles.css':'.new-class{color:#123456}.news-card{color:#abcdef}'},c=plain(f),row=sample=>({...command,id:idFor(command,sample.name),...sample,cssReads:[],sourceReads:[]}),nextCSS=plain({...f,'styles.css':f['styles.css'].replace('#123456','#654321')});
 const result=preparePlan({base,head,changes:[{path:'styles.css',status:'M'}],before:dependencySnapshot(c,merged.cases.map(row)),after:dependencySnapshot(nextCSS,merged.cases.map(row)),inventory:merged.cases.map(sample=>idFor(command,sample.name))});
 assert.equal(result.mode,'scoped');assert.deepEqual(result.tests,[idFor(command,'a')]);
 assert.equal(mergeSelectedEntry(command,old,{...next,verified:false},[idFor(command,'a')]).verified,false);
});

test('selected commands retain original prerequisite order without executing unrelated tests or later builders',()=>{
 const f={...files,[workflow]:[
  'jobs:','  verify:','    steps:','      - name: Select','        id: impact','        run: node tools/selector.cjs',
  '      - name: Existing builder','        if: steps.impact.outputs.scope == \'full\'','        run: |','          node tools/build.cjs','          node tests/pass.cjs',
  '      - name: Later builder','        if: steps.impact.outputs.scope == \'full\'','        run: |','          node tools/later.cjs','          node tests/news.cjs',
 ].join('\n')},c=ctx(f),first={args:['tests/pass.cjs'],file:'tests/pass.cjs',env:{}};
 assert.deepEqual(prerequisites(c,[first],'unit'),[['node','tools/build.cjs']]);
 assert.throws(()=>prerequisites(ctx({...f,[workflow]:f[workflow].replace('node tools/build.cjs','unclassified-tool --build')}),[first],'unit'),/Unclassified/);
 const conditional={...f,[workflow]:f[workflow].replace('      - name: Existing builder','      - name: Mandatory\n        id: qa_mandatory_security')};
 assert(commands(ctx(conditional),'unit').some(r=>r.file==='tests/pass.cjs'));
 const mandatory={...conditional,[workflow]:conditional[workflow].replace("        if: steps.impact.outputs.scope == 'full'\n",'')};
 assert(!commands(ctx(mandatory),'unit').some(r=>r.file==='tests/pass.cjs'));
});

test('unverified diff and unavailable Git preserve the full existing customer workflow',async()=>{
 assert.equal((await releaseTools.scopeFromGit('bad','bad')).mode,'full');
 assert.equal((await releaseTools.scopeFromGit(base,head,'unit',{git:()=>{throw Error('not available')}})).mode,'full');
});

// Reproduce the actual browser selector failure from v472 CI46645300996:
// missing dependency evidence must return full, not crash on an unhandled rejection.
test('real customer adapter falls back cleanly when dependency evidence is unavailable',async()=>{
 const previous=process.env.QA_DEPENDENCY_EVIDENCE;
 process.env.QA_DEPENDENCY_EVIDENCE='';
 const git=(_cmd,args)=>{
  if(args[0]==='cat-file')return '';
  if(args[0]==='rev-parse')return head+'\n';
  if(args[0]==='status')return '';
  if(args[0]==='diff')return 'M\0styles.css\0';
  throw Error('unexpected Git operation '+args.join(' '));
 };
 try{
  for(const group of ['unit','browser']){
   const plan=await releaseTools.scopeFromGit(base,head,group,{git});
   assert.equal(plan.mode,'full');assert.deepEqual(plan.tests,[]);
   assert.match(plan.reasons.join(' '),/adapter or Git proof unavailable/);
  }
  await new Promise(resolve=>setImmediate(resolve));
 }finally{if(previous===undefined)delete process.env.QA_DEPENDENCY_EVIDENCE;else process.env.QA_DEPENDENCY_EVIDENCE=previous;}
});

test('shadow compares old and new exact graph for narrowly proven inline paint',async()=>{
 const {inlineStyleBasis}=await import('./qa-customer-dependencies.mjs');
 const source="function mount(){const style=document.createElement('style');style.id='paint-local';style.textContent='.pass-validity{color:#123456}.shared-nav{color:#aaaaaa}';document.head.appendChild(style);}";
 const baseline=ctx({...files,'app.js':source});
 const fixtureEntries=entries.map(e=>({...e,inlineSourceReads:e.file.endsWith('/auth.cjs')?['app.js']:[]}));
 const observed={...evidence,basis:basis(baseline),inlineStyleBasis:inlineStyleBasis(baseline),groups:{unit:fixtureEntries}};
 const old={...baseline,shadow:true};
 const plan=code=>{
  const update={...ctx({...files,'app.js':code}),shadow:true,base:undefined,ref:'',baselineContext:()=>baseline};
  const updated=dependencyInventory(update,'unit',observed,runtime);
  return preparePlan({base,head,changes:[{path:'app.js',status:'M'}],before:dependencySnapshot(old,dependencyInventory(old,'unit',observed,runtime)),after:dependencySnapshot(update,updated),inventory:updated.map(r=>r.id)});
 };
 const local=plan(source.replace('#123456','#654321'));
 const opaque={...observed,groups:{unit:fixtureEntries.map(e=>e.file.endsWith('/news.cjs')?{...e,inlineSourceReads:undefined,cases:e.cases.map(c=>({...c,opaque:true}))}:e)}};
 const candidate={...ctx({...files,'app.js':source.replace('#123456','#654321')}),shadow:true,ref:'',baselineContext:()=>baseline};
 const beforeOpaque=dependencyInventory(old,'unit',opaque,runtime),afterOpaque=dependencyInventory(candidate,'unit',opaque,runtime);
 assert.equal(preparePlan({base,head,changes:[{path:'app.js',status:'M'}],before:dependencySnapshot(old,beforeOpaque),after:dependencySnapshot(candidate,afterOpaque),inventory:afterOpaque.map(r=>r.id)}).mode,'full','an unknown dynamic reader is retained');
 assert.equal(local.mode,'scoped');
 assert.deepEqual(local.tests.map(decodeId).map(t=>t.file),['tests/auth.cjs','tests/pass.cjs']);
 assert.equal(plan(source.replace('#aaaaaa','#bbbbbb')).mode,'full');
 for(const bad of [
  source.replace('.pass-validity','.changed-class'),
  source.replace('color:#123456','color:red'),
  source.replace('color:#123456','color:#123456;padding:2px'),
  source.replace('const style','let style'),
  source.replace('document.head.appendChild(style)','document.body.appendChild(style)'),
  source.replace('document.head.appendChild(style)','document.head.appendChild(style); console.log(style)'),
  source+'function newNavigation(){return true;}',
 ])assert.throws(()=>plan(bad),/stale source\/test inputs/);
 const updated=ctx({...files,'app.js':source.replace('#123456','#654321')});
 assert.throws(()=>dependencyInventory(updated,'unit',observed,runtime),/stale source\/test inputs/,'ordinary CI still requires full');
 const forged={...observed,basis:[]};
 const update={...updated,shadow:true,ref:'',baselineContext:()=>baseline};
 assert.throws(()=>dependencyInventory(update,'unit',forged,runtime),/stale source\/test inputs/,'cannot reuse candidate-matching paint fingerprint with mismatched original basis');
});

test('inline shadow rejects stored fingerprint substituted for the exact old code',async()=>{
 const {inlineStyleBasis}=await import('./qa-customer-dependencies.mjs');
 const original="function mount(){const style=document.createElement('style');style.id='paint-local';style.textContent='.pass-validity{color:#123456}';document.head.appendChild(style);}";
 const baseline=ctx({...files,'app.js':original});
 const next={...ctx({...files,'app.js':original.replace('.pass-validity','.changed-structure')}),ref:'',shadow:true,baselineContext:()=>baseline};
 const forged={...evidence,basis:basis(baseline),inlineStyleBasis:inlineStyleBasis(next)};
 assert.throws(()=>dependencyInventory(next,'unit',forged,runtime),/stale source\/test inputs/);
});


test('all declared full browser lanes exactly match the aggregation coverage range',async()=>{
 const {readFileSync}=await import('node:fs');const source=readFileSync(workflow,'utf8');const ids=[...source.matchAll(/^\s*qa_lane (?:other|webkit) (\d+) /gm)].map(x=>Number(x[1])).sort((a,b)=>a-b);const max=Number(source.match(/diff -u <\(seq 1 (\d+)\) <\(cat "\$a\/passed" "\$b\/passed"/)[1]);assert.deepEqual(ids,Array.from({length:max},(_,i)=>i+1),'new browser lanes must be included exactly once in full aggregation coverage');
});