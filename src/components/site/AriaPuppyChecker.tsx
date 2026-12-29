import { DAYCARE_MIN_PUPPY_AGE as AGE_MINIMUM } from "@/content/daycare-eligibility";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { PuppyCheckInput } from "@/lib/inquiry";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { ArrowLeft, ArrowRight, Phone, ShieldCheck } from "lucide-react";
import { PHONE, PHONE_PRETTY } from "@/content/site";
import { SectionAmbientPaws } from "./SectionAmbientPaws";

type Vaccine = "yes" | "no" | "unknown";
type Step = "age" | "vaccines";
const VACCINES = [
  { id: "rabies", label: "Besnota" },
  { id: "dhppi", label: "DHPPi+L – kompletná schéma" },
  { id: "kennel", label: "Kotercový kašeľ" },
] as const;

export function AriaPuppyChecker({
  onInterest,
  onInfo,
  embedded = false,
  chatCompact = false,
  campaignHero = false,
  compactFrame = campaignHero,
  trackingSource,
  initialAnswers,
  illustration,
  intro,
  language = "sk",
}: {
  onInterest: (details: PuppyCheckInput) => void;
  onInfo?: (details: PuppyCheckInput) => void;
  embedded?: boolean;
  chatCompact?: boolean;
  campaignHero?: boolean;
  compactFrame?: boolean;
  trackingSource?: string;
  initialAnswers?: PuppyCheckInput;
  illustration?: ReactNode;
  intro?: ReactNode;
  language?: "sk" | "en";
}) {
  const t = (sk: string, en: string) => language === "en" ? en : sk;
  const [step, setStep] = useState<Step>(initialAnswers && initialAnswers.age_months >= AGE_MINIMUM ? "vaccines" : "age");
  const [age, setAge] = useState(initialAnswers?.age_months ?? AGE_MINIMUM);
  const [vaccines, setVaccines] = useState<Record<string, Vaccine>>(initialAnswers?.vaccines ?? {
    rabies: "unknown", dhppi: "unknown", kennel: "unknown",
  });
  const allVaccinated = VACCINES.every(({ id }) => vaccines[id] === "yes");
  const mayContinue = age >= AGE_MINIMUM;
  const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-coral px-5 py-3 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest";
  const Container = embedded ? "div" : "section";
  const warmPositive = "bg-coral-soft/45 text-forest ring-1 ring-inset ring-coral/30";

  // Keep the three separately reported vaccination answers; do not imply an
  // unselected/unknown vaccine is confirmed. No submission occurs in this checker.
  function snapshot(): PuppyCheckInput {
    // Age and three explicit vaccination answers move to the existing contact.
    // Breed is entered once, in that shared contact form.
    return {
      age_months: age,
      vaccines: {
        rabies: vaccines["rabies"] ?? "unknown",
        dhppi: vaccines["dhppi"] ?? "unknown",
        kennel: vaccines["kennel"] ?? "unknown",
      },
    };
  }

  function moreInfo() {
    if (onInfo) onInfo(snapshot());
    else onInterest(snapshot());
  }

  // One-screen chat variant uses exactly the same age/vaccine state and
  // snapshot/contact callbacks as the existing standalone two-step checker.
  if (chatCompact) return (
    <div data-aria-puppy-embedded="true" data-aria-puppy-step="single" className="min-w-0 space-y-3">
      <h3 className="font-display text-base font-bold leading-snug text-forest">
        Zistite, či vaše šteniatko spĺňa podmienky prijatia
      </h3>
      <div className="space-y-1.5">
        <label htmlFor="aria-chat-puppy-age" className="flex items-center justify-between gap-2 text-sm font-bold text-forest">
          <span>Vek šteniatka</span>
          <output htmlFor="aria-chat-puppy-age" className={"rounded-xl px-3 py-1.5 font-display text-base font-extrabold " + (mayContinue ? warmPositive : "bg-red-50 text-red-700")}>
            {age} {age === 1 ? "mesiac" : age < 5 ? "mesiace" : "mesiacov"}
          </output>
        </label>
        <input id="aria-chat-puppy-age" type="range" min="1" max="12" step="1"
          value={age} onChange={event => setAge(Number(event.target.value))}
          className="aria-puppy-range w-full cursor-pointer"
          style={{ "--aria-puppy-progress": `${((age - 1) / 11) * 100}%` } as CSSProperties}
          aria-label="Vek šteniatka v mesiacoch" />
      </div>
      <p className="font-display text-sm font-bold text-forest">Má šteniatko platné očkovania?</p>
      {VACCINES.map(({id,label}) => (
        <fieldset key={id} className="min-w-0 rounded-xl border border-forest/10 bg-white/80 p-2">
          <legend className="float-left w-full text-xs font-bold text-forest">{label}</legend>
          <div className="clear-both grid grid-cols-3 gap-1.5 pt-1.5">
            {([["yes","Áno"],["no","Nie"],["unknown","Neviem"]] as const).map(([val,text]) => (
              <label key={val} className={"flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-1 text-xs font-semibold " +
                (vaccines[id] === val ? "border-coral bg-secondary text-forest" : "border-forest/15 text-forest/75")}>
                <input type="radio" className="sr-only" name={"chat-"+id} checked={vaccines[id] === val}
                  onChange={() => setVaccines(prev => ({...prev,[id]:val}))} />{text}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <p role="status" className={"rounded-xl p-2 text-xs leading-snug " + (mayContinue && allVaccinated ? warmPositive : "bg-secondary/50 text-forest/80")}>
        {!mayContinue ? "Šteniatko zatiaľ nespĺňa orientačnú vekovú podmienku 4 mesiacov."
          : allVaccinated ? "Orientačná kontrola je splnená. Prijatie potvrdíme až po úvodnej návšteve."
          : "Ak ešte nemáš všetky očkovania, radi sa s tebou poradíme individuálne."}
      </p>
      {mayContinue && allVaccinated ? (
        <button type="button" onClick={() => onInterest(snapshot())}
          className={primaryClass + " w-full"}>Pokračovať na kontakt <ArrowRight size={17} aria-hidden /></button>
      ) : <ContactFallback onInfo={moreInfo} />}
    </div>
  );

  const checkerContent = (
      <div className={embedded || campaignHero ? "relative z-10" : "relative z-10 mx-auto max-w-3xl px-4"}>
        {intro ?? (!campaignHero && <div className="mb-5 text-center">
          <p className="font-display text-sm font-bold uppercase tracking-wide text-coral-dark">{t("Máte šteniatko?","Have a puppy?")}</p>
          <h2 className="section-title mt-1 text-2xl sm:text-3xl">{t("Spĺňa základné podmienky?","Are they ready for daycare?")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-forest/70">
            {t("Rýchle orientačné overenie. Definitívne prijatie potvrdíme až po kontrole očkovania a úvodnej návšteve.","A quick preliminary check. Final admission is confirmed after checking vaccinations and an introductory visit.")}
          </p>
        </div>)}

        <div data-aria-puppy-card className={compactFrame ? "form-liquid-surface rounded-3xl border border-forest/10 bg-white p-3 shadow-card sm:p-4" : "rounded-[26px] border border-forest/10 bg-card p-4 shadow-card sm:p-6"}>
          {compactFrame ? (
            <div data-puppy-progress className="mb-3 space-y-1.5">
              <div className="flex justify-between gap-2 text-xs font-semibold text-forest/75" aria-live="polite">
                <span>{t("Rýchle","Quick")} <strong>{t("nezáväzné overenie","no-obligation check")}</strong></span><span>{language === "en" ? `Step ${step === "age" ? 1 : 2} of 2` : `Krok ${step === "age" ? 1 : 2} z 2`}</span>
              </div>
              <div role="progressbar" aria-label="Postup overenia" aria-valuenow={step === "age" ? 1 : 2} aria-valuemin={1} aria-valuemax={2} className="h-1.5 overflow-hidden rounded-full bg-forest/10">
                <div className={`h-full rounded-full bg-coral transition-all duration-300 ${step === "age" ? "w-1/2" : "w-full"}`} />
              </div>
            </div>
          ) : <div className="mb-5 flex items-center justify-center gap-2" aria-label={t("Postup overenia","Check progress")}>
            {(["age", "vaccines"] as const).map((item, i) => (
              <span key={item} className={"h-1.5 w-12 rounded-full " + (
                (["age", "vaccines"] as const).indexOf(step) >= i ? "bg-coral" : "bg-forest/15"
              )} />
            ))}
          </div>}

          {step === "age" && (
            <div data-aria-puppy-step="age" className={compactFrame ? "space-y-2" : "space-y-4"}>
              <label htmlFor={embedded ? "aria-modal-age" : "aria-inline-age"} className={"block text-center font-display font-bold text-forest " + (compactFrame ? "text-base" : "text-lg")}>
                {t("Koľko mesiacov má vaše šteniatko?","How old is your puppy in months?")}
              </label>
              <output htmlFor={embedded ? "aria-modal-age" : "aria-inline-age"}
                className={"mx-auto block w-fit rounded-2xl px-7 font-display font-bold " + (compactFrame ? "py-1 text-xl sm:text-2xl " : "py-2 text-2xl sm:text-3xl ") + (mayContinue ? warmPositive : "bg-red-50 text-red-700")}>
                {age} {language === "en" ? (age === 1 ? "month" : "months") : age === 1 ? "mesiac" : age < 5 ? "mesiace" : "mesiacov"}
              </output>
              <input id={embedded ? "aria-modal-age" : "aria-inline-age"} type="range" min="1" max="12" step="1" value={age}
                onChange={(event) => setAge(Number(event.target.value))}
                className="aria-puppy-range w-full cursor-pointer" style={{ "--aria-puppy-progress": `${((age - 1) / 11) * 100}%` } as CSSProperties} aria-label={t("Vek šteniatka v mesiacoch","Puppy age in months")} />
              <div className="flex justify-between text-xs text-forest/60"><span>{t("1 mesiac","1 month")}</span><span>{t("12 mesiacov","12 months")}</span></div>
              <p role="status" className={"rounded-2xl leading-relaxed " + (compactFrame ? "p-2 text-xs sm:text-sm " : "p-3 text-sm ") + (mayContinue ? warmPositive : "bg-red-50 text-red-700")}>
                {mayContinue
                  ? t("Vekovo môže pokračovať v predbežnej kontrole. Ďalej preveríme očkovania.","Your puppy is old enough to continue the preliminary check. Next we check vaccinations.")
                  : t("Zatiaľ nespĺňa orientačnú vekovú podmienku 4 mesiacov. Radi vám poradíme, kedy bude vhodné prísť.","Your puppy is not yet at the indicative minimum age of 4 months. We are happy to advise when to visit.")}
              </p>
              {mayContinue ? (
                <button type="button" onClick={() => {
                  if (trackingSource) void trackCookielessInteraction("explore_daycare", trackingSource + "_age_complete", language);
                  setStep("vaccines");
                }} data-public-cta-single className={primaryClass}>
                  {t("Pokračovať na očkovania","Continue to vaccinations")} <ArrowRight size={17} aria-hidden />
                </button>
              ) : <ContactFallback onInfo={moreInfo} language={language} />}
            </div>
          )}

          {step === "vaccines" && (
            <div data-aria-puppy-step="vaccines" className="space-y-4">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-forest"><ShieldCheck aria-hidden size={22} /> {t("Má šteniatko platné očkovania?","Does your puppy have valid vaccinations?")}</h3>
              {VACCINES.map(({ id, label }) => (
                <fieldset key={id} className="rounded-2xl border border-forest/10 bg-white/75 p-3">
                  <legend className="float-left w-full text-sm font-bold text-forest">{language === "en" ? ({rabies:"Rabies",dhppi:"DHPPi+L – complete course",kennel:"Kennel cough"})[id] : label}</legend>
                  <div className="clear-both grid grid-cols-3 gap-2 pt-2">
                    {([["yes", "Áno"], ["no", "Nie"], ["unknown", "Neviem"]] as const).map(([val, text]) => (
                      <label key={val} className={"flex min-h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold " +
                        (vaccines[id] === val ? "border-coral bg-secondary text-forest" : "border-forest/15 text-forest/70")}>
                        <input type="radio" className="sr-only" name={(embedded ? "modal-" : "inline-") + id} checked={vaccines[id] === val}
                          onChange={() => setVaccines((prev) => ({ ...prev, [id]: val }))} />{language === "en" ? ({yes:"Yes",no:"No",unknown:"Not sure"})[val] : text}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {!allVaccinated && (
                <p role="status" className="rounded-xl bg-secondary/50 p-3 text-sm text-forest/75">
                  {t("Pokračovať môžete po potvrdení všetkých troch očkovaní. Ak ich ešte nemáte alebo si nie ste istí, ozvite sa nám.","Continue once all three vaccinations are confirmed. If any are missing or you are unsure, contact us.")}
                </p>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep("age")} className="grid size-11 shrink-0 place-items-center rounded-full border border-forest/20" aria-label={t("Späť na vek","Back to age")}>
                  <ArrowLeft size={20} aria-hidden />
                </button>
                <button type="button" className={primaryClass + " flex-1 disabled:cursor-not-allowed disabled:opacity-45"}
                  disabled={!allVaccinated} onClick={() => onInterest(snapshot())}>{t("Pokračovať na kontakt","Continue to contact details")} <ArrowRight size={17} aria-hidden /></button>
              </div>
              {allVaccinated && (
                <p role="status" className={"rounded-xl p-2 text-xs leading-relaxed " + warmPositive}>
                  {t("Orientačné overenie je splnené. Finálne prijatie potvrdíme po kontrole očkovacieho preukazu a úvodnej návšteve. Plemeno zadáte až v nasledujúcom kontakte.","The preliminary check is complete. We confirm final admission after reviewing the vaccination record and the introductory visit. Enter the breed in the next contact form.")}
                </p>
              )}
              {!allVaccinated && <ContactFallback onInfo={moreInfo} language={language} />}
            </div>
          )}

        </div>
      </div>
  );

  return (
    <Container id={embedded ? undefined : "aria-puppy-check"}
      data-aria-puppy-embedded={embedded ? "true" : undefined}
      aria-label={campaignHero ? t("Orientačné overenie šteniatka","Preliminary puppy check") : undefined}
      className={embedded ? "bg-transparent pb-2" : campaignHero ? "relative scroll-mt-24 bg-transparent pb-2" : "relative scroll-mt-24 overflow-hidden bg-secondary/35 py-10 sm:py-14"}>
      {!embedded && !campaignHero && <SectionAmbientPaws />}
      {illustration ? (
        <div className="relative z-10 mx-auto grid max-w-5xl items-center gap-4 px-4 lg:grid-cols-[minmax(0,200px)_minmax(0,1fr)] lg:gap-8">
          <div>{illustration}</div>
          <div className="min-w-0">{checkerContent}</div>
        </div>
      ) : checkerContent}
    </Container>
  );
}

function ContactFallback({ onInfo, language = "sk" }: { onInfo: () => void; language?: "sk" | "en" }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" onClick={onInfo} className="min-h-11 rounded-full border border-forest/20 bg-white px-4 text-sm font-semibold text-forest">
        {language === "en" ? "I would like more information" : "Chcem sa informovať"}
      </button>
      <a href={"tel:" + PHONE} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-4 text-sm font-semibold text-white">
        <Phone size={16} aria-hidden /> {PHONE_PRETTY}
      </a>
    </div>
  );
}
