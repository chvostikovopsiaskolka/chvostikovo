import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,unlinkSync,rmdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';import {tmpdir} from 'node:os';
import {assessWorkflowBrowserRuntime as review,parseUbuntuOsRelease,verifyPinnedPlaywrightPackages,workflowInventory} from './qa-workflow-inventory.mjs';
const host=(version,arch='x64')=>({id:'ubuntu',version,arch});
const workflow=(runner='ubuntu-24.04',pin='1.56.1',extra='')=>`name: Test
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - run: node tests/unit.test.mjs
  browser:
    runs-on: ${runner}
    steps:
      - run: |
          npm install --prefix /tmp/pw --no-audit playwright@${pin}
          /tmp/pw/node_modules/.bin/playwright install chromium webkit
${extra}`;
const status=(source,actualHost,other={})=>review(source,{actualHost,job:'browser',...other}).jobs[0]?.status;
test('existing workflow fixture inventory remains unchanged',()=>{
 const ctx={listPaths:()=>['tests/unit.test.mjs','tests/foo.test.mjs'],read:()=>workflow()};
 assert.deepEqual(workflowInventory(ctx,'x','verify'),['tests/unit.test.mjs']);
});
test('pinned web Ubuntu 24.04 / Playwright 1.56.1 requires actual host then passes',()=>{
 assert.equal(status(workflow()),'host-check-required');
 assert.equal(status(workflow(),host('24.04')),'compatible');
});
test('former floating web alias on Ubuntu 26.04 refuses old release and no setup',()=>{
 assert.equal(status(workflow('ubuntu-latest'),host('26.04')),'incompatible');
 assert.equal(status(workflow('ubuntu-latest'),host('24.04')),'pin-required');
});
test('current app pair supports 26.04 but floating label must be pinned explicitly',()=>{
 assert.equal(status(workflow('ubuntu-latest','1.62.1'),host('26.04')),'pin-required');
 assert.equal(status(workflow('ubuntu-26.04','1.62.1'),host('26.04')),'compatible');
 assert.equal(status(workflow('ubuntu-26.04','1.62.1')),'host-check-required');
});
test('pinned unsupported OS or actual mismatch fail even when version known',()=>{
 assert.equal(status(workflow('ubuntu-26.04','1.56.1')),'incompatible');
 assert.equal(status(workflow(),host('26.04')),'incompatible');
 assert.equal(status(workflow(),host('24.04','arm64')),'incompatible');
});
test('dynamic/untested pin, mixed versions or bare install are never compatible',()=>{
 for(const value of ['latest','1.99.0','^1.56.1','${{ env.PW_VERSION }}']){
  assert.equal(status(workflow('ubuntu-24.04',value),host('24.04')),'unverified');
 }
 assert.equal(status(workflow('ubuntu-24.04','1.56.1','          npm install playwright@1.62.1'),host('24.04')),'unverified');
 assert.equal(status(workflow().replace('playwright@1.56.1','playwright'),host('24.04')),'unverified');
 assert.equal(status(workflow().replace('npm install','echo npm install'),host('24.04')),'unverified');
 assert.equal(status(workflow('${{ matrix.os }}'),host('24.04')),'unverified');
});
test('host overrides, bad distro/arch, unknown or duplicate job fail closed',()=>{
 assert.equal(status(workflow(),host('24.04'),{platformOverride:true}),'unverified');
 assert.equal(status(workflow('ubuntu-24.04','1.56.1','          PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64'),host('24.04')),'unverified');
 assert.equal(status(workflow(),{id:'debian',version:'12',arch:'x64'}),'unverified');
 assert.equal(review(workflow(),{job:'missing'}).mode,'unverified');
 assert.equal(review(workflow()+workflow(),{job:'browser'}).mode,'unverified');
});
test('nonbrowser verify/form jobs retain mandatory full coverage, never scope accepted',()=>{
 const form='jobs:\n  form:\n    runs-on: ubuntu-latest\n    steps:\n      - run: node tests/form.cjs\n';
 assert.deepEqual(review(form),{mode:'not-applicable',jobs:[],requiresCurrentFullCoverage:true});
 assert.equal(review(workflow(),{job:'verify'}).mode,'unverified');
 assert.equal(review(workflow(),{actualHost:host('24.04')}).requiresCurrentFullCoverage,true);
});
test('parse actual Ubuntu release without shell evaluation, reject malformed or duplicate',()=>{
 assert.deepEqual(parseUbuntuOsRelease('NAME="Ubuntu"\nID=ubuntu\nVERSION_ID="24.04"\n','x64'),host('24.04'));
 assert.equal(parseUbuntuOsRelease('ID=ubuntu\nID=ubuntu\nVERSION_ID=24.04','x64'),null);
 assert.equal(parseUbuntuOsRelease('ID=\x22unterminated\nVERSION_ID=24.04','x64'),null);
});
test('cached package and core must both equal pinned release',()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-pw-pin-'));
 try{
  for(const name of ['playwright','playwright-core']){mkdirSync(join(dir,name));writeFileSync(join(dir,name,'package.json'),JSON.stringify({version:'1.56.1'}))}
  assert.equal(verifyPinnedPlaywrightPackages(dir,'1.56.1'),true);
  writeFileSync(join(dir,'playwright-core','package.json'),JSON.stringify({version:'1.62.1'}));
  assert.throws(()=>verifyPinnedPlaywrightPackages(dir,'1.56.1'),/differs/);
 }finally{for(const n of ['playwright','playwright-core']){const p=join(dir,n,'package.json');if(existsSync(p))unlinkSync(p);if(existsSync(join(dir,n)))rmdirSync(join(dir,n))}rmdirSync(dir)}
});
