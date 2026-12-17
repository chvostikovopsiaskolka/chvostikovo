import "@/components/site/home-desktop-sidebar.css";
import { MobileDock } from "@/components/site/MobileDock";
import { HomeAria } from "@/components/site/HomeAria";
import { DAYCARE_VACCINES_SK, DAYCARE_VACCINES_EN } from "@/content/home-faq";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import leadAriaHead from "@/assets/aria-fluffy-head.webp";
import {
  Heart,
  Moon,
  Users,
} from "lucide-react";
import { DaycareCheck } from "@/components/site/DaycareCheck";
import { Footer } from "@/components/site/Contact";
import { AriaLeadAssistant } from "@/components/site/AriaLeadAssistant";
import { AriaPuppyChecker } from "@/components/site/AriaPuppyChecker";
import { PuppyCheckerCallout } from "@/components/site/PuppyCheckerCallout";
import { DantePricingCallout } from "@/components/site/DantePricingCallout";
import { FaqAnswer } from "@/components/site/ContextFaq";
import type { PuppyCheckInput } from "@/lib/inquiry";
import { LEAD_STEP_INTERESTS } from "@/components/site/LeadStepForm";
import { DaycarePricingCards, DaycareTaxiNote, FirstVisitCards, FirstVisitInlineForm } from "@/components/site/Info";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { HomePuppyPerspective } from "@/components/site/HomePuppyPerspective";
import { FriendshipFeature } from "@/components/site/FriendshipFeature";
import { PawTrailBackground } from "@/components/site/PawTrailBackground";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm } from "@/components/site/LeadStepForm";
import { FormDialog } from "@/components/site/FormDialog";
import { Reviews } from "@/components/site/Reviews";
import { REVIEWS } from "@/content/site";
import { REVIEWS_EN } from "@/content/reviews-en";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

const BASE_URL = "https://chvostikovo.sk";
export const PUPPY_PATHS = { sk: "/psia-skolka-pre-steniatka/", en: "/en/puppy-daycare-kosice/" } as const;
const englishTitle = "Puppy daycare in Košice: when can puppies start? | Chvostíkovo";
const englishDescription = "Find out when your puppy can start daycare in Košice, what vaccinations are needed and how to arrange a free introductory visit.";
const PUPPY_VISIT_START_EN = "If daycare is a good fit, we recommend starting once a week, twice at most, with at least one day off between visits.";
const FAQ_EN = [
  {q:"At what age can my puppy start daycare?",a:"We accept puppies from around four months, depending on their readiness and vaccinations. We check the vaccination record at a free introductory visit and decide about admission afterwards."},
  {q:"What vaccinations does my puppy need?",a:DAYCARE_VACCINES_EN+" If you are unsure, ask us and we will go through the details with you."},
  {q:"Does my puppy need to be used to other dogs?",a:"No. The introductory visit lets us see how your puppy responds to other dogs, people and a new setting. We tailor the next steps to your puppy."},
  {q:"What if my puppy is worried around bigger dogs?",a:"At the introductory visit we observe your puppy and the other dogs. We never force introductions and only proceed if the group is a good fit."},
  {q:"Do puppies play all day?",a:"No. Activity and play are only part of the day. Settling down and resting around other dogs are just as important."},
  {q:"How often should my puppy go to daycare?",a:PUPPY_VISIT_START_EN+" We adapt the pace to how comfortable your puppy is in the group."},
];
const BENEFITS_EN = [
  {title:"Meets other dogs", text:"Puppies get to meet other dogs at their own pace. They can watch first and join in when they are comfortable."},
  {title:"Discovers the world away from home",text:"We introduce new people and surroundings gradually, guided by what your puppy can comfortably handle."},
  {title:"Enjoys both play and rest",text:"We alternate activity and breaks. Your puppy has time and space to settle, even with other dogs around."},
];
const OG_IMAGE = BASE_URL + "/og-image.png";
const title = "Psia škôlka pre šteniatka v Košiciach: kedy začať? | Chvostíkovo";
const description =
  "Kedy môže šteniatko do psej škôlky v Košiciach? Približne od 4 mesiacov, po kompletnom očkovaní. Overte si podmienky a dohodnite si úvodnú návštevu.";

const PUPPY_VISIT_START = "Ak šteniatku škôlka vyhovuje, odporúčame začať jednou návštevou týždenne, najviac dvomi, s aspoň jedným voľným dňom medzi nimi.";
const FAQ = [
  {
    q: "Od akého veku môže šteniatko navštevovať psiu škôlku?",
    a: "Šteniatka prijímame približne od štyroch mesiacov, podľa ich pripravenosti a platného očkovania. Najprv si dohodneme bezplatnú úvodnú návštevu a skontrolujeme očkovací preukaz. O prijatí rozhodneme po návšteve.",
  },
  {
    q: "Aké očkovania potrebuje šteniatko do psej škôlky?",
    a: DAYCARE_VACCINES_SK + " Ak si nie ste istí, pokojne nám napíšte a prejdeme to spolu.",
  },
  {
    q: "Musí byť moje šteniatko zvyknuté na iných psov?",
    a: "Nemusí. Práve úvodná návšteva nám pomôže zistiť, ako reaguje na ostatných psov, ľudí a nové prostredie. Ďalší postup prispôsobíme konkrétnemu šteniatku.",
  },
  {
    q: "Nebude sa moje šteniatko báť veľkých psov?",
    a: "Rozumieme, že pri malom šteniatku môžete mať zo stretnutia s väčšími psami obavy. Preto začíname úvodnou návštevou, pri ktorej sledujeme jeho reakcie aj správanie ostatných psov. Zoznamovanie nenútime a ďalší postup nastavíme podľa toho, ako sa šteniatko cíti a či mu kolektív vyhovuje.",
  },
  {
    q: "Hrajú sa šteniatka celý deň?",
    a: "Nie. Pohyb a hra sú iba časť dňa. Rovnako dôležité je, aby sa šteniatko vedelo pri ostatných psoch upokojiť a oddýchnuť si.",
  },
  {
    q: "Ako často má šteniatko chodiť do psej škôlky?",
    a: PUPPY_VISIT_START + " Tempo prispôsobujeme tomu, ako sa šteniatko v kolektíve cíti a čo už zvláda.",
  },
];

const PUPPY_REVIEW_NAMES = ["Ján & Max", "Dominika & Eros"];
const PUPPY_REVIEWS = [
  ...PUPPY_REVIEW_NAMES.flatMap((name) => REVIEWS.filter((review) => review.name === name)),
  ...REVIEWS.filter((review) => !PUPPY_REVIEW_NAMES.includes(review.name)),
];

const BENEFITS = [
  {
    icon: Users,
    title: "Spoznáva psích kamošov",
    text: "Zoznamuje sa s ostatnými psami vlastným tempom. Najprv môže len pozorovať a do hry sa pridá, keď sa na to cíti.",
  },
  {
    icon: Heart,
    title: "Objavuje svet aj mimo domova",
    text: "Spoznáva nových ľudí a prostredie mimo domova. Sledujeme, čo zvláda v pohode, a podľa toho ho postupne zapájame.",
  },
  {
    icon: Moon,
    title: "Užije si hru aj oddych",
    text: "Hru a pohyb striedame s prestávkami. Keď potrebuje pokoj, má priestor oddýchnuť si aj v prítomnosti ostatných psíkov.",
  },
];

export function puppyPageHead(language: "sk" | "en") {
  const en = language === "en";
  const pageUrl = BASE_URL + PUPPY_PATHS[language];
  const localizedTitle = en ? englishTitle : title;
  const localizedDescription = en ? englishDescription : description;
  return {
    meta: [
      { title: localizedTitle },
      { name: "description", content: localizedDescription },
      { name: "robots", content: "index, follow" },
      { property: "og:locale", content: en ? "en_GB" : "sk_SK" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:title", content: localizedTitle },
      { property: "og:description", content: localizedDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: pageUrl },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: en ? "Chvostíkovo puppy daycare in Košice" : "Chvostíkovo - psia škôlka pre šteniatka v Košiciach" },
      { name: "twitter:title", content: localizedTitle },
      { name: "twitter:description", content: localizedDescription },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: pageUrl }, ...(["sk","en","x-default"] as const).map(hrefLang => ({rel:"alternate", hrefLang, href:BASE_URL + PUPPY_PATHS[hrefLang === "en" ? "en" : "sk"]}))],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: (en ? FAQ_EN : FAQ).map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }),
      },
    ],
  };
}

export const Route = createFileRoute("/psia-skolka-pre-steniatka")({
  head: () => puppyPageHead("sk"),
  component: PuppyDaycarePage,
});

export function PuppyDaycarePage({ language = "sk" }: { language?: "sk" | "en" } = {}) {
  const en = language === "en";
  const t = (sk: string, english: string) => en ? english : sk;
  const faq = en ? FAQ_EN : FAQ;
  const visitHeading = t(FIRST_VISIT_HEADING,"Free introductory visit");
  const visitSubtitle = t(FIRST_VISIT_SUBHEADING,"Send us a short enquiry and we’ll arrange a visit with you.");
  const puppyNavigation = [
    {id:"aria-puppy-check",label:t("Overenie","Check")},
    {id:"puppy-first-visit",label:t("Prvá návšteva","First visit")},
    {id:"puppy-pricing",label:t("Cenník","Prices")},
    {id:"puppy-faq",label:t("Otázky","FAQ")},
    {id:"puppy-perspective",label:t("Náš pohľad","Our approach")},
    {id:"puppy-benefits",label:t("Prečo škôlka","Why daycare")},
    {id:"puppy-gallery",label:t("Fotky","Photos")},
    {id:"puppy-bottom-contact",label:t("Kontakt","Contact")},
  ];
  const [formOpen, setFormOpen] = useState(false);
  const [formSource, setFormSource] = useState("puppy_landing_modal");
  const [puppyCheck, setPuppyCheck] = useState<PuppyCheckInput | undefined>(undefined);
  const [formPreset, setFormPreset] = useState<string | undefined>(undefined);
  const landingRef = useRef<HTMLDivElement>(null);

  // Reserve the actual collapsed floating launcher, not the height of its
  // zero-height dock. Keep the last footer link above the speech and portrait.
  useEffect(() => {
    const root = landingRef.current;
    if (!root || formOpen) return;
    const guide = root.querySelector<HTMLElement>("[data-aria-guide]");
    if (!guide) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (guide.querySelector("[data-aria-chat-lead], [data-aria-panel]")) return;
      const boxes = [guide, ...guide.querySelectorAll<HTMLElement>("[data-aria-message], [data-aria-chat-trigger]")].map(el => el.getBoundingClientRect());
      const top = Math.min(...boxes.filter(box => box.height > 0).map(box => box.top));
      if (Number.isFinite(top)) root.style.setProperty("--puppy-aria-clearance", `${Math.max(136, Math.ceil(window.innerHeight - top + 20))}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    resize?.observe(guide);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    schedule();
    return () => {
      resize?.disconnect();
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [formOpen]);

  function openForm(source: string) {
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setFormSource(source);
    setFormPreset(undefined);
    setPuppyCheck(undefined);
    setFormOpen(true);
  }

  function openAriaInfo() {
    const source = "puppy_landing_aria_info";
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setFormSource(source);
    setFormPreset(LEAD_STEP_INTERESTS[0].value);
    setPuppyCheck(undefined);
    setFormOpen(true);
  }

  function openPuppyContact(details: PuppyCheckInput, infoOnly = false) {
    const source = infoOnly ? "puppy_landing_checker_info" : "puppy_landing_checker_eligible";
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setFormSource(source);
    setFormPreset(infoOnly ? LEAD_STEP_INTERESTS[0].value : "Mám záujem o škôlku pre šteniatko");
    setPuppyCheck(details);
    setFormOpen(true);
  }

  return (
    <div ref={landingRef} className="aria-brand-experiment lead-brand-live min-h-screen overflow-x-clip bg-background [&>footer]:pb-[var(--puppy-aria-clearance,180px)]" data-puppy-landing data-home-sidebar-layout={language}>
      <MobileDock language={language} variant="puppy" desktopHome subpage={{
        heading:t("Škôlka pre šteniatka","Puppy daycare"), path:PUPPY_PATHS[language],
        sections:puppyNavigation, languagePaths:PUPPY_PATHS, visit:()=>openForm("puppy_landing_sidebar_visit"),
      }} />
      {en ? (!formOpen && <HomeAria language="en" trackingPrefix="puppy_landing_en_aria" usePublicPanel />) : <AriaLeadAssistant
        trackingPrefix="puppy_landing_aria"
        requirementsSectionId="puppy-first-visit"
        leadChat
        compactPricingLauncher
        useHomeLauncher
        minimizeOutsideHero
        useRefinedBubbles
        sectionNavigation
        portraitSrc={leadAriaHead}
        hidePuppyQuestion
        anchorOverrides={{
          "lead-benefits": "puppy-benefits",
          "lead-first-visit": "puppy-first-visit",
          "lead-faq": "puppy-faq",
          "aria-mosaic": "puppy-gallery",
        }}
        onOpenInfo={openAriaInfo}
        onOpenInterest={() => openForm("puppy_landing_aria_interest")}
        onOpenPuppyChecker={() => document.getElementById("aria-puppy-check")?.scrollIntoView({ block: "start" })}
        hidden={formOpen}
      />}

      <main data-marketing-section-rhythm="refined">
        <section id="top" data-puppy-hero className="hero-safe-top relative overflow-hidden bg-white pt-3 pb-6 sm:pt-5 sm:pb-10 lg:pt-8">
          <PawTrailBackground landingBottomPaws />
          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center">
            <div className="mx-auto flex w-full max-w-[640px] min-w-0 flex-col items-center pt-1 sm:pt-3 lg:max-w-[44rem]">
              <h1 data-marketing-hero-title className="w-full text-[clamp(22px,6.6vw,29px)] leading-[1.08] tracking-[-0.03em] text-[#ffa414] sm:text-3xl lg:text-[clamp(26px,3.8svh,38px)]">
                {t("Kedy môže šteniatko","When can my puppy")}{" "}
                <span data-puppy-title-second className="mt-1 block text-[#b82e7f] sm:mt-2">{t("začať chodiť do škôlky?","start dog daycare?")}</span>
              </h1>
              <ul role="list" data-puppy-hero-conditions className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-bold text-forest sm:text-base">
                <li className="inline-flex items-center gap-1.5"><DaycareCheck /> {t("Od 4 mesiacov","From 4 months")}</li>
                <li className="inline-flex items-center gap-1.5"><DaycareCheck /> {t("Kompletné očkovanie","Fully vaccinated")}</li>
              </ul>
              <p data-puppy-hero-admission className="mt-2 max-w-md text-xs leading-relaxed text-forest/85 sm:text-sm">{t("O prijatí rozhodneme po úvodnej návšteve podľa pripravenosti šteniatka a kontroly očkovania.","We decide about admission after an introductory visit, based on your puppy’s readiness and vaccination record.")}</p>
            </div>
            <div className="mx-auto mt-4 w-full max-w-[min(640px,70svh)] text-center sm:mt-5">
              <AriaPuppyChecker
                campaignHero
                language={language}
                intro={<PuppyCheckerCallout portrait="monty" language={language} />}
                trackingSource="puppy_landing_checker"
                onInterest={(details) => openPuppyContact(details)}
                onInfo={(details) => openPuppyContact(details, true)}
              />
            </div>
          </div>
        </section>

        <Reviews language={language} reviews={en ? REVIEWS_EN : PUPPY_REVIEWS} variant="lead" reviewGroup="upper" />

        <HomePuppyPerspective language={language} detail={<>
          <div>
            <h3 className="font-display font-bold">{t("Nové skúsenosti vlastným tempom","New experiences at their own pace")}</h3>
            <p className="mt-1">{en ? <>Daycare helps puppies <strong>meet other dogs</strong> and have new experiences away from home. <strong>We alternate play, movement and rest</strong> to suit what each puppy can manage, without overwhelming them physically or mentally.</> : <>Škôlka pomáha šteniatkam <strong>spoznávať psích kamošov</strong> a získavať skúsenosti aj mimo domova. <strong>Hru, pohyb a oddych striedame</strong> podľa toho, čo šteniatko zvláda, aby sme ho nepreťažili fyzicky ani mentálne.</>}</p>
          </div>
          <div>
            <h3 className="font-display font-bold">{t("Ako často chodiť do škôlky?","How often should puppies attend?")}</h3>
            <p className="mt-1">{en ? <>Daycare is a supplement to <strong>walks, learning to be independent and spending time with you</strong>, not a replacement. {PUPPY_VISIT_START_EN} We adapt the pace as your puppy settles in.</> : <>Škôlka je doplnok. <strong>Nenahrádza prechádzky, tréning samostatnosti ani čas s vami.</strong> {PUPPY_VISIT_START} Ďalšie tempo nastavíme podľa toho, ako sa u nás cíti.</>}</p>
          </div>
        </>} />

        <section id="puppy-first-visit" className="relative scroll-mt-24 overflow-hidden bg-[#91406b] py-10 text-cream sm:py-14">
          <SectionAmbientPaws tone="dark" />
          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center">
            <div data-first-visit-intro className="text-center">
              <h2 className="font-display text-3xl font-bold sm:text-4xl">{t("Prvá návšteva v 3 krokoch","Your first visit in three steps")}</h2>
              <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-white/85 sm:text-base">{t("Najprv sa spolu zoznámime a zistíme, či sa váš psík bude u nás cítiť dobre.","First we get to know your puppy and see if they feel comfortable with us.")}</p>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">{en ? <>We accept puppies from around four months, if they are ready for a group and have <strong className="font-bold text-white">valid vaccinations</strong>.</> : <>Šteniatka prijímame do škôlky približne od štyroch mesiacov, ak sú na skupinu pripravené a majú <strong className="font-bold text-white">platné očkovanie</strong>.</>}</p>
            </div>
            <FirstVisitCards language={language} />
          </div>
        </section>

        <section id="puppy-pricing" aria-labelledby="puppy-pricing-title" className="relative scroll-mt-24 overflow-hidden bg-[#ffe7bd] py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-5xl px-4">
            <DantePricingCallout campaign headingId="puppy-pricing-title" heading={t("Koľko stojí deň v škôlke?","How much does a day at daycare cost?")} />
            <div className="mx-auto mt-6 max-w-3xl sm:mt-8"><DaycarePricingCards campaign language={language} onInterest={(plan) => openForm(`puppy_pricing_interest_${plan}`)} /><DaycareTaxiNote campaign language={language} /></div>
          </div>
        </section>

        <Reviews language={language} reviews={en ? REVIEWS_EN : PUPPY_REVIEWS} variant="after-pricing" reviewGroup="lower" depthLower />

        <section id="puppy-benefits" className="relative scroll-mt-20 overflow-hidden bg-card py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
            <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">
              {t("Prečo šteniatku prospieva škôlka","Why daycare can help your puppy")}
            </p>
            <h2 className="section-title mx-auto mt-2 max-w-3xl text-3xl sm:text-4xl">
              {t("Tu sa začínajú nové kamarátstva","Where new friendships begin")}
            </h2>

            <div className="mt-7 grid gap-3 md:grid-cols-3">
              {BENEFITS.map(({ icon: Icon, title: benefitTitle, text }, index) => (
                <article
                  key={benefitTitle}
                  className="flex h-full flex-col rounded-3xl bg-[#fff0d5] p-4 text-left ring-1 ring-[#ffa414]/20 sm:p-5"
                >
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-[#ffa414] text-[#26322b]">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-3 font-display text-base font-bold text-[#171717]">{en ? BENEFITS_EN[index]?.title : benefitTitle}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-forest/70">{en ? BENEFITS_EN[index]?.text : text}</p>
                </article>
              ))}
            </div>


          </div>
        </section>

        <FriendshipFeature language={language} />

        <div id="puppy-gallery"><DaycarePhotoCarousel language={language} /></div>
        <FirstVisitInlineForm language={language} id="puppy-first-visit-form" monty="puppy-first-visit" trackingSource="puppy_landing_first_visit_inline" />

        <section id="puppy-faq" className="relative overflow-hidden bg-[#fff0d5] py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-4xl px-4">
            <div className="text-center">
              <h2 className="section-title text-3xl sm:text-4xl">{t("Najčastejšie otázky o šteniatkach","Puppy daycare FAQs")}</h2>
              <p className="mt-2 text-sm text-forest/65 sm:text-base">
                {t("To najdôležitejšie pred prvou návštevou.","What to know before your first visit.")}
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {faq.map((item) => (
                <details key={item.q} className="group rounded-3xl bg-card px-5 py-4 shadow-card sm:px-6"
                  onToggle={(event) => {
                    if (event.currentTarget.open) {
                      void trackCookielessInteraction("explore_daycare", "puppy_landing_faq_" + (faq.indexOf(item) + 1), language);
                    }
                  }}>
                  <summary className="cursor-pointer list-none font-display text-base font-bold text-forest marker:hidden">
                    <h3 className="m-0 flex items-center justify-between gap-3 text-inherit">
                      {item.q}
                      <span className="text-xl text-coral transition group-open:rotate-45" aria-hidden="true">+</span>
                    </h3>
                  </summary>
                  <div className="mt-4"><FaqAnswer question={item.q} answer={item.a} compact /></div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="puppy-bottom-contact" className="scroll-mt-24 bg-card py-10 sm:py-16">
          <div className="mx-auto max-w-2xl px-4">
            <div className="mx-auto mb-5 text-center">
              <h2 className="section-title text-3xl sm:text-4xl">{visitHeading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-forest/70 sm:text-base">{visitSubtitle}</p>
              <a href="#puppy-enquiry-fields" className="btn-coral mt-4 inline-flex min-h-11 items-center justify-center px-5 py-3"
                onClick={() => void trackCookielessInteraction("nav_click", "puppy_landing_bottom_jump_to_enquiry", language)}>
                {t("Dohodnúť bezplatnú úvodnú návštevu", "Arrange a free introductory visit")}
              </a>
            </div>
            <div id="puppy-enquiry-fields" data-lead-form-shell className="form-liquid-surface rounded-3xl border border-forest/10 bg-white p-4 shadow-card sm:p-6">
              <LeadStepForm language={language} trackingSource="puppy_landing_bottom" presetInterest={LEAD_STEP_INTERESTS[0].value} compact />
            </div>
          </div>
        </section>

      </main>

      <Footer language={language} />


      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={visitHeading}
        subtitle={visitSubtitle}
      >
        <LeadStepForm language={language} key={formSource} questionInHeading trackingSource={formSource}
          presetInterest={formPreset} puppyCheck={puppyCheck} />
      </FormDialog>
    </div>
  );
}
