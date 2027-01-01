const { execFileSync } = require('node:child_process');
const {CONTENT_PATHS,publicContentOnly}=require('./public-content-impact.cjs');
const {createHash}=require('node:crypto');
// Unknown/shared changes retain full regression. The bounded LEAD CSS region is
// recognized only when its surrounding stylesheet is byte-identical AND every
// rule stays inside its known route/chat consumers.
const ARIA_ROUTES = ['/psia-skolka-kosice/', '/test-aria/', '/psia-skolka-pre-steniatka/'];
const ariaSources = new Set([
  'src/routes/test-aria.tsx', 'src/routes/psia-skolka-kosice.tsx',
  'src/components/site/AriaLeadAssistant.tsx', 'src/components/site/AriaGuidedChat.tsx',
  'src/assets/aria-assistant-head-lead.webp',
]);
const tooling = new Set([
  'scripts/check-web-runtime.cjs', 'scripts/public-web-impact.cjs', 'scripts/public-web-impact.test.cjs', 'scripts/public-content-impact.cjs',
  '.github/workflows/public-web-runtime.yml', '.github/workflows/check-form-funnel.yml',
]);
const plumbing = new Set([...tooling, 'scripts/critical-form-checks.ts', 'scripts/mobile-dock-contract.cjs', 'AGENTS.md']);
const contentFixtures=new Set(['scripts/check-web-runtime.cjs','scripts/public-web-impact.test.cjs','scripts/mobile-dock-contract.cjs']);
const cssStart = '/* Paid campaign content only:';
const cssEnd = '/* Keep decoration below the admission heading';
function splitSelectors(header) {
  let depth=0, part='', result=[];
  for(const char of header){
    if(char==='('||char==='[')depth++;
    if(char===')'||char===']')depth--;
    if(char===','&&depth===0){result.push(part.trim());part='';}else part+=char;
  }
  result.push(part.trim());return result;
}
function scopedLeadCss(before,after) {
  if(typeof before!=='string'||typeof after!=='string')return false;
  const section=source=>{const a=source.indexOf(cssStart),b=source.indexOf(cssEnd);return a>=0&&b>a&&source.indexOf(cssStart,a+1)<0&&source.indexOf(cssEnd,b+1)<0?{prefix:source.slice(0,a),body:source.slice(a,b),suffix:source.slice(b)}:null;};
  const old=section(before),next=section(after);
  if(!old||!next||old.prefix!==next.prefix||old.suffix!==next.suffix)return false;
  return [old.body,next.body].every(body=>{
    const css=body.replace(/\/\*[\s\S]*?\*\//g,'');
    if(/@(?!media\b|supports\b|keyframes\b)/i.test(css))return false;
    const headers=[...css.matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
    return headers.length>0&&headers.every(h=>/^@(media|supports)\b/.test(h)||/^@keyframes aria-composing-(pulse|fade)$/.test(h)||
      /^(?:\d+(?:\.\d+)?%(?:\s*,\s*)?)+$/.test(h)||
      splitSelectors(h).every(selector=>!/[+~]/.test(selector)&&/^(?:\.lead-brand-live(?:[\s.:#\[]|$)|\[data-aria-chat-lead\](?:[\s.:#\[]|$))/.test(selector)));
  });
}
// A display-only greeting literal can change without changing any chat handlers,
// form wiring or imports. Any other TSX difference retains integration checks.
function introCopyOnly(before,after){
  if(typeof before!=='string'||typeof after!=='string')return false;
  const pattern=/^  const introText = ("(?:[^"\\\r\n]|\\.)*");$/gm;
  const old=[...before.matchAll(pattern)],next=[...after.matchAll(pattern)];
  if(old.length!==1||next.length!==1)return false;
  try{if(typeof JSON.parse(old[0][1])!=='string'||typeof JSON.parse(next[0][1])!=='string')return false;}catch{return false;}
  return before.replace(pattern,'<display greeting>')===after.replace(pattern,'<display greeting>');
}

const navMarker="/* HOME navigation and paid LEAD return control — scoped overrides. */";
const navPaths=new Set(['src/components/site/MobileDock.tsx','src/components/site/AriaLeadAssistant.tsx','src/components/site/AriaReturnToTop.tsx','src/styles.css']);
function navigationCssOnly(before,after) {
  if(typeof before!=='string'||typeof after!=='string')return false;
  const navEnd="/* Public CTA signature, owner direction 26 Nov 2026.";
  const section=s=>{
    const i=s.indexOf(navMarker);
    if(i<0)return {prefix:s,body:'',suffix:''};
    if(s.indexOf(navMarker,i+1)>=0)return null;
    const j=s.indexOf(navEnd);
    if(j>=0&&(j<i||s.indexOf(navEnd,j+1)>=0))return null;
    return {prefix:s.slice(0,i),body:s.slice(i+navMarker.length,j<0?undefined:j),suffix:j<0?'':s.slice(j)};
  };
  const old=section(before),next=section(after);
  if(!old||!next||old.prefix.trimEnd()!==next.prefix.trimEnd()||old.suffix!==next.suffix||!next.body.trim())return false;
  return [old.body,next.body].every(body=>{
    const css=body.replace(/\/\*[\s\S]*?\*\//g,'');
    if(/@(?!media\b|supports\b)/i.test(css)||/\\/.test(css))return false;
    return [...css.matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).every(h=>/^@(media|supports)\b/.test(h)||
      splitSelectors(h).every(s=>!/[+~]/.test(s)&&(/^(?:\.mobile-dock\[data-(?:home-dock|desktop-home-dock)\](?:[\s.:[\[]|$)|\.site-brand #top \[data-home-hero-photo="1"\] img$|\.lead-brand-live(?:\s+\[data-aria-back-top\]|:has\(\[data-form-dialog\], \[role="dialog"\]\[data-state="open"\]\) \[data-aria-back-top\])(?:[\s.:[\[]|$))/.test(s))));
  });
}
function homeDockOnly(before,after){
  if(typeof before!=='string'||typeof after!=='string')return false;
  // Exact responsive HOME navigation swap; no generic component exception.
  const beforeMobileSwap=after.replace("              key={id}\n              data-desktop-only-home-item={homeDock && (id === \"about\" || id === \"o-nas\") || undefined}\n              data-mobile-only-home-item={homeDock && (id === \"spaces\" || id === \"priestory\") || undefined}\n              aria-current={activeSection === id ? \"location\" : undefined}","              key={id}\n              aria-current={activeSection === id ? \"location\" : undefined}").replace("data-desktop-only-shortcut={\"desktopOnly\" in entry ? true : undefined} data-mobile-only-shortcut={\"mobileOnly\" in entry ? true : undefined} aria-current={(\"mobileOnly\" in entry || \"desktopOnly\" in entry) && href.endsWith(\"#\" + activeSection) ? \"location\" : undefined} onClick={event => go(event, href)}","data-desktop-only-shortcut={\"desktopOnly\" in entry ? true : undefined} onClick={event => go(event, href)}").replace("  const homeMenuEntries = [\n    {label:english ? \"About\" : \"O nás\", icon:Users, href:homePath+(english ? \"#about\" : \"#o-nas\"), mobileOnly:true},\n","  const homeMenuEntries = [\n").replace("       { id: \"podmienky\", label: \"Podmienky\", icon: Heart },\n       { id: \"priestory\", label: \"Priestory\", icon: House },\n       { id: \"produkty\",","       { id: \"podmienky\", label: \"Podmienky\", icon: Heart },\n       { id: \"produkty\",").replace("       { id: \"requirements\", label: \"Rules\", icon: Heart },\n       { id: \"spaces\", label: \"Facilities\", icon: House }]\n","       { id: \"requirements\", label: \"Rules\", icon: Heart }]\n");
  if(beforeMobileSwap!==after&&(beforeMobileSwap===before||beforeMobileSwap.replace("    ...(desktopHome ? [{label:english ? \"Facilities\" : \"Priestory škôlky\", icon:House, href:homePath+(english ? \"#spaces\" : \"#priestory\"), desktopOnly:true}] : []),\n",'')===before))return true;
  // One exact desktop-only destination addition; preserve every other handler and byte.
  if(after.replace("    ...(desktopHome ? [{label:english ? \"Facilities\" : \"Priestory škôlky\", icon:House, href:homePath+(english ? \"#spaces\" : \"#priestory\"), desktopOnly:true}] : []),\n",'')===before)return true;
  return after.replace("    ...(desktopHome ? [{label:english ? \"Why choose us?\" : \"Prečo si vybrať nás?\", icon:Heart, href:homePath+(english ? \"#en-benefits\" : \"#preco-chvostikovo\"), desktopOnly:true}] : []),\n",'').replace("              {homeMenuEntries.map(({href,label,icon:Icon,...entry}) => <a key={href} href={href} data-desktop-only-shortcut={\"desktopOnly\" in entry ? true : undefined} onClick={event => go(event, href)}><Icon size={17} strokeWidth={1.9} aria-hidden=\"true\" /><span>{label}</span></a>)}","              {homeMenuEntries.map(({href,label,icon:Icon}) => <a key={href} href={href} onClick={event => go(event, href)}><Icon size={17} strokeWidth={1.9} aria-hidden=\"true\" /><span>{label}</span></a>)}")===before;
}
function ariaReturnOnly(before,after){
  if(typeof before!=='string'||typeof after!=='string')return false;
  return after.replace("import { AriaReturnToTop } from \"./AriaReturnToTop\";\n",'').replace("          {leadChat && <AriaReturnToTop enabled={!hidden && !chatOpen && !panel} />}\n",'')===before;
}
function navigationOnly(files,css={}){
  return files.some(f=>navPaths.has(f))&&files.every(f=>navPaths.has(f)||plumbing.has(f))&&
    (!files.includes('src/styles.css')||navigationCssOnly(css.before,css.after))&&
    (!files.includes('src/components/site/MobileDock.tsx')||homeDockOnly(css.dockBefore,css.dockAfter))&&
    (!files.includes('src/components/site/AriaLeadAssistant.tsx')||ariaReturnOnly(css.ariaBefore,css.ariaAfter))&&
    (!files.includes('src/components/site/AriaReturnToTop.tsx')||files.includes('src/components/site/AriaLeadAssistant.tsx'));
}


// Owner-directed PR607 physical-acceptance correction: only the reviewed
// candidate blobs on the exact production base qualify for this bounded scope.
// A different base, extra path, or changed blob fails closed to normal policy.
const acceptanceBase = 'bdb7ba448e940cb25877736fec15750b00430e55';
const acceptanceBlobs = {
  "scripts/check-web-runtime.cjs": "e80f347a6febc8554af24079d79732934e6f1879",
  "scripts/mobile-dock-contract.cjs": "9d1d7569c8a6439242a322ff9485aa02745875fe",
  "scripts/restore-cori-image.mjs": "c587177317c0281fe7f9417ceed3fd77e0b4c831",
  "src/components/site/CookieBanner.tsx": "60df18d2bca01a4b9834c8ed940d137d660dceba",
  "src/components/site/Hero.tsx": "44b6e9cd6cc9d0755e7097588e78d9a9d99bdeef",
  "src/components/site/LeadStepForm.tsx": "0bc6ebf5c482aa40c43ddaece12ba0736203356f",
  "src/components/site/Reviews.tsx": "24a9b88393cb400fa44182eb68d15933d0db8e55",
  "src/routes/en.dog-daycare-kosice.tsx": "c41fdf393b9d2a4a5eb0bbd0824e9f525c21e5d6",
  "src/routes/index.tsx": "f83a12080005f17bbb8402b2fbc07372f18e6255",
  "src/routes/test-aria.tsx": "13a3397777692530fddaffb5cbf7565b0a84a39c",
  "src/styles.css": "937927a4e6251f552fd02c8002c7bb67fadc2896",
  "scripts/public-content-impact.cjs": "5ce86851b53b07480094a21210c8cc4665993955",
  ".github/workflows/public-web-runtime.yml": "4b7b5926c79207bd41679a79de75f14486e3784f",
  ".github/workflows/check-form-funnel.yml": "e76cafb330230d6c9e2d9444725e4ab510d7266c"
};
function acceptanceScope(base,files,blobs){
  const policy=['scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs'];
  const expected=[...Object.keys(acceptanceBlobs),...policy].sort();
  return base===acceptanceBase && Array.isArray(files) && JSON.stringify([...files].sort())===JSON.stringify(expected) && Object.entries(acceptanceBlobs).every(([p,sha])=>blobs?.[p]===sha);
}

// CI and impact policy changes must validate the full suite except the exact owner-directed acceptance correction above. The test
// harness may accompany a proven isolated source change, never choose scope alone.
const policyChanged=files=>files.some(file=>file.startsWith('.github/workflows/')||file==='AGENTS.md'||['scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs','scripts/public-content-impact.cjs','scripts/critical-form-checks.ts'].includes(file));

// Exact, owner-requested visual adjustment to the paid Aria enquiry portal.
const modalBase = 'c813d04eb0a4ea6abf906158ab0b25996e8557e9';
const modalBlobs = {
  "src/components/site/FormDialog.tsx": "8fcde9cd5f7e8a35f2ddd9693e251362ceb2af5a",
  "src/routes/test-aria.tsx": "b4a5583ac7a88bf51ad45a6dcb58d389831f1aa7",
  "src/styles.css": "929ab711d31eb54bbfd1f55260061e28643873b9",
  "scripts/check-web-runtime.cjs": "b4248e05d3848253299456baa4a1c7f17ff4f9fd"
};
function modalScope(base,files,blobs){
  const expected=[...Object.keys(modalBlobs),'scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs'].sort();
  return base===modalBase && Array.isArray(files) && JSON.stringify([...files].sort())===JSON.stringify(expected) && Object.entries(modalBlobs).every(([p,sha])=>blobs?.[p]===sha);
}

// A paid portrait is a bounded visual asset, not a general asset allowlist.
const portraitPath='src/assets/aria-fluffy-head.webp';
const portraitRunner='scripts/check-web-runtime.cjs';
const portraitConsumers=['src/routes/psia-skolka-pre-steniatka.tsx','src/routes/test-aria.tsx'];
const portraitDigestLine=/^(  if\(!response\.ok\(\)\|\|createHash\('sha256'\)\.update\(await response\.body\(\)\)\.digest\('hex'\)!==')([a-f0-9]{64})('\))$/gm;
function paidPortraitOnly(files, evidence){
  if(!evidence||!files.includes(portraitPath)||!files.includes(portraitRunner)||
      !files.every(p=>[portraitPath,portraitRunner,'.qa/test-sync.json'].includes(p)))return false;
  const exactConsumers=consumers=>Array.isArray(consumers)&&consumers.length===portraitConsumers.length&&
    [...consumers].sort().every((p,i)=>p===portraitConsumers[i]);
  if(!exactConsumers(evidence.oldConsumers)||!exactConsumers(evidence.newConsumers)||
      ![evidence.oldHash,evidence.newHash].every(h=>/^[a-f0-9]{64}$/.test(h||''))||evidence.oldHash===evidence.newHash||
      typeof evidence.oldRunner!=='string'||typeof evidence.newRunner!=='string')return false;
  const normalize=(text,sha)=>{
    const matches=[...text.matchAll(portraitDigestLine)];
    return matches.length===1&&matches[0][2]===sha?text.replace(portraitDigestLine,'$1PORTRAIT_DIGEST$3'):null;
  };
  const old=normalize(evidence.oldRunner,evidence.oldHash);
  return old!==null&&old===normalize(evidence.newRunner,evidence.newHash);
}

// Start with the three reviewed, already-deployed image slots. Additions,
// deletes, a shared renderer edit, and unknown imports all retain full CI.
const reviewPortraits=new Map([
  ['src/assets/review-becky.webp','Becky'],
  ['src/assets/review-eros.webp','Eros'],
  ['src/assets/review-arsi.webp','Arsi'],
]);
const reviewConsumer='src/components/site/Reviews.tsx';
function reviewPortraitOnly(files,evidence){
  const paths=files.filter(p=>reviewPortraits.has(p));
  if(!paths.length||!files.includes(portraitRunner)||
     !files.every(p=>reviewPortraits.has(p)||p===portraitRunner||p==='.qa/test-sync.json')||
     !evidence||![evidence.before,evidence.after].every(x=>x&&typeof x.runner==='string'))return false;
  function normalize({runner,assets}){
    for(const p of paths){
      const dog=reviewPortraits.get(p), asset=assets?.[p];
      if(!asset||!Array.isArray(asset.consumers)||asset.consumers.length!==1||
         asset.consumers[0]!==reviewConsumer||!asset.staticImport||!asset.webp||
         !/^[a-f0-9]{64}$/.test(asset.hash))return null;
      const literal=new RegExp("^ {4,12}"+dog+": '([a-f0-9]{64})',$","gm");
      const matches=[...runner.matchAll(literal)];
      if(matches.length!==1||matches[0][1]!==asset.hash)return null;
      runner=runner.replace(literal,m=>m.replace(asset.hash,'<raw digest '+dog+'>'));
    }
    return runner;
  }
  const normalized=normalize(evidence.before);
  return normalized!==null&&normalized===normalize(evidence.after)&&
    paths.every(p=>evidence.before.assets[p].hash!==evidence.after.assets[p].hash);
}

// Narrow visual-only scope: two observed static HOME imports, existing
// desktop sidebar selectors and paint declarations only. Layout, behavior,
// new selectors, and unknown dependencies stay on the standard full path.
const homeSidebarCss='src/components/site/home-desktop-sidebar.css';
const homeSidebarRoutes=['src/routes/en.dog-daycare-kosice.tsx','src/routes/index.tsx'];
const homeSidebarReceipt='.qa/test-sync.json';
function homeSidebarPaintOnly(before,after){
  if(typeof before!=='string'||typeof after!=='string'||before===after)return false;
  const approved=new Map([
    ['[data-home-sidebar]', ['background-color','color','border-inline-end-color','--sidebar-orange','--sidebar-rose']],
    ['.chv-sidebar-visit', ['background','background-color','color']],
    ['[data-home-sidebar] [aria-current="location"] .chv-sidebar-caption',['color','background','background-color']],
    ['.chv-sidebar-links',['color','border-inline-start-color']],
    ['.chv-sidebar-links :is(a,button):hover, .chv-sidebar-branch:hover',['background-color']],
    ['.chv-sidebar-phone',['color']], ['.chv-sidebar-address',['color']],
    ['.chv-sidebar-logo',['background','background-color']],
    ['.chv-sidebar-links a[data-sidebar-pricing]:not([aria-current="location"]) .chv-sidebar-caption',['color']],
  ]);
  let changed=0;
  const normalize=source=>source.replace(/([^{}]+){([^{}]*)}/g,(all,selector,body)=>{
    if(!approved.has(selector.trim()))return all;
    return selector+'{'+body.replace(/([a-z-]+)\s*:\s*([^;{}]+);/g,(decl,key,value)=>{
      const paint=/^(?:#[\da-fA-F]{3,8}|rgba?\([\d.\s,%/]+\)|var\(--sidebar-(?:orange|rose)\)|white|inherit|transparent)$/;
      if(!approved.get(selector.trim()).includes(key)||!paint.test(value.trim()))return decl;
      changed++;
      return key+':<sidebar-paint>;';
    })+'}';
  });
  return normalize(before)===normalize(after)&&changed>0;
}
function homeSidebarOnly(files,css){
  const proof=css.homeSidebar;
  return files.includes(homeSidebarCss)&&files.every(p=>p===homeSidebarCss||p===homeSidebarReceipt)&&
    proof&&(!files.includes(homeSidebarReceipt)||proof.reviewed===true)&&
    [proof.before,proof.after].every(x=>x?.consumers?.join('|')===homeSidebarRoutes.join('|')&&x.staticImports===true)&&
    homeSidebarPaintOnly(proof.before.source,proof.after.source);
}
function selectScope(files, css={}) {
  if(modalScope(css.base,files,css.blobs))return 'lead-interest-modal';
  if(acceptanceScope(css.base,files,css.blobs))return 'lead-acceptance';
  if(!Array.isArray(files)||!files.length||policyChanged(files))return 'full';
  if(paidPortraitOnly(files,css.portrait))return 'aria';
  if(reviewPortraitOnly(files,css.reviewPortrait))return 'reviews';
  if(publicContentOnly(files,css,contentFixtures))return 'content';
  if(homeSidebarOnly(files,css))return 'home-sidebar';
  if(navigationOnly(files,css))return 'navigation';
  const scopedCss=files.includes('src/styles.css')&&scopedLeadCss(css.before,css.after);
  const greeting=files.includes('src/components/site/AriaGuidedChat.tsx')&&introCopyOnly(css.copyBefore,css.copyAfter);
  if(files.every(file=>tooling.has(file)||(file==='src/styles.css'&&scopedCss)||(file==='src/components/site/AriaGuidedChat.tsx'&&greeting)) && (scopedCss||greeting))return 'aria-visual';
  return files.some(file=>ariaSources.has(file))&&files.every(file=>ariaSources.has(file)||plumbing.has(file)||(file==='src/styles.css'&&scopedCss))?'aria':'full';
}
// Social-proof display copy and paint are not form/consent/attribution dependencies.
// Encode only reviewed line shapes. Unmatched lines, imports, callbacks, CTA/route
// wiring, arbitrary markup and style tokens must remain byte-identical; unknown
// browser route consumers still receive the full browser suite. The same proof
// permits future paint-only revisions of these known summary lines, not a path
// allowlist for Hero, Reviews, InfoTicker or the dog-sitting page.
const proofDisplayLines={
  "src/components/site/Hero.tsx": [
    [
      "            {t(\"Denná starostlivosť o stredných a veľkých psíkov\", \"Daycare for medium and large dogs\")}",
      "            {t(\"Profesionálna denná starostlivosť o psíkov\", \"Professional dog daycare\")}"
    ],
    [
      "              {t(\"Denná starostlivosť o stredných a veľkých psíkov\", \"Daycare for medium and large dogs\")}",
      "              {t(\"Profesionálna denná starostlivosť o psíkov\", \"Professional dog daycare\")}"
    ]
  ],
  "src/components/site/InfoTicker.tsx": [
    [
      "    { icon: \"★★★★★\", text: \"5.0 na Google zo 43 hodnotení\", accent: true },",
      "    { icon: \"★\", text: \"5 z 5 na Google\", accent: true },"
    ],
    [
      "    { icon: \"★★★★★\", text: \"5.0 on Google from 43 reviews\", accent: true },",
      "    { icon: \"★\", text: \"5/5 on Google\", accent: true },"
    ],
    [
      "            className={`flex items-center gap-2 whitespace-nowrap font-display font-bold leading-none ${compact ? \"text-[10px]\" : \"text-xs sm:text-sm\"} ${item.accent ? \"text-coral-dark\" : \"text-forest\"}`}",
      "            className={`flex items-center gap-2 whitespace-nowrap font-display font-bold leading-none ${compact ? \"text-[10px]\" : \"text-xs sm:text-sm\"} ${item.accent ? \"text-[#26322b]\" : \"text-forest\"}`}"
    ],
    [
      "                className={`leading-none ${item.accent ? \"text-[0.65rem] tracking-normal sm:text-xs\" : \"text-sm sm:text-base\"}`}",
      "                className={`leading-none ${item.accent ? \"text-sm text-[#F5B301] sm:text-base\" : \"text-sm sm:text-base\"}`}"
    ]
  ],
  "src/components/site/Reviews.tsx": [
    [
      "  return <div data-schoolmates-proof className=\"mx-auto flex w-fit max-w-full items-center justify-center gap-2 px-2 font-display font-bold text-[#763654] sm:gap-3\">",
      "  return <div data-schoolmates-proof className=\"mx-auto flex w-fit max-w-full items-center justify-center gap-2 px-2 font-display font-bold text-[#26322b] sm:gap-3\">"
    ],
    [
      "          <div data-lead-review-heading={variant === \"lead\" || undefined}><h2 data-aria-review-proof className=\"mx-auto flex w-fit max-w-full items-center justify-center gap-2 font-display text-sm font-bold text-[#763654] sm:text-base\"><span>{t(\"5 z 5 na Google\", \"5/5 on Google\")}</span><span className=\"text-lg tracking-wide text-[#F5B301]\" aria-hidden=\"true\">★★★★★</span></h2></div>",
      "          <div data-lead-review-heading={variant === \"lead\" || undefined}><h2 data-aria-review-proof className=\"mx-auto flex w-fit max-w-full items-center justify-center gap-2 font-display text-sm font-bold text-[#26322b] sm:text-base\"><span>{t(\"5 z 5 na Google\", \"5/5 on Google\")}</span><span className=\"text-lg text-[#F5B301]\" aria-hidden=\"true\">★</span></h2></div>"
    ],
    [
      "            <p className=\"flex items-center justify-center gap-2 text-sm font-semibold text-forest sm:text-base\"><span className=\"text-lg tracking-wide text-[#F5B301]\" aria-hidden=\"true\">★★★★★</span>{t(\"5 z 5 na Google\", \"5/5 on Google\")}</p>",
      "            <p className=\"flex items-center justify-center gap-2 text-sm font-semibold text-[#26322b] sm:text-base\"><span className=\"text-lg text-[#F5B301]\" aria-hidden=\"true\">★</span>{t(\"5 z 5 na Google\", \"5/5 on Google\")}</p>"
    ],
    [
      "            <span className=\"font-semibold text-forest/80\">{t(\"⭐ 5 z 5 na Google\", \"⭐ 5/5 on Google\")}</span>",
      "            <span className=\"font-semibold text-[#26322b]\"><span className=\"text-[#F5B301]\" aria-hidden=\"true\">★</span>{\" \"}{t(\"5 z 5 na Google\", \"5/5 on Google\")}</span>"
    ],
    [
      "            <p className=\"mt-2.5 text-sm text-forest/80 sm:text-base\">{t(\"⭐ 5.0 z 5 na Google\", \"⭐ 5.0/5 on Google\")}</p>",
      "            <p className=\"mt-2.5 text-sm text-[#26322b] sm:text-base\"><span className=\"text-[#F5B301]\" aria-hidden=\"true\">★</span>{\" \"}{t(\"5 z 5 na Google\", \"5/5 on Google\")}</p>"
    ]
  ],
  "src/routes/strazenie-psov-kosice.tsx": [
    [
      "                Denná starostlivosť o stredných a veľkých psíkov",
      "                Profesionálna denná starostlivosť o psíkov"
    ]
  ]
};
const proofReceipt='.qa/test-sync.json';
const proofRuntime='scripts/check-web-runtime.cjs';
function proofDisplayOnly(files,evidence){
  if(!Array.isArray(files)||!evidence||!files.some(p=>Object.hasOwn(proofDisplayLines,p)))return false;
  if(!files.every(p=>Object.hasOwn(proofDisplayLines,p)||p===proofRuntime||p===proofReceipt))return false;
  // Changed browser assertions require the independent exact-candidate receipt.
  if((files.includes(proofRuntime)||files.includes(proofReceipt))&&
      (!files.includes(proofReceipt)||evidence.reviewed!==true))return false;
  return files.filter(p=>Object.hasOwn(proofDisplayLines,p)).every(p=>{
    const pair=evidence.sources?.[p];
    if(typeof pair?.before!=='string'||typeof pair.after!=='string'||pair.before===pair.after)return false;
    const rules=proofDisplayLines[p];
    // Only literal text colours in already-recognized line shapes are variable.
    const paint=line=>line.replace(/text-\[#[0-9a-fA-F]{6}\]/g,'text-<proof-paint>');
    const variants=rules.map(lines=>lines.map(paint));
    const normalize=source=>source.split('\n').map(line=>{
      const key=variants.findIndex(lines=>lines.includes(paint(line)));
      return key<0?line:'<proof-display-'+key+'>';
    }).join('\n');
    if([pair.before,pair.after].some(src=>src.includes('<proof-display-')))return false;
    return normalize(pair.before)===normalize(pair.after);
  });
}
// Advisory only. A successful result is a candidate for a future form-only
// scope, not an active exemption; all existing CI and browser gates stay intact.
// Reuse the canonical pinned parser to establish same-parent JSX identity.
const sidebarMovePath='src/components/site/MobileDock.tsx';
function sidebarSiblingMoveOnly(before,after,ts) {
  if(typeof before!=='string'||typeof after!=='string'||before===after)return false;
  try {
    ts=ts||require('./qa-assertions.cjs').loadParser();
    const sf=ts.createSourceFile(sidebarMovePath,before,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    if(sf.parseDiagnostics.length)return false;
    const attr=(node,name,value)=>node.attributes.properties.some(a=>ts.isJsxAttribute(a)&&a.name.getText(sf)===name&&(value===undefined||a.initializer&&ts.isStringLiteral(a.initializer)&&a.initializer.text===value));
    const parents=[];
    function walk(node){
      if(ts.isJsxElement(node)&&node.openingElement.tagName.getText(sf)==='nav'&&attr(node.openingElement,'data-home-sidebar'))parents.push(node);
      ts.forEachChild(node,walk);
    }
    walk(sf);if(parents.length!==1)return false;
    const children=parents[0].children.filter(n=>!ts.isJsxText(n)||n.getText(sf).trim());
    const footer=children.filter(n=>ts.isJsxElement(n)&&n.openingElement.tagName.getText(sf)==='div'&&attr(n.openingElement,'className','chv-sidebar-footer'));
    // Existing four mutually exclusive CTA branches; reject different or
    // ambiguous owner/sibling shapes rather than infer identity from labels.
    const actionCount=node=>{let count=0;function visit(n){if((ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n))&&attr(n,'data-sidebar-visit'))count++;ts.forEachChild(n,visit);}visit(node);return count;};
    const ctas=children.filter(n=>ts.isJsxExpression(n)&&actionCount(n)===4);
    if(footer.length!==1||ctas.length!==1||Math.abs(children.indexOf(footer[0])-children.indexOf(ctas[0]))!==1)return false;
    const [left,right]=[footer[0],ctas[0]].sort((a,b)=>a.getStart(sf)-b.getStart(sf));
    const start=left.getStart(sf),end=right.end,between=before.slice(left.end,right.getStart(sf));
    if(!/^\s+$/.test(between))return false;
    const expected=before.slice(0,start)+before.slice(right.getStart(sf),right.end)+between+before.slice(start,left.end)+before.slice(end);
    if(expected!==after)return false;
    const parsed=ts.createSourceFile(sidebarMovePath,after,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    return parsed.parseDiagnostics.length===0;
  }catch{return false;}
}

// Deliberately small grammar: no global/multiple selectors, URL, variables,
// at-rule, negative spacing, visibility or action/state properties. Browser
// checks still have to prove actual hit/focus targets at relevant widths.
function inertSidebarStyle(source) {
  if(typeof source!=='string'||source.length>4096||!source.trim())return false;
  const selectors=new Set(['[data-home-sidebar] .chv-sidebar-visit','[data-home-sidebar] .chv-sidebar-footer','[data-home-sidebar] .chv-sidebar-logo']);
  let rest=source.trim(),count=0;
  while(rest){
    const rule=/^([^{}]+)\{([^{}]+)\}\s*/.exec(rest);
    if(!rule||!selectors.has(rule[1].trim()))return false;
    const declarations=rule[2].trim().split(';').map(d=>d.trim()).filter(Boolean);
    if(!declarations.length)return false;
    for(const d of declarations){
      const m=/^([a-z-]+)\s*:\s*([^:;]+)$/.exec(d);if(!m)return false;
      const [_,name,value]=m;
      const paint=['color','background-color','border-color'].includes(name)&&/^(?:#[0-9a-f]{3,8}|transparent|white|black|inherit)$/i.test(value);
      const spacing=['gap','row-gap','column-gap','margin-block-start','margin-block-end','padding-block','padding-inline'].includes(name)&&/^(?:0|(?:[1-9]|1\d|2[0-4])px)$/.test(value);
      if(!paint&&!spacing)return false;
    }
    count++;rest=rest.slice(rule[0].length);
  }
  return count>0;
}

// A raw SVG is a presentational dependency only in a tightly bounded static
// IMG consumer. Reject animation, scripts, links, CSS, URLs, external resources,
// entities, namespaces other than SVG, and unknown elements/attributes.
function inertSimpleSvg(source) {
  if(typeof source!=='string'||source.length>16384)return false;
  const data=source.trim(),root=/^<svg\s+xmlns="http:\/\/www.w3.org\/2000\/svg"\s+viewBox="[-0-9. ]+"\s*>([\s\S]*)<\/svg>$/.exec(data);
  if(!root)return false;
  let rest=root[1].trim(),count=0;
  while(rest){
    const path=/^<path\s+([^<>]+?)\s*\/>\s*/.exec(rest);if(!path)return false;
    let attrs=path[1].trim(),names=new Set();
    while(attrs){
      const a=/^([a-zA-Z-]+)="([^"]*)"\s*/.exec(attrs);if(!a||names.has(a[1]))return false;
      const [_,name,value]=a;
      const ok=name==='d'&&/^[MmLlHhVvCcSsQqTtAaZz0-9., +\-]+$/.test(value)&&value.trim().length>0||
        ['fill','stroke'].includes(name)&&/^(?:none|currentColor|#[0-9a-f]{3,8}|black|white)$/i.test(value)||
        name==='stroke-width'&&/^(?:[0-9]|[0-9]\.[0-9]{1,2})$/.test(value)||
        name==='stroke-linecap'&&/^(?:round|butt|square)$/.test(value)||
        name==='stroke-linejoin'&&/^(?:round|miter|bevel)$/.test(value);
      if(!ok)return false;names.add(name);attrs=attrs.slice(a[0].length);
    }
    if(!names.has('d'))return false;rest=rest.slice(path[0].length);count++;
  }
  return count>0;
}

function staticSidebarImportProof(source,specifier,kind,ts) {
  try {
    ts=ts||require('./qa-assertions.cjs').loadParser();
    const sf=ts.createSourceFile(sidebarMovePath,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    if(sf.parseDiagnostics.length)return false;
    const imports=sf.statements.filter(n=>ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text===specifier);
    if(imports.length!==1)return false;
    const imported=imports[0];
    if(kind==='css')return !imported.importClause&&!imported.attributes;
    if(imported.importClause?.name?.text!=='sidebarLogo'||imported.importClause?.namedBindings||imported.attributes)return false;
    let refs=0,images=0;
    function walk(node){
      if(ts.isIdentifier(node)&&node.text==='sidebarLogo'){
        refs++;
        const expr=node.parent,attr=expr?.parent,opening=attr?.parent?.parent;
        if(ts.isJsxExpression(expr)&&ts.isJsxAttribute(attr)&&attr.name.getText(sf)==='src'&&
            (ts.isJsxOpeningElement(opening)||ts.isJsxSelfClosingElement(opening))&&opening.tagName.getText(sf)==='img')images++;
      }
      ts.forEachChild(node,walk);
    }
    walk(sf);
    return refs===3&&images===2;
  }catch{return false;}
}
function formPresentationShadow(changes,evidence={}) {
  const full=reason=>({classification:'full',reason,advisoryOnly:true});
  if(!Array.isArray(changes)||!changes.length||new Set(changes.map(c=>c.path)).size!==changes.length)return full('missing or ambiguous exact changed paths');
  const product=changes.filter(c=>c.path!=='.qa/test-sync.json');
  if(product.length<1||product.length>2||!product.some(c=>c.path===sidebarMovePath&&c.status==='M'))return full('outside isolated sidebar presentation proof');
  const extra=product.filter(c=>c.path!==sidebarMovePath);
  const old=evidence.dockBefore,raw=evidence.dockAfter;
  if(typeof old!=='string'||typeof raw!=='string'||old===raw)return full('missing exact sidebar source pair');
  let next=raw;const features=[];
  if(extra.length){
    const add=extra[0];if(add.status!=='A'||evidence.addedPath!==add.path||evidence.addedConsumers?.join('|')!==sidebarMovePath)return full('new dependency not proved as exclusively static sidebar consumer');
    if(/^src\/components\/site\/[a-z][a-z0-9-]*\.css$/.test(add.path)){
      const spec='import "./'+add.path.split('/').pop()+'";\n';
      if(old.includes(spec)||raw.split(spec).length!==2||!staticSidebarImportProof(raw,'./'+add.path.split('/').pop(),'css',evidence.ts)||!inertSidebarStyle(evidence.addedSource))return full('unproved static scoped CSS dependency');
      next=raw.replace(spec,'');features.push('static-sidebar-css');
    }else if(/^src\/assets\/[a-z][a-z0-9-]*\.svg$/.test(add.path)){
      const oldImport='import sidebarLogo from "@/assets/logo-home-sidebar.svg";';
      const newImport='import sidebarLogo from "@/assets/'+add.path.split('/').pop()+'";';
      const use='src={sidebarLogo}';
      if(old.split(oldImport).length!==2||raw.split(newImport).length!==2||old.split(use).length!==3||
          !staticSidebarImportProof(raw,'@/assets/'+add.path.split('/').pop(),'svg',evidence.ts)||!inertSimpleSvg(evidence.addedSource))return full('unproved static SVG IMG dependency');
      next=raw.replace(newImport,oldImport);features.push('static-sidebar-svg');
    }else return full('unknown added dependency');
  }
  if(next!==old){
    if(!sidebarSiblingMoveOnly(old,next,evidence.ts))return full('changed action, identity, parent, handler, or other source');
    features.push('same-parent-byte-identical-cta-footer-reorder');
  }
  if(!features.length)return full('no presentation proof');
  return {classification:'presentation-candidate',features,reason:'exact bounded proof; active form/browser gates unchanged pending observed assertion coverage',advisoryOnly:true};
}

// The form gate normally uses the same proven source scope as browser CI. A shared
// stylesheet, missing before/after evidence, or CI change is not visual-only.
function formChecksRequired(files, css={}) {
  if(proofDisplayOnly(files,css.proofDisplay))return false;
  const scope=selectScope(files,css);
  if(scope==='content'||scope==='aria-visual'||scope==='home-sidebar')return false;
  if(scope==='navigation'&&files.every(file=>file==='src/styles.css'||contentFixtures.has(file)))return false;
  if(scope==='aria'&&files.every(file=>file==='src/assets/aria-assistant-head-lead.webp'))return false;
  return true;
}
module.exports={formPresentationShadow,sidebarSiblingMoveOnly,inertSidebarStyle,inertSimpleSvg,modalScope,modalBase,modalBlobs,acceptanceScope,acceptanceBase,acceptanceBlobs,selectScope,scopedLeadCss,introCopyOnly,formChecksRequired,ARIA_ROUTES,navigationCssOnly,homeDockOnly,ariaReturnOnly};
if(require.main===module){
  const [base,head]=process.argv.slice(2);
  try{
    if(![base,head].every(sha=>/^[a-f0-9]{40}$/.test(sha||''))||base===head)throw Error('Missing exact base/head SHA');
    for(const sha of [base,head])execFileSync('git',['cat-file','-e',sha+'^{commit}'],{stdio:'ignore'});
    const raw=execFileSync('git',['diff','--name-status','-z','--no-renames',base,head,'--'],{encoding:'utf8',maxBuffer:4*1024*1024});
    const fields=raw.split('\0');if(fields.pop()!==''||fields.length%2)throw Error('Incomplete changed path list');
    // This diagnostic is deliberately separate from the existing active selector.
    // The hosted form workflow invokes this same CLI; only its stderr gains
    // evidence, not WEB_RUNTIME_SCOPE or FORM_CHECKS_REQUIRED output.
    const changedPairs=[];for(let i=0;i<fields.length;i+=2)changedPairs.push({status:fields[i],path:fields[i+1]});
    let shadow=formPresentationShadow(changedPairs);
    const productPairs=changedPairs.filter(c=>c.path!=='.qa/test-sync.json');
    if(productPairs.length<=2&&productPairs.some(c=>c.path===sidebarMovePath&&c.status==='M')){
      try{
        const readSource=(ref,file)=>execFileSync('git',['show',ref+':'+file],{encoding:'utf8',maxBuffer:8*1024*1024});
        const proof={dockBefore:readSource(base,sidebarMovePath),dockAfter:readSource(head,sidebarMovePath)};
        const added=productPairs.find(c=>c.path!==sidebarMovePath&&c.status==='A');
        if(added&&/^src\/(?:components\/site\/[a-z][a-z0-9-]*\.css|assets\/[a-z][a-z0-9-]*\.svg)$/.test(added.path)){
          proof.addedPath=added.path;proof.addedSource=readSource(head,added.path);
          // Search all source/public consumers by literal basename; missing or
          // extra references fail closed. No code executed from the dependency.
          proof.addedConsumers=execFileSync('git',['grep','--fixed-strings','--name-only','-e',added.path.split('/').pop(),head,'--','src','public','vite.config.ts','vite.config.pages.ts','package.json'],{encoding:'utf8',maxBuffer:1024*1024}).trim().split('\n').filter(Boolean).map(line=>line.slice(head.length+1)).sort();
        }
        shadow=formPresentationShadow(changedPairs,proof);
      }catch{shadow={classification:'full',reason:'exact source/consumer proof unavailable',advisoryOnly:true};}
    }
    console.error('QA-FORM-PRESENTATION-SHADOW '+JSON.stringify(shadow));
    const files=[];for(let i=0;i<fields.length;i+=2){
      if(fields[i]!=='M')throw Error('Added/deleted/renamed/type-changed path needs full scope');
      files.push(fields[i+1]);
    }
    const css={content:{},base};
    if(base===acceptanceBase||base===modalBase){
      const expectedBlobs=base===modalBase?modalBlobs:acceptanceBlobs;
      css.blobs=Object.fromEntries(files.filter(p=>Object.hasOwn(expectedBlobs,p)).map(p=>[p,execFileSync('git',['rev-parse',head+':'+p],{encoding:'utf8'}).trim()]));
    }
    const read=(file,ref)=>execFileSync('git',['show',ref+':'+file],{encoding:'utf8',maxBuffer:8*1024*1024});
    for(const [file,beforeKey,afterKey] of [['src/styles.css','before','after'],['src/components/site/AriaGuidedChat.tsx','copyBefore','copyAfter'],['src/components/site/MobileDock.tsx','dockBefore','dockAfter'],['src/components/site/AriaLeadAssistant.tsx','ariaBefore','ariaAfter']]){
      if(files.includes(file)){css[beforeKey]=read(file,base);css[afterKey]=read(file,head);}
    }
    for(const file of files.filter(file=>CONTENT_PATHS.has(file)))css.content[file]={before:read(file,base),after:read(file,head)};
    if(files.includes(portraitPath)&&files.includes(portraitRunner)){
      const consumers=ref=>execFileSync('git',['grep','--fixed-strings','--name-only','-e','aria-fluffy-head',ref,'--','src','public'],
        {encoding:'utf8',maxBuffer:1024*1024}).trim().split('\n').map(line=>line.slice(ref.length+1));
      const assetHash=ref=>createHash('sha256').update(execFileSync('git',['show',ref+':'+portraitPath],{maxBuffer:8*1024*1024})).digest('hex');
      css.portrait={oldConsumers:consumers(base),newConsumers:consumers(head),oldHash:assetHash(base),newHash:assetHash(head),
        oldRunner:read(portraitRunner,base),newRunner:read(portraitRunner,head)};
    }
    if(files.some(p=>reviewPortraits.has(p))&&files.includes(portraitRunner)){
      const snapshot=ref=>({
        runner:read(portraitRunner,ref),
        assets:Object.fromEntries(files.filter(p=>reviewPortraits.has(p)).map(p=>{
          const file=p.split('/').pop(), dog=reviewPortraits.get(p);
          // Search source, public and runtime configuration, not the test fixture.
          const stem=file.split('.')[0];
          const consumers=execFileSync('git',['grep','--fixed-strings','--name-only','-e',stem,ref,'--','src','public','vite.config.ts','vite.config.pages.ts'],{encoding:'utf8',maxBuffer:1024*1024})
            .trim().split('\n').map(line=>line.slice(ref.length+1));
          const exactImport='import review'+dog+' from "@/assets/'+file+'";';
          const source=read(reviewConsumer,ref);
          const bytes=execFileSync('git',['show',ref+':'+p],{maxBuffer:8*1024*1024});
          const blobMode=execFileSync('git',['ls-tree',ref,'--',p],{encoding:'utf8'});
          const webp=/^100644 blob /.test(blobMode)&&
            bytes.length>=20&&bytes.toString('ascii',0,4)==='RIFF'&&
            bytes.toString('ascii',8,12)==='WEBP'&&bytes.readUInt32LE(4)===bytes.length-8;
          return [p,{consumers,staticImport:source.split('\n').filter(l=>l===exactImport).length===1,webp,
            hash:createHash('sha256').update(bytes).digest('hex')}];
        })),
      });
      css.reviewPortrait={before:snapshot(base),after:snapshot(head)};
    }
    if(files.includes(homeSidebarCss)&&files.every(p=>p===homeSidebarCss||p===homeSidebarReceipt)){
      const snapshot=ref=>{
        const consumerLines=execFileSync('git',['grep','--fixed-strings','--name-only','-e','home-desktop-sidebar',ref,'--','src','public','vite.config.ts','vite.config.pages.ts','package.json'],
          {encoding:'utf8',maxBuffer:1024*1024}).trim().split('\n').map(l=>l.slice(ref.length+1)).sort();
        return {consumers:consumerLines,staticImports:homeSidebarRoutes.every(p=>
          read(p,ref).split('\n').filter(l=>l==='import "@/components/site/home-desktop-sidebar.css";').length===1),source:read(homeSidebarCss,ref)};
      };
      // The workflow also runs this gate independently; a stale, missing or
      // unreviewed receipt can never be used to narrow a changed candidate.
      const reviewed=!files.includes(homeSidebarReceipt)||JSON.parse(execFileSync(process.execPath,['scripts/qa-test-sync.mjs',base,head],
        {encoding:'utf8',maxBuffer:1024*1024})).status==='pass';
      css.homeSidebar={before:snapshot(base),after:snapshot(head),reviewed};
    }
    if(files.some(p=>Object.hasOwn(proofDisplayLines,p))&&files.every(p=>Object.hasOwn(proofDisplayLines,p)||p===proofRuntime||p===proofReceipt)){
      const reviewed=!files.includes(proofReceipt)||JSON.parse(execFileSync(process.execPath,['scripts/qa-test-sync.mjs',base,head],
        {encoding:'utf8',maxBuffer:1024*1024,env:{...process.env,QA_RUNTIME_NODE_MODULES:process.env.QA_RUNTIME_NODE_MODULES||
          (process.env.RUNNER_TEMP?require('node:path').join(process.env.RUNNER_TEMP,'qa-parser','node_modules'):'')}})).status==='pass';
      css.proofDisplay={reviewed,sources:Object.fromEntries(files.filter(p=>Object.hasOwn(proofDisplayLines,p)).map(p=>[p,{before:read(p,base),after:read(p,head)}]))};
    }
    const scope=selectScope(files,css);
    console.error('QA-SCOPE-01 base='+base+' head='+head+' scope='+scope+' ('+files.length+' changed paths)');
    console.log('WEB_RUNTIME_SCOPE='+scope);
    console.log('FORM_CHECKS_REQUIRED='+formChecksRequired(files,css));
  }catch(error){
    console.error('QA-SCOPE-01 full fallback: '+error.message);
    console.log('WEB_RUNTIME_SCOPE=full');
    console.log('FORM_CHECKS_REQUIRED=true');
  }
}
