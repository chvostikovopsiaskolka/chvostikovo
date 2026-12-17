import falcoPortrait from "@/assets/puppy-falco-cutout.webp";
import montyPortrait from "@/assets/monty-contact.webp";
import { DogSpeechBubble } from "./DogSpeechBubble";
import "./monty-contact.css";

export function PuppyCheckerCallout({ portrait = "falco", language = "sk" }: { portrait?: "falco" | "monty"; language?: "sk" | "en" } = {}) {
  const monty = portrait === "monty";
  return (
    <div className="monty-contact" data-puppy-checker-callout={portrait}>
      <img className="monty-contact__dog" data-puppy-checker-portrait src={monty ? montyPortrait : falcoPortrait} alt={monty ? "Monty" : "Falco"} width={monty ? 281 : 610} height={monty ? 660 : 1100} loading="lazy" decoding="async" />
      <DogSpeechBubble className="monty-contact__bubble">
        <h2 className="monty-contact__question font-display">{language === "en" ? "Check if your puppy is ready to start daycare." : "Zistite, či vaše šteniatko spĺňa podmienky prijatia do škôlky."}</h2>
        <p className="text-[.92em]">{language === "en" ? "We confirm admission after the introductory visit and vaccination check." : "Prijatie potvrdíme po kontrole očkovania a úvodnej návšteve."}</p>
      </DogSpeechBubble>
    </div>
  );
}
