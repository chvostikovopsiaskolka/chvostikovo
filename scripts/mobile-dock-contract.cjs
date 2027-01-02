/** Static release guard: run before review. Browser/device E2E is a separate gate. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const read = (path) => fs.readFileSync(path, "utf8").replace(/\r\n/g, "\n");

const dock = read("src/components/site/MobileDock.tsx");
const header = read("src/components/site/Header.tsx");
const english = read("src/routes/en.dog-daycare-kosice.tsx");
const css = read("src/styles.css");
const hero = read("src/components/site/Hero.tsx");
const form = read("src/components/site/FormDialog.tsx");
const forms = read("src/components/site/Forms.tsx");

for (const value of ["Produkty", "Podmienky", "Cenník", "O nás", "Prihláška", "Menu"]) {
  assert(dock.includes(value), "Missing dock item " + value);
}
// The main SK order and route-local landing sequences are intentionally distinct.
const mainDock = dock.slice(dock.indexOf('    : [{ id: "top", label: "Domov"'), dock.indexOf("// Return arrow: hide while moving down; show on upward scroll or after stopping."));
assert(mainDock.includes('{ id: "top", label: "Domov"') && mainDock.includes('id: "o-nas"'), "Main dock retains Home and About");
assert(mainDock.indexOf('id: "top"') < mainDock.indexOf('id: "cennik"') && mainDock.indexOf('id: "cennik"') < mainDock.indexOf('id: "podmienky"') && mainDock.indexOf('id: "podmienky"') < mainDock.indexOf('id: "priestory"') && mainDock.indexOf('id: "priestory"') < mainDock.indexOf('id: "produkty"'), "Main dock order");
assert(dock.includes('{!homeDock && <button') && dock.includes('const eligible = !homeDock'), "Return arrow stays on other landing pages only");
assert(dock.includes('className="one-row-menu-application" onClick={application}') && header.includes('<MobileDock desktopHome standaloneHome={standaloneHome || homeSectionLinks} onApplicationOpen=') && read("src/routes/index.tsx").includes("<Header desktopHome standaloneHome />") && dock.includes('standaloneHome ? <a href={applicationHref}') && dock.includes('applicationHref=DAYCARE_APPLICATION_PATHS[language]') && read('src/content/site.ts').includes('/prihlaska-do-skolky/') && read('src/content/site.ts').includes('/en/daycare-application/'), "Both HOME locales use their dedicated application route while non-standalone surfaces retain the existing opener");
assert(dock.includes('id === "produkty" && !marketing ? "/produkty"'), "Products dock item must navigate to the actual catalogue, not a stale anchor");

for (const anchor of ["lead-first-visit", "puppy-first-visit", "dog-sitting-first-visit"]) assert(dock.includes('id: "' + anchor + '"'), "Missing landing first-visit shortcut: " + anchor);

assert(dock.includes('delta > 0') && dock.includes('setShowBackToTop(false)') && dock.includes('window.setTimeout(() => {') && dock.includes('setShowBackToTop(true)') && dock.includes('}, 350)'), "Back-to-top must hide only during downward scroll and remain available after idle/up");
assert(dock.includes('className="mobile-dock-back-top"') && dock.includes('`mobile_dock_${variant}_back_to_top`'), "Return arrow must support all public variants with separate tracking");
assert(dock.includes('disabled={!hydrated || !showBackToTop || menuOpen}'), "Hidden arrow must not be interactive");
assert(dock.includes('english ? "Back to top" : "Späť hore"') && dock.includes('window.scrollTo({ top: 0'), "Accessible localized return-to-top behavior missing");
assert(dock.includes('`mobile_dock_${variant}_back_to_top`'), "Return clicks must be measured separately per variant from old Domov");
assert(css.includes('bottom: calc(100% + 9px)') && css.includes('border-radius: 999px') && css.includes('border: none;') && css.includes('.mobile-dock-back-top[data-visible="false"]'), "Arrow must be borderless round glass, above dock and hide without shift");

for (const value of ["How it works", "About", "Apply", "Prices", "Rules"]) {
  assert(dock.includes(value), "Missing EN item " + value);
}
for (const anchor of ["produkty", "starostlivost", "cennik", "lead-benefits", "lead-pricing", "puppy-benefits", "puppy-pricing", "dog-sitting-why", "dog-sitting-pricing", "aria-puppy-check", "pricing"]) {
  assert(dock.includes(anchor), "Missing valid anchor " + anchor);
}
assert(dock.includes("onApplicationOpen?.()") && dock.includes("onInterestOpen?.()"), "Dock must delegate to existing modal openers");
assert(!/submitInquiry|fetch\(|createClient|supabase/i.test(dock), "Dock must not own network/form submission");
assert(dock.includes("window.requestAnimationFrame(() => window.requestAnimationFrame(execute))"), "Close sheet before routing");
assert(dock.includes("DialogPrimitive.Overlay") && dock.includes("DialogPrimitive.Content"), "Accessible menu required");
assert(dock.includes("menuEntries.map"), "Menu must preserve other links");
assert(dock.includes("PHONE") && dock.includes("<LanguageSwitch mobile language={language}"), "Contacts and language required");
assert(header.includes("<MobileDock onApplicationOpen="), "Common SK header must expose dock");
assert(header.includes("<LongForm onSent=") && header.includes("<FormDialog open={open}"), "Use existing application form");
assert(english.includes('language="en" variant="en" desktopHome standaloneHome') && english.includes('<Hero language="en" standaloneApplication separateReviews />') && hero.includes('<LongForm collapsible heroHandoff language={language} />'), "EN uses the shared application");
assert(css.includes("max-width: 1023px") && css.includes("min-width: 1024px"), "Mobile/desktop separation");
assert(css.includes("env(safe-area-inset-bottom") && css.includes("grid-template-columns: repeat(4"), "Safe area and six columns");
assert(css.includes("body:has([data-form-dialog]) .mobile-dock"), "Hide dock for every existing FormDialog");
assert(css.includes(".mobile-dock-menu") && css.includes("overflow-y: auto"), "Small-screen sheet scrolling");
assert(hero.includes("pt-7 pb-0 sm:pt-9 lg:pt-24"), "Mobile Hero spacing must be updated without touching desktop");
assert(form.includes('data-form-dialog="simple-v300"'), "Existing FormDialog mount contract");
assert(css.includes('top: 50% !important;') && css.includes('transform: translate(-50%, -50%) !important;') && css.includes('.form-dialog[data-state]'), "Mobile form dialogs must be vertically centered");
assert(css.includes('max-height: calc(100svh - 24px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))') && css.includes('.form-dialog-scroll'), "Long form dialogs must retain a scrollable content panel below safe-area bounds");
assert(forms.includes("submitInquiry"), "Shared form logic retained");

/* iPhone Dynamic Island / Android cutout must not leave an unpainted Hero band.
   Preserve safe spacing for actual interactive text, never cover the notch. */
const root = read("src/routes/__root.tsx");
const pawCss = read("src/components/site/paw-trail-background.css");
assert(root.includes("viewport-fit=cover"), "Full-bleed viewport required for iOS status bar");
assert(css.includes("padding-top: env(safe-area-inset-top, 0px)"), "Non-Hero routes need safe top");
assert(css.includes("body:has(.hero-safe-top)") && css.includes("padding-top: 0"), "Hero routes must not inherit the body safe-area blank strip");
assert(css.includes("margin-top: 0;") && css.includes("--hero-safe-inset: env(safe-area-inset-top"), "Hero must handle safe area without a collapsing negative margin");
assert(root.includes('name="theme-color"') && root.includes("whiteHeroPaths.has(pathname)"), "Match initial Safari top-bar colour to the Hero");
assert(css.includes("padding-top: calc(var(--hero-content-top) + var(--hero-safe-inset))"), "Hero text must stay below notch");
assert(hero.includes('className="hero-safe-top hero-safe-top-main'), "Main Hero full-bleed class");
for (const route of ["src/routes/psia-skolka-pre-steniatka.tsx", "src/routes/strazenie-psov-kosice.tsx"]) {
  assert(read(route).includes('className="hero-safe-top relative overflow-hidden'), "Landing full-bleed class missing: " + route);
}
assert(pawCss.includes("inset: 0;") && pawCss.includes("position: absolute;"), "Decorative paws must follow Hero bounds");

// Top static paw trial: only Hero decoration, no separate overlay or fixed
// positioning that would follow the user into other sections.
const pawComponent = read("src/components/site/PawTrailBackground.tsx");
assert(pawComponent.includes("const TOP_EDGE_PAWS = ["), "Top static paws source missing");
assert(pawComponent.includes('className={`paw-top-edge-print'), "Top static paws not rendered");
assert(pawCss.includes(".paw-top-edge-print { display: none; }"), "Static paws must stay hidden on desktop");
assert(pawCss.includes(".paw-top-edge-print { display: block; opacity: 0.22; }"), "Top paws must appear softly on mobile");

// Premium CTA top-light contract: unchanged controls with additive surface depth.
for (const selector of [
  ".btn-coral,",
  ".btn-forest,",
  ".mobile-dock-item.mobile-dock-apply,",
  ".mobile-dock-menu-actions > a:first-child {",
]) {
  assert(css.includes(selector), "Premium lighting selector missing: " + selector);
}
assert(css.includes("inset 0 1px 0 rgba(255, 255, 255, 0.48)"), "Top bevel light missing");
assert(css.includes("inset 0 -2px 0 var(--cta-lower-edge)"), "Bottom inner shadow missing");
assert(css.includes("0 9px 21px -6px var(--cta-drop-shadow)"), "Soft drop shadow missing");
assert(css.includes("@media (hover: hover) and (pointer: fine)"), "Hover glow must not affect touch");
assert(css.includes("@media (prefers-reduced-motion: reduce)"), "Reduced motion preference required");
const signaturePress = css.match(/@media \(prefers-reduced-motion: no-preference\) \{\s*([^{}]+):not\(:disabled\):is\(:active, \[data-cta-touch-pressed\]\) \{ transform: scale\(\.97\);[^{}]*\}\s*\}/);
assert(signaturePress && signaturePress[1].includes(".hero-cta-primary") &&
  signaturePress[1].includes(".mobile-dock *") && signaturePress[1].includes("[data-cookie-consent] *"),
  "Only enabled public CTA use the approved visual press transform; retain stationary dock and cookie controls");


// Conversion CTA structure: main Why explicitly starts the full dog application;
// First Visit and interest pricing remain short enquiries.
const story = read("src/components/site/Story.tsx");
const info = read("src/components/site/Info.tsx");
const why = story.slice(story.indexOf("export function Why()"), story.indexOf("export function About("));
const first = info.slice(info.indexOf("export function FirstVisit("), info.indexOf("export function Pricing("));
const pricing = info.slice(info.indexOf("export function Pricing("), info.indexOf("const PRIMARY_FAQ"));
const friendshipApplication = story.slice(story.indexOf("export function FriendshipApplication("), story.indexOf("export function Why()"));
assert(friendshipApplication.includes('data-home-friendship-form') && friendshipApplication.includes('<LongForm collapsible') && !friendshipApplication.includes('<FormDialog'), "Friendship uses a single expandable inline full application");
assert(read("src/components/site/Forms.tsx").includes('hidden={!expanded} disabled={!expanded}') && read("src/components/site/Forms.tsx").includes('if (!expanded) return;'), "Collapsed registration must not submit");
const newHomeIntake = read("src/routes/index.tsx");
assert(newHomeIntake.includes('<HomeShortReviews />\n        {miniPreviewEnabled && <MiniPublicIntake />}\n        <DaycareIntro />\n        <HomeApproach />\n        <HomeSignupSteps />\n        <HomeFirstVisitTeaser />\n        <HomeRegularBenefits teaser />\n        <MiniCareInfo enabled={miniPreviewEnabled} />\n        <Pricing interestMode homeLayout standaloneApplication />') &&
       newHomeIntake.includes('<About teaser />\n        <HomeDaycareCare teaser />\n        <DaycarePhotoCarousel fadeTrackEdges />') &&
       newHomeIntake.includes('applicationHref="/prihlaska-do-skolky/"') && newHomeIntake.includes('href="/priestory-skolky/"') && !newHomeIntake.includes('<Why />') && !newHomeIntake.includes('<HomePuppyChecker'), "Approved SK compact HOME sequence and real standalone paths; checker remains dedicated");
assert(!why.includes("<LongForm") && !why.includes("<LeadStepForm") && !why.includes('href={`tel:') && !why.includes("home_why_application"), "Why retains article but not duplicated contact/application actions");
assert(!friendshipApplication.includes("<LeadStepForm") && read("src/routes/index.tsx").includes('<FriendshipFeature applicationMode applicationHref="/prihlaska-do-skolky/" />'), "Homepage friendship must not open a short inquiry");
const reviewHomepage = read("src/routes/index.tsx");
const englishVisitRoute = read("src/routes/en.dog-daycare-kosice.tsx");
const homeSections = read("src/components/site/HomeDaycareSections.tsx");
assert(homeSections.includes('data-home-enrollment') && homeSections.includes('data-home-visit-details') &&
       homeSections.includes('data-home-visit-paw-trail') && homeSections.includes('data-home-visit-interest-cta') && homeSections.includes('<FormDialog open={visitOpen}') && homeSections.includes('<LeadStepForm questionInHeading compact sharedVisit trackingSource={source}') && !homeSections.includes('<LongForm') &&
       englishVisitRoute.includes('<HomeSignupSteps language="en" />') && englishVisitRoute.includes('<HomeFirstVisitTeaser language="en" />') &&
       englishVisitRoute.includes('<About language="en" teaser />\n      <HomeDaycareCare language="en" teaser />') && read('src/routes/en.what-makes-chvostikovo-different.tsx').includes('<HomeDaycareDay language="en" />'),
       "Localized enrollment explanation and separate care/day; legacy contextual lead remains while standalone main pages use the full application");

assert(!info.includes('data-first-visit-inline-cta') &&
       !first.slice(0, first.indexOf('export function FirstVisitInlineForm')).includes('<FirstVisitInlineForm') &&
       !first.includes("<LongForm") && !first.includes("hideInterest") && !first.includes("interestValue"), "First visit contains the three steps, not an inline or full application");
assert(reviewHomepage.includes('<HomeShortReviews />') && !reviewHomepage.includes('<FirstVisitInlineForm') && reviewHomepage.includes('trackingSource="home_first_visit_interest"') && !reviewHomepage.includes('<MontyContact placement="home-contact"') && reviewHomepage.includes('contactAnchor="kontakt"') && read("src/components/site/Contact.tsx").includes('ContactRow icon={<Phone') &&
       !englishVisitRoute.includes('<FirstVisitInlineForm') && !englishVisitRoute.includes('trackingSource="en_contact"') && englishVisitRoute.includes('contactAnchor="contact"') && englishVisitRoute.includes('<FinalDaycareCta home language="en" />') && reviewHomepage.includes('<FinalDaycareCta home />') && englishVisitRoute.includes('applicationHref={DAYCARE_APPLICATION_PATHS.en}') && first.includes('id = "prva-navsteva-form"') && first.includes('"home_first_visit_interest"') && first.includes('"en_first_visit"') && first.includes('<InquirySection allScreens matchHero compact'),
       "SK retains legacy direct lead and telephone without duplicate Monty; EN retains native contact and localized final application without an independent duplicate bottom lead");
assert(reviewHomepage.includes('<Pricing interestMode homeLayout standaloneApplication />') && pricing.includes('data-home-pricing-columns') && pricing.includes('grid-cols-2'), "Homepage pricing must preserve two columns including narrow phones");
assert(info.includes('flex-nowrap items-center') && info.includes('sm:gap-2') && info.includes('Odvoz / vyzdvihnutie: 5 € / jazda'), "Taxi note must stay one-line and preserve 5 euro fare");
assert(info.includes('!text-[clamp(10px,2.75vw,14px)] !leading-tight whitespace-nowrap'), "Homepage inquiry CTA must stay one line on narrow phones");
assert(pricing.includes("Prihláška do škôlky") && pricing.includes("<LongForm />") && pricing.includes("<FormDialog") && pricing.includes('interestMode ? <LeadStepForm questionInHeading trackingSource="home_pricing_interest_20261028" />') && pricing.includes('data-home-pricing-application-cta') && pricing.includes('<LongForm language={language} onSent={() => setApplicationSent(true)} />'), "Pricing must preserve canonical full application for HOME and the legacy standalone pricing mode");
assert(!pricing.includes('href="#kontakt"'), "Pricing CTA must not misroute to generic contact");
assert(css.includes("margin-inline-start: 4px") && css.includes("margin-inline: 2px"), "Active dock and orange CTA must not touch");
assert(forms.includes("typ: \"prihlaska\"") && forms.includes("typ: \"informacie\""), "Preserve distinct lead and application types");

console.log("Mobile dock structural regression guards: PASS");

const dogSitting = read("src/routes/strazenie-psov-kosice.tsx");
assert((dogSitting.match(/<MobileDock\b/g) || []).length === 1 &&
  dogSitting.includes('<MobileDock variant="dog-sitting" desktopHome subpage=') &&
  !dogSitting.includes("<Header") &&
  dogSitting.includes('visit: () => openInterest("dog_sitting_sidebar_visit")') &&
  dogSitting.includes('<HomeAria trackingPrefix="dog_sitting_aria"') &&
  /<MontyContact placement="dog-sitting-visit" \/>\s*<div data-lead-form-shell[^>]*>\s*<LeadStepForm trackingSource="dog_sitting_page_inline" \/>/.test(dogSitting) &&
  (dogSitting.match(/trackingSource="dog_sitting_page_inline"/g) || []).length === 1,
  "Dog-sitting keeps shared navigation, guided Aria and one route-local enquiry preceded by Monty");
for (const id of ["dog-sitting-first-visit", "dog-sitting-why", "dog-sitting-pricing", "informacie"])
  assert(dogSitting.includes('id: "' + id + '"') && dogSitting.includes('id="' + id + '"'), "Dog-sitting local section must exist: " + id);
const puppyAria = read("src/routes/psia-skolka-pre-steniatka.tsx");
assert(!puppyAria.includes("<AriaLeadAssistant") && !puppyAria.includes("<HomeAria") &&
  puppyAria.includes("<AriaPuppyChecker") &&
  puppyAria.includes("puppy_landing_checker_eligible") &&
  puppyAria.includes('<MobileDock language={language} variant="puppy" desktopHome subpage=') &&
  !puppyAria.includes("<Header") && dock.includes('data-subpage-main') &&
  dock.includes('english ? "Main website" : "Hlavná stránka"') &&
  read("src/routes/en.puppy-daycare-kosice.tsx").includes('<PuppyDaycarePage language="en"'),
  "Puppy keeps the accessible inline checker and localized shared navigation without floating Aria");
const liveLead = read("src/routes/psia-skolka-kosice.tsx");
const ariaLead = read("src/routes/test-aria.tsx");
assert(liveLead.includes("component: AriaPreviewPage") && !liveLead.includes("component: LeadLandingPage") &&
  liveLead.includes('content: "noindex, follow"') && liveLead.includes('rel: "canonical"') &&
  ariaLead.includes("<AriaLeadAssistant") && !ariaLead.includes("<MobileDock") && !ariaLead.includes("<Header landingMinimal") &&
  ariaLead.includes("<LeadStepForm") && ariaLead.includes("<AriaPuppyChecker"),
  "Approved Aria must render on the paid campaign lead route with preserved canonical/noindex and without a separate navigation bar");
const homepage = read("src/routes/index.tsx");
const homeChecker = read("src/components/site/HomePuppyChecker.tsx");
assert(!homepage.includes("<HomePuppyChecker />") && read("src/routes/en.dog-daycare-kosice.tsx").includes('<HomePuppyPerspective language="en"') &&
  homeChecker.includes("<AriaPuppyChecker") &&
  homeChecker.includes("<LeadStepForm") &&
  homeChecker.includes("home_puppy_checker_eligible") &&
  homeChecker.includes("home_puppy_checker_info"),
  "SK and EN link to dedicated puppy routes; shared checker retains sourced submissions");
assert(dock.includes('label: "Mám záujem o škôlku"') && dock.includes('english ? "Apply" : "Prihláška"'), "SK interest and EN application labels");
assert(dock.includes("marketingExtra"), "Local first visit menu links required");
assert((dock.match(/id: "interest", label:/g) || []).length === 3, "Three marketing variants retain one prominent interest CTA");
assert(!dock.includes('{ id: "recenzie", label: "Recenzie", icon: ImageIcon }'), "Reviews must leave marketing docks");
assert(!dock.includes('{ id: "reviews", label: "Reviews", icon: ImageIcon }'), "Reviews must leave EN dock");
assert(dock.includes('id === "interest" ? (') && dock.includes('{!marketing && ('), "Landing interest CTA is preserved; main navigation retains application CTA");
assert(dock.includes('trackCookielessInteraction("nav_click", source, language)'), "Navigation must use dedicated cookieless events");
assert(dock.includes('trackCookielessInteraction("inquiry_cta", "en_mobile_dock", "en")'), "EN interest CTA tracking required");
assert(dock.includes('trackMarketingInteraction("view_pricing", source)'), "Dock pricing should preserve consented Pixel interest");
assert(dock.includes('trackMarketingInteraction("view_care", source)'), "Main dock care should be consented Pixel interest");
assert(css.includes('grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(100px, 1.9fr)'), "Wide centered CTA must only apply to marketing docks");
const cookieless = read("src/lib/cookieless-interactions.ts");
const analytics = read("src/lib/analytics.ts");
const trackingEdge = read("supabase/functions/website-landing-event/index.ts");
assert(cookieless.includes('  | "nav_click"'), "Client event type nav_click missing");
assert(trackingEdge.includes('  "nav_click",'), "Active tracking allowlist source must accept nav_click");
assert(analytics.includes('trackMetaCustom("ViewCare"'), "Care Pixel event missing");
assert(!dock.includes('onClick={() => trackMarketingInteraction("phone_click"'), "Phone tracking must not be double-sent");

assert(dock.includes("homePath + \"#lead-first-visit\""), "Local lead visit link");
assert(dock.includes("homePath + \"#puppy-first-visit\""), "Local puppy visit link");
assert(dock.includes("homePath + \"#dog-sitting-first-visit\""), "Local dog visit link");
assert(read("src/components/site/LandingMobilePricing.tsx").includes("PRICING"), "Reuse current prices");

assert(dock.includes('className="mobile-dock-menu-title'), "Menu title must be visible");
assert(read("src/components/site/LanguageSwitch.tsx").includes('en: "English"') && read("src/components/site/LanguageSwitch.tsx").includes('sk: "Slovenčina"'), "Compact language controls retain complete accessible names");
assert(!dock.includes('{ label: "Stráženie psov"') && !dock.includes('{ label: "Dog sitting"'), "Dog-sitting link removed from menu");
assert(css.includes("min-height: 61px") && css.includes("padding: 16px 5px 2px"), "Logo needs separation from footer actions");
// The contact row keeps all three icon links, without the relocated language control.
const menuActions = dock.slice(dock.indexOf('className="mobile-dock-menu-actions"'), dock.indexOf('className="mobile-dock-menu-logo"'));
assert(menuActions.includes('href={"tel:" + PHONE}') && !menuActions.includes("<LanguageSwitch"), "Mobile phone remains; language is not duplicated inside More");
assert(menuActions.includes("href={INSTAGRAM}") && menuActions.includes("href={FACEBOOK}"), "Mobile social icons must use the canonical destinations");
assert(menuActions.includes("aria-label={english ?") && menuActions.includes("<Phone aria-hidden=") && menuActions.includes("<Instagram aria-hidden=") && menuActions.includes("<Facebook aria-hidden="), "Icon actions need accessible labels");
assert(css.includes(".mobile-dock-menu-actions {\n    display: grid;\n    grid-template-columns: repeat(3, minmax(0, 1fr))") && css.includes("min-height: 50px;") && css.includes("border-radius: 14px;"), "Three equally sized rounded contact actions must fit mobile screens");


/* 23 Nov approved web finish gate: reusable soft shadow and unique first visit. */
const reviewComponent = read("src/components/site/Reviews.tsx");
const firstVisitComponent = read("src/components/site/Info.tsx");
const aboutComponent = read("src/components/site/Story.tsx");
const paidLeadRoute = read("src/routes/test-aria.tsx");
assert(reviewComponent.includes('data-home-video-layout={homeMobileLayout || undefined}') &&
       reviewComponent.includes('data-video-reasons-copy') &&
       reviewComponent.includes('font-extrabold text-cream'),
       "Homepage Why mobile must use portrait left + emphasized three-point right column");
assert(reviewComponent.includes('data-review-card') &&
       css.includes("Soft review card shadow contract") &&
       css.includes("padding-bottom: 3.75rem"),
       "Review cards must have a shared soft-edged shadow and enough scrollport room to fade");
assert(reviewComponent.includes('data-review-manual="true"') &&
       reviewComponent.includes('data-review-pair={clone ? undefined : logical(i)}') &&
       reviewComponent.includes('data-review-pagination') &&
       reviewComponent.includes('reviews.slice(start,start+pageSize)') && reviewComponent.includes('pageSize===9?Math.min') &&
       reviewComponent.includes('pageSize={afterPricing ? 1 : 2}') &&
       reviewComponent.includes('allReviews.slice(0, splitAt)') &&
       reviewComponent.includes('allReviews.slice(splitAt)'),
       "Preserve native original review carousel, paid pair sizes and full final hub grid page");
const puppyVisitRoute=read('src/routes/psia-skolka-pre-steniatka.tsx');
assert(firstVisitComponent.includes("export function FirstVisitCards") &&
       paidLeadRoute.includes('<FirstVisitCards />') && !paidLeadRoute.includes('lead_first_visit_to_hero_phone') &&
       firstVisitComponent.includes('FIRST_VISIT_STEPS_EN : FIRST_VISIT_STEPS_SK).map') &&
       !firstVisitComponent.includes('data-home-first-visit-notice'),
       "Shared three-step explanation remains available to other routes");
assert(puppyVisitRoute.includes('intro={<PuppyCheckerCallout portrait="monty" language={language} />}') &&
       puppyVisitRoute.includes('id="puppy-first-visit"') &&
       puppyVisitRoute.includes('trackingSource="puppy_landing_bottom"') &&
       puppyVisitRoute.indexOf('id="puppy-faq"') < puppyVisitRoute.indexOf('id="puppy-bottom-contact"') &&
       !/<(?:Reviews|FirstVisitCards|DaycarePricingCards|FirstVisitInlineForm)\b/u.test(puppyVisitRoute),
       "Puppy keeps the checker and one direct enquiry after the puppy-specific FAQ");
assert(paidLeadRoute.includes("!isLiveLead && <details data-aria-visit-details"),
       "Paid LEAD must show the free-visit note without long duplicate accordion");
assert(firstVisitComponent.includes('text-[#ffa414]'),
       "Homepage requirements headings must use the approved orange, not the pink taxi accent");
assert(aboutComponent.includes('max-w-[810px]') &&
       aboutComponent.includes('data-safety-heading') &&
       aboutComponent.includes('size-7 shrink-0'),
       "About copy must match photo width and first-aid heading stay compact with a visible green check");


/* APP-01: physical narrow Android + product inquiry delivery after 23 Nov. */
const reviewReasons = read("src/components/site/Reviews.tsx");
const catalog = read("src/components/site/ProductCatalogCarousel.tsx");
const productContact = read("src/components/site/ProductInquiryContact.tsx");
const productSchema = read("src/lib/product-inquiry.ts");
const productEdge = read("supabase/functions/product-inquiry-submit/index.ts");
assert(reviewReasons.includes('data-home-video-layout={homeMobileLayout || undefined}') &&
       reviewReasons.includes('data-video-reasons-copy className="contents sm:flex') &&
       reviewReasons.includes('"grid-cols-2"'),
       "Mobile video layout must remain responsive and keep the 3 reasons");
assert(css.includes("real 320–379px Android") &&
       css.includes('min-height: 48px; padding: 3px 0; gap: 2px') &&
       css.includes('#top > div.relative.z-10.mt-11'),
       "Narrow Android should compress Hero and main dock without moving review carousel out of flow");
assert(catalog.includes('data-product-actions className="mt-auto') &&
       catalog.includes('pt-4 sm:pt-6'),
       "Product cards must bottom-align target and stand price/CTA rows");
assert(productContact.includes('Odkiaľ ste? (adresa, mesto, PSČ)') &&
       productContact.includes('name="customer_location"') &&
       productContact.includes('Hlavná 12, Košice, 040 01') &&
       !productContact.includes('name="delivery_mode"') &&
       !productContact.includes('name="delivery_street"'),
       "Keep one original location input with street, city and postcode; no extra delivery form");
const leadContact = read("src/components/site/LeadStepForm.tsx");
assert(productContact.includes('<PrivacyConsentCheckbox />') &&
       leadContact.includes('name="visit_consent"') && leadContact.includes('"/ochrana-osobnych-udajov"') &&
       leadContact.includes('Súhlasím so spracovaním údajov na účel kontaktovania.'),
       "Product retains the privacy modal; new visit consent uses the public privacy policy and explicit contact-purpose consent" );
assert(productSchema.includes("normalizeProductLocation(input.customer_location)") &&
       productSchema.includes('placePart.replace(/\\s*,\\s*/g, " ")') &&
       productEdge.includes('const customerLocation = text(input.customer_location, 120)') &&
       !productEdge.includes("Ulica a číslo, PSČ, Mesto"),
       "Normalize the original field to legacy endpoint format without Supabase changes");
assert(!productContact.includes('trackMarketingInteraction') &&
       !productContact.includes('MetaPixel') &&
       !productContact.includes('custom_audience'),
       "Product delivery contact information must not be copied to advertising audiences");

// Paid LEAD content flow: one existing liquid/crown form follows visit steps.
// The FAQ CTA scrolls there; the redundant Hero CTA is removed; the ad URL still opens chat.
const paidLeadCurrent = read("src/routes/test-aria.tsx");
const ariaGuideCurrent = read("src/components/site/AriaLeadAssistant.tsx");
const storyCurrent = read("src/components/site/Story.tsx");
assert(!paidLeadCurrent.includes('data-aria-lead-hero-cta') &&
       paidLeadCurrent.includes('<FaqList items={LEAD_FAQ.map(') &&
       paidLeadCurrent.includes('const conditionsSection') &&
       !paidLeadCurrent.includes('lead_landing_hero_aria_cta') &&
       !paidLeadCurrent.includes('Spoznajte našu škôlku') &&
       !paidLeadCurrent.includes('scrollHeroToPricing') &&
       paidLeadCurrent.includes('ariaChatRef.current.open()') &&
       paidLeadCurrent.includes('new URLSearchParams(window.location.search).get("aria") !== "open"') &&
       !paidLeadCurrent.includes('readStoredConsent()') &&
       paidLeadCurrent.includes('lead_landing_aria_chat_auto_open') &&
       ariaGuideCurrent.includes('data-aria-bubble-interest-cta') &&
       ariaGuideCurrent.includes('(!compactPricingLauncher || desktopRequirements)') &&
       ariaGuideCurrent.includes('desktopRequirements ? " hidden lg:block"') &&
       paidLeadCurrent.includes('priceOnlyLauncher={isLiveLead}') && ariaGuideCurrent.includes('!priceOnlyLauncher && (!compactPricingLauncher || desktopRequirements)') &&
       paidLeadCurrent.includes('compactPricingLauncher={isLiveLead}') &&
       ariaGuideCurrent.includes('briskTyping={compactPricingLauncher}') &&
       !paidLeadCurrent.includes('data-lead-faq-cta') && paidLeadCurrent.includes('contactSource="lead_requirements_interest"') &&
       ariaGuideCurrent.includes('useImperativeHandle(openChatRef, () => ({ open: () => openChat() }))') &&
       paidLeadCurrent.includes('data-lead-inline-card') &&
       paidLeadCurrent.includes('data-aria-hero-form-dogs') &&
       paidLeadCurrent.includes('ariaPreview={!isLiveLead}') &&
       paidLeadCurrent.includes('onContactInterest={(label) => goToPaidForm(') &&
       paidLeadCurrent.includes('<SafetyCertificates homeLayout />') &&
       ariaGuideCurrent.includes('onRevealInlineForm') &&
       css.includes('.lead-brand-live [data-aria-dock]') &&
       css.includes('.lead-brand-live [data-aria-service-badge]') &&
       !css.includes('.lead-brand-live #aria-hero-form [data-lead-inline-card]'),
       "Paid lead keeps its shared form/crown and unchanged dock without redundant Hero CTA");
assert(storyCurrent.includes('max-w-[810px]') &&
       storyCurrent.includes('sm:h-72 lg:h-80') &&
       storyCurrent.includes('data-about-intro') &&
       !storyCurrent.includes('data-hero-benefits') &&
       paidLeadCurrent.includes('data-lead-hero-pill={i+1}'),
       "Home keeps the wide team image and introduction without duplicate About badges; the distinct paid Hero badges stay");
// Scope this assertion to the BOTTOM visit form: the hero now intentionally
// uses the SAME form-liquid-surface class before it. A global indexOf would
// confuse the two approved, independent form sections.
const lowerVisitForm = paidLeadCurrent.slice(paidLeadCurrent.indexOf('<section id="aria-first-visit-form"'));
const crownIndex = lowerVisitForm.indexOf('data-aria-first-visit-dogs');
const visitCardIndex = lowerVisitForm.indexOf('<div data-lead-form-shell={isLiveLead || undefined} className="form-liquid-surface');
const visitIntroIndex = lowerVisitForm.indexOf('{isLiveLead && visitFormIntro}');
assert(crownIndex >= 0 && visitCardIndex > crownIndex && visitIntroIndex > visitCardIndex &&
       visitIntroIndex < lowerVisitForm.indexOf('<LeadStepForm') &&
       paidLeadCurrent.includes('{isLiveLead && heroFormIntro}') &&
       paidLeadCurrent.includes('<DaycarePricingCards campaign') && paidLeadCurrent.includes('<DaycareTaxiNote campaign />'),
       "Shared form intros belong inside their cards; paid pricing includes its independent taxi card");

// APP-01 responsive-mosaic restoration: reuse existing AriaMosaicGallery,
// the original eight GALLERY Wix asset IDs and matching 1600px/92Q CDN
// variants; never duplicate the moving carousel or alter preview's order.
const ariaMosaicCurrent = read("src/components/site/AriaMosaicGallery.tsx");
const campaignStart = paidLeadCurrent.indexOf("{isLiveLead ? [\n          // One keyed form moves within this sibling list. React preserves its draft and state.\n          ...(paidHeroExpanded ? [paidVisitForm] : []),");
assert(campaignStart >= 0, 'Paid LEAD moved upper reviews must immediately precede pricing');
const campaignOrder = paidLeadCurrent.slice(campaignStart);
assert(campaignOrder.includes('<AriaMosaicGallery key="paid-gallery" paidLead>{leadPhotoGallery}</AriaMosaicGallery>') &&
       campaignOrder.indexOf('{benefitsSection}') < campaignOrder.indexOf('<AriaMosaicGallery key="paid-gallery" paidLead>{leadPhotoGallery}</AriaMosaicGallery>') &&
       ariaMosaicCurrent.includes('GALLERY.slice(0, 8)') &&
       ariaMosaicCurrent.includes('w_1600,h_1600,al_c,q_92,enc_auto') &&
       ariaMosaicCurrent.includes('w_900,h_900,al_c,q_85,enc_auto') &&
       ariaMosaicCurrent.includes('srcSet=') &&
       ariaMosaicCurrent.includes('Kde bude váš psík počas dňa?') &&
       ariaMosaicCurrent.includes('<PhotoLightbox photos={photos}'),
       "Paid LEAD must reuse the approved eight-photo mosaic below reasons, from higher-quality versions of the same originals");

/* APP-01 23.11: explicitly test reordered LEAD, mobile inline and narrow widths. */
const paid = read("src/routes/test-aria.tsx");
const ariaAssistant = read("src/components/site/AriaLeadAssistant.tsx");
assert(require('./public-content-impact.cjs').orderProof(paidLeadCurrent) &&
       paid.includes('data-lead-benefits') && paid.includes('id="lead-photo-carousel"'),
       "Campaign keeps the existing forms and keeps the full-width carousel below first visit");
assert(hero.includes('data-home-hero-photos') &&
       hero.includes('data-home-hero-interest-cta') &&
       hero.includes('LEAD_REVIEW_GAP_PHOTOS') &&
       hero.includes('data-home-form-panel') &&
       !hero.includes('data-home-hero-desktop-interest-cta') && hero.includes('<SchoolmatesProof language={language} />') &&
       hero.includes('{standaloneApplication ? <a href={applicationHref} data-home-hero-interest-cta') &&
       hero.includes('{isHome && !standaloneApplication && <div id="home-hero-interest"') && hero.includes('hidden={!homeMobileInquiryOpen}') &&
       hero.includes('{homeMobileInquiryOpen && <HomeHeroVisitPanel trackingSource={mobileSource}') && hero.includes('<LongForm collapsible heroHandoff language={language} />') &&
       dock.includes('data-home-sidebar') && dock.includes('data-sidebar-visit'),
       "SK/EN standalone home mobile photo CTA goes directly to application; desktop uses proof and the real form handoff; old modal branch remains isolated");
assert(hero.includes('<Reviews variant="hero" language={language} manualPairs reviewGroup="upper" ratingOnly homeMobileSeparated />') &&
       read('src/routes/index.tsx').includes('<VisitDraftProvider><Hero standaloneApplication /></VisitDraftProvider>') &&
       hero.includes('{!isHome && mobileInquiryOpen && <section') && !english.includes('{heroInquiryOpen && <section') &&
       !read('src/routes/index.tsx').includes('<Reviews variant="hero" />') &&
       hero.includes('<MontyContact placement="home-hero" focusHeading />') && !hero.includes('visitNote') &&
       hero.includes('function HomeHeroVisitPanel') &&
       hero.includes('<MontyContact placement="home-hero" language="en" focusHeading />') && read('src/components/site/MontyContact.tsx').includes('data-lead-form-intro={focusHeading || undefined} tabIndex={focusHeading ? -1 : undefined}') &&
       read('src/components/site/AriaGuidedChat.tsx').includes('trackingSource={formPrefix + "_interest"} questionInHeading compact chatReceipt') &&
       paid.includes('<MontyContact placement="paid-hero" />') && !paid.includes('data-lead-form-intro className="sr-only"') &&
       paid.includes('data-paid-hero-inline') && paid.includes('data-paid-single-visit') && paid.includes('target.focus({ preventScroll: true })') &&
       paidLeadCurrent.includes('<DaycareIntro campaign inHero />') && !paidLeadCurrent.includes('data-aria-lead-form-spacing') &&
       paidLeadCurrent.includes('</section>\n\n        {isLiveLead ? [') && paidLeadCurrent.includes('...(paidHeroExpanded ? [paidVisitForm] : []),') &&
       campaignOrder.indexOf('{pricingSection}') < campaignOrder.indexOf('<Reviews key="paid-lower-reviews" variant="after-pricing" reviewGroup="lower" />') &&
       campaignOrder.includes('<Fragment key="paid-enrollment">{paidEnrollment}</Fragment>,\n          ...(!paidHeroExpanded ? [paidVisitForm] : []),\n          <Fragment key="paid-caretakers">{caretakersSection}</Fragment>,\n          <Fragment key="paid-benefits">{benefitsSection}</Fragment>,') &&
       campaignOrder.indexOf('<Reviews key="paid-lower-reviews" variant="after-pricing" reviewGroup="lower" />') < campaignOrder.indexOf('{leadPhotoGallery}</AriaMosaicGallery>') &&
       paidLeadCurrent.includes('<Reviews variant="lead" reviewGroup="upper" ratingOnly />') &&
       english.includes('<HomeSignupSteps language="en" />') && english.includes('<Pricing interestMode homeLayout language="en" standaloneApplication />') && english.includes('<HomeShortReviews language="en" />') && read('src/routes/en.what-makes-chvostikovo-different.tsx').includes('<Reviews variant="lead" language="en" />') &&
       paid.includes('data-paid-visit-inline-trigger') &&
       campaignOrder.includes('{campaignFaqSection}'),
       "One paid enquiry follows the introductory visit. Hero links to it, both review decks remain, and the TEST enquiry remains separate.");
assert(leadContact.includes('data-visit-dog-name') && leadContact.includes('name="pes"') &&
       leadContact.includes('name="telefon"') && leadContact.includes('name="plemeno"') && leadContact.includes('name="meno"') && leadContact.includes('Full name (optional)') &&
       !leadContact.includes('name="email"') &&
       read('src/components/site/EnglishInquiryForm.tsx').includes('<LeadStepForm language="en"'),
       "Both languages share the dog-name and breed first step and optional owner-name and required telephone second step.");
assert(leadContact.includes("compact=false") && leadContact.includes("data-lead-dog-step") &&
       leadContact.includes("{step===2 && <fieldset") && !leadContact.includes('name="zaujem"'),
       "Compact enquiries start with dog details and mount contact only after continuing");
assert(ariaAssistant.includes('data-aria-interest-cta') && ariaAssistant.includes('aria-label="Mám záujem o škôlku"') &&
       css.includes('.lead-brand-live [data-aria-section-navigation] [data-aria-interest-cta]'),
       "Legacy orange dock actions remain available without changing preview docks");
assert(css.includes('@media (max-width: 359px)') && css.includes('#top h1 span { white-space: normal; }'),
       "320px Hero must allow title wrapping without horizontal overflow");
assert(reviewReasons.includes('row-span-2 min-w-0 self-stretch') &&
       reviewReasons.includes('data-home-reason-photo') && reviewReasons.includes('col-start-2 row-start-3'),
       "Three reasons stay in one column beside natural video and matching happy-dog photo");

// 23 Nov refined mobile composition: no marketing box or inline form before CTA.
assert(!hero.includes('home-hero-copy mx-auto mt-5 max-w-xl') && hero.includes('data-home-mobile-orange-phrase'),
  "Mobile hero must skip sales box and highlight the whole 'váš psík zamiluje' phrase");
for (const path of ["src/components/site/Hero.tsx","src/components/site/InquirySection.tsx","src/components/site/Contact.tsx","src/components/site/FormDialog.tsx","src/routes/test-aria.tsx"]) {
  assert(read(path).includes("form-liquid-surface"), path+" must use the liquid form panel");
}

// APP-01 mobile Hero media/CTA/review order + existing liquid panels.
assert(hero.includes('data-home-hero-photo={index + 1}') &&
       hero.includes('<SchoolmatesProof language={language} />') &&
       hero.indexOf('data-home-hero-photos') < hero.indexOf('{standaloneApplication ? <a href={applicationHref} data-home-hero-interest-cta') &&
       hero.indexOf('{standaloneApplication ? <a href={applicationHref} data-home-hero-interest-cta') < hero.indexOf('<Reviews variant="hero"') && hero.includes('{isHome && !standaloneApplication && <div id="home-hero-interest"') && hero.includes('data-home-hero-core') && hero.includes('homeMobileSeparated') &&
       css.includes('.site-brand #top [data-home-hero-photos]') &&
       css.includes('border: 2px solid rgb(184 46 127 / 32%)'),
       'HOME mobile photo pair then real application link, with legacy inline form explicitly excluded from standalone pages and liquid border retained');


// APP-01 23 Nov: small mobile-only Hero spacing, one thinner CTA, and
// the existing gallery immediately after Why Chvostikovo + About.
const homePage = read("src/routes/index.tsx");
assert(homePage.indexOf('<About teaser />') < homePage.indexOf('<DaycarePhotoCarousel fadeTrackEdges />') &&
       homePage.indexOf('<DaycarePhotoCarousel fadeTrackEdges />') < homePage.indexOf('<HomePuppyPerspective />') &&
       homePage.split('<DaycarePhotoCarousel fadeTrackEdges />').length === 2,
       "Existing carousel belongs just below the Home Why/About sequence, once only");
assert(hero.includes('hero-cta-primary min-h-[46px] w-full') &&
       css.includes('--hero-content-top: 2.25rem; /* mobile home Hero') &&
       css.includes('[data-home-hero-interest-cta] { min-height: 44px; padding-block: var(--public-cta-padding-block); }') &&
       css.includes('--public-cta-padding-block: 12px; --public-cta-padding-inline: 24px;') &&
       css.includes('margin-top: clamp(1.75rem, 6.5vw, 2.25rem)'),
       "Mobile Hero needs a smaller CTA and real-flow spacing without changing desktop");

// Candidate-only impact selection must expand when a shared/unknown input changes.
const { selectScope, formChecksRequired, ARIA_ROUTES } = require('./public-web-impact.cjs');
const ariaSource='src/components/site/AriaLeadAssistant.tsx';
assert.strictEqual(selectScope([ariaSource,'scripts/check-web-runtime.cjs']),'aria');
assert.strictEqual(selectScope([ariaSource,'src/styles.css']),'full');
assert.strictEqual(selectScope([ariaSource,'src/components/site/Forms.tsx']),'full');
assert.strictEqual(selectScope([ariaSource,'src/lib/submit-inquiry.ts']),'full');
assert.strictEqual(selectScope(['scripts/check-web-runtime.cjs']),'full');
assert.strictEqual(formChecksRequired(['scripts/check-web-runtime.cjs']),true);
assert.strictEqual(selectScope(['scripts/check-web-runtime.cjs','src/components/site/MobileDock.tsx']),'full');
assert.strictEqual(selectScope(['src/routes/index.tsx']),'full');
assert.strictEqual(selectScope([]),'full');
assert.deepStrictEqual(ARIA_ROUTES,['/psia-skolka-kosice/','/test-aria/','/psia-skolka-pre-steniatka/']);

assert(english.includes('<Hero language="en"') && english.includes('<HomeSignupSteps language="en"') && english.includes('<Pricing interestMode homeLayout language="en"') && english.includes('<HomePuppyPerspective language="en"') && english.includes('<Faq homeLayout language="en"'), "EN must reuse homepage components");
assert(!english.includes('/produkty') && !english.includes('/psia-skolka-pre-steniatka') && !english.includes('MobileLanguageHeader'), "Untranslated destinations and standalone mobile header must not return");
const oneRowCss=read("src/components/site/MobileDockHomeOrange.css");
const dockContact=read("src/components/site/DockContactDialog.tsx");
const oneRowDock = dock.slice(dock.indexOf("  if (oneRow) {"), dock.indexOf('      <nav className="mobile-dock" data-variant='));
const oneRowBar = oneRowDock.slice(oneRowDock.indexOf('<nav className="mobile-dock" data-one-row-dock'), oneRowDock.lastIndexOf("</nav>"));
const oneRowMenu = oneRowDock.slice(oneRowDock.indexOf("<DialogPrimitive.Content"));
assert(dock.includes("const oneRow = desktopHome") && oneRowBar.includes('data-one-row-dock') && oneRowBar.includes('data-dock-contact-trigger') &&
       !oneRowBar.includes("<LanguageSwitch"), "One compact row with Contact and no visible language protrusion");
assert(oneRowMenu.includes('one-row-menu-featured') && oneRowMenu.includes('one-row-menu-application') && oneRowMenu.includes('one-row-menu-puppy') &&
       oneRowDock.includes('data-one-row-mobile-only={mobile || undefined}') && oneRowMenu.includes('homePath + "#faq"') && !oneRowMenu.includes('data-dock-contact-trigger') &&
       oneRowBar.includes('skHomeSurface && !useMainNavigation && <button type="button" data-dock-visit-trigger') && !oneRowBar.includes('<CalendarDays') &&
       oneRowBar.includes('data-true-home-dock') && oneRowMenu.includes('data-home-menu-visit') && oneRowBar.includes('item(rules,') && oneRowBar.includes('item(about,') && oneRowBar.includes('data-seven-item-dock={standaloneHome||undefined}') && oneRowBar.includes('standaloneHome&&item(english?"en-benefits":"preco-chvostikovo"'), "Legacy dock links to About and Rules; standalone uses seven approved items and menu owns application" );
assert(!oneRowMenu.includes("<LanguageSwitch") && dock.includes('data-mobile-language') &&
       dock.includes('<LanguageSwitch upward language={language} paths={languagePaths}') && dock.includes('languagePaths=applicationPage?DAYCARE_APPLICATION_PATHS:subpage?.languagePaths') &&
       dock.includes('(oneRow || homeDock ? "mobile_dock_" : "mobile_menu_") + variant + "_language"'),
       "Language sits above the page on mobile, in the same footer on desktop and retains the prior event sources and translation pair");
assert(dock.includes('id === "top" ? ""') && dock.includes('"en-first-visit"') && dock.includes('/#steniatka'), "Keep the localized landing destinations");
assert(oneRowMenu.includes('data-home-menu-columns') &&
  oneRowMenu.includes('secondaryLinks(displayedSecondary.slice(0, moreSplit))') &&
  oneRowMenu.includes('secondaryLinks(displayedSecondary.slice(moreSplit))') &&
  oneRowDock.includes('href === sectionHref(spaces)') &&
  oneRowCss.includes('border-inline-start: 1px solid rgb(56 30 49 / 20%)'), "Split shared primary More links before the spaces destination");
const standaloneSk = oneRowDock.slice(oneRowDock.indexOf("const skMainSections = ["), oneRowDock.indexOf("const skHomeSections = standaloneHome ? skMainSections",oneRowDock.indexOf("const skMainSections = [")));
const standaloneEn = oneRowDock.slice(oneRowDock.indexOf("const sidebarItems = english ? ["), oneRowDock.indexOf("] : skHomeSections"));
const sectionIds=source=>[...source.matchAll(/\bid:\s*"([^"]+)"/g)].map(m=>m[1]);
assert.deepStrictEqual(sectionIds(standaloneSk),["co-je-psia-skolka","ako-prihlasit-psika","preco-chvostikovo","recenzie","o-nas","starostlivost","prva-navsteva","vyhody-skolky","den-v-psej-skolke","cennik","podmienky","priestory","faq"]);
assert.deepStrictEqual(sectionIds(standaloneEn),["en-what-is-daycare","en-first-visit","en-benefits","en-review-archive","about","care","en-introductory-visit","en-regular-benefits","en-day-at-daycare","pricing","requirements","spaces","faq"]);
assert(oneRowDock.includes('const topIds=new Set([prices,english?"requirements":"podmienky",spaces,"faq"])') &&
       oneRowDock.includes('const aboutRows=sidebarItems.filter(({id})=>!howIds.has(id)&&!topIds.has(id))') &&
       oneRowDock.includes('data-sidebar-top-level') && oneRowDock.includes('data-sidebar-topics') && oneRowDock.includes('data-sidebar-about') &&
       oneRowMenu.includes('data-home-menu-group="daycare"') && oneRowMenu.includes('data-home-menu-group="about"') && oneRowMenu.includes('data-home-menu-top-level') &&
       oneRowMenu.includes('data-home-menu-contact aria-haspopup="dialog"') && oneRowMenu.includes('data-home-menu-small') && oneRowMenu.includes('data-home-menu-products'),
       "Both menus retain identical topical order, standalone contact sheet, small-breed and product navigation");
for(const href of ['hub+"#nas-pristup"','hub+"#recenzie"','hub+"#o-nas"','hub+"#starostlivost"','hub+"#priebeh-uvodnej-navstevy"','hub+"#vyhody-skolky"','hub+"#den-v-psej-skolke"','"/priestory-skolky/"'])
  assert(oneRowDock.includes(href),"Direct actual standalone navigation missing: "+href);
assert(oneRowDock.includes('const aboutLabel = english ? "What makes us different" : "V čom sme iní"') && oneRowDock.includes('label:"Kto sa postará o psíkov"') && oneRowDock.indexOf('className="chv-sidebar-logo" href={mainHref}') < oneRowDock.indexOf('<div className="chv-sidebar-scroll">') && oneRowDock.indexOf('className="chv-sidebar-visit"') < oneRowDock.indexOf('className="chv-sidebar-footer"') && oneRowDock.includes('data-subpage-main-topics') && oneRowDock.includes('data-subpage-main-about') && !oneRowDock.includes('<li><a href={mainHref}>{english ? "Main website"'),"Desktop brand precedes nav and application precedes footer; legacy subpage shared groups use canonical links without duplicate main row");
const standaloneApplication=read("src/components/site/StandaloneDaycareApplication.tsx");
assert(standaloneApplication.includes('<LongForm resumeHandoff language={language}/>') &&
       standaloneApplication.includes('desktopHome standaloneHome applicationPage') &&
       forms.includes('sessionStorage.removeItem(handoffKey)') && forms.includes('Date.now()-data.at>60000') &&
       forms.includes('window.location.assign(applicationHref)') && forms.includes('if(heroHandoff){handoff(e.currentTarget);return;}'),
       "Shared canonical application consumes an expiring local draft and preview never submits it; browser tests prove behavior");
assert(oneRowCss.includes('min-width: 44px') && oneRowCss.includes('min-height: 44px') && oneRowCss.includes('grid-template-columns: repeat(5, minmax(44px, 1fr))') && oneRowCss.includes('repeat(7,minmax(44px,1fr))'), "Keep single-row controls usable at narrow widths");
assert(oneRowCss.includes('body:has([data-cookie-before-navigation]) .mobile-dock[data-one-row-dock]') && read("src/components/site/CookieBanner.tsx").includes('oneRowDockPage && !hasSavedConsent'), "First-visit cookie panel does not compete with compact mobile bar");
assert(!hero.includes('data-home-hero-phone') && dockContact.includes('trackCookielessInteraction("phone_click", phoneSource, language)') && !hero.includes('trackMarketingInteraction("phone_click"'), "Mobile call uses its existing source; delegated Pixel is single");
const switchSource = read("src/components/site/LanguageSwitch.tsx");
assert(switchSource.includes('<details') && switchSource.includes('<summary') && switchSource.includes('aria-label={label + ": " + LABELS[language]}') &&
       switchSource.includes('Link') && switchSource.includes('preload="intent"') && switchSource.includes('hrefLang={code}') &&
       switchSource.includes('trackCookielessInteraction("nav_click", source + "_" + code, language)'),
       "Native compact disclosure must preserve accessible router links and the existing interaction");

assert(!hero.includes("data-home-hero-desktop-phone") && dockContact.includes("data-home-dock-phone") && dockContact.includes("PHONE_PRETTY"), "Contact has the canonical phone without a duplicate in Hero");

assert(header.includes('<MobileDock desktopHome standaloneHome={standaloneHome || homeSectionLinks} onApplicationOpen=') && english.includes('variant="en" desktopHome'),"Both locales reuse the same navigation component");
const bilingualSidebarCss = read("src/components/site/home-desktop-sidebar.css");
assert(dock.includes("const homeSidebar = desktopHome && homeDock") &&
       dock.includes("data-home-sidebar={language}") && english.includes('data-home-sidebar-layout="en"') &&
       bilingualSidebarCss.includes("background-repeat: no-repeat") &&
       bilingualSidebarCss.includes("[data-home-sidebar-layout] .mobile-dock[data-home-dock]") &&
       bilingualSidebarCss.includes("position: fixed; inset: 0 auto 0 0"),
       "Both desktop home locales show the shared, fixed sidebar while the compact mobile dock stays independent");
assert(css.includes('[data-state="open"]:not(.one-row-menu)') && oneRowCss.includes('z-index: 54; background:'), "More menu keeps its desktop dock visible while other dialogs retain their own layer");

assert(oneRowCss.includes('justify-content: space-between') && oneRowCss.includes('data-one-row-desktop-only') && dock.includes('data-dock-contact-trigger'), "Desktop shows a single row with Contact and additional direct sections");
assert(oneRowCss.includes('.mobile-dock[data-one-row-dock] .mobile-dock-item.is-active') && oneRowCss.includes('--one-row-active: #ffa414'), "Current section uses the approved orange chip in both languages");
