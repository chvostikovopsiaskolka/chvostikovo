import { SINGLE_VISIT_AGE_SK } from "./daycare-eligibility";

const M = "https://static.wixstatic.com/media/";

export const HERO_IMAGE = `${M}fdc688_6d964e3e1c8b48b6a84a4d5c3cdfd456~mv2.jpg/v1/fill/w_1905,h_1074,fp_0.50_0.50,q_90,usm_0.66_1.00_0.01,enc_auto/fdc688_6d964e3e1c8b48b6a84a4d5c3cdfd456~mv2.jpg`;

export const PHONE = "+421951069395";
export const PHONE_PRETTY = "+421 951 069 395";
export const EMAIL = "chvostikovo.psiaskolka@gmail.com";
export const DAYCARE_APPLICATION_PATHS = { sk: "/prihlaska-do-skolky/", en: "/en/daycare-application/" } as const;
export const MAP_LINK = "https://www.google.com/maps/search/?api=1&query=Chvost%C3%ADkovo+psia+%C5%A1k%C3%B4lka%2C+Po%C4%BEsk%C3%A1+6%2C+040+01+Ko%C5%A1ice";
// Canonical practical location copy shared by Aria, HOME FAQ and paid gallery.
export const DAYCARE_LOCATION_QUESTION = "Kde sa škôlka nachádza?";
export const DAYCARE_LOCATION_ANSWER = "Nájdete nás v Košiciach na Poľskej 6, medzi Starou nemocnicou a Verejným cintorínom.\n\nOdbočuje sa z ulice Rastislavova pri autoumyvárke.\nPriamo pri škôlke máme bezplatné parkovisko.\n\nAk prichádzate MHD, najbližšia je zastávka Poľská, kam premávajú autobusy 12 a 54.";
// Gallery chips and illustration already show parking; keep the full location answer for FAQ and Aria.
export const DAYCARE_LOCATION_WEB_COPY = DAYCARE_LOCATION_ANSWER.replace("\nPriamo pri škôlke máme bezplatné parkovisko.", "");
export const INQUIRY_TITLE = "Chcete nás s vaším psíkom spoznať?";
export const INQUIRY_SUBTITLE = "Vyplňte krátky nezáväzný formulár a ozveme sa vám.";
export const VISIT_INQUIRY_TITLE = "Máte záujem o návštevu?";
export const FACEBOOK = "https://www.facebook.com/profile.php?id=61564093374033";
export const INSTAGRAM = "https://www.instagram.com/chvostikovo.psiaskolka/";

export const ADDRESS = {
  street: "Poľská 6",
  city: "Košice",
  postalCode: "040 01",
  country: "Slovakia",
  countryCode: "SK",
};

export const BUSINESS_NAME = "Chvostíkovo psia škôlka";
export const BUSINESS_DESCRIPTION =
  "Psia škôlka Chvostíkovo v Košiciach – denné stráženie psov s individuálnym prístupom, bezpečným výbehom a celodenným dohľadom.";
export const OPENING_HOURS = [
  { dayOfWeek: "Monday", opens: "07:00", closes: "17:00" },
  { dayOfWeek: "Tuesday", opens: "07:00", closes: "17:00" },
  { dayOfWeek: "Wednesday", opens: "07:00", closes: "17:00" },
  { dayOfWeek: "Thursday", opens: "07:00", closes: "17:00" },
  { dayOfWeek: "Friday", opens: "07:00", closes: "17:00" },
];

export const GARDEN_PHOTO = `${M}fdc688_9f12012fbb7c4cb883a62be50c72cd7f~mv2.png/v1/fill/w_1200,h_1200,al_c,q_85,enc_auto/zahrada.png`;
export const SUNFLOWERS_PHOTO = `${M}fdc688_cfe63a54df4e4e26bb4d8f40be5b6bf7~mv2.jpg/v1/fill/w_1200,h_900,al_c,q_85,enc_auto/slnecnice.jpg`;


const g = (id: string, ext = "png") =>
  `${M}fdc688_${id}~mv2.${ext}/v1/fill/w_900,h_900,al_c,q_85,enc_auto/foto.${ext === "jpeg" ? "jpeg" : "png"}`;

export const DAYCARE_GALLERY_EXTRAS = [
  {
    src: g("b6593ef189ca4412b33245449e4a37b3"),
    alt: "Rocky odpočíva v psej škôlke Chvostíkovo",
  },
  {
    src: g("31234cf8269446f1b61673fcbb080139", "jpeg"),
    alt: "Iris a Gael oddychujú na gauči v psej škôlke Chvostíkovo",
  },
  {
    src: g("b932db1fd86c444aa1c985dc3ed1ac92"),
    alt: "Bella, Stella a Bebe v psej škôlke Chvostíkovo",
  },
  {
    src: g("2f4ca3a74b5445668e8de7cba425e0ad"),
    alt: "Dante a Ceresia v psej škôlke Chvostíkovo",
  },
];

export const GALLERY = [
  { src: g("a425c61c8c23451cbac0b8a33dd2a8bc"), alt: "Vnútorné priestory psej škôlky Chvostíkovo v Košiciach", caption: "Vnútorné priestory" },
  { src: g("623a001b7b884ca9b8475276ba28a74b"), alt: "Vonkajší výbeh pre psíkov v psej škôlke Chvostíkovo", caption: "Výbeh pre psíkov" },
  { src: g("783cf5d1cd9e4412900c168f3ed33463"), alt: "Škôlkári počas dňa v psej škôlke", caption: "Škôlkári počas dňa" },
  { src: g("041d4122616b43e1bd108794e344591d"), alt: "Škôlkári vo vonkajšom výbehu", caption: "Šalenie vo výbehu" },
  { src: g("98ef8646ebfa4ecdaa1a2d6234f42cd3"), alt: "Vnútorné priestory a naša svorka", caption: "Naša svorka" },
  { src: g("905946bdfc024a439515d21869b28341"), alt: "Oddych počas dňa v psej škôlke", caption: "Oddych nesmie chýbať" },
  { src: g("9f0c76ca6f8f4411a0feaf1aae3728e2"), alt: "Výbeh pre psíkov s rozlohou 80 m2", caption: "Výbeh 80 m²" },
  { src: g("0b04e4eb6c3640d39780b89f8a4967cd"), alt: "Škôlka pre psov v Košiciach s vlastným výbehom", caption: "Bezpečný výbeh" },
];

export const CARE = [
  {
    img: g("3922bb32a21642d5b57ed9938ffd256b"),
    pos: "object-[50%_18%]",
    title: "Aktívny deň",
    alt: "Aktívny deň v psej škôlke",
    text: "Hry s kamošmi, pohyb vo výbehu, nové podnety aj chvíle na mojkanie. Počas dňa striedame **aktivity s oddychom**, aby si psík užil program aj čas na vydýchnutie.",
  },
  {
    img: g("c8799fdc98554252af0a25aa67197faa"),
    pos: "object-[50%_12%]",
    title: "Celodenný dohľad",
    alt: "Celodenný dohľad v psej škôlke v Košiciach",
    text: "Počas celého pobytu na psíkov **dohliadajú minimálne dvaja opatrovatelia**. Sledujeme ich hru, vzájomné reakcie aj chvíle, keď potrebujú prestávku alebo pokojnejšie miesto.",
  },
  {
    img: g("edc3d7299bb443f2ad29502a3d0ea3c6"),
    pos: "object-[50%_10%]",
    title: "Individuálny prístup",
    alt: "Psia škôlka - weimarský stavač",
    text: "Niekto sa hneď pridá ku kamošom, iný potrebuje najprv pozorovať. Spoznávame **povahu, zvyky a potreby vášho psíka** a podľa nich prispôsobujeme jeho deň v škôlke.",
  },
];

export const REVIEWS = [
  {
    name: "Ján & Max",
    text: "Náš Max navštevuje škôlku od svojich šteniatkovských čias a bolo to naše najlepšie rozhodnutie. Spoznal kopec kamarátov, na ktorých sa stále teší a vzhľadom na to, že má veľa energie, mu škôlka poskytuje dostatočné vybláznenie a interakcie s ostatnými chlpáčmi. Pre nášho Maxa ako člena rodiny chceme to najlepšie, čo nám Chvostíkovo so svojimi úžasnými majiteľmi poskytuje. Škôlku vrelo odporúčame ako to naj miesto pre každého štvornohého nezbedníka.",
  },
  {
    name: "Ľubka & Aron",
    text: "Odporúčam ❤️ úžasní majitelia, ktorí milujú psíkov a je to vidieť. Keď nechcete nechávať svojho psíka samého doma, lepšie miesto nenájdete. Áron je tam šťastný a vždy sa tam vyblázni.",
  },
  {
    name: "Erik & Gaston",
    text: "Skvelé miesto, skvelí ľudia! Náš psík od radosti nevie obsedieť pred dverami, kým sa konečne otvoria.",
  },
  {
    name: "Dominika & Eros",
    text: "Toto miesto odporúčam všetkými desiatimi! Do škôlky nosím pravidelne šteniatko dalmatínca, ktoré len tak hocikomu nezverím. Majitelia sú neskutočne milí, ľudskí a psíky vyslovene majú radi. Erosko je aj vďaka nim socializovaný, naučil sa kamošiť s veľkými plemenami. Eros sa do škôlky vždy veľmi teší a skučí v aute, keď ho beriem preč, že sa chce ešte vrátiť. Som veľmi rada, že som Chvostíkovo objavila! Silno odporúčam! 🐾",
  },
  {
    name: "Heka & Leraie",
    text: "Škôlku pre psov Chvostíkovo môžem naozaj len odporučiť. Môj Leraie sa tam vždy teší na kamarátov a mňa teší, že je v rukách skvelých ľudí ❤️",
  },
  {
    name: "Alena & Becky",
    text: "Po dlhom hľadaní sme konečne našli škôlku a ľudí, ku ktorým mám dôveru. Naša Becky sa veľmi teší na každú návštevu, výborne bolo o ňu postarané aj počas našej dovolenky. Túto škôlku odporúčam každému. 😍🐕",
  },
  {
    name: "Bianka & Monty",
    text: "Škôlku Chvostíkovo odporúčam všetkými desiatimi. Je vidieť, že majitelia majú psov naozaj radi, môj psík sa do škôlky vždy veľmi teší a domov sa vracia spokojný a unavený z hry – keď pre neho prídeme, ani sa mu nechce domov 😋 Komunikácia je vždy bezproblémová. Super výhodou je aj výbeh!",
  },
  {
    name: "Zuzana & Bullo",
    text: "Chvostíkovo je výborná škôlka. Náš Bullo sa krásne socializuje, našiel si veľa nových kamarátov. Majitelia sú úžasní ľudia, ktorým môžeme dôverovať. Viem, že lepšiu škôlku sme ani vybrať nemohli. Určite škôlku odporúčame. 😉🐾🐾🐾 A ďakujeme, že môže Bullo chodiť k Vám. 🐾😉",
  },
  {
    name: "Martina & Belisha",
    text: "Veľká spokojnosť! Majitelia škôlky majú úžasný prístup, sú milí, starostliví a vždy ochotní pomôcť. Po presťahovaní do nových priestorov dokonca zabezpečili nášmu psíkovi odvoz do škôlky, čo nám veľmi uľahčilo život. Beli sa tam vždy veľmi teší a domov sa vracia šťastná a príjemne unavená. Odporúčame všetkým, ktorí hľadajú kvalitnú a láskyplnú starostlivosť pre svojich psíkov! 🫶",
  },
  {
    name: "Dagmar & Merlin",
    text: "Chvostíkovo je najúžasnejšia škôlka akú poznám, úžasný prístup, starostlivosť o môjho miláčika, celý deň sa hrá, má výbeh aj kamarátov, domov príde, navečeria sa a spinká. Mne táto možnosť škôlky úžasne pomáha – keď pracujem, môj psík nie je doma sám, má spoločnosť. Majitelia sú láskaví, psíkom dávajú pohladenie a ❤️ Som veľmi vďačná za všetko, čo robíte pre nás 👍",
  },
  {
    name: "Richard a Bella",
    text: "Výborná škôlka, skvelý prístup majiteľov, pes sa tam nešmýka ako na klzisku, odporúčam určite. Bella sa tam stále teší. ❤️👍",
  },
  {
    name: "Gabriela & Arsi",
    text: "Psia škôlka Chvostíkovo je skvelé miesto, kde bude o vášho psíka veľmi dobre postarané. Personál je úplne super – milí, ochotní a vidno, že psy fakt milujú. Prostredie je čisté, bezpečné a psíci majú kopec priestoru na hranie aj oddych. Odporúčam všetkým, ktorí hľadajú miesto, kde sa o ich psa postarajú ako o vlastného. 🥰🐾",
  },
  {
    name: "Helena & Colin",
    text: "Colin navštevuje Chvostíkovo už zopár mesiacov. Je to border kólia a teda má viac energie ako väčšina psíkov. Tu to ale neprekáža. Zahrá sa s loptičkou aj s ostatnými a domov ho berieme s tým, že má za sebou aktívny, dobre strávený deň... a my pred sebou pokojný večer :D Majitelia sú milí ľudia, ktorým sa nebojím psíka nechať na starosť.",
  },
  {
    name: "Anita & Bora",
    text: "Super starostlivosť o psíka :) Milí majitelia, dostatok štvornohých nezbedníkov na vyšantenie sa. Určite odporúčam, nebol problém i s jednorazovou návštevou :) Keby bývame bližšie, v Chvostíkove sme určite častejšie. 👍🏻",
  },
  {
    name: "Alžbeta & Eliška",
    text: "Ak hľadáte miesto, kde bude váš psík spokojný, tak určite navštívte túto škôlku. Majitelia sú milí, veľmi ústretoví a naša Eliška sa do škôlky vždy teší. Po škôlke máme doma šťastného a unaveného psíka. Ďakujeme",
  },
  {
    name: "Martin & Monty",
    text: "Profesionálny prístup majiteľov. Ideálne miesto pre psíkov na socializáciu, hranie sa a vybitie energie. Náš pes to tu zbožňuje. Odporúčam 😊",
  },
];


export const WHY = [
  {
    title: "Keď ste cez deň preč",
    text: "Práca, vybavovanie alebo nečakané povinnosti? Nie vždy môže ísť psík s vami. U nás má počas vašej neprítomnosti spoločnosť a ľudí, ktorí sa oňho postarajú.",
  },
  {
    title: "Keď má energie na rozdávanie",
    text: "Máte doma psíka, ktorý by najradšej stále niečo podnikal? Doprajte mu deň s pohybom, hrami a novými podnetmi, medzi ktorými nechýba ani oddych.",
  },
  {
    title: "Keď mu chcete dopriať deň s kamošmi",
    text: "Škôlka nemusí byť iba riešením, keď nestíhate. Aj psík, ktorý zvláda zostať doma, si môže užiť zmenu, spoločnosť a zážitky s ďalšími chlpáčmi.",
  },
];

// Shared visible application wording; backend field values remain compatible.
export const APPLICATION_TITLE = "Prihláška do škôlky";
export const APPLICATION_SUBTITLE = "Vyplňte prihlášku, ak plánujete so svojím psíkom navštevovať škôlku pravidelne. Povedzte nám viac o ňom a dohodneme s vami ďalší postup.";

export const FIRST_VISIT_BOOKING = "Na úvodnú návštevu príďte až po dohode termínu. Najprv nám zavolajte alebo vyplňte formulár. Ozveme sa vám a dohodneme termín.";
export const FIRST_VISIT_QUESTION = "Ako prebieha zápis psíka?";
export const DAYCARE_VISIT_HOURS = {
  sk: ["Škôlka je otvorená ", "od pondelka do piatku od 7:00 do 17:00", ". Miesto si rezervujte vopred."],
  en: ["Daycare is open ", "Monday to Friday, 7:00–17:00", ". Please book your dog’s place in advance."],
} as const;
export const DAYCARE_VISIT_HOURS_SK = DAYCARE_VISIT_HOURS.sk.join("");
export const DAYCARE_VISIT_HOURS_EN = DAYCARE_VISIT_HOURS.en.join("");
export const DAYCARE_WALKS_SK = "Počas dňa psíkom zabezpečujeme pravidelné venčenie podľa ich potrieb.";
export const DAYCARE_WALKS_EN = "Dogs have regular toilet breaks according to their needs.";
export const FIRST_VISIT_STEPS_SK = [
  { title: "Prvý kontakt", text: "Zavolajte nám alebo vyplňte formulár.\nPovedzte nám, prečo hľadáte škôlku, aký je váš psík a čo potrebuje. Spomeňte aj obavy alebo náročné situácie, nielen to dobré. Potom si dohodneme termín úvodnej návštevy." },
  { title: "Príďte nás spoznať", text: "Úvodná návšteva je bezplatná.\nTrvá približne hodinu, najviac hodinu a pol. Pozrieme sa, ako psík reaguje na ľudí a ostatných psov." },
  { title: "Zo psíka sa stane škôlkár", text: "Ak sa u nás váš psík cíti dobre a sadne si s ostatnými, zapíšeme ho do škôlky. Ukážeme vám, ako si rezervovať prvý deň, a dohodneme sa, ako začať tempom, ktoré mu vyhovuje." },
];
export const FIRST_VISIT_STEPS_EN = [
  { title: "Get in touch", text: "Call us or fill in the form.\nTell us why you’re looking for daycare, what your dog is like and what they need. Share any worries or difficult situations as well as the good things. Then we’ll agree a date for the introductory visit." },
  { title: "Come and meet us", text: "The introductory visit is free.\nIt lasts about an hour, or up to 90 minutes. We see how your dog responds to people and other dogs." },
  { title: "Your dog joins daycare", text: "If your dog feels comfortable with us and gets on with the group, we’ll enrol them. We’ll show you how to book their first day and agree on a pace that suits them." },
];
export const FIRST_VISIT_ANSWER = FIRST_VISIT_STEPS_SK.map(({title,text},i)=>`${i+1}. ${title}: ${text.replace(/\n/g," ")}`).join("\n\n");
export const DAYCARE_RESERVATION_SK = "Ak k nám ešte nechodíte, najprv si dohodneme bezplatnú úvodnú návštevu. Škôlkari si miesto rezervujú v zákazníckej appke, ideálne na nasledujúci týždeň do nedele 20:00. Ak potrebujete termín neskôr, ozvite sa nám a pozrieme voľné miesta.";

export const REQUIRED_VACCINE_POINTS = [
  "besnote",
  "infekčným ochoreniam (DHPPi: psinka, infekčná hepatitída, parvoviróza a parainfluenza; L: leptospiróza)",
  "kotercovému kašľu",
];
export const REQUIRED_VACCINE_INTRO = "Potrebujete platný očkovací preukaz s očkovaním proti:";
export const REQUIRED_PARASITE_COPY = "Psík musí byť pravidelne odčervovaný a chránený proti vonkajším parazitom.";

export const REQUIREMENTS = [
  {
    title: "Očkovanie a prevencia",
    text: "Podmienkou je platný očkovací preukaz so všetkými povinnými vakcínami proti besnote, infekčným ochoreniam (DHPPi: psinka, infekčná hepatitída, parvoviróza a parainfluenza; L: leptospiróza) a kotercovému kašľu. Psík musí byť pravidelne odčervovaný a chránený proti vonkajším parazitom.",
  },
  {
    title: "Správanie psíka",
    text: "Psík musí byť nekonfliktný voči iným psom aj ľuďom. Neprijímame agresívne psy ani psy s prejavmi neprimeraného správania. Z bezpečnostných dôvodov neprijímame psy označené ako nebezpečné alebo ťažko zvládnuteľné v kolektíve.",
  },
  {
    title: "Hygiena",
    text: "Psík musí mať základné hygienické návyky v interiéri, pričom pri šteniatkach sa prihliada na ich vek a vývoj. Majiteľ je povinný psa ráno vyvenčiť pred príchodom do škôlky. " + DAYCARE_WALKS_SK,
  },
  {
    title: "Zdravotný stav",
    text: "Prijímame psíkov bez prenosných ochorení, ktorých zdravotný stav umožňuje bezpečný pobyt v kolektíve. V prípade chronických ochorení nás, prosím, informujte vopred. Hárajúce feny do škôlky neprijímame.",
  },
  { title: "Úvodná návšteva", text: FIRST_VISIT_BOOKING },
];

export const INCLUDED = [
  "Profesionálne a bezpečné denné stráženie",
  "Prechádzky a výbeh s rozlohou až 80 m²",
  "Aktívny deň, hry a šantenie s kamošmi",
  "Rodinné prostredie a celodenný dohľad",
  "Fotky a videá z priebehu dňa",
  "Individuálny prístup ku každému psíkovi",
  "Pitný režim a zdravé mlsky",
];

export const PRICING = [
  {
    name: "Jednorazový vstup",
    price: "25 €",
    note: SINGLE_VISIT_AGE_SK,
    highlight: false,
  },
  {
    name: "Permanentka",
    price: "200 €",
    note: "10 vstupov – ušetríte 50 €.",
    highlight: true,
  },
];


export const FAQ = [
  {
    q: "Bude môj psík počas dňa niekedy sám bez dozoru?",
    a: "Nie. Psíkovia sú počas pobytu v škôlke pod celodenným dohľadom a vždy sú s nimi minimálne dvaja skúsení opatrovatelia.",
  },
  {
    q: "Ako prebieha prvá návšteva psíka v škôlke?",
    a: FIRST_VISIT_ANSWER,
  },
  {
    q: "Ako zabezpečujete bezpečnosť psíkov v škôlke?",
    a: "Bezpečnosť začína už vstupnou návštevou. Počas nej zisťujeme, ako psík reaguje na ostatných psov, cudzích ľudí a nové prostredie. Ak sa prejavuje výrazne agresívne alebo jeho správanie nie je vhodné pre pobyt v kolektíve, do škôlky ho neprijmeme.\n\u00a0Chvostíkovo nie je výcvikové centrum, preto v rámci bežných návštev neriešime prevýchovu agresívneho alebo problémového správania s cieľom zaradiť psíka do kolektívu.\n\u00a0Počas pobytu sú psíkovia pod neustálym dohľadom. Sledujeme ich správanie a vzájomné interakcie, aby sme dokázali včas predchádzať nedorozumeniam a situáciám, ktoré by mohli prerásť do konfliktu.\n\nRovnako dôležité je pre nás aj fyzické zdravie psíkov. Hru a pohyb počas dňa regulujeme a nenechávame psov hrať sa bez prestávky alebo až do úplného vyčerpania. Aktivitu vždy prispôsobujeme konkrétnym psíkom aj aktuálnym podmienkam. Počas horúcich dní dbáme na prevenciu prehriatia a obmedzujeme intenzívnu či dlhú aktivitu vonku. V daždivom alebo nepriaznivom počasí zase volíme kratšie a podľa potreby častejšie venčenia.\n\u00a0Súčasťou dňa je preto aj pravidelný oddych a čas na upokojenie. Ak si všimneme, že sa psík necíti komfortne, je nezvyčajne unavený alebo sa zmení jeho nálada, správanie či zdravotný stav, situáciu konzultujeme s majiteľom. Ak je to potrebné, pobyt ukončíme skôr, aby sme psíka zbytočne nezaťažovali a predišli prípadnému zhoršeniu jeho stavu.",
  },
  {
    q: "Aký je cenník služieb?",
    a: "Viac o cenníku za služby psej škôlky nájdete v sekcii „Cenník“.",
  },
  {
    q: "Musím si rezervovať termín vopred?",
    a: DAYCARE_RESERVATION_SK,
  },
  {
    q: "Hrajú sa psíkovia v škôlke celý deň?",
    a: "Nie. Pohyb, hra a kontakt s ostatnými psami sú dôležitou súčasťou dňa, ale rovnako dôležitý je pre nás oddych. V škôlke máme denný režim, v ktorom sa striedajú aktivity s časom na upokojenie a odpočinok.\n\u00a0Chceme, aby sa psík dokázal nielen hrať s ostatnými, ale aj oddychovať v prostredí, kde sú okolo neho ďalší psi a rôzne podnety.\n\u00a0Pri šteniatkach navyše prispôsobujeme dĺžku a intenzitu aktivít ich veku, aby sme zbytočne nepreťažovali vyvíjajúci sa pohybový aparát a organizmus.",
  },
  {
    q: "Čo ak môj psík ešte nikdy nebol v kolektíve psov?",
    a: "Práve na to slúži vstupná návšteva. Zistíme, ako psík reaguje na nové prostredie, cudzích ľudí a ostatných psov a či sa v kolektíve cíti dobre.\n\u00a0Ak zatiaľ so skupinou psov nemá skúsenosti, nemusí to byť problém. Zoznamovanie prebieha postupne a ku každému psíkovi pristupujeme individuálne. Ak potrebuje viac času, adaptačný proces prispôsobíme jeho tempu.",
  },
  {
    q: "Zabezpečujete aj vyzdvihnutie a odvoz psíka?",
    a: "Áno, ponúkame službu vyzdvihnutia a odvozu psíka za 5 € za jednu jazdu. Ak máte o ňu záujem, dajte nám, prosím, vedieť už spolu s rezerváciou psíka. Podrobnosti vieme doladiť individuálne po telefonickom kontakte.",
  },
  {
    q: "Prijímate aj šteniatka?",
    a: "Podmienkou prijatia je ukončené kompletné očkovanie vrátane očkovania proti kotercovému kašľu. V prípade záujmu o prihlásenie šteniatka nás, prosím, kontaktujte telefonicky, aby sme spolu prebrali všetky potrebné informácie a vhodný adaptačný proces pre vášho psíka.",
  },
  {
    q: "Zabezpečujete aj stravu?",
    a: "V rámci denného pobytu psíkom stravu nepodávame.\u00a0\nKeďže deň v škôlke zahŕňa pohyb, hry a šantenie, z bezpečnostných dôvodov chceme minimalizovať riziko torzie žalúdka, ktoré môže súvisieť aj s intenzívnou aktivitou po kŕmení.\u00a0\nPreto odporúčame psíka nakŕmiť s dostatočným predstihom pred príchodom do škôlky a ďalšie jedlo mu podať až po návrate domov a následnom oddychu.\n\u00a0Ak má váš psík alergiu alebo špeciálne stravovacie obmedzenia, prineste mu, prosím, vlastné maškrty.\n",
  },
  {
    q: "Aké sú otváracie hodiny?",
    a: DAYCARE_VISIT_HOURS_SK,
  },
];



export const PAID_ARIA_GREETING = "Ahoj, opýtaj sa ma, čo ťa zaujíma o škôlke.";

/** Public review selection and provider verification disclosure. */
export const REVIEW_VERIFICATION_COPY = {
  sk: { heading: "Overovanie recenzií", body: "Na webe zobrazujeme výber recenzií z Google a Facebooku. Pred zverejnením overujeme, či autor patrí medzi ľudí, ktorí využili služby škôlky." },
  en: { heading: "Review verification", body: "We display a selection of reviews from Google and Facebook. Before publishing, we check that the reviewer has used our daycare services." },
} as const;
