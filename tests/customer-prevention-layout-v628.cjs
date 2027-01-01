const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const source=fs.readFileSync('passport-extras-bella-v1.mjs','utf8'),d=new JSDOM('<body></body>').window.document;
const helper=source.slice(source.indexOf('  const textBox ='),source.indexOf('  const fieldset=',source.indexOf('  const textBox =')));
const textBox=new Function('el',helper+'return textBox;')((tag,txt,attrs={})=>{const el=d.createElement(tag);if(txt)el.textContent=txt;for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;});
for(const id of ['passportPreventionDateV2','passportPreventionReminderV2']){const field=d.createElement('input');field.type='date';field.id=id;field.min='2027-01-01';field.value='2027-01-02';const label=textBox('Fixture date',field);d.body.append(label);assert.equal(field.parentElement.className,'prevention-v2-native-date');assert.equal(field.labels[0],label);assert.equal(field.type,'date');assert.equal(field.min,'2027-01-01');assert.equal(field.value,'2027-01-02');assert(field.checkValidity());}
const legacy=d.createElement('input');legacy.type='date';legacy.id='other';assert.equal(textBox('Legacy',legacy).firstElementChild,legacy);
assert.match(source,/treatment\),info,choices,picker,proof,note,next\)/);assert.match(source,/next\.classList\.add\('prevention-v2-next'\)/);
const css=fs.readFileSync('passport-extras-bella-v1.css','utf8');assert.match(css,/\.prevention-v2-native-date\{\s*display:block;contain:inline-size/);assert.match(css,/\.prevention-v2-native-date input\[type=date\]\{[^}]*max-inline-size:100%!important[^}]*box-sizing:border-box!important/);
console.log('PASS actual prevention date wrapper association/native value validation, legacy unaffected and optional photo copy order');
