import { type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import falcoPortrait from "@/assets/puppy-falco-cutout.webp";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

export function HomePuppyPerspective({ detail, language = "sk" }: { detail?: ReactNode; language?: "sk" | "en" } = {}) {
  const id = detail ? "puppy-perspective" : "steniatka";
  const titleId = id + "-title";
  return (
    <section id={id} aria-labelledby={titleId}
      className="relative scroll-mt-24 bg-background px-4 pb-8 pt-12 sm:px-6 sm:pb-12 lg:pt-16">
      <div data-puppy-benefits-note={detail ? true : undefined} className={"relative isolate mx-auto grid gap-3 rounded-[28px] border border-[#f1dcb6] bg-[#ffe7bd] px-5 pb-6 shadow-card sm:px-7 lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)] lg:min-h-[210px] lg:items-end lg:gap-9 lg:rounded-[32px] lg:px-9 lg:pb-0" + (detail ? " max-w-[1120px]" : " max-w-[1000px]")}>
        <div className="relative mx-auto flex h-48 w-full max-w-[290px] items-end justify-center sm:h-56 lg:h-full lg:max-w-none">
          <div aria-hidden className="pointer-events-none absolute inset-x-1 top-8 bottom-4 rounded-full bg-[radial-gradient(ellipse,#ffcf8877,transparent_72%)]" />
          <img src={falcoPortrait} alt={language === "en" ? "Falco as a puppy" : "Falco ako šteniatko"} loading="lazy" decoding="async"
            className={"pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-[calc(100%+22px)] w-full object-contain object-bottom drop-shadow-[0_8px_9px_#75491e38] lg:bottom-4 lg:h-[calc(100%+24px)]"+(detail?" origin-bottom scale-90":"")}
            width={610} height={1100} />
        </div>
        <div className={detail ? "min-w-0 lg:py-8" : "min-w-0 text-center lg:self-center lg:py-8"}>
          <h2 id={titleId} className="font-display text-[clamp(23px,3vw,34px)] font-bold leading-tight tracking-tight text-forest">
            {detail ? (language === "en" ? "Our approach to puppies at daycare" : "Náš pohľad na šteniatko v škôlke") : (language==="en"?"Have a puppy?":"Máte šteniatko?")}
          </h2>
          {detail ? <figure data-puppy-perspective-quote className="mt-3 max-w-[65ch] text-sm leading-relaxed text-forest sm:text-base"><blockquote className="space-y-3 border-s-2 border-[#b82e7f]/50 ps-4">{detail}</blockquote><figcaption className="mt-4 text-end font-display text-sm font-bold text-[#78264f]">{language==="en"?"Adriana and Marek":"Adriana a Marek"}</figcaption></figure> : (
          <div>
          <p data-home-puppy-lead className="mx-auto mt-3 max-w-[47ch] text-sm leading-relaxed text-forest sm:text-base">{language==="en"?<>At daycare, puppies <strong>gradually get used to a new environment</strong>. We alternate <strong>play, movement and rest</strong> according to what they can manage, so we don’t overwhelm them physically or mentally.</>:<>V škôlke si šteniatka <strong>postupne zvykajú na nové prostredie</strong>. <strong>Hru, pohyb a oddych</strong> striedame podľa toho, čo zvládajú, aby sme ich nepreťažili fyzicky ani mentálne.</>}</p>
          <a href={language==="en"?"/en/puppy-daycare-kosice/":"/psia-skolka-pre-steniatka/"} onClick={() => void trackCookielessInteraction("nav_click", "home_puppy_story_to_puppy", language)}
            data-public-cta-standard className="mt-5 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-[#ad2479] px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
            {language==="en"?"More about puppy daycare":"Viac o škôlke pre šteniatka"} <ArrowRight size={17} aria-hidden="true" className="shrink-0" />
          </a>
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
