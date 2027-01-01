const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const PIN = '1.62.1';

// The full `other` lane includes two fixtures that launch both engines, and
// executes all selected commands in scoped mode. The full webkit lane uses
// the explicit V3_ENGINE=webkit variants. Do not equate other with Chromium.
function enginesForLane(lane) {
  if (lane === 'other') return ['chromium', 'webkit'];
  if (lane === 'webkit') return ['webkit'];
  throw new Error('Invalid required browser lane');
}

function missingSystemDependencies(error) {
  const message = error instanceof Error ? error.message : '';
  return /Host system is missing dependencies to run browsers\./.test(message) ||
    /error while loading shared libraries: [^\s:]+\.so(?:\.[\w.]+)?: cannot open shared object file/.test(message);
}

async function setupBrowsers(engines, install, probe, log = console.log) {
  if (!Array.isArray(engines) || !engines.length ||
      new Set(engines).size !== engines.length ||
      engines.some(engine => !['chromium', 'webkit'].includes(engine))) {
    throw new Error('Invalid required browser set');
  }
  const timed = async (label, action) => {
    const start = performance.now();
    try { return await action(); }
    finally { log(`Browser setup ${label}: ${Math.round(performance.now()-start)}ms`); }
  };
  // Always use the official version-pinned installer. A missing download or
  // integrity/installation failure cannot be mistaken for an OS-deps failure.
  await timed('download-or-existing', () => install('install', engines));
  for (const engine of engines) {
    let version;
    try {
      version = await timed(engine + ' launch probe', () => probe(engine));
    } catch (error) {
      if (!missingSystemDependencies(error)) throw error;
      log(engine + ' missing OS libraries; invoking the pinned official installer once');
      await timed(engine + ' install-deps', () => install('install-deps', [engine]));
      version = await timed(engine + ' post-install launch probe', () => probe(engine));
    }
    log(engine + ' launch PASS: ' + version);
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1) throw new Error('Expected exactly one required browser lane');
  const engines = enginesForLane(args[0]);
  const runtime = process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
  if (!runtime || runtime !== require('node:path').join(process.env.RUNNER_TEMP || '', 'chvo-v3-browser', 'node_modules'))
    throw new Error('Unexpected customer browser runtime location');
  const playwrightVersion = require(runtime + '/playwright/package.json').version;
  const coreVersion = require(runtime + '/playwright-core/package.json').version;
  if (playwrightVersion !== PIN || coreVersion !== PIN)
    throw new Error('Unexpected Playwright runtime versions: ' + playwrightVersion + '/' + coreVersion);
  const playwright = require(runtime + '/playwright');
  await setupBrowsers(engines,
    (command, engines) => execFileSync(runtime + '/.bin/playwright', [command, ...engines], { stdio: 'inherit' }),
    async engine => {
      // No custom executable, channel, browser args or product data. Use the
      // same pinned native headless launch used by the customer browser fixtures.
      const browser = await playwright[engine].launch();
      try {
        const page = await browser.newPage();
        await page.setContent('<title>QA probe</title><p id="probe">ok</p>');
        if (await page.locator('#probe').textContent() !== 'ok') throw new Error('Browser probe did not render');
        return browser.version();
      } finally { await browser.close(); }
    });
}

module.exports = { enginesForLane, setupBrowsers, missingSystemDependencies };
if (require.main === module) main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
