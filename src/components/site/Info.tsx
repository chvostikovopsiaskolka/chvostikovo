import { ChvostikovoPaw } from "./ChvostikovoPaw";
import danteTaxi from "@/assets/dante-dog-taxi.webp";
import "./pricing-cards.css";
import { DaycareCheck } from "./DaycareCheck";
import { DantePricingCallout } from "./DantePricingCallout";
import { EnglishInquiryForm } from "./EnglishInquiryForm";
import { HOME_PRIMARY_FAQ_EN } from "@/content/home-faq-en";
import { miniPreviewEnabled, miniInterestHref } from "@/lib/mini-intake-preview";
import { HOME_FAQ_MERGED_IDS, HOME_FAQ_FACILITIES_ID } from "@/content/home-faq";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { Syringe, PawPrint, Droplets, HeartPulse, Check, Plus, Minus, Car, CalendarDays, ArrowRight, Phone } from "lucide-react";
import { FormDialog } from "./FormDialog";
import { HomeFaqContactForm, LongForm } from "./Forms";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm } from "./LeadStepForm";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction, trackPublicFaqOpen } from "@/lib/cookieless-interactions";
import { REQUIREMENTS, PRICING, INCLUDED, FAQ, DAYCARE_APPLICATION_PATHS, PHONE, PHONE_PRETTY, MAP_LINK, DAYCARE_LOCATION_QUESTION, VISIT_INQUIRY_TITLE, FIRST_VISIT_STEPS_SK, FIRST_VISIT_STEPS_EN, DAYCARE_VISIT_HOURS, DAYCARE_WALKS_SK, DAYCARE_WALKS_EN } from "@/content/site";
import { AdmissionVaccinationList, ARIA_PREVIEW_REQUIREMENTS, AriaHighlightedText } from "@/components/site/AriaPreviewText";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import { FirstVisitPhoto } from "./FirstVisitPhoto";
import { InquirySection } from "./InquirySection";
import { ContextFaq, FaqAnswer } from "./ContextFaq";
import { HOME_PRIMARY_FAQ, HOME_PRICE_QUESTION } from "@/content/home-faq";
export { HOME_PRIMARY_FAQ } from "@/content/home-faq";
import { DAYCARE_ELIGIBILITY_ANSWER } from "@/content/daycare-eligibility";


/** Reuse the exact approved lead answers, with native keyboard-accessible disclosure. */
export function DaycareEarlyFaq() {
  const items = [
    { q: "Pre koho je škôlka určená?", a: DAYCARE_ELIGIBILITY_ANSWER },
    ...FAQ.filter(({ q }) => q === "Bude môj psík počas dňa niekedy sám bez dozoru?"),
    ...FAQ.filter(({ q }) => q === "Prijímate aj šteniatka?"),
  ];
  return (
    <section id="home-early-faq" className="relative overflow-hidden bg-secondary py-9 sm:py-12">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-4xl px-4">
        <h2 className="section-title text-center text-2xl sm:text-3xl">Čo je dobré vedieť o škôlke?</h2>
        <div className="mt-5 space-y-3">
          {items.map(item => <details key={item.q} className="group rounded-3xl border border-forest/10 bg-card p-4 shadow-card">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-display text-sm font-bold text-forest sm:text-base">
              {item.q === "Prijímate aj šteniatka?" ? "Čo ak chcete prihlásiť šteniatko?" : item.q}<span aria-hidden="true" className="text-lg text-coral group-open:rotate-45">+</span>
            </summary>
            <div className="mt-2 border-t border-forest/10 pt-3 text-sm leading-relaxed text-forest/80">
              <FaqAnswer question={item.q} answer={item.a} />
              {item.q === "Prijímate aj šteniatka?" && (
                <a href="#aria-puppy-check" data-home-faq-puppy-cta
                  onClick={() => void trackCookielessInteraction("explore_daycare", "home_requirements_puppy_checker")}
                  className="btn-coral mt-4 inline-flex min-h-11 items-center justify-center px-5 py-3 text-center text-sm font-bold text-white">
                  Overiť pripravenosť šteniatka
                </a>
              )}
            </div>
          </details>)}
        </div>
      </div>
    </section>
  );
}

const reqIcons = [Syringe, PawPrint, Droplets, HeartPulse, CalendarDays];

// A requirements-card enquiry deliberately opens a dialog; a first-visit CTA
// below points to that page’s existing inline enquiry instead.
function RequirementsContact({ language, source, home = false, onInterest }: { language: "sk" | "en"; source: string; home?: boolean; onInterest?: (label: string) => void }) {
  const [open, setOpen] = useState(false);
  const en = language === "en";
  const interestLabel = en ? "Free first visit" : home ? "Mám záujem" : "Dohodnite si návštevu";
  const call = <a data-public-cta-secondary href={`tel:${PHONE}`} onClick={() => void trackCookielessInteraction("phone_click", source + "_phone", language)}
    className={home
      ? "inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-full px-1 text-center text-[11px] font-bold text-forest transition hover:bg-[#fff1e0] sm:text-sm"
      : "inline-flex min-h-11 min-w-0 items-center justify-center rounded-full border border-forest/20 bg-card px-1 text-center text-[11px] font-bold text-forest sm:text-sm"}
    aria-label={`${en ? "Call" : "Zavolať"} ${PHONE_PRETTY}`}>
    {home && <span data-home-admission-phone-icon className="grid size-7 shrink-0 place-items-center rounded-full bg-[#ad5000] text-white"><Phone className="size-4" aria-hidden="true" /></span>}
    {en ? PHONE_PRETTY : "Zavolať"}
  </a>;
  return <>
    <div data-admission-actions data-public-cta-pair data-public-cta-primary-first={!en && !home || undefined} className="mt-4 grid min-w-0 grid-cols-2 gap-2">
      {(en || home) && call}
      <button type="button" onClick={() => { if (onInterest) { onInterest(interestLabel); return; } trackMarketingInteraction("inquiry_cta", source, interestLabel); void trackCookielessInteraction("inquiry_cta", source, language); setOpen(true); }} className={`btn-coral inline-flex ${home ? "min-h-12" : "min-h-11"} min-w-0 items-center justify-center px-1 text-center text-[11px] font-bold sm:text-sm`}>{interestLabel}</button>
      {!en && !home && call}
    </div>
    {!onInterest && <FormDialog open={open} onOpenChange={setOpen} title={en ? "Interested in daycare?" : FIRST_VISIT_HEADING} subtitle={en ? "Fill in the enquiry form and we’ll get back to you as soon as possible." : FIRST_VISIT_SUBHEADING}>
      {en ? <EnglishInquiryForm questionInHeading trackingSource={source} /> : <LeadStepForm questionInHeading trackingSource={source} />}
    </FormDialog>}
  </>;
}

export function Requirements({ id = "podmienky", showContextFaq = false, ariaPreview = false, hideEyebrow = false, embedded = false, homeCards = false, contactSource, onContactInterest, title = "Čo musí psík spĺňať", language = "sk", applicationHref, homeEditorial=false }: { id?: string; showContextFaq?: boolean; ariaPreview?: boolean; hideEyebrow?: boolean; embedded?: boolean; homeCards?: boolean; contactSource?: string; onContactInterest?: (label: string) => void; title?: string; language?: "sk" | "en"; applicationHref?:string; homeEditorial?:boolean } = {}) {
  const Container = embedded ? "div" : "section";
  const Heading = embedded ? "h3" : "h2";
  return (
    <Container id={id} className={"relative scroll-mt-24 overflow-hidden " + (embedded ? "pt-6 sm:pt-8" : ariaPreview ? "py-10 sm:py-12" : "py-16 sm:py-20")}>
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="text-center">
          {!hideEyebrow && !homeEditorial && <span className="font-display text-sm font-semibold tracking-wide text-coral uppercase">{language === "en" ? "Admission requirements" : "Podmienky prijatia"}</span>}
          <Heading className={"section-title text-3xl sm:text-4xl " + (hideEyebrow || homeEditorial ? "" : "mt-2")}>{title}</Heading>
          <p className="mt-3 text-sm text-forest/65 sm:hidden">{language === "en" ? "Swipe to see all requirements." : "Potiahnite do strany a pozrite si všetky podmienky."}</p>
        </div>

        {/* All conditions remain visible and swipeable on mobile; two-column grid from sm upwards. */}
        <div role="region" aria-label={language === "en" ? "Admission requirements – swipe sideways" : "Podmienky prijatia – posúvajte do strany"} tabIndex={0} className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0">
          {(language === "en" ? [{title:"Vaccination and prevention",text:"A valid vaccination record is required for rabies, kennel cough and infectious diseases (DHPPi: distemper, infectious hepatitis, parvovirus and parainfluenza; L: leptospirosis). Dogs must be regularly dewormed and protected from external parasites."},{title:"Behaviour",text:"Dogs must be non-aggressive towards people and other dogs. We cannot accept aggressive dogs, unsuitable behaviour or dogs considered dangerous or difficult to manage in a group."},{title:"Hygiene",text:"Dogs need basic indoor toilet habits, taking puppies’ age and development into account. Owners must walk their dog before arrival. Dogs have regular toilet breaks according to their needs."},{title:"Health",text:"Dogs must be free of contagious diseases and healthy enough to participate safely in group daycare. Please inform us of chronic conditions in advance. Female dogs cannot attend while in heat."},{title:"Introductory visit",text:"Please arrange the introductory visit before you come. Call us or fill in the form and we’ll get back to you to agree a date."}] : ariaPreview ? ARIA_PREVIEW_REQUIREMENTS : REQUIREMENTS).map((r, i) => {
            const Icon = reqIcons[i]!;
            return (
              <article key={r.title} data-requirements-first-visit={i === 4 || undefined} className={"w-[86%] shrink-0 snap-start rounded-3xl border border-forest/10 bg-card p-6 shadow-card sm:w-auto sm:shrink sm:p-7" + (i === 4 ? " lg:col-span-2" : "")}>
                <div className="flex items-center gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-forest">
                    {i === 1 ? <ChvostikovoPaw className="size-6" outline /> : <Icon className="size-6" strokeWidth={2} aria-hidden />}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#ffa414] sm:text-xl">{r.title}</h3>
                </div>
                {language === "sk" && i === 0 ? (
                  <div data-home-admission-vaccines><AdmissionVaccinationList className="mt-4 space-y-2 text-sm leading-snug text-forest/80" /></div>
                ) : homeCards && language === "sk" && i === 2 ? (
                  <div className="mt-4 space-y-2 text-sm leading-snug text-forest/80" data-home-admission-hygiene>
                    <p>Psík musí mať základné hygienické návyky v interiéri.<br />
                      <strong className="font-bold text-[#954400]">Pri šteniatkach prihliadame na ich vek a vývoj.</strong>
                    </p>
                    <p><strong className="font-bold text-forest">Majiteľ je povinný</strong> psa ráno vyvenčiť pred príchodom do škôlky.</p>
                    <p><strong className="font-bold text-forest">{DAYCARE_WALKS_SK}</strong></p>
                  </div>
                ) : homeEditorial && i === 1 ? (
                  <ul data-home-behaviour-list className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-forest/80">
                    {r.text.match(/[^.!?]+[.!?]?/g)?.map((sentence)=><li key={sentence}><AriaHighlightedText text={sentence.trim()}/></li>)}
                  </ul>
                ) : i === 2 ? (
                  <div className="mt-4 space-y-2 text-[0.95rem] leading-relaxed text-forest/80">
                    <p><AriaHighlightedText text={r.text.replace(language === "en" ? DAYCARE_WALKS_EN : DAYCARE_WALKS_SK, "").trim()} /></p>
                    <p><strong className="font-bold text-forest">{language === "en" ? DAYCARE_WALKS_EN : DAYCARE_WALKS_SK}</strong></p>
                  </div>
                ) : <p className="mt-4 text-[0.95rem] leading-relaxed text-forest/80"><AriaHighlightedText text={r.text} /></p>}
                {i === 4 && (applicationHref ? <div className="mt-5 text-center"><a href={applicationHref} className="btn-coral inline-flex min-h-11 items-center justify-center">{language==="en"?"Apply for daycare":"Mám záujem"}</a></div> : contactSource && <RequirementsContact language={language} source={contactSource} {...(onContactInterest ? { onInterest: onContactInterest } : {})} home={homeCards && language === "sk"} />)}
              </article>
            );
          })}
        </div>
        {showContextFaq && <div className="mx-auto mt-6 max-w-3xl">
          <ContextFaq question="Prijímate aj šteniatka?" label="Čo ak chcete prihlásiť šteniatko?" source="home_requirements_puppy">
            <a href="#aria-puppy-check" onClick={() => void trackCookielessInteraction("explore_daycare", "home_requirements_puppy_checker")}
              className="btn-coral mt-4 inline-flex min-h-11 items-center justify-center px-5 py-3 text-center text-sm font-bold text-white shadow-card">{language === "en" ? "Check puppy readiness" : "Overiť pripravenosť šteniatka"}</a>
          </ContextFaq>
        </div>}
      </div>
    </Container>
  );
}

/** Shared presentation: identical steps/headings across HOME, LEAD, Puppy and EN. */
export function FirstVisitIntro({ language = "sk", extra }: { language?: "sk" | "en"; extra?: ReactNode }) {
  const en = language === "en";
  return <div data-first-visit-intro className="text-center">
    <h2 className="font-display text-3xl font-bold sm:text-4xl">{en ? "Your first visit in 3 steps" : "Prvá návšteva v 3 krokoch"}</h2>
    <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
      {en ? "We get to know each other and find out" : "Najprv sa spolu spoznáme a zistíme,"}<br />{en ? "whether your dog will feel comfortable with us." : "či sa váš psík bude u nás cítiť dobre."}
    </p>
    {extra}
  </div>;
}

export function FirstVisitCards({ language = "sk", phoneTrackingSource }: { language?: "sk" | "en"; phoneTrackingSource?: string | undefined } = {}) {
  const en = language === "en";
  return <ol className="mx-auto mt-10 grid max-w-5xl gap-9 text-center md:grid-cols-3 md:gap-8">
    {(en ? FIRST_VISIT_STEPS_EN : FIRST_VISIT_STEPS_SK).map((step, i) => <li key={step.title} data-first-visit-step={i + 1} className="min-w-0">
      <FirstVisitPhoto language={language} number={i + 1} />
      <h3 className="flex items-center justify-center gap-2 font-display text-lg font-bold leading-snug text-white"><span data-first-visit-number aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-coral text-sm font-bold text-forest">{String(i + 1).padStart(2, "0")}</span><span>{step.title}</span></h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-white/85">
        {step.text.split("\n").map((paragraph, p) => <p key={p}>{i <= 1 && p === 0 ? <strong>{paragraph}</strong> : <AriaHighlightedText text={paragraph} emphasisClassName="text-inherit" />}</p>)}
      </div>
      {i === 0 && phoneTrackingSource && <a data-first-visit-phone href={`tel:${PHONE}`} onClick={() => void trackCookielessInteraction("phone_click", phoneTrackingSource, language)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-display text-sm font-bold text-forest shadow-sm">{en ? "Call" : "Zavolať"} {PHONE_PRETTY}</a>}
    </li>)}
  </ol>;
}

export function FirstVisit({ language = "sk" }: { language?: "sk" | "en" } = {}) {
  return (
    <section id={language === "en" ? "en-first-visit" : "prva-navsteva"} className="relative scroll-mt-24 overflow-hidden bg-[#91406b] py-10 text-white sm:py-14">
      <SectionAmbientPaws tone="dark" />
      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <FirstVisitIntro language={language} />
        <FirstVisitCards language={language} />
      </div>
    </section>
  );
}

export function DaycareVisitHours({ language = "sk" }: { language?: "sk" | "en" } = {}) {
  const [opening, period, reservation] = DAYCARE_VISIT_HOURS[language];
  return <span data-daycare-visit-hours className="mt-2 block font-semibold text-forest">{opening}<strong data-daycare-hours-highlight className="font-bold text-[#954400]">{period}</strong>{reservation}</span>;
}

export function FirstVisitInlineForm({ language = "sk", id = "prva-navsteva-form", legacyId, trackingSource, narrowDesktop = false, monty = false, sharedVisit = false }: {
  language?: "sk" | "en"; id?: string; legacyId?: string; trackingSource?: string; narrowDesktop?: boolean; sharedVisit?: boolean; monty?: boolean | "puppy-first-visit" | "paid-first-visit";
} = {}) {
  const en = language === "en";
  return <div id={legacyId} data-first-visit-inline-form className="scroll-mt-24 bg-card pt-8">
    <InquirySection allScreens matchHero compact narrowDesktop={narrowDesktop} language={language} id={id} monty={monty} sharedVisit={sharedVisit}
      trackingSource={trackingSource ?? (en ? "en_first_visit" : "home_first_visit_interest")}
      title={en ? "Interested in a first visit?" : VISIT_INQUIRY_TITLE}
      subtitle={en ? "Fill in a short, no-obligation enquiry. We will be in touch." : undefined} />
  </div>;
}

const PRICE_BENEFITS = {
  sk: [
    ["Profesionálny a bezpečný", " celodenný dohľad"],
    ["Rodinné prostredie", ""],
    ["Venčenie na prechádzkach", " alebo vo výbehu s rozlohou až 80 m²"],
    ["Aktívny deň", " a šantenie s kamošmi"],
    ["Individuálny prístup", " ku každému psíkovi"],
    ["Pitný režim", " a zdravé mlsky"],
  ],
  en: [
    ["Professional and safe", " all-day supervision"],
    ["A family environment", ""],
    ["Walks", " or time in an outdoor run of up to 80 m²"],
    ["An active day", " and fun with friends"],
    ["Individual attention", " for every dog"],
    ["Drinking water", " and healthy treats"],
  ],
} as const;

export function DaycarePricingCards({ campaign = false, language = "sk", onInterest, firstPassNote=false }: {
  firstPassNote?: boolean;
  campaign?: boolean;
  language?: "sk" | "en";
  onInterest?: (plan: "single" | "pass") => void;
}) {
  const en = language === "en";
  const included = PRICE_BENEFITS[language];
  return (<div data-home-prices={!campaign || undefined} data-lead-prices={campaign || undefined} className="daycare-price-grid grid" data-home-single-application={!campaign && !onInterest || undefined}>
    <div className="daycare-price-paws" aria-hidden="true">
      <ChvostikovoPaw outline square /><ChvostikovoPaw outline square /><ChvostikovoPaw outline square /><ChvostikovoPaw outline square />
    </div>
    {PRICING.map((item) => {
      const plan = item.highlight ? "pass" : "single";
      return <article key={plan} data-home-price-card={!campaign ? plan : undefined} data-lead-price-card={campaign ? plan : undefined}
        className="daycare-price-card" data-plan={plan}>
        {item.highlight && <p className="daycare-price-total" data-home-pass-total={!campaign || undefined} data-lead-pass-total={campaign || undefined}><span><strong>{item.price.replace(" ", "\u00a0")}</strong> · {en ? "10 visits" : "10 vstupov"}</span></p>}
        <h3>{en ? item.highlight ? "10-visit pass" : "Single visit" : item.name}</h3>
        <p data-home-price={!campaign || undefined} data-lead-price={campaign || undefined} data-lead-price-per-day={campaign && item.highlight || undefined} className="daycare-price-amount">
          {item.highlight ? <>{Number.parseInt(item.price, 10) / 10}&nbsp;€</> : item.price.replace(" ", "\u00a0")}<span>{en ? " / day" : " / deň"}</span>
        </p>
        {firstPassNote && item.highlight && <p data-first-pass-note className="mx-auto mt-2 max-w-[28ch] text-center text-sm font-medium leading-snug">{en?"You can buy your first pass after three completed daycare visits.":"Prvú permanentku si môžete zakúpiť po troch absolvovaných návštevách škôlky."}</p>}
        {onInterest && <button type="button" className="daycare-price-cta" data-daycare-price-cta={plan} onClick={() => onInterest(plan)}>
          <span>{en ? "Free first visit" : "Mám záujem"}</span>
          <span className="daycare-price-cta-arrow" aria-hidden="true"><ArrowRight size={17} /></span>
        </button>}
        <div data-daycare-included className="daycare-price-included">
          <h4>{en ? "Included with every visit" : "Čo je v cene zahrnuté:"}</h4>
          <ul role="list">{included.map(([label, detail]) => <li key={label}><DaycareCheck /><span><strong>{label}</strong>{!campaign&&(label==="Individuálny prístup"||label==="Individual attention")?"":detail}</span></li>)}
            {(item.highlight||!campaign) && <li data-price-app-booking data-pass-app-benefit={item.highlight||undefined}>
              <DaycareCheck />
              <span>{en ? <><strong>{item.highlight?"Book a spot and see remaining visits":"Book a spot"}</strong> in the customer app.</> : <><strong>{item.highlight?"Rezervácia miesta a prehľad zostávajúcich vstupov":"Rezervácia miesta"}</strong> v zákazníckej appke.</>}</span>
            </li>}
          </ul>
        </div>
      </article>;
    })}
  </div>);
}

export function DaycareTaxiNote({ campaign = false, language = "sk" }: { campaign?: boolean; language?: "sk" | "en" }) {
  const en = language === "en";
  return <aside data-home-taxi={!campaign || undefined} data-aria-taxi={campaign || undefined} className="daycare-taxi-card">
    <img src={danteTaxi} width={800} height={533} loading="lazy" decoding="async" alt="" />
    <h3>{en ? "Dog taxi" : "Psí taxík"}</h3>
    <p className="daycare-taxi-price"><strong>{en ? "€5 / trip" : "5 € / jazda"}</strong></p>
    <p>{en ? "To or from daycare. Round trip: 2 rides (€10)." : "Do škôlky alebo zo škôlky. Tam aj späť: 2 jazdy (10 €)."}</p>
  </aside>;
}

export function Pricing({ interestMode = false, homeLayout = false, language = "sk", standaloneApplication = false }: { interestMode?: boolean; homeLayout?: boolean; language?: "sk" | "en"; standaloneApplication?: boolean } = {}) {
  const [open, setOpen] = useState(false);

  const [applicationSent, setApplicationSent] = useState(false);
  const applicationTrigger = useRef<HTMLButtonElement>(null);
  const openApplication = () => {
    void trackCookielessInteraction("nav_click", language === "en" ? "en_pricing_application" : "home_pricing_application", language);
    setApplicationSent(false);
    setOpen(true);
  };

  if (homeLayout) return (
    <section id={language === "en" ? "pricing" : "cennik"} data-home-pricing aria-labelledby="home-pricing-title" data-price-pass-apricot={language === "sk" || undefined} className="relative scroll-mt-24 overflow-hidden bg-secondary py-10 sm:py-14">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-5xl px-4">
        {language === "sk" ? (
          <DantePricingCallout headingId="home-pricing-title" heading="Koľko stojí deň v psej škôlke?" />
        ) : <>
          <h2 id="home-pricing-title" className="section-title text-center text-3xl sm:text-4xl">How much does a day at dog daycare cost?</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-forest/80 sm:text-base">Every visit includes the same care. A pass simply offers better value. <DaycareVisitHours language="en" /></p></>}
        <div data-home-pricing-columns className="mx-auto mt-6 max-w-3xl sm:mt-8">
          <DaycarePricingCards language={language} firstPassNote={standaloneApplication} />
          <DaycareTaxiNote language={language} />
          <div className="mt-5 flex w-full justify-center text-center">{standaloneApplication ? <a href={DAYCARE_APPLICATION_PATHS[language]} className="home-section-cta" data-home-pricing-application-cta onClick={()=>void trackCookielessInteraction("nav_click",language==="en"?"en_pricing_application":"home_pricing_application",language)}>{language==="en"?"Apply for daycare":"Chcem prihlásiť psíka"}<ArrowRight size={19} aria-hidden="true" /></a> : <button ref={applicationTrigger} type="button" className="home-section-cta" data-home-pricing-application-cta onClick={openApplication}>{language === "en" ? "Enrol your dog" : "Prihlásiť psíka"}<ArrowRight size={19} aria-hidden="true" /></button>}</div>
        </div>
      </div>
      {!standaloneApplication && <FormDialog open={open} onOpenChange={setOpen} returnFocusRef={applicationTrigger} hideHeader={applicationSent}
        title={language === "en" ? applicationSent ? "Application submitted" : "Daycare application" : applicationSent ? "Prihláška odoslaná" : "Prihláška do škôlky"}
        subtitle={language === "en" ? "Tell us more about your dog. We will get in touch to arrange the next steps." : "Povedzte nám viac o svojom psíkovi. Po odoslaní prihlášky sa vám ozveme a dohodneme ďalší postup."}>
        <LongForm language={language} onSent={() => setApplicationSent(true)} />
      </FormDialog>}
    </section>
  );

  return (
    <section id="cennik" className="relative scroll-mt-24 overflow-hidden py-16 sm:py-20">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="text-center">
          <span className="font-display text-sm font-semibold tracking-wide text-coral uppercase">
            Cenník
          </span>
          <h2 className="section-title mt-2 text-3xl sm:text-4xl">Cenník našich služieb</h2>
          <p className="mt-3 text-forest/80">
            V každom vstupe dostane psík to isté – nerobíme rozdiely. Permanentka je cenovo výhodnejšia. <DaycareVisitHours />
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
          {PRICING.map((p) => (
            <article
              key={p.name}
              className={`relative flex flex-col items-center rounded-3xl p-6 text-center shadow-card ${
                p.highlight ? "bg-forest text-cream ring-2 ring-coral" : "bg-card"
              }`}
            >
              <h3 className={`mt-2 text-lg ${p.highlight ? "text-cream" : "text-forest"}`}>
                {p.name}
              </h3>
              <p
                className={`mt-3 font-display text-4xl font-bold ${
                  p.highlight ? "text-cream" : "text-coral"
                }`}
              >
                {p.price}
              </p>
              {p.name === "Permanentka" ? (
                <p className={`mt-2 text-sm ${p.highlight ? "text-cream/85" : "text-forest/70"}`}>
                  10 vstupov.
                </p>
              ) : null}
              {p.highlight && (
                <span data-home-best-value className="mt-auto inline-flex max-w-full items-center justify-center whitespace-nowrap rounded-full bg-coral px-2 py-1.5 font-display text-[clamp(8px,2.2vw,12px)] font-bold tracking-[-0.02em] text-white">
                  Najvýhodnejšie. Ušetríte 50 €
                </span>
              )}
            </article>
          ))}
        </div>

        <div className="mt-6 rounded-4xl bg-card p-7 shadow-card sm:p-9 lg:mx-auto lg:max-w-2xl lg:rounded-4xl lg:bg-card lg:p-8 lg:shadow-card">
          <h3 className="text-center text-xl text-forest">
            Čo je v cene zahrnuté pri každom vstupe
          </h3>
          <ul className="mx-auto mt-6 grid max-w-3xl gap-3 text-left text-[0.95rem] sm:grid-cols-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex gap-2.5">
                <DaycareCheck />
                <span className="text-forest/85">{item}</span>
              </li>
            ))}
          </ul>

          <p className="mt-6 flex flex-nowrap items-center justify-center gap-1 rounded-2xl bg-secondary px-2 py-3 text-center font-display text-[clamp(10px,2.8vw,13px)] font-semibold leading-tight whitespace-nowrap text-forest sm:gap-2 sm:px-5 sm:text-sm lg:mx-auto lg:w-fit lg:rounded-full lg:bg-coral/10 lg:py-2">
            <Car className="size-4 shrink-0 text-coral sm:size-5" /> <span>Odvoz / vyzdvihnutie: 5 € / jazda</span>
          </p>

          <div className="mt-7 flex justify-center">
            <button type="button" onClick={() => {
              if (interestMode) {
                trackMarketingInteraction("inquiry_cta", "home_pricing_interest_20261028");
                void trackCookielessInteraction("inquiry_cta", "home_pricing_interest_20261028");
              }
              setOpen(true);
            }} className={interestMode ? "btn-coral w-full !px-1.5 !text-[clamp(10px,2.75vw,14px)] !leading-tight whitespace-nowrap sm:w-auto sm:!px-6 sm:!text-base" : "btn-coral"}>
              {interestMode ? "Mám záujem o psiu škôlku pre psíka" : "Prihláška do škôlky"}
            </button>
          </div>
        </div>

      </div>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={interestMode ? FIRST_VISIT_HEADING : "Prihláška do škôlky"}
        subtitle={interestMode ? FIRST_VISIT_SUBHEADING : "Povedzte nám viac o svojom psíkovi. Po odoslaní prihlášky sa vám ozveme a dohodneme ďalší postup."}
      >
        {interestMode ? <LeadStepForm questionInHeading trackingSource="home_pricing_interest_20261028" /> : <LongForm />}
      </FormDialog>
    </section>
  );
}

const PRIMARY_FAQ_QUESTIONS = new Set([
  "Bude môj psík počas dňa niekedy sám bez dozoru?",
  "Ako prebieha prvá návšteva psíka v škôlke?",
  "Ako zabezpečujete bezpečnosť psíkov v škôlke?",
  "Čo ak môj psík ešte nikdy nebol v kolektíve psov?",
  "Prijímate aj šteniatka?",
  "Hrajú sa psíkovia v škôlke celý deň?",
]);

const PRIMARY_FAQ = FAQ.filter((item) => PRIMARY_FAQ_QUESTIONS.has(item.q));
// Homepage has one canonical presentation. Keep the original FAQ catalogue for
// campaign/organic routes and preserve historical analytics IDs when merging topics.

const PRACTICAL_FAQ = FAQ.filter((item) => !PRIMARY_FAQ_QUESTIONS.has(item.q));

export function FaqList({ items, source, homeLayout = false, campaign = false, language = "sk" }: { items: ReadonlyArray<(typeof FAQ)[number] & { trackingId?: number; id?: string; href?: string; linkLabel?: string }>; source: string; homeLayout?: boolean; campaign?: boolean; language?: "sk" | "en" }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(()=>{
    if(!homeLayout || source!=="home" || campaign)return;
    const followFaqHash=()=>{
      const match=window.location.hash.match(/^#faq-home-(\d+)$/);if(!match)return;
      const oldId=Number(match[1]);
      if(oldId===HOME_FAQ_FACILITIES_ID){window.location.replace(language==="en"?"/en/daycare-facilities/#spaces-arrival-title":"/priestory-skolky/#spaces-arrival-title");return;}
      const id=HOME_FAQ_MERGED_IDS[oldId]??oldId;
      const index=items.findIndex(item=>item.trackingId===id);if(index<0)return;
      setOpen(index);
      if(id!==oldId)window.history.replaceState(window.history.state,"",`#faq-home-${id}`);
      requestAnimationFrame(()=>document.getElementById(`faq-home-${id}`)?.scrollIntoView({block:"start"}));
    };
    followFaqHash();window.addEventListener("hashchange",followFaqHash);return()=>window.removeEventListener("hashchange",followFaqHash);
  },[homeLayout,source,campaign,language,items]);

  return (
    <div className="mt-8 space-y-3">
      {items.map((f, i) => (
        <div key={f.q} data-lead-faq={campaign ? f.id : undefined} className="overflow-hidden rounded-[2rem] bg-card shadow-card">
          <h3 className="m-0"><button
            type="button"
            aria-expanded={open === i}
            aria-controls={`faq-${source}-${f.trackingId ?? f.id ?? i}`}
            onClick={() => {
              if (open !== i) {
                if (campaign && f.id) void trackPublicFaqOpen("lead", f.id, language);
                else if (source === "home" && f.trackingId) void trackPublicFaqOpen("home", f.trackingId, language);
                else if (!campaign) void trackCookielessInteraction("explore_daycare", `faq_${source}_${f.trackingId ?? i + 1}`, language);
              }
              setOpen(open === i ? null : i);
            }}
            className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left font-display text-[1.05rem] font-bold leading-snug text-forest sm:px-6 sm:py-5 sm:text-lg"
          >
            {f.q}
            <span className="flex shrink-0 items-center justify-center text-coral">
              {open === i ? <Minus className="size-5" /> : <Plus className="size-5" />}
            </span>
          </button></h3>
            <div id={`faq-${source}-${f.trackingId ?? f.id ?? i}`} hidden={open !== i} data-faq-answer className="px-5 pb-5 text-left text-[0.95rem] leading-relaxed text-forest/80 sm:px-6 sm:pb-6">
              <FaqAnswer question={f.q} answer={f.a} />
              {(f.q === DAYCARE_LOCATION_QUESTION || f.trackingId === 12) && <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center font-semibold text-coral-dark underline underline-offset-2">{language === "en" ? "Open in Google Maps" : "Otvoriť v Google Maps"}</a>}
              {f.trackingId === 16 && <a className="mt-3 inline-block underline underline-offset-4" href={language === "en" ? "#requirements" : "#podmienky"}>{language === "en" ? "See admission requirements" : "Pozrite si podmienky prijatia"}</a>}
              {campaign && f.href && <a href={f.href} className={"mt-4 inline-flex min-h-11 items-center justify-center text-center font-semibold " + (f.id === "puppies" ? "btn-coral w-full px-4 py-3" : "text-coral-dark underline underline-offset-2")}>{f.linkLabel}</a>}
              {homeLayout && !campaign && f.trackingId === 7 && (
                <a href={language==="en"?"/en/puppy-daycare-kosice/":"/psia-skolka-pre-steniatka"} onClick={()=>void trackCookielessInteraction("explore_daycare","home_requirements_puppy_checker",language)}
                  className="mt-4 inline-flex min-h-11 items-center font-display text-sm font-semibold text-coral underline-offset-4 hover:underline">
                  {language==="en"?"More about puppy daycare":"Viac o psej škôlke pre šteniatka"} →
                </a>
              )}
              {homeLayout && !campaign && f.trackingId===7 && miniPreviewEnabled && <a href={miniInterestHref(language)} className="mt-4 flex min-h-11 w-fit items-center font-display text-sm font-semibold text-coral">{language==="en"?"Daycare for small breeds":"Psia škôlka pre malé plemená"}</a>}
              {!homeLayout && !campaign && language === "sk" && f.q === "Prijímate aj šteniatka?" && (
                <a href="/psia-skolka-pre-steniatka" className="mt-4 inline-flex font-display text-sm font-semibold text-coral underline-offset-4 hover:underline">Viac o psej škôlke pre šteniatka →</a>
              )}
              {!campaign && (f.q === "Aký je cenník služieb?" || f.q === HOME_PRICE_QUESTION || language === "en" && f.trackingId === 8) && (
                <a
                  href={language === "en" ? "#pricing" : "/#cennik"}
                  className="mt-4 inline-flex font-display text-sm font-semibold text-coral underline-offset-4 hover:underline"
                >
                  {language === "en" ? "View prices →" : "Prejsť na cenník →"}
                </a>
              )}
            </div>
        </div>
      ))}
    </div>
  );
}

export function Faq({ homeLayout = false, language = "sk" }: { homeLayout?: boolean; language?: "sk" | "en" } = {}) {
  return (
    <section id="faq" className="relative scroll-mt-24 overflow-hidden bg-secondary/40 pt-16 pb-12 sm:pt-20 sm:pb-14">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-4xl px-4">
        <h2 className="section-title text-center text-3xl sm:text-4xl">{language === "en" ? "Frequently asked questions" : "Časté otázky"}</h2>
        <FaqList items={language === "en" ? HOME_PRIMARY_FAQ_EN : homeLayout ? HOME_PRIMARY_FAQ : PRIMARY_FAQ} source="home" homeLayout={homeLayout} language={language} />
        {!homeLayout && <div className="mt-7 flex justify-center">
          <a href="/#faq" className="btn-coral">
            Viac častých otázok
          </a>
        </div>}
        {homeLayout && <div id="faq-kontakt" data-home-faq-contact className="form-liquid-surface mx-auto mt-8 w-full max-w-lg rounded-3xl bg-card p-4 shadow-card sm:mt-10 sm:p-6 lg:max-w-none lg:p-8">
          <h3 className="mb-4 text-center font-display text-xl font-bold leading-snug text-forest sm:text-2xl">{language === "en" ? "Didn’t find the answer? Ask us." : "Nenašli ste odpoveď? Opýtajte sa nás."}</h3>
          <HomeFaqContactForm language={language} />
        </div>}
      </div>
    </section>
  );
}

export function PracticalFaq() {
  return (
    <section id="dalsie-otazky" className="relative scroll-mt-24 overflow-hidden bg-secondary/45 py-12 sm:py-14">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-4xl px-4">
        <h2 className="section-title text-center text-3xl sm:text-4xl">Ďalšie časté otázky</h2>
        <FaqList items={PRACTICAL_FAQ} source="practical" />

        <p className="mt-8 text-center text-forest/80">
          Nenašli ste odpoveď?{" "}
          <a href={`tel:${PHONE}`} className="font-semibold text-coral underline-offset-4 hover:underline">
            Zavolajte nám
          </a>
        </p>
      </div>
    </section>
  );
}
