import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const read=async path=>readFile(new URL('../'+path,import.meta.url));
const root=async path=>readFile(new URL('../../'+path,import.meta.url));

test('Android current release packages customer, vaccination actions, SK/EN and terms',async()=>{
  const release=JSON.parse((await read('www/version.json')).toString());
  const manifest=JSON.parse((await read('www/mobile-build.json')).toString());
  const authoritative=JSON.parse((await root('version.json')).toString());
  assert.equal(release.build,authoritative.build);
  assert.equal(release.version,authoritative.version);
  assert.equal(manifest.build,release.build);
  assert.equal(manifest.version,release.version);
  assert.equal(manifest.packageId,'sk.chvostikovo.app');
  for(const path of ['customer-locale-v408.js','customer-locale-v409.js','customer-legal-en-v411.js','customer-design.css','customer-liquid-optics.js','styles.css','index.html','app.js']){
    const packaged=await read('www/'+path);
    assert.equal(createHash('sha256').update(packaged).digest('hex'),manifest.packagedFiles[path],path);
    if(path!=='index.html')assert.deepEqual(packaged,await root(path),path);
  }
  const bundledNative=(await read('www/native-runtime.js')).toString();
  assert(bundledNative.includes('chvo-native-update'),'Android Play update dialog is bundled in native JS only');
  assert(bundledNative.includes('chvo-update-body'),'Update modal content is present in native bundle');
  assert(bundledNative.includes('chvo-play-update-snooze-v417'),'Per-version reminder key bundled');
  assert(bundledNative.includes('checkUpdate'),'Native update check is callable');
  const html=(await read('www/index.html')).toString();
  assert(html.indexOf('customer-locale-v409.js?v='+release.build)<html.indexOf('/app.js?v='+release.build),'Locale before app');
  assert(html.indexOf('customer-legal-en-v411.js?v='+release.build)<html.indexOf('/app.js?v='+release.build),'EN reading terms before app');
  const vaccCss=(await read('www/styles.css')).toString();
  assert(vaccCss.includes('#dogDetailsModal[data-mode="vaccinations"] #dogForm > #dogVaccinationsLaterV413'),'Outlined vaccination defer button packaged');
  assert(vaccCss.includes('margin-top:-7px;'),'Reduced vaccination button gap packaged');
  assert(vaccCss.includes('background:transparent!important;')&&vaccCss.includes('border:2px solid var(--primary-dark)!important;'),'Orange outline and empty background packaged');
  assert(html.includes('id="dogVaccinationsLaterV413"'),'Vaccination defer button included');
  assert(html.includes('id="customerShopV414"'),'External products shortcut included');
  assert(html.includes('customerLocaleSwitchV408'),'SK/EN login switch bundled');
  assert(html.includes('customerLocaleInMenuV409'),'SK/EN settings switch bundled');
  assert(html.includes('<option value="male">Pes</option>'),'Canonical SK gender label');
  assert(html.includes('<option value="female">Suka</option>'),'Canonical SK gender label');
  const terms=(await read('www/customer-legal-en-v411.js')).toString();
  assert(terms.includes('ChvostikovoLegalENV411'),'EN legal reading content exists');
  const optics=(await read('www/customer-liquid-optics.js')).toString();
  assert(optics.includes("root.classList.toggle('customer-ios-auth-v410',authVisible&&ios)"));
  assert(optics.includes("if(authVisible && ios && el.matches('#authView>.auth-card'))"),'Android liquid remains unchanged');
  const css=(await read('www/customer-design.css')).toString();
  assert(css.includes('html.customer-auth-glass-v386.customer-ios-auth-v410 body::before'))
  assert(css.includes('#authView.auth-shell[data-auth-mode="signup"]:not(.hidden)'),'Android signup scroll area must be packaged');
  assert(css.includes('overflow-y:auto!important'),'Android long signup must permit scrolling');
  const notificationsIndex=html.indexOf('id="menuNotifications"');
  const localeIndex=html.indexOf('id="customerLocaleInMenuV409"');
  const logoutIndex=html.indexOf('id="menuLogout"');
  assert(notificationsIndex>=0&&notificationsIndex<localeIndex&&localeIndex<logoutIndex,'Settings language sits between notifications and sign out');
  assert(html.includes('resendConfirmationV418'),'Explicit confirmation recovery is packaged');;
  assert(!css.includes('html.customer-auth-glass-v386 body{background-color:#fff!important;background-image:none!important}'));
});
