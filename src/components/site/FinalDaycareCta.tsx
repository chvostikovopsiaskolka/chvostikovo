import dantePhoto from "@/assets/dante-pricing.webp";
import schoolDogPair from "@/assets/first-visit-cutout-1.webp";
import miniDogs from "@/assets/mini-two-pugs.png";
import { DAYCARE_APPLICATION_PATHS } from "@/content/site";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import "./final-daycare-cta.css";
export function FinalDaycareCta({language="sk",home=false}:{language?:"sk"|"en";home?:boolean}={}){
 const en=language==="en";
 return <section data-final-daycare-cta data-hub-application-cta={!home||undefined} data-home-final-application={home||undefined} className="relative scroll-mt-24 bg-[#fff9f3] px-4 pb-10 pt-9 sm:px-8 sm:pb-14 sm:pt-12">
  <div className="relative isolate mx-auto grid max-w-5xl items-center gap-3 rounded-[28px] bg-[#ffe7bd] px-4 pb-6 shadow-card sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] sm:gap-6 sm:px-7 sm:pb-0">
   <div data-hub-cta-dogs className="final-daycare-dogs" aria-hidden="true"><img src={dantePhoto} alt="" width={660} height={880} loading="lazy" decoding="async"/><img src={schoolDogPair} alt="" loading="lazy" decoding="async"/><img src={miniDogs} alt="" width={1417} height={1110} loading="lazy" decoding="async"/></div>
   <div className="text-center sm:py-7"><h2 className="section-title mb-4 text-2xl sm:text-3xl">{en?"Will your dog join us?":"Prid\u00e1 sa aj v\u00e1\u0161 ps\u00edk?"}</h2><a href={DAYCARE_APPLICATION_PATHS[language]} className="btn-coral inline-flex min-h-11 items-center justify-center" onClick={()=>void trackCookielessInteraction("nav_click","final_daycare_application",language)}>{en?"Apply for daycare":"Chcem prihl\u00e1si\u0165 ps\u00edka"}</a></div>
  </div>
 </section>;
}
