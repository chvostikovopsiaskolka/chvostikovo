import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import leadAriaHead from "@/assets/aria-fluffy-head.webp";
import puppyHeroAria from "@/assets/puppy-hero-aria.webp";
import puppyHeroGael from "@/assets/puppy-hero-gael.webp";
import { PhotoLightbox } from "@/components/site/PhotoLightbox";
import {
  Heart,
  Moon,
  Users,
} from "lucide-react";
import { Footer } from "@/components/site/Contact";
import { AriaLeadAssistant } from "@/components/site/AriaLeadAssistant";
import { AriaPuppyChecker } from "@/components/site/AriaPuppyChecker";
import { FalcoCheckerCallout } from "@/components/site/FalcoCheckerCallout";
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
import { LeadStepForm } from "@/components/site/LeadStepForm";
import { FormDialog } from "@/components/site/FormDialog";
import { Reviews } from "@/components/site/Reviews";
import { REVIEWS } from "@/content/site";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

const BASE_URL = "https://chvostikovo.sk";
const PAGE_URL = BASE_URL + "/psia-skolka-pre-steniatka/";
const OG_IMAGE = BASE_URL + "/og-image.png";
const title = "Psia škôlka pre šteniatka v Košiciach | Chvostíkovo";
const description =
  "Psia škôlka pre šteniatka v Košiciach. Postupná socializácia, kontakt so psami a ľuďmi, pohyb aj oddych. Zistite, či je Chvostíkovo vhodné pre vaše šteniatko.";

const PUPPY_VISIT_START = "Ak šteniatku škôlka vyhovuje, odporúčame začať jednou návštevou týždenne, najviac dvomi, s aspoň jedným voľným dňom medzi nimi.";
const FAQ = [
  {
    q: "Od akého veku môže šteniatko navštevovať psiu škôlku?",
    a: "Šteniatka prijímame približne od štyroch mesiacov, podľa ich pripravenosti a platného očkovania. Najprv si dohodneme bezplatnú úvodnú návštevu a skontrolujeme očkovací preukaz. O prijatí rozhodneme po návšteve.",
  },
  {
    q: "Aké očkovania musí mať šteniatko?",
    a: "Podmienkou sú platné očkovania proti besnote, infekčným ochoreniam DHPPi+L a kotercovému kašľu. Ak si nie ste istí, pokojne nám napíšte a prejdeme to spolu.",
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
    q: "Ako často odporúčate škôlku pre šteniatko?",
    a: PUPPY_VISIT_START + " Tempo prispôsobujeme tomu, ako sa šteniatko v kolektíve cíti a čo už zvláda.",
  },
];

const PUPPY_HERO_PHOTOS = [
  { src: puppyHeroAria, alt: "Šteniatko Ária v Chvostíkove", width: 960, height: 1280, objectPosition: "50% 33%", filter: "brightness(1.05) saturate(1.08)" },
  { src: puppyHeroGael, alt: "Gael a Rocky v Chvostíkove", width: 960, height: 1280, objectPosition: "43% 4%", filter: "saturate(1.1)" },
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
    text: "Postupne sa zoznamuje s ostatnými psami a učí sa fungovať v ich spoločnosti. Nemusí sa hneď zapojiť do každej hry — môže najprv pozorovať a zoznamovať sa.",
  },
  {
    icon: Heart,
    title: "Objavuje svet aj mimo domova",
    text: "Noví ľudia, nové prostredie a bežné situácie prinášajú ďalšie skúsenosti. Pri zoznamovaní sledujeme, ako sa šteniatko cíti a čo už zvláda.",
  },
  {
    icon: Moon,
    title: "Užije si hru aj oddych",
    text: "Hra a pohyb sa striedajú s prestávkami. Aj medzi kamošmi má šteniatko priestor vydýchnuť si, oddýchnuť a nebyť stále v akcii.",
  },
];

export const Route = createFileRoute("/psia-skolka-pre-steniatka")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:locale", content: "sk_SK" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "Chvostíkovo - psia škôlka pre šteniatka v Košiciach" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }),
      },
    ],
  }),
  component: PuppyDaycarePage,
});

function PuppyDaycarePage() {
  const [heroPhotoOpen, setHeroPhotoOpen] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formSource, setFormSource] = useState("puppy_landing_modal");
  const [puppyCheck, setPuppyCheck] = useState<PuppyCheckInput | undefined>(undefined);
  const [formPreset, setFormPreset] = useState<string | undefined>(undefined);
  const landingRef = useRef<HTMLDivElement>(null);

  // Reserve the actual collapsed floating launcher, not the height of its
  // zero-height dock. Keep the last footer link above the speech and portrait.
  useEffect(() => {
    const root = landingRef.current;
    if (!root || formOpen || heroPhotoOpen !== null) return;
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
  }, [formOpen, heroPhotoOpen]);

  function openForm(source: string) {
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source);
    setFormSource(source);
    setFormPreset(undefined);
    setPuppyCheck(undefined);
    setFormOpen(true);
  }

  function openAriaInfo() {
    const source = "puppy_landing_aria_info";
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source);
    setFormSource(source);
    setFormPreset(LEAD_STEP_INTERESTS[0].value);
    setPuppyCheck(undefined);
    setFormOpen(true);
  }

  function openPuppyContact(details: PuppyCheckInput, infoOnly = false) {
    const source = infoOnly ? "puppy_landing_checker_info" : "puppy_landing_checker_eligible";
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source);
    setFormSource(source);
    setFormPreset(infoOnly ? LEAD_STEP_INTERESTS[0].value : "Mám záujem o škôlku pre šteniatko");
    setPuppyCheck(details);
    setFormOpen(true);
  }

  return (
    <div ref={landingRef} className="aria-brand-experiment lead-brand-live min-h-screen overflow-x-clip bg-background [&>footer]:pb-[var(--puppy-aria-clearance,180px)]" data-puppy-landing>
      <AriaLeadAssistant
        trackingPrefix="puppy_landing_aria"
        requirementsSectionId="puppy-first-visit"
        leadChat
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
        hidden={formOpen || heroPhotoOpen !== null}
      />

      <main data-marketing-section-rhythm>
        <section data-puppy-hero className="hero-safe-top relative overflow-hidden bg-white pt-3 pb-6 sm:pt-5 sm:pb-10 lg:pt-8">
          <PawTrailBackground landingBottomPaws />
          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center">
            <div className="mx-auto flex w-full max-w-[640px] min-w-0 flex-col items-center pt-1 sm:pt-3 lg:max-w-[44rem]">
              <p data-aria-service-badge className="inline-flex max-w-full items-center justify-center rounded-full bg-coral px-3 py-1.5 text-center font-display text-[11px] font-bold uppercase leading-tight text-[#26322b] shadow-card sm:px-5 sm:py-2 sm:text-sm">
                Psia škôlka pre šteniatka v Košiciach
              </p>
              <h1 className="w-full text-[clamp(22px,6.6vw,29px)] leading-[1.08] tracking-[-0.03em] text-[#ffa414] sm:text-3xl lg:text-[clamp(26px,3.8svh,38px)]" style={{ marginTop: 10 }}>
                Noví kamoši. Nové zážitky.
                <span data-puppy-title-second className="mt-2 block text-[#b82e7f] sm:mt-3">Deň plný objavovania.</span>
              </h1>
              <div data-puppy-hero-photos className="mx-auto mt-3 grid w-full max-w-[min(640px,70svh)] grid-cols-2 gap-2.5 sm:gap-3 lg:max-w-[min(100%,44rem,calc(68svh+1rem))] lg:gap-4 lg:[--puppy-photo-height:clamp(216px,34svh,320px)]">
                {PUPPY_HERO_PHOTOS.map((photo, index) => (
                  <button key={photo.src} data-puppy-hero-photo={index + 1} data-lead-hero-photo={index + 1} type="button"
                    aria-label={"Zobraziť fotografiu: " + photo.alt} onClick={() => setHeroPhotoOpen(index)}
                    style={{ height: "var(--puppy-photo-height, clamp(112px, min(36vw, 26svh), 260px))" }}
                    className="relative min-w-0 overflow-hidden rounded-[20px] bg-secondary shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral">
                    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="eager"
                      fetchPriority={index === 0 ? "high" : "auto"} decoding="async"
                      style={{ objectPosition: photo.objectPosition, filter: photo.filter }} className="absolute inset-0 size-full object-cover" />
                  </button>
                ))}
              </div>
              <div data-puppy-hero-pills className="mx-auto mt-3 grid w-full max-w-[min(440px,70svh)] grid-cols-[minmax(0,1.05fr)_minmax(0,.8fr)_minmax(0,1.25fr)] items-stretch gap-1.5 sm:mt-4 sm:gap-2 lg:flex lg:max-w-[min(34rem,calc(68svh+1rem))] lg:gap-3">
                {["Postupná socializácia", "Hra aj oddych", "Úvodná návšteva zadarmo"].map((item, index) => (
                  <span key={item} data-puppy-hero-pill data-lead-hero-pill={index + 1} style={{ whiteSpace: "normal" }}
                    className="flex min-w-0 items-center justify-center px-2 py-[5px] text-center font-display text-[clamp(11px,2.9vw,13px)] leading-tight lg:flex-auto lg:px-3 lg:py-2 lg:text-sm">
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="mx-auto mt-3 w-full max-w-[min(640px,70svh)] text-center">
              <AriaPuppyChecker
                campaignHero
                intro={<FalcoCheckerCallout />}
                trackingSource="puppy_landing_checker"
                onInterest={(details) => openPuppyContact(details)}
                onInfo={(details) => openPuppyContact(details, true)}
              />
            </div>
          </div>
        </section>

        <Reviews reviews={PUPPY_REVIEWS} variant="lead" reviewGroup="upper" />

        <HomePuppyPerspective portrait="monty" detail={<>
          <p>Škôlka pomáha šteniatkam spoznávať psích kamošov a získavať skúsenosti aj mimo domova. Hru, pohyb a oddych striedame podľa toho, čo šteniatko zvláda, aby sme ho nepreťažili fyzicky ani mentálne.</p>
          <p>Škôlka je doplnok. Nenahrádza prechádzky, tréning samostatnosti ani čas strávený s vami. <strong>{PUPPY_VISIT_START}</strong> Ďalšie tempo nastavíme podľa toho, ako sa u nás cíti.</p>
        </>} />

        <section id="puppy-first-visit" className="relative scroll-mt-24 overflow-hidden bg-[#91406b] py-10 text-cream sm:py-14">
          <SectionAmbientPaws tone="dark" />
          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center">
            <div data-first-visit-intro className="text-center">
              <h2 className="font-display text-3xl font-bold sm:text-4xl">Prvá návšteva v 3 krokoch</h2>
              <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-white/85 sm:text-base">Najprv sa spolu zoznámime a zistíme, či sa váš psík bude u nás cítiť dobre.</p>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">Šteniatka prijímame do škôlky približne od štyroch mesiacov, ak sú na skupinu pripravené a majú <strong className="font-bold text-white">platné očkovanie</strong>.</p>
            </div>
            <FirstVisitCards />
          </div>
        </section>
        <FirstVisitInlineForm id="puppy-first-visit-form" monty="puppy-first-visit" trackingSource="puppy_landing_first_visit_inline" />

        <section id="puppy-pricing" className="relative scroll-mt-24 overflow-hidden bg-[#ffe7bd] py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-5xl px-4">
            <h2 className="section-title text-center text-3xl sm:text-4xl">Koľko stojí deň v škôlke?</h2>
            <DantePricingCallout campaign />
            <div className="mx-auto mt-7 grid max-w-3xl grid-cols-2 items-stretch gap-3 sm:gap-6"><DaycarePricingCards campaign /><DaycareTaxiNote campaign /></div>
          </div>
        </section>

        <Reviews reviews={PUPPY_REVIEWS} variant="after-pricing" reviewGroup="lower" depthLower />

        <section id="puppy-benefits" className="relative scroll-mt-20 overflow-hidden bg-card py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
            <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">
              Prečo šteniatku prospieva škôlka
            </p>
            <h2 className="section-title mx-auto mt-2 max-w-3xl text-3xl sm:text-4xl">
              Tu sa začínajú nové kamarátstva
            </h2>

            <div className="mt-7 grid gap-3 md:grid-cols-3">
              {BENEFITS.map(({ icon: Icon, title: benefitTitle, text }) => (
                <article
                  key={benefitTitle}
                  className="flex h-full flex-col rounded-3xl bg-[#fff0d5] p-4 text-left ring-1 ring-[#ffa414]/20 sm:p-5"
                >
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-[#ffa414] text-[#26322b]">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-3 font-display text-base font-bold text-[#171717]">{benefitTitle}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-forest/70">{text}</p>
                </article>
              ))}
            </div>


          </div>
        </section>

        <FriendshipFeature />

        <div id="puppy-gallery"><DaycarePhotoCarousel /></div>

        <section id="puppy-faq" className="relative overflow-hidden bg-[#fff0d5] py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-4xl px-4">
            <div className="text-center">
              <h2 className="section-title text-3xl sm:text-4xl">Najčastejšie otázky o šteniatkach</h2>
              <p className="mt-2 text-sm text-forest/65 sm:text-base">
                To najdôležitejšie pred prvou návštevou.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="group rounded-3xl bg-card px-5 py-4 shadow-card sm:px-6"
                  onToggle={(event) => {
                    if (event.currentTarget.open) {
                      void trackCookielessInteraction("explore_daycare", "puppy_landing_faq_" + (FAQ.indexOf(item) + 1));
                    }
                  }}>
                  <summary className="cursor-pointer list-none font-display text-base font-bold text-forest marker:hidden">
                    <span className="flex items-center justify-between gap-3">
                      {item.q}
                      <span className="text-xl text-coral transition group-open:rotate-45">+</span>
                    </span>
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
              <h2 className="section-title text-3xl sm:text-4xl">Chcete sa informovať o škôlke pre šteniatka?</h2>
              <p className="mt-2 text-sm leading-relaxed text-forest/70 sm:text-base">Radi vám odpovieme na otázky o škôlke pre šteniatka.</p>
            </div>
            <div data-lead-form-shell className="form-liquid-surface rounded-3xl border border-forest/10 bg-white p-4 shadow-card sm:p-6">
              <LeadStepForm trackingSource="puppy_landing_bottom" presetInterest={LEAD_STEP_INTERESTS[0].value} contactOnly compact hideContactDescription />
            </div>
          </div>
        </section>

      </main>

      <Footer />

      <PhotoLightbox photos={PUPPY_HERO_PHOTOS} active={heroPhotoOpen} onChange={setHeroPhotoOpen} onClose={() => setHeroPhotoOpen(null)} />

      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Čo hľadáte pre svojho psíka?"
        subtitle="Vyplňte krátky nezáväzný formulár. Ozveme sa vám."
      >
        <LeadStepForm key={formSource} questionInHeading trackingSource={formSource}
          presetInterest={formPreset} puppyCheck={puppyCheck} />
      </FormDialog>
    </div>
  );
}
