// Regression guard for the paid lead landing: prerender and noindex without losing campaigns.
// Run after "bun run build:pages". No network or customer data required.
const fs = require("node:fs");
const assert = require("node:assert/strict");
// Check the local font contract on the same built Pages artifact.
require("./check-public-font-assets.cjs");
const url = "https://chvostikovo.sk/psia-skolka-kosice/";
const route = "/psia-skolka-kosice";
const sitemap = fs.readFileSync("public/sitemap.xml", "utf8");
const pagesConfig = fs.readFileSync("vite.config.pages.ts", "utf8");
const normalizer = fs.readFileSync("scripts/finalize-pages.mjs", "utf8");
assert(!sitemap.includes("<loc>" + url + "</loc>"), "Paid lead page must stay out of organic sitemap");
assert(pagesConfig.includes('{ path: "' + route + '" }'), "Lead page missing from prerender routes");
assert(normalizer.includes('"https://chvostikovo.sk' + route + '"'), "Missing GitHub Pages canonical normalization");
const output = "dist/client/psia-skolka-kosice/index.html";
assert(fs.existsSync(output), "Pre-rendered lead HTML missing: " + output);
const html = fs.readFileSync(output, "utf8");
assert(html.includes("Psia škôlka Košice"), "Pre-rendered HTML missing landing title/content");
assert(html.includes(url), "Pre-rendered HTML missing normalized canonical URL");
assert(html.includes('content="noindex, follow"'), "Paid lead page must be noindex but follow");
console.log("[seo] PASS: paid lead prerender + noindex + self-canonical for " + route);

// Credit is a genuine outbound reference and should not alter existing SEO routes.
const homeHtml = fs.readFileSync("dist/client/index.html", "utf8");
assert(homeHtml.includes("Psia škôlka Košice | Denná starostlivosť pre psov – Chvostíkovo"), "Home SEO title mismatch");
assert(homeHtml.includes("možnosť vyzdvihnutia a úvodná návšteva zadarmo"), "Home SEO description mismatch");
// Keep the public products visible in initial HTML, directly after homepage FAQ.
// This is one section on the homepage, not an invented second product landing URL.
const faqAnchorIndex = homeHtml.indexOf('id="faq"');
const productsAnchorIndex = homeHtml.indexOf('id="produkty"');
const aboutAnchorIndex = homeHtml.indexOf('id="o-nas"');
assert(aboutAnchorIndex >= 0 && faqAnchorIndex > aboutAnchorIndex && productsAnchorIndex > faqAnchorIndex,
  "Homepage About must precede FAQ, with products directly after FAQ");
assert(homeHtml.match(/id="produkty"/g)?.length === 1, "Homepage must not duplicate product section");
assert(!homeHtml.includes("Ručne vyrábané pre vašich psíkov") && homeHtml.includes(">Naše produkty</h2>"),
  "Homepage product heading must remain, removed eyebrow must be absent");
assert(homeHtml.includes('href="/stojan-na-misky-pre-psa"') &&
       homeHtml.includes('href="/target-na-cvicenie-pre-psov"'),
  "Both direct product links must remain crawlable in homepage HTML");
assert(homeHtml.includes('href="/produkty"'), "Products listing must be linked from the homepage");
assert(homeHtml.includes("stand-mia-"), "Homepage product teaser must use restored original stand photo");
assert(homeHtml.includes("Dve nerezové misky, výška podľa psíka a prevedenie s personalizáciou podľa vášho želania."), "Informative homepage stand description missing");
console.log("[seo] PASS: homepage About → FAQ → products order and product links");
assert(homeHtml.includes("utm_source=chvostikovo"), "Bellaris credit missing UTM source");
assert(homeHtml.includes("utm_medium=referral"), "Bellaris credit missing UTM medium");
assert(homeHtml.includes("utm_campaign=footer_credit"), "Bellaris credit missing UTM campaign");
assert(homeHtml.includes("Web vytvoril"), "Footer credit not rendered in home HTML");
assert(homeHtml.includes("Bellaris"), "Original Bellaris wordmark must retain alt text");
console.log("[seo] PASS: Bellaris footer credit and outbound attribution");

// The map widget itself contains the Google Maps opening action. Keep its
// original iframe/consent flow and linked address, not a duplicate CTA above.
const contactSource = fs.readFileSync("src/components/site/Contact.tsx", "utf8");
const mapMarkup = contactSource.slice(contactSource.indexOf("function ContactDetails("), contactSource.indexOf("function ContactRow("));
assert(mapMarkup.includes("<FunctionalMap language={language} />"), "Contact map widget missing");
assert(mapMarkup.includes("<iframe") && mapMarkup.includes("output=embed"), "Google Maps embed removed");
assert(mapMarkup.includes("href={MAP_LINK}"), "Contact address map link removed");
assert(!mapMarkup.includes("Otvoriť v Google Mapách") && !mapMarkup.includes("Open in Google Maps"), "Duplicate map CTA restored");
console.log("[seo] PASS: contact map retained without redundant Google Maps CTA");


// Footer: single-row legal links with GDPR, centered copyright, divider,
// and restored branded Bellaris SVG. Existing cookie/UTM handlers remain unchanged.
const footerSource = fs.readFileSync("src/components/site/Contact.tsx", "utf8");
const footerStart = footerSource.indexOf("export function Footer");
const footerEnd = footerSource.indexOf("</footer>", footerStart);
const footerContent = footerSource.slice(footerStart, footerEnd);
assert(footerStart >= 0 && footerEnd > footerStart, "Footer component missing");
assert(footerContent.includes("grid-cols-2"), "Two-column legal nav missing");
assert(footerContent.includes("Obchodné informácie") && footerContent.includes("Business information"), "Bilingual legal headings missing");
assert(footerContent.includes('setLegalDialog("cookies")'), "Cookies dialog missing");
assert(footerContent.includes('setLegalDialog("operator")'), "Operator dialog missing");
assert(footerContent.includes('href={isEnglish ? "/en/privacy" : "/ochrana-osobnych-udajov"}'), "Bilingual GDPR URL missing");
assert(footerContent.includes("Ochrana osobných údajov – GDPR"), "Privacy accessible label missing");
assert(footerContent.includes("chvostikovo-open-cookie-settings"), "Cookie settings must work");
assert(footerContent.includes("mt-1 text-center"), "Copyright must be centered");
assert(footerContent.includes("border-t border-cream/25 pt-3 text-center"), "Badge must be below divider");
assert(footerContent.includes("footer-bellaris-liquid") && footerContent.includes("bellarisFooterLogo"), "Original Bellaris logo badge missing");
assert(footerContent.includes("utm_source=chvostikovo&utm_medium=referral&utm_campaign=footer_credit"), "Bellaris UTM changed");
assert(footerContent.includes("footer_bellaris_credit"), "Bellaris event name changed");
assert(footerContent.includes('isEnglish ? "All rights reserved." : "Všetky práva vyhradené."'), "EN copyright missing");
assert(footerContent.includes("min-h-11"), "Legal links must be touch accessible");
console.log("[seo] PASS: two-column legal GDPR, centered copyright, Bellaris badge and tracking intact");


// FAQ alias must remain crawlable as a noindex redirect; the home owns the FAQ.
const faqRoute = "/caste-otazky";
const faqUrl = "https://chvostikovo.sk/caste-otazky/";
assert(!sitemap.includes("<loc>" + faqUrl + "</loc>"), "Retired FAQ must leave sitemap");
assert(pagesConfig.includes('{ path: "' + faqRoute + '" }'), "FAQ alias must still be prerendered");
const faqHtml = fs.readFileSync("dist/client/caste-otazky/index.html", "utf8");
assert(/http-equiv="refresh"/i.test(faqHtml) && faqHtml.includes("0;url=/#faq"), "FAQ alias must statically redirect to the homepage FAQ");
assert(faqHtml.includes('content="noindex, follow"') && /<link[^>]*rel="canonical"[^>]*href="https:\/\/chvostikovo\.sk\/"|<link[^>]*href="https:\/\/chvostikovo\.sk\/"[^>]*rel="canonical"/.test(faqHtml), "FAQ alias must be noindex with home canonical");
assert(!faqHtml.includes('"@type":"FAQPage"'), "Retired alias must not have duplicate FAQ schema");
assert(homeHtml.includes("FAQPage") && homeHtml.includes("Koľko stojí deň v psej škôlke?") && homeHtml.includes("Kedy môžem psíka priviesť a vyzdvihnúť?"), "Home must contain the consolidated FAQ");
assert(!homeHtml.includes('href="/caste-otazky"') && !homeHtml.includes("Viac častých otázok"), "No link to retired FAQ from home");
console.log("[seo] PASS: consolidated FAQ, old URL noindex + instant redirect and no sitemap entry");

// Puppy organic page keeps its own indexable search intent, structured FAQ,
// prerendered content and canonical even when the Aria UI is integrated.
const puppySeoUrl = "https://chvostikovo.sk/psia-skolka-pre-steniatka/";
assert(sitemap.includes("<loc>" + puppySeoUrl + "</loc>"), "Puppy SEO URL missing from sitemap");
assert(pagesConfig.includes('{ path: "/psia-skolka-pre-steniatka" }'),
  "Puppy page must remain prerendered on Pages");
const puppySeoHtml = fs.readFileSync("dist/client/psia-skolka-pre-steniatka/index.html", "utf8");
for (const term of [
  "Psia škôlka pre šteniatka v Košiciach",
  "Kedy môže šteniatko",
  "Približne od 4 mesiacov",
  "Kompletné očkovanie",
  "https://chvostikovo.sk/psia-skolka-pre-steniatka/",
  "FAQPage",
  "index, follow",
  "sk_SK",
]) assert(puppySeoHtml.includes(term), "Puppy prerendered SEO content missing: " + term);
const puppyHeroMarkup = puppySeoHtml.match(/<section\b[^>]*data-puppy-hero[^>]*>([\s\S]*?)<\/section>/u)?.[1] ?? "";
const puppyHeroHeadings = [...puppyHeroMarkup.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gu)];
const puppyHeadingText = puppyHeroHeadings[0]?.[1].replace(/<!--[\s\S]*?-->|<\/?span\b[^>]*>/gu, "").replace(/\s+/gu, " ").trim();
assert(puppyHeroHeadings.length === 1 && puppyHeadingText === "Odkedy môže šteniatko chodiť do psej škôlky?" &&
  !puppySeoHtml.includes("data-puppy-hero-photos"), "Organic puppy question must be one real, photo-free H1 before hydration");
assert(!puppySeoHtml.includes('content="noindex'),
  "Puppy landing must remain indexable, unlike the paid lead route");
// Editorial section titles stay semantic and prerendered in both languages.
for(const [html,heading,author] of [
  [puppySeoHtml,"Prečo šteniatku prospieva škôlka","Adriana a Marek"],
  [fs.readFileSync("dist/client/en/puppy-daycare-kosice/index.html","utf8"),"Why daycare can help your puppy","Adriana and Marek"]
]){
  const content=html.match(/<section\b[^>]*id="puppy-benefits"[^>]*>([\s\S]*?)<\/section>/u)?.[1]??"";
  const heads=[...content.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gu)].map(m=>m[1].replace(/<!--[^]*?-->/gu,"").trim());
  assert(heads.length===1&&heads[0]===heading,"Puppy benefits need exactly one localized organic H2 in prerender");
  assert(html.includes('data-puppy-perspective-quote')&&html.includes(author),"Puppy editorial quote attribution missing");
}
console.log("[seo] PASS: puppy sitemap, prerender, canonical, indexability and FAQ schema");

// Retired shop aliases are static, noindex redirects, not checkout pages.
for (const legacy of ["kosik", "objednavka"]) {
  assert(!sitemap.includes("/" + legacy), "Retired shop route must stay outside sitemap");
  const redirectHtml = fs.readFileSync("dist/client/" + legacy + "/index.html", "utf8");
  assert(/http-equiv="refresh"/i.test(redirectHtml) && redirectHtml.includes("0;url=/produkty"), "Missing static products redirect: " + legacy);
  assert(redirectHtml.includes("noindex, follow"), "Retired alias must stay noindex");
  assert(!redirectHtml.includes("Košík je prázdny") && !redirectHtml.includes("Dokončenie objednávky"), "Checkout UI remains in alias HTML");
}
console.log("[seo] PASS: retired cart/checkout redirect aliases");


// New editorial pages must be discoverable, prerendered and have non-duplicated
// metadata and visible CTAs. Do not confuse blog information with service LPs.
for (const slug of [
  "kam-so-psom-pocas-pracovneho-dna",
  "je-psia-skolka-vhodna-pre-kazdeho-psa",
]) {
  const page = "/blog/" + slug;
  const canonical = "https://chvostikovo.sk" + page + "/";
  assert(sitemap.includes("<loc>" + canonical + "</loc>"), "Blog URL missing from sitemap: " + canonical);
  assert(pagesConfig.includes('{ path: "' + page + '" }'), "Blog route missing from prerender config: " + page);
  const file = "dist/client" + page + "/index.html";
  assert(fs.existsSync(file), "Blog prerender HTML missing: " + file);
  const markup = fs.readFileSync(file, "utf8");
  assert(markup.includes(canonical), "Blog canonical missing: " + canonical);
  assert(markup.includes('og:type') && markup.includes("article"), "Article OG metadata missing");
  assert(markup.includes("BlogPosting"), "BlogPosting JSON-LD missing");
  assert(markup.includes("Chvostíkovo"), "Article author/brand missing");
  assert(markup.includes("Spoznáme sa aj s vaším psíkom?"), "Article bottom inquiry heading missing");
  assert(markup.includes("data-blog-article-header"), "Compact article header missing");
  assert(markup.includes('id="zaujem"'), "Visible inline form section is missing");
  const inquiry = markup.slice(markup.indexOf('id="zaujem"')).match(/<form\b[^>]*\bdata-lead-step-form(?:[\s=>])[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert(inquiry && inquiry.includes('data-lead-step="1"') && inquiry.includes('data-lead-dog-step'), "Dog-first inline inquiry missing from prerender");
  assert(/<input\b[^>]*\bname="pes"[^>]*>/.test(inquiry) && inquiry.includes("Pokračovať"), "Inline inquiry dog-name field or Continue missing");
  assert(!/\bname="(?:meno|telefon|email)"/.test(inquiry) && !inquiry.includes("data-lead-contact-step"), "Inline contact fields must not mount in article prerender");
  assert(markup.includes('href="/#cennik"'), "Pricing button below inquiry form missing");
  assert(markup.includes('href="/#podmienky"'), "Conditions button below inquiry form missing");
  const expectedPhotos = slug === "kam-so-psom-pocas-pracovneho-dna"
    ? ["blog-workday-cover-", "blog-workday-body-"]
    : ["blog-suitability-cover-", "blog-suitability-body-"];
  for (const photo of expectedPhotos) {
    assert(markup.includes(photo), "Missing owner-provided blog photo from prerender: " + photo);
  }
}
assert(sitemap.includes("<loc>https://chvostikovo.sk/blog/</loc>"), "Blog index missing from sitemap");
assert(pagesConfig.includes('{ path: "/blog" }'), "Blog index missing from prerender config");
assert(fs.existsSync("dist/client/blog/index.html"), "Blog index prerender missing");
assert(homeHtml.includes("Kam so psom počas pracovného dňa?"), "Blog carousel absent from homepage");
assert(homeHtml.includes('href="/blog/stojan-na-misky-pre-psa-vyhody-a-vyber/"') && homeHtml.includes('href="/blog/target-na-cvicenie-psov-prve-cviky/"'), "Homepage must include product articles");
assert(!homeHtml.includes("Viac o živote v psej škôlke"), "Duplicate information section still visible");
assert(homeHtml.includes("Psia škôlka pre šteniatka"), "Puppy preview card missing from homepage");
assert(homeHtml.includes("blog-puppy-card-"), "Owner-provided puppy photo missing from homepage teaser");
assert(homeHtml.includes("/psia-skolka-pre-steniatka/#puppy-benefits"), "Puppy preview must link below the existing hero");
assert(!homeHtml.includes("Dog daycare in Košice"), "Old EN service card still exposed in homepage article section");
assert(!homeHtml.includes("Psia škôlka a stráženie psov"), "Old dog-sitting service card still exposed in homepage article section");
const blogIndex = fs.readFileSync("dist/client/blog/index.html", "utf8");
assert(blogIndex.includes("/psia-skolka-pre-steniatka/#puppy-benefits"), "Puppy guide missing from blog listing");
assert(!sitemap.includes("/blog/psia-skolka-pre-steniatka/"), "Do not invent a duplicate puppy blog URL");
assert(sitemap.includes("<loc>https://chvostikovo.sk/psia-skolka-pre-steniatka</loc>") ||
       sitemap.includes("<loc>https://chvostikovo.sk/psia-skolka-pre-steniatka/</loc>"), "Existing puppy SEO landing removed");
// Assert that Pages' final directory URL, sitemap and visible HTML canonical agree.
for (const route of ["psia-skolka-pre-steniatka", "produkty", "stojan-na-misky-pre-psa", "target-na-cvicenie-pre-psov"]) {
  const preferred = "https://chvostikovo.sk/" + route + "/";
  assert(sitemap.includes("<loc>" + preferred + "</loc>"), "Noncanonical sitemap URL: " + route);
  assert(pagesConfig.includes('{ path: "/' + route + '" }'), "Missing static route: " + route);
  const prerendered = fs.readFileSync("dist/client/" + route + "/index.html", "utf8");
  assert(prerendered.includes('rel="canonical"') && prerendered.includes('href="' + preferred + '"'),
    "Static HTML must expose the final canonical URL: " + route);
}
const catalogueHtml = fs.readFileSync("dist/client/produkty/index.html", "utf8");
assert(catalogueHtml.includes("Praktické produkty, ktoré ručne vyrábame."), "Updated products intro must be prerendered");
for (const expected of ["2 misky v cene", "Personalizácia", "Výška na mieru", "Stabilný ručne vyrábaný stojan s dvoma miskami."]) {
  assert(catalogueHtml.includes(expected), "Compact catalogue benefit or short description missing: " + expected);
}
assert(catalogueHtml.includes('data-product-photo-features'), "Product benefits must be displayed on photos");
assert(catalogueHtml.includes('Drevený stojan na misky pre psa</h3>'), "Informative product title missing");
console.log("[seo] PASS: puppy and product index sitemap + prerender + trailing-slash canonical");
const puppyHtml = fs.readFileSync("dist/client/psia-skolka-pre-steniatka/index.html", "utf8");
assert(puppyHtml.includes('id="puppy-benefits"'), "Target text section under puppy hero missing");
console.log("[seo] PASS: single information carousel, puppy card anchored below hero; original LPs preserved");
console.log("[seo] PASS: blog index and two articles prerendered, canonical, schema, CTAs, homepage links");

// Product guides: unique product intent, canonical HTML, schema, current product
// photography, clear product CTA and reciprocal links to commercial details.
for (const spec of [
  {
    slug: "stojan-na-misky-pre-psa-vyhody-a-vyber",
    product: "stojan-na-misky-pre-psa",
    imageParts: ["stand-mia-", "stand-cori-"],
    expectedCopy: ["Poctivá výroba", "vodeodolne ošetrený", "vlkodavom", "barzojom", "refluxom", "osobný barový pultík", "darček pre psa", "Pozrite si naše vyhotovenia"],
  },
  {
    slug: "target-na-cvicenie-psov-prve-cviky",
    product: "target-na-cvicenie-pre-psov",
    imageParts: ["target-large-dog-", "target-large-detail-"],
    expectedCopy: ["dotyk labkou", "rehabilitácia", "fyzioterapia", "zotrvanie na mieste"],
  },
]) {
  const page = "/blog/" + spec.slug;
  const canonical = "https://chvostikovo.sk" + page + "/";
  const productPath = "/" + spec.product;
  const productCanonical = "https://chvostikovo.sk" + productPath + "/";

  assert(sitemap.includes("<loc>" + canonical + "</loc>"), "Missing guide in sitemap: " + canonical);
  assert(pagesConfig.includes('{ path: "' + page + '" }'), "Guide missing from prerender: " + page);
  const htmlPath = "dist/client" + page + "/index.html";
  assert(fs.existsSync(htmlPath), "Guide HTML not prerendered: " + htmlPath);
  const markup = fs.readFileSync(htmlPath, "utf8");
  assert(markup.includes(canonical) && markup.includes('rel="canonical"'), "Guide canonical missing: " + page);
  assert(markup.includes("BlogPosting"), "Guide article structured data missing: " + page);
  assert(markup.includes('href="' + productPath + '"'), "Guide must link to correct product: " + page);
  assert(!markup.includes('href="#zaujem"'), "Product guide must not advertise daycare inquiry: " + page);
  for (const imagePart of spec.imageParts) {
    assert(markup.includes(imagePart), "Current real product photo missing: " + imagePart);
  }
  for (const copy of spec.expectedCopy) {
    assert(markup.toLocaleLowerCase("sk").includes(copy.toLocaleLowerCase("sk")), "Guide factual section missing: " + copy);
  }
  const productHtmlPath = "dist/client" + productPath + "/index.html";
  assert(fs.existsSync(productHtmlPath), "Product prerender missing: " + productHtmlPath);
  const productHtml = fs.readFileSync(productHtmlPath, "utf8");
  // Both product details now use photo-backed variant cards with real size selection.
  // Decorative stars are intentionally not Product reviews or rating schema.
  if (spec.product === "target-na-cvicenie-pre-psov") {
    for (const token of ['data-target-variant-cards', 'data-target-size="large"', 'data-target-size="small"',
                         'data-target-card-heading', '18 €', '20 €', '30 × 15 cm', '40 × 20 cm', '25 × 25 cm',
                         'Protišmyk', 'Ručná výroba', 'Výška na mieru']) {
      assert(productHtml.includes(token), "Target card content missing: " + token);
    }
    const productSchema = [...productHtml.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
      .map(match=>JSON.parse(match[1])).find(value=>value['@type']==='Product');
    assert(JSON.stringify(productSchema?.offers?.map(offer=>[offer.sku,offer.price]))===JSON.stringify([
      ['target-medium','18'],['target-large','20'],['target-small','20']
    ]), 'Target pricing structured data must match all three visible prices');
  }
  if (spec.product === "stojan-na-misky-pre-psa") {
    assert(productHtml.includes('Vyberte si variant a objednajte si stojan pre svojho psíka.'), "Stand detail short description missing");
    assert(productHtml.includes('data-stand-gallery="autoplay"'), "Stand photo gallery is not autoplay-enabled");
    assert(productHtml.includes('L verzia'), "Stand L variant is missing from product");
    for (const photo of ["stand-mlyncek-", "stand-aron-", "stand-loki-", "stand-planetky-", "stand-aloy-", "stand-psik-pri-miskach-", "stand-maya-", "stand-gael-", "stand-lara-", "stand-safira-"]) {
      assert(productHtml.includes(photo) && markup.includes(photo), "Stand realization missing from product or article: " + photo);
    }
    assert(markup.includes('data-stand-gallery="autoplay"'), "Stand article gallery above CTA is missing");
    assert(markup.includes('stand-mia-'), "Stand article must use restored 711x900 MIA AVIF");
    for (const photo of ["stand-rose-hq-", "stand-bunca-linden-hq-", "stand-arcana-aiden-hq-"]) {
      assert(productHtml.includes(photo), "User-supplied stand photo missing: " + photo);
    }
    assert(productHtml.includes('data-product-stand-cards'), "New stand variant cards missing");
    for (const section of ['data-stand-gallery-section','data-stand-breeds','data-stand-benefits','data-stand-inline-form','data-product-step-progress']) {
      assert(productHtml.includes(section), 'Missing stand page section or form progress: '+section);
    }
    assert(productHtml.includes('data-stand-card-heading'), 'Stand card label row missing');
    for (const title of ['verzia', 'cca 40 × 20 cm', 'cca 60 × 30 cm', '40 €', '45 €', '50 €']) {
      assert(productHtml.includes(title), "Stand variant content missing: " + title);
    }
    assert(markup.includes('object-cover'), "Stand guide photo should fill its frame");
  } else {
    assert(!productHtml.includes('Vyberte si variant a objednajte si target pre svojho psíka.') && productHtml.includes('Ako začať s targetom?') && productHtml.includes('data-target-inline-form'), "Target concise purchase and training content missing");
    assert(productHtml.includes('data-photo-carousel="target"'), "Target photo gallery missing");
    assert(productHtml.includes('Rehabilitácia a fyzioterapia'), "Target rehab use case missing");
    assert(productHtml.includes('Poslušnosť a zotrvanie na mieste'), "Target stationing use case missing");
  }
  assert(sitemap.includes("<loc>" + productCanonical + "</loc>"), "Product sitemap canonical changed: " + productPath);
  assert(productHtml.includes('rel="canonical"') && productHtml.includes('href="' + productCanonical + '"'), "Product HTML canonical mismatch: " + productPath);
  assert(productHtml.includes("Product"), "Product structured data missing: " + productPath);
  assert(productHtml.includes('href="' + page + '/"'), "Product must link to guide: " + productPath);
  if (spec.product === "stojan-na-misky-pre-psa") {
    assert(productHtml.includes("Tri praktické"), "Stand value cards removed: " + productPath);
  } else {
    assert(productHtml.includes('aria-label="Vlastnosti targetu"'), "Target benefit badges missing: " + productPath);
  }
}
assert(blogIndex.includes("stojan-na-misky-pre-psa-vyhody-a-vyber/"), "Stand guide missing from blog index");
assert(blogIndex.includes("stand-mia-"), "Stand blog teaser must use restored original MIA AVIF");
assert(blogIndex.includes("target-na-cvicenie-psov-prve-cviky/"), "Target guide missing from blog index");
console.log("[seo] PASS: product sitemap + canonical + original photos + reciprocal guides + prerendered blog articles");



// Rehabilitation article: dedicated canonical, schema, static HTML, three variant photos and inline target wizard.
{
  const p = "/blog/target-pri-rehabilitacii-psa";
  const html = fs.readFileSync("dist/client"+p+"/index.html","utf8");
  assert(sitemap.includes("<loc>https://chvostikovo.sk"+p+"/</loc>"),"Rehab sitemap missing");
  assert(pagesConfig.includes('{ path: "'+p+'" }'),"Rehab prerender config missing");
  for (const token of ["BlogPosting","https://chvostikovo.sk"+p+"/","data-blog-target-gallery","data-blog-target-inquiry","40 × 20 cm","30 × 15 cm","25 × 25 cm","data-product-inquiry-steps"]) assert(html.includes(token),"Rehab prerender missing "+token);
  for (const product of ["target-na-cvicenie-pre-psov","stojan-na-misky-pre-psa"]) assert(fs.readFileSync("dist/client/"+product+"/index.html","utf8").includes(p+"/"),"Missing product link to rehab guide");
  assert(blogIndex.includes(p+"/"),"Rehab missing from blog index");
}

const enHome = fs.readFileSync("dist/client/en/dog-daycare-kosice/index.html","utf8");
// Standalone editorial hub: the new URL is public and indexable, but this
// approved stage intentionally does not alter HOME, EN or the paid campaign.
const approachPath = "/v-com-je-chvostikovo-ine/";
const approachUrl = "https://chvostikovo.sk" + approachPath;
const approachHtml = fs.readFileSync("dist/client" + approachPath + "index.html", "utf8");
const approachCanonicals = [...approachHtml.matchAll(/<link\b[^>]*>/g)].map(m=>m[0]).filter(tag=>tag.includes('rel="canonical"'));
assert.equal(approachCanonicals.length,1,"Approach hub must have exactly one canonical");
assert(approachCanonicals[0].includes('href="'+approachUrl+'"'),"Approach hub canonical must be its final directory URL");
assert.equal(sitemap.split("<loc>"+approachUrl+"</loc>").length-1,1,"Approach hub needs one sitemap entry");
assert(pagesConfig.includes('{ path: "'+approachPath.slice(0,-1)+'" }'),"Approach hub needs its own prerender");
assert(/<html[^>]+lang="sk"/.test(approachHtml)&&!approachHtml.includes('content="noindex'),"Approach hub must be indexable in Slovak");
assert(approachHtml.includes('data-chvostikovo-approach-hub')&&approachHtml.includes('V čom je Chvostíkovo iné?'),"Approach hub content must be prerendered");
assert(!homeHtml.includes('data-chvostikovo-approach-hub')&&homeHtml.includes('href="'+approachPath+'"')&&homeHtml.includes('href="/prihlaska-do-skolky/"'),"SK HOME must link both standalone pages without mounting their content");
for(const existing of [enHome,html]) {
  assert(!existing.includes('data-chvostikovo-approach-hub')&&!existing.includes('href="'+approachPath+'"'),"EN and paid campaign must retain their original route isolation");
}
console.log("[seo] PASS: standalone approach hub, canonical, sitemap, indexability and existing route isolation");
for (const [markup, priceHeading, visitHeading] of [
  [homeHtml, "Koľko stojí deň v psej škôlke?", "Úvodná návšteva"],
  [enHome, "How much does a day at dog daycare cost?", "Introductory visit"],
]) {
  const h2 = [...markup.matchAll(/<h2\b([^>]*)>([^<]*)<\/h2>/gu)];
  assert(h2.filter(([, attr, title]) => attr.includes('id="home-pricing-title"') && title === priceHeading).length === 1,
    "The price question must be one real H2 in prerendered HTML: " + priceHeading);
  assert([...markup.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gu)].some(([, html]) => html.replace(/<[^>]+>/gu, '') === visitHeading), "Introductory visit must be its own prerendered H2: " + visitHeading);
}

assert([...approachHtml.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gu)].some(([,html])=>html.replace(/<[^>]+>/gu,'')==='Ako prebieha úvodná návšteva v psej škôlke?'),"Detailed introductory visit heading remains in prerendered hub");
assert(homeHtml.includes('href="/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy"'),"HOME intro teaser must link to the detailed existing hub anchor");
const enDetailedHubHtml=fs.readFileSync("dist/client/en/what-makes-chvostikovo-different/index.html","utf8");
assert([...enDetailedHubHtml.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gu)].some(([,html])=>html.replace(/<[^>]+>/gu,'')==='What happens at the introductory dog daycare visit?'),"Detailed EN introductory visit heading remains in localized prerendered hub");
const facilitiesPath="/priestory-skolky/", facilitiesUrl="https://chvostikovo.sk"+facilitiesPath;
const facilitiesHtml=fs.readFileSync("dist/client"+facilitiesPath+"index.html","utf8");
assert(sitemap.includes("<loc>"+facilitiesUrl+"</loc>") && pagesConfig.includes('{ path: "/priestory-skolky" }') && facilitiesHtml.includes('href="'+facilitiesUrl+'"') && !facilitiesHtml.includes('content="noindex') && homeHtml.includes('href="'+facilitiesPath+'"'),"Standalone facilities must be indexed, self-canonical, prerendered and linked on HOME");
const skCampaign = fs.readFileSync("dist/client/psia-skolka-kosice/index.html","utf8");
const enPuppyAlignment = fs.readFileSync("dist/client/en/puppy-daycare-kosice/index.html","utf8");
for (const markup of [homeHtml, enHome, skCampaign]) {
  const clean = markup.replace(/<[^>]+>/gu, ' ').replace(/\s+/gu, ' ');
  assert(!/A pass requires regular attendance|Podmienkou kúpy permanentky je/u.test(clean),
    "Public marketing must not present twice-weekly attendance as a pass purchase rule");
}
assert(/data-lead-hero-pill="3"[^>]*><strong>20 € \/ deň<\/strong>[\s\S]{0,80}s permanentkou/u.test(skCampaign),
  "Campaign hero must disclose that the 20 € daily rate is for the pass");
assert(enPuppyAlignment.includes('DHPPi: distemper, infectious hepatitis, parvovirus and parainfluenza; L: leptospirosis'),
  "English puppy FAQ must retain the named DHPPi and L diseases from the approved Slovak answer");

const homePricing = /<section\b[^>]*id="cennik"[^>]*>[\s\S]*?<\/section>/u.exec(homeHtml)?.[0] ?? "";
assert(homePricing.includes('aria-labelledby="home-pricing-title"') &&
  /home-pricing-title[\s\S]*?<h3>Jednorazový vstup<\/h3>[\s\S]*?<h3>Permanentka<\/h3>/u.test(homePricing) &&
  ["25 €", "200 €"].every(price => homePricing.replace(/\u00a0/gu, " ").includes(price)),
  "Static Slovak price section must expose its labeled H2, H3 options and prices before hydration");
const homeSchemas = [...homeHtml.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gu)]
  .map(([, json]) => JSON.parse(json));
for (const [html, locale, eligibility, safety] of [
  [homeHtml,"sk","Pre koho je škôlka určená?","Ako zabezpečujete bezpečnosť psíkov v škôlke?"],
  [enHome,"en","Who is daycare for?","How do you keep dogs safe at daycare?"],
]) {
  const schemas=[...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gu)].map(([,json])=>JSON.parse(json)).flatMap(schema=>schema["@graph"]??[schema]);
  const faq=schemas.filter(schema=>schema["@type"]==="FAQPage");
  assert.equal(faq.length,1,"Single homepage FAQPage in "+locale);
  assert.equal(faq[0].mainEntity.length,10,"Ten consolidated FAQ questions in "+locale);
  const answers=Object.fromEntries(faq[0].mainEntity.map(q=>[q.name,q.acceptedAnswer.text]));
  const expectedEligibility=locale==="sk"?["malých, stredných aj veľkých","4 mesiacov","kompletným očkovaním","bezpečne fungovať v kolektíve","bezplatnej úvodnej návšteve"]:["small, medium and large","4 months","vaccinations complete","safely in a group","free introductory visit"];
  const expectedSafety=locale==="sk"?["vstupnou návštevou","známky agresie","minimálne dvoch opatrovateľov","napätie","oddychom","nenútime"]:["introductory visit","show aggression","two caregivers","tension","rest","never force dogs"];
  assert(expectedEligibility.every(x=>answers[eligibility]?.includes(x))&&expectedSafety.every(x=>answers[safety]?.includes(x)),"Merged FAQ schema preserves eligibility and safety in "+locale);
  assert(html.includes('data-first-pass-note')&&html.includes(locale==="sk"?"Prvú permanentku si môžete zakúpiť po troch absolvovaných návštevách škôlky.":"You can buy your first pass after three completed daycare visits."),"First pass note must be visible on homepage "+locale);
}
const pricingFaq = homeSchemas.find(schema => schema["@type"] === "FAQPage")?.mainEntity
  .find(question => question.name === "Koľko stojí deň v psej škôlke?");
assert(["25 €", "200 €", "10 vstupov", "20 € za deň", "Úvodná návšteva je bezplatná."].every(
  fact => pricingFaq?.acceptedAnswer?.text.includes(fact)), "FAQ schema must keep exact public pricing and free introductory visit");

for (const [html, question, answer] of [
  [homeHtml, 'Musí psík chodiť do škôlky každý týždeň?', 'Môže prísť raz za mesiac'],
  [enHome, 'Does my dog have to attend daycare every week?', 'They can come once a month'],
]) {
  const section = html.slice(html.indexOf('id="faq"'));
  assert(/<h3[^>]*><button[^>]*aria-expanded="false"/u.test(section) && section.includes(question) &&
    /<div[^>]*data-faq-answer[^>]*>[\s\S]*?<p/u.test(section) && section.includes(answer),
    "FAQ headings and closed answers must be present in rendered HTML before interaction");
}

assert(/<html[^>]+lang="en"/.test(enHome) && enHome.includes("Dog daycare in Košice"), "English prerender content/language missing");
assert(!enHome.includes('content="noindex'), "EN must stay indexable");
for (const html of [homeHtml,enHome]) {
  const alternatives=[...html.matchAll(/<link\b[^>]*>/g)].map(m=>m[0]).filter(tag=>/rel="alternate"/.test(tag));
  assert(alternatives.some(tag=>/hreflang="en"/i.test(tag)&&tag.includes("https://chvostikovo.sk/en/dog-daycare-kosice")), "EN alternate missing");
  assert(alternatives.some(tag=>/hreflang="sk"/i.test(tag)&&/href="https:\/\/chvostikovo\.sk\/"/.test(tag)), "SK alternate missing");
}
assert(!/href="\/(produkty|psia-skolka-pre-steniatka|blog)(\/|")/.test(enHome), "No untranslated product, puppy or blog destinations on EN home");

const puppyRoutes = { sk: "psia-skolka-pre-steniatka", en: "en/puppy-daycare-kosice" };
for (const [lang, segment] of Object.entries(puppyRoutes)) {
  const page = fs.readFileSync("dist/client/" + segment + "/index.html", "utf8");
  assert(new RegExp('<html[^>]+lang="' + lang + '"').test(page), "Puppy HTML lang must match " + lang);
  const links = [...page.matchAll(/<link\b[^>]*>/g)].map(m=>m[0]);
  assert(links.filter(tag=>tag.includes('rel="canonical"')).length===1 &&
    links.some(tag=>tag.includes('rel="canonical"')&&tag.includes('href="https://chvostikovo.sk/'+segment+'/"')),
    "Puppy route needs exactly one self-canonical " + lang);
  assert(!page.includes('content="noindex') && sitemap.includes('<loc>https://chvostikovo.sk/'+segment+'/</loc>'), "Indexable localized puppy route missing from sitemap");
  for (const [altLang, altPath] of Object.entries(puppyRoutes)) assert(links.some(tag=>tag.includes('rel="alternate"')&&tag.toLowerCase().includes('hreflang="'+altLang+'"')&&tag.includes('href="https://chvostikovo.sk/'+altPath+'/"')), "Missing reciprocal puppy hreflang " + lang + " → " + altLang);
  assert(page.includes('data-subpage-sections') && page.includes('id="puppy-enquiry-fields"') && page.includes('id="aria-puppy-check"'), "Missing puppy navigation, enquiry or checker in static HTML");
}
assert(/data-sidebar-puppy="true"[^>]+href="\/psia-skolka-pre-steniatka\//.test(homeHtml) &&
  /data-sidebar-puppy="true"[^>]+href="\/en\/puppy-daycare-kosice\//.test(enHome), "Desktop home entry must lead directly to its dedicated puppy page");
console.log("[seo] PASS: localized puppy prerender, canonicals, reciprocal hreflang and direct home entries");

const sitemapRows = new Map([...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([, loc, body]) => [loc, body]));
const origin = "https://chvostikovo.sk";
function hreflangSet(text, pattern) {
  const links = [...text.matchAll(pattern)].map(([tag]) => tag);
  const linksByLang = {};
  for (const tag of links) {
    if (!/\brel="alternate"/.test(tag) || !/\bhreflang="/i.test(tag)) continue;
    const lang = tag.match(/\bhreflang="([^"]+)"/i)?.[1];
    const href = tag.match(/\bhref="([^"]+)"/)?.[1];
    assert(lang && href && !Object.hasOwn(linksByLang, lang), "Invalid or duplicate hreflang: " + tag);
    linksByLang[lang] = href;
  }
  return linksByLang;
}
for (const [skPath, enPath] of [["/", "/en/dog-daycare-kosice/"], ["/psia-skolka-pre-steniatka/", "/en/puppy-daycare-kosice/"], ["/prihlaska-do-skolky/", "/en/daycare-application/"], ["/v-com-je-chvostikovo-ine/", "/en/what-makes-chvostikovo-different/"], ["/priestory-skolky/", "/en/daycare-facilities/"]]) {
  const expected = { sk: origin + skPath, en: origin + enPath, "x-default": origin + skPath };
  for (const path of [skPath, enPath]) {
    const loc = origin + path;
    assert(sitemapRows.has(loc), "Missing sitemap locale " + loc);
    assert.deepEqual(hreflangSet(sitemapRows.get(loc), /<xhtml:link\b[^>]*>/g), expected, "Sitemap must list an identical, reciprocal locale set for " + loc);
    const page = fs.readFileSync("dist/client" + path + "index.html", "utf8");
    assert.deepEqual(hreflangSet(page, /<link\b[^>]*>/g), expected, "HTML must agree with the sitemap for " + loc);
  }
}
const sitting = origin + "/strazenie-psov-kosice/";
assert(sitemapRows.has(sitting), "Sitting must stay in the sitemap");
assert.deepEqual(hreflangSet(sitemapRows.get(sitting), /<xhtml:link\b[^>]*>/g), {}, "Sitting has no translated counterpart");
const sittingPage = fs.readFileSync("dist/client/strazenie-psov-kosice/index.html", "utf8");
assert([...sittingPage.matchAll(/<link\b[^>]*>/g)].some(([tag]) => tag.includes('rel="canonical"') && tag.includes('href="' + sitting + '"')), "Sitting must stay self-canonical");
assert.deepEqual(hreflangSet(sittingPage, /<link\b[^>]*>/g), {}, "Sitting HTML must not claim a locale pair");
console.log("[seo] PASS: sitemap/HTML agree for all three locale pairs; sitting stays separate");

// Standalone application reuses the established two-step form, not the lead modal.
const applicationPaths={sk:"/prihlaska-do-skolky/",en:"/en/daycare-application/"};
const applicationAlternates={sk:origin+applicationPaths.sk,en:origin+applicationPaths.en,"x-default":origin+applicationPaths.sk};
for(const [locale,applicationPath] of Object.entries(applicationPaths)){
  const applicationUrl=origin+applicationPath;
  assert(sitemapRows.has(applicationUrl), "Standalone application must be in public sitemap: "+locale);
  assert.deepEqual(hreflangSet(sitemapRows.get(applicationUrl), /<xhtml:link\b[^>]*>/g), applicationAlternates, "Reciprocal application sitemap locale pair: "+locale);
  assert(pagesConfig.includes('{ path: "'+applicationPath.slice(0,-1)+'" }'), "Standalone application must be prerendered: "+locale);
  const applicationHtml=fs.readFileSync("dist/client"+applicationPath+"index.html","utf8");
  const canonicals=[...applicationHtml.matchAll(/<link\b[^>]*>/g)].filter(([tag])=>tag.includes('rel="canonical"'));
  assert(canonicals.length===1&&canonicals[0][0].includes('href="'+applicationUrl+'"'),"Application self-canonical: "+locale);
  assert.deepEqual(hreflangSet(applicationHtml,/<link\b[^>]*>/g),applicationAlternates,"Reciprocal application HTML locale pair: "+locale);
  assert(applicationHtml.includes('data-standalone-application')&&applicationHtml.includes('data-application-step="1"')&&applicationHtml.includes(locale==='sk'?'Prihláška do psej škôlky':'Dog daycare application')&&new RegExp('<html[^>]+lang="'+locale+'"').test(applicationHtml),"Localized inline application exists in initial HTML: "+locale);
  assert(!applicationHtml.includes('data-lead-step-form')&&!applicationHtml.includes('home-aria-bubble'),"Standalone route must not use a lead form or Aria: "+locale);
  const home=locale==='sk'?homeHtml:enHome;
  assert(home.includes('href="'+applicationPath+'"'),"Localized HOME must link directly to its standalone form: "+locale);
}
console.log("[seo] PASS: both standalone applications prerendered, self-canonical, reciprocal locale alternates and real two-step form");

// AI-readable navigation index: optional discovery aid, same published content.
// Do not treat it as a ranking signal or create duplicate product/pricing pages.
const llmsPath = "dist/client/llms.txt";
assert(fs.existsSync(llmsPath), "AI navigation index missing from static artifact");
const llms = fs.readFileSync(llmsPath, "utf8");
assert.equal(llms, fs.readFileSync("public/llms.txt", "utf8"));
const sitemapUrls = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
let aiLinks = 0;
for (const match of llms.matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
  const target = new URL(match[1]);
  assert.equal(target.origin, "https://chvostikovo.sk");
  assert(!target.search, "AI navigation index must not contain tracking parameters");
  const fragment = target.hash.slice(1);
  target.hash = "";
  assert(sitemapUrls.has(target.href), "AI navigation link must point to a public sitemap URL: " + target.href);
  const local = "dist/client" + target.pathname + (target.pathname.endsWith("/") ? "index.html" : "/index.html");
  assert(fs.existsSync(local), "Missing prerendered AI navigation target: " + local);
  if (fragment) assert(fs.readFileSync(local,"utf8").includes('id="'+fragment+'"'), "Missing public fragment: " + match[1]);
  aiLinks++;
}
assert(aiLinks >= 10, "Expected public AI navigation routes");
assert(!/\b(?:app|admin)\.chvostikovo\.sk\b/i.test(llms), "No private/admin routes");
for (const path of ["/", "/en/dog-daycare-kosice/", "/psia-skolka-pre-steniatka/", "/en/puppy-daycare-kosice/"]) {
  const entry = [...sitemap.matchAll(/<url>\s*<loc>(.*?)<\/loc>([\s\S]*?)<\/url>/g)].find(m=>m[1]==="https://chvostikovo.sk"+path);
  assert(entry && /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(entry[2]), "Verified content freshness missing: " + path);
}
console.log("[seo] PASS: public AI navigation index, existing canonical targets and freshness dates");
