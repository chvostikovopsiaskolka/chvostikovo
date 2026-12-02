import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import leadHeroPhotoOne from "@/assets/lead-hero-user-1.jpg";
import leadHeroPhotoTwo from "@/assets/lead-hero-user-2.jpg";
import { PhotoLightbox } from "@/components/site/PhotoLightbox";
import {
  ArrowDown,
  Heart,
  Moon,
  Users,
} from "lucide-react";
import { Footer } from "@/components/site/Contact";
import { Header } from "@/components/site/Header";
import { AriaLeadAssistant } from "@/components/site/AriaLeadAssistant";
import { AriaPuppyChecker } from "@/components/site/AriaPuppyChecker";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { PuppyCheckInput } from "@/lib/inquiry";
import { LEAD_STEP_INTERESTS } from "@/components/site/LeadStepForm";
import { LandingMobilePricing } from "@/components/site/LandingMobilePricing";
import { InfoTicker } from "@/components/site/InfoTicker";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { FriendshipFeature } from "@/components/site/FriendshipFeature";
import { FirstVisitPhoto } from "@/components/site/FirstVisitPhoto";
import { PawTrailBackground } from "@/components/site/PawTrailBackground";
import { SchoolmatesFormCrown } from "@/components/site/SchoolmatesFormCrown";
import { LandingPracticalInfo } from "@/components/site/LandingPracticalInfo";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { LeadStepForm } from "@/components/site/LeadStepForm";
import { ContactRevealButton, FormDialog } from "@/components/site/FormDialog";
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

function scrollToBenefits() {
  trackMarketingInteraction("explore_daycare", "puppy_landing_hero");
  void trackCookielessInteraction("explore_daycare", "puppy_landing_hero");

  const target = document.getElementById("puppy-benefits");
  if (!target) return;

  const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 64;
  const top = window.scrollY + target.getBoundingClientRect().top - headerHeight - 8;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

function PuppyForm({
  source,
  className = "",
}: {
  source: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <LeadStepForm questionInHeading trackingSource={source} />
    </div>
  );
}

function PuppyDaycarePage() {
  const [heroPhotoOpen, setHeroPhotoOpen] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formSource, setFormSource] = useState("puppy_landing_modal");
  const [puppyModalOpen, setPuppyModalOpen] = useState(false);
  const [puppyCheck, setPuppyCheck] = useState<PuppyCheckInput | undefined>(undefined);
  const [formPreset, setFormPreset] = useState<string | undefined>(undefined);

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
    setPuppyModalOpen(false);
    setFormOpen(true);
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <Header landingMinimal hideMobileDock landingTrackingSource="puppy_landing_header_phone" />
      <AriaLeadAssistant
        trackingPrefix="puppy_landing_aria"
        requirementsSectionId="puppy-first-visit"
        anchorOverrides={{
          "lead-benefits": "puppy-benefits",
          "lead-first-visit": "puppy-first-visit",
          "lead-faq": "puppy-faq",
          "aria-mosaic": "puppy-gallery",
        }}
        onOpenInfo={openAriaInfo}
        onOpenInterest={() => openForm("puppy_landing_aria_interest")}
        onOpenPuppyChecker={() => setPuppyModalOpen(true)}
        hidden={formOpen || puppyModalOpen || heroPhotoOpen !== null}
      />

      <main>
        <section data-puppy-hero className="hero-safe-top relative overflow-hidden bg-white pt-3 pb-6 sm:pt-5 sm:pb-10 lg:pt-8">
          <PawTrailBackground landingBottomPaws />
          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center">
            <div className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col items-center">
              <p className="inline-flex max-w-full items-center justify-center rounded-full bg-[#ffa414] px-3 py-1.5 text-center font-display text-[11px] font-bold leading-tight text-[#26322b] sm:px-5 sm:py-2 sm:text-sm">
                Psia škôlka pre šteniatka v Košiciach
              </p>
              <h1 className="mt-3 w-full text-[clamp(27px,8.5vw,38px)] leading-[1.07] tracking-[-0.03em] text-[#a95400] sm:text-5xl lg:mt-4 lg:text-[clamp(32px,5svh,48px)]">
                Noví kamoši. Nové zážitky.
                <span className="block text-[#b82e7f]">Deň plný objavovania.</span>
              </h1>
              <div data-puppy-hero-pills data-hero-benefits className="order-1 mx-auto mt-4 flex w-full flex-wrap justify-center gap-1.5 lg:order-2 lg:mt-3 lg:flex-nowrap lg:gap-3">
                {["Postupná socializácia", "Hra aj oddych", "Úvodná návšteva zadarmo"].map((item) => (
                  <span key={item} className="rounded-lg bg-[#ffa414] px-2 py-1.5 text-center font-display text-[clamp(10px,2.9vw,13px)] font-bold leading-tight text-[#26322b] lg:flex-1 lg:px-3 lg:text-sm">
                    {item}
                  </span>
                ))}
              </div>
              <div data-puppy-hero-photos className="order-2 mx-auto mt-3 grid w-full max-w-[640px] grid-cols-2 gap-2.5 sm:gap-4 lg:order-1 lg:mt-4">
                {PUPPY_HERO_PHOTOS.map((photo, index) => (
                  <button key={photo.src} data-puppy-hero-photo={index + 1} type="button"
                    aria-label={"Zobraziť fotografiu: " + photo.alt} onClick={() => setHeroPhotoOpen(index)}
                    className="relative h-[clamp(112px,19svh,181px)] min-w-0 overflow-hidden rounded-[20px] bg-secondary shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral sm:h-56 lg:h-[clamp(216px,34svh,320px)]">
                    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="eager"
                      fetchPriority={index === 0 ? "high" : "auto"} decoding="async"
                      className="absolute inset-0 size-full object-cover object-[50%_30%] lg:object-top" />
                  </button>
                ))}
              </div>
              <div data-puppy-hero-actions className="order-3 mx-auto mt-4 flex w-full max-w-[640px] justify-center">
                <div className="hero-cta-pair hero-cta-pair-mobile lg:hidden">
                  <button type="button" onClick={() => openForm("puppy_landing_hero_interest")}
                    className="hero-cta-primary" style={{ backgroundColor: "#b82e7f" }}>
                    Mám záujem
                  </button>
                  <button type="button" onClick={scrollToBenefits} aria-controls="puppy-benefits"
                    className="hero-cta-secondary">
                    <span>Viac o škôlke</span>
                    <ArrowDown className="hero-cta-icon" aria-hidden="true" />
                  </button>
                </div>
                <button type="button" onClick={scrollToBenefits} aria-controls="puppy-benefits"
                  className="hero-cta-primary hero-cta-desktop-only w-full max-w-[640px] gap-2"
                  style={{ backgroundColor: "#ffa414", color: "#26322b" }}>
                  Viac o škôlke <ArrowDown className="size-4" aria-hidden="true" />
                </button>
              </div>
              <p className="order-4 mx-auto mt-4 max-w-[640px] rounded-[24px] bg-[#fff0d5] px-4 py-3 text-center text-sm font-medium leading-relaxed text-forest sm:text-base">
                V Chvostíkove vaše šteniatko postupne spoznáva psích kamošov, ľudí aj nové prostredie. Užije si hru aj oddych a prvé návštevy prispôsobíme tomu, ako sa u nás cíti.
              </p>
              <div className="order-5 mt-3 w-full"><LandingPracticalInfo /></div>
            </div>
            <div className="mx-auto mt-6 hidden w-full max-w-2xl lg:block">
              <SchoolmatesFormCrown compact />
              <div data-lead-form-shell className="form-liquid-surface rounded-3xl border border-white/50 bg-white/80 px-5 pt-9 pb-5 shadow-card ring-1 ring-forest/8 lg:px-7 lg:pb-7">
                <h2 data-lead-form-intro className="text-center font-display text-2xl font-bold text-forest">
                  Čo hľadáte pre svojho psíka?
                </h2>
                <p data-lead-form-intro className="mx-auto mt-2 mb-4 max-w-sm text-center text-sm leading-relaxed text-forest/75">
                  Vyplňte krátky formulár. Ozveme sa vám.
                </p>
                <PuppyForm source="puppy_landing_desktop_inline" />
              </div>
            </div>
          </div>
        </section>
        <InfoTicker />

        <section className="bg-white px-4 pt-2 pb-6 lg:hidden">
          <SchoolmatesFormCrown />
          <div className="form-liquid-surface mx-auto max-w-md rounded-3xl border border-forest/10 bg-white px-4 pt-12 pb-4 shadow-card sm:pt-14">
            <div className="mb-4 text-center">
              <p className="font-display text-xl font-bold text-forest">Čo hľadáte pre svojho psíka?</p>
              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-forest/65">
                Radi vám odpovieme na otázky o škôlke pre šteniatka.
              </p>
            </div>
            <ContactRevealButton onClick={() => openForm("puppy_landing_mobile_below_hero")} />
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
                  <h3 className="mt-3 font-display text-base font-bold text-[#b82e7f]">{benefitTitle}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-forest/70">{text}</p>
                </article>
              ))}
            </div>

            <p className="mx-auto mt-5 max-w-3xl text-sm leading-relaxed text-forest/70">
              Škôlka dopĺňa spoločné zážitky, prechádzky a tréning doma. Nenahrádza tréning samostatnosti ani čas strávený s vami.
            </p>

            <button
              type="button"
              onClick={() => openForm("puppy_landing_benefits")}
              className="btn-coral mt-7 inline-flex min-w-[270px] justify-center px-7 py-3.5 text-[15px] sm:min-w-[330px] sm:text-lg"
            >
              Toto hľadám pre svojho psíka
            </button>
          </div>
        </section>

        <Reviews reviews={PUPPY_REVIEWS} />

        <LandingMobilePricing id="puppy-pricing" allScreens onInterest={() => openForm("puppy_landing_pricing_20261028")} />

        <FriendshipFeature ctaLabel="Toto hľadám pre svojho psíka" onCtaClick={() => openForm("puppy_landing_friendship_20261028")} />

        <div id="puppy-gallery"><DaycarePhotoCarousel /></div>

        <section id="puppy-first-visit" className="relative scroll-mt-4 overflow-hidden bg-card py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto grid max-w-5xl gap-6 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">
                Kedy môže začať?
              </p>
              <h2 className="section-title mt-2 text-3xl sm:text-4xl">Najprv sa spoznáme</h2>
              <p className="mt-4 leading-relaxed text-forest/75">
                Pred pobytom v kolektíve musí mať šteniatko platné požadované očkovania: besnota, infekčné ochorenia DHPPi+L a kotercový kašeľ.
              </p>
              <p className="mt-3 leading-relaxed text-forest/75">
                Na bezplatnej úvodnej návšteve spolu zistíme, ako sa u nás cíti, a dohodneme ďalší postup.
              </p>
              <p className="mt-4 w-fit rounded-full border border-coral/30 bg-coral/10 px-4 py-2 font-display text-sm font-bold text-coral-dark">Úvodná návšteva zadarmo</p>
              <button
                type="button"
                onClick={() => openForm("puppy_landing_eligibility")}
                className="btn-coral mt-6 inline-flex"
              >
                Zistiť, či už môže prísť
              </button>
            </div>

            <div className="grid gap-8 text-center sm:grid-cols-3 sm:gap-5">
              {[
                ["1", "Porozprávame sa", "Prejdeme si detaily prihlásenia, odpovieme na vaše otázky a dohodneme úvodnú návštevu."],
                ["2", "Spoznáme sa na úvodnej návšteve", "Ukážeme vám priestory a pozrieme sa, ako šteniatko reaguje na nás, prostredie aj ostatných psov. Úvodná návšteva je zadarmo."],
                ["3", "Dohodneme prvý pobyt", "Ak mu kolektív vyhovuje, prvé návštevy prispôsobíme tomu, ako sa cíti. Počas pobytu vám pošleme fotky či videá, aby ste videli, ako sa má."],
              ].map(([number, heading, text], i) => (
                <article key={number} className="min-w-0">
                  <FirstVisitPhoto number={number ?? i + 1} image={GALLERY[[2, 0, 5][i]!]!.src} alt={GALLERY[[2, 0, 5][i]!]!.alt} />
                  <h3 className="font-display font-bold text-forest">{heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-forest/75">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>


        <AriaPuppyChecker
          onInterest={(details) => openPuppyContact(details)}
          onInfo={(details) => openPuppyContact(details, true)}
        />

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

        <section className="bg-card py-10 sm:py-16">
          <div className="mx-auto max-w-4xl px-4">
            <div data-lead-form-shell className="form-liquid-surface rounded-3xl border border-forest/10 bg-white p-5 shadow-card sm:p-8">
              <div data-lead-form-intro className="mx-auto max-w-2xl text-center">
                <h2 className="section-title text-3xl sm:text-4xl">
                  Je už vaše šteniatko pripravené na škôlku?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-forest/70 sm:text-base">
                  Radi vám odpovieme na otázky o škôlke pre šteniatka.
                </p>
              </div>

              <div className="mx-auto mt-6 max-w-md rounded-3xl bg-card p-5 shadow-card sm:p-6">
                <div className="lg:hidden">
                  <ContactRevealButton onClick={() => openForm("puppy_landing_bottom")} />
                </div>
                <div className="hidden lg:block">
                  <PuppyForm source="puppy_landing_bottom_desktop_inline" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <PhotoLightbox photos={PUPPY_HERO_PHOTOS} active={heroPhotoOpen} onChange={setHeroPhotoOpen} onClose={() => setHeroPhotoOpen(null)} />

      <Dialog open={puppyModalOpen} onOpenChange={setPuppyModalOpen}>
        <DialogContent className="form-liquid-surface max-h-[min(87dvh,780px)] w-[calc(100%-24px)] overflow-y-auto overscroll-contain rounded-3xl border border-forest/10 bg-card p-4 text-forest shadow-2xl sm:max-w-xl sm:p-6" aria-describedby={undefined}>
          <DialogTitle className="font-display text-lg font-bold text-forest">Kontrola vhodnosti šteniatka</DialogTitle>
          <AriaPuppyChecker embedded
            onInterest={(details) => openPuppyContact(details)}
            onInfo={(details) => openPuppyContact(details, true)} />
        </DialogContent>
      </Dialog>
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
