import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
test('adaptive launcher centers the approved artwork with moderate white padding', async () => {
  const foreground = await read('android/app/src/main/res/drawable/chvo_launcher_foreground.xml');
  const inset = Number(foreground.match(/android:inset="(-?\d+)dp"/)?.[1]);
  assert(inset >= 0 && inset <= 12, 'avoid both oversized negative zoom and the old tiny double padding');
  assert.match(foreground, /android:gravity="fill"/);
  assert.deepEqual(await readFile(new URL('../android/app/src/main/res/drawable/chvo_app_icon.png', import.meta.url)),await readFile(new URL('../../icon-maskable-512.png', import.meta.url)));
});
test('mobile bundle uses local shared assets, excludes server material and service worker', async () => {
  const files = await readdir(new URL('../www', import.meta.url));
  assert(!files.includes('sw.js'));
  assert(!files.some(file => /admin|backup|\.ts$|\.sql$|google-services/.test(file)));
  const config = JSON.parse(await read('capacitor.config.json'));
  assert.equal(config.server?.url, undefined);
  assert.equal(config.appId, 'sk.chvostikovo.app');
  const html = await read('www/index.html');
  assert(html.indexOf('/native-runtime.js') < html.indexOf('/app.js'));
  assert(!html.includes('android-install-choice'));
  const manifest = JSON.parse(await read('www/mobile-build.json'));
  const release = JSON.parse(await read('../version.json'));
  assert.equal(manifest.build, release.build);
  assert.equal(manifest.version, release.version);
  assert.equal(manifest.files['app.js'].length, 64);
});
test('packaged current runtime and optical dependencies match the shared source byte for byte', async () => {
  const manifest = JSON.parse(await read('www/mobile-build.json'));
  for (const [file, hash] of Object.entries(manifest.files)) {
    const source = await readFile(new URL('../../' + file, import.meta.url));
    const packed = await readFile(new URL('../www/' + file, import.meta.url));
    assert.equal(createHash('sha256').update(source).digest('hex'), hash, file + ' source');
    if (file !== 'index.html') assert.deepEqual(packed, source, file + ' packaged');
  }
  for (const [file, hash] of Object.entries(manifest.packagedFiles)) {
    const packed = await readFile(new URL('../www/' + file, import.meta.url));
    assert.equal(createHash('sha256').update(packed).digest('hex'), hash, file + ' artifact');
    if (/\.(js|css|html)$/.test(file)) {
      const content = packed.toString();
      for (const match of content.matchAll(/(?:\/|\.\/)(vendor\/[a-zA-Z0-9_./-]+\.(?:js|png|svg))/g)) {
        assert(manifest.packagedFiles[match[1]], file + ' missing runtime asset ' + match[1]);
      }
    }
  }
  const gradle = await read('android/app/build.gradle');
  assert(gradle.includes("'../../version.json'"));
  assert(gradle.includes('versionCode customerVersionCode'));
  assert(gradle.includes('versionName customerRelease.version.toString()'));
  assert(!Object.keys(manifest.packagedFiles).some(file => /\/src\/|\.ts$|\.sql$/.test(file)));
});
test('release requires Firebase, signing credentials and verified push/App Links', async () => {
  const { spawnSync } = await import('node:child_process');
  const { mkdtemp, mkdir, copyFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const temp = await mkdtemp(join(tmpdir(), 'chvo-release-'));
  await mkdir(join(temp, 'scripts'));
  await copyFile(new URL('../scripts/check-release.mjs', import.meta.url), join(temp, 'scripts/check-release.mjs'));
  let result;
  try { result = spawnSync(process.execPath, [join(temp, 'scripts/check-release.mjs')], { env: { PATH: process.env.PATH } }); }
  finally { await rm(temp, { recursive: true, force: true }); }
  assert.equal(result.status, 1);
  assert.match(result.stderr.toString(), /Firebase google-services.json/);
  assert.match(result.stderr.toString(), /CHVO_KEYSTORE_PATH/);
  assert.match(result.stderr.toString(), /CHVO_NATIVE_PUSH_VERIFIED/);
});

test('Android v425 includes the exact optimized legacy bulletin WebP locally, not an unreachable web-only URL',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {createHash}=await import('node:crypto');
  const packed=await readFile(new URL('../www/notice-previews/zbierka-v425.webp',import.meta.url));
  const source=await readFile(new URL('../../notice-previews/zbierka-v425.webp',import.meta.url));
  const manifest=JSON.parse(await read('www/mobile-build.json'));
  const app=await read('www/app.js');
  assert.equal(packed.byteLength,37098,'verified real Zbierka preview should be 37 KB');
  assert.deepEqual(packed,source,'Capacitor must bundle the actual same-origin preview');
  assert.equal(createHash('sha256').update(packed).digest('hex'),'bf86d94db11400f3c5f37b3958537dfe72837556809321ab7eda0f5e6ff725ef');
  assert.equal(manifest.packagedFiles['notice-previews/zbierka-v425.webp'],createHash('sha256').update(packed).digest('hex'));
  assert(app.includes("'/notice-previews/zbierka-v425.webp'")&&app.includes('legacyZbierkaOriginalV425'),'native UI uses local thumbnail, article still loads original');
});


test('native current release packages the exact public overview and local Bella asset without the private pass preview', async()=>{
  const manifest=JSON.parse(await read('www/mobile-build.json'));
  const source=await readFile(new URL('../../bella-pilot-v453.webp',import.meta.url));
  const packed=await readFile(new URL('../www/bella-pilot-v453.webp',import.meta.url));
  assert.deepEqual(packed,source);
  assert.equal(manifest.packagedFiles['bella-pilot-v453.webp'],createHash('sha256').update(source).digest('hex'));
  const design=await read('www/customer-design.js');
  assert.match(design,/OVERVIEW_PUBLIC_V462=true/);
  assert.doesNotMatch(design,/design-pass-preview-v463|customerPollOwnerPreviewV463|customerPollRefreshOwnerPreviewV463/);
  const polls=await read('www/customer-polls-pilot-v432.js');
  assert.doesNotMatch(polls,/previewOnly|customerPollOwnerPreviewV463|customerPollRefreshOwnerPreviewV463/);
  assert(polls.includes('pollRows.find(row=>!done.has(row.id))'),'all accounts only see unvoted polls');
  const css=await read('www/customer-design.css');
  assert(css.includes('width:1px;height:8px;box-sizing:border-box'));
  assert(css.includes('font-size:11px;font-weight:650;box-sizing:border-box'));
});
