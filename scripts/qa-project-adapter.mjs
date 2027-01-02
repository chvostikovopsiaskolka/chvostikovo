// QA-SCOPE-01 v2: inventory mirrors this project's existing runner, no component names.
import impact from './public-content-impact.cjs';
import {createSourceAdapter} from './qa-source-graph.mjs';
export const {approvedScopeVersion,scopeAccepted,reviewGroups,inventory,snapshot,selectedCommand,fullCommand}=createSourceAdapter({groups:{unit:/^scripts\/(?:public-web-impact\.test|mobile-dock-contract|form-recovery-checks)\.cjs$/,browser:/^scripts\/(?:check-web-runtime|public-form-turnstile-browser-check|public-form-turnstile-live-readonly)\.cjs$/},runner:["node","--test"],fallback:{"unit":["node","--test","scripts/public-web-impact.test.cjs","scripts/mobile-dock-contract.cjs"]}});

// Compare the runtime contract with the *candidate* layout, not the receipt text.
// The normal browser and form suites still run; this performs no scope narrowing.
const paidRoute='src/routes/test-aria.tsx';
const runtime='scripts/check-web-runtime.cjs';
const ariaPath='src/components/site/AriaLeadAssistant.tsx';
const runnerJourney=(source,name)=>source.match(new RegExp('^async function '+name+String.raw`\([^\n]*\) \{[\s\S]*?(?=^async function |(?![\s\S]))`,'m'))?.[0]??'';
const faqSource='src/components/site/Info.tsx';
const faqCheck=(source='')=>source.match(/const locationFaq=page\.locator\('#faq button'\)[\s\S]*?(?=const puppyFaq=)/)?.[0]??'';
function faqAssertionIssues({before,after,changes}) {
  if(!changes.some(c=>[faqSource,runtime].includes(c.path)))return [];
  const previous=faqCheck(before.read(runtime)),candidate=faqCheck(after.read(runtime));
  const source=after.read(faqSource)??'';
  if(!source.includes('data-faq-answer')||!source.includes('aria-controls')||!/\<h3\b[^>]*\>\s*<button/.test(source))return [];
  if(!changes.some(c=>c.path===faqSource)&&candidate===previous)return [];
  // The approved #12 relocation keeps the actual location assertions, but now
  // follows the real HOME link and former hash to the standalone facilities page.
  const movedPaths=['src/content/home-faq.ts','src/components/site/Gallery.tsx'];
  if(!candidate&&(!previous||movedPaths.every(path=>changes.some(c=>c.path===path)))){
    const faq=after.read(movedPaths[0])??'',gallery=after.read(movedPaths[1])??'',runner=after.read(runtime)??'';
    const move=runner.match(/const facilitiesLink=page\.locator\('#priestory a\[href="\/priestory-skolky\/"\]'\)[\s\S]*?(?=const puppyFaq=)/)?.[0]??'';
    const required=["facilitiesLink.count()!==1","await facilitiesPage.goto(new URL(await facilitiesLink.getAttribute('href'),base).href)","facilitiesPage.locator('[data-spaces-arrival]')","await locationCard.waitFor({state:'visible'})","locationCard.innerText()","locationCard.locator('strong').allTextContents()","readPublicContent().MAP_LINK","bezplatné parkovisko","Poľskej 6","12 a 54","await facilitiesPage.waitForURL(new URL('/priestory-skolky/#spaces-arrival-title',base).href)","await facilitiesPage.goto(new URL('/#faq-home-12',base).href)"];
    if(faq.includes('HOME_FAQ_FACILITIES_ID = 12')&&source.includes('window.location.replace(language==="en"?"/en/daycare-facilities/#spaces-arrival-title":"/priestory-skolky/#spaces-arrival-title")')&&gallery.includes('data-spaces-arrival aria-labelledby="spaces-arrival-title"')&&required.every(part=>move.includes(part))&&(move.includes("locationCard.locator('a').getAttribute('href')")||(move.includes("locationCard.locator('a').count()!==0")&&move.includes("facilitiesPage.locator('footer [data-daycare-arrival-map]').getAttribute('href')"))))return [];
  }
  const controls=candidate.match(/const (\w+)=await locationFaq\.getAttribute\('aria-controls'\)/)?.[1];
  const scoped=controls&&candidate.includes("const locationCard=page.locator('#faq').locator(`[id=${JSON.stringify("+controls+")}]`)");
  const visibility=candidate.includes("await locationCard.waitFor({state:'visible'})");
  const existingProof=['locationCard.innerText()',"locationCard.locator('strong').allTextContents()", "locationCard.locator('a').getAttribute('href')", "readPublicContent().MAP_LINK","bezplatné parkovisko","Poľskej 6","12 a 54"].every(part=>candidate.includes(part));
  const stale=/locationFaq\.locator\(\s*['"]\.\.['"]\s*\)/.test(candidate);
  return scoped&&visibility&&existingProof&&!stale?[]:[
    'home-faq.location-answer (Chromium + WebKit): the immediate parent is an H3, not the answer. Follow aria-controls and retain visible content, bold emphasis, parking, transit and map assertions.'
  ];
}
export function assertionContractIssues({before,after,changes}) {
  const faq=faqAssertionIssues({before,after,changes});
  if(faq.length)return faq;
  if(!changes.some(c=>[paidRoute,runtime,ariaPath].includes(c.path)))return [];
  const readReview=source=>runnerJourney(source,'assertPublicReviews');
  const oldLayout=before.read(paidRoute);
  const nextLayout=after.read(paidRoute);
  const oldRunner=before.read(runtime),nextRunner=after.read(runtime);
  const review=readReview(nextRunner);
  const watchedRunners=['assertPublicReviews','assertCampaignContentFlow','assertPaidEnquiryPresentation'];
  if(oldLayout===nextLayout&&watchedRunners.every(name=>runnerJourney(oldRunner,name)===runnerJourney(nextRunner,name))&&!changes.some(c=>c.path===ariaPath))return [];
  const next=impact.orderProof(nextLayout);
  if(!next)return ['paid-lead.section-order: candidate layout is not recognized; update and test its explicit browser contract'];
  const start=next.order.indexOf('recenzie-dalsie');
  const orderFromPricing=next.order.slice(start+1);
  if(start<0||!orderFromPricing.includes('lead-first-visit')||!next.order.includes('co-je-psia-skolka'))
    return ['paid-lead.section-order: existing consecutive review journey is missing'];
  const ordered=review && /return \[((?:'#[^'\n]+'(?:,\s*)?)+)\]\.every\(selector=>\{\s*if\(!next\?\.matches\(selector\)\)return false;\s*next=next\.nextElementSibling;\s*return true;\s*\}\)/.exec(review);
  const readIds=ordered?[...ordered[1].matchAll(/'#([\w-]+)(?:\[[^']*\])?'/g)].map(m=>m[1]):[];
  const requiredAnchors={'lead-first-visit':'#lead-first-visit[data-paid-enrollment]','lead-friendship-form':'#lead-friendship-form[data-paid-single-visit]'};
  const weakened=!ordered||orderFromPricing.some(id=>requiredAnchors[id]&&!ordered[1].includes("'"+requiredAnchors[id]+"'"));
  if(weakened||readIds.join('|')!==orderFromPricing.join('|'))
    return ['paid-lead.review-order (assertPublicReviews; Chromium + WebKit): expected '+orderFromPricing.join(' → ')+'; found '+(readIds.join(' → ')||'no consecutive assertion')];
  if(orderFromPricing[0]==='lead-first-visit'&&orderFromPricing[1]==='lead-friendship-form'){
    const journey=runnerJourney(after.read(runtime),'assertCampaignContentFlow');
    const enquiry=runnerJourney(after.read(runtime),'assertPaidEnquiryPresentation');
    if(!journey.includes("?.nextElementSibling?.id==='lead-friendship-form'")||
       !journey.includes('!structure.singleBelowVisit')||
       !journey.includes('[data-aria-mobile-minimized]:not([data-aria-launcher-suppressed])')||
       !enquiry.includes("?.nextElementSibling?.contains(section)"))
      return ['paid-lead.form-and-launcher (assertCampaignContentFlow + assertPaidEnquiryPresentation; Chromium + WebKit): keep the new form placement and compact Aria assertions'];
    const aria=after.read('src/components/site/AriaLeadAssistant.tsx');
    if(!aria.includes('[data-paid-hero-inline]:not([data-paid-single-visit] [data-paid-hero-inline])'))
      return ['paid-lead.launcher: a detached visit form must not extend the Hero'];
  }
  if(next.relocatable){
    const open=runnerJourney(nextRunner,'openPaidHeroEnquiry');
    const journey=runnerJourney(nextRunner,'assertCampaignContentFlow');
    if(!['[data-paid-hero-relocated]','hero?.nextElementSibling','aria-expanded','main [data-lead-step-form]'].every(part=>open.includes(part))||
       !['[data-paid-hero-form-close]','mountedForm.evaluate','Closing Hero enquiry must retain','Reopening Hero enquiry must retain'].every(part=>journey.includes(part)))
      return ['paid-lead.form-relocation: retain the click, exact single mounted form, close focus and draft proof in Chromium and WebKit'];
  }
  return [];
}
