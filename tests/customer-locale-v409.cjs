const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const html=read('index.html'),locale=read('customer-locale-v409.js'),optic=read('customer-liquid-optics.js');
const app=read('app.js'),ver=JSON.parse(read('version.json'));
assert.equal((html.match(/id="customerLocaleSwitchV408"/g)||[]).length,1);
assert.equal((html.match(/id="customerLocaleInMenuV409"/g)||[]).length,1);
assert(!html.includes('customerLocaleNoteV408'),'Remove obsolete partial-translation notice from auth card');
assert(!locale.includes('English preview:'));
assert(html.indexOf(`customer-locale-v409.js?v=${ver.build}`)<html.indexOf(`/app.js?v=${ver.build}`));

assert(optic.includes("root.classList.toggle('customer-ios-auth-v410',authVisible&&ios)"));
assert(optic.includes("if(authVisible && ios && el.matches('#authView>.auth-card'))"));


assert(!optic.includes("if(authVisible && el.matches('#authView>.auth-card'))"),'Android must retain its liquid renderer');
assert(locale.includes("'customerGuideV358'"));
assert(locale.includes("'appView'"));
assert(locale.includes("getLanguage: () => lang"));
assert(!/fetch\(|\.innerHTML\s*=|\.rpc\(/.test(locale.replace(/\/\*[\s\S]*?\*\//g,'')),'Locale may not mutate backend or remount forms');
assert(html.includes(`customer-legal-en-v411.js?v=${ver.build}`),'Legal translation module is loaded before app');
assert(html.indexOf(`/customer-legal-en-v411.js?v=${ver.build}`)<html.indexOf(`/app.js?v=${ver.build}`));

assert(html.includes('Permanentky, návštevy, rezervácie a novinky na jednom mieste.'));
assert(!html.includes('Všetko dôležité na jednom mieste.')); 
assert(app.includes("window.ChvostikovoLegalENV411?.view(doc)"), 'Server terms are presented through exact-version reading translation');
assert(app.includes("p_acceptance_text:TERMS_ACCEPTANCE_TEXT"),'Never change original acceptance text');
assert(locale.includes('Confirm password')&&locale.includes('privacy policy'));
assert(locale.includes("'privacyInfoModal'")&&locale.includes("'schoolTermsModal'"));
new vm.Script(locale);
new vm.Script(read('customer-legal-en-v411.js'));

assert.equal(app.match(/^const APP_BUILD='([^']+)';$/m)?.[1],ver.build);
assert.equal(app.match(/^const APP_VERSION='([^']+)';$/m)?.[1],ver.version);
assert(app.includes("dogChoiceSkLabelsV412={dogSex:{male:'Pes',female:'Suka'},dogNeutered:{true:'Áno',false:'Nie'}}"),'Choices must use canonical Slovak labels');
assert(app.includes('btn.textContent=dogChoiceSkLabelsV412[id]?.[option.value]||option.textContent;'));
assert(app.includes("root.classList.add('dog-photo-missing-v412')"));


assert(app.includes("'weekly_booking_reminder_test','announcement_push'"),'iOS icon badge must not duplicate bulletin unread receipts');
console.log('PASS: SK/EN canonical dog choices, centered placeholders and badge; stable iOS/Android glass, shortened welcome, signup language controls and legal EN module');
