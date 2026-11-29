const { execFileSync } = require('node:child_process');
const {CONTENT_PATHS,publicContentOnly}=require('./public-content-impact.cjs');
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
  "src/routes/test-aria.tsx": "19d68746c2900648b665d5eef5abe92161defebc",
  "src/styles.css": "929ab711d31eb54bbfd1f55260061e28643873b9",
  "scripts/check-web-runtime.cjs": "a2f5d160cb4e83c513dc0c428c0ff24859cc59e6"
};
function modalScope(base,files,blobs){
  const expected=[...Object.keys(modalBlobs),'scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs'].sort();
  return base===modalBase && Array.isArray(files) && JSON.stringify([...files].sort())===JSON.stringify(expected) && Object.entries(modalBlobs).every(([p,sha])=>blobs?.[p]===sha);
}

function selectScope(files, css={}) {
  if(modalScope(css.base,files,css.blobs))return 'lead-interest-modal';
  if(acceptanceScope(css.base,files,css.blobs))return 'lead-acceptance';
  if(!Array.isArray(files)||!files.length||policyChanged(files))return 'full';
  if(publicContentOnly(files,css,contentFixtures))return 'content';
  if(navigationOnly(files,css))return 'navigation';
  const scopedCss=files.includes('src/styles.css')&&scopedLeadCss(css.before,css.after);
  const greeting=files.includes('src/components/site/AriaGuidedChat.tsx')&&introCopyOnly(css.copyBefore,css.copyAfter);
  if(files.every(file=>tooling.has(file)||(file==='src/styles.css'&&scopedCss)||(file==='src/components/site/AriaGuidedChat.tsx'&&greeting)) && (scopedCss||greeting))return 'aria-visual';
  return files.some(file=>ariaSources.has(file))&&files.every(file=>ariaSources.has(file)||plumbing.has(file)||(file==='src/styles.css'&&scopedCss))?'aria':'full';
}
// The form gate uses the same proven source scope as browser CI. A shared
// stylesheet, missing before/after evidence, or CI change is not visual-only.
function formChecksRequired(files, css={}) {
  const scope=selectScope(files,css);
  if(scope==='content'||scope==='aria-visual')return false;
  if(scope==='navigation'&&files.every(file=>file==='src/styles.css'||contentFixtures.has(file)))return false;
  if(scope==='aria'&&files.every(file=>file==='src/assets/aria-assistant-head-lead.webp'))return false;
  return true;
}
module.exports={modalScope,modalBase,modalBlobs,acceptanceScope,acceptanceBase,acceptanceBlobs,selectScope,scopedLeadCss,introCopyOnly,formChecksRequired,ARIA_ROUTES,navigationCssOnly,homeDockOnly,ariaReturnOnly};
if(require.main===module){
  const [base,head]=process.argv.slice(2);
  try{
    if(![base,head].every(sha=>/^[a-f0-9]{40}$/.test(sha||''))||base===head)throw Error('Missing exact base/head SHA');
    for(const sha of [base,head])execFileSync('git',['cat-file','-e',sha+'^{commit}'],{stdio:'ignore'});
    const raw=execFileSync('git',['diff','--name-status','-z','--no-renames',base,head,'--'],{encoding:'utf8',maxBuffer:4*1024*1024});
    const fields=raw.split('\0');if(fields.pop()!==''||fields.length%2)throw Error('Incomplete changed path list');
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
