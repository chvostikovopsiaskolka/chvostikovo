const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const PIN = '1.56.1';
const runtime = '/tmp/web-runtime/node_modules';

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
  const playwrightVersion = require(runtime + '/playwright/package.json').version;
  const coreVersion = require(runtime + '/playwright-core/package.json').version;
  if (playwrightVersion !== PIN || coreVersion !== PIN)
    throw new Error('Unexpected Playwright runtime versions: ' + playwrightVersion + '/' + coreVersion);
  const playwright = require(runtime + '/playwright');
  await setupBrowsers(process.argv.slice(2),
    (command, engines) => execFileSync(runtime + '/.bin/playwright', [command, ...engines], { stdio: 'inherit' }),
    async engine => {
      // No custom executable, channel, browser args or product data. Use the
      // same native headless launch as check-web-runtime.cjs.
      const browser = await playwright[engine].launch();
      try {
        const page = await browser.newPage();
        await page.setContent('<title>QA probe</title><p id="probe">ok</p>');
        if (await page.locator('#probe').textContent() !== 'ok') throw new Error('Browser probe did not render');
        return browser.version();
      } finally { await browser.close(); }
    });
}

module.exports = { setupBrowsers, missingSystemDependencies };
if (require.main === module) main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
