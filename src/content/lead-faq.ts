import { DAYCARE_PRICE_SK, HOME_PRIMARY_FAQ, LEGACY_CAMPAIGN_PUPPY_ANSWER } from "./home-faq";
import { FAQ } from "./site";
import { DAYCARE_ELIGIBILITY_ANSWER } from "./daycare-eligibility";

type LeadFaq = { id: string; q: string; a: string; href?: string; linkLabel?: string };
const answer = (question: string) => {
  const item = FAQ.find(item => item.q === question);
  if (!item) throw new Error("Missing canonical daycare FAQ: " + question);
  return item.a;
};

const sharedHomeAnswer = (q: string) => {
  const item = HOME_PRIMARY_FAQ.find(item => item.q === q);
  if (!item) throw new Error("Missing shared FAQ: " + q);
  return item.a;
};

/** One ordered campaign FAQ source; no widget coupling or tracking changes. */
export const LEAD_FAQ: readonly LeadFaq[] = [
  { id: "eligibility", q: "Pre koho je škôlka určená?", a: DAYCARE_ELIGIBILITY_ANSWER },
  { id: "supervision", q: "Bude môj psík počas dňa niekedy sám bez dozoru?", a: answer("Bude môj psík počas dňa niekedy sám bez dozoru?") },
  { id: "first-visit", q: "Ako prebieha prvá návšteva psíka v škôlke?", a: sharedHomeAnswer("Ako prebieha prvá návšteva psíka v škôlke?"), href: "#lead-first-visit", linkLabel: "Prvá návšteva v 3 krokoch" },
  { id: "pricing", q: "Koľko stojí deň v škôlke?", a: DAYCARE_PRICE_SK, href: "#lead-pricing", linkLabel: "Prejsť na cenník" },
  { id: "taxi", q: "Ako funguje psí taxík?", a: sharedHomeAnswer("Ako funguje psí taxík?") },
  { id: "puppies", q: "Prijímate aj šteniatka?", a: LEGACY_CAMPAIGN_PUPPY_ANSWER, href: "#aria-puppy-check", linkLabel: "Zistite, či šteniatko spĺňa podmienky" },
  { id: "play-rest", q: "Hrajú sa psíkovia v škôlke celý deň?", a: "Nie. Hru a pohyb striedame s pokojnejšími chvíľami a do hry psíkov netlačíme. Naučiť sa oddychovať je rovnako dôležité ako naučiť sa hrať. Zíde sa vám to aj mimo škôlky, napríklad keď si v kaviarni chcete v pokoji dopiť kávu a psík si pri vás ľahne." },
];
