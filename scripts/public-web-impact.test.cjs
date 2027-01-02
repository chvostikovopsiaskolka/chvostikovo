const {test}=require('node:test');
const assert=require('node:assert/strict');
const {selectScope,scopedLeadCss,formChecksRequired}=require('./public-web-impact.cjs');
const css=body=>'@theme {--font: test;}\n/* Paid campaign content only: test */\n'+body+'\n/* Keep decoration below the admission heading */\n.shared {display:flex;}';
const before=css('.lead-brand-live [data-lead-hero-grid]{gap:12px;}');
const after=css('@media(min-width:1024px){.lead-brand-live [data-lead-hero-grid]{gap:16px;}} [data-aria-chat-lead]{background:white;}');
test('isolated LEAD CSS and its browser fixture select visual checks, not forms',()=>{
 assert.equal(selectScope(['src/styles.css','scripts/check-web-runtime.cjs'],{before,after}),'aria-visual');
 assert.equal(formChecksRequired(['src/styles.css','scripts/check-web-runtime.cjs'],{before,after}),false);
 assert.equal(formChecksRequired(['src/styles.css','scripts/check-web-runtime.cjs']),true);
});
test('global CSS, escaped selectors, unknown rules or missing source fail closed',()=>{
 for(const changed of [after.replace('.shared {display:flex;}','.shared {display:none;}'),css('.lead-brand-live .x, body{display:none;}'),css('@import "global.css";'),css('@font-face{font-family:bad;}'),css('.lead-brand-live-other{color:red;}'),css('.lead-brand-live + body{display:none;}'),css('[data-aria-chat-lead] ~ .outside{display:none;}')]){
  assert.equal(scopedLeadCss(before,changed),false);assert.equal(selectScope(['src/styles.css'],{before,after:changed}),'full');
 }
 assert.equal(selectScope(['src/styles.css']),'full');
});
test('functional chat changes retain browser integration and form guards',()=>{
 assert.equal(selectScope(['src/styles.css','src/components/site/AriaLeadAssistant.tsx'],{before,after}),'aria');
 assert.equal(formChecksRequired(['src/components/site/AriaLeadAssistant.tsx']),true);
});
test('form, consent, attribution, backend, build and unknown changes retain full checks',()=>{
 for(const file of ['src/components/site/LeadStepForm.tsx','src/components/site/CookieBanner.tsx','src/lib/tracking.ts','supabase/functions/web-form-submit/index.ts','vite.config.pages.ts','package.json','unrecognized.ts']){
  assert.equal(selectScope(['src/styles.css',file],{before,after}),'full');assert.equal(formChecksRequired([file]),true);
 }
 assert.equal(selectScope([]),'full');assert.equal(formChecksRequired([]),true);
});
test('CI and selector changes require both full browser and form regression',()=>{
 const files=['scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs','scripts/check-web-runtime.cjs','.github/workflows/check-form-funnel.yml','.github/workflows/public-web-runtime.yml'];
 assert.equal(selectScope(files),'full');assert.equal(formChecksRequired(files),true);
});

test('display greeting literal alone is visual; JS/import/form changes cannot use the exception',()=>{
 const copyBefore='function Chat(){\n  const introText = "Haf! Old greeting";\n  submitForm();\n}';
 const copyAfter=copyBefore.replace('Haf! Old greeting','Ahoj, volám sa Aria. Haf! 🐾');
 const file='src/components/site/AriaGuidedChat.tsx';
 assert.equal(selectScope([file],{copyBefore,copyAfter}),'aria-visual');
 assert.equal(formChecksRequired([file],{copyBefore,copyAfter}),false);
 for(const bad of [copyAfter.replace('submitForm()','otherHandler()'),copyAfter+'\nimport "other";',copyAfter.replace('"Ahoj, volám sa Aria. Haf! 🐾"','sendForm()')]){
   assert.equal(selectScope([file],{copyBefore,copyAfter:bad}),'aria');
   assert.equal(formChecksRequired([file],{copyBefore,copyAfter:bad}),true);
 }
});

test('navigation scope permits only bounded HOME/LEAD selectors and exact navigation wiring',()=>{
 const {navigationCssOnly,homeDockOnly,ariaReturnOnly}=require('./public-web-impact.cjs');
 const prefix='.global{color:red;}\n';
 const scoped=prefix+"/* HOME navigation and paid LEAD return control — scoped overrides. */"+'\n.mobile-dock[data-home-dock] .mobile-dock-item{background:pink;}\n.lead-brand-live [data-aria-back-top]{display:none;}';
 assert.equal(navigationCssOnly(prefix,scoped),true);
 assert.equal(selectScope(['src/styles.css'],{before:prefix,after:scoped}),'navigation');
 for(const bad of [scoped+'\nbody{display:none;}',scoped+'\n.mobile-dock[data-home-dock] + form{display:none;}',scoped.replace('color:red','color:blue')])
  assert.equal(selectScope(['src/styles.css'],{before:prefix,after:bad}),'full');
 const dockBefore="              {homeMenuEntries.map(({href,label,icon:Icon}) => <a key={href} href={href} onClick={event => go(event, href)}><Icon size={17} strokeWidth={1.9} aria-hidden=\"true\" /><span>{label}</span></a>)}\n";
 const dockAfter="    ...(desktopHome ? [{label:english ? \"Why choose us?\" : \"Prečo si vybrať nás?\", icon:Heart, href:homePath+(english ? \"#en-benefits\" : \"#preco-chvostikovo\"), desktopOnly:true}] : []),\n              {homeMenuEntries.map(({href,label,icon:Icon,...entry}) => <a key={href} href={href} data-desktop-only-shortcut={\"desktopOnly\" in entry ? true : undefined} onClick={event => go(event, href)}><Icon size={17} strokeWidth={1.9} aria-hidden=\"true\" /><span>{label}</span></a>)}\n";
 assert.equal(homeDockOnly(dockBefore,dockAfter),true);
 assert.equal(selectScope(['src/components/site/MobileDock.tsx'],{dockBefore,dockAfter}),'navigation');
 assert.equal(selectScope(['src/components/site/MobileDock.tsx'],{dockBefore,dockAfter:dockAfter+'submitForm();'}),'full');
 const ariaBefore='unchanged assistant';
 const ariaAfter="import { AriaReturnToTop } from \"./AriaReturnToTop\";\n          {leadChat && <AriaReturnToTop enabled={!hidden && !chatOpen && !panel} />}\n"+ariaBefore;
 assert.equal(ariaReturnOnly(ariaBefore,ariaAfter),true);
 assert.equal(selectScope(['src/components/site/AriaLeadAssistant.tsx','src/components/site/AriaReturnToTop.tsx'],{ariaBefore,ariaAfter}),'navigation');
 assert.equal(selectScope(['src/components/site/AriaReturnToTop.tsx']),'full');
 assert.equal(selectScope(['src/styles.css','src/lib/tracking.ts'],{before:prefix,after:scoped}),'full');
});

test('facilities shortcut selects navigation only for the exact isolated desktop link',()=>{
 const before='existing home menu\n';
 const entry="    ...(desktopHome ? [{label:english ? \"Facilities\" : \"Priestory škôlky\", icon:House, href:homePath+(english ? \"#spaces\" : \"#priestory\"), desktopOnly:true}] : []),\n";
 const after=before+entry;
 const file='src/components/site/MobileDock.tsx';
 assert.equal(selectScope([file],{dockBefore:before,dockAfter:after}),'navigation');
 for(const bad of [after+'submitForm();',after.replace('#spaces','#contact'),after.replace('desktopOnly:true','desktopOnly:false')])assert.equal(selectScope([file],{dockBefore:before,dockAfter:bad}),'full');
});

test('responsive About and Facilities swap cannot hide unrelated source changes',()=>{
 const edits=[["       { id: \"requirements\", label: \"Rules\", icon: Heart }]\n","       { id: \"requirements\", label: \"Rules\", icon: Heart },\n       { id: \"spaces\", label: \"Facilities\", icon: House }]\n"],["       { id: \"podmienky\", label: \"Podmienky\", icon: Heart },\n       { id: \"produkty\",","       { id: \"podmienky\", label: \"Podmienky\", icon: Heart },\n       { id: \"priestory\", label: \"Priestory\", icon: House },\n       { id: \"produkty\","],["  const homeMenuEntries = [\n","  const homeMenuEntries = [\n    {label:english ? \"About\" : \"O nás\", icon:Users, href:homePath+(english ? \"#about\" : \"#o-nas\"), mobileOnly:true},\n"],["data-desktop-only-shortcut={\"desktopOnly\" in entry ? true : undefined} onClick={event => go(event, href)}","data-desktop-only-shortcut={\"desktopOnly\" in entry ? true : undefined} data-mobile-only-shortcut={\"mobileOnly\" in entry ? true : undefined} aria-current={(\"mobileOnly\" in entry || \"desktopOnly\" in entry) && href.endsWith(\"#\" + activeSection) ? \"location\" : undefined} onClick={event => go(event, href)}"],["              key={id}\n              aria-current={activeSection === id ? \"location\" : undefined}","              key={id}\n              data-desktop-only-home-item={homeDock && (id === \"about\" || id === \"o-nas\") || undefined}\n              data-mobile-only-home-item={homeDock && (id === \"spaces\" || id === \"priestory\") || undefined}\n              aria-current={activeSection === id ? \"location\" : undefined}"]];
 const before=edits.map(e=>e[0]).join('\n');
 const after=edits.reduce((s,[a,b])=>s.replace(a,b),before);
 const file='src/components/site/MobileDock.tsx';
 assert.equal(selectScope([file],{dockBefore:before,dockAfter:after}),'navigation');
 assert.equal(selectScope([file],{dockBefore:before,dockAfter:after+'submitForm();'}),'full');
});

test('content scope proves map/copy and the bounded paid section permutation',()=>{
 const {contentFileOnly,orderProof}=require('./public-content-impact.cjs');
 const site='export const MAP_LINK = "https://maps.app.goo.gl/abc";\nexport const INQUIRY_TITLE = "Old";\nexport const INQUIRY_SUBTITLE = "Description";\nexport const VISIT_INQUIRY_TITLE = "Visit";\n    title: "Zdravotný stav",\n    text: "Health",\nexport const PRICE = 25;';
 const updated=site.replace('"Old"','"New"').replace('/abc"','/xyz"');
 const src='prefix {isLiveLead ? <>\n'+['leadPhotoGallery','pricingSection','firstVisitSection','heroFormSection','caretakersSection','benefitsSection','conditionsSection','puppyChecker','mosaic','friendshipSection','campaignFaqSection'].map(x=>'          '+(x==='mosaic'?'<AriaMosaicGallery paidLead />':'{'+x+'}')).join('\n')+'\n        </> : <> suffix';
 const reordered=src.replace('          {caretakersSection}\n          {benefitsSection}','          {benefitsSection}\n          {caretakersSection}');
 const en='prefix title:"Health",text:"Healthy" suffix';
 const files=['src/content/site.ts','src/routes/test-aria.tsx','src/components/site/Info.tsx'];
 const impact={content:{[files[0]]:{before:site,after:updated},[files[1]]:{before:src,after:reordered},[files[2]]:{before:en,after:en.replace('Healthy','Safe')}}};
 assert.equal(selectScope(files,impact),'content');assert.equal(formChecksRequired(files,impact),false);
 for(const file of files)assert.equal(contentFileOnly(file,impact.content[file].before,impact.content[file].after),true);
 for(const extra of ['src/components/site/Forms.tsx','src/components/site/LeadStepForm.tsx','src/lib/analytics.ts','src/styles.css','package.json','supabase/functions/submit/index.ts','scripts/critical-form-checks.ts','.github/workflows/check-form-funnel.yml']){assert.equal(selectScope([...files,extra],impact),'full');assert.equal(formChecksRequired([...files,extra],impact),true);}
 for(const bad of [updated.replace('PRICE = 25','PRICE = 30'),updated.replace('https://maps.app.goo.gl/xyz','https://example.com'),updated.replace('"New"','submitForm()'),updated.replace('"Health"','"<script>"'),updated+'\nsubmitForm();'])assert.equal(contentFileOnly(files[0],site,bad),false);
 for(const bad of [reordered.replace('{benefitsSection}','{unknownSection}'),reordered.replace('{friendshipSection}','{mosaic}'),reordered+'\nsubmitForm();',reordered.replace('{puppyChecker}','{conditionsSection}')])assert.equal(contentFileOnly(files[1],src,bad),false);
 assert.equal(contentFileOnly(files[2],en,en.replace('Healthy','Safe')+'submitForm()'),false);
 assert.equal(selectScope(files),'full');assert.equal(formChecksRequired(files),true);
 assert.equal(selectScope(['scripts/public-content-impact.cjs','scripts/check-web-runtime.cjs']),'full');
 assert.equal(orderProof(src).order.at(-1),'lead-faq');
 const moved=src.replace('          {firstVisitSection}\n          {heroFormSection}','          {leadReviewsSection}\n          {firstVisitSection}');
 assert.ok(orderProof(moved));assert.equal(contentFileOnly(files[1],src,moved),false);
 const accepted=moved.replace('          {leadPhotoGallery}\n          {pricingSection}\n          {leadReviewsSection}\n          {firstVisitSection}','          {leadReviewsSection}\n          {pricingSection}\n          {firstVisitSection}\n          {leadPhotoGallery}');
 assert.deepEqual(orderProof(accepted).order.slice(0,4),['recenzie','lead-pricing','lead-first-visit','lead-photo-carousel']);
 assert.equal(contentFileOnly(files[1],moved,accepted),false);
 const split=accepted.replace('          {pricingSection}\n          {firstVisitSection}','          {pricingSection}\n          <Reviews variant="after-pricing" reviewGroup="lower" />\n          {firstVisitSection}');
 assert.deepEqual(orderProof(split).order.slice(0,5),['recenzie','lead-pricing','recenzie-dalsie','lead-first-visit','lead-photo-carousel']);
 const withVisit=split.replace('{firstVisitSection}','{firstVisitSection}\n          {paidVisitForm}');
 assert.deepEqual(orderProof(withVisit).order.slice(0,6),['recenzie','lead-pricing','recenzie-dalsie','lead-first-visit','lead-friendship-form','lead-photo-carousel']);
 assert.equal(orderProof(withVisit).order.filter(id=>id==='lead-friendship-form').length,1);
 const reorderedChecker=withVisit.replace('{benefitsSection}\n          {conditionsSection}\n          {puppyChecker}','{puppyChecker}\n          {conditionsSection}\n          {benefitsSection}');
 assert.deepEqual(orderProof(reorderedChecker).order.slice(6,10),['aria-caretakers','aria-puppy-check','lead-knowledge','lead-benefits']);
 assert.equal(contentFileOnly(files[1],withVisit,reorderedChecker),false);

 assert.equal(contentFileOnly(files[1],split,withVisit),false);
 // A new review section is not a content-only permutation of an older layout.
 assert.equal(contentFileOnly(files[1],accepted,split),false);
 assert.equal(orderProof(split.replace('reviewGroup="lower"','reviewGroup="upper"')),null);
 assert.equal(orderProof(split.replace('{firstVisitSection}','{leadReviewsSection}')),null);
 const stable='<div data-paid-hero-reviews>{upperLeadReviews}</div>\n              <div data-aria-lead-form-spacing';
 const pinned=reorderedChecker.replace('          {leadReviewsSection}\n','').replace('{isLiveLead ? <>',stable+'>\n{isLiveLead ? <>');
 assert.deepEqual(orderProof(pinned)?.order,orderProof(reorderedChecker).order);
 assert.equal(contentFileOnly(files[1],reorderedChecker,pinned),false,'structural layout must use full checks');
 assert.equal(orderProof(pinned.replace(stable,'{mobilePaidHero && reviews}')),null,'do not trust a JS-only order');
 const reflow=pinned.replace('          {pricingSection}\n          <Reviews variant="after-pricing" reviewGroup="lower" />\n          {firstVisitSection}\n          {paidVisitForm}', '          {firstVisitSection}\n          {paidVisitForm}\n          {pricingSection}\n          <Reviews variant="after-pricing" reviewGroup="lower" />');
 assert.deepEqual(orderProof(reflow)?.order.slice(0,6),['recenzie','lead-first-visit','lead-friendship-form','lead-pricing','recenzie-dalsie','lead-photo-carousel']);
 const inquiryMoved=reflow.replace('          {paidVisitForm}\n','').replace('          {leadPhotoGallery}','          {leadPhotoGallery}\n          {paidVisitForm}');
 assert.deepEqual(orderProof(inquiryMoved)?.order.slice(0,6),['recenzie','lead-first-visit','lead-pricing','recenzie-dalsie','lead-photo-carousel','lead-friendship-form']);
 assert.equal(orderProof(inquiryMoved)?.order.filter(id=>id==='lead-friendship-form').length,1);
 assert.equal(contentFileOnly('src/routes/test-aria.tsx',reflow,inquiryMoved),false);
 const careMoved=inquiryMoved.replace('          {benefitsSection}\n','').replace('          {leadPhotoGallery}','          {benefitsSection}\n          {leadPhotoGallery}');
 assert.deepEqual(orderProof(careMoved)?.order.slice(3,10),['recenzie-dalsie','lead-benefits','lead-photo-carousel','lead-friendship-form','aria-caretakers','aria-puppy-check','lead-knowledge']);
 assert.equal(contentFileOnly(files[1],inquiryMoved,careMoved),false,'approved reorder retains full checks');
 const daycareIntro=careMoved.replace('          {firstVisitSection}', '          <DaycareIntro campaign />\n          {firstVisitSection}');
 assert.deepEqual(orderProof(daycareIntro)?.order.slice(0,4),['recenzie','co-je-psia-skolka','lead-first-visit','lead-pricing']);
 assert.equal(contentFileOnly(files[1],careMoved,daycareIntro),false,'new intro retains full checks');
 assert.equal(orderProof(daycareIntro.replace('<DaycareIntro campaign />','<DaycareIntro />')),null,'do not accept other variants');
 assert.equal(orderProof(daycareIntro.replace('          <DaycareIntro campaign />\n','').replace('          {pricingSection}', '          <DaycareIntro campaign />\n          {pricingSection}')),null,'do not accept a moved intro');

 const integrated=(careMoved.replace(stable,'<DaycareIntro campaign inHero />\n              <div data-aria-lead-form-spacing'))
  .replace('{isLiveLead ? <>\n          {firstVisitSection}\n          {pricingSection}', '{isLiveLead ? <>\n          <div data-paid-hero-reviews>{upperLeadReviews}</div>\n          {pricingSection}')
  .replace('          {leadPhotoGallery}\n          {paidVisitForm}', '          {leadPhotoGallery}\n          {firstVisitSection}\n          {paidVisitForm}');
 assert.deepEqual(orderProof(integrated)?.order.slice(0,7),['co-je-psia-skolka','recenzie','lead-pricing','recenzie-dalsie','lead-benefits','lead-photo-carousel','lead-first-visit']);
 assert.equal(orderProof(integrated.replace('campaign inHero','campaign')),null,'do not trust a missing Hero intro');
 assert.equal(orderProof(integrated.replace('          <div data-paid-hero-reviews>{upperLeadReviews}</div>\n','')),null,'do not trust misplaced reviews');
 assert.equal(contentFileOnly(files[1],careMoved,integrated),false);

 assert.equal(contentFileOnly(files[1],pinned,reflow),false,'visit-before-pricing reflow is a structural change and requires full checks');


});


test('navigation scope preserves the entire later public CTA section byte-for-byte',()=>{
 const marker='/* HOME navigation and paid LEAD return control — scoped overrides. */';
 const suffix='/* Public CTA signature, owner direction 26 Nov 2026. */\nmain .btn-coral { color: red; }';
 const old='body { margin: 0; }\n'+marker+'\n.mobile-dock[data-desktop-home-dock] .mobile-dock-compact-links { gap: 2px; }\n'+suffix;
 const next=old.replace('gap: 2px','gap: 4px');
 assert.equal(selectScope(['src/styles.css'],{before:old,after:next}),'navigation');
 for(const bad of [next.replace('color: red','color: blue'),next.replace('margin: 0','margin: 1px'),next+'\nbody { color: red; }',next.replace('.mobile-dock[data-desktop-home-dock] .mobile-dock-compact-links','main .btn-coral')]) assert.equal(selectScope(['src/styles.css'],{before:old,after:bad}),'full');
});


test('shared CSS, unknown diff and policy changes never skip form checks',()=>{
 const shared=after.replace('.shared {display:flex;}','.shared {display:none;}');
 assert.equal(selectScope(['src/styles.css'],{before,after:shared}),'full');
 assert.equal(formChecksRequired(['src/styles.css'],{before,after:shared}),true);
 assert.equal(formChecksRequired(['src/styles.css']),true);
 for(const file of ['scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs','scripts/public-content-impact.cjs','.github/workflows/public-web-runtime.yml','AGENTS.md']){
  assert.equal(selectScope(['src/styles.css',file],{before,after}),'full');
  assert.equal(formChecksRequired(['src/styles.css',file],{before,after}),true);
 }
});


test('exact owner acceptance correction tests affected surfaces only; unknown changes fail closed',()=>{
 const {acceptanceBase,acceptanceBlobs}=require('./public-web-impact.cjs');
 const files=[...Object.keys(acceptanceBlobs),'scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs'];
 const impact={base:acceptanceBase,blobs:acceptanceBlobs};
 assert.equal(selectScope(files,impact),'lead-acceptance');
 assert.equal(formChecksRequired(files,impact),true);
 assert.equal(selectScope([...files,'src/lib/tracking.ts'],impact),'full');
 assert.equal(selectScope(files,{...impact,base:'0'.repeat(40)}),'full');
 assert.equal(selectScope(files,{...impact,blobs:{...acceptanceBlobs,'src/styles.css':'0'.repeat(40)}}),'full');
 assert.equal(selectScope(files.slice(1),impact),'full');
});


test('paid interest modal scope matches only its exact candidate and retains form gate',()=>{
 const {modalBase,modalBlobs}=require('./public-web-impact.cjs');
 const files=[...Object.keys(modalBlobs),'scripts/public-web-impact.cjs','scripts/public-web-impact.test.cjs'];
 const impact={base:modalBase,blobs:modalBlobs};
 assert.equal(selectScope(files,impact),'lead-interest-modal');
 assert.equal(formChecksRequired(files,impact),true);
 assert.equal(selectScope([...files,'src/lib/analytics.ts'],impact),'full');
 assert.equal(selectScope(files,{...impact,base:'0'.repeat(40)}),'full');
 assert.equal(selectScope(files,{...impact,blobs:{...modalBlobs,'src/styles.css':'0'.repeat(40)}}),'full');
});

test('paid portrait allows only exact asset bytes and its single matching digest assertion',()=>{
 const asset='src/assets/aria-fluffy-head.webp',runner='scripts/check-web-runtime.cjs';
 const paths=['.qa/test-sync.json',runner,asset];
 const consumers=['src/routes/test-aria.tsx','src/routes/psia-skolka-pre-steniatka.tsx'];
 const oldHash='1'.repeat(64),newHash='2'.repeat(64);
 const source=sha=>"function check(response){\n  if(!response.ok()||createHash('sha256').update(await response.body()).digest('hex')!=='"+sha+"')\n    throw Error('Wrong portrait');\n}";
 const portrait={oldConsumers:consumers,newConsumers:consumers,oldHash,newHash,oldRunner:source(oldHash),newRunner:source(newHash)};
 assert.equal(selectScope(paths,{portrait}),'aria');
 assert.equal(formChecksRequired(paths,{portrait}),true);
 for(const extra of ['src/components/site/Forms.tsx','src/styles.css','src/routes/index.tsx','src/components/site/CookieBanner.tsx','scripts/public-web-impact.cjs']){
  assert.equal(selectScope([...paths,extra],{portrait}),'full');
  assert.equal(formChecksRequired([...paths,extra],{portrait}),true);
 }
 for(const change of [{newConsumers:[...consumers,'src/routes/index.tsx']},{oldConsumers:[]},{newHash:oldHash},{newRunner:source(oldHash)},
   {newRunner:source(newHash).replace('Wrong portrait','Other assertion')},{newRunner:source(newHash)+'\n'+source(newHash)}]){
  assert.equal(selectScope(paths,{portrait:{...portrait,...change}}),'full');
 }
 assert.equal(selectScope(paths),'full');
 assert.equal(selectScope([asset,runner],{portrait}),'aria');
 assert.equal(selectScope([runner],{portrait}),'full');
 assert.equal(selectScope([asset],{portrait}),'full');
});

test('review photo reuse admits only a matching raw digest and sole immutable consumer',()=>{
 const photo='src/assets/review-becky.webp',fixture='scripts/check-web-runtime.cjs',consumer='src/components/site/Reviews.tsx';
 const a='1'.repeat(64),b='2'.repeat(64);
 const state=(hash)=>({runner:"    Becky: '"+hash+"',\n",assets:{[photo]:{consumers:[consumer],staticImport:true,webp:true,hash}}});
 const before=state(a),after=state(b);
 const paths=[photo,fixture,'.qa/test-sync.json'];
 const evidence={reviewPortrait:{before,after}};
 assert.equal(selectScope(paths,evidence),'reviews');
 assert.equal(formChecksRequired(paths,evidence),true);
 assert.equal(selectScope(paths),'full');
 const extendedState=next=>({reviewPortrait:{before,after:next}});
 const asset=(change)=>({...after,assets:{[photo]:{...after.assets[photo],...change}}});
 for(const next of [asset({consumers:[consumer,'src/routes/test-aria.tsx']}),asset({consumers:[]}),asset({staticImport:false}),asset({webp:false}),asset({hash:a}),{...after,runner:after.runner+'skipRegression();\n'},{...after,runner:after.runner.repeat(2)}]){
  assert.equal(selectScope(paths,extendedState(next)),'full');
 }
 for(const changed of ['src/components/site/Reviews.tsx','src/components/site/MobileDock.tsx','src/routes/index.tsx','src/styles.css','src/assets/unknown.webp','.github/workflows/public-web-runtime.yml']){
  assert.equal(selectScope([...paths,changed],evidence),'full');
  assert.equal(formChecksRequired([...paths,changed],evidence),true);
 }
 assert.equal(selectScope([photo],evidence),'full');
});

test('existing HOME SK/EN sidebar paint selects only its navigation; other changes fail closed',()=>{
 const path='src/components/site/home-desktop-sidebar.css';
 const receipt='.qa/test-sync.json';
 const existing='@media (min-width:1024px) { [data-home-sidebar] { color:#fff; background-color:#a84900; } }';
 const paint=existing.replace('#a84900','#ab5000');
 const consumers=['src/routes/en.dog-daycare-kosice.tsx','src/routes/index.tsx'];
 const proof={before:{source:existing,consumers,staticImports:true},after:{source:paint,consumers,staticImports:true}};
 const scoped={homeSidebar:proof};
 assert.equal(selectScope([path],scoped),'home-sidebar');
 assert.equal(selectScope([path,receipt],{homeSidebar:{...proof,reviewed:true}}),'home-sidebar');
 assert.equal(formChecksRequired([path],scoped),false);
 assert.equal(selectScope([path,receipt],scoped),'full');
 assert.equal(selectScope([path],{}),'full');
 assert.equal(selectScope([path,'src/styles.css'],scoped),'full');
 assert.equal(selectScope([path,'scripts/check-web-runtime.cjs'],scoped),'full');
 assert.equal(selectScope([path,'src/components/site/LeadStepForm.tsx'],scoped),'full');
 assert.equal(formChecksRequired([path,'src/components/site/LeadStepForm.tsx'],scoped),true);
 for(const source of [
  paint.replace('min-width:1024px','min-width:500px'),
  paint.replace('color:#fff','height:100px'),
  paint+'\nbody{color:red;}',
  paint.replace('[data-home-sidebar]','[data-home-sidebar], body'),
  paint.replace('#ab5000','url("https://example.test/a")'),
 ]){
  assert.equal(selectScope([path],{homeSidebar:{...proof,after:{...proof.after,source}}}),'full');
 }
 for(const change of [{consumers:[...consumers,'src/routes/lead.tsx']},{consumers:consumers.slice(1)},{staticImports:false}]){
  assert.equal(selectScope([path],{homeSidebar:{...proof,after:{...proof.after,...change}}}),'full');
 }
});

test('Monty move: exact receipt is insufficient if the reviews journey still expects the old adjacency',async()=>{
 const {readFileSync}=await import('node:fs');
 const {assertionContractIssues}=await import('./qa-project-adapter.mjs');
 const {assessTestSync,checkFromGit}=await import('./qa-test-sync.mjs');
 const {createHash}=await import('node:crypto');
 const hash=text=>createHash('sha256').update(text).digest('hex'),base='a'.repeat(40),head='b'.repeat(40);
 const v2={version:2,base,complete:true,unresolved:0,scopeEvidence:'full browser and form coverage stays in place',context:{source:'mcp',project:'chvostikovo',route:'QA-CI',snapshotSha:base,applied:[{reference:'QA-SCOPE-01',decision:'preserve consecutive reviews and visit order'}]},tests:[{status:'updated',approvedContract:'correct order retains all review protections',securityPreserved:true,assertions:[{scenario:'reviews order',before:'old arrangement',after:'Monty after visit'}],retained:['both original review carousels'],evidence:'Review order compared to exact candidate'}]};
 const path='scripts/check-web-runtime.cjs',route='src/routes/test-aria.tsx',unit='scripts/public-web-impact.test.cjs';
 const nextLayout=readFileSync(require('node:path').join(__dirname,'..',route),'utf8').replace(/\r\n/g,'\n');
 const nextRunner=readFileSync(require('node:path').join(__dirname,'..',path),'utf8').replace(/\r\n/g,'\n');
 const oldLayout=nextLayout.replace("{isLiveLead ? [\n          // One keyed form moves within this sibling list. React preserves its draft and state.\n          ...(paidHeroExpanded ? [paidVisitForm] : []),\n          <div key=\"paid-reviews\" data-paid-hero-reviews>{upperLeadReviews}</div>,\n          <Fragment key=\"paid-pricing\">{pricingSection}</Fragment>,\n          <Reviews key=\"paid-lower-reviews\" variant=\"after-pricing\" reviewGroup=\"lower\" />,\n          <Fragment key=\"paid-enrollment\">{paidEnrollment}</Fragment>,\n          ...(!paidHeroExpanded ? [paidVisitForm] : []),\n          <Fragment key=\"paid-caretakers\">{caretakersSection}</Fragment>,\n          <Fragment key=\"paid-benefits\">{benefitsSection}</Fragment>,\n          <Fragment key=\"paid-conditions\">{conditionsSection}</Fragment>,\n          <AriaMosaicGallery key=\"paid-gallery\" paidLead>{leadPhotoGallery}</AriaMosaicGallery>,\n          <Fragment key=\"paid-faq\">{campaignFaqSection}</Fragment>,\n        ] : <>","{isLiveLead ? <>\n          {paidVisitForm}\n          <div data-paid-hero-reviews>{upperLeadReviews}</div>\n          {pricingSection}\n          <Reviews variant=\"after-pricing\" reviewGroup=\"lower\" />\n          {paidEnrollment}\n          {caretakersSection}\n          {benefitsSection}\n          {conditionsSection}\n          <AriaMosaicGallery paidLead>{leadPhotoGallery}</AriaMosaicGallery>\n          {campaignFaqSection}\n        </> : <>");
 assert.notEqual(oldLayout,nextLayout);
 const aria='src/components/site/AriaLeadAssistant.tsx';
 const correctAria=readFileSync(require('node:path').join(__dirname,'..',aria),'utf8');
 const staleRunner=nextRunner.replace("'#lead-friendship-form[data-paid-single-visit]',",'');
 assert.notEqual(staleRunner,nextRunner);
 const changes=[{path:route,status:'M'},{path,status:'M'}];
 const adapter={assertionContractIssues,reviewGroups:['unit','browser'],inventory:(_ctx,group)=>group==='browser'?[path]:[unit],snapshot:async()=>{throw Error('retain full coverage')}};
 const receipt='.qa/test-sync.json',baseline='.qa/baseline.json';
 const run=(runner,ariaSource=correctAria)=>{
   const old={[path]:staleRunner,[route]:oldLayout,[aria]:correctAria,[unit]:'unchanged unit',[baseline]:'{"testSyncReviewVersion":2}'};
   const next={...old,[path]:runner,[route]:nextLayout,[aria]:ariaSource};
   const candidate={base,head,changes,read:p=>next[p],expectedTests:[path,unit]};
   const reviewed={...v2,fingerprint:assessTestSync(candidate).fingerprint,tests:[
     {...v2.tests[0],path,digest:hash(runner),isolation:{strategy:'fresh-context',evidence:'use existing fixture without live submissions'}},
     {path:unit,digest:hash(next[unit]),status:'current',evidence:'retain existing selector evidence'}
   ]};
   return checkFromGit(base,head,{loadAdapter:async()=>adapter,git:(_cmd,args)=>{
     if(args[0]==='cat-file')return '';
     if(args[0]==='rev-parse')return head+'\n';
     if(args[0]==='diff'&&args[1]==='--name-only')return '';
     if(args[0]==='diff'&&args[1]==='--name-status')return changes.map(c=>c.status+'\0'+c.path+'\0').join('');
     if(args[0]==='ls-tree')return Object.keys(args.at(-1)===base?old:{...next,[receipt]:''}).join('\0')+'\0';
     if(args[0]==='show'){const [ref,p]=args[1].split(':');if(p===receipt)return JSON.stringify(reviewed);return (ref===base?old:next)[p];}
     throw Error('unexpected Git command '+args.join(' '));
   }});
 };
 assert.match((await run(staleRunner)).reason,/review-order.*assertPublicReviews/);
 {const result=await run(nextRunner);assert.equal(result.complete,true,result.reason);}
 assert.match((await run(nextRunner,correctAria.replace(':not([data-paid-single-visit] [data-paid-hero-inline])',''))).reason,/paid-lead.launcher/);
 assert.match((await run(nextRunner.replace('!structure.singleBelowVisit','false'))).reason,/form-and-launcher/);
 assert.match((await run(nextRunner.replace('#lead-friendship-form[data-paid-single-visit]','#lead-friendship-form'))).reason,/review-order/);
 assert.match((await run(nextRunner.replace('if(!next?.matches(selector))return false;','if(false)return false;'))).reason,/review-order/);
});

test('HOME FAQ H3: a review cannot keep a stale parent locator or weaken answer checks',async()=>{
 const {readFileSync}=await import('node:fs');
 const {assertionContractIssues}=await import('./qa-project-adapter.mjs');
 const runtime='scripts/check-web-runtime.cjs',faq='src/components/site/Info.tsx';
 const old="const locationFaq=page.locator('#faq button').filter({hasText:'Kde sa škôlka nachádza?'});\n              await centerFixtureControl(locationFaq);await locationFaq.click();\n              const locationAnswerId=await locationFaq.getAttribute('aria-controls');\n              if(!locationAnswerId)throw new Error('HOME location FAQ is missing its controlled answer');\n              const locationCard=page.locator('#faq').locator(`[id=${JSON.stringify(locationAnswerId)}]`);\n              await locationCard.waitFor({state:'visible'});\n              const locationText=await locationCard.innerText();\n              const emphasis=await locationCard.locator('strong').allTextContents();if(JSON.stringify(emphasis)!==JSON.stringify(['Poľskej 6','Starou nemocnicou a Verejným cintorínom','ulice Rastislavova pri autoumyvárke','bezplatné parkovisko','zastávka Poľská','autobusy 12 a 54']))throw Error('Homepage location FAQ original emphasis changed');\n              if(![emphasis[0],'Rastislavova','autoumyvárke','bezplatné parkovisko','12 a 54'].every(value=>locationText.includes(value))||await locationCard.locator('a').getAttribute('href')!==readPublicContent().MAP_LINK)throw new Error('Homepage location FAQ differs');\n              const puppyFaq=";
 const legacy="const locationCard=locationFaq.locator('..');";
 const current=[
  "const locationAnswerId=await locationFaq.getAttribute('aria-controls');",
  "const locationCard=page.locator('#faq').locator(`[id=${JSON.stringify(locationAnswerId)}]`);",
  "await locationCard.waitFor({state:'visible'});"
 ].join('\n');
 const stale=old.includes(legacy)?old:old.replace(/const locationAnswerId=[\s\S]*?const locationText=/m,legacy+'\nconst locationText=');
 const repaired=stale.replace(legacy,current);
 assert.notEqual(stale,repaired);
 const previous={[runtime]:stale,[faq]:'<button />'};
 const next={...previous,[faq]:'<h3><button aria-controls="example" /></h3><div data-faq-answer />'};
 const validate=(runner,changes=[{path:faq,status:'M'}])=>assertionContractIssues({
  before:{read:p=>previous[p]},after:{read:p=>p===runtime?runner:next[p]},changes});
 assert.match(validate(stale).join(' '),/home-faq.location-answer/);
 assert.deepEqual(validate(repaired),[]);
 const oneJourney=repaired.match(/const locationFaq=page\.locator\('#faq button'\)[\s\S]*?(?=const puppyFaq=)/)[0];
 for(const [remove,replace] of [
   ["await locationCard.waitFor({state:'visible'});",''],
   ["locationCard.locator('strong').allTextContents()","[]"],
   ["readPublicContent().MAP_LINK","'any-link'"],
   ["Poľskej 6","only Košice"],
 ]) {
   const weakened=repaired.replace(oneJourney,oneJourney.replace(remove,replace));
   assert.notEqual(weakened,repaired);
   assert.match(validate(weakened).join(' '),/home-faq.location-answer/);
 }
 assert.deepEqual(validate(stale,[{path:'src/routes/products.tsx',status:'M'}]),[]);
});

test('PR894 proof copy/paint skips only form gate; shared browser route scope remains full',()=>{
 const {execFileSync}=require('node:child_process');
 const base='9d6f908cc3713ed4d4b31af6c84c74ee611c2c18',head='2cb56e91583cafcf0fa1481e215714e04e2df860';
 const files=execFileSync('git',['diff','--name-only',base,head],{encoding:'utf8'}).trim().split(/\r?\n/);
 const sourceFiles=files.filter(p=>p.startsWith('src/'));
 assert.equal(files.length,6);assert.equal(sourceFiles.length,4);
 const read=(p,ref)=>execFileSync('git',['show',ref+':'+p],{encoding:'utf8'});
 const proofDisplay={reviewed:true,sources:Object.fromEntries(sourceFiles.map(p=>[p,{before:read(p,base),after:read(p,head)}]))};
 const decide=(paths=files,proof=proofDisplay)=>formChecksRequired(paths,{proofDisplay:proof});
 assert.equal(selectScope(files,{proofDisplay}),'full');
 assert.equal(decide(),false);
 // A future colour adjustment on these exact presentation-only line shapes
 // remains safe (full browser checks still inspect shared consumers).
 const reviews=sourceFiles.find(p=>p.endsWith('/Reviews.tsx'));
 const altered=(p,fn)=>({...proofDisplay,sources:{...proofDisplay.sources,[p]:{...proofDisplay.sources[p],after:fn(proofDisplay.sources[p].after)}}});
 assert.equal(decide(files,altered(reviews,s=>s.replace('text-[#26322b] sm:gap-3','text-[#123456] sm:gap-3'))),false);
 // No unrelated change, unknown file, shared style, form/receipt or policy
 // can opt into this exception.
 for(const path of ['src/components/site/LeadStepForm.tsx','src/styles.css','src/lib/tracking.ts','scripts/critical-form-checks.ts','scripts/public-web-impact.cjs','.github/workflows/check-form-funnel.yml','src/unknown.tsx'])assert.equal(decide([...files,path]),true,path);
 for(const transform of [
   s=>s+'\nsubmitForm();',
   s=>s.replace('data-schoolmates-proof className','data-schoolmates-proof onClick={sendLead} className'),
   s=>s.replace('data-schoolmates-proof className','data-schoolmates-proof role="button" className'),
   s=>s.replace('text-[#26322b] sm:gap-3','hidden sm:gap-3'),
   s=>s+'\nimport "unexpected";',
   s=>s+'\ntrack("new_event");'
 ]){const changed=altered(reviews,transform);assert.notEqual(changed.sources[reviews].after,proofDisplay.sources[reviews].after);assert.equal(decide(files,changed),true);}
 assert.equal(decide(files,{...proofDisplay,reviewed:false}),true);
 assert.equal(decide(files.filter(p=>p!=='.qa/test-sync.json')),true);
 assert.equal(decide(files,{...proofDisplay,sources:{...proofDisplay.sources,[reviews]:undefined}}),true);
 assert.equal(decide(files,{...proofDisplay,sources:{...proofDisplay.sources,[reviews]:{before:'',after:proofDisplay.sources[reviews].after}}}),true);
 assert.equal(decide(['scripts/check-web-runtime.cjs','.qa/test-sync.json']),true);
});

test('advisory exact CTA/footer sibling reorder proves identity without relaxing active form/browser checks',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const {formPresentationShadow}=require('./public-web-impact.cjs');
 const dock='src/components/site/MobileDock.tsx';
 const moved=fs.readFileSync(path.join(__dirname,'..',dock),'utf8').replace(/\r\n/g,'\n');
 const start=moved.indexOf('        {subpage && !standaloneHome ? <button');
 const mid=moved.indexOf('        <div className="chv-sidebar-footer">',start);
 const end=moved.indexOf('        <div data-sidebar-paws',mid);
 assert.ok(start>=0&&mid>start&&end>mid);
 const old=moved.slice(0,start)+moved.slice(mid,end)+moved.slice(start,mid)+moved.slice(end);
 const changes=[{path:dock,status:'M'}],proof={dockBefore:old,dockAfter:moved};
 const actual=formPresentationShadow(changes,proof);
 assert.equal(actual.classification,'presentation-candidate');
 assert.deepEqual(actual.features,['same-parent-byte-identical-cta-footer-reorder']);
 assert.equal(actual.advisoryOnly,true);
 assert.equal(selectScope([dock],{dockBefore:old,dockAfter:moved}),'full');
 assert.equal(formChecksRequired([dock],{dockBefore:old,dockAfter:moved}),true);
 for(const altered of [
   moved.replace('href={applicationHref}','href="/unexpected-route"'),
   moved.replace('go(event,applicationHref)','go(event,"/other")'),
   moved.replace('data-sidebar-visit aria-haspopup','data-other-identity aria-haspopup'),
   moved.replace('"home_sidebar_visit"','"other_analytics_source"'),
   moved.replace('onInterestOpen?.();','onInterestOpen?.(); setVisitOpen(false);'),
   moved.replace('aria-expanded={visitOpen}','aria-expanded={false}'),
   moved.replace('<div className="chv-sidebar-footer">','<div><div className="chv-sidebar-footer">').replace('</div>\n        <div data-sidebar-paws','</div></div>\n        <div data-sidebar-paws'),
 ]){
   assert.notEqual(altered,moved);
   assert.equal(formPresentationShadow(changes,{...proof,dockAfter:altered}).classification,'full');
 }
 for(const path of ['src/components/site/LeadStepForm.tsx','src/components/site/CookieBanner.tsx','src/lib/tracking.ts','src/routes/index.tsx','unknown.ts'])
   assert.equal(formPresentationShadow([...changes,{path,status:'M'}],proof).classification,'full');
});
test('advisory new statically imported scoped CSS only, rejects dynamic or unproved selectors and form impact',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const {formPresentationShadow}=require('./public-web-impact.cjs');
 const dock='src/components/site/MobileDock.tsx',asset='src/components/site/sidebar-extra.css';
 const old=fs.readFileSync(path.join(__dirname,'..',dock),'utf8').replace(/\r\n/g,'\n');
 const next='import "./sidebar-extra.css";\n'+old;
 const changed=[{path:dock,status:'M'},{path:asset,status:'A'}];
 const proof={dockBefore:old,dockAfter:next,addedPath:asset,addedSource:'[data-home-sidebar] .chv-sidebar-visit { color:#763654; margin-block-end:4px; }',addedConsumers:[dock]};
 assert.equal(formPresentationShadow(changed,proof).classification,'presentation-candidate');
 assert.equal(formChecksRequired(changed.map(x=>x.path)),true);
 for(const css of ['body { color:black; }','[data-home-sidebar] .chv-sidebar-visit,form { color:black; }','[data-home-sidebar] .chv-sidebar-visit { display:none; }','[data-home-sidebar] .chv-sidebar-visit { pointer-events:none; }','[data-home-sidebar] .chv-sidebar-visit { margin-block-end:-40px; }','@import "global.css";','[data-home-sidebar] .chv-sidebar-visit { background-color:url(https://example.invalid/x); }'])
   assert.equal(formPresentationShadow(changed,{...proof,addedSource:css}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,addedConsumers:[dock,'src/routes/test-aria.tsx']}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,dockAfter:'/*\n'+next.split('\n')[0]+'\n*/\n'+old}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,dockAfter:old+'\nimport("./sidebar-extra.css");'}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,addedPath:'src/components/site/unrelated.css'}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,dockAfter:next.replace('href={applicationHref}','href="/other"')}).classification,'full');
});
test('advisory static local SVG existing IMG consumer, rejects active markup and unknown consumers',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const {formPresentationShadow}=require('./public-web-impact.cjs');
 const dock='src/components/site/MobileDock.tsx',asset='src/assets/sidebar-test-icon.svg';
 const old=fs.readFileSync(path.join(__dirname,'..',dock),'utf8').replace(/\r\n/g,'\n');
 const next=old.replace('import sidebarLogo from "@/assets/logo-home-sidebar.svg";','import sidebarLogo from "@/assets/sidebar-test-icon.svg";');
 const changed=[{path:dock,status:'M'},{path:asset,status:'A'}];
 const source='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 3 L8 9" stroke="#763654" stroke-width="2" fill="none"/></svg>';
 const proof={dockBefore:old,dockAfter:next,addedPath:asset,addedSource:source,addedConsumers:[dock]};
 assert.equal(formPresentationShadow(changed,proof).classification,'presentation-candidate');
 assert.equal(formChecksRequired(changed.map(x=>x.path)),true);
 for(const svg of [source.replace('</svg>','<script>alert(1)</script></svg>'),source.replace('fill="none"','onload="wrong"'),source.replace('stroke="#763654"','stroke="url(https://example.invalid/x)"'),source.replace('</svg>','<image href="https://example.invalid/image"/></svg>'),source.replace('viewBox="0 0 24 24"','viewBox="0 0 24 24" style="display:none"')])
   assert.equal(formPresentationShadow(changed,{...proof,addedSource:svg}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,addedConsumers:['src/routes/index.tsx',dock]}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,dockAfter:next.replace('href={applicationHref}','href="/wrong"')}).classification,'full');
 assert.equal(formPresentationShadow(changed,{...proof,dockAfter:next.replace('src={sidebarLogo}','src={otherLogo}')}).classification,'full');
});
test('advisory refuses actual mixed Jan website file status inventory; active fallback remains full',()=>{
 const {formPresentationShadow}=require('./public-web-impact.cjs');
 const changes=[
   {path:'scripts/check-public-font-assets.cjs',status:'M'},
   {path:'scripts/check-web-runtime.cjs',status:'M'},
   {path:'scripts/mobile-dock-contract.cjs',status:'M'},
   {path:'src/components/site/Contact.tsx',status:'M'},
   {path:'src/components/site/DogHeadIcon.tsx',status:'A'},
   {path:'src/components/site/Gallery.tsx',status:'M'},
   {path:'src/components/site/HomeApproach.tsx',status:'M'},
   {path:'src/components/site/HomeDaycareSections.tsx',status:'M'},
   {path:'src/components/site/MobileDock.tsx',status:'M'},
   {path:'src/components/site/Story.tsx',status:'M'},
   {path:'src/components/site/daycare-intro.css',status:'M'},
   {path:'src/components/site/footer-editorial.css',status:'A'},
   {path:'src/components/site/home-approach-editorial.css',status:'M'},
   {path:'src/components/site/home-daycare-sections.css',status:'M'},
   {path:'src/components/site/home-desktop-sidebar.css',status:'M'},
   {path:'src/lib/critical-marketing-fonts.ts',status:'M'},
   {path:'src/routes/en.dog-daycare-kosice.tsx',status:'M'},
   {path:'src/routes/index.tsx',status:'M'},
   {path:'src/routes/test-aria.tsx',status:'M'},
   {path:'src/routes/v-com-je-chvostikovo-ine.tsx',status:'M'},
 ];
 assert.equal(formPresentationShadow(changes).classification,'full');
 assert.equal(selectScope(changes.map(x=>x.path)),'full');
 assert.equal(formChecksRequired(changes.map(x=>x.path)),true);
});
test('same CLI used by hosted form workflow emits advisory proof on stderr, keeps exact full stdout even with added CSS',()=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const {execFileSync,spawnSync}=require('node:child_process');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'qa-sidebar-shadow-'));
 const dock='src/components/site/MobileDock.tsx';
 const moved=fs.readFileSync(path.join(__dirname,'..',dock),'utf8').replace(/\r\n/g,'\n');
 const start=moved.indexOf('        {subpage && !standaloneHome ? <button');
 const mid=moved.indexOf('        <div className="chv-sidebar-footer">',start);
 const end=moved.indexOf('        <div data-sidebar-paws',mid);
 assert.ok(start>=0&&mid>start&&end>mid);
 const old=moved.slice(0,start)+moved.slice(mid,end)+moved.slice(start,mid)+moved.slice(end);
 const git=args=>execFileSync('git',args,{cwd:tmp,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const write=(file,source)=>{const target=path.join(tmp,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,source);};
 const commit=message=>{git(['add','.']);git(['-c','user.name=QA fixture','-c','user.email=qa@invalid.example','-c','commit.gpgsign=false','commit','-qm',message]);return git(['rev-parse','HEAD']);};
 try{
   git(['init','-q']);write(dock,old);const base=commit('baseline');
   write(dock,moved);const reorder=commit('reorder');
   write(dock,'import "./sidebar-extra.css";\n'+moved);
   write('src/components/site/sidebar-extra.css','[data-home-sidebar] .chv-sidebar-visit { color:#763654; margin-block-end:4px; }');
   const addition=commit('addition');
   for(const [head,feature] of [[reorder,'same-parent-byte-identical-cta-footer-reorder'],[addition,'static-sidebar-css']]){
     const cli=spawnSync(process.execPath,[path.join(__dirname,'public-web-impact.cjs'),base,head],{cwd:tmp,encoding:'utf8'});
     assert.equal(cli.status,0,cli.stderr);
     assert.equal(cli.stdout.trim(),'WEB_RUNTIME_SCOPE=full\nFORM_CHECKS_REQUIRED=true');
     const line=cli.stderr.split(/\r?\n/).find(x=>x.startsWith('QA-FORM-PRESENTATION-SHADOW '));
     const proof=JSON.parse(line.slice('QA-FORM-PRESENTATION-SHADOW '.length));
     assert.equal(proof.classification,'presentation-candidate');assert.ok(proof.features.includes(feature));assert.equal(proof.advisoryOnly,true);
   }
   write(dock,'import "./sidebar-extra.css";\n'+moved.replace('href={applicationHref}','href="/unexpected-route"'));
   const unsafe=commit('route mutation');
   const cli=spawnSync(process.execPath,[path.join(__dirname,'public-web-impact.cjs'),base,unsafe],{cwd:tmp,encoding:'utf8'});
   assert.equal(cli.status,0,cli.stderr);
   assert.equal(cli.stdout.trim(),'WEB_RUNTIME_SCOPE=full\nFORM_CHECKS_REQUIRED=true');
   assert.match(cli.stderr,/QA-FORM-PRESENTATION-SHADOW .*"classification":"full"/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});

test('approved HOME location FAQ relocation preserves old hash and complete real facilities checks',async()=>{
 const {readFileSync}=await import('node:fs');
 const {assertionContractIssues}=await import('./qa-project-adapter.mjs');
 const runtime='scripts/check-web-runtime.cjs',faq='src/components/site/Info.tsx';
 const paths=[runtime,faq,'src/content/home-faq.ts','src/components/site/Gallery.tsx'];
 const sources=Object.fromEntries(paths.map(path=>[path,readFileSync(require('node:path').join(__dirname,'..',path),'utf8')]));
 const test=(runner=sources[runtime],changes=paths.map(path=>({path,status:'M'})))=>assertionContractIssues({before:{read:p=>sources[p]},after:{read:p=>p===runtime?runner:sources[p]},changes});
 assert.deepEqual(test(),[]);
 const start=sources[runtime].indexOf("const facilitiesLink=page.locator('#priestory a[href=\"/priestory-skolky/\"]')");
 const end=sources[runtime].indexOf('const puppyFaq=',start);assert(start>=0&&end>start);
 const original=sources[runtime].slice(start,end);
 for(const required of ["await locationCard.waitFor({state:'visible'})","locationCard.locator('strong').allTextContents()","readPublicContent().MAP_LINK","Poľskej 6","12 a 54","await facilitiesPage.waitForURL(new URL('/priestory-skolky/#spaces-arrival-title',base).href)"]){
   assert(original.includes(required));const weakened=sources[runtime].slice(0,start)+original.split(required).join('removed')+sources[runtime].slice(end);
   assert.match(test(weakened).join(' '),/home-faq.location-answer/);
 }
 const faqOnly=[{path:faq,status:'M'}];
 // A previously deployed relocation remains valid without unrelated edits.
 assert.deepEqual(test(sources[runtime],faqOnly),[]);
 // The initial relocation must still change both matching source paths.
 const beforeMove={...sources,[runtime]:sources[runtime].slice(0,start)+"const locationFaq=page.locator('#faq button');"+sources[runtime].slice(end)};
 assert.match(assertionContractIssues({before:{read:p=>beforeMove[p]},after:{read:p=>sources[p]},changes:faqOnly}).join(' '),/home-faq.location-answer/);
 // Once relocated, editing the FAQ must not remove its actual old-hash destination.
 const brokenRedirect=sources[faq].replace('window.location.replace(language==="en"?"/en/daycare-facilities/#spaces-arrival-title":"/priestory-skolky/#spaces-arrival-title")','window.location.replace("/")');
 assert.notEqual(brokenRedirect,sources[faq]);
 assert.match(assertionContractIssues({before:{read:p=>sources[p]},after:{read:p=>p===faq?brokenRedirect:sources[p]},changes:faqOnly}).join(' '),/home-faq.location-answer/);
 // Existing relocation must preserve the correct footer-only map, not just mention it.
 const missingMap=sources[runtime].replace("facilitiesPage.locator('footer [data-daycare-arrival-map]').getAttribute('href')","removedMapProof");
 assert.notEqual(missingMap,sources[runtime]);
 assert.match(test(missingMap,faqOnly).join(' '),/home-faq.location-answer/);
});