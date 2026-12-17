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
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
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
    <div className="aria-brand-experiment min-h-screen overflow-x-clip bg-background" data-home-sidebar-layout="sk">
      <MobileDock variant="dog-sitting" desktopHome subpage={{
        heading: "Stráženie psíkov", path: "/strazenie-psov-kosice/",
        sections: DOG_SITTING_NAV, visit: () => openInterest("dog_sitting_sidebar_visit"),
      }} />
      {!interestOpen && <HomeAria trackingPrefix="dog_sitting_aria" />}
      <main data-marketing-section-rhythm="refined">
        <section id="top" className="hero-safe-top relative overflow-hidden pt-4 sm:pt-6 lg:pt-20">
          <PawTrailBackground landingBottomPaws />
          <div className="relative z-10 mx-auto grid min-w-0 grid-cols-[minmax(0,1fr)] max-w-6xl items-center gap-5 px-4 py-4 sm:gap-7 sm:py-5 lg:min-h-[510px] lg:grid-cols-[1.08fr_0.92fr] lg:gap-8 lg:py-3">
            <div className="min-w-0 max-w-2xl text-center lg:text-left">
              <p className="font-display text-xs font-bold uppercase tracking-[0.1em] text-coral-dark sm:text-sm">
                Denná starostlivosť o stredných a veľkých psíkov
              </p>
              <h1 className="mt-3 text-[38px] sm:text-[46px] lg:text-[clamp(2.75rem,4.2vw,3.5rem)] leading-[1.12] tracking-[-0.035em] text-forest">
                Denné stráženie psov <span className="block text-coral-dark">v Košiciach</span>
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-forest/85 sm:text-lg lg:mx-0">
                Kým ste v práci, váš psík si v našej dennej škôlke užije pohyb,
                hry s kamarátmi aj oddych. A to všetko pod naším celodenným dohľadom.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold sm:text-sm lg:hidden">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-coral px-3 py-1.5 text-white shadow-card">
                  <MapPin className="size-4" aria-hidden="true" /> Košice
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-coral px-3 py-1.5 text-white shadow-card">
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
              <a href="#dog-sitting-why" className="hero-cta-primary hero-cta-desktop-only mt-5 w-full max-w-[440px] gap-2">
                Viac o škôlke
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
            <div id="informacie" className="mx-auto min-w-0 w-full max-w-md scroll-mt-24 lg:mx-0 lg:self-start">
              <SchoolmatesFormCrown compact />
              <div data-lead-form-shell className="form-liquid-surface rounded-4xl border border-white/50 bg-white/20 px-5 pt-9 pb-5 shadow-soft ring-1 ring-forest/8 backdrop-blur-[1px] lg:px-7 lg:pb-7">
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
        <DaycarePhotoCarousel />

        <section id="dog-sitting-why" className="relative scroll-mt-4 overflow-hidden bg-card py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center">
            <h2 className="section-title text-3xl sm:text-4xl">
              Prečo si vybrať psiu škôlku namiesto stráženia na súkromí?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-forest/80">
              U nás psík nestrávi deň len čakaním, kým sa vrátite z práce. Má spoločnosť psích kamošov,
              vlastný výbeh a počas dňa sme pri ňom. Vidíme, kedy si hru užíva a kedy už potrebuje pauzu.
              Podľa toho striedame pohyb a oddych.
            </p>
            <div id="dog-sitting-first-visit" className="mx-auto mt-7 max-w-2xl scroll-mt-4">
              <h3 className="font-display text-xl font-bold text-forest">Ako prebieha prvá návšteva?</h3>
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
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-background px-4 py-4 shadow-sm transition-colors hover:border-coral/50 hover:bg-secondary/35"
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
