import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import portrait from "@/assets/aria-fluffy-head.webp";
import { HOME_PRIMARY_FAQ } from "@/content/home-faq";
import { HOME_PRIMARY_FAQ_EN } from "@/content/home-faq-en";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

const questions = [
  ["pricing", "Koľko stojí deň v škôlke?", "How much does a day at daycare cost?", 8],
  ["eligibility", "Pre koho je škôlka?", "Who is daycare for?", 7],
  ["first_visit", "Ako prebieha úvodná návšteva?", "How does the first visit work?", 2],
  ["vaccinations", "Aké očkovania psík potrebuje?", "Which vaccinations does my dog need?", 0],
  ["day", "Ako vyzerá deň v škôlke?", "What is a day at daycare like?", 4],
  ["taxi", "Ako funguje Psí taxík?", "How does dog taxi work?", 9],
] as const;

export function HomeAria({ language = "sk" }: { language?: "sk" | "en" }) {
  const en = language === "en";
  const [open, setOpen] = useState(false);
  const [pastTop, setPastTop] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  useEffect(() => {
    const read = () => setPastTop(window.scrollY > 50);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);
  const title = en ? "Ask Aria" : "Opýtajte sa Arie";
  const event = (name: string) => void trackCookielessInteraction("explore_daycare", `home_${language}_aria_${name}`, language);
  const label = (index: number) => questions[index]?.[en ? 2 : 1] ?? "";
  const reply = (index: number) => {
    const id = questions[index]?.[3];
    if (id === 0) return en
      ? "Dogs need valid vaccinations against rabies, infectious diseases (DHPPi+L) and kennel cough. If you are unsure, please bring your dog’s vaccination record to the introductory visit."
      : "Psík potrebuje platné očkovanie proti besnote, infekčným ochoreniam (DHPPi+L) a kotercovému kašľu. Ak si nie ste istí, prineste na úvodnú návštevu očkovací preukaz.";
    return (en ? HOME_PRIMARY_FAQ_EN : HOME_PRIMARY_FAQ).find(e => e.trackingId === id)?.a;
  };
  function show(pricing: boolean) {
    event(pricing ? "launcher_pricing" : "launcher_open");
    setAnswers(pricing ? [0] : []);
    setOpen(true);
  }
  return <>
    <div data-home-aria data-home-aria-scrolled={pastTop || undefined}>
      <button className="home-aria-head" type="button" aria-label={title} aria-haspopup="dialog" onClick={() => show(false)}>
        <img src={portrait} width="88" height="88" alt="" />
      </button>
      {([false, true] as const).map(pricing => (
        <button key={String(pricing)} className={"home-aria-bubble " + (pricing ? "home-aria-price" : "home-aria-prompt")} type="button" aria-haspopup="dialog" onClick={() => show(pricing)}>
          <svg viewBox="0 0 230 42" preserveAspectRatio="none" aria-hidden="true">
            <path vectorEffect="non-scaling-stroke" d="M29 1 H209 Q229 1 229 21 Q229 41 209 41 H29 C17 41 11 36 2 40 C4 37 10 34 12 30 Q13 28 13 24 V16 Q13 1 29 1 Z" />
          </svg>
          {pricing ? label(0) : en ? "Got a question? Ask me…" : "Máte otázku? Opýtajte sa ma…"}
        </button>
      ))}
    </div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[76dvh] w-[calc(100%-24px)] max-w-md overflow-auto rounded-3xl bg-[#fff9f3] p-5">
        <DialogTitle className="text-xl">{title}</DialogTitle>
        <div role="log" aria-live="polite" className="space-y-3">
          {answers.map((value, i) => <div key={i} className="space-y-2 text-sm">
            <p className="ml-auto w-fit rounded-xl bg-[#f2d8e6] px-3 py-2">{label(value)}</p>
            <p className="whitespace-pre-line rounded-xl bg-[#763654] px-3 py-2 text-white">{reply(value)}</p>
          </div>)}
        </div>
        <div className="grid gap-1">
          {questions.map(([id], index) => <button key={id} type="button" className="min-h-11 rounded-xl border border-[#763654]/20 bg-white px-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-[#763654]"
            onClick={() => { event(`question_${id}`); setAnswers(previous => [...previous, index]); }}>
            {label(index)}
          </button>)}
        </div>
        <a className="min-h-11 content-center text-sm underline" href="#faq" onClick={() => setOpen(false)}>{en ? "All frequently asked questions" : "Všetky časté otázky"}</a>
      </DialogContent>
    </Dialog>
  </>;
}
