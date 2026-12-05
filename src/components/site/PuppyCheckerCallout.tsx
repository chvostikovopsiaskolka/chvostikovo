import falcoPortrait from "@/assets/puppy-falco-cutout.webp";
import montyPortrait from "@/assets/monty-contact.webp";
import { DogSpeechBubble } from "./DogSpeechBubble";
import "./monty-contact.css";

export function PuppyCheckerCallout({ portrait = "falco" }: { portrait?: "falco" | "monty" } = {}) {
  const monty = portrait === "monty";
  return (
    <div className="monty-contact" data-puppy-checker-callout={portrait}>
      <img className="monty-contact__dog" data-puppy-checker-portrait src={monty ? montyPortrait : falcoPortrait} alt={monty ? "Monty" : "Falco"} width={monty ? 281 : 610} height={monty ? 660 : 1100} loading="lazy" decoding="async" />
      <DogSpeechBubble className="monty-contact__bubble">
        <h2 className="monty-contact__question font-display">Zistite, či vaše šteniatko spĺňa podmienky prijatia do škôlky.</h2>
        <p className="text-[.92em]">Prijatie potvrdíme po kontrole očkovania a úvodnej návšteve.</p>
      </DogSpeechBubble>
    </div>
  );
}
