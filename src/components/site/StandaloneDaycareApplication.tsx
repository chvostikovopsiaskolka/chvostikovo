import { LongForm } from "./Forms";
import { Footer } from "./Contact";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import { MobileDock } from "./MobileDock";
import { DAYCARE_APPLICATION_PATHS } from "@/content/site";
import "./home-desktop-sidebar.css";

export const applicationCopy={
  sk:{heading:"Prihláška do psej škôlky",title:"Prihláška do psej škôlky | Chvostíkovo Košice",intro:"Chcete, aby váš psík trávil dni v spoločnosti psích kamošov? Vyplňte krátku prihlášku, aby sme ho mohli lepšie spoznať. Ozveme sa vám a dohodneme si bezplatnú úvodnú návštevu."},
  en:{heading:"Dog daycare application",title:"Dog daycare application | Chvostíkovo Košice",intro:"Would you like your dog to spend their days with dog friends? Fill in a short application so we can get to know them better. We’ll get in touch to arrange a free introductory visit."},
} as const;
export function applicationHead(language:"sk"|"en") {
  const copy=applicationCopy[language],origin="https://chvostikovo.sk",url=origin+DAYCARE_APPLICATION_PATHS[language];
  return {meta:[{title:copy.title},{name:"description",content:copy.intro},{property:"og:title",content:copy.title},{property:"og:description",content:copy.intro},{property:"og:type",content:"website"},{property:"og:url",content:url}],links:[{rel:"canonical",href:url},{rel:"alternate",hrefLang:"sk",href:origin+DAYCARE_APPLICATION_PATHS.sk},{rel:"alternate",hrefLang:"en",href:origin+DAYCARE_APPLICATION_PATHS.en},{rel:"alternate",hrefLang:"x-default",href:origin+DAYCARE_APPLICATION_PATHS.sk}]};
}
export function StandaloneDaycareApplication({language="sk"}:{language?:"sk"|"en"}={}) {
  const copy=applicationCopy[language];
  return <div className="min-h-screen bg-background" data-standalone-application data-home-sidebar-layout={language==="en"?"en":true}>
    <MobileDock language={language} variant={language==="en"?"en":"main"} desktopHome standaloneHome applicationPage />
    <main className="relative isolate overflow-hidden bg-[#fff9f3] px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-12">
      <SectionAmbientPaws/>
      <section aria-labelledby="application-heading" className="relative z-10 mx-auto max-w-3xl">
        <div className="mx-auto max-w-xl text-center"><h1 id="application-heading" className="section-title text-3xl leading-tight sm:text-4xl lg:text-5xl">{copy.heading}</h1><p className="mt-3 text-base leading-relaxed text-forest/80 sm:mt-4">{language==="sk"?<>Chcete, aby váš psík trávil dni v spoločnosti psích kamošov?<br/><strong>Vyplňte krátku prihlášku</strong>, aby sme ho mohli lepšie spoznať. Ozveme sa vám a dohodneme si <strong>bezplatnú úvodnú návštevu.</strong></>:<>Would you like your dog to spend their days with dog friends?<br/><strong>Fill in a short application</strong> so we can get to know them better. We’ll get in touch to arrange a <strong>free introductory visit.</strong></>}</p></div>
        <div className="form-liquid-surface mx-auto mt-6 rounded-[2rem] bg-card p-4 shadow-card sm:mt-8 sm:p-8"><LongForm resumeHandoff language={language}/></div>
      </section>
    </main>
    <Footer language={language} staticArrivalMap/>
  </div>;
}
