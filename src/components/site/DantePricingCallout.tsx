import { DogSpeechBubble } from "./DogSpeechBubble";
import dantePricing from "@/assets/dante-pricing.webp";
import "./pricing-dante.css";

export function DantePricingCallout({ campaign = false }: { campaign?: boolean } = {}) {
  return (
    <div className="pricing-dante" data-pricing-dante data-pricing-dante-campaign={campaign || undefined}>
            <img className="pricing-dante__dog" src={dantePricing} alt="Dante" width={660} height={880} loading="lazy" decoding="async" />
            <DogSpeechBubble className="pricing-dante__bubble">
              <p data-pricing-dante-copy>V každom vstupe dostane psík to isté. <strong className="font-bold text-black">Nerobíme rozdiely.</strong> Permanentka je len cenovo výhodnejšia pre pravidelných zákazníkov. <span data-daycare-visit-hours className="mt-2 block font-semibold text-forest">Škôlka je otvorená <strong data-daycare-hours-highlight className="font-bold text-[#954400]">od pondelka do piatku od 7:00 do 17:00</strong>. Miesto v škôlke si musíte rezervovať vopred.</span><strong data-pass-attendance className="mt-2 block font-bold text-forest">Podmienkou kúpy permanentky je pravidelná návšteva škôlky minimálne 2× týždenne.</strong></p>
            </DogSpeechBubble>
          </div>
  );
}
