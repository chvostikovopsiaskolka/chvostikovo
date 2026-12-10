import { DogSpeechBubble } from "./DogSpeechBubble";
import dantePricing from "@/assets/dante-pricing.webp";
import "./pricing-dante.css";

export function DantePricingCallout({ campaign = false }: { campaign?: boolean } = {}) {
  return (
    <div className="pricing-dante" data-pricing-dante data-pricing-dante-campaign={campaign || undefined}>
      <img className="pricing-dante__dog" src={dantePricing} alt="Dante" width={660} height={880} loading="lazy" decoding="async" />
      <DogSpeechBubble className="pricing-dante__bubble">
        <p data-pricing-dante-copy>
          Či mi rodičia zaplatia <strong className="font-bold text-[#782642]">jednorazový vstup</strong> alebo <strong className="font-bold text-[#a8246f]">permanentku</strong>, postarajú sa o mňa rovnako.
          <span className="mt-1 block"><strong className="font-bold text-[#a8246f]">Ak chodím viac než dvakrát do týždňa,</strong><br />s permanentkou sú návštevy výhodnejšie pre mojich rodičov.</span>
        </p>
      </DogSpeechBubble>
    </div>
  );
}
