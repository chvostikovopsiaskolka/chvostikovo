import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { MobileDock } from "@/components/site/MobileDock";
import { Footer } from "@/components/site/Contact";
import { Reviews } from "@/components/site/Reviews";
import { HomeEnrollment, HomeDaycareDay, HomeDaycareCare } from "@/components/site/HomeDaycareSections";
import { About, SafetyCertificates } from "@/components/site/Story";
import { GroupedSpacesGallery } from "@/components/site/Gallery";
import { EditorialBenefits } from "@/components/site/EditorialBenefits";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import dogFriends from "@/assets/approach-dogs-2665.webp";
import { HomeRegularBenefits, ApproachText } from "@/components/site/HomeApproach";
import { approach } from "@/content/approach";
import carePhoto from "@/assets/care-individual-original.webp";

const BASE_URL = "https://chvostikovo.sk";
const url = `${BASE_URL}/v-com-je-chvostikovo-ine/`;
const title = "V čom je Chvostíkovo iné? | Psia škôlka Košice";
const description = "Spoznajte náš prístup k psíkom, skúsenosti majiteľov škôlkarov, bezpečie, opatrovateľov a priestory psej škôlky Chvostíkovo v Košiciach.";

export const Route = createFileRoute("/v-com-je-chvostikovo-ine")({
  head: () => ({
    meta: [{ title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { property: "og:image", content: `${BASE_URL}/og-image.png` },
      { name: "twitter:title", content: title }, { name: "twitter:description", content: description }],
    links: [{ rel: "canonical", href: url }],
  }),
  component: OurApproachPage,
});



function OurApproachPage() {
  return <div className="min-h-screen bg-background" data-chvostikovo-approach-hub data-home-sidebar-layout>
    <MobileDock desktopHome standaloneHome subpage={{ heading: "V čom sme iní", path: "/v-com-je-chvostikovo-ine/", sections: [
      { id: "nas-pristup", label: "Náš prístup" }, { id: "recenzie", label: "Recenzie" },
      { id: "o-nas", label: "Kto sa stará" }, { id: "starostlivost", label: "Bezpečie a zdravie" }, { id: "priebeh-uvodnej-navstevy", label: "Úvodná návšteva" }, { id: "vyhody-skolky", label: "Výhody škôlky" }, { id:"den-v-psej-skolke",label:"Deň v škôlke" },
      { id: "priestory", label: "Priestory" },
    ], visit: () => window.location.assign("/prihlaska-do-skolky/") }} />
    <main data-marketing-section-rhythm="refined">
      <section id="nas-pristup" aria-labelledby="approach-title" style={{ borderBlockStart: "none" }} className="relative overflow-hidden bg-[#fff9f3] px-4 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-8">
        <SectionAmbientPaws />
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-6 text-center sm:mb-8">
            <h1 id="approach-title" className="section-title mx-auto max-w-3xl text-[clamp(2rem,7vw,3.8rem)] leading-tight">V čom je Chvostíkovo iné?</h1>
          </div>
          <EditorialBenefits mobilePhotosAbove image={dogFriends} firstPhotoPosition="object-[center_65%]" alt="Dvaja psí kamaráti v psej škôlke Chvostíkovo" secondImage={carePhoto} secondAlt="Individuálna starostlivosť o psíka">
            {approach.map(([heading, body], i) => <article key={heading} className={`py-4 first:pt-0 last:pb-0 sm:py-4 ${i ? "border-t border-forest/15" : ""}`}>
              <h2 className="font-display text-xl font-bold leading-snug text-forest sm:text-2xl">{heading}</h2>
              <p className="mt-2 text-base leading-relaxed text-forest/85"><ApproachText body={body} index={i}/></p>
            </article>)}
          </EditorialBenefits>
        </div>
      </section>
      <Reviews variant="lead" />
      <About homeLayout approachHub />
      <div data-approach-safety className="bg-[#fffaf6] pb-10 sm:pb-14">
        <HomeDaycareCare heading="Bezpečie a zdravie" />
        <SafetyCertificates homeLayout />
      </div>
      <HomeEnrollment standaloneApplication visitDetailsOnly />
      <HomeRegularBenefits />
      <HomeDaycareDay />
      <section id="priestory" className="scroll-mt-24 bg-[#fff9f3] px-4 py-10 text-center"><h2 className="section-title text-3xl">Priestory škôlky</h2><a href="/priestory-skolky/" className="btn-coral mt-6 inline-flex min-h-11 items-center justify-center">Spoznajte naše priestory</a></section>
      <section className="bg-[#fff4f8] px-4 py-12 text-center sm:py-16" aria-labelledby="hub-visit-title">
        <h2 id="hub-visit-title" className="section-title text-3xl sm:text-4xl">Ako prebieha úvodná návšteva v psej škôlke?</h2>
        <a className="btn-coral mt-6 inline-flex min-h-11 items-center justify-center" href="/prihlaska-do-skolky/">Dohodnite si úvodnú návštevu</a>
      </section>
    </main>
    <Footer staticArrivalMap />
  </div>;
}
