'use strict';
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const [source, target] = process.argv.slice(2);
const actual = execFileSync('git', ['hash-object', source], {encoding:'utf8'}).trim();
if (actual !== 'a2159dbedc2a80eb1d67e86986e7518508cebf91') throw Error('Unexpected public web runtime source');
let js = fs.readFileSync(source, 'utf8');
const replace = (old, value) => {
  if (js.split(old).length !== 2) throw Error('Ambiguous split point: ' + old);
  js = js.replace(old, value);
};
const select='const selectedEngines = engines.filter(([name]) => engineSelection === "all" || name === engineSelection);';
replace(select, select+`
const experimentPart = process.env.QA_CHROMIUM_EXPERIMENT_PART;
if (!['whole', 'prefix', 'body'].includes(experimentPart) ||
    engineSelection !== 'chromium' || runtimeScope !== 'full' || bellaris ||
    base !== 'http://127.0.0.1:9064' || !process.env.RUNTIME_REPORT_DIR)
  throw new Error('Explicit isolated full Chromium settings required');
`);
replace("    if (!bellaris && brandPreviewCandidate && runtimeScope==='full') {\n      await assertConversionPreflight", "    if (experimentPart !== 'body' && !bellaris && brandPreviewCandidate && runtimeScope==='full') {\n      await assertConversionPreflight");
const prefix="      await assertStableHomeCookie(browser,engine);\n    }";
replace(prefix, "      await assertStableHomeCookie(browser,engine);\n      console.log('QA_SPLIT_PHASE prefix PASS');\n    }\n    if (experimentPart === 'prefix') continue;");
const last="    if(!bellaris && brandPreviewCandidate && runtimeScope==='full'){await assertDirectHomeInquiry(browser,engine);await assertPublicReviewFirstPaint(browser,engine);}";
replace(last,last+"\n    if (!failures.length) console.log('QA_SPLIT_PHASE body PASS');");
fs.writeFileSync(target,js);
