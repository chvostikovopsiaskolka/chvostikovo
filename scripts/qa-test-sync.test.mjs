import test from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assessTestSync,pushReviewBase,checkFromGit} from './qa-test-sync.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex'),base='a'.repeat(40),head='b'.repeat(40);
const files={'src/hero.js':'new approved hero','tests/hero.test.js':'current hero assertion'};
const input={base,head,changes:[{path:'src/hero.js',status:'M'}],read:p=>files[p],expectedTests:['tests/hero.test.js']};
const review={version:1,base,fingerprint:assessTestSync(input).fingerprint,complete:true,unresolved:0,scopeEvidence:'exact Hero diff; historical selectors reviewed; CRM is unchanged',tests:[{path:'tests/hero.test.js',digest:hash(files['tests/hero.test.js']),status:'updated',evidence:'matches approved Hero copy',approvedContract:'owner approved Hero',securityPreserved:true}]};
test('missing, stale or unresolved review blocks first push',()=>{
 assert.equal(assessTestSync(input).complete,false);
 assert.equal(assessTestSync({...input,review}).complete,true);
 for(const r of [{...review,fingerprint:'stale'},{...review,unresolved:1},{...review,tests:[]},{...review,tests:[{...review.tests[0],approvedContract:null}]}])assert.equal(assessTestSync({...input,review:r}).complete,false);
 assert.equal(assessTestSync({...input,review,read:p=>p.includes('hero.js')?'later unreviewed edit':files[p]}).complete,false);
});
test('review cannot hide changed historical assertions or duplicate evidence',()=>{
 assert.equal(assessTestSync({...input,review,changes:[...input.changes,{path:'tests/other.test.js',status:'M'}]}).complete,false);
 assert.equal(assessTestSync({...input,review:{...review,tests:[...review.tests,...review.tests]}}).complete,false);
});

test('a changed test cannot be labelled current to bypass approved update evidence',()=>{
 const changed={...input,changes:[...input.changes,{path:'tests/hero.test.js',status:'M'}]};
 const current={...review,fingerprint:assessTestSync(changed).fingerprint};
 assert.equal(assessTestSync({...changed,review:current}).complete,true);
 assert.equal(assessTestSync({...changed,review:{...current,tests:[{...current.tests[0],status:'current',approvedContract:undefined,securityPreserved:undefined}]}}).complete,false);
});
test('QA infrastructure and documentation do not demand a fictional product review',()=>{
 const r=assessTestSync({...input,changes:[{path:'scripts/qa-impact-ci.mjs',status:'M'},{path:'.github/workflows/check.yml',status:'M'}]});assert.equal(r.complete,true);
});
test('deleting a historical regression requires explicit proven-retirement evidence',()=>{
 const deleted={...input,changes:[...input.changes,{path:'tests/old.test.js',status:'D'}]};
 const current={...review,fingerprint:assessTestSync(deleted).fingerprint};
 assert.match(assessTestSync({...deleted,review:current}).reason,/deleted regression/);
 assert.equal(assessTestSync({...deleted,review:{...current,removedTests:[{path:'tests/old.test.js',evidence:'identical assertions retained by current hero regression',approvedContract:'current Hero contract',securityPreserved:true}]}}).complete,true);
});
test('first and repeated feature pushes use the actual PR target, not the previous feature tip',()=>{
 const calls=[],git=(file,args)=>{calls.push(args);return base+'\n';};
 for(const remoteHead of ['0'.repeat(40),'c'.repeat(40)]){
  assert.equal(pushReviewBase(head,'origin/customer-portal-production',{git,remoteRef:'refs/heads/codex/qa',remoteHead}),base);
  assert.deepEqual(calls.pop(),['merge-base','--is-ancestor',base,head]);
  assert.deepEqual(calls.pop(),['rev-parse','--verify','origin/customer-portal-production^{commit}']);
 }
 const advertised='d'.repeat(40);
 pushReviewBase(head,'origin/customer-portal-production',{git,remoteRef:'refs/heads/customer-portal-production',remoteHead:advertised});
 assert.deepEqual(calls.pop(),['merge-base','--is-ancestor',base,head]);
 assert.deepEqual(calls.pop(),['rev-parse','--verify',advertised+'^{commit}']);
 assert.throws(()=>pushReviewBase(head,'--unsafe',{git}));
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:()=>''}));
});
test('an advanced production tip must be integrated and the assertion review rebound',()=>{
 const newer='d'.repeat(40);
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:(_f,args)=>{if(args[0]==='rev-parse')return newer;throw Error('not ancestor');}}),/integrate current PR target/);
 assert.equal(pushReviewBase(head,'origin/main',{git:(_f,args)=>args[0]==='rev-parse'?newer:''}),newer);
 assert.equal(assessTestSync({...input,base:newer,review}).complete,false);
});
test('missing production is bootstrap only for a neutral Starter root and verified empty remote',()=>{
 const neutral=['.qa/baseline.json','.github/workflows/qa-ci.yml','.githooks/pre-push','scripts/qa-test-sync.mjs','scripts/qa-impact-core.mjs'].join('\n');
 const make=({paths=neutral,heads='',root=base}={})=>(_file,args)=>{
  if(args[0]==='rev-parse')throw Error('target absent');
  if(args[0]==='config')return base;
  if(args[0]==='rev-list')return root;
  if(args[0]==='ls-tree')return paths;
  if(args[0]==='ls-remote')return heads;
  if(args[0]==='merge-base')return '';
  throw Error('unexpected command');
 };
 assert.equal(pushReviewBase(head,'origin/main',{git:make(),remoteName:'origin'}),base);
 for(const options of [{heads:head+' refs/heads/main'},{paths:neutral+'\nsrc/app.js'},{root:head}])assert.throws(()=>pushReviewBase(head,'origin/main',{git:make(options),remoteName:'origin'}),/verified empty remote/);
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:make()}),/fetch the configured target/);
});
test('feature pushes verify the real remote production tip instead of trusting a stale tracking ref',()=>{
 const newer='d'.repeat(40),calls=[];
 const mock=({object=true,ancestor=true,remote=newer+'\trefs/heads/main\n'}={})=>(_f,args)=>{calls.push(args);if(args[0]==='rev-parse')return base;if(args[0]==='ls-remote')return remote;if(args[0]==='cat-file'&&!object)throw Error('not fetched');if(args[0]==='merge-base'&&!ancestor)throw Error('not integrated');return '';};
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:mock({object:false}),remoteName:'origin'}),/fetch current production target/);
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:mock({ancestor:false}),remoteName:'origin'}),/integrate current PR target/);
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:mock({remote:''}),remoteName:'origin'}),/absent or ambiguous/);
 assert.equal(pushReviewBase(head,'origin/main',{git:mock(),remoteName:'origin'}),newer);
 assert.ok(calls.some(a=>a[0]==='ls-remote'&&a[3]==='refs/heads/main'));
});

const preflight={source:'mcp',project:'chvostikovo',route:'CHV-HERO',snapshotSha:'c'.repeat(40),applied:[{reference:'Component Library / HERO-MOBILE-01',decision:'preserve existing form CTA and isolate review swipes'}]};
const assertion={scenario:'manual review pages',before:'automatic carousel',after:'manual native scroll with dots'};
const v2={...review,version:2,context:preflight,tests:[{...review.tests[0],assertions:[assertion],retained:['existing Hero CTA opens form']}]};

test('shared Hive Mind maintenance has explicit workspace provenance without weakening review gates',()=>{
 const shared={...v2,context:{...preflight,project:'workspace',route:'CONNECTOR-MAINTENANCE'}};
 assert.equal(assessTestSync({...input,review:shared,minReviewVersion:2}).complete,true);
 for(const context of [{...shared.context,project:'unknown'},{...shared.context,snapshotSha:'unknown'},{...shared.context,applied:[]}])assert.equal(assessTestSync({...input,review:{...shared,context},minReviewVersion:2}).complete,false);
 assert.equal(assessTestSync({...input,review:{...shared,tests:[]},minReviewVersion:2}).complete,false);
});
test('v2 requires concrete route evidence and named before/after expectations while legacy candidates retain compatibility',()=>{
 assert.equal(assessTestSync({...input,review:v2,minReviewVersion:2}).complete,true);
 assert.equal(assessTestSync({...input,review,minReviewVersion:2}).complete,false);
 assert.equal(assessTestSync({...input,review:v2}).complete,true);
 for(const context of [null,{...preflight,snapshotSha:'unknown'},{...preflight,applied:[]},{...preflight,source:'github-fallback'}])assert.match(assessTestSync({...input,review:{...v2,context}}).reason,/route\/snapshot/);
 assert.equal(assessTestSync({...input,review:{...v2,context:{...preflight,source:'github-fallback',fallbackReason:'MCP unavailable in this client'}}}).complete,true);
 for(const assertions of [[],[{...assertion,after:assertion.before}]])assert.match(assessTestSync({...input,review:{...v2,tests:[{...v2.tests[0],assertions}]}}).reason,/before\/after/);
});
test('custom browser runner in inventory cannot masquerade as an unchanged test; v2 requires isolation',()=>{
 const path='scripts/check-web-runtime.cjs',content='new stateful test',candidate={...input,changes:[...input.changes,{path,status:'M'}],read:p=>p===path?content:files[p],expectedTests:[path],runnerTests:[path],browserTests:[path]};
 const fingerprint=assessTestSync(candidate).fingerprint;
 const t={path,digest:hash(content),status:'current',evidence:'claims fixture unchanged'};
 const legacy={...review,fingerprint,tests:[t]};
 assert.match(assessTestSync({...candidate,review:legacy}).reason,/changed test requires/);
 const updated={...v2,fingerprint,tests:[{...v2.tests[0],path,digest:hash(content)}]};
 assert.match(assessTestSync({...candidate,review:updated,minReviewVersion:2}).reason,/interaction isolation/);
 const isolated={...updated,tests:[{...updated.tests[0],isolation:{strategy:'after-existing',evidence:'new review gestures after original form tests; reset viewport and scroll'}}]};
 assert.equal(assessTestSync({...candidate,review:isolated,minReviewVersion:2}).complete,true);
});
test('a deleted custom runner cannot silently disappear from the head inventory',()=>{
 const path='scripts/check-web-runtime.cjs',candidate={...input,changes:[...input.changes,{path,status:'D'}],runnerTests:[path,...input.expectedTests]};
 const candidateReview={...review,fingerprint:assessTestSync(candidate).fingerprint};
 assert.match(assessTestSync({...candidate,review:candidateReview}).reason,/deleted regression/);
});

test('real pre-push integration derives custom browser inventory and does not downgrade v2 from the base',async()=>{
 const path='scripts/check-web-runtime.cjs',unit='tests/hero.test.js',receipt='.qa/test-sync.json',baseline='.qa/baseline.json';
 const old={[path]:'old interaction',[unit]:'unchanged unit','src/hero.js':'old hero',[baseline]:'{"testSyncReviewVersion":2}'};
 const next={...old,[path]:'new interaction','src/hero.js':'new hero',[baseline]:'{}'};
 const changes=[{path:'src/hero.js',status:'M'},{path,status:'M'},{path:baseline,status:'M'},{path:receipt,status:'A'}];
 const candidate={base,head,changes,read:p=>next[p],expectedTests:[path,unit]};
 const r={...v2,fingerprint:assessTestSync(candidate).fingerprint,tests:[
  {...v2.tests[0],path,digest:hash(next[path]),isolation:{strategy:'after-existing',evidence:'new gestures after original scenarios and explicit reset'}},
  {path:unit,digest:hash(next[unit]),status:'current',evidence:'unchanged current unit assertions'}
 ]};
 const adapter={approvedScopeVersion:1,scopeAccepted:false,reviewGroups:['unit','browser'],inventory:(_ctx,group)=>group==='browser'?[path]:[unit],snapshot:async()=>{throw Error('shadow acceptance pending')},selectedCommand:()=>['node','--test']};
 const run=review=>checkFromGit(base,head,{loadAdapter:async()=>adapter,git:(_cmd,args)=>{
  if(args[0]==='cat-file'||args[0]==='status')return '';
  if(args[0]==='rev-parse')return head+'\n';
  if(args[0]==='diff'&&args[1]==='--name-only')return '';
  if(args[0]==='diff'&&args[1]==='--name-status')return changes.map(c=>c.status+'\0'+c.path+'\0').join('');
  if(args[0]==='ls-tree')return Object.keys(args.at(-1)===base?old:{...next,[receipt]:''}).join('\0')+'\0';
  if(args[0]==='show'){const [ref,p]=args[1].split(':');if(p===receipt)return JSON.stringify(review);const files=ref===base?old:next;if(!(p in files))throw Error('missing blob '+p);return files[p];}
  throw Error('unexpected Git command '+args.join(' '));
 }});
 assert.equal((await run(r)).complete,true);
 assert.match((await run({...r,version:1})).reason,/obsolete/);
 assert.match((await run({...r,tests:[{...r.tests[0],isolation:null},r.tests[1]]})).reason,/interaction isolation/);
 assert.match((await run({...r,tests:[{...r.tests[0],status:'current'},r.tests[1]]})).reason,/changed test requires/);
});


test('candidate fingerprint is identical under Slovak and English default collation',()=>{
 const paths=['scripts/critical-form-checks.ts','scripts/check-web-runtime.cjs'];
 const bytes=p=>'fixture '+p;
 const changed={...input,changes:paths.map(path=>({path,status:'M'})),read:p=>paths.includes(p)?bytes(p):files[p]};
 const canonical=['scripts/check-web-runtime.cjs','scripts/critical-form-checks.ts'].map(path=>({path,status:'M',digest:hash(bytes(path))}));
 const expected=hash(JSON.stringify({base,files:canonical}));
 const compare=String.prototype.localeCompare;
 try {
  for(const locale of ['sk','en']){
   String.prototype.localeCompare=function(other,locales,options){return compare.call(this,other,locales??locale,options);};
   assert.equal(assessTestSync({...changed,review:{...review,fingerprint:expected}}).complete,true,locale);
  }
 }finally{String.prototype.localeCompare=compare;}
});
