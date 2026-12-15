import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { AriaChatQuestion } from "./AriaGuidedChat";
import { AriaChatBoundary } from "./AriaChatBoundary";

import portrait from "@/assets/aria-fluffy-head.webp";
import { HOME_PRIMARY_FAQ } from "@/content/home-faq";
import { HOME_PRIMARY_FAQ_EN } from "@/content/home-faq-en";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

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

function makeHomeQuestions(language: "sk" | "en"): AriaChatQuestion[] {
  return questions.map(([id, sk, en, source]) => ({
    id, title: language === "en" ? en : sk,
    answer: source === 0 ? (language === "en"
      ? "Dogs need valid vaccinations against rabies, infectious diseases (DHPPi+L) and kennel cough. If you are unsure, please bring your dog’s vaccination record to the introductory visit."
      : "Psík potrebuje platné očkovanie proti besnote, infekčným ochoreniam (DHPPi+L) a kotercovému kašľu. Ak si nie ste istí, prineste na úvodnú návštevu očkovací preukaz.")
      : (language === "en" ? HOME_PRIMARY_FAQ_EN : HOME_PRIMARY_FAQ).find(e => e.trackingId === source)?.a ?? "",
  }));
}
const homeQuestions = { sk: makeHomeQuestions("sk"), en: makeHomeQuestions("en") };

export function HomeAria({ language = "sk" }: { language?: "sk" | "en" }) {
  const en = language === "en";
  const [open, setOpen] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [pastTop, setPastTop] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const greeting = en ? "Hi, how can I help you?" : "Ahoj, ako ti môžem pomôcť?";
  const prefix = "home_" + language + "_aria";
  useEffect(() => {
    const read = () => setPastTop(window.scrollY > 50);
    read();
    setHydrated(true);
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);
  function show() {
    void trackCookielessInteraction("explore_daycare", prefix + "_launcher_open", language);
    setEngaged(true);
    setOpen(true);
  }
  function close() {
    setOpen(false);
    requestAnimationFrame(() => { trigger.current?.focus({ preventScroll: true }); });
  }
  function preload() { void loadAriaChat().catch(() => {}); }
  return <>
    <div data-home-aria data-home-aria-ready={hydrated || undefined} data-home-aria-scrolled={pastTop || undefined}>
      <button ref={trigger} className="home-aria-head" type="button" aria-label={en ? "Ask Aria" : "Opýtajte sa Arie"} aria-haspopup="dialog" aria-expanded={open} onPointerEnter={preload} onFocus={preload} onClick={show}>
        <img src={portrait} width="88" height="88" alt="" />
      </button>
      <button className="home-aria-bubble home-aria-prompt" type="button" aria-haspopup="dialog" aria-expanded={open} onPointerEnter={preload} onFocus={preload} onClick={show}>
        <svg viewBox="0 0 230 42" preserveAspectRatio="none" aria-hidden="true">
          <path vectorEffect="non-scaling-stroke" d="M29 1 H209 Q229 1 229 21 Q229 41 209 41 H29 C17 41 11 36 2 40 C4 37 10 34 12 30 Q13 28 13 24 V16 Q13 1 29 1 Z" />
        </svg>
        <span className="home-aria-greeting">{greeting}</span>
      </button>
    </div>
    {engaged && <AriaChatBoundary language={language} open={open} onClose={close}>
      <Suspense fallback={null}>
        <AriaGuidedChat home={{ language, questions: homeQuestions[language] }} open={open}
          onClose={close} initialQuestionId={null} trackingPrefix={prefix} formPrefix={prefix}
          portraitSrc={portrait} refinedBubbles briskTyping />
      </Suspense>
    </AriaChatBoundary>}
  </>;
}
