import { DAYCARE_WALKS_SK, REQUIREMENTS, REQUIRED_VACCINE_INTRO, REQUIRED_VACCINE_POINTS, REQUIRED_PARASITE_COPY } from "@/content/site";

// One admission contract for home, paid LEAD and Aria.
export const ARIA_PREVIEW_REQUIREMENTS = REQUIREMENTS;

const IMPORTANT = [
  "platný očkovací preukaz",
  "Zavolajte nám alebo vyplňte formulár",
  "náročné situácie, nielen to dobré",
  "Úvodná návšteva je bezplatná",
  "Bezplatná úvodná návšteva",
  "najviac hodinu a pol",
  "2–3 kratšie návštevy",
  "zapíšeme ho do škôlky",
  "až po dohode termínu",
  "Psík musí mať základné hygienické návyky v interiéri",
  DAYCARE_WALKS_SK,
  "Prijímame psíkov bez prenosných ochorení",
  "Hárajúce feny do škôlky neprijímame",
  "stredné a veľké psy",
  "približne od 4 mesiacov",
  "očkované šteniatka",
  "nad 15 kg",
  "Vyžadujeme potrebné očkovania, dobrý zdravotný stav a vhodnosť do kolektívu",
  "Nie každý psík si zvykne rovnako rýchlo.",
  "môžeme odporučiť ešte 2–3 kratšie návštevy",
  "Veľmi dôležité je, aby nám majiteľ o svojom psíkovi povedal pravdivo všetko – nielen to dobré.",
  "Čím lepšie psíka poznáme, tým lepšie vieme jeho prvé návštevy prispôsobiť.",
  "besnote",
  "infekčným ochoreniam",
  "kotercovému kašľu",
  "Pred nástupom do škôlky",
  "každý nový psík",
  "vstupnú návštevu",
  "očkovací preukaz",
  "povinnými vakcínami",
  "pravidelne odčervovaný",
  "nekonfliktný voči iným psom aj ľuďom",
  "Neprijímame agresívne psy",
  "psy označené ako nebezpečné alebo ťažko zvládnuteľné v kolektíve",
  "základné hygienické návyky",
  "V prípade chronických ochorení nás, prosím, informujte vopred",
  "celodenným dohľadom",
  "minimálne dvaja skúsení opatrovatelia",
  "úvodná návšteva",
  "prvú návštevu",
  "základné podmienky",
].sort((a, b) => b.length - a.length);

const escapeRx = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const importantRx = new RegExp("(" + IMPORTANT.map(escapeRx).join("|") + ")", "gi");
const importantSet = new Set(IMPORTANT.map((phrase) => phrase.toLocaleLowerCase("sk")));

export function AriaHighlightedText({ text, emphasisClassName = "text-forest" }: { text: string; emphasisClassName?: string }) {
  return <>{text.split(importantRx).map((part, i) =>
    importantSet.has(part.toLocaleLowerCase("sk"))
      ? <strong key={i} className={"font-bold " + emphasisClassName}>{part}</strong>
      : part
  )}</>;
}

export function AdmissionVaccinationList({ className }: { className?: string }) {
  return <div data-admission-vaccination-list className={className}>
    <p><AriaHighlightedText text={REQUIRED_VACCINE_INTRO} /></p>
    <ul className="list-disc space-y-0.5 pl-5">
      {REQUIRED_VACCINE_POINTS.map((item, index) => <li key={item}><AriaHighlightedText text={item} />{index === REQUIRED_VACCINE_POINTS.length-1 ? "." : ","}</li>)}
    </ul>
    <p>{REQUIRED_PARASITE_COPY}</p>
  </div>;
}
