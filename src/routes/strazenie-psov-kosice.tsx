import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Clock3, MapPin } from "lucide-react";
import { HomeAria } from "@/components/site/HomeAria";
import { MobileDock } from "@/components/site/MobileDock";
import { LandingMobilePricing } from "@/components/site/LandingMobilePricing";
import { FormDialog } from "@/components/site/FormDialog";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { Footer } from "@/components/site/Contact";
import { PawTrailBackground } from "@/components/site/PawTrailBackground";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { SchoolmatesFormCrown } from "@/components/site/SchoolmatesFormCrown";
import { InfoTicker } from "@/components/site/InfoTicker";
import { Reviews } from "@/components/site/Reviews";
import { DaycarePhotoCarousel, LEAD_REVIEW_GAP_PHOTOS } from "@/components/site/DaycarePhotoCarousel";
import { ChvostikovoPaw } from "@/components/site/ChvostikovoPaw";
import "./dog-sitting-visual.css";
import { FriendshipFeature } from "@/components/site/FriendshipFeature";
import { LeadStepForm } from "@/components/site/LeadStepForm";

const BASE_URL = "https://chvostikovo.sk";
const PAGE_URL = `${BASE_URL}/strazenie-psov-kosice`;
const OG_IMAGE = `${BASE_URL}/og-image.png`;
const title = "Stráženie psov Košice | Denná psia škôlka – Chvostíkovo";
const description =
  "Hľadáte stráženie psa počas práce? V Košiciach ponúkame dennú psiu škôlku Po–Pi, 7:00–17:00 na rezerváciu, pre stredné a veľké plemená. Hry, výbeh a celodenný dohľad.";

export const Route = createFileRoute("/strazenie-psov-kosice")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "Chvostíkovo – denné stráženie psov v Košiciach" },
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
          "@type": "Service",
          name: "Denné stráženie psov v Košiciach",
          serviceType: "Denná psia škôlka – stráženie psov počas dňa",
          url: PAGE_URL,
          provider: {
            "@type": "LocalBusiness",
            name: "Chvostíkovo psia škôlka",
            url: BASE_URL,
            address: {
              "@type": "PostalAddress",
              streetAddress: "Poľská 6",
              addressLocality: "Košice",
              postalCode: "040 01",
              addressCountry: "SK",
            },
          },
          areaServed: { "@type": "City", name: "Košice" },
        }),
      },
    ],
  }),
  component: DogSittingPage,
});

const DOG_SITTING_NAV = [
  { id: "dog-sitting-why", label: "Prečo škôlka" },
  { id: "dog-sitting-first-visit", label: "Prvá návšteva" },
  { id: "dog-sitting-pricing", label: "Cenník" },
  { id: "informacie", label: "Mám záujem" },
];

const MORE_LINKS = [
  { href: "/#starostlivost", title: "Ako sa staráme o psíkov", detail: "Hry, kamaráti a oddych" },
  { href: "/#cennik", title: "Cenník škôlky", detail: "Jednorazové vstupy a permanentky" },
  { href: "/#podmienky", title: "Podmienky prijatia", detail: "Čo vedieť pred prvou návštevou" },
];

function DogSittingPage() {
  const [interestOpen, setInterestOpen] = useState(false);
  const [interestSource, setInterestSource] = useState("dog_sitting_page_mobile_dock");
  function openInterest(source = "dog_sitting_page_mobile_dock") {
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source);
    setInterestSource(source);
    setInterestOpen(true);
  }

  return (
    <div className="site-brand min-h-screen overflow-x-clip bg-background" data-home-sidebar-layout="sk" data-dog-sitting-visual>
      <MobileDock variant="dog-sitting" desktopHome subpage={{
        heading: "Stráženie psíkov", path: "/strazenie-psov-kosice/",
        sections: DOG_SITTING_NAV, visit: () => openInterest("dog_sitting_sidebar_visit"),
      }} />
      {!interestOpen && <HomeAria trackingPrefix="dog_sitting_aria" />}
      <main data-marketing-section-rhythm="refined">
        <section id="top" data-dog-sitting-hero className="hero-safe-top relative overflow-hidden pt-7 sm:pt-9 lg:pt-20">
          <PawTrailBackground landingBottomPaws />
          <div className="relative z-10 mx-auto grid min-w-0 grid-cols-[minmax(0,1fr)] max-w-6xl items-start gap-8 px-4 pb-8 pt-2 sm:gap-9 sm:pb-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:py-10">
            <div className="min-w-0 max-w-2xl text-center">
              <p className="dog-sitting-eyebrow">
                Denná starostlivosť o stredných a veľkých psíkov
              </p>
              <h1 data-marketing-hero-title className="mt-3 text-[clamp(28px,7vw,39px)] sm:text-[46px] lg:text-[clamp(2.4rem,4.2vw,3.5rem)] leading-[1.06] tracking-[-0.035em] text-forest">
                Denné stráženie psov <span className="block text-coral-dark">v Košiciach</span>
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-forest/85 sm:text-lg">
                Kým ste v práci, váš psík si v našej dennej škôlke užije pohyb,
                hry s kamarátmi aj oddych. A to všetko pod naším celodenným dohľadom.
              </p>
              <div data-dog-sitting-hero-photos className="mx-auto mt-5 grid max-w-lg grid-cols-2 gap-3">
                {LEAD_REVIEW_GAP_PHOTOS.map((photo,index) => <img key={photo.src} src={photo.src} alt={photo.alt} width={672} height={896}
                  fetchPriority={index === 0 ? "high" : "auto"} decoding="async" className="h-full w-full object-cover" />)}
              </div>
              <div className="dog-sitting-moments mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
                  <MapPin className="size-4" aria-hidden="true" /> Košice
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
                  <Clock3 className="size-4" aria-hidden="true" /> Po–Pi 7:00–17:00 · na rezerváciu
                </span>
              </div>
              <div className="hero-cta-pair hero-cta-pair-mobile mx-auto mt-5 lg:hidden">
                <a
                  href="#informacie"
                  data-marketing-event="inquiry_cta"
                  data-tracking-source="dog_sitting_page_cta"
                  className="hero-cta-primary"
                >
                  Mám záujem
                </a>
                <a href="#dog-sitting-why" className="hero-cta-secondary">
                  <span>Viac o škôlke</span>
                  <ArrowRight className="hero-cta-icon" aria-hidden="true" />
                </a>
              </div>
              <a href="#dog-sitting-why" className="hero-cta-primary hero-cta-desktop-only mx-auto mt-5 w-full max-w-[330px] gap-2">
                Viac o škôlke
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
            <div id="informacie" className="mx-auto min-w-0 w-full max-w-md scroll-mt-24 lg:mx-0 lg:self-start">
              <SchoolmatesFormCrown compact />
              <div data-lead-form-shell data-home-form-panel className="form-liquid-surface rounded-4xl border border-white/50 bg-white px-5 pt-9 pb-5 shadow-soft ring-1 ring-forest/8 backdrop-blur-[1px] lg:px-7 lg:pb-7">
                <h2 data-lead-form-intro className="text-center font-display text-xl font-bold text-forest sm:text-2xl">
                  Čo hľadáte pre svojho psíka?
                </h2>
                <p data-lead-form-intro className="mt-2 mb-4 text-center text-sm leading-relaxed text-forest/70">
                  Vyplňte krátky formulár. Ozveme sa vám.
                </p>
                <LeadStepForm questionInHeading trackingSource="dog_sitting_page_inline" />
              </div>
            </div>
          </div>
        </section>

        <InfoTicker />
        <Reviews />
        <DaycarePhotoCarousel fadeTrackEdges />

        <section id="dog-sitting-why" className="relative scroll-mt-4 overflow-hidden py-12 sm:py-16">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center">
            <span className="dog-sitting-eyebrow">Prečo Chvostíkovo?</span>
            <h2 className="section-title mt-2 text-3xl sm:text-4xl">
              Prečo si vybrať psiu škôlku namiesto stráženia na súkromí?
            </h2>
            <p className="dog-sitting-surface mx-auto mt-5 max-w-2xl px-5 py-5 leading-relaxed text-forest/80 sm:px-8">
              U nás psík nestrávi deň len čakaním, kým sa vrátite z práce. Má spoločnosť psích kamošov,
              vlastný výbeh a počas dňa sme pri ňom. Vidíme, kedy si hru užíva a kedy už potrebuje pauzu.
              Podľa toho striedame pohyb a oddych.
            </p>
            <div id="dog-sitting-first-visit" className="dog-sitting-visit mx-auto mt-7 max-w-2xl scroll-mt-4 px-5 py-6 sm:px-8">
              <div className="mb-2 flex items-center justify-center gap-2">
                <ChvostikovoPaw outline className="size-6 shrink-0 text-coral-dark" />
                <h3 className="font-display text-xl font-bold text-forest">Ako prebieha prvá návšteva?</h3>
              </div>
              <p className="mt-2 leading-relaxed text-forest/80">
                Najprv vás pozveme na bezplatnú úvodnú návštevu. Spoznáme vášho psíka, ukážeme vám priestory
                a pri zoznamovaní sledujeme, ako reaguje na prostredie a ostatných psíkov.
              </p>
            </div>
            <div className="mt-7 grid gap-3 text-left sm:grid-cols-3">
              {MORE_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="dog-sitting-surface group flex items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-secondary/35"
                >
                  <span className="min-w-0">
                    <span className="block font-display font-semibold text-forest">{link.title}</span>
                    <span className="mt-1 block text-xs text-forest/70">{link.detail}</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-coral transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </section>
        <LandingMobilePricing id="dog-sitting-pricing" allScreens onInterest={() => openInterest("dog_sitting_pricing_20261028")} />
        <FriendshipFeature ctaLabel="Toto hľadám pre svojho psíka" onCtaClick={() => openInterest("dog_sitting_friendship_20261028")} />
      </main>
      <Footer />
      <FormDialog
        open={interestOpen}
        onOpenChange={setInterestOpen}
        title="Čo hľadáte pre svojho psíka?"
        subtitle="Vyplňte krátky nezáväzný formulár. Ozveme sa vám."
      >
        <LeadStepForm questionInHeading trackingSource={interestSource} />
      </FormDialog>
    </div>
  );
}
