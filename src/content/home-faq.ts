import { FAQ, PRICING, DAYCARE_RESERVATION_SK } from "./site";

export const HOME_PRICE_QUESTION = "Koľko stojí deň v psej škôlke?";
export const DAYCARE_VACCINES_SK = "Psík potrebuje platné očkovanie proti besnote, infekčným ochoreniam (DHPPi+L) a kotercovému kašľu. Na úvodnú návštevu si prineste očkovací preukaz.";
export const DAYCARE_VACCINES_EN = "Dogs need valid vaccinations against rabies, infectious diseases (DHPPi+L) and kennel cough. Bring your dog’s vaccination record to the introductory visit.";
export const DAYCARE_PRICE_SK = `Jednorazový celodenný vstup stojí ${PRICING[0]!.price}. Permanentka stojí ${PRICING[1]!.price} a zahŕňa 10 vstupov (20 € za deň). Úvodná návšteva je bezplatná.`;
const firstVisit = "Úvodná návšteva je bezplatná a trvá približne hodinu, najviac hodinu a pol. Psíka zoznamujeme s kolektívom postupne. Ak v skupine ešte nebol alebo potrebuje viac času, nevadí: podľa toho, ako sa cíti, sa dohodneme na ďalšom postupe.";
function faqAnswer(question: string) {
  return FAQ.find(item => item.q === question)?.a ?? "";
}
// Historical FAQ analytics IDs are intentionally not reassigned or double-counted.
// IDs 6 and 4 were merged into 7 and 3; 12 moved to the facilities page.
export const HOME_FAQ_MERGED_IDS:Readonly<Record<number,number>> = {6:7,4:3};
export const HOME_FAQ_FACILITIES_ID = 12;
// Keep the existing campaign answer while homepage cards are consolidated.
export const LEGACY_CAMPAIGN_PUPPY_ANSWER = "Áno, približne od 4 mesiacov, po ukončení požadovaných očkovaní a podľa toho, ako sa šteniatko cíti v kolektíve. Pripravenosť si môžete orientačne overiť na našej stránke pre šteniatka. O prijatí rozhodneme po úvodnej návšteve.";
export const HOME_PRIMARY_FAQ = [
  { trackingId: 7, q: "Pre koho je škôlka určená?", a: "V Chvostíkove vítame psíkov malých, stredných aj veľkých plemien vrátane šteniatok približne od 4 mesiacov s kompletným očkovaním. Nerozhoduje veľkosť, ale povaha psíka a jeho schopnosť bezpečne fungovať v kolektíve. Pri bezplatnej úvodnej návšteve spoločne zistíme, či je škôlka pre vášho psíka vhodná. Pre malé plemená máme samostatný priestor. Do spoločnej skupiny ich zaradíme iba vtedy, ak je to bezpečné a vhodné vzhľadom na ich veľkosť, povahu, aktivitu a počet psíkov." },
  { trackingId: 2, q: "Ako prebieha prvá návšteva psíka v škôlke?", a: firstVisit },
  { trackingId: 3, q: "Ako zabezpečujete bezpečnosť psíkov v škôlke?", a: "Bezpečnosť začína už vstupnou návštevou. Psíka, ktorý prejavuje známky agresie, do kolektívu neprijmeme. Po celý deň sú psíky pod neustálym dohľadom minimálne dvoch opatrovateľov, ktorí sledujú ich správanie a vzájomné reakcie. Keď je hra príliš divoká alebo vidíme napätie, prerušíme ju. Hru, pohyb a prechádzky striedame s oddychom. Do hry psíkov nenútime a tempo prispôsobujeme tomu, čo im v daný deň vyhovuje." },
  { trackingId: 16, q: "Aké očkovania potrebuje pes do psej škôlky?", a: DAYCARE_VACCINES_SK },
  { trackingId: 8, q: HOME_PRICE_QUESTION, a: DAYCARE_PRICE_SK },
  { trackingId: 13, q: "Musí psík chodiť do škôlky každý týždeň?", a: "Nemusí. Záleží na vašom režime a na tom, čo vášmu psíkovi vyhovuje. Môže prísť raz za mesiac, raz do týždňa alebo aj častejšie. Keď so škôlkou začína, odporúčame aspoň raz do týždňa, ideálne v rovnaký deň, aby si na nový režim ľahšie zvykol. Je to odporúčanie, nie podmienka." },
  { trackingId: 14, q: "Ako si rezervujem miesto v škôlke?", a: DAYCARE_RESERVATION_SK },
  { trackingId: 15, q: "Kedy môžem psíka priviesť a vyzdvihnúť?", a: "Sme otvorení od pondelka do piatku od 7:00 do 17:00. Psíkov prijímame od 7:00 do 8:30 a vyzdvihnúť si ich môžete od 14:00 do 17:00." },
  { trackingId: 9, q: "Ako funguje psí taxík?", a: faqAnswer("Zabezpečujete aj vyzdvihnutie a odvoz psíka?") + " Cesta tam aj späť stojí 10 €." },
  { trackingId: 10, q: "Zabezpečujete aj stravu?", a: "Počas bežného pobytu psíkom stravu nepodávame. Keďže sa cez deň hýbu, jedlo odporúčame doma s predstihom pred príchodom alebo po návrate a oddychu. Ak šteniatko alebo psík zo zdravotných dôvodov potrebuje jesť cez deň, povedzte nám to vopred a dohodneme sa individuálne." },
];
