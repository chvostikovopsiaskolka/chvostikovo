import { VISIT_SAFETY } from "@/content/visit-safety";
import { useState, useRef } from "react";
import { FormDialog } from "./FormDialog";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm } from "./LeadStepForm";
import { EnglishInquiryForm } from "./EnglishInquiryForm";
import { trackMarketingInteraction } from "@/lib/analytics";
import { BookOpen, ArrowRight } from "lucide-react";
import { ChvostikovoPaw } from "./ChvostikovoPaw";
import { DaycareCheck } from "./DaycareCheck";
import { FirstVisitPhoto } from "./FirstVisitPhoto";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import arrival from "@/assets/care-individual-original.webp";
import play from "@/assets/care-dog-friends-square.webp";
import rest from "@/assets/care-supervision-original.webp";
import careGroup from "@/assets/home-care-group-cutout.webp";
import careIndividual from "@/assets/home-care-individual-cutout.webp";
import careContact from "@/assets/home-care-contact-cutout.webp";
import careHealth from "@/assets/daycare-intro-campaign.webp";
// Marek-supplied real daycare photo: AI-assisted background removal, owner-approved +6% RGB brightness; alpha WebP delivery derivative.
import careRestBed from "@/assets/home-care-rest-derived.webp";
import "./home-daycare-sections.css";

type Language = "sk" | "en";
const copy = {
  sk: {
    join: "Ako prihlásiť psíka do škôlky?",
    visit: "Ako prebieha úvodná návšteva v psej škôlke?",
    enroll: [
      ["Ozvite sa nám", <>Zavolajte nám alebo vyplňte formulár.</>],
      ["Porozprávame sa po telefóne", <>Poviete nám, aký je váš psík a prečo hľadáte škôlku. <strong>Spomeňte aj náročné situácie:</strong> čoho sa bojí, kedy zavrčí alebo či mal konflikt s iným psom. Dohodneme si termín. <strong>Úvodná návšteva je bezplatná.</strong></>],
      ["Prídete k nám aj so psíkom", <>Ukážeme vám škôlku a spoločne zistíme, či mu pobyt u nás môže vyhovovať.</>],
    ],
    visitSafety: VISIT_SAFETY.sk,
    visitSteps: [
      ["Pozrieme sa, ako sa cíti", <>Prejdeme si priestory. Sledujeme, ako sa v nich psík cíti a ako reaguje na ostatných. <strong>S kolektívom ho zoznamujeme postupne.</strong> Návšteva trvá približne hodinu, najviac hodinu a pol.</>],
      ["Ak potrebuje viac času", <>Ak je psík neistý, bojazlivý alebo ešte nebol v kolektíve psov, <strong>môžeme skúsiť ďalšiu návštevu s vami alebo bez vás</strong>. Niektoré psy sa bez majiteľa správajú inak, pretože pri sebe nemajú svoju obvyklú oporu. Potom vám povieme, ako návštevu zvládol.</>],
      ["Dohodneme, čo ďalej", <><strong>Ak sa psík u nás cíti dobre a sadne si s kolektívom</strong>, zapíšeme ho a ukážeme vám, ako si rezervovať prvý deň. Prvé návštevy mu pomôžu zvyknúť si a zistiť, že sa poňho vrátite.</>],
    ],
    care: "Ako sa postaráme o psíka v psej škôlke",
    careSteps: [
      ["Dohliadame na hru v skupine", <>Sme pri psíkoch a sledujeme, či si hru všetci užívajú. Keď je príliš divoká alebo vidíme napätie, <strong>včas ju prerušíme</strong>, aby neprerástla do konfliktu.</>],
      ["Venujeme sa každému psíkovi", <>Ak sa psík nechce zapojiť do spoločnej hry, <strong>dáme mu priestor</strong> a venujeme sa mu aj individuálne.</>],
      ["Sme s vami v kontakte", <>Počas dňa na vášho psíka dávame pozor. Ak sa niečo stane alebo si všimneme niečo nezvyčajné, <strong>hneď vám zavoláme</strong>.</>],
      ["Dbáme aj na zdravie", <>Ak má váš psík <strong>alergiu, chronické ochorenie alebo iné zdravotné obmedzenie</strong>, povedzte nám o tom ešte pred prvým dňom. Je to pre nás veľmi dôležité. <strong>Zapíšeme to do jeho preukazu</strong>, aby sme vedeli, <strong>ktoré maškrty mu môžeme ponúknuť</strong> a <strong>na čo si počas dňa dať pozor</strong>.</>],
    ],
    day: "Ako vyzerá deň v psej škôlke?",
    daySteps: [
      { time: "7:00 – 8:30", title: "Príchod do škôlky", alt: "Weimarský stavač v škôlke", paragraphs: [<>Psíkov prijímame <strong>ráno</strong>. Niektorí sa hneď pustia do hry, iní potrebujú chvíľu, aby sa rozhliadli. Počas celého dňa sú s nimi <strong>minimálne dvaja opatrovatelia</strong>.</>] },
      { time: "Cez deň", title: "Výbeh, prechádzky a hry", alt: "Psí kamaráti spolu v škôlke", paragraphs: [
        <>Psíky sa <strong>po skupinkách striedajú vo výbehu</strong>, kde sa vyšantia aj vyvenčia. Výbeh je hneď pri škôlke a máme ho len pre seba. Chodíme aj na <strong>prechádzky v okolí škôlky</strong>.</>,
        <>Vnútri sa psíkovia hrajú spolu alebo s nami. Niekedy si precvičíme <strong>jednoduchý povel</strong>, inokedy hľadajú <strong>schované maškrty</strong> alebo si len užívajú kolektív a našu pozornosť.</>,
        <><strong>Pohyb striedame s oddychom</strong> podľa toho, čo každému psíkovi v daný deň vyhovuje. Psíkov do hry nenútime. Ak majú chuť oddychovať, doprajeme im na to priestor. Po celý deň majú k dispozícii <strong>čerstvú vodu</strong>. Ako maškrtu im občas ponúkneme napríklad nakrájanú zeleninu.</>,
        <>Aktivity <strong>prispôsobujeme aj počasiu</strong>, aby sa u nás psíkovia cítili príjemne počas celého roka.</>,
      ] },
      { time: "14:00 – 17:00", title: "Postupne domov", alt: "Dva psíky pri gauči v oddychovej časti škôlky", paragraphs: [<><strong>Od druhej popoludní</strong> si môžete psíka vyzdvihnúť. Niektorí sa ešte stihnú pohrať, iní si ľahnú a v pokoji počkajú, kým po nich prídete.</>] },
    ],
  },
  en: {
    join: "How do I enrol my dog in daycare?",
    visit: "What happens at the introductory dog daycare visit?",
    enroll: [
      ["Get in touch", <>Call us or fill in the form.</>],
      ["Let’s talk on the phone", <>Tell us a little about your dog and why you're looking for daycare. <strong>Please mention difficult situations too:</strong> what scares them, when they growl or whether they've had a conflict with another dog. We'll arrange a time. <strong>The introductory visit is free.</strong></>],
      ["Come and meet us with your dog", <>We'll show you around and see together whether daycare might suit your dog.</>],
    ],
    visitSafety: VISIT_SAFETY.en,
    visitSteps: [
      ["We see how your dog feels", <>We show you around and watch how your dog feels in the space and responds to other dogs. <strong>We introduce them gradually.</strong> The visit usually takes about an hour, or up to 90 minutes.</>],
      ["We give them time", <>If your dog is just unsure, <strong>we can try a short visit with or without you</strong> and let you know how they got on.</>],
      ["We agree on the next step", <><strong>If your dog feels comfortable and gets on with the group</strong>, we’ll enrol them and show you how to book their first day. Those first visits help them learn that you’ll come back for them.</>],
    ],
    care: "How we care for your dog at daycare",
    careSteps: [
      ["We supervise group play", <>We watch how the dogs play and <strong>step in if it gets too boisterous</strong>.</>],
      ["We give each dog individual attention", <>If your dog doesn’t feel like joining in, <strong>we give them space</strong> and spend time with them one to one.</>],
      ["We keep in touch with you", <>If your dog seems unwell or we notice anything unusual, <strong>we’ll let you know</strong>.</>],
      ["We look after your dog’s health", <>If your dog has <strong>allergies, a chronic condition or any other health needs</strong>, please tell us before their first day. We note it in their dog profile so we know which treats are suitable and what to watch for during the day.</>],
    ],
    day: "What does a day at dog daycare look like?",
    daySteps: [
      { time: "7:00–8:30", title: "Drop-off", alt: "A Weimaraner at daycare", paragraphs: ["Dogs arrive between 7:00 and 8:30. Some start playing straight away, while others take a little time to look around. At least two caregivers are with them throughout the day."] },
      { time: "During the day", title: "Outdoor play, walks and games", alt: "Dog friends together at daycare", paragraphs: [
        "Dogs take turns in small groups in our outdoor run, right next to the daycare. They can burn off energy and take toilet breaks. We go out for walks too.",
        "Indoors, the dogs play together or with us. We might practise a simple cue or hide some treats for them to find. Sometimes they just enjoy the company and attention.",
        "We balance activity and rest based on what suits each dog that day. We never force dogs to play, and there’s room to rest whenever they need it. Fresh water is available all day.",
        "We adapt activities to the weather so the dogs can stay comfortable all year round.",
      ] },
      { time: "14:00–17:00", title: "Pick-up", alt: "Two dogs by the sofa in the daycare rest area", paragraphs: ["You can pick up your dog from 14:00. Some dogs still have a little time left to play; others lie down and wait for you in peace."] },
    ],
  },
} as const;

/** Shared exact introductory steps for the campaign and main website. */
export function introductoryVisitSteps(language: Language = "sk") { return copy[language].visitSteps; }

const dayPhotos = [
  { src: arrival, width: 1200, height: 1600, position: "50% 40%" },
  { src: play, width: 720, height: 720, position: "50% 46%" },
  { src: rest, width: 1200, height: 1600, position: "50% 36%" },
] as const;

const carePhotos = [
  { src: careGroup, alt: { sk: "Tri hnedé psíky sediace vedľa seba v škôlke", en: "Three brown dogs sitting side by side at daycare" }, width: 620, height: 424 },
  { src: careIndividual, alt: { sk: "Strakatý psík sa pozerá do fotoaparátu", en: "A spotted dog looking at the camera" }, width: 362, height: 480 },
  { src: careContact, alt: { sk: "Psíky oddychujú spolu v pelechu", en: "Dogs resting together in a dog bed" }, width: 525, height: 480 },
  { src: careHealth, alt: { sk: "Tri psíky v škôlke", en: "Three dogs at daycare" }, width: 452, height: 550 },
] as const;

export function HomeEnrollment({ language = "sk" }: { language?: Language }) {
  const t = copy[language];
  const english = language === "en";
  const [visitOpen, setVisitOpen] = useState(false);
  const visitTrigger = useRef<HTMLButtonElement>(null);
  const source = english ? "en_visit_details_interest" : "home_visit_details_interest";
  const visitLabel = english ? "Arrange an introductory visit" : "Dohodnite si úvodnú návštevu";
  const openVisit = () => {
    trackMarketingInteraction("inquiry_cta", source, visitLabel);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setVisitOpen(true);
  };
  return <section id={english ? "en-first-visit" : "prva-navsteva"} data-home-enrollment data-home-sk={!english || undefined} aria-labelledby="home-enrollment-heading" className="relative scroll-mt-24 overflow-hidden bg-[#91406b] py-10 text-white sm:py-14">
    <SectionAmbientPaws tone="dark" />
    <div className="relative z-10 mx-auto max-w-6xl px-4">
      <div data-first-visit-intro className="text-center">
        <h2 id="home-enrollment-heading" className="font-display text-3xl font-bold sm:text-4xl">{t.join}</h2>
      </div>
      <ol className="home-enrollment-grid home-enrollment-intake mt-7">
        {t.enroll.map(([heading, body], i) => <li key={heading} data-first-visit-step={i + 1}>
          <FirstVisitPhoto language={language} number={i + 1} />
          <div className="home-enrollment-copy">
            <h3>{english && <span data-first-visit-number aria-hidden="true">0{i + 1}</span>}{heading}</h3>
            <p>{body}</p>
          </div>
        </li>)}
      </ol>
      {english && <div data-home-visit-paw-trail className="home-enrollment-trail" aria-hidden="true">
        {[0, 1, 2, 3].map(step => <span className="home-enrollment-paw-pair" key={step}><ChvostikovoPaw /><ChvostikovoPaw /></span>)}
      </div>}
      <div id={english ? "en-introductory-visit" : "priebeh-uvodnej-navstevy"} data-home-visit-details className={english ? "scroll-mt-24" : "mt-8 scroll-mt-24 sm:mt-10"}>
        <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">{english ? t.visit : <>Ako prebieha <span data-home-visit-accent>úvodná návšteva</span> v psej škôlke?</>}</h2>
        <ol className="home-enrollment-grid home-enrollment-visit mt-5">
          {t.visitSteps.map(([heading, body], i) => (
            <li key={heading} data-home-visit-stage={i + 1}>
              <h3>{english && <span aria-hidden="true">0{i + 1}</span>}{heading}</h3><p>{body}</p>
            </li>
          ))}
          <li data-home-visit-safety className="visit-safety-note"><p><strong>{english ? "Safety at daycare." : "Bezpečnosť v škôlke."}</strong>{" "}{t.visitSafety}</p></li>
        </ol>
        <div className="mt-5 text-center"><button ref={visitTrigger} type="button" className="home-section-cta" data-home-visit-interest-cta onClick={openVisit}>{visitLabel}<ArrowRight size={19} aria-hidden="true" /></button></div>
      </div>
    </div>
    <FormDialog open={visitOpen} onOpenChange={setVisitOpen} returnFocusRef={visitTrigger} title={english ? "What are you looking for for your dog?" : FIRST_VISIT_HEADING} subtitle={english ? "Fill in a short, no-obligation enquiry. We will be in touch." : FIRST_VISIT_SUBHEADING}>
      {english ? <EnglishInquiryForm questionInHeading compact trackingSource={source} /> : <LeadStepForm questionInHeading compact sharedVisit trackingSource={source} />}
    </FormDialog>
  </section>;
}

export function HomeDaycareCare({ language = "sk" }: { language?: Language }) {
  const t = copy[language];
  return <section id={language === "en" ? "care" : "starostlivost"} data-home-care-points data-home-sk={language === "sk" || undefined} aria-labelledby="home-care-heading" className="relative scroll-mt-24 overflow-hidden py-10 sm:py-14">
    <SectionAmbientPaws />
    <div className="relative z-10 mx-auto max-w-5xl px-4">
      <h2 id="home-care-heading" className="section-title text-center text-3xl sm:text-4xl">{t.care}</h2>
      <ul className="home-care-points mt-7 list-none p-0" role="list">
        {t.careSteps.map(([heading, body], i) => {
          const photo = carePhotos[i]!;
          return <li key={heading} data-home-care-health={i === 3 || undefined}>
            <img data-home-care-photo src={photo.src} width={photo.width} height={photo.height} alt={photo.alt[language]} loading="lazy" decoding="async" />
            <div>
              <h3 className="font-display font-bold text-forest"><DaycareCheck />{heading}</h3>
              <p className="mt-1 text-sm leading-relaxed text-forest/85 sm:text-base">{body}</p>
            </div>
          </li>;
        })}
      </ul>
      <figure data-home-care-rest-photo>
        <img src={careRestBed} width={1000} height={500} alt={language === "en" ? "Three dogs resting together on the daycare sofa" : "Tri psíky spolu oddychujú na gauči v škôlke"} loading="lazy" decoding="async" />
      </figure>
      <p data-home-care-rest className="mx-auto mt-2 max-w-2xl text-center text-sm leading-relaxed text-forest sm:text-base">
        {language === "en"
          ? <><strong data-rest-heading className="inline-flex items-center justify-center gap-1.5"><DaycareCheck /><span>Learning to settle is just as important as learning to play.</span></strong>{" "}We give dogs space to rest in their own spot, even with other dogs nearby. It comes in handy outside daycare, too, when you’d like to finish your coffee or sit on a park bench while your dog lies down beside you.</>
          : <><strong data-rest-heading className="inline-flex items-center justify-center gap-1.5"><DaycareCheck /><span>Naučiť sa oddychovať je rovnako dôležité ako naučiť sa hrať.</span></strong>{" "}Psíkom dávame priestor oddýchnuť si na svojom mieste, aj keď sú okolo ďalšie psy. Zíde sa vám to aj mimo škôlky, keď si napríklad chcete v pokoji dopiť kávu alebo posedieť na lavičke v parku a psík si pri vás ľahne.</>}
      </p>
      {language === "sk" && <div id="preco" className="mt-7 scroll-mt-24 text-center">
        <a href="/blog/je-psia-skolka-vhodna-pre-kazdeho-psa/" onClick={() => void trackCookielessInteraction("nav_click", "home_why_suitability_article")}
          className="inline-flex min-h-11 items-center justify-center gap-2 text-center font-display text-sm font-semibold leading-snug text-forest underline underline-offset-4 transition hover:text-coral-dark sm:text-base">
          <BookOpen className="size-5 shrink-0 text-coral" aria-hidden="true" />
          Prečítajte si viac o výhodách a vhodnosti psej škôlky
        </a>
      </div>}
    </div>
  </section>;
}

export function HomeDaycareDay({ language = "sk" }: { language?: Language }) {
  const t = copy[language];
  return <section id={language === "en" ? "en-day-at-daycare" : "den-v-psej-skolke"} data-home-daycare-day data-home-sk={language === "sk" || undefined} aria-labelledby="home-daycare-day-heading" className="relative scroll-mt-24 overflow-hidden bg-[#fff9f1] py-10 sm:py-14">
    <div className="mx-auto max-w-5xl px-4 sm:px-7">
      <h2 id="home-daycare-day-heading" className="section-title text-center text-3xl sm:text-4xl">{t.day}</h2>
      <ol className="daycare-day-timeline mt-7 list-none p-0">
        {t.daySteps.map(({ time, title, alt, paragraphs }, i) => {
          const photo = dayPhotos[i]!;
          return <li key={title}>
            {language === "en" && <div className="daycare-day-time">{time}</div>}<h3 className="font-display text-lg font-bold text-forest sm:text-xl">{title}</h3>
            {language === "en" && <figure>
              <img src={photo.src} width={photo.width} height={photo.height} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: photo.position }} />
            </figure>}
            <div className="daycare-day-copy space-y-3 text-sm leading-relaxed text-forest/85 sm:text-base">{paragraphs.map((p, index) => <p key={index}>{p}</p>)}</div>
          </li>;
        })}
      </ol>
    </div>
  </section>;
}
