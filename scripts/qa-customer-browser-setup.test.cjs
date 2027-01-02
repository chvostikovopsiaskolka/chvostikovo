const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { setupBrowsers, enginesForLane } = require('./qa-customer-browser-setup.cjs');
const quiet = () => {};
test('browser setup keeps official install, actual probes for each required lane engine set', async () => {
  for (const engines of [['chromium'], ['webkit'], ['chromium','webkit'], ['webkit','chromium']]) {
    const calls = [];
    await setupBrowsers(engines, async (command, names) => calls.push([command,...names]),
      async engine => { calls.push(['probe',engine]); return 'version'; }, quiet);
    assert.deepEqual(calls, [['install',...engines], ...engines.map(engine => ['probe',engine])]);
  }
});
test('browser setup installs only missing engine system dependencies once and requires fresh launch', async () => {
  const calls = [];
  let chromiumProbes = 0;
  await setupBrowsers(['chromium','webkit'], async (command, engines) => calls.push([command,...engines]),
    async engine => {
      calls.push(['probe',engine]);
      if (engine === 'chromium' && chromiumProbes++ === 0)
        throw new Error('Host system is missing dependencies to run browsers.');
      return 'version';
    }, quiet);
  assert.deepEqual(calls, [
    ['install','chromium','webkit'],['probe','chromium'],['install-deps','chromium'],
    ['probe','chromium'],['probe','webkit']
  ]);
});
test('failed official download or unrelated launch error cannot pass or trigger install-deps', async () => {
  const errors = [new Error('HTTP 403 browser download'),new Error('Executable missing'),new Error('Browser closed')];
  for (const error of errors) {
    const calls = [];
    await assert.rejects(setupBrowsers(['webkit'], async (command, engines) => {
      calls.push([command,...engines]);
      if (error === errors[0]) throw error;
    }, async engine => { calls.push(['probe',engine]); throw error; }, quiet), error);
    assert.deepEqual(calls, error === errors[0] ? [['install','webkit']] : [['install','webkit'],['probe','webkit']]);
  }
});
test('unresolved missing OS libraries or failing official install-deps remains red', async () => {
  for (const failInstall of [false,true]) {
    const calls = [];
    const missing = new Error('error while loading shared libraries: libexample.so.1: cannot open shared object file');
    const badInstall = new Error('apt failed');
    await assert.rejects(setupBrowsers(['webkit'], async (command, names) => {
      calls.push([command,...names]);
      if (command === 'install-deps' && failInstall) throw badInstall;
    }, async engine => { calls.push(['probe',engine]); throw missing; }, quiet), failInstall ? badInstall : missing);
    assert.deepEqual(calls, [
      ['install','webkit'],['probe','webkit'],['install-deps','webkit'],
      ...(failInstall ? [] : [['probe','webkit']])
    ]);
  }
});
test('invalid required engine set fails closed before invoking any installer', async () => {
  for (const engines of [[],['firefox'],['chromium','chromium']])
    await assert.rejects(setupBrowsers(engines, async () => assert.fail('unexpected install'),
      async () => assert.fail('unexpected probe'), quiet), /Invalid required browser set/);
});

test('other keeps both engines and webkit lane installs only its actual engine', () => {
  assert.deepEqual(enginesForLane('other'), ['chromium','webkit']);
  assert.deepEqual(enginesForLane('webkit'), ['webkit']);
  assert.throws(() => enginesForLane('chromium'), /Invalid required browser lane/);
  assert.throws(() => enginesForLane(''), /Invalid required browser lane/);
});
test('existing workflow invokes setup on both lanes and retains every original phase/engine and aggregate gate', () => {
  const workflow = readFileSync(join(__dirname,'../.github/workflows/admin-stability.yml'),'utf8').replace(/\r\n/g, '\n');
  assert.match(workflow, /lane: \[other, webkit\]/);
  assert.match(workflow, /QA_ENGINE_LANE: \$\{\{ matrix.lane \}\}/);
  assert.match(workflow, /playwright@1\.62\.1 pngjs@7\.0\.0 @electric-sql\/pglite@0\.5\.10/);
  assert.match(workflow, /Reuse pinned Playwright browsers[\s\S]*Install required browser system dependencies and missing binaries\n\s*run: node scripts\/qa-customer-browser-setup\.cjs "\$QA_ENGINE_LANE"/);
  assert.match(workflow, /qa_lane other 46 node tests\/customer-liquid-v3-browser\.cjs/);
  assert.match(workflow, /qa_lane other 59 node tests\/customer-login-cutout-preview\.cjs/);
  const ordinals = [...workflow.matchAll(/^\s*qa_lane (other|webkit) (\d+) (.+)$/gm)];
  assert.deepEqual(ordinals.map(x => Number(x[2])).sort((a,b)=>a-b), Array.from({length:93},(_,i)=>i+1));
  // New V635 paired focused cases extend, never replace, the original 77 lanes.
  const appended=ordinals.filter(x=>Number(x[2])>=78);
  assert.deepEqual(appended.map(x=>Number(x[2])),Array.from({length:16},(_,i)=>i+78));
  for(let i=0;i<appended.length;i+=2){
    assert.equal(appended[i][1],'other');assert.equal(appended[i+1][1],'webkit');
    assert.equal(appended[i+1][3].replace('V3_ENGINE=webkit ',''),appended[i][3].startsWith('env ')?appended[i][3]:'env '+appended[i][3]);
  }
  assert(ordinals.filter(x=>x[1]==='webkit').every(x=>x[3].includes('V3_ENGINE=webkit ')));
  assert.match(workflow, /if: steps.impact.outputs.scope == 'scoped' && matrix.lane == 'other'/);
  assert.match(workflow, /Require both browser lanes to succeed/);
  assert.match(workflow, /diff -u <\(seq 1 93\)/);
  assert.doesNotMatch(workflow, /install --with-deps chromium webkit/);
});
