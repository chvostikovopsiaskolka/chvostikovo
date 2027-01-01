const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const content = fs.readFileSync(path.join(__dirname, "../src/components/site/Contact.tsx"), "utf8").replace(/\r\n/g,"\n");
const styles = fs.readFileSync(path.join(__dirname, "../src/styles.css"), "utf8").replace(/\r\n/g,"\n");
const start=content.indexOf("export function Footer");
const footer=content.slice(start);
assert.ok(start>=0,"Footer component missing");
const nav=footer.slice(footer.indexOf("<nav"),footer.indexOf("</nav>"));
assert.ok(nav.includes("grid-cols-2"),"Legal footer must have two columns");
assert.ok(nav.includes("!editorial&&<h3") && nav.includes("Website information") && nav.includes("Obchodné informácie"),"Bilingual legal headings missing");
const editorialStyles=fs.readFileSync(path.join(__dirname,"../src/components/site/footer-editorial.css"),"utf8").replace(/\r\n/g,"\n");
assert.ok(editorialStyles.includes("[data-footer-editorial] [data-footer-legal] { display:flex; flex-wrap:wrap; align-items:center; justify-content:center") && editorialStyles.includes("[data-footer-editorial] [data-footer-legal] > div { display:contents; }"),"Editorial legal actions must be in one centered wrapping row without headings");
let previous=-1;
for(const x of ['href={isEnglish ? "/en/privacy" : "/ochrana-osobnych-udajov"}','setLegalDialog("cookies")','setLegalDialog("operator")',"chvostikovo-open-cookie-settings",'setLegalDialog("complaints")']){
 const pos=nav.indexOf(x,previous+1);
 assert.ok(pos>previous,"Missing or out of order legal action: "+x);
 previous=pos;
}
assert.ok(nav.includes("Ochrana osobných údajov – GDPR"),"GDPR accessible label absent");
assert.ok(nav.includes(">\n                GDPR\n"),"Visible GDPR link absent");
assert.ok(footer.includes("mt-1 text-center"),"Copyright must be centered");
assert.ok(footer.indexOf("© {new Date().getFullYear()} Chvostíkovo") < footer.indexOf("mt-5 border-t border-cream/25"),"Copyright must precede divider");
assert.ok(footer.includes("footer-bellaris-liquid"),"Original branded Bellaris badge not restored");
assert.ok(footer.includes("bellarisFooterLogo"),"Original Bellaris SVG missing");
assert.ok(styles.includes("oklch(0.2 0.04 222)"),"Petrol brand color missing");
assert.ok(footer.includes("utm_source=chvostikovo&utm_medium=referral&utm_campaign=footer_credit"),"UTM changed");
assert.ok(footer.includes('trackCookielessInteraction("nav_click", "footer_bellaris_credit", language)'),"Attribution event changed");
assert.ok(footer.includes('isEnglish ? "All rights reserved." : "Všetky práva vyhradené."'),"EN footer not preserved");
assert.ok(footer.includes('chvostikovo-open-cookie-settings'),"Cookie settings handler missing");
assert.ok(footer.includes("min-h-11"),"Tap target missing");
console.log("PASS two-column legal links, GDPR, copyright center, restored Bellaris badge (SK/EN)");

const legal=fs.readFileSync(path.join(__dirname,"../src/components/site/LegalDialog.tsx"),"utf8").replace(/\r\n/g,"\n");
const policy=fs.readFileSync(path.join(__dirname,"../src/content/complaints-policy.ts"),"utf8").replace(/\r\n/g,"\n");
assert.ok(legal.includes("SOI_DISPUTE_URL")&&legal.includes("download"),"ADR or PDF link missing");
assert.ok(policy.includes("Reklamačný poriadok")&&policy.includes("Complaints policy"),"Bilingual policy missing");
for(const pdf of ["reklamacny-poriadok-tovar.pdf","complaints-policy-goods-en.pdf"]){assert.equal(fs.readFileSync(path.join(__dirname,"../public/documents",pdf)).subarray(0,5).toString(),"%PDF-","Invalid policy PDF");}
