import { ariaPortraitSources } from "@/lib/public-responsive-images";
import { PUBLIC_ARIA_GREETING } from "@/content/aria-question-labels";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { AriaChatQuestion } from "./AriaGuidedChat";
import { AriaChatBoundary } from "./AriaChatBoundary";
import { AriaChatBadge } from "./AriaChatBadge";
import { AriaWelcomeShape } from "./AriaWelcomeShape";

import portrait from "@/assets/aria-fluffy-head.webp";
import { HOME_PRIMARY_FAQ } from "@/content/home-faq";
import { HOME_PRIMARY_FAQ_EN } from "@/content/home-faq-en";
import { trackCookielessInteraction, trackAriaChatAction } from "@/lib/cookieless-interactions";

const loadAriaChat = () => import("./AriaGuidedChat").then(module => ({ default: module.AriaGuidedChat }));
const AriaGuidedChat = lazy(loadAriaChat);
const questions = [
  ["pricing", "Koľko stojí deň v škôlke?", "How much does a day at daycare cost?", 8],
  ["eligibility", "Pre koho je škôlka?", "Who is daycare for?", 7],
  ["first_visit", "Ako prebieha úvodná návšteva?", "How does the first visit work?", 2],
  ["vaccinations", "Aké očkovania psík potrebuje?", "Which vaccinations does my dog need?", 0],
  ["day", "Ako vyzerá deň v škôlke?", "What is a day at daycare like?", 4],
  ["taxi", "Ako funguje Psí taxík?", "How does dog taxi work?", 9],
] as const;

// Highlight selected spans in the chat only; leave the shared web FAQ unchanged.
const homeAnswerHighlights = {
  pricing: /\d+(?:[,.]\d+)? €(?: za deň| per day)?|Úvodná návšteva je bezplatná|The introductory visit is free/gi,
  eligibility: /stredné a veľké psy|medium and large dogs|očkované šteniatka|vaccinated puppies|bezplatnej úvodnej návšteve|free introductory visit/gi,
  first_visit: /Úvodná návšteva je bezplatná|bezplatn[áéúý] úvodn[áéúý] návštev[auy]|free introductory visit|Introductions are gradual|zoznámime postupne/gi,
  vaccinations: /besnote, infekčným ochoreniam \(DHPPi\+L\) a kotercovému kašľu|rabies, infectious diseases \(DHPPi\+L\) and kennel cough/gi,
  day: /Hru, pohyb a prechádzky striedame s oddychom|striedajú aktivity s časom na upokojenie a odpočinok|alternates activities and calm time/gi,
  taxi: /\d+(?:[,.]\d+)? € (?:za jednu jazdu|per trip)|vyzdvihnutia a odvozu psíka|pick-up and drop-off/gi,
};
function makeHomeQuestions(language: "sk" | "en"): AriaChatQuestion[] {
  return questions.map(([id, sk, en, source]) => {
    const answer = source === 0 ? (language === "en"
      ? "Dogs need valid vaccinations against rabies, infectious diseases (DHPPi+L) and kennel cough. If you are unsure, please bring your dog’s vaccination record to the introductory visit."
      : "Psík potrebuje platné očkovanie proti besnote, infekčným ochoreniam (DHPPi+L) a kotercovému kašľu. Ak si nie ste istí, prineste na úvodnú návštevu očkovací preukaz.")
      : (language === "en" ? HOME_PRIMARY_FAQ_EN : HOME_PRIMARY_FAQ).find(e => e.trackingId === source)?.a ?? "";
    return { id, title: language === "en" ? en : sk, answer: answer.replace(homeAnswerHighlights[id], "**$&**") };
  });
}
const homeQuestions = { sk: makeHomeQuestions("sk"), en: makeHomeQuestions("en") };

export function HomeAria({ language = "sk", trackingPrefix, applicationHref, usePublicPanel = language === "sk" }: { language?: "sk" | "en"; trackingPrefix?: string; applicationHref?:string; usePublicPanel?: boolean }) {
  const en = language === "en";
  const [open, setOpen] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [pastTop, setPastTop] = useState(false);
  const [chatDismissed, setChatDismissed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const invoking = useRef<HTMLButtonElement | null>(null);
  const greeting = en ? "Hi, ask me about the dog daycare." : PUBLIC_ARIA_GREETING;
  const desktopGreeting = en ? "Hi, I’m Aria. Click to ask me about dog daycare." : PUBLIC_ARIA_GREETING;
  const prefix = trackingPrefix ?? "home_" + language + "_aria";
  useEffect(() => {
    const read = () => setPastTop(window.scrollY > 50);
    read();
    setHydrated(true);
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);
  useEffect(() => {
    if (!open || prefix !== "home_sk_aria") return;
    const leave = () => trackAriaChatAction("leave");
    const resume = (event: PageTransitionEvent) => { if (event.persisted) trackAriaChatAction("resume"); };
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", resume);
    return () => { window.removeEventListener("pagehide", leave); window.removeEventListener("pageshow", resume); };
  }, [open, prefix]);
  function show(button: HTMLButtonElement) {
    if (open) return;
    if (prefix === "home_sk_aria") { trackAriaChatAction("open"); trackAriaChatAction("launcher_click"); }
    if (usePublicPanel) invoking.current = button;
    void trackCookielessInteraction("explore_daycare", prefix + "_launcher_open", language);
    setEngaged(true);
    setOpen(true);
  }
  function close() {
    if (prefix === "home_sk_aria") trackAriaChatAction("close");
    setOpen(false);
    setChatDismissed(true);
    requestAnimationFrame(() => {
      const target = invoking.current;
      (target?.getClientRects().length ? target : trigger.current)?.focus({ preventScroll: true });
    });
  }
  function preload() { void loadAriaChat().catch(() => {}); }
  return <>
    <div data-home-aria data-home-public-aria={usePublicPanel || undefined} data-home-aria-ready={hydrated || undefined} data-home-aria-scrolled={pastTop || undefined} data-home-aria-minimized={!open && (pastTop || chatDismissed) || undefined}>
      <button ref={trigger} className="home-aria-head" type="button" aria-label={en ? "Ask Aria" : "Opýtajte sa Arie"} aria-haspopup="dialog" aria-expanded={open} onPointerEnter={preload} onFocus={preload} onClick={event => show(event.currentTarget)}>
        <img {...ariaPortraitSources(portrait, "128px")} width="88" height="88" alt="" />
        <AriaChatBadge />
      </button>
      <button className="home-aria-bubble home-aria-prompt" type="button" aria-haspopup="dialog" aria-expanded={open} onPointerEnter={preload} onFocus={preload} onClick={event => show(event.currentTarget)}>
        <AriaWelcomeShape />
        <span className="home-aria-greeting home-aria-greeting--mobile">{greeting}</span>
        <span className="home-aria-greeting home-aria-greeting--desktop">{desktopGreeting}</span>
      </button>
    </div>
    {engaged && <AriaChatBoundary language={language} open={open} onClose={close}>
      <Suspense fallback={null}>
        <AriaGuidedChat home={{ language, questions: homeQuestions[language], ...(applicationHref ? { applicationHref } : {}) }} open={open}
          onClose={close} initialQuestionId={null} trackingPrefix={prefix} formPrefix={prefix}
          portraitSrc={portrait} publicPanel={usePublicPanel ? "home" : undefined} refinedBubbles briskTyping />
      </Suspense>
    </AriaChatBoundary>}
  </>;
}
