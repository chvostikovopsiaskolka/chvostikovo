import montyPortrait from "@/assets/monty-contact.webp";
import { PHONE, PHONE_PRETTY } from "@/content/site";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING } from "./LeadStepForm";
import { DogSpeechBubble } from "./DogSpeechBubble";
import "./monty-contact.css";

export type MontyPlacement = "home-first-visit" | "paid-hero" | "puppy-first-visit" | "paid-first-visit" | "home-contact";

export function MontyContact({ placement }: { placement: MontyPlacement }) {
  const phoneTrackingSource = `monty_${placement.replace(/-/g, "_")}_phone`;
  return (
    <div className="monty-contact" data-monty-contact={placement}>
      <img className="monty-contact__dog" src={montyPortrait} alt="Monty" width={281} height={660} loading="lazy" decoding="async" />
      <DogSpeechBubble className="monty-contact__bubble">
        <h2 className="monty-contact__title font-display" data-monty-visit-title>{FIRST_VISIT_HEADING}</h2>
        <p className="monty-contact__question font-display">{FIRST_VISIT_SUBHEADING}</p>
        {placement === "paid-first-visit" ? <p>Vyplňte krátky nezáväzný formulár nižšie.</p> : <>
        <p className="monty-contact__call"><span>Môžete nám zavolať na</span> <a className="monty-contact__phone font-display" href={"tel:" + PHONE} onClick={() => void trackCookielessInteraction("phone_click", phoneTrackingSource, "sk")}><span className="monty-contact__phone-badge">{PHONE_PRETTY}</span></a></p>
        <p>alebo vyplniť nezáväzný formulár nižšie.</p>
        </>}
      </DogSpeechBubble>
    </div>
  );
}
