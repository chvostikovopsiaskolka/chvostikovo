import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import leadAriaHead from "@/assets/aria-fluffy-head.webp";
import leadHeroPhotoOne from "@/assets/lead-hero-user-1.jpg";
import leadHeroPhotoTwo from "@/assets/lead-hero-user-2.jpg";
import { PhotoLightbox } from "@/components/site/PhotoLightbox";
import {
  Heart,
  Moon,
  Users,
} from "lucide-react";
import { Footer } from "@/components/site/Contact";
import { AriaLeadAssistant } from "@/components/site/AriaLeadAssistant";
import { AriaPuppyChecker } from "@/components/site/AriaPuppyChecker";
import type { PuppyCheckInput } from "@/lib/inquiry";
import { LEAD_STEP_INTERESTS } from "@/components/site/LeadStepForm";
import { DaycarePricingCards, DaycareTaxiNote } from "@/components/site/Info";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { FriendshipFeature } from "@/components/site/FriendshipFeature";
import { FirstVisitPhoto } from "@/components/site/FirstVisitPhoto";
import { PawTrailBackground } from "@/components/site/PawTrailBackground";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { LeadStepForm } from "@/components/site/LeadStepForm";
import { FormDialog } from "@/components/site/FormDialog";
import { Reviews } from "@/components/site/Reviews";
import { GALLERY, REVIEWS } from "@/content/site";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

const BASE_URL = "https://chvostikovo.sk";
const PAGE_URL = BASE_URL + "/psia-skolka-pre-steniatka/";
const OG_IMAGE = BASE_URL + "/og-image.png";
const title = "Psia škôlka pre šteniatka v Košiciach | Chvostíkovo";
const description =
  "Psia škôlka pre šteniatka v Košiciach. Postupná socializácia, kontakt so psami a ľuďmi, pohyb aj oddych. Zistite, či je Chvostíkovo vhodné pre vaše šteniatko.";

const FAQ = [
  {
    q: "Od akého veku môže šteniatko navštevovať psiu škôlku?",
    a: "Nejde iba o konkrétny vek. Šteniatko musí mať splnené požadované očkovania a pred prvým pobytom absolvuje bezplatnú úvodnú návštevu, na ktorej sa pozrieme, ako sa cíti v novom prostredí a medzi psami.",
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
    a: "Ak šteniatku kolektív vyhovuje, často dáva zmysel pravidelnosť približne 1–2× týždenne. Nie je to však univerzálne pravidlo – frekvenciu prispôsobujeme povahe, veku a tomu, ako psík pobyt zvláda.",
  },
];

const PUPPY_HERO_PHOTOS = [
  { src: leadHeroPhotoOne, alt: "Spokojný psík pri hre v Chvostíkove", width: 1021, height: 1280 },
  { src: leadHeroPhotoTwo, alt: "Psí kamaráti oddychujú v priestoroch Chvostíkova", width: 959, height: 1280 },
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
            <div className="mx-auto flex w-full max-w-[640px] min-w-0 flex-col items-center pt-1 sm:pt-3">
              <p data-aria-service-badge className="inline-flex max-w-full items-center justify-center rounded-full bg-coral px-3 py-1.5 text-center font-display text-[11px] font-bold uppercase leading-tight text-[#26322b] shadow-card sm:px-5 sm:py-2 sm:text-sm">
                Psia škôlka pre šteniatka v Košiciach
              </p>
              <h1 className="w-full text-[clamp(22px,6.6vw,29px)] leading-[1.08] tracking-[-0.03em] text-[#ffa414] sm:text-3xl lg:text-[clamp(26px,3.8svh,38px)]" style={{ marginTop: 10 }}>
                Noví kamoši. Nové zážitky.
                <span data-puppy-title-second className="mt-2 block text-[#b82e7f] sm:mt-3">Deň plný objavovania.</span>
              </h1>
              <div data-puppy-hero-photos className="mx-auto mt-3 grid w-full max-w-[min(640px,70svh)] grid-cols-2 gap-2.5 sm:gap-3">
                {PUPPY_HERO_PHOTOS.map((photo, index) => (
                  <button key={photo.src} data-puppy-hero-photo={index + 1} data-lead-hero-photo={index + 1} type="button"
                    aria-label={"Zobraziť fotografiu: " + photo.alt} onClick={() => setHeroPhotoOpen(index)}
                    style={{ height: "clamp(112px, min(36vw, 26svh), 260px)" }}
                    className="relative min-w-0 overflow-hidden rounded-[20px] bg-secondary shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral">
                    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="eager"
                      fetchPriority={index === 0 ? "high" : "auto"} decoding="async"
                      className="absolute inset-0 size-full object-cover object-[50%_30%] lg:object-top" />
                  </button>
                ))}
              </div>
              <div data-puppy-hero-pills className="mx-auto mt-2 grid w-full max-w-[min(640px,70svh)] grid-cols-[minmax(0,1.05fr)_minmax(0,.8fr)_minmax(0,1.25fr)] items-stretch gap-1.5 sm:gap-2">
                {["Postupná socializácia", "Hra aj oddych", "Úvodná návšteva zadarmo"].map((item) => (
                  <span key={item} className="flex min-w-0 items-center justify-center rounded-[8px] bg-[#ffa414] px-1 py-1.5 text-center font-display text-[clamp(9px,2.55vw,13px)] font-bold leading-tight text-[#171717] sm:px-2">
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="mx-auto mt-3 w-full max-w-[min(640px,70svh)] text-left">
              <AriaPuppyChecker
                campaignHero
                trackingSource="puppy_landing_checker"
                onInterest={(details) => openPuppyContact(details)}
                onInfo={(details) => openPuppyContact(details, true)}
              />
            </div>
          </div>
        </section>

        <Reviews reviews={PUPPY_REVIEWS} variant="lead" />

        <section id="puppy-pricing" className="relative scroll-mt-24 overflow-hidden bg-[#ffe7bd] py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-5xl px-4">
            <h2 className="section-title text-center text-3xl sm:text-4xl">Koľko stojí deň v škôlke?</h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-forest/80 sm:text-base">V každom vstupe dostane psík to isté – nerobíme rozdiely. Permanentka je cenovo výhodnejšia. <strong data-pass-attendance className="mt-2 block font-bold text-forest">Podmienkou kúpy permanentky je pravidelná návšteva škôlky minimálne 2× týždenne.</strong></p>
            <div className="mx-auto mt-7 grid max-w-3xl grid-cols-2 items-stretch gap-3 sm:gap-6"><DaycarePricingCards campaign /><DaycareTaxiNote campaign /></div>
            <p className="mx-auto mt-3 text-center text-xs text-forest/80">Jednorazový vstup: pes od 6 mesiacov. Permanentka platí 2 mesiace.</p>
          </div>
        </section>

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

            <p data-puppy-benefits-note className="mx-auto mt-6 max-w-3xl rounded-3xl bg-[#ffe7bd] px-5 py-5 text-base font-bold leading-relaxed text-[#171717] shadow-card sm:px-7 sm:text-lg">
              Škôlka dopĺňa spoločné zážitky, prechádzky a tréning doma. Nenahrádza tréning samostatnosti ani čas strávený s vami.
            </p>

          </div>
        </section>

        <FriendshipFeature />

        <div id="puppy-gallery"><DaycarePhotoCarousel /></div>

        <section id="puppy-first-visit" className="relative scroll-mt-24 overflow-hidden bg-[#91406b] py-10 text-cream sm:py-14">
          <SectionAmbientPaws tone="dark" />
          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center">
            <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-soft">Kedy môže začať?</p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Prvá návšteva v 3 krokoch</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">Pred pobytom v kolektíve musí mať šteniatko platné požadované očkovania: besnota, infekčné ochorenia DHPPi+L a kotercový kašeľ.</p>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">Na bezplatnej úvodnej návšteve spolu zistíme, ako sa u nás cíti, a dohodneme ďalší postup.</p>
            <div className="mt-10 grid gap-9 text-center md:grid-cols-3 md:gap-8">
              {[
                ["1", "Porozprávame sa", "Prejdeme si detaily prihlásenia, odpovieme na vaše otázky a dohodneme úvodnú návštevu."],
                ["2", "Spoznáme sa na úvodnej návšteve", "Ukážeme vám priestory a pozrieme sa, ako šteniatko reaguje na nás, prostredie aj ostatných psov. Úvodná návšteva je zadarmo."],
                ["3", "Dohodneme prvý pobyt", "Ak mu kolektív vyhovuje, prvé návštevy prispôsobíme tomu, ako sa cíti. Počas pobytu vám pošleme fotky či videá, aby ste videli, ako sa má."],
              ].map(([number, heading, text], i) => (
                <article key={number} data-first-visit-step={i + 1} className="min-w-0">
                  <FirstVisitPhoto number={number ?? i + 1} image={GALLERY[[2, 0, 5][i]!]!.src} alt={GALLERY[[2, 0, 5][i]!]!.alt} />
                  <h3 className="font-display text-lg font-bold text-cream">{heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cream/85">{text}</p>
                </article>
              ))}
            </div>
            <button data-puppy-visit-check type="button"
              onClick={() => { void trackCookielessInteraction("explore_daycare", "puppy_landing_eligibility"); document.getElementById("aria-puppy-check")?.scrollIntoView({ block: "start" }); }}
              className="btn-coral mt-8 inline-flex w-full max-w-[340px] justify-center bg-white px-6 py-3.5">Zistite, či už môže prísť</button>
          </div>
        </section>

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
                  <p className="mt-4 text-sm leading-relaxed text-forest/75">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="puppy-bottom-contact" className="bg-card py-10 sm:py-16">
          <div className="mx-auto max-w-2xl px-4">
            <div className="mx-auto mb-5 text-center">
              <h2 className="section-title text-3xl sm:text-4xl">Je už vaše šteniatko pripravené na škôlku?</h2>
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
