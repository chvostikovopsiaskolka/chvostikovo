import { useEffect } from "react";
import { MiniAnnouncement, MiniIntakeSection, MiniCareInfo } from "@/components/site/MiniIntakeSection";
import { miniPreviewEnabled } from "@/lib/mini-intake-preview";
import { criticalMarketingFontLinks, desktopSidebarFontLinks } from "@/lib/critical-marketing-fonts";
import { HomeAria } from "@/components/site/HomeAria";
import { DaycareIntro } from "@/components/site/DaycareIntro";
import { HomeDaycareCare, HomeSignupSteps } from "@/components/site/HomeDaycareSections";
import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/site/Hero";
import { MobileDock } from "@/components/site/MobileDock";
import { HomeShortReviews } from "@/components/site/Reviews";
import { About, Partners } from "@/components/site/Story";
import { Pricing, Requirements, Faq } from "@/components/site/Info";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { HomePuppyPerspective } from "@/components/site/HomePuppyPerspective";
import { InquirySection } from "@/components/site/InquirySection";
import { PhotoStrip } from "@/components/site/PhotoStrip";
import { Footer } from "@/components/site/Contact";
import { FriendshipFeature } from "@/components/site/FriendshipFeature";
import { HomeApproach, HomeRegularBenefits, HomeFirstVisitTeaser } from "@/components/site/HomeApproach";
import { HOME_PRIMARY_FAQ_EN } from "@/content/home-faq-en";
import { ADDRESS, EMAIL, PHONE, DAYCARE_APPLICATION_PATHS, GALLERY } from "@/content/site";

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
      ...criticalMarketingFontLinks, ...desktopSidebarFontLinks,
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


function EnglishDogDaycarePage() {
  useEffect(()=>{const moved:Record<string,string>={"#en-introductory-visit":"/en/what-makes-chvostikovo-different/#en-introductory-visit","#en-day-at-daycare":"/en/what-makes-chvostikovo-different/#en-day-at-daycare","#en-review-archive":"/en/what-makes-chvostikovo-different/#en-review-archive","#more-reviews":"/en/what-makes-chvostikovo-different/#en-review-archive"};const target=moved[window.location.hash];if(target)window.location.replace(target);},[]);
  return <div data-home-sidebar-layout="en" className="min-h-screen bg-background">
    <main data-marketing-section-rhythm="refined">
      <MobileDock language="en" variant="en" desktopHome standaloneHome />
      {miniPreviewEnabled && <MiniAnnouncement language="en" />}
      <Hero language="en" standaloneApplication separateReviews />
      <HomeShortReviews language="en" />
      {miniPreviewEnabled && <MiniIntakeSection language="en" />}
      <DaycareIntro language="en" />
      <HomeApproach language="en" />
      <HomeSignupSteps language="en" />
      <HomeFirstVisitTeaser language="en" />
      <HomeRegularBenefits language="en" teaser />
      <MiniCareInfo language="en" enabled={miniPreviewEnabled} />
      <Pricing interestMode homeLayout language="en" standaloneApplication />
      <Requirements homeEditorial id="requirements" language="en" applicationHref={DAYCARE_APPLICATION_PATHS.en} contactSource="en_requirements_interest" title="What your dog needs before daycare" />
      <About language="en" teaser />
      <HomeDaycareCare language="en" teaser />
      <div id="en-introductory-visit" className="text-center"><a href="/en/what-makes-chvostikovo-different/#en-introductory-visit" className="sr-only focus:not-sr-only">Introductory visit details</a></div>
      <div id="en-day-at-daycare"><a href="/en/what-makes-chvostikovo-different/#en-day-at-daycare" className="sr-only focus:not-sr-only">A day at daycare</a></div>
      <DaycarePhotoCarousel language="en" fadeTrackEdges />
      <section id="spaces" className="scroll-mt-24 bg-[#fff9f3] px-4 py-10 sm:py-14"><div className="mx-auto max-w-5xl text-center"><h2 className="section-title text-3xl sm:text-4xl">Daycare facilities</h2><p className="mt-3 text-forest/85">Indoor spaces and our own secure run for play and rest.</p><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">{[GALLERY[0]!,GALLERY[1]!,GALLERY[5]!,GALLERY[6]!].map((photo,i)=><img key={photo.src} src={photo.src} alt={["Indoor spaces","Outdoor run","Rest during the day","Secure outdoor run"][i]} loading="lazy" decoding="async" className={"aspect-[4/3] w-full rounded-3xl object-cover"+(i===3?" sm:hidden":"")}/>)}</div><a href="/en/daycare-facilities/" className="btn-coral mt-6 inline-flex min-h-11 items-center justify-center">Explore our facilities</a></div></section>
      <HomePuppyPerspective language="en" />
      <FriendshipFeature applicationMode language="en" applicationHref={DAYCARE_APPLICATION_PATHS.en}/>
      <div id="en-review-archive" className="text-center"><a href="/en/what-makes-chvostikovo-different/#en-review-archive" className="sr-only focus:not-sr-only">More reviews from dog owners</a></div>
      <Faq homeLayout language="en" />
      <Partners language="en" />
      <PhotoStrip />
      <div id="contact" className="scroll-mt-24"><InquirySection allScreens matchHero compact narrowDesktop language="en" trackingSource="en_contact" title="Interested in daycare?" subtitle="Fill in a short, no-obligation enquiry. We will be in touch." /></div>
    </main>
    <Footer language="en" staticArrivalMap />
    <HomeAria language="en" applicationHref={DAYCARE_APPLICATION_PATHS.en} />
  </div>;
}
