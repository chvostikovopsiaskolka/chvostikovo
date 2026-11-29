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
  assert.deepEqual(calls.pop(),['merge-base',head,'origin/customer-portal-production']);
 }
 const advertised='d'.repeat(40);
 pushReviewBase(head,'origin/customer-portal-production',{git,remoteRef:'refs/heads/customer-portal-production',remoteHead:advertised});
 assert.deepEqual(calls.pop(),['merge-base',head,advertised]);
 assert.throws(()=>pushReviewBase(head,'--unsafe',{git}));
 assert.throws(()=>pushReviewBase(head,'origin/main',{git:()=>''}));
});
