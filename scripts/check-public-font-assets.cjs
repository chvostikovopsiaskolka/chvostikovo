// Called after the existing Pages build guard; no external fetching or metrics.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const provenance = require('./public-font-provenance.json');
const output = 'dist/client';
function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
const googleFont = /(?:fonts\.googleapis\.com|fonts\.gstatic\.com)/i;
const files = walk(output);
const html = files.filter(p => p.endsWith('.html'));
const css = files.filter(p => p.endsWith('.css'));
assert(html.length > 10 && css.length > 0, 'Pages must be built before checking local public fonts');
for (const file of [...html, ...css])
  assert(!googleFont.test(fs.readFileSync(file, 'utf8')), 'Google font origin shipped in ' + file);
const emitted = new Map(files.filter(p => p.endsWith('.woff2')).map(p => {
  const b = fs.readFileSync(p);
  assert.equal(b.subarray(0,4).toString(), 'wOF2', 'Invalid compiled font asset: ' + p);
  return [createHash('sha256').update(b).digest('hex'), p];
}));
const faces = css.flatMap(p => [...fs.readFileSync(p,'utf8').matchAll(/@font-face\s*\{[^}]+\}/g)].map(result => result[0]));
for (const [family, weights] of [['Nunito Sans',[400,600,700]],['Plus Jakarta Sans',[500,800]],['Poppins',[500,600,700,800]]]) {
  const own = faces.filter(face => face.includes(family));
  assert(own.length > 0, 'Missing compiled font: ' + family);
  for (const w of weights) {
    const weight = family === 'Plus Jakarta Sans' ? /font-weight:\s*500\s+800/ : new RegExp('font-weight:\\s*'+w+'(?:;|})');
    const declarations = own.filter(face => weight.test(face));
    assert(declarations.some(face => /latin-ext-|\+0100-/i.test(face)), `${family} ${w} Latin-ext missing`);
    assert(declarations.every(face => /font-display:\s*swap/.test(face)), `${family} ${w} swap must survive`);
  }
}
for (const [name, expected] of Object.entries(provenance.files)) {
  const isLicense = name.endsWith('-OFL.txt');
  const actual = fs.readFileSync(path.join(isLicense ? 'public/font-licenses' : 'src/assets/fonts', name));
  assert.equal(actual.length, expected.bytes, 'Subset/license size changed: ' + name);
  assert.equal(createHash('sha256').update(actual).digest('hex'), expected.sha256, 'Subset/license source bytes changed: ' + name);
  if (isLicense) assert.deepEqual(fs.readFileSync(path.join(output, 'font-licenses', name)), actual);
  else assert(emitted.has(expected.sha256), 'Missing exact published local subset: ' + name);
}
console.log(`[fonts] PASS: ${html.length} Pages routes, no Google font origin, exact WOFF2 and all OFL notices.`);
