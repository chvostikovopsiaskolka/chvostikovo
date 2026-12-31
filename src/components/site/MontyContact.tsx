import montyPortrait from "@/assets/monty-contact.webp";
import { PHONE, PHONE_PRETTY } from "@/content/site";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING } from "./LeadStepForm";
import { DogSpeechBubble } from "./DogSpeechBubble";
import "./monty-contact.css";

export type MontyPlacement = "home-first-visit" | "paid-hero" | "puppy-first-visit" | "paid-first-visit" | "home-contact" | "dog-sitting-visit" | "home-hero";

export function MontyContact({ placement, language = "sk", focusHeading = false, contactOnly=false }: { placement: MontyPlacement; language?: "sk" | "en"; focusHeading?: boolean; contactOnly?:boolean }) {
  const en = language === "en";
  const twoTone = placement === "puppy-first-visit" || placement === "dog-sitting-visit";
  const phoneTrackingSource = `monty_${placement.replace(/-/g, "_")}_phone`;
  return (
    <div className="monty-contact" data-monty-contact={placement}>
      <img className="monty-contact__dog" src={montyPortrait} alt="Monty" width={281} height={660} loading="lazy" decoding="async" />
      <DogSpeechBubble className="monty-contact__bubble">
        <h2 className="monty-contact__title font-display" data-monty-visit-title data-lead-form-intro={focusHeading || undefined} tabIndex={focusHeading ? -1 : undefined}>{twoTone ? <>{en ? "Free" : "Bezplatná"} <span data-monty-visit-accent>{en ? "introductory visit" : "úvodná návšteva"}</span></> : en ? "Free introductory visit" : FIRST_VISIT_HEADING}</h2>
        <p className="monty-contact__question font-display">{en ? "Would you and your dog like to meet us?" : FIRST_VISIT_SUBHEADING}</p>
        {placement === "paid-first-visit" ? <p>Vyplňte krátky nezáväzný formulár nižšie.</p> : <>
        <p className="monty-contact__call"><span>{en ? "You can call us on" : "Môžete nám zavolať na"}</span> <a className="monty-contact__phone font-display" href={"tel:" + PHONE} onClick={() => void trackCookielessInteraction("phone_click", phoneTrackingSource, language)}><span className="monty-contact__phone-badge">{PHONE_PRETTY}</span></a></p>
        {!contactOnly&&<p>{en ? "or fill in the short enquiry below." : "alebo vyplniť nezáväzný formulár nižšie."}</p>}
        </>}
      </DogSpeechBubble>
    </div>
  );
}
