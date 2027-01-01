import "@/components/site/home-desktop-sidebar.css";
import "@/components/site/hub-annotations.css";
import { createFileRoute } from "@tanstack/react-router";
import { HeartHandshake, Activity, CalendarDays } from "lucide-react";
import { DogHeadIcon } from "@/components/site/DogHeadIcon";
import { MobileDock } from "@/components/site/MobileDock";
import { Footer } from "@/components/site/Contact";
import { EnglishReviewArchive } from "@/components/site/Reviews";
import { HomeEnrollment, HomeDaycareDay, HomeDaycareCare } from "@/components/site/HomeDaycareSections";
import { About, SafetyCertificates } from "@/components/site/Story";
import { EditorialBenefits } from "@/components/site/EditorialBenefits";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import dogFriends from "@/assets/approach-dogs-2665.webp";
import { approachEn } from "@/content/approach";
import carePhoto from "@/assets/care-individual-original.webp";
import dantePhoto from "@/assets/dante-pricing.webp";
import schoolDogPair from "@/assets/first-visit-cutout-1.webp";
import miniDogs from "@/assets/mini-two-pugs.png";

const BASE_URL = "https://chvostikovo.sk";
const url = `${BASE_URL}/en/what-makes-chvostikovo-different/`;
const title = "What makes Chvostíkovo different? | Dog daycare Košice";
const description = "Learn about our approach, dog owners’ experiences, safety, caregivers and facilities at Chvostíkovo dog daycare in Košice.";

export const Route = createFileRoute("/en/what-makes-chvostikovo-different")({
  head: () => ({
    meta: [{ title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { property: "og:image", content: `${BASE_URL}/og-image.png` },
      { name: "twitter:title", content: title }, { name: "twitter:description", content: description }],
    links: [{ rel: "canonical", href: url },{rel:"alternate",hrefLang:"sk",href:"https://chvostikovo.sk/v-com-je-chvostikovo-ine/"},{rel:"alternate",hrefLang:"en",href:"https://chvostikovo.sk/en/what-makes-chvostikovo-different/"},{rel:"alternate",hrefLang:"x-default",href:"https://chvostikovo.sk/v-com-je-chvostikovo-ine/"}],
  }),
  component: OurApproachPage,
});



function HubBenefits() {
  const benefits = [
    { icon: HeartHandshake, heading: "Dog community", copy: <>Your dog regularly meets <strong>familiar friends</strong>, learns to communicate with them and may find their very best furry companion. Dogs are social animals. Alongside human contact, safe interaction with other dogs without their own person present can also benefit them, always respecting their individual temperament.</> },
    { icon: Activity, heading: "Movement and fitness", copy: <>Play, walks and time in the outdoor run give your dog opportunities to exercise <strong>at a level appropriate for their age and abilities.</strong></> },
    { icon: DogHeadIcon, heading: "Socialisation and calm", copy: <>In a safe environment, your dog gradually becomes familiar with <strong>different sounds, situations and new experiences.</strong> They also learn that they do not have to keep playing or stay alert around other dogs – <strong>they can rest in their company.</strong></> },
    { icon: CalendarDays, heading: "Regular visits and familiar routines", copy: <>When a dog regularly returns to <strong>familiar surroundings</strong>, sees their friends and knows what to expect, daycare can become a <strong>favourite ritual</strong>, much like the clubs or get-togethers we look forward to.</> },
  ];
  return (
    <section id="en-regular-benefits" aria-labelledby="hub-benefits-heading" data-home-regular-benefits data-hub-benefits className="relative scroll-mt-24 bg-[#fff0d5] px-4 py-10 sm:px-8 sm:py-14">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-5xl">
        <h2 id="hub-benefits-heading" className="section-title text-center text-3xl sm:text-4xl">What does regular daycare bring your dog?</h2>
        <div data-hub-benefits-layout>
          <div data-hub-benefits-copy>
            {benefits.map(({ icon: Icon, heading, copy }) => <article key={heading}><h3><Icon data-hub-benefit-icon aria-hidden="true" strokeWidth={1.8}/><span>{heading}</span></h3><p>{copy}</p></article>)}
          </div>
        </div>
        <figure data-hub-benefits-quote>
          <blockquote><p>“Every dog has a slightly different idea of a lovely day. Some look forward to playing with friends, while others enjoy resting calmly in our company. That is why we alternate exercise, play, new experiences and quiet moments to suit the dogs.”</p></blockquote>
          <figcaption>Adriana and Marek</figcaption>
        </figure>
      </div>
    </section>
  );
}

function OurApproachPage() {
  return <div className="min-h-screen bg-background" data-chvostikovo-approach-hub data-home-sidebar-layout="en">
    <MobileDock language="en" variant="en" desktopHome standaloneHome subpage={{ heading:"What makes us different?", path:"/en/what-makes-chvostikovo-different/", languagePaths:{sk:"/v-com-je-chvostikovo-ine/",en:"/en/what-makes-chvostikovo-different/"}, sections:[{id:"en-benefits",label:"Our approach"},{id:"en-review-archive",label:"Reviews"},{id:"about",label:"Who will look after the dogs"},{id:"care",label:"Safety and wellbeing"},{id:"en-introductory-visit",label:"Introductory visit"},{id:"en-regular-benefits",label:"Daycare benefits"},{id:"en-day-at-daycare",label:"A day at daycare"},{id:"spaces",label:"Facilities",href:"/en/daycare-facilities/"}],visit:()=>window.location.assign("/en/daycare-application/")}} />
    <main data-marketing-section-rhythm="refined">
      <section id="en-benefits" aria-labelledby="approach-title" style={{ borderBlockStart: "none" }} className="relative overflow-hidden bg-[#fff9f3] px-4 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-8">
        <SectionAmbientPaws />
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-6 text-center sm:mb-8">
            <h1 id="approach-title" className="section-title mx-auto max-w-3xl text-[clamp(2rem,7vw,3.8rem)] leading-tight">What makes Chvostíkovo different?</h1>
          </div>
          <div data-hub-opening><EditorialBenefits mobilePhotosAbove image={dogFriends} firstPhotoPosition="object-[center_65%]" alt="Two dog friends at Chvostíkovo" secondImage={carePhoto} secondAlt="Individual care for a dog">
            {approachEn.map(([heading, body], i) => <article key={heading} className={`py-4 first:pt-0 last:pb-0 sm:py-4 ${i ? "border-t border-forest/15" : ""}`}>
              <h2 className="font-display text-xl font-bold leading-snug text-forest sm:text-2xl">{heading}</h2>
              <p className="mt-2 text-base leading-relaxed text-forest/85">{body}</p>
            </article>)}
          </EditorialBenefits></div>
        </div>
      </section>
      <EnglishReviewArchive />
      <About language="en" homeLayout approachHub />
      <div data-approach-safety className="bg-[#ffe8cf] pb-10 sm:pb-14">
        <HomeDaycareCare language="en" heading="Safety and wellbeing" hubLayout />
        <SafetyCertificates language="en" homeLayout approachHub />
      </div>
      <HomeEnrollment language="en" standaloneApplication visitDetailsOnly hubLead />
      <HubBenefits />
      <HomeDaycareDay language="en" />
      <section data-hub-application-cta className="relative scroll-mt-24 bg-[#fff9f3] px-4 pb-10 pt-9 sm:px-8 sm:pb-14 sm:pt-12">
        <div className="relative isolate mx-auto grid max-w-4xl items-center gap-3 rounded-[28px] bg-[#ffe7bd] px-5 pb-6 shadow-card sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:gap-6 sm:px-7 sm:pb-0">
          <div data-hub-cta-dogs className="relative mx-auto h-40 w-full max-w-[335px] sm:h-48">
            <img src={dantePhoto} alt="" width={660} height={880} loading="lazy" decoding="async" className="absolute bottom-0 left-0 z-10 h-[calc(100%+30px)] w-[53%] object-contain object-bottom drop-shadow-sm" />
            <img src={schoolDogPair} alt="" loading="lazy" decoding="async" className="absolute bottom-0 right-0 h-[88%] w-[65%] object-contain object-bottom drop-shadow-sm" />
            <img src={miniDogs} alt="" width={1417} height={1110} loading="lazy" decoding="async" className="absolute bottom-0 left-[32%] z-20 h-[42%] w-[36%] object-contain object-bottom drop-shadow-sm" />
          </div>
          <div className="text-center sm:py-6"><h2 className="section-title mb-4 text-2xl sm:text-3xl">Will your dog join us?</h2><a href="/en/daycare-application/" className="btn-coral inline-flex min-h-11 items-center justify-center">Apply for daycare</a></div>
        </div>
      </section>
    </main>
    <Footer language="en" staticArrivalMap />
  </div>;
}
