import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planCustomerPrepush} from './qa-customer-prepush.mjs';

const stampPaths = ['app.js', 'index.html', 'sw.js', 'version.json'];
const versionCheck = 'tests/customer-release-contract.cjs';
const loaderCheck = 'tests/loading-motion-v317.cjs';
function sources(build, version) {
  const urls = Array.from({length:5}, (_, i) => `"/script-${i}.js?v=${build}"`).join(' ');
  return {'app.js':`const APP_BUILD='${build}';\nconst APP_VERSION='${version}';`,
    'index.html':urls, 'sw.js':`const CACHE='chvostikovo-portal-shell-${build}';\n${urls}`,
    'version.json': JSON.stringify({build,version}), 'customer-design.css': '#loading{color:#fff;}\n.booking{color:#222;}'};
}
function plan(paths, modify, release = false) {
  const before = sources('v482','2.0.155');
  const after = release ? sources('v483','2.0.156') : {...before};
  modify?.(after);
  return planCustomerPrepush(paths, (ref,p) => (ref === 'base' ? before : after)[p], 'base','head');
}

test('only actual release metadata changes do not pull in the loader', () => {
  const p = plan(stampPaths, null, true);
  assert.deepEqual(p.stampOnly, stampPaths);
  assert.deepEqual(p.substantive, []);
  assert.deepEqual(p.checks, [versionCheck]);
  assert.deepEqual(p.browser, []);
});
test('stamp normalization leaves real shell changes visible', () => {
  const p = plan(stampPaths, x => x['index.html'] += '\n<div id="loading"></div>', true);
  assert.deepEqual(p.substantive, ['index.html']);
  assert.deepEqual(p.checks, [versionCheck, loaderCheck]);
  assert.match(p.browser.join(' '), /auth.*Chromium.*WebKit/);
});
test('mismatched and duplicated stamps fail before selection', () => {
  assert.throws(() => plan(stampPaths, x => x['index.html'] = x['index.html'].replace('v483','v482'), true), /inconsistent/);
  assert.throws(() => plan(stampPaths, x => x['app.js'] += "\nconst APP_BUILD='v483';", true), /ambiguous/);
});
test('loader lifecycle, shared renderer, Aria and auth fixture select current loader checks', () => {
  for(const path of ['loading-design.css','loading-motion.js','customer-design.js','customer-aria-welcome-v478.webp','tests/customer-auth-v418-browser.cjs']) {
    assert.deepEqual(plan([path]).checks,[versionCheck, loaderCheck],path);
  }
});
test('a proved booking-only CSS literal does not select loader, an Aria/loading literal does', () => {
  assert.deepEqual(plan(['customer-design.css'], x=>x['customer-design.css']=x['customer-design.css'].replace('#222','#333')).checks,[]);
  assert.deepEqual(plan(['customer-design.css'], x=>x['customer-design.css']=x['customer-design.css'].replace('#fff','#eee')).checks,[versionCheck,loaderCheck]);
});
test('structural or unparseable shared CSS remains conservative; docs do not run product checks', () => {
  assert.deepEqual(plan(['customer-design.css'], x=>x['customer-design.css'] += '\n.x{color:#000;}').checks,[versionCheck,loaderCheck]);
  assert.deepEqual(plan(['customer-design.css'], x=>x['customer-design.css'] += '/*').checks,[versionCheck,loaderCheck]);
  assert.deepEqual(plan(['docs/seasonal-customer-ui.md']).checks,[]);
});
