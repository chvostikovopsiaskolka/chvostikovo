// Customer adapter for candidate-bound review and the same scope planner as CI.
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {checkFromGit, pushReviewBase} from './qa-test-sync.mjs';
import {cssUnits} from './qa-css-units.mjs';
import releaseTools from '../tools/customer-ci-impact.cjs';

const stamps = new Set(['app.js', 'index.html', 'sw.js', 'version.json']);
const loadingInputs = /^(?:loading-(?:design\.css|motion\.js|brand\.png)|customer-aria-welcome-[^/]+\.webp|customer-design\.js|customer-locale-v[0-9]+\.js|tests\/loading-motion-v317\.cjs|tests\/customer-auth-v418-browser\.cjs|tests\/liquid-v3-fixture\.cjs)$/;
const relevantStyle = /(?:^|[-_])(?:loading|loader|boot|signup|auth|aria-welcome)(?:$|[-_])/i;
const lf = s => s.replace(/\r\n/g, '\n');

function loaderStyleChanged(oldSource, newSource) {
  // Reuse the same CSS parser used by the selector. Structural or unclear CSS
  // changes remain conservative rather than guessing from changed line text.
  try {
    const before = cssUnits(lf(oldSource)), after = cssUnits(lf(newSource));
    if (before.shell !== after.shell) return true;
    const prior = new Map(before.units.map(u => [u.id, u.digest]));
    return after.units.some(u => u.names.some(n => relevantStyle.test(n)) && prior.get(u.id) !== u.digest);
  } catch { return true; }
}

export function planCustomerPrepush(paths, read, base, head) {
  const stampOnly = [], substantive = [];
  if (paths.some(p => stamps.has(p))) {
    // Validate all current stamps together. An inconsistent stamp must never
    // be hidden as a change to loading or leave the local check green.
    const before = releaseTools.releaseVersion(read(base, 'version.json'));
    const after = releaseTools.releaseVersion(read(head, 'version.json'));
    for (const p of stamps) {
      const a = releaseTools.normalizeRelease(p, lf(read(base, p)), before);
      const b = releaseTools.normalizeRelease(p, lf(read(head, p)), after);
      if (paths.includes(p)) (a === b ? stampOnly : substantive).push(p);
    }
  }
  const loading = paths.some(p => loadingInputs.test(p)) || substantive.some(p => p === 'app.js' || p === 'index.html') ||
    paths.includes('customer-design.css') && loaderStyleChanged(read(base, 'customer-design.css'), read(head, 'customer-design.css'));
  const checks = [];
  if (stampOnly.length || substantive.length || loading || paths.includes('tests/customer-release-contract.cjs')) checks.push('tests/customer-release-contract.cjs');
  if (loading) checks.push('tests/loading-motion-v317.cjs');
  return {stampOnly, substantive, checks, browser: loading ? ['tests/customer-auth-v418-browser.cjs (Chromium + WebKit, required CI unchanged)'] : []};
}

const gitRead = (ref, file) => execFileSync('git', ['show', ref + ':' + file], {encoding:'utf8', maxBuffer:32*1024*1024});
const getPaths = (base, head) => execFileSync('git', ['diff','--name-only','--no-renames','-z',base,head,'--'], {encoding:'utf8', maxBuffer:32*1024*1024}).split('\0').filter(Boolean);

// A local cache/runtime can be absent, so preserve full scope in the
// report. Mandatory release/loader preflight remains independent of that cache.
export async function preflight(base, head, {groups = ['unit', 'browser'], plan = releaseTools.scopeFromGit} = {}) {
  if (!groups.length || groups.some(g => !['unit', 'browser'].includes(g))) throw Error('Explicit existing workflow groups required');
  return Promise.all([...new Set(groups)].map(async group => ({base, head, group, ...await plan(base, head, group)})));
}

async function run(base, head) {
  const review = await checkFromGit(base, head);
  console.error('qa.testSync ' + JSON.stringify(review));
  if (!review.complete) return false;
  const plan = planCustomerPrepush(getPaths(base, head), gitRead, base, head);
  console.error('qa.customerPrepush ' + JSON.stringify(plan));
  for (const scope of await preflight(base, head)) {
    const {group, mode, tests, reasons} = scope;
    console.error('QA-SCOPE-01 ' + JSON.stringify({base, head, group, mode, tests, reasons}));
  }
  for (const file of plan.checks) {
    const child = spawnSync(process.execPath, [file], {stdio:'inherit', shell:false});
    if (child.error) throw child.error;
    if (child.status !== 0) {
      throw Error(file + ' failed. Resolve the fixture error before pushing; the loader uses the existing tests/shared-v244/node_modules/jsdom (pinned 26.1.0 in CI).');
    }
  }
  return true;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  let allPassed = true;
  try {
    const [mode, target, remote] = process.argv.slice(2);
    if (mode === '--pre-push') {
      for (const line of readFileSync(0,'utf8').trim().split('\n').filter(Boolean)) {
        try {
          const [, head, remoteRef, remoteHead] = line.trim().split(/\s+/);
          if (/^0{40}$/.test(head)) continue;
          const base = pushReviewBase(head, target, {remoteRef, remoteHead, remoteName:remote});
          if (!await run(base, head)) allPassed = false;
        } catch (e) { console.error('qa.customerPrepush ' + e.message); allPassed = false; }
      }
    } else if (mode === '--preflight') {
      for (const plan of await preflight(target, remote)) console.log('QA-SCOPE-01 ' + JSON.stringify(plan));
    } else allPassed = await run(mode, target);
  } catch (e) { console.error('qa.customerPrepush ' + e.message); allPassed = false; }
  process.exitCode = allPassed ? 0 : 1;
}
