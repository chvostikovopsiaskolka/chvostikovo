import montyPortrait from "@/assets/monty-contact.webp";
import { PHONE, PHONE_PRETTY } from "@/content/site";
import { DogSpeechBubble } from "./DogSpeechBubble";
import "./monty-contact.css";

export type MontyPlacement = "home-first-visit" | "paid-hero" | "puppy-first-visit";

export function MontyContact({ placement }: { placement: MontyPlacement }) {
  return (
    <div className="monty-contact" data-monty-contact={placement}>
      <img className="monty-contact__dog" src={montyPortrait} alt="Monty" width={281} height={660} loading="lazy" decoding="async" />
      <DogSpeechBubble className="monty-contact__bubble">
        <p className="monty-contact__question font-display">Chcete sa <span>informovať o škôlke?</span></p>
        <p>Môžete nám <strong>zavolať</strong></p>
        <a className="monty-contact__phone font-display" href={`tel:${PHONE}`}>{PHONE_PRETTY}</a>
        <p>alebo vyplniť <strong>formulár</strong> nižšie.</p>
      </DogSpeechBubble>
    </div>
  );
}
