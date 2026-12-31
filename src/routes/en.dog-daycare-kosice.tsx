import { criticalMarketingFontLinks } from "@/lib/critical-marketing-fonts";
import { HomeAria } from "@/components/site/HomeAria";
import { DaycareIntro } from "@/components/site/DaycareIntro";
import { HomeEnrollment, HomeDaycareCare, HomeDaycareDay, HomeSignupSteps } from "@/components/site/HomeDaycareSections";
import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Hero } from "@/components/site/Hero";
import { MobileDock } from "@/components/site/MobileDock";
import { ReviewReasons, Reviews, HomeShortReviews, EnglishReviewArchive } from "@/components/site/Reviews";
import { About, FriendshipApplication, Partners } from "@/components/site/Story";
import { Pricing, Requirements, FirstVisitInlineForm, Faq } from "@/components/site/Info";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { Gallery } from "@/components/site/Gallery";
import { HomePuppyChecker } from "@/components/site/HomePuppyChecker";
import { InquirySection } from "@/components/site/InquirySection";
import { PhotoStrip } from "@/components/site/PhotoStrip";
import { Footer } from "@/components/site/Contact";
import { LongForm } from "@/components/site/Forms";
import { FormDialog } from "@/components/site/FormDialog";
import { HomeApproach, HomeRegularBenefits, HomeFirstVisitTeaser } from "@/components/site/HomeApproach";
import { HOME_PRIMARY_FAQ_EN } from "@/content/home-faq-en";
import { ADDRESS, EMAIL, PHONE } from "@/content/site";

const BASE_URL = "https://chvostikovo.sk";
const PAGE_URL = `${BASE_URL}/en/dog-daycare-kosice`;
const SK_PAGE_URL = `${BASE_URL}/`;
const OG_IMAGE = `${BASE_URL}/og-image.png`;
const title = "Dog Daycare Košice | Daytime Dog Sitting | Chvostíkovo";
const description =
  "Dog daycare in Košice with all-day supervision, safe group care, play and rest. Daytime dog sitting Monday to Friday, 7:00–17:00, by reservation.";

export const Route = createFileRoute("/en/dog-daycare-kosice")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "Chvostíkovo dog daycare in Košice" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [
      ...criticalMarketingFontLinks,
      { rel: "canonical", href: PAGE_URL },
      { rel: "alternate", hrefLang: "en", href: PAGE_URL },
      { rel: "alternate", hrefLang: "sk", href: SK_PAGE_URL },
      { rel: "alternate", hrefLang: "x-default", href: SK_PAGE_URL },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              name: "Dog daycare and daytime dog sitting in Košice",
              serviceType: "Dog daycare and daytime dog sitting",
              description,
              url: PAGE_URL,
              provider: {
                "@type": "LocalBusiness",
                name: "Chvostíkovo psia škôlka",
                url: BASE_URL,
                telephone: PHONE,
                email: EMAIL,
                address: {
                  "@type": "PostalAddress",
                  streetAddress: ADDRESS.street,
                  addressLocality: ADDRESS.city,
                  postalCode: ADDRESS.postalCode,
                  addressCountry: ADDRESS.countryCode,
                },
              },
              areaServed: { "@type": "City", name: "Košice" },
            },
            {
              "@type": "FAQPage",
              mainEntity: HOME_PRIMARY_FAQ_EN.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a },
              })),
            },
          ],
        }),
      },
    ],
  }),
  component: EnglishDogDaycarePage,
});


function EnglishHeader({onInterestOpen, desktopInterestOpen}: {onInterestOpen: () => void; desktopInterestOpen: boolean}) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const application = () => { setSent(false); setOpen(true); };
  return <>
    <MobileDock language="en" variant="en" desktopHome onApplicationOpen={application} onInterestOpen={onInterestOpen} desktopInterestOpen={desktopInterestOpen} />
    <FormDialog open={open} onOpenChange={setOpen} hideHeader={sent} title={sent ? "Application submitted" : "Daycare application"} subtitle="Tell us more about your dog. We will get in touch to arrange the next steps."><LongForm language="en" onSent={()=>setSent(true)} /></FormDialog>
  </>;
}

function EnglishDogDaycarePage() {
  const [heroInquiryOpen, setHeroInquiryOpen] = useState(false);
  const inquiryPanel = () => window.matchMedia("(min-width: 1024px)").matches
    ? document.getElementById("home-hero-inline-form") : document.getElementById("home-hero-interest");
  const scrollToInquiry = () => { inquiryPanel()?.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}); };
  useEffect(() => {
    if (!heroInquiryOpen) return;
    const frame = requestAnimationFrame(()=>{scrollToInquiry();inquiryPanel()?.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});});
    return ()=>cancelAnimationFrame(frame);
  }, [heroInquiryOpen]);
  const showHeroInquiry = () => {
    if (!heroInquiryOpen) setHeroInquiryOpen(true);
    else { scrollToInquiry(); inquiryPanel()?.querySelector<HTMLElement>("h2")?.focus({preventScroll:true}); }
  };
  return <div data-home-sidebar-layout="en" className="min-h-screen bg-background">
    <main data-marketing-section-rhythm="refined">
      <EnglishHeader onInterestOpen={showHeroInquiry} desktopInterestOpen={heroInquiryOpen} />
      <Hero language="en" mobileInquiryOpen={heroInquiryOpen} onMobileInquiryOpen={showHeroInquiry} separateReviews />
      <HomeShortReviews language="en" />
      <DaycareIntro language="en" />
      <HomeApproach language="en" />
      <HomeSignupSteps language="en" />
      <HomeFirstVisitTeaser language="en" />
      <HomeRegularBenefits language="en" />
      <Pricing interestMode homeLayout language="en" />
      <Requirements id="requirements" language="en" contactSource="en_requirements_interest" title="What your dog needs before daycare" />
      <About language="en" homeLayout />
      <HomeDaycareCare language="en" />
      <HomeEnrollment language="en" visitDetailsOnly />
      <HomeDaycareDay language="en" />
      <DaycarePhotoCarousel language="en" fadeTrackEdges />
      <Gallery language="en" homeMosaic />
      <HomePuppyChecker language="en" />
      <FriendshipApplication language="en" />
      <FirstVisitInlineForm language="en" narrowDesktop />
      <EnglishReviewArchive />
      <Faq homeLayout language="en" />
      <Partners language="en" />
      <PhotoStrip />
      <div id="contact" className="scroll-mt-24"><InquirySection allScreens matchHero compact narrowDesktop language="en" trackingSource="en_contact" title="Interested in daycare?" subtitle="Fill in a short, no-obligation enquiry. We will be in touch." /></div>
    </main>
    <Footer language="en" staticArrivalMap />
    <HomeAria language="en" />
  </div>;
}
