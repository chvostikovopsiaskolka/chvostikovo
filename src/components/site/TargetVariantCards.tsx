import { ChevronRight, Hammer, Ruler, ShieldCheck, Star } from "lucide-react";
import targetLargeDog from "@/assets/products/target-large-dog.jpeg";
import targetMedium from "@/assets/products/target-medium-preview.jpg";
import targetSmallDog from "@/assets/products/target-small-dog.jpeg";

export type TargetSize = "large" | "medium" | "small";

export const TARGET_VARIANTS: Array<{
  value: TargetSize;
  dimension: string;
  description: string;
  price: string;
  image: string;
  alt: string;
}> = [
  {
    value: "medium",
    dimension: "30 × 15 cm",
    description: "Tréningová pomôcka s protišmykovým povrchom na nácvik postoja a cieleného dotyku labkou. Bežná výška je približne 5 cm. Na želanie ju prispôsobíme potrebám vášho psíka.",
    price: "18 €",
    image: targetMedium,
    alt: "Stredný drevený target 30 × 15 cm s protišmykovým povrchom",
  },
  {
    value: "large",
    dimension: "40 × 20 cm",
    description: "Tréningová pomôcka s protišmykovým povrchom na nácvik postoja a cieleného dotyku labkou. Bežná výška je približne 5 cm. Na želanie ju prispôsobíme potrebám vášho psíka.",
    price: "20 €",
    image: targetLargeDog,
    alt: "Veľký drevený target 40 × 20 cm pri tréningu psa",
  },
  {
    value: "small",
    dimension: "25 × 25 cm",
    description: "Štvorcový target s protišmykovým povrchom na presné položenie labky a prácu s postojom. Bežná výška približne 5 cm, na želanie upravíme.",
    price: "20 €",
    image: targetSmallDog,
    alt: "Malý drevený target 25 × 25 cm pri tréningu psa",
  },
];

const FEATURES = [
  { icon: ShieldCheck, label: "Protišmyk" },
  { icon: Hammer, label: "Ručná výroba" },
  { icon: Ruler, label: "Výška na mieru" },
] as const;

/** Product-only UI: preserve TargetSize and the existing submitProductInquiry contract. */
export function TargetVariantCards({ onInterest }: { onInterest: (size: TargetSize) => void }) {
  return (
    <div data-target-variant-cards role="region"
      aria-label="Drevené targety podľa rozmerov – na mobile posúvajte do strany"
      tabIndex={0}
      className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-4 touch-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-auto md:grid md:max-w-6xl md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
      {TARGET_VARIANTS.map((variant) => (
        <article key={variant.value} data-target-size={variant.value}
          data-product-variant-edge className="flex w-[87vw] max-w-[420px] min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-4xl bg-card shadow-soft sm:w-[58vw] md:w-auto md:max-w-none md:shrink">
          <div className="relative isolate overflow-hidden">
            <img src={variant.image} alt={variant.alt} loading="eager" decoding="async"
              className="h-[clamp(11rem,42vw,17rem)] w-full object-cover sm:h-[17rem] lg:h-[clamp(13rem,18vw,20rem)]"
              style={{ objectPosition: variant.value === "medium" ? "50% 56%" : variant.value === "small" ? "50% 100%" : "50% 90%" }} />
            <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 sm:inset-x-3 sm:bottom-3">
              <div aria-label="Vlastnosti targetu" className="flex items-stretch gap-1">
                {FEATURES.map(({ icon: Icon, label }) => (
                  <span key={label}
                    className="flex min-w-0 flex-1 items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border border-white/75 bg-[#fffaf1]/90 px-1 py-2 font-display text-[clamp(8px,2.2vw,11px)] font-semibold leading-none tracking-tight text-coral-dark shadow-[0_3px_12px_rgba(25,46,37,0.12)] backdrop-blur-md sm:gap-1 sm:px-1.5 sm:text-[10px]">
                    <Icon aria-hidden="true" className="size-3 shrink-0 text-coral-dark" />{label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <div data-target-card-heading className="flex items-center justify-between gap-2">
              <p className="min-w-0 font-display text-xs font-bold tracking-wider uppercase">
                <span className="text-coral">Target</span>
              </p>
              <span aria-hidden="true" data-target-decorative-stars
                className="flex shrink-0 items-center gap-0.5 text-[#e9b600]">
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} className="size-3.5 fill-current sm:size-4" strokeWidth={1.5} />
                ))}
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-forest">{variant.dimension}</h2>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-forest/75">
              {variant.description.split(/(protišmykovým povrchom|cieleného dotyku labkou|presné položenie labky|približne 5 cm)/u).map((part, index) =>
                index % 2 ? <strong key={index} className="text-forest">{part}</strong> : part
              )}
            </p>
            <div className="mt-6 flex items-center justify-between gap-2">
              <span className="min-w-0 text-left">
                <span className="block text-[11px] text-forest/60">Cena</span>
                <span className="block font-display text-2xl font-bold text-forest">{variant.price}</span>
              </span>
              <button type="button" onClick={() => onInterest(variant.value)}
                data-product-variant-interest aria-label={`Mám záujem o target ${variant.dimension}`}
                className="btn-coral inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 px-3 py-2 font-display text-xs font-bold sm:px-4 sm:text-sm">
                Mám záujem <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
