import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { Gallery } from "@/components/site/Gallery";
import { ReviewReasons, Reviews } from "@/components/site/Reviews";
import { Care, About, Partners, FriendshipApplication } from "@/components/site/Story";
import { Requirements, FirstVisit, FirstVisitInlineForm, Pricing, Faq, HOME_PRIMARY_FAQ } from "@/components/site/Info";
import { UsefulInfo } from "@/components/site/UsefulInfo";
import { ProductSection } from "@/components/site/ProductSection";
import { PhotoStrip } from "@/components/site/PhotoStrip";
import { Footer } from "@/components/site/Contact";
import { InquirySection } from "@/components/site/InquirySection";
import { INQUIRY_TITLE, INQUIRY_SUBTITLE, VISIT_INQUIRY_TITLE } from "@/content/site";
import { LeadFormIntro } from "@/components/site/LeadFormIntro";
import { LeadStepForm, VisitDraftProvider } from "@/components/site/LeadStepForm";
import { FormDialog } from "@/components/site/FormDialog";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { HomePuppyPerspective } from "@/components/site/HomePuppyPerspective";

const BASE_URL = "https://chvostikovo.sk";
const OG_IMAGE = `${BASE_URL}/og-image.png`;
const title = "Psia škôlka Košice | Denná starostlivosť pre psov – Chvostíkovo";
const description =
  "Psia škôlka v Košiciach pre stredné a veľké psy. Po–Pi 7:00–17:00 na rezerváciu. Celodenný dohľad, vlastný výbeh, možnosť vyzdvihnutia a úvodná návšteva zadarmo.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${BASE_URL}/` },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Chvostíkovo - psia škôlka Košice" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: `${BASE_URL}/` }, { rel: "alternate", hrefLang: "sk", href: `${BASE_URL}/` }, { rel: "alternate", hrefLang: "en", href: `${BASE_URL}/en/dog-daycare-kosice` }, { rel: "alternate", hrefLang: "x-default", href: `${BASE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: HOME_PRIMARY_FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [heroInquiryOpen, setHeroInquiryOpen] = useState(false);
  const [directInquiryOpen, setDirectInquiryOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("formular") === "uvodna-navsteva") setDirectInquiryOpen(true);
  }, []);

  function closeDirectInquiry(open: boolean) {
    setDirectInquiryOpen(open);
    if (!open) {
      const current = new URL(window.location.href);
      current.searchParams.delete("formular");
      window.history.replaceState(window.history.state, "", current.pathname + current.search + current.hash);
    }
  }
  const heroInquiryRef = useRef<HTMLElement>(null);
  const isReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!heroInquiryOpen) return;
    const frame = requestAnimationFrame(() => {
      const panel = window.matchMedia("(min-width: 1024px)").matches
        ? document.getElementById("home-hero-inline-form") : heroInquiryRef.current;
      panel?.scrollIntoView({ behavior: isReducedMotion() ? "auto" : "smooth", block: "start" });
      panel?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [heroInquiryOpen]);

  function openHeroInquiry() {
    if (heroInquiryOpen) {
      const panel = window.matchMedia("(min-width: 1024px)").matches
        ? document.getElementById("home-hero-inline-form") : heroInquiryRef.current;
      panel?.scrollIntoView({
        behavior: isReducedMotion() ? "auto" : "smooth", block: "start",
      });
    } else {
      setHeroInquiryOpen(true);
    }
  }

  return (
    <VisitDraftProvider><div className="min-h-screen bg-background">
      <main data-marketing-section-rhythm="refined">
        <Hero onMobileInquiryOpen={openHeroInquiry} mobileInquiryOpen={heroInquiryOpen} />
        <Header desktopHome />
        {heroInquiryOpen && (
          <section id="home-hero-interest" ref={heroInquiryRef} data-home-hero-revealed-form
            className="relative scroll-mt-20 overflow-hidden bg-card px-4 pb-11 pt-6 lg:hidden">
            <SectionAmbientPaws />
            <div data-lead-form-shell data-compact-hero-form className="form-liquid-surface relative z-10 mx-auto max-w-xl overflow-hidden rounded-[26px] px-4 py-6 min-[390px]:px-6">
              <h2 data-lead-form-intro tabIndex={-1} className="font-display text-center text-lg font-bold text-forest focus:outline-none">
                {INQUIRY_TITLE}
              </h2>
              <p data-lead-form-intro className="mt-2 mb-4 text-center text-sm text-muted-foreground"><LeadFormIntro text={INQUIRY_SUBTITLE} /></p>
              <LeadStepForm trackingSource="home_hero_interest_mobile" questionInHeading compact />
            </div>
          </section>
        )}
        <FirstVisit />
        <Pricing interestMode homeLayout />
        <Reviews variant="after-pricing" reviewGroup="lower" />
        <ReviewReasons variant="home" withVideo showCta={false} />
        <FirstVisitInlineForm narrowDesktop monty sharedVisit />
        <About homeLayout />
        <DaycarePhotoCarousel />
        <HomePuppyPerspective />
        <Requirements homeCards contactSource="home_requirements_interest" />
        <FriendshipApplication />
        <Gallery homeMosaic />
        <Care showEmbeddedFriendship={false} showInterest={false} showContextFaq={false} homeCombined />
        <Faq homeLayout />
        <ProductSection />
        <Partners />
        <UsefulInfo />
        <PhotoStrip />
        <div id="kontakt" className="scroll-mt-24"><InquirySection allScreens matchHero compact narrowDesktop monty="home-contact" title={INQUIRY_TITLE} /></div>
      </main>
      <Footer staticArrivalMap />
      {directInquiryOpen && (
        <FormDialog open={directInquiryOpen} onOpenChange={closeDirectInquiry} aboveCookieNotice
          title={VISIT_INQUIRY_TITLE} subtitle={INQUIRY_SUBTITLE}>
          <LeadStepForm questionInHeading compact trackingSource="home_first_visit_interest" />
        </FormDialog>
      )}
    </div></VisitDraftProvider>
  );
}
