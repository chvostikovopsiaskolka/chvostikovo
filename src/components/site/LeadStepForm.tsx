import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { EN_DAYCARE_ENQUIRY, INTRO_VISIT_VARIANT, type PuppyCheckInput } from "@/lib/inquiry";
import { Check } from "lucide-react";
import { currentSourceRef } from "@/lib/tracking-sanitization";
import { useFormProgress } from "@/lib/form-progress";
import { submitInquiry } from "@/lib/submit-inquiry";
import { getTrafficAttribution } from "@/lib/traffic-source";
import { trackFormSubmit, trackLeadFormProgress, trackMetaFormConversion } from "@/lib/analytics";
import { startFormAttempt, trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { InquirySubmissionError, reportInquiryError, runFormTelemetry, inquiryDiagnosticSuffix } from "@/lib/form-errors";
import { phoneFromForm } from "@/lib/phone";
import { PrivacyConsentCheckbox } from "./PrivacyConsentCheckbox";
import { PhoneField } from "./PhoneField";
import { LeadPhoneReceipt } from "./LeadPhoneReceipt";
import { InquiryDogFields } from "./InquiryDogFields";

// Shared Slovak two-step enquiry across the public website. The stored interest_reason
// intentionally matches the existing production Edge allowlist; route context stays in cta_source.
export const LEAD_STEP_INTERESTS = [
  { value: "Chcem sa informovať o škôlke", lines: ["Chcem sa", "informovať", "o škôlke"] },
  { value: "Mám záujem využívať škôlku pravidelne", lines: ["Mám záujem", "pravidelne", "využívať škôlku"] },
  { value: "Mám záujem využívať škôlku občasne", lines: ["Mám záujem", "občasne", "využívať škôlku"] },
] as const;

export function LeadStepForm({ trackingSource, onSent, compact = false, chatReceipt = false, presetInterest, puppyCheck, language = "sk" }: { trackingSource: string; onSent?: () => void; questionInHeading?: boolean; compact?: boolean; chatReceipt?: boolean; presetInterest?: string | undefined; ariaPreview?: boolean; puppyCheck?: PuppyCheckInput | undefined; language?: "sk" | "en" }) {
  const t = (sk:string,en:string) => language === "en" ? en : sk;
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const contextualPuppy = Boolean(puppyCheck && presetInterest);
  const fixedContact = contextualPuppy;
  const [step, setStep] = useState<1 | 2>(fixedContact ? 2 : 1);
  // No contact inputs exist in the DOM before an intentional step or a completed puppy check.
  const [contactStarted, setContactStarted] = useState(fixedContact);
  const selectedInterest = presetInterest || (language === "en" ? EN_DAYCARE_ENQUIRY : LEAD_STEP_INTERESTS[0].value);
  // Share the breed input across the two steps, including the editable puppy prefill.
  const [breed, setBreed] = useState(puppyCheck?.dog_breed ?? "");
  const [sent, setSent] = useState(false);
  const [receipt, setReceipt] = useState<{ phone: string; auth: { id: number; token: string } | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formStarted = useRef(false);
  const submissionInFlight = useRef(false);
  const continued = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);

  function moveToStep(next: 1 | 2) {
    setStep(next);
    window.requestAnimationFrame(() => stepHeading.current?.focus({ preventScroll: true }));
  }
  const progress = useFormProgress(trackingSource, language);

  // Only older engines need a class fallback for the scoped :has() rules.
  useEffect(() => {
    if (typeof CSS !== "undefined" && CSS.supports("selector(:has(*))")) return;
    const shell = formRef.current?.closest("[data-lead-form-shell]");
    if (!shell) return;
    shell.classList.toggle("lead-contact-step", step === 2 && !sent);
    return () => shell.classList.remove("lead-contact-step");
  }, [step, sent]);

  function trackStart() {
    if (formStarted.current) return;
    formStarted.current = true;
    void trackCookielessInteraction("form_start", trackingSource, language);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInFlight.current) return;
    const form = event.currentTarget;
    // Read the actual form: browser autofill can omit the React onChange event.
    const breedValue = step === 1 || fixedContact
      ? String(new FormData(form).get("plemeno") || "").trim()
      : breed;
    if (!breedValue) { setError(t("Vyplňte plemeno psíka.", "Enter your dog’s breed.")); return; }
    if (breedValue !== breed) setBreed(breedValue);
    if (step === 1) {
      trackStart();
      setError(null);
      setContactStarted(true);
      moveToStep(2);
      if (!continued.current) {
        continued.current = true;
        runFormTelemetry(() => trackLeadFormProgress("lead_form_continue", trackingSource));
      }
      return;
    }
    const attemptId = startFormAttempt(trackingSource, language);
    progress.markAttempt();
    const phoneInput = form.querySelector<HTMLInputElement>('input[name="telefon"]');
    let phone: string;
    try {
      phone = phoneFromForm(form, phoneInput?.id ?? "");
    } catch {
      void trackCookielessInteraction("form_error", trackingSource + ":phone_normalization", language, attemptId);
      setError(t("Zadajte platné telefónne číslo.", "Enter a valid phone number."));
      phoneInput?.focus();
      return;
    }
    submissionInFlight.current = true;
    setLoading(true);
    setError(null);
    try {
      const attribution = getTrafficAttribution();
      const source_ref = currentSourceRef("/");
      const result = await submitInquiry({
        typ: "informacie",
        lead_variant: INTRO_VISIT_VARIANT,
        consent: true,
        source_ref,
        landing_page: attribution.landing_page,
        referrer: attribution.referrer,
        traffic_source: attribution.source,
        traffic_medium: attribution.medium,
        utm_campaign: attribution.campaign,
        utm_term: attribution.term,
        utm_content: attribution.content,
        cta_source: trackingSource,
        telefon: phone,
        zaujem: selectedInterest,
        plemeno: breedValue,
        ...(puppyCheck ? { puppy_check: { ...puppyCheck, dog_breed: breedValue || undefined } } : {}),
      }, attemptId);
      void trackCookielessInteraction("form_submit", trackingSource, language, attemptId);
      runFormTelemetry(() => {
        trackFormSubmit({
          formType: "informacie",
          sourceRef: source_ref,
          trafficSource: attribution.source,
          trafficMedium: attribution.medium,
          landingPage: attribution.landing_page,
          ctaSource: trackingSource,
        });
        trackMetaFormConversion("informacie", trackingSource, result.metaEventId);
      });
      progress.markSuccess();
      setReceipt({ phone, auth: result.phoneCorrection });
      setSent(true);
      runFormTelemetry(() => onSent?.());
    } catch (cause) {
      const diagnostic = reportInquiryError(cause);
      void trackCookielessInteraction("form_error", `${trackingSource}:${diagnostic.stage}${inquiryDiagnosticSuffix(diagnostic)}`, language, attemptId);
      setError(cause instanceof InquirySubmissionError && cause.recoverySaved
        ? t("Odoslanie formulára zlyhalo, ale váš kontakt sme zachovali. Ozveme sa vám.","Submission failed, but we saved your contact details. We will get in touch.")
        : t("Odoslanie zlyhalo. Skúste to znova alebo nám zavolajte.","Submission failed. Try again or call us."));
    } finally {
      submissionInFlight.current = false;
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className={(chatReceipt ? "flex flex-col items-center gap-2" : "flex min-h-75 flex-col items-center justify-center gap-3") + " text-center"} data-lead-step-success>
        {chatReceipt ? <p role="status" className="sr-only">{t("Ďakujeme za váš záujem.","Thank you for your enquiry.")}</p> : <>
        <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-forest">
          <Check className="size-7" aria-hidden="true" />
        </div>
        <h3 className="font-display text-xl font-bold text-forest">{t("Ďakujeme za váš záujem.","Thank you for your enquiry.")}</h3>
        <p className="max-w-sm text-sm leading-relaxed text-forest/75">
          {t("Váš záujem sme prijali. Príde vám SMS potvrdenie o prijatí záujmu.","We received your enquiry. You will receive an SMS confirmation.")}
        </p>
        </>}
        {receipt && <LeadPhoneReceipt initialPhone={receipt.phone} correctionAuth={receipt.auth} language={language} trackingSource={trackingSource} />}
        {!chatReceipt && <div data-lead-success-links className="mt-2 flex flex-wrap justify-center gap-3 text-sm font-semibold text-forest">
          <a href={t("/#podmienky","/en/dog-daycare-kosice#requirements")} onClick={() => void trackCookielessInteraction("success_conditions_click", trackingSource, language)} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-forest/20 bg-white px-4 py-2 text-forest shadow-sm hover:bg-secondary/55 focus-visible:outline-2 focus-visible:outline-coral">{t("Podmienky prijatia","Admission requirements")}</a>
          <a href={t("/#cennik","/en/dog-daycare-kosice#pricing")} onClick={() => void trackCookielessInteraction("success_pricing_click", trackingSource, language)} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-forest/20 bg-white px-4 py-2 text-forest shadow-sm hover:bg-secondary/55 focus-visible:outline-2 focus-visible:outline-coral">{t("Cenník","Prices")}</a>
        </div>}
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      data-lead-step-form
      data-lead-step={step}
      data-lead-contact-only={fixedContact || undefined}
      onSubmit={onSubmit}
      onInputCapture={progress.onInputCapture}
      onBlurCapture={progress.onBlurCapture}
      onInvalidCapture={progress.onInvalidCapture}
      onChangeCapture={(event) => { trackStart(); progress.onChangeCapture(event); }}
      className={(compact ? "space-y-3" : "space-y-5") + " text-left"}
    >
      <div data-lead-step-progress className={puppyCheck ? "space-y-2 [[data-form-dialog]_&]:pt-6" : "space-y-2"}>
        <div className="flex justify-between gap-2 text-xs font-semibold text-forest/75" aria-live="polite">
          <span>{t("Krátky","Short")} <strong>{t("nezáväzný formulár","no-obligation enquiry")}</strong></span>
          <span>{language === "en" ? `Step ${step} of 2` : `Krok ${step} z 2`}</span>
        </div>
        <div role="progressbar" aria-label={t("Postup formulára","Enquiry progress")} aria-valuenow={step} aria-valuemin={1} aria-valuemax={2} className="h-1.5 overflow-hidden rounded-full bg-forest/10">
          <div className={`h-full rounded-full bg-coral transition-all duration-300 ${step === 1 ? "w-1/2" : "w-full"}`} />
        </div>
      </div>

      {!fixedContact && <fieldset hidden={step !== 1} disabled={step !== 1} data-lead-dog-step className={step === 1 ? "min-w-0 space-y-3 border-0 p-0" : "hidden"}>
        <h3 ref={step === 1 ? stepHeading : undefined} tabIndex={-1} className="font-display text-lg font-bold leading-snug text-forest sm:text-xl">{t("Akého psíka máte?", "What kind of dog do you have?")}</h3>
        <InquiryDogFields includeSex={false} language={language} idPrefix={`lead-step-${formId}`} breed={breed} onBreedChange={(event) => setBreed(event.target.value)} />
        {step === 1 && <>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button type="submit" className="btn-coral min-h-12 w-full px-4 py-3 font-bold">{t("Pokračovať","Continue")}</button>
        </>}
      </fieldset>}

      {contactStarted && <fieldset data-lead-contact-step disabled={step !== 2} hidden={step !== 2} className={step === 2 ? "min-w-0 space-y-3.5 border-0 p-0" : "hidden"}>
        <h3 ref={step === 2 ? stepHeading : undefined} tabIndex={-1} className="font-display text-lg font-bold leading-snug text-forest sm:text-xl">{t("Na akom čísle vás zastihneme?", "What number can we reach you on?")}</h3>
        {puppyCheck && (
          <p data-puppy-check-disclosure className="text-xs leading-relaxed text-forest/75">
            {t("Výsledok kontroly odošleme spolu s kontaktom až po potvrdení formulára.","We send the check results with your contact details only when you confirm the form.")}
          </p>
        )}
        {!fixedContact && <p className="text-sm leading-relaxed text-forest/70">
          {t("Ozveme sa vám, porozprávame sa o vašom psíkovi a dohodneme si ďalší postup.", "We’ll call to talk about your dog and agree on the next steps.")}
        </p>}
        {fixedContact && <InquiryDogFields includeSex={false} language={language} idPrefix={`lead-step-${formId}`} breed={breed} onBreedChange={(event) => setBreed(event.target.value)} />}
        <PhoneField id={`lead-step-${formId}-tel`} name="telefon" language={language} label={t("Telefónne číslo *", "Phone number *")} />
        <PrivacyConsentCheckbox language={language} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className={puppyCheck || fixedContact ? "grid grid-cols-1 gap-2" : "grid grid-cols-[auto_minmax(0,1fr)] gap-2"}>
          {!puppyCheck && !fixedContact && <button type="button" onClick={() => { setError(null); moveToStep(1); }} disabled={loading}
            className="min-h-12 rounded-full border border-forest/20 px-4 font-semibold text-forest hover:bg-secondary/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral">
            {t("Späť","Back")}
          </button>}
          <button type="submit" disabled={loading} className="btn-coral min-h-12 min-w-0 px-2 py-2 text-sm font-bold leading-tight disabled:opacity-60 sm:px-4 sm:text-base">
            {loading ? t("Odosielam…","Sending…") : t("Mám záujem o úvodnú návštevu", "I’m interested in a first visit")}
          </button>
        </div>
      </fieldset>}
    </form>
  );
}
