import { MontyContact } from "@/components/site/MontyContact";
import "@/components/site/home-desktop-sidebar.css";
import { MobileDock } from "@/components/site/MobileDock";
import { HomeAria } from "@/components/site/HomeAria";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import leadAriaHead from "@/assets/aria-fluffy-head.webp";
import {
  Heart,
  Moon,
  Users,
} from "lucide-react";
import { DaycareCheck } from "@/components/site/DaycareCheck";
import { Footer } from "@/components/site/Contact";
import { AriaLeadAssistant } from "@/components/site/AriaLeadAssistant";
import { AriaPuppyChecker } from "@/components/site/AriaPuppyChecker";
import { PuppyCheckerCallout } from "@/components/site/PuppyCheckerCallout";
import { FaqAnswer } from "@/components/site/ContextFaq";
import type { PuppyCheckInput } from "@/lib/inquiry";
import { LEAD_STEP_INTERESTS } from "@/components/site/LeadStepForm";
import { DaycarePhotoCarousel } from "@/components/site/DaycarePhotoCarousel";
import { HomePuppyPerspective } from "@/components/site/HomePuppyPerspective";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm } from "@/components/site/LeadStepForm";
import { FormDialog } from "@/components/site/FormDialog";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction, trackPublicFaqOpen } from "@/lib/cookieless-interactions";

const BASE_URL = "https://chvostikovo.sk";
export const PUPPY_PATHS = { sk: "/psia-skolka-pre-steniatka/", en: "/en/puppy-daycare-kosice/" } as const;
const englishTitle = "Puppy daycare in Košice: when can puppies start? | Chvostíkovo";
const englishDescription = "Find out when your puppy can start daycare in Košice, what vaccinations are needed and how to arrange a free introductory visit.";
const PUPPY_VISIT_START_EN = "If daycare is a good fit, we recommend starting once a week, twice at most, with at least one day off between visits.";
const FAQ_EN = [
  { trackingId: 1, q:"At what age can my puppy start daycare?",a:"We accept puppies from around four months, depending on their readiness and vaccinations. We check the vaccination record at a free introductory visit and decide about admission afterwards."},
  { trackingId: 2, q:"What vaccinations does my puppy need?",a:"Your puppy needs valid vaccinations against rabies, kennel cough and infectious diseases (DHPPi: distemper, infectious hepatitis, parvovirus and parainfluenza; L: leptospirosis). Bring the vaccination record to the first visit. If you’re unsure what it says, we’ll go through it with you."},
  { trackingId: 3, q:"Does my puppy need to be used to other dogs?",a:"No. The introductory visit lets us see how your puppy responds to other dogs, people and a new setting. We tailor the next steps to your puppy."},
  { trackingId: 4, q:"What if my puppy is worried around bigger dogs?",a:"At the introductory visit we observe your puppy and the other dogs. We never force introductions and only proceed if the group is a good fit."},
  { trackingId: 5, q:"Do puppies play all day?",a:"No. Activity and play are only part of the day. Settling down and resting around other dogs are just as important. It comes in handy outside daycare, too, for example when your puppy lies down next to you while you finish your coffee."},
  { trackingId: 6, q:"How often should my puppy go to daycare?",a:PUPPY_VISIT_START_EN+" We adapt the pace to how comfortable your puppy is in the group."},
];
const BENEFITS_EN = [
  {title:"Meets other dogs", text:"Puppies get to meet other dogs at their own pace. We don’t rush introductions. They can watch first and join in when they feel comfortable."},
  {title:"Discovers the world away from home",text:"Your puppy meets new people and explores new surroundings while you’re away. We take it at their pace and tell you how they got on when you pick them up."},
  {title:"Enjoys play and learns to settle",text:"We alternate play and quiet time. If you practise basic cues at home, tell us the words and signals you use so we don’t confuse your puppy. They also learn to settle in their own spot, even with other dogs around."},
];
const OG_IMAGE = BASE_URL + "/og-image.png";
const title = "Psia škôlka pre šteniatka v Košiciach: kedy začať? | Chvostíkovo";
const description =
  "Kedy môže šteniatko do psej škôlky v Košiciach? Približne od 4 mesiacov, po kompletnom očkovaní. Overte si podmienky a dohodnite si úvodnú návštevu.";

const PUPPY_VISIT_START = "Ak šteniatku škôlka vyhovuje, odporúčame začať jednou návštevou týždenne, najviac dvomi, s aspoň jedným voľným dňom medzi nimi.";
const FAQ = [
  { trackingId: 1,
    q: "Od akého veku môže šteniatko chodiť do škôlky?",
    a: "Prijímame približne od štyroch mesiacov, podľa toho, ako je šteniatko pripravené a či má platné očkovanie. Najprv vás pozveme na bezplatnú úvodnú návštevu, pozrieme očkovací preukaz a až potom sa dohodneme, či je škôlka preň dobrý ďalší krok.",
  },
  { trackingId: 2,
    q: "Aké očkovania potrebuje?",
    a: "Potrebuje platné očkovanie proti besnote, kotercovému kašľu a infekčným ochoreniam (DHPPi: psinka, infekčná hepatitída, parvoviróza a parainfluenza; L: leptospiróza). Na prvú návštevu si prineste očkovací preukaz. Ak neviete, čo presne máte zapísané, prejdeme si to spolu.",
  },
  { trackingId: 3,
    q: "Musí byť zvyknuté na iných psov?",
    a: "Nemusí. U nás sa veľa šteniatok na nových kamošov teší hneď, ale mali sme aj také, ktoré si najprv držali odstup. Pod dohľadom si môžu postupne skúsiť byť medzi psami, pokojne len pozorovať a zapojiť sa, až keď sa na to cítia. Práve toto sa im zíde aj neskôr: pri iných psoch nemusia byť stále v hre.",
  },
  { trackingId: 4,
    q: "Nebude sa báť veľkých psov?",
    a: "Veľkosť psa sama osebe nemusí byť problém. Šteniatko k nám nepríde rovno do plnej skupiny. Najprv ho zoznámime s menšou skupinkou a podľa jeho reakcie postupne pridávame ďalších. Ak už malo zlú skúsenosť a bojí sa, netlačíme ho do kontaktu. Niekedy je prvý dobrý krok len to, že si iného psíka v pokoji obzrie z odstupu.",
  },
  { trackingId: 5,
    q: "Hrajú sa šteniatka celý deň?",
    a: "Nie. Po pohybe a hre dávame šteniatkam priestor na pokoj a spánok. Keď vidíme, že už majú dosť, neťaháme ich späť do hry a iných aktivít len preto, že ostatní ešte behajú. Vedieť si oddýchnuť je rovnako dôležité ako vedieť sa hrať. Zíde sa vám to aj mimo škôlky, napríklad keď si v kaviarni chcete v pokoji dopiť kávu a psík si pri vás ľahne.",
  },
  { trackingId: 6,
    q: "Ako často má šteniatko chodiť do psej škôlky?",
    a: PUPPY_VISIT_START + " Tempo prispôsobujeme tomu, ako sa šteniatko v kolektíve cíti a čo už zvláda.",
  },
];

const BENEFITS = [
  {
    icon: Users,
    title: "Spoznáva psích kamošov",
    text: "Zoznamuje sa s ostatnými psami vlastným tempom. Netlačíme na pílu od prvého dňa. Najprv môže len pozorovať a do hry sa pridá, keď sa na to cíti.",
  },
  {
    icon: Heart,
    title: "Objavuje svet aj mimo domova",
    text: "Spoznáva nové prostredie a ľudí, aj keď práve nie ste pri ňom. Sledujeme, čo zvláda v pohode, a podľa toho ho postupne zapájame. Po dni v škôlke vám povieme, čo mu išlo a na čo si ešte zvyká.",
  },
  {
    icon: Moon,
    title: "Užije si hru a naučí sa aj oddychovať",
    text: "Hru a pohyb striedame s pokojnejšími chvíľami. Ak doma precvičujete základné povely, ukážte nám, aké slová a signály používate, aby sme ho nemiatli. Učíme ho aj oddýchnuť si na svojom mieste, pokojne aj vtedy, keď sú okolo ďalší psíkovia.",
  },
];

export function puppyPageHead(language: "sk" | "en") {
  const en = language === "en";
  const pageUrl = BASE_URL + PUPPY_PATHS[language];
  const localizedTitle = en ? englishTitle : title;
  const localizedDescription = en ? englishDescription : description;
  return {
    meta: [
      { title: localizedTitle },
      { name: "description", content: localizedDescription },
      { name: "robots", content: "index, follow" },
      { property: "og:locale", content: en ? "en_GB" : "sk_SK" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:title", content: localizedTitle },
      { property: "og:description", content: localizedDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: pageUrl },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: en ? "Chvostíkovo puppy daycare in Košice" : "Chvostíkovo - psia škôlka pre šteniatka v Košiciach" },
      { name: "twitter:title", content: localizedTitle },
      { name: "twitter:description", content: localizedDescription },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: pageUrl }, ...(["sk","en","x-default"] as const).map(hrefLang => ({rel:"alternate", hrefLang, href:BASE_URL + PUPPY_PATHS[hrefLang === "en" ? "en" : "sk"]}))],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: (en ? FAQ_EN : FAQ).map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }),
      },
    ],
  };
}

export const Route = createFileRoute("/psia-skolka-pre-steniatka")({
  head: () => puppyPageHead("sk"),
  component: PuppyDaycarePage,
});

export function PuppyDaycarePage({ language = "sk" }: { language?: "sk" | "en" } = {}) {
  const en = language === "en";
  const t = (sk: string, english: string) => en ? english : sk;
  const faq = en ? FAQ_EN : FAQ;
  const visitHeading = t(FIRST_VISIT_HEADING,"Free introductory visit");
  const visitSubtitle = t(FIRST_VISIT_SUBHEADING,"Send us a short enquiry and we’ll arrange a visit with you.");
  const puppyNavigation = [
    {id:"aria-puppy-check",label:t("Overenie","Check")},
    {id:"puppy-benefits",label:t("Prínosy","Benefits")},
    {id:"puppy-faq",label:t("Otázky","FAQ")},
    {id:"puppy-first-visit",label:t("Návšteva","Visit")},
    {id:"puppy-perspective",label:t("Náš pohľad","Our approach")},
    {id:"puppy-gallery",label:t("Fotky","Photos")},
  ];
  const [formOpen, setFormOpen] = useState(false);
  const [formSource, setFormSource] = useState("puppy_landing_modal");
  const [puppyCheck, setPuppyCheck] = useState<PuppyCheckInput | undefined>(undefined);
  const [formPreset, setFormPreset] = useState<string | undefined>(undefined);
  const landingRef = useRef<HTMLDivElement>(null);

  // Reserve the actual collapsed floating launcher, not the height of its
  // zero-height dock. Keep the last footer link above the speech and portrait.
  useEffect(() => {
    const root = landingRef.current;
    if (!root || formOpen) return;
    const guide = root.querySelector<HTMLElement>("[data-aria-guide]");
    if (!guide) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (guide.querySelector("[data-aria-chat-lead], [data-aria-panel]")) return;
      const boxes = [guide, ...guide.querySelectorAll<HTMLElement>("[data-aria-message], [data-aria-chat-trigger]")].map(el => el.getBoundingClientRect());
      const top = Math.min(...boxes.filter(box => box.height > 0).map(box => box.top));
      if (Number.isFinite(top)) root.style.setProperty("--puppy-aria-clearance", `${Math.max(136, Math.ceil(window.innerHeight - top + 20))}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    resize?.observe(guide);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    schedule();
    return () => {
      resize?.disconnect();
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [formOpen]);

  function openForm(source: string) {
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setFormSource(source);
    setFormPreset(undefined);
    setPuppyCheck(undefined);
    setFormOpen(true);
  }

  function openAriaInfo() {
    const source = "puppy_landing_aria_info";
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setFormSource(source);
    setFormPreset(LEAD_STEP_INTERESTS[0].value);
    setPuppyCheck(undefined);
    setFormOpen(true);
  }

  function openPuppyContact(details: PuppyCheckInput, infoOnly = false) {
    const source = infoOnly ? "puppy_landing_checker_info" : "puppy_landing_checker_eligible";
    trackMarketingInteraction("inquiry_cta", source);
    void trackCookielessInteraction("inquiry_cta", source, language);
    setFormSource(source);
    setFormPreset(infoOnly ? LEAD_STEP_INTERESTS[0].value : "Mám záujem o škôlku pre šteniatko");
    setPuppyCheck(details);
    setFormOpen(true);
  }

  return (
    <div ref={landingRef} className="aria-brand-experiment lead-brand-live min-h-screen overflow-x-clip bg-background [&>footer]:pb-[var(--puppy-aria-clearance,180px)]" data-puppy-landing data-home-sidebar-layout={language}>
      <MobileDock language={language} variant="puppy" desktopHome subpage={{
        heading:t("Škôlka pre šteniatka","Puppy daycare"), path:PUPPY_PATHS[language],
        sections:puppyNavigation, languagePaths:PUPPY_PATHS, visit:()=>openForm("puppy_landing_sidebar_visit"),
      }} />
      {en ? (!formOpen && <HomeAria language="en" trackingPrefix="puppy_landing_en_aria" usePublicPanel />) : <AriaLeadAssistant
        trackingPrefix="puppy_landing_aria"
        requirementsSectionId="puppy-first-visit"
        leadChat
        compactPricingLauncher
        useHomeLauncher
        minimizeOutsideHero
        useRefinedBubbles
        sectionNavigation
        portraitSrc={leadAriaHead}
        hidePuppyQuestion
        anchorOverrides={{
          "lead-benefits": "puppy-benefits",
          "lead-first-visit": "puppy-first-visit",
          "lead-faq": "puppy-faq",
          "aria-mosaic": "puppy-gallery",
          "lead-photo-carousel": "puppy-gallery",
        }}
        onOpenInfo={openAriaInfo}
        onOpenInterest={() => openForm("puppy_landing_aria_interest")}
        onOpenPuppyChecker={() => document.getElementById("aria-puppy-check")?.scrollIntoView({ block: "start" })}
        hidden={formOpen}
      />}

      <main data-marketing-section-rhythm="refined">
        <section id="top" data-puppy-hero className="hero-safe-top relative overflow-hidden bg-white pb-5 sm:pb-10">
          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center">
            <div className="mx-auto flex w-full max-w-[640px] min-w-0 flex-col items-center pt-4 sm:pt-7 lg:max-w-[44rem]">
              <h1 data-puppy-title className="mx-auto max-w-4xl text-[1.7rem] leading-[1.07] text-[#d8791c] sm:text-5xl lg:text-6xl">
                {t("Odkedy môže šteniatko chodiť", "When can my puppy")}{" "}
                <span data-puppy-title-second className="text-[#b82e7f]">{t("do psej škôlky?", "start daycare?")}</span>
              </h1>
              <ul role="list" data-puppy-hero-conditions className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-bold text-forest sm:text-base">
                <li className="inline-flex items-center gap-1.5"><DaycareCheck /> {t("Približne od 4 mesiacov","From around 4 months")}</li>
                <li className="inline-flex items-center gap-1.5"><DaycareCheck /> {t("Kompletné očkovanie","Fully vaccinated")}</li>
              </ul>
            </div>
            <div className="mx-auto mt-4 w-full max-w-[min(640px,70svh)] text-center sm:mt-5">
              <AriaPuppyChecker
                campaignHero
                language={language}
                intro={<PuppyCheckerCallout portrait="monty" language={language} />}
                trackingSource="puppy_landing_checker"
                onInterest={(details) => openPuppyContact(details)}
                onInfo={(details) => openPuppyContact(details, true)}
              />
            </div>
          </div>
        </section>

        <HomePuppyPerspective language={language} detail={<>
          <div>
            <h3 className="font-display font-bold">{t("Prvé návštevy u nás","The first few visits with us")}</h3>
            <p className="mt-1">{en ? <>We’ve watched several puppies grow up at our daycare and seen how it helped them. They learnt to be around other dogs, rest with them nearby and get used to new people and experiences. It didn’t happen overnight, and it wasn’t a free-for-all. <strong>We introduced them gradually and stayed with them during play.</strong></> : <>V škôlke s nami vyrástlo už viacero šteniatok a videli sme, ako im to prospelo. Postupne sa naučili byť medzi inými psami, oddýchnuť si aj v ich blízkosti a zvyknúť si na nových ľudí a rôzne podnety. Nestalo sa to zo dňa na deň ani tak, že sme ich nechali celý deň voľne pobehovať medzi psami. <strong>Od prvého dňa sme ich zoznamovali postupne. Pri hre aj ostatných aktivitách s nimi boli ľudia, ktorí majú skúsenosti s výchovou psov.</strong></>}</p>
          </div>
          <div>
            <h3 className="font-display font-bold">{t("Nemusí sa stále hrať","They don’t have to play all day")}</h3>
            <p className="mt-1">{en ? <>Some puppies want to say hello right away; others prefer to watch first. If they’ve had enough, we let them rest even when the others are still playing. <strong>We often see them settle over the first two or three visits, but we go at their pace.</strong> We recommend starting with one visit a week. If it suits your puppy, you can try two, ideally two or three days apart.</> : <>Niektoré šteniatka sa chcú zoznámiť hneď, iné sa najprv len dívajú. Je to ako u ľudí, každý má svoje tempo. Psíkov máme pod dohľadom celý deň. Keď šteniatko ešte nie je pripravené zapojiť sa do hry, môže ostatných len pozorovať. A keď má dosť, necháme ho oddýchnuť si, aj keď ostatní ešte behajú. <strong>Často vidíme, že sa šteniatka uvoľnia už po dvoch či troch návštevách, ale netlačíme na to.</strong> Na začiatok odporúčame jednu návštevu týždenne. Ak šteniatku škôlka sedí, môžete skúsiť dve, ideálne s dvoj- až trojdňovým odstupom.</>}</p>
          </div>
        </>} />

        <section id="puppy-benefits" className="relative scroll-mt-20 overflow-hidden bg-card py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
            <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">
              {t("Prečo šteniatku prospieva škôlka","Why daycare can help your puppy")}
            </p>
            <h2 className="section-title mx-auto mt-2 max-w-3xl text-3xl sm:text-4xl">
              {t("Tu sa začínajú nové kamarátstva","Where new friendships begin")}
            </h2>

            <div className="mt-7 grid gap-3 md:grid-cols-3">
              {BENEFITS.map(({ icon: Icon, title: benefitTitle, text }, index) => (
                <article
                  key={benefitTitle}
                  className="flex h-full flex-col rounded-3xl bg-[#fff0d5] p-4 text-left ring-1 ring-[#ffa414]/20 sm:p-5"
                >
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-[#ffa414] text-[#26322b]">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-3 font-display text-base font-bold text-[#171717]">{en ? BENEFITS_EN[index]?.title : benefitTitle}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-forest/70">{en ? BENEFITS_EN[index]?.text : text}</p>
                </article>
              ))}
            </div>


          </div>
        </section>

        <div id="puppy-gallery"><DaycarePhotoCarousel language={language} /></div>

        <section id="puppy-faq" className="relative overflow-hidden bg-[#fff0d5] py-10 sm:py-14">
          <SectionAmbientPaws />
          <div className="relative z-10 mx-auto max-w-4xl px-4">
            <div className="text-center">
              <h2 className="section-title text-3xl sm:text-4xl">{t("Najčastejšie otázky o šteniatkach","Puppy daycare FAQs")}</h2>
              <p className="mt-2 text-sm text-forest/65 sm:text-base">
                {t("To najdôležitejšie pred prvou návštevou.","What to know before your first visit.")}
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {faq.map((item) => (
                <details key={item.q} className="group rounded-3xl bg-card px-5 py-4 shadow-card sm:px-6"
                  onToggle={(event) => {
                    if (event.currentTarget.open) {
                      void trackPublicFaqOpen("puppy", item.trackingId, language);
                    }
                  }}>
                  <summary className="cursor-pointer list-none font-display text-base font-bold text-forest marker:hidden">
                    <h3 className="m-0 flex items-center justify-between gap-3 text-inherit">
                      {item.q}
                      <span className="text-xl text-coral transition group-open:rotate-45" aria-hidden="true">+</span>
                    </h3>
                  </summary>
                  <div className="mt-4"><FaqAnswer question={item.q} answer={item.a} compact /></div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="puppy-bottom-contact" className="scroll-mt-24 bg-card py-8 sm:py-12">
          <div id="puppy-first-visit" className="mx-auto max-w-2xl scroll-mt-24 px-4">
            <div id="puppy-first-visit-form" className="scroll-mt-24">
              <MontyContact placement="puppy-first-visit" language={language} />
              <div id="puppy-enquiry-fields" data-lead-form-shell className="form-liquid-surface rounded-3xl border border-forest/10 bg-white p-4 shadow-card sm:p-6">
                <LeadStepForm language={language} trackingSource="puppy_landing_bottom" presetInterest={LEAD_STEP_INTERESTS[0].value} compact />
              </div>
            </div>
          </div>
        </section>

      </main>

      <Footer language={language} />


      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={visitHeading}
        subtitle={visitSubtitle}
      >
        <LeadStepForm language={language} key={formSource} questionInHeading trackingSource={formSource}
          presetInterest={formPreset} puppyCheck={puppyCheck} />
      </FormDialog>
    </div>
  );
}
