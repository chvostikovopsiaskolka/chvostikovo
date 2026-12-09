import { DogSpeechBubble } from "./DogSpeechBubble";
import dantePricing from "@/assets/dante-pricing.webp";
import "./pricing-dante.css";

export function DantePricingCallout({ campaign = false }: { campaign?: boolean } = {}) {
  return (
    <div className="pricing-dante" data-pricing-dante data-pricing-dante-campaign={campaign || undefined}>
      <img className="pricing-dante__dog" src={dantePricing} alt="Dante" width={660} height={880} loading="lazy" decoding="async" />
      <DogSpeechBubble className="pricing-dante__bubble">
        <p data-pricing-dante-copy>
          Či mi rodičia zaplatia jednorazový vstup alebo permanentku, <strong className="font-bold text-black">postarajú sa o mňa rovnako</strong>.
          <span className="mt-1 block">Ak chodím viac než dvakrát do týždňa, s permanentkou sa mi návštevy oplatia viac.</span>
        </p>
      </DogSpeechBubble>
    </div>
  );
}
