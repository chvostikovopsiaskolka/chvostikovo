import { criticalMarketingFontLinks } from "@/lib/critical-marketing-fonts";
import { HomeAria } from "@/components/site/HomeAria";
import { HomeEnrollment, HomeDaycareCare, HomeDaycareDay } from "@/components/site/HomeDaycareSections";
import "@/components/site/home-tablet.css";
import "@/components/site/home-desktop-sidebar.css";
import { DaycareIntro } from "@/components/site/DaycareIntro";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { Gallery } from "@/components/site/Gallery";
import { HomeShortReviews } from "@/components/site/Reviews";
import { About, Partners, FriendshipApplication } from "@/components/site/Story";
import { Requirements, FirstVisitInlineForm, Pricing, Faq, HOME_PRIMARY_FAQ } from "@/components/site/Info";
import { UsefulInfo } from "@/components/site/UsefulInfo";
import { ProductSection } from "@/components/site/ProductSection";
import { PhotoStrip } from "@/components/site/PhotoStrip";
import { Footer } from "@/components/site/Contact";
import { InquirySection } from "@/components/site/InquirySection";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm, VisitDraftProvider } from "@/components/site/LeadStepForm";
import { FormDialog } from "@/components/site/FormDialog";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { HomeApproach, HomeRegularBenefits } from "@/components/site/HomeApproach";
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
    links: [...criticalMarketingFontLinks, { rel: "canonical", href: `${BASE_URL}/` }, { rel: "alternate", hrefLang: "sk", href: `${BASE_URL}/` }, { rel: "alternate", hrefLang: "en", href: `${BASE_URL}/en/dog-daycare-kosice` }, { rel: "alternate", hrefLang: "x-default", href: `${BASE_URL}/` }],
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
  return (
    <VisitDraftProvider><div data-home-sidebar-layout className="min-h-screen bg-background">
      <main data-marketing-section-rhythm="refined">
        <Header desktopHome standaloneHome />
        <VisitDraftProvider><Hero standaloneApplication /></VisitDraftProvider>
        <DaycareIntro />
        <HomeApproach />
        <HomeEnrollment />
        <Pricing interestMode homeLayout standaloneApplication />
        <HomeShortReviews />
        <FirstVisitInlineForm narrowDesktop monty sharedVisit />
        <About homeLayout />
        <HomeDaycareCare />
        <HomeRegularBenefits />
        <HomeDaycareDay />
        <DaycarePhotoCarousel fadeTrackEdges />
        <HomePuppyPerspective />
        <Requirements homeCards contactSource="home_requirements_interest" />
        <FriendshipApplication />
        <Gallery homeMosaic />
        <Faq homeLayout />
        <ProductSection />
        <Partners />
        <UsefulInfo />
        <PhotoStrip />
        <div id="kontakt" className="scroll-mt-24"><InquirySection allScreens matchHero compact narrowDesktop monty="home-contact" /></div>
      </main>
      <Footer staticArrivalMap />
      <HomeAria />
      {directInquiryOpen && (
        <FormDialog open={directInquiryOpen} onOpenChange={closeDirectInquiry} aboveCookieNotice
          title={FIRST_VISIT_HEADING} subtitle={FIRST_VISIT_SUBHEADING}>
          <LeadStepForm questionInHeading compact trackingSource="home_first_visit_interest" />
        </FormDialog>
      )}
    </div></VisitDraftProvider>
  );
}
