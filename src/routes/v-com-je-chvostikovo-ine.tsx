import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { MobileDock } from "@/components/site/MobileDock";
import { Footer } from "@/components/site/Contact";
import { Reviews } from "@/components/site/Reviews";
import { HomeDaycareCare } from "@/components/site/HomeDaycareSections";
import { About, SafetyCertificates } from "@/components/site/Story";
import { GroupedSpacesGallery } from "@/components/site/Gallery";
import { EditorialBenefits } from "@/components/site/EditorialBenefits";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import dogFriends from "@/assets/care-dog-friends-square.webp";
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

const approach = [
  ["Miesto, kam sa psíkovia tešia", "Najkrajšou odmenou je pre nás vidieť škôlkarov, ako nás ráno vítajú pri dverách. Tešia sa nielen na svojich psích kamošov, ale aj na nás a na miesto, ktoré už dobre poznajú."],
  ["Každého škôlkara poznáme", "Vieme, kto má rád divoké hry, kto potrebuje viac pozornosti a kto si radšej oddýchne. Aj v kolektíve má každý psík svoje tempo a potreby, ktoré rešpektujeme."],
  ["Bezpečie a pohoda sú na prvom mieste", "Počas celého dňa sú so psíkmi minimálne dvaja opatrovatelia. Sledujeme ich správanie, striedame aktivity s oddychom a dbáme na zdravie, čistotu a bezpečné prostredie."],
] as const;

function OurApproachPage() {
  return <div className="min-h-screen bg-background" data-chvostikovo-approach-hub data-home-sidebar-layout>
    <MobileDock desktopHome subpage={{ heading: "V čom sme iní", path: "/v-com-je-chvostikovo-ine/", sections: [
      { id: "nas-pristup", label: "Náš prístup" }, { id: "recenzie", label: "Recenzie" },
      { id: "starostlivost", label: "Bezpečie a zdravie" }, { id: "o-nas", label: "Kto sa stará" },
      { id: "priestory", label: "Priestory" },
    ], visit: () => window.location.assign("/?formular=uvodna-navsteva") }} />
    <main data-marketing-section-rhythm="refined">
      <section id="nas-pristup" aria-labelledby="approach-title" style={{ borderBlockStart: "none" }} className="relative overflow-hidden bg-[#fff9f3] px-4 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-8">
        <SectionAmbientPaws />
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-6 text-center sm:mb-8">
            <h1 id="approach-title" className="section-title mx-auto max-w-3xl text-[clamp(2rem,7vw,3.8rem)] leading-tight">V čom je Chvostíkovo iné?</h1>
          </div>
          <EditorialBenefits mobilePhotosAbove image={dogFriends} alt="Psí kamaráti spolu v škôlke" secondImage={carePhoto} secondAlt="Individuálna starostlivosť o psíka">
            {approach.map(([heading, body], i) => <article key={heading} className={`py-5 first:pt-0 last:pb-0 sm:py-6 ${i ? "border-t border-forest/15" : ""}`}>
              <h2 className="font-display text-xl font-bold leading-snug text-forest sm:text-2xl">{heading}</h2>
              <p className="mt-2 text-base leading-relaxed text-forest/85">{body}</p>
            </article>)}
          </EditorialBenefits>
        </div>
      </section>
      <Reviews variant="lead" />
      <div data-approach-safety className="bg-[#fffaf6] pb-10 sm:pb-14">
        <HomeDaycareCare heading="Bezpečie a zdravie" />
        <SafetyCertificates homeLayout />
      </div>
      <About homeLayout approachHub />
      <GroupedSpacesGallery />
      <section className="bg-[#fff4f8] px-4 py-12 text-center sm:py-16" aria-labelledby="hub-visit-title">
        <h2 id="hub-visit-title" className="section-title text-3xl sm:text-4xl">Ako prebieha úvodná návšteva v psej škôlke?</h2>
        <a className="btn-coral mt-6 inline-flex min-h-11 items-center justify-center" href="/#prva-navsteva">Dohodnite si úvodnú návštevu</a>
      </section>
    </main>
    <Footer staticArrivalMap />
  </div>;
}
