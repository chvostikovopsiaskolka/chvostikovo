const test=require('node:test');
const assert=require('node:assert/strict');
const {selectScope,scopeFromGit,cssOnly}=require('../tools/customer-ci-impact.cjs');
const guide='customer-guide-v358.css',poll='customer-polls-pilot-v432.css';
const old={ [guide]:'.guide-card{padding:10px;color:#112233}',[poll]:'.customer-poll-v432{gap:4px}', 'version.json':'{"build":"v459","version":"2.0.132","channel":"beta"}', 'app.js':"const APP_BUILD='v459';\nconst APP_VERSION='2.0.132';\nfunction booking(){return true;}", 'index.html':Array(5).fill('<link href="/a.css?v=v459">').join('\n'), 'sw.js':"const CACHE='chvostikovo-portal-shell-v459';\n"+Array(5).fill("'/a.css?v=v459'").join(',')};
const next={...old,[guide]:old[guide].replace('10px','12px'),[poll]:old[poll].replace('4px','6px')};
for(const file of ['app.js','index.html','sw.js','version.json'])next[file]=old[file].replaceAll('v459','v460').replaceAll('2.0.132','2.0.133');
const changes=(...files)=>files.map(file=>({status:'M',file}));
const select=(files,b=old,h=next)=>selectScope(changes(...files),(file,side)=>(side==='base'?b:h)[file]);
test('guide and poll numeric/color declarations choose only the matching module',()=>{
 assert.equal(select([guide]),'guide');assert.equal(select([poll]),'poll');
 assert.equal(select([guide,'app.js','index.html','sw.js','version.json']),'guide');
});
test('new selectors, new rules, unsafe properties, comments, strings and mixed scope fail closed',()=>{
 for(const bad of [next[guide]+'body{display:none}',next[guide].replace('.guide-card','body'),next[guide].replace('color:#112233','display:none'),next[guide].replace('12px','url(https://example.invalid)'),next[guide].replace('12px','12px!important'),next[guide].replace('padding','margin'),next[guide]+'/* changed */']){
  assert.equal(cssOnly(old[guide],bad),false);
 }
 assert.equal(select([guide,poll]),'full');
});
test('actual code, shared CSS, SQL, unknown, tests and CI changes always retain full regression',()=>{
 for(const file of ['styles.css','customer-design.js','supabase/migrations/new.sql','tests/customer-ci-impact.test.cjs','.github/workflows/admin-stability.yml','unknown.css'])assert.equal(select([guide,file]),'full');
 assert.equal(select([guide,'app.js'],old,{...next,'app.js':next['app.js'].replace('return true','return false')}),'full');
 assert.equal(select([guide,'index.html'],old,{...next,'index.html':next['index.html']+'<script>changed()</script>'}),'full');
 assert.equal(select([guide,'sw.js'],old,{...next,'sw.js':next['sw.js']+'fetch("other")'}),'full');
 assert.equal(select([guide,'version.json'],old,{...next,'version.json':next['version.json'].replace('beta','production')}),'full');
});
test('additions, renames, deleted files, missing source and unavailable Git are full',()=>{
 for(const status of ['A','D','R100','T'])assert.equal(selectScope([{file:guide,status}],()=>old[guide]),'full');
 assert.equal(select([],old,next),'full');
 assert.equal(select([guide],old,{}),'full');
 assert.equal(scopeFromGit('bad','bad'),'full');
 assert.equal(scopeFromGit('a'.repeat(40),'b'.repeat(40),()=>{throw Error('missing git object')}),'full');
});
