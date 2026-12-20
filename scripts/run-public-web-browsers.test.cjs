const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

for (const [chromium, webkit] of [[0, 0], [17, 0], [0, 23], [17, 23]]) {
  test(`launcher keeps Chromium=${chromium} and WebKit=${webkit} independent`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'public-web-launch-'));
    try {
      mkdirSync(join(dir, 'scripts'));
      writeFileSync(join(dir, 'scripts', 'check-web-runtime.cjs'), `
        const { RUNTIME_ENGINE: engine, RUNTIME_REPORT_DIR: reports } = process.env;
        if (reports !== 'reports/' + engine) process.exit(99);
        console.log(engine + ' fixture');
        process.exit(engine === 'chromium' ? ${chromium} : ${webkit});
      `);
      const summary = join(dir, 'summary.md');
      const run = spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', join(__dirname, 'run-public-web-browsers.sh'), 'reports'], {
        cwd: dir, env: { ...process.env, WEB_RUNTIME_SCOPE: 'reviews', GITHUB_STEP_SUMMARY: summary }, encoding: 'utf8', timeout: 5000,
      });
      assert.ifError(run.error);
      assert.equal(run.status, chromium || webkit ? 1 : 0, run.stderr || run.stdout);
      assert.match(run.stdout, new RegExp(`Chromium status=${chromium}; WebKit status=${webkit}`));
      const report = readFileSync(summary, 'utf8');
      assert.match(report, /scope=reviews/);
      for (const [engine, status] of [['chromium', chromium], ['webkit', webkit]]) {
        assert.match(run.stdout, new RegExp(`^${engine} result: exit=${status} duration=[0-9]+s$`, 'm'));
        assert.match(report, new RegExp(`[|] ${engine} [|] ${status} [|] [0-9]+s [|]`));
        assert.equal(readFileSync(join(dir, 'reports', engine + '.log'), 'utf8'), `[${engine}] ${engine} fixture\n`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

const workflow = readFileSync(join(__dirname, '../.github/workflows/public-web-runtime.yml'), 'utf8');
test('candidate contact preflight is required before either browser mode', () => {
  const blocks = workflow.split(/^      - name: /m);
  const early = blocks.findIndex(block => block.startsWith('Check contact geometry before the long browser suite'));
  const bind = blocks.findIndex(block => block.startsWith('Bind browser work to one candidate'));
  const serial = blocks.find(block => block.startsWith('Verify hydrated pages in Chromium and Safari WebKit'));
  assert(early > 0 && bind === early + 1);
  assert.match(blocks[early], /WEB_RUNTIME_SCOPE: contact-preflight/);
  assert.match(blocks[early], /run: bash scripts\/run-public-web-browsers\.sh runtime-report\/contact-preflight/);
  assert.doesNotMatch(blocks[early], /continue-on-error|GITHUB_ENV|\|\| true/);
  assert.match(blocks[bind], /"\$WEB_RUNTIME_SCOPE" = full/);
  assert.match(serial, /steps.candidate.outputs.mode == 'serial'[\s\S]*bash scripts\/run-public-web-browsers\.sh/);
  assert.doesNotMatch(serial, /continue-on-error|WEB_RUNTIME_SCOPE:/);
});

test('full candidate binds exact checkout and archive to two required parts for each engine', () => {
  const partition = workflow.split(/^  partition:\n/m)[1].split(/^  runtime:\n/m)[0];
  assert.match(partition, /needs: prepare[\s\S]*if: needs.prepare.outputs.mode == 'split'/);
  assert.deepEqual([...partition.matchAll(/phase: ([a-z-]+), engine: ([a-z]+), part: ([a-z]+)/g)].map(x => x.slice(1)), [
    ['chromium-prefix', 'chromium', 'prefix'], ['chromium-body', 'chromium', 'body'], ['webkit-prefix', 'webkit', 'prefix'], ['webkit-body', 'webkit', 'body']
  ]);
  assert.match(partition, /needs.prepare.outputs.artifact/);
  assert.match(partition, /needs.prepare.outputs.digest/);
  assert.match(partition, /git rev-parse HEAD[\s\S]*runtime-candidate\/commit[\s\S]*sha256sum -c/);
  assert.match(partition, /shell: bash[\s\S]*QA_CHROMIUM_PHASE[\s\S]*QA_WEBKIT_PHASE[\s\S]*grep -Fx "\$marker \$WEB_RUNTIME_PART PASS"[\s\S]*results.json/);
  assert.match(partition, /scripts\/public-web-impact.cjs[\s\S]*scripts\/check-web-runtime.cjs[\s\S]*WEB_RUNTIME_SCOPE=reviews bash scripts\/run-public-web-browsers.sh/);
  assert.doesNotMatch(partition, /continue-on-error|\|\| true/);
});

test('protected runtime check rejects missing phases, wrong execution mode, and any red or cancelled prerequisite', () => {
  const gate = workflow.split(/^  runtime:\n/m)[1];
  assert.match(gate, /if: always\(\)[\s\S]*needs: \[prepare, partition\][\s\S]*site: \[ "chvostikovo" \]/);
  const bash = gate.split('        run: |\n')[1].replace(/^          /gm, '');
  for (const [PREPARE, MODE, PARTITION, expected] of [
    ['success','split','success',0], ['success','serial','skipped',0], ['success','split','failure',1],
    ['success','split','skipped',1], ['success','split','cancelled',1], ['success','serial','success',1],
    ['failure','serial','skipped',1], ['cancelled','split','success',1], ['success','','skipped',1],
  ]) {
    const run = spawnSync('bash', ['-e', '-c', bash], { env: {...process.env, PREPARE, MODE, PARTITION}, encoding: 'utf8' });
    assert.ifError(run.error);
    assert.equal(run.status,expected, [PREPARE, MODE, PARTITION].join(':'));
  }
});
