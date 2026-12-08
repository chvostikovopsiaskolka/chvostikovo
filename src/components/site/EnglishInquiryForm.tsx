import { currentSourceRef } from "@/lib/tracking-sanitization";
import { useFormProgress } from "@/lib/form-progress";
import { useId, useRef, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { submitInquiry } from "@/lib/submit-inquiry";
import { getTrafficAttribution } from "@/lib/traffic-source";
import { trackFormSubmit, trackMetaFormConversion } from "@/lib/analytics";
import { startFormAttempt, trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { PrivacyConsentCheckbox } from "./PrivacyConsentCheckbox";
import { PhoneField } from "./PhoneField";
import { LeadPhoneReceipt } from "./LeadPhoneReceipt";
import { InquiryDogFields } from "./InquiryDogFields";
import { phoneFromForm } from "@/lib/phone";
import { InquirySubmissionError, reportInquiryError, runFormTelemetry, inquiryDiagnosticSuffix } from "@/lib/form-errors";

function sourceRef() { return currentSourceRef("/en/dog-daycare-kosice"); }

export function EnglishInquiryForm({
  trackingSource = "english_page", compact = false,
}: {
  trackingSource?: string; questionInHeading?: boolean; compact?: boolean;
}) {
  const formId = useId();
  const [step, setStep] = useState<1 | 2>(1);
  const [contactStarted, setContactStarted] = useState(false);
  const [sent, setSent] = useState(false);
  const [receipt, setReceipt] = useState<{ phone: string; auth: { id: number; token: string } | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formStarted = useRef(false);
  const progress = useFormProgress(trackingSource, "en");

  function onFormChange() {
    if (formStarted.current) return;
    formStarted.current = true;
    void trackCookielessInteraction("form_start", trackingSource, "en");
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    const form = e.currentTarget;
    const breed = String(new FormData(form).get("plemeno") ?? "").trim();
    if (!breed) { setError("Enter your dog’s breed."); return; }
    if (step === 1) {
      onFormChange();
      setError(null);
      setContactStarted(true);
      setStep(2);
      return;
    }
    progress.markAttempt();
    const attemptId = startFormAttempt(trackingSource, "en");

    setLoading(true);
    setError(null);

    try {
      const fd = new FormData(form);
      const source_ref = sourceRef();
      const attribution = getTrafficAttribution();
      const submittedPhone = phoneFromForm(form, `en-${formId}-phone`);
      const submission = await submitInquiry({
        typ: "informacie",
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
        meno: String(fd.get("name") ?? "").trim(),
        telefon: submittedPhone,
        email: String(fd.get("email") ?? "").trim() || undefined,
        zaujem: "EN – Dog daycare enquiry | I just want more information",
        plemeno: breed,
        ...(String(fd.get("pohlavie") || "") ? { pohlavie: String(fd.get("pohlavie")) as "male" | "female" } : {}),
      }, attemptId);

      void trackCookielessInteraction("form_submit", trackingSource, "en", attemptId);
      runFormTelemetry(() => {
        trackFormSubmit({
          formType: "informacie",
          sourceRef: source_ref,
          trafficSource: attribution.source,
          trafficMedium: attribution.medium,
          landingPage: attribution.landing_page,
          ...(trackingSource ? { ctaSource: trackingSource } : {}),
        });
        trackMetaFormConversion("informacie", trackingSource, submission.metaEventId);
      });
      progress.markSuccess();
      setReceipt({ phone: submittedPhone, auth: submission.phoneCorrection });
      setSent(true);
    } catch (error) {
      const diagnostic = reportInquiryError(error);
      void trackCookielessInteraction("form_error", `${trackingSource}:${diagnostic.stage}${inquiryDiagnosticSuffix(diagnostic)}`, "en", attemptId);
      setError(error instanceof InquirySubmissionError && error.recoverySaved ? "Submission failed, but we saved your contact details. We will get in touch." : "Something went wrong. Please try again or call us.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div data-lead-step-success className="flex min-h-75 flex-col items-center justify-center gap-3 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-forest">
          <Check className="size-7" />
        </div>
        <h3 className="font-display text-xl font-bold text-forest">Thank you for your enquiry.</h3>
        <p className="text-sm text-muted-foreground">We have received your enquiry. You will receive an SMS confirmation.</p>
        {receipt && <LeadPhoneReceipt initialPhone={receipt.phone} correctionAuth={receipt.auth} language="en" />}
        <div data-lead-success-links className="mt-2 flex flex-wrap justify-center gap-3 text-sm font-semibold text-forest"><a href="#requirements" onClick={()=>void trackCookielessInteraction("success_conditions_click",trackingSource,"en")} className="inline-flex min-h-11 items-center rounded-xl border border-forest/20 bg-white px-4 py-2">Admission requirements</a><a href="#pricing" onClick={()=>void trackCookielessInteraction("success_pricing_click",trackingSource,"en")} className="inline-flex min-h-11 items-center rounded-xl border border-forest/20 bg-white px-4 py-2">Prices</a></div>
      </div>
    );
  }

  return (
    <form
      data-lead-step-form
      data-lead-step={step}
      onSubmit={onSubmit}
      onInputCapture={progress.onInputCapture}
      onBlurCapture={progress.onBlurCapture}
      onInvalidCapture={progress.onInvalidCapture}
      onChangeCapture={(event) => { onFormChange(); progress.onChangeCapture(event); }}
      className={(compact ? "space-y-3" : "space-y-5") + " text-left"}
    >
      <div className="space-y-2">
        <div className="flex justify-between gap-2 text-xs font-semibold text-forest/75" aria-live="polite">
          <span>Quick, no-obligation enquiry</span>
          <span>Step {step} of 2</span>
        </div>
        <div role="progressbar" aria-label="Enquiry progress" aria-valuenow={step} aria-valuemin={1} aria-valuemax={2}
          className="h-1.5 overflow-hidden rounded-full bg-forest/10">
          <div className={`h-full rounded-full bg-coral transition-all duration-300 ${step === 1 ? "w-1/2" : "w-full"}`} />
        </div>
      </div>
      <div hidden={step !== 1} data-lead-dog-step className={step === 1 ? "space-y-3" : "hidden"}>
        <h3 className="font-display text-lg font-bold leading-snug text-forest sm:text-xl">Dog details</h3>
        <InquiryDogFields idPrefix={`en-${formId}`} language="en" />
        {step === 1 && <>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button type="submit" className="btn-coral min-h-12 w-full px-4 py-3 font-bold">Continue</button>
        </>}
      </div>
      {contactStarted && <fieldset data-lead-contact-step disabled={step !== 2} hidden={step !== 2} className={step === 2 ? "min-w-0 space-y-3.5 border-0 p-0" : "hidden"}>
        <h3 className="font-display text-lg font-bold leading-snug text-forest sm:text-xl">Contact details</h3>
        <p className="text-sm leading-relaxed text-forest/70">Leave your contact details and we will get in touch.</p>
        <div data-inquiry-owner-row className="grid min-w-0 grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-end gap-2 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="label-sm" htmlFor={`en-${formId}-name`}>Your name *</label>
            <input id={`en-${formId}-name`} name="name" autoComplete="name" required className="field min-w-0 w-full" placeholder="Your name" />
          </div>
          <PhoneField className="min-w-0 [&_select]:px-1 [&_input]:px-1.5 sm:[&_select]:px-2 [&_input]:min-w-0" id={`en-${formId}-phone`} name="phone" label="Phone / WhatsApp *" language="en" />
        </div>
        <div>
          <label className="label-sm" htmlFor={`en-${formId}-email`}>Email (optional)</label>
          <input id={`en-${formId}-email`} name="email" type="email" autoComplete="email" maxLength={254} className="field" placeholder="you@example.com" />
          <p className="mt-1 text-xs text-forest/65">In case we cannot reach you by phone.</p>
        </div>
        <PrivacyConsentCheckbox language="en" />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <button type="button" disabled={loading} onClick={() => { setError(null); setStep(1); }}
            className="min-h-12 rounded-full border border-forest/20 px-4 font-semibold text-forest hover:bg-secondary/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral">
            Back
          </button>
          <button type="submit" disabled={loading} className="btn-coral min-h-12 min-w-0 px-4 py-3 font-bold disabled:opacity-60">
            {loading ? "Sending…" : "Send enquiry"}
          </button>
        </div>
      </fieldset>}
    </form>
  );
}
