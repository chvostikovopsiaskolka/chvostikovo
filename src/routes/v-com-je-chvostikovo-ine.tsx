import "@/components/site/home-desktop-sidebar.css";
import "@/components/site/hub-annotations.css";
import { createFileRoute } from "@tanstack/react-router";
import { HeartHandshake, Activity, CalendarDays } from "lucide-react";
import { DogHeadIcon } from "@/components/site/DogHeadIcon";
import { MobileDock } from "@/components/site/MobileDock";
import { Footer } from "@/components/site/Contact";
import { Reviews } from "@/components/site/Reviews";
import { HomeEnrollment, HomeDaycareDay, HomeDaycareCare } from "@/components/site/HomeDaycareSections";
import { About, SafetyCertificates } from "@/components/site/Story";
import { EditorialBenefits } from "@/components/site/EditorialBenefits";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import dogFriends from "@/assets/approach-dogs-2665.webp";
import { ApproachText } from "@/components/site/HomeApproach";
import { approach } from "@/content/approach";
import carePhoto from "@/assets/care-individual-original.webp";
import dantePhoto from "@/assets/dante-pricing.webp";
import schoolDogPair from "@/assets/first-visit-cutout-1.webp";
import miniDogs from "@/assets/mini-two-pugs.png";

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
    links: [{ rel: "canonical", href: url },{rel:"alternate",hrefLang:"sk",href:"https://chvostikovo.sk/v-com-je-chvostikovo-ine/"},{rel:"alternate",hrefLang:"en",href:"https://chvostikovo.sk/en/what-makes-chvostikovo-different/"},{rel:"alternate",hrefLang:"x-default",href:"https://chvostikovo.sk/v-com-je-chvostikovo-ine/"}],
  }),
  component: OurApproachPage,
});



function HubBenefits() {
  const benefits = [
    { icon: HeartHandshake, heading: "Psia komunita", copy: <>Pravidelne stretáva <strong>známych kamošov</strong>, učí sa s nimi komunikovať a môže si medzi nimi nájsť svojho najlepšieho chlpatého parťáka. Psy sú spoločenské tvory. Okrem kontaktu s človekom im môže prospieť aj bezpečný kontakt s inými psíkmi bez prítomnosti svojho človeka, vždy s rešpektom k ich povahe.</> },
    { icon: Activity, heading: "Pohyb a kondícia", copy: <>Hra, prechádzky a pobyt vo výbehu mu dávajú príležitosť hýbať sa <strong>primerane jeho veku a možnostiam.</strong></> },
    { icon: DogHeadIcon, heading: "Socializácia a pokoj", copy: <>V bezpečnom prostredí sa postupne zoznamuje s <strong>rôznymi zvukmi, situáciami a novými podnetmi.</strong> Zároveň sa učí, že v spoločnosti iných psíkov sa nemusí neustále hrať ani byť v strehu – <strong>môže si oddýchnuť aj v ich prítomnosti.</strong></> },
    { icon: CalendarDays, heading: "Pravidelnosť a známy rytmus", copy: <>Keď sa psík pravidelne vracia do <strong>známeho prostredia</strong>, stretáva svojich kamošov a vie, čo môže počas dňa očakávať, škôlka sa môže stať jeho <strong>obľúbeným rituálom.</strong> Tak ako sa my tešíme na svoje krúžky či stretnutia s priateľmi.</> },
  ];
  return (
    <section id="vyhody-skolky" aria-labelledby="hub-benefits-heading" data-home-regular-benefits data-hub-benefits className="relative scroll-mt-24 bg-[#fff0d5] px-4 py-10 sm:px-8 sm:py-14">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-5xl">
        <h2 id="hub-benefits-heading" className="section-title text-center text-3xl sm:text-4xl">Čo vášmu psíkovi prináša pravidelná návšteva škôlky?</h2>
        <div data-hub-benefits-layout>
          <div data-hub-benefits-copy>
            {benefits.map(({ icon: Icon, heading, copy }) => <article key={heading}><h3><Icon data-hub-benefit-icon aria-hidden="true" strokeWidth={1.8}/><span>{heading}</span></h3><p>{copy}</p></article>)}
          </div>
        </div>
        <figure data-hub-benefits-quote>
          <blockquote><p>„Každý psík má trochu iné predstavy o peknom dni. Niektorí sa najviac tešia na hru s kamošmi, iní na pokojný oddych v našej spoločnosti. Preto u nás striedame pohyb, hru, nové podnety aj chvíle pokoja podľa toho, čo psíkom vyhovuje.“</p></blockquote>
          <figcaption>Adriana a Marek</figcaption>
        </figure>
      </div>
    </section>
  );
}

function OurApproachPage() {
  return <div className="min-h-screen bg-background" data-chvostikovo-approach-hub data-home-sidebar-layout>
    <MobileDock desktopHome standaloneHome subpage={{ heading: "V čom sme iní", path: "/v-com-je-chvostikovo-ine/", languagePaths:{sk:"/v-com-je-chvostikovo-ine/",en:"/en/what-makes-chvostikovo-different/"}, sections: [
      { id: "nas-pristup", label: "Náš prístup" }, { id: "recenzie", label: "Recenzie" },
      { id: "o-nas", label: "Kto sa postará o psíkov" }, { id: "starostlivost", label: "Bezpečie a zdravie" }, { id: "priebeh-uvodnej-navstevy", label: "Úvodná návšteva" }, { id: "vyhody-skolky", label: "Výhody škôlky" }, { id:"den-v-psej-skolke",label:"Deň v škôlke" },
      { id: "priestory", label: "Priestory", href: "/priestory-skolky/" },
    ], visit: () => window.location.assign("/prihlaska-do-skolky/") }} />
    <main data-marketing-section-rhythm="refined">
      <section id="nas-pristup" aria-labelledby="approach-title" style={{ borderBlockStart: "none" }} className="relative overflow-hidden bg-[#fff9f3] px-4 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-8">
        <SectionAmbientPaws />
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-6 text-center sm:mb-8">
            <h1 id="approach-title" className="section-title mx-auto max-w-3xl text-[clamp(2rem,7vw,3.8rem)] leading-tight">V čom je Chvostíkovo iné?</h1>
          </div>
          <div data-hub-opening><EditorialBenefits mobilePhotosAbove image={dogFriends} firstPhotoPosition="object-[center_65%]" alt="Dvaja psí kamaráti v psej škôlke Chvostíkovo" secondImage={carePhoto} secondAlt="Individuálna starostlivosť o psíka">
            {approach.map(([heading, body], i) => <article key={heading} className={`py-4 first:pt-0 last:pb-0 sm:py-4 ${i ? "border-t border-forest/15" : ""}`}>
              <h2 className="font-display text-xl font-bold leading-snug text-forest sm:text-2xl">{heading}</h2>
              <p className="mt-2 text-base leading-relaxed text-forest/85"><ApproachText body={body} index={i}/></p>
            </article>)}
          </EditorialBenefits></div>
        </div>
      </section>
      <Reviews variant="lead" />
      <About homeLayout approachHub />
      <div data-approach-safety className="bg-[#ffe8cf] pb-10 sm:pb-14">
        <HomeDaycareCare heading="Bezpečie a zdravie" hubLayout />
        <SafetyCertificates homeLayout approachHub />
      </div>
      <HomeEnrollment standaloneApplication visitDetailsOnly hubLead />
      <HubBenefits />
      <HomeDaycareDay />
      <section data-hub-application-cta className="relative scroll-mt-24 bg-[#fff9f3] px-4 pb-10 pt-9 sm:px-8 sm:pb-14 sm:pt-12">
        <div className="relative isolate mx-auto grid max-w-4xl items-center gap-3 rounded-[28px] bg-[#ffe7bd] px-5 pb-6 shadow-card sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:gap-6 sm:px-7 sm:pb-0">
          <div data-hub-cta-dogs className="relative mx-auto h-40 w-full max-w-[335px] sm:h-48">
            <img src={dantePhoto} alt="" width={660} height={880} loading="lazy" decoding="async" className="absolute bottom-0 left-0 z-10 h-[calc(100%+30px)] w-[53%] object-contain object-bottom drop-shadow-sm" />
            <img src={schoolDogPair} alt="" loading="lazy" decoding="async" className="absolute bottom-0 right-0 h-[88%] w-[65%] object-contain object-bottom drop-shadow-sm" />
            <img src={miniDogs} alt="" width={1417} height={1110} loading="lazy" decoding="async" className="absolute bottom-0 left-[32%] z-20 h-[42%] w-[36%] object-contain object-bottom drop-shadow-sm" />
          </div>
          <div className="text-center sm:py-6"><h2 className="section-title mb-4 text-2xl sm:text-3xl">Pridá sa aj váš psík?</h2><a href="/prihlaska-do-skolky/" className="btn-coral inline-flex min-h-11 items-center justify-center">Chcem prihlásiť psíka</a></div>
        </div>
      </section>
    </main>
    <Footer staticArrivalMap />
  </div>;
}
