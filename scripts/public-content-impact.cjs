// QA-SCOPE-01: presentation-only proof by exact before/after comparison.
// Unknown source, code, price, handler, tracking or form changes fail closed.
const fs=require('node:fs');
const path=require('node:path');
const CONTENT_PATHS=new Set(['src/content/site.ts','src/routes/test-aria.tsx','src/components/site/Info.tsx']);
const literal=/^export const (MAP_LINK|INQUIRY_TITLE|INQUIRY_SUBTITLE|VISIT_INQUIRY_TITLE) = ("[^"\\\r\n]*");$/gm;
const healthRow=/(    title: "Zdravotný stav",\n    text: )("[^"\\\r\n]*")(,)/g;
const enHealth=/(title:"Health",text:)("[^"\\\r\n]*")/g;
const plain=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[<>\u0000-\u001f]/.test(value);
function safeMap(value){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&((u.hostname==='maps.app.goo.gl'&&/^\/[A-Za-z0-9]+$/.test(u.pathname))||(u.hostname==='www.google.com'&&u.pathname.startsWith('/maps/')));}catch{return false;}
}
function siteProof(source){
  if(typeof source!=='string')return null;
  const values={};let ok=true,healthCount=0;
  const normalized=source.replace(literal,(_,key,raw)=>{
    const value=JSON.parse(raw);
    if(Object.hasOwn(values,key)||!plain(value,350)||(key==='MAP_LINK'&&!safeMap(value)))ok=false;
    values[key]=value;return 'export const '+key+' = "<display>";';
  }).replace(healthRow,(_,prefix,raw,suffix)=>{
    healthCount++;values.health=JSON.parse(raw);if(!plain(values.health,1200))ok=false;
    return prefix+'"<health>"'+suffix;
  });
  return ok&&Object.keys(values).length===5&&healthCount===1?{normalized,values}:null;
}
const legacyFirst=['leadPhotoGallery','pricingSection','firstVisitSection','heroFormSection'];
const currentFirst=['leadPhotoGallery','pricingSection','leadReviewsSection','firstVisitSection'];
const acceptedFirst=['leadReviewsSection','pricingSection','firstVisitSection','leadPhotoGallery'];
const splitFirst=['leadReviewsSection','pricingSection','lowerReviewsSection','firstVisitSection','leadPhotoGallery'];
const pinnedCampaignFunnel=['pricingSection','lowerReviewsSection','benefitsSection','leadPhotoGallery','firstVisitSection','paidVisitForm'];
const pinnedCareBeforeGallery=['firstVisitSection','pricingSection','lowerReviewsSection','benefitsSection','leadPhotoGallery','paidVisitForm'];
const pinnedInquiryAfterGallery=['firstVisitSection','pricingSection','lowerReviewsSection','leadPhotoGallery','paidVisitForm'];
const pinnedVisitBeforePricing=['firstVisitSection','paidVisitForm','pricingSection','lowerReviewsSection','leadPhotoGallery'];
const pinnedVisitFirst=['pricingSection','lowerReviewsSection','firstVisitSection','paidVisitForm','leadPhotoGallery'];
const visitFirst=['leadReviewsSection','pricingSection','lowerReviewsSection','firstVisitSection','paidVisitForm','leadPhotoGallery'];
const movable=['caretakersSection','benefitsSection','conditionsSection','puppyChecker','mosaic','friendshipSection','campaignFaqSection'];
const ids={daycareIntro:'co-je-psia-skolka',paidVisitForm:'lead-friendship-form',leadPhotoGallery:'lead-photo-carousel',pricingSection:'lead-pricing',firstVisitSection:'lead-first-visit',heroFormSection:'aria-hero-form',leadReviewsSection:'recenzie',lowerReviewsSection:'recenzie-dalsie',caretakersSection:'aria-caretakers',benefitsSection:'lead-benefits',conditionsSection:'lead-knowledge',puppyChecker:'aria-puppy-check',mosaic:'aria-mosaic',friendshipSection:'lead-friendship-form',campaignFaqSection:'lead-faq'};
function orderProof(source){
  if(typeof source!=='string')return null;
  const relocatedTail="{isLiveLead ? [\n          // One keyed form moves within this sibling list. React preserves its draft and state.\n          ...(paidHeroExpanded ? [paidVisitForm] : []),\n          <div key=\"paid-reviews\" data-paid-hero-reviews>{upperLeadReviews}</div>,\n          <Fragment key=\"paid-pricing\">{pricingSection}</Fragment>,\n          <Reviews key=\"paid-lower-reviews\" variant=\"after-pricing\" reviewGroup=\"lower\" />,\n          <Fragment key=\"paid-enrollment\">{paidEnrollment}</Fragment>,\n          ...(!paidHeroExpanded ? [paidVisitForm] : []),\n          <Fragment key=\"paid-caretakers\">{caretakersSection}</Fragment>,\n          <Fragment key=\"paid-benefits\">{benefitsSection}</Fragment>,\n          <Fragment key=\"paid-conditions\">{conditionsSection}</Fragment>,\n          <AriaMosaicGallery key=\"paid-gallery\" paidLead>{leadPhotoGallery}</AriaMosaicGallery>,\n          <Fragment key=\"paid-faq\">{campaignFaqSection}</Fragment>,\n        ] : <>";
  if(source.split(relocatedTail).length===2&&source.includes('<DaycareIntro campaign inHero />')&&source.includes('const paidVisitForm = <div key="paid-visit"')&&source.includes('data-paid-hero-relocated={paidHeroExpanded || undefined}')) {
    return {normalized:source,order:['co-je-psia-skolka','recenzie','lead-pricing','recenzie-dalsie','lead-first-visit','lead-friendship-form','aria-caretakers','lead-benefits','lead-knowledge','aria-mosaic','lead-faq'],relocatable:true};
  }
  const stableHero='<div data-paid-hero-reviews>{upperLeadReviews}</div>\n              <div data-aria-lead-form-spacing';
  const shortTail='{isLiveLead ? <>\n          <div data-paid-hero-reviews>{upperLeadReviews}</div>\n          {pricingSection}\n          <Reviews variant="after-pricing" reviewGroup="lower" />\n          {paidEnrollment}\n          {caretakersSection}\n          {benefitsSection}\n          {conditionsSection}\n          <AriaMosaicGallery paidLead>{leadPhotoGallery}</AriaMosaicGallery>\n          {campaignFaqSection}\n          {paidVisitForm}\n        </> : <>';
  const revealedTail=shortTail.replace("          {paidVisitForm}\n","").replace('          <div data-paid-hero-reviews>','          {paidVisitForm}\n          <div data-paid-hero-reviews>');
  const visitTail=shortTail.replace("          {paidVisitForm}\n","").replace("          {paidEnrollment}\n","          {paidEnrollment}\n          {paidVisitForm}\n");
  if(source.split(visitTail).length===2&&source.includes('<DaycareIntro campaign inHero />')) {
    return {normalized:source,order:['co-je-psia-skolka','recenzie','lead-pricing','recenzie-dalsie','lead-first-visit','lead-friendship-form','aria-caretakers','lead-benefits','lead-knowledge','aria-mosaic','lead-faq']};
  }
  if(source.split(revealedTail).length===2&&source.includes('<DaycareIntro campaign inHero />')) {
    return {normalized:source,order:['co-je-psia-skolka','lead-friendship-form','recenzie','lead-pricing','recenzie-dalsie','lead-first-visit','aria-caretakers','lead-benefits','lead-knowledge','aria-mosaic','lead-faq']};
  }
  if(source.split(shortTail).length===2&&source.includes('<DaycareIntro campaign inHero />')) {
    // This structural release must never match a prior content-only proof.
    return {normalized:source,order:['co-je-psia-skolka','recenzie','lead-pricing','recenzie-dalsie','lead-first-visit','aria-caretakers','lead-benefits','lead-knowledge','aria-mosaic','lead-faq','lead-friendship-form']};
  }
  const integratedHeroMarker='<DaycareIntro campaign inHero />\n              <div data-aria-lead-form-spacing';
  const integratedTail='{isLiveLead ? <>\n          <div data-paid-hero-reviews>{upperLeadReviews}</div>\n          {pricingSection}';
  const integrated=source.split(integratedHeroMarker).length===2&&source.split(integratedTail).length===2;
  const pinned=integrated||source.split(stableHero).length===2;
  const introMarker='{isLiveLead ? <>\n          <DaycareIntro campaign />\n          {firstVisitSection}';
  const funnelMarker='{isLiveLead ? <>\n          <DaycareIntro campaign />\n          {pricingSection}';
  const start=(pinned?[integratedTail,funnelMarker,introMarker,'{isLiveLead ? <>\n          {firstVisitSection}','{isLiveLead ? <>\n          {pricingSection}']:['{isLiveLead ? <>\n          {leadReviewsSection}','{isLiveLead ? <>\n          {leadPhotoGallery}']).find(marker=>source.includes(marker));if(!start)return null;
  const end='\n        </> : <>';
  const a=source.indexOf(start),b=source.indexOf(end,a);
  if(a<0||b<a||source.indexOf(start,a+1)>=0)return null;
  const lines=source.slice(a+start.indexOf('\n')+1,b).split('\n');
  const intro=start===introMarker||start===funnelMarker;
  if(intro||integrated)lines.shift();
  const order=lines.map(line=>line==='          <AriaMosaicGallery paidLead />'?'mosaic':line==='          <Reviews variant="after-pricing" reviewGroup="lower" />'?'lowerReviewsSection':/^ {10}\{([A-Za-z]+)\}$/.exec(line)?.[1]);
  const first=(pinned?[pinnedCampaignFunnel,pinnedCareBeforeGallery,pinnedInquiryAfterGallery,pinnedVisitBeforePricing,pinnedVisitFirst]:[visitFirst,splitFirst,acceptedFirst,currentFirst,legacyFirst]).find(candidate=>order.slice(0,candidate.length).join('|')===candidate.join('|'));if(!first)return null;
  if(intro&&first!==pinnedCareBeforeGallery&&first!==pinnedCampaignFunnel)return null;
  const tail=order.slice(first.length);
  const careBeforeGallery=(first===pinnedCareBeforeGallery||first===pinnedCampaignFunnel)&&tail.join('|')==='caretakersSection|puppyChecker|conditionsSection|mosaic|friendshipSection|campaignFaqSection';
  const expectedTail=(first===pinnedCareBeforeGallery||first===pinnedCampaignFunnel)?movable.filter(key=>key!=='benefitsSection'):movable;
  const finalLayout=careBeforeGallery||((first===visitFirst||first===pinnedVisitFirst||first===pinnedVisitBeforePricing||first===pinnedInquiryAfterGallery)&&tail.join('|')==='caretakersSection|puppyChecker|conditionsSection|benefitsSection|mosaic|friendshipSection|campaignFaqSection');
  const legacyLayout=tail.indexOf('puppyChecker')===tail.indexOf('conditionsSection')+1&&tail.indexOf('benefitsSection')<tail.indexOf('mosaic');
  if(tail.length!==expectedTail.length||new Set(tail).size!==expectedTail.length||!expectedTail.every(key=>tail.includes(key))||tail.at(-1)!=='campaignFaqSection'||(!finalLayout&&!legacyLayout))return null;
  return {normalized:source.slice(0,a)+'<known paid lead section order:'+first.join('|')+(careBeforeGallery?'|care-before-gallery':finalLayout?'|checker-after-about':'')+(integrated?'|daycare-explanation-in-hero':intro?'|daycare-intro-before-first-visit':'')+'>'+source.slice(b),order:(integrated?['daycareIntro','leadReviewsSection',...order]:pinned?['leadReviewsSection',...(intro?['daycareIntro']:[]),...order]:order).filter(key=>(first!==visitFirst&&first!==pinnedVisitFirst&&first!==pinnedVisitBeforePricing&&first!==pinnedInquiryAfterGallery&&first!==pinnedCareBeforeGallery&&first!==pinnedCampaignFunnel)||key!=='friendshipSection').map(key=>ids[key])};
}
function englishHealthProof(source){
  if(typeof source!=='string')return null;
  let count=0,value;
  const normalized=source.replace(enHealth,(_,prefix,raw)=>{count++;value=JSON.parse(raw);return prefix+'"<English health copy>"';});
  return count===1&&plain(value,1200)?{normalized,value}:null;
}
function contentFileOnly(file,before,after){
  const proof=file==='src/content/site.ts'?siteProof:file==='src/routes/test-aria.tsx'?orderProof:file==='src/components/site/Info.tsx'?englishHealthProof:null;
  if(!proof||before===after)return false;
  const a=proof(before),b=proof(after);return !!a&&!!b&&a.normalized===b.normalized;
}
function publicContentOnly(files,impact,tooling){
  const sources=files.filter(file=>CONTENT_PATHS.has(file));
  return sources.length>0&&files.every(file=>CONTENT_PATHS.has(file)||tooling.has(file))&&sources.every(file=>{
    const pair=impact?.content?.[file];return !!pair&&contentFileOnly(file,pair.before,pair.after);
  });
}
function readPublicContent(){
  const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const site=siteProof(read('src/content/site.ts')),order=orderProof(read('src/routes/test-aria.tsx')),en=englishHealthProof(read('src/components/site/Info.tsx'));
  if(!site||!order||!en)throw Error('Public content contract changed; update the explicit fixture before release');
  return {...site.values,order:order.order,englishHealth:en.value};
}
module.exports={CONTENT_PATHS,publicContentOnly,contentFileOnly,siteProof,orderProof,englishHealthProof,readPublicContent};
