import test from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assessTestSync,pushReviewBase} from './qa-test-sync.mjs';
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
