import falcoPortrait from "@/assets/puppy-falco-cutout.webp";
import { DogSpeechBubble } from "./DogSpeechBubble";
import "./monty-contact.css";

export function FalcoCheckerCallout() {
  return (
    <div className="monty-contact" data-falco-checker-callout>
      <img className="monty-contact__dog" data-falco-checker-portrait src={falcoPortrait} alt="Falco" width={610} height={1100} loading="lazy" decoding="async" />
      <DogSpeechBubble className="monty-contact__bubble">
        <h2 className="monty-contact__question font-display">Zistite, či vaše šteniatko spĺňa podmienky prijatia do škôlky.</h2>
        <p>Ide o orientačné overenie. Prijatie potvrdíme po kontrole očkovania a úvodnej návšteve.</p>
      </DogSpeechBubble>
    </div>
  );
}
