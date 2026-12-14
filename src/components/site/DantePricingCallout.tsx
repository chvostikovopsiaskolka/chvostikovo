import { DogSpeechBubble } from "./DogSpeechBubble";
import dantePricing from "@/assets/dante-pricing.webp";
import "./pricing-dante.css";

export function DantePricingCallout({ campaign = false, headingId, heading = "Koľko stojí deň v škôlke?" }: { campaign?: boolean; headingId?: string; heading?: string } = {}) {
  return (
    <div className="pricing-dante" data-pricing-dante data-pricing-dante-campaign={campaign || undefined} data-pricing-dante-heading={headingId ? true : undefined}>
      <img className="pricing-dante__dog" src={dantePricing} alt="Dante" width={660} height={880} loading="lazy" decoding="async" />
      <DogSpeechBubble className="pricing-dante__bubble" slimTail>
        {headingId
          ? <h2 id={headingId} data-pricing-dante-copy className="pricing-dante__question">{heading}</h2>
          : <p data-pricing-dante-copy><strong className="pricing-dante__question">Koľko stojí deň v škôlke?</strong></p>}
      </DogSpeechBubble>
    </div>
  );
}
