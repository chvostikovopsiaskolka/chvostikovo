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
