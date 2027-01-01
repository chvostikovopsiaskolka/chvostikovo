import {usePublicFormVerification} from './PublicFormVerification';
import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, Phone } from "lucide-react";
import { PHONE, PHONE_PRETTY } from "@/content/site";
import { EN_DAYCARE_ENQUIRY, INTRO_VISIT_VARIANT, type PuppyCheckInput } from "@/lib/inquiry";
import { currentSourceRef } from "@/lib/tracking-sanitization";
import { submitInquiry, correctInquiryPhone, supplementVisitInquiry } from "@/lib/submit-inquiry";
import { getTrafficAttribution } from "@/lib/traffic-source";
import { trackFormSubmit, trackLeadFormProgress, trackMetaFormConversion, trackVisitFormEvent } from "@/lib/analytics";
import { InquirySubmissionError, inquiryDiagnosticSuffix, reportInquiryError, runFormTelemetry } from "@/lib/form-errors";
import { COUNTRY_CODES, normalizeVisitPhone } from "@/lib/phone";
import { hasAnalyticsConsent } from "@/lib/consent";
import { useFormProgress } from "@/lib/form-progress";
import { startFormAttempt, trackCookielessInteraction, trackPublicFormView, isVisiblePublicForm } from "@/lib/cookieless-interactions";

// Shared Slovak two-step enquiry across the public website. The stored interest_reason
// intentionally matches the existing production Edge allowlist; route context stays in cta_source.
export const LEAD_STEP_INTERESTS = [
  { value: "Chcem sa informovať o škôlke", lines: ["Chcem sa", "informovať", "o škôlke"] },
  { value: "Mám záujem využívať škôlku pravidelne", lines: ["Mám záujem", "pravidelne", "využívať škôlku"] },
  { value: "Mám záujem využívať škôlku občasne", lines: ["Mám záujem", "občasne", "využívať škôlku"] },
] as const;


export const FIRST_VISIT_HEADING = "Bezplatná úvodná návšteva";
export const FIRST_VISIT_SUBHEADING = "Chcete nás s vaším psíkom spoznať?";
export type VisitSurface = "inline" | "nav_modal";
type Auth = { id: number; token: string } | null;
type ErrorState = { field?: "dog" | "breed" | "owner" | "phone" | "consent"; text: string };
type Receipt = {phone: string; correction: Auth; supplement: Auth};
type VisitState = {
  step: 1 | 2; dog: string; breed: string; owner: string; phone: string; phonePrefix: string; consent: boolean;
  phase: "draft" | "submitting" | "sent"; receipt: Receipt | null; error: ErrorState | null;
};
function useVisitDraft(initialDog = "", initialBreed = "") {
  const [state, set] = useState<VisitState>({step:1,dog:initialDog,breed:initialBreed,owner:"",phone:"",phonePrefix:"+421",consent:false,phase:"draft",receipt:null,error:null});
  const busy = useRef(false);
  const started = useRef(false);
  const continued = useRef(false);
  const update = (patch: Partial<VisitState>) => set(prev => ({...prev,...patch}));
  return {state,update,busy,started,continued};
}
const SharedVisit = createContext<ReturnType<typeof useVisitDraft> | null>(null);
export function VisitDraftProvider({children}:{children:ReactNode}) {
  const draft = useVisitDraft();
  return <SharedVisit.Provider value={draft}>{children}</SharedVisit.Provider>;
}

export function VisitCallLink({surface="inline", placement, language="sk", receipt=false}:{
  surface?:VisitSurface; placement:string; language?:"sk"|"en"; receipt?:boolean;
}) {
  return <a href={`tel:${PHONE}`} data-visit-form-call className="visit-contact-button"
    onClick={()=>trackVisitFormEvent("call_click",surface,placement)}>
    <Phone aria-hidden="true" size={16} />
    {language==="en" ? (receipt ? "Prefer not to wait? Call us on" : "Call") :
      (receipt ? "Nechcete čakať? Zavolajte nám na" : "Zavolať")} {PHONE_PRETTY}
  </a>;
}

type LeadProps = {
  trackingSource: string; onSent?:()=>void; questionInHeading?:boolean; compact?:boolean; chatReceipt?:boolean;
  presetInterest?:string | undefined; ariaPreview?:boolean; puppyCheck?:PuppyCheckInput | undefined; language?:"sk"|"en";
  sharedVisit?:boolean; surface?:VisitSurface; montyIntro?:boolean;
};
export function LeadStepForm({trackingSource,onSent,compact=false,chatReceipt=false,presetInterest,puppyCheck,
  language="sk",sharedVisit=false,surface="inline"}:LeadProps) {
  const local = useVisitDraft(puppyCheck?.dog_name ?? "", puppyCheck?.dog_breed ?? "");
  const shared = useContext(SharedVisit);
  const draft = sharedVisit && shared ? shared : local;
  const {state,update,busy,started,continued} = draft;
  const progress = useFormProgress(trackingSource, language);
  // SSR must never expose an enabled native submit before React is ready.
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const en = language==="en";
  const t=(sk:string,english:string)=>en?english:sk;
  const id = useId();
  const shell = useRef<HTMLDivElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const seen = useRef(false);
  // A separate puppy suitability checker keeps its already-completed answers.
  const fixedContact = Boolean(puppyCheck && presetInterest);
  const step = fixedContact ? 2 : state.step;
  const proof=usePublicFormVerification(language,"lead",step===2&&!state.receipt);
  const dogId=`${id}-dog`, breedId=`${id}-breed`, ownerId=`${id}-owner`, telId=`${id}-tel`, consentId=`${id}-consent`;
  const ownerError = state.error?.field==="owner" ? state.error.text : "";
  const phoneError = state.error?.field==="phone" ? state.error.text : "";
  const breedError = state.error?.field==="breed" ? state.error.text : "";
  const dogError = state.error?.field==="dog" ? state.error.text : "";

  useEffect(()=>{
    const target=shell.current;
    if(!target||seen.current)return;
    const visible=()=>{
      if (!seen.current && !state.receipt && isVisiblePublicForm(target)) {
        seen.current=trackVisitFormEvent("form_view",surface,trackingSource);
        if (seen.current && !chatReceipt) void trackPublicFormView(trackingSource,language);
      }
    };
    const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(es=>{
      if(!seen.current&&es.some(e=>e.isIntersecting))visible();
    }):null;
    observer?.observe(target);
    if (!observer) {
      window.addEventListener("scroll",visible,{passive:true});
      window.addEventListener("resize",visible);
    }
    window.addEventListener("chvostikovo-consent-changed",visible);
    document.addEventListener("visibilitychange",visible);
    visible();
    return ()=>{observer?.disconnect();window.removeEventListener("scroll",visible);window.removeEventListener("resize",visible);
      window.removeEventListener("chvostikovo-consent-changed",visible);document.removeEventListener("visibilitychange",visible);};
  },[surface,trackingSource,language,chatReceipt,state.receipt]);

  useEffect(()=>{
    const parent=shell.current?.closest("[data-lead-form-shell]");
    if(!parent||surface==="nav_modal")return;
    parent.classList.toggle("lead-contact-step",step===2&&!state.receipt);
    return ()=>parent.classList.remove("lead-contact-step");
  },[step,state.receipt,surface]);

  function trackStart() {
    if (started.current||!hasAnalyticsConsent()) return;
    started.current=true;
    void trackCookielessInteraction("form_start",trackingSource,language);
  }

  function move(next:1|2) {
    update({step:next,error:null});
    window.requestAnimationFrame(()=>stepHeading.current?.focus({preventScroll:true}));
  }
  function validatePhone(value:string,prefix=state.phonePrefix):string {
    try {normalizeVisitPhone(value,prefix);return "";} catch {
      return t("Zadajte celé telefónne číslo.","Enter a complete phone number.");
    }
  }

  async function onSubmit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();if(!ready)return;
    if(busy.current || state.phase==="sent")return;
    const form=e.currentTarget, values=new FormData(form);
    const dog=String(values.get("pes") ?? state.dog).trim();
    if(!dog||dog.length>70){
      update({error:{field:"dog",text:t("Vyplňte meno psíka.","Enter your dog’s name.")}});form.querySelector<HTMLInputElement>('[name="pes"]')?.focus();return;
    }
    const breed=String(values.get("plemeno") ?? state.breed).trim();
    if(breed.length>80||/[\u0000-\u001F\u007F]/.test(breed)){
      update({error:{field:"breed",text:t("Skontrolujte plemeno psíka.","Check your dog’s breed.")}});form.querySelector<HTMLInputElement>('[name="plemeno"]')?.focus();return;
    }
    if(step===1){
      update({dog,breed});
      if (!continued.current) {
        continued.current=trackVisitFormEvent("form_step1_complete",surface,trackingSource);
        runFormTelemetry(()=>trackLeadFormProgress("lead_form_continue",trackingSource));
      }
      move(2);return;
    }
    const owner=String(values.get("meno") ?? state.owner).trim();
    if(owner.length>160||/[\u0000-\u001F\u007F]/.test(owner)){
      update({error:{field:"owner",text:t("Skontrolujte meno a priezvisko.","Check your full name.")}});form.querySelector<HTMLInputElement>('[name="meno"]')?.focus();return;
    }
    const raw=String(values.get("telefon") ?? state.phone);
    const prefix=String(values.get("telefon_predvolba") ?? state.phonePrefix), error=validatePhone(raw,prefix);
    if(error){update({phone:raw,phonePrefix:prefix,error:{field:"phone",text:error}});form.querySelector<HTMLInputElement>('[name="telefon"]')?.focus();return;}
    if(values.get("visit_consent")!=="yes"){
      update({error:{field:"consent",text:t("Potvrďte súhlas s kontaktovaním.","Confirm that we may contact you.")}});
      form.querySelector<HTMLInputElement>('[name="visit_consent"]')?.focus();return;
    }
    if(!proof.ready)return;
    const phone=normalizeVisitPhone(raw,prefix);
    const attemptId=hasAnalyticsConsent()?startFormAttempt(trackingSource, language):undefined;
    progress.markAttempt();
    busy.current=true;update({phase:"submitting",error:null,phone:raw,phonePrefix:prefix,dog,breed,owner,consent:true});
    try{
      const attribution=getTrafficAttribution(), source_ref=currentSourceRef("/");
      const result=await submitInquiry({
        typ:"informacie",lead_variant:INTRO_VISIT_VARIANT,intro_visit_identity:"dog_name",
        pes:dog,...(breed?{plemeno:breed}:{}),...(owner?{meno:owner}:{}),telefon:phone,consent:true,source_ref,cta_source: trackingSource,
        landing_page:attribution.landing_page,referrer:attribution.referrer,
        traffic_source:attribution.source,traffic_medium:attribution.medium,
        utm_campaign:attribution.campaign,utm_term:attribution.term,utm_content:attribution.content,
        zaujem:presetInterest || (en?EN_DAYCARE_ENQUIRY:LEAD_STEP_INTERESTS[0].value),
        ...(puppyCheck?{puppy_check:{...puppyCheck,dog_name:dog,...(breed?{dog_breed:breed}:{})}}:{}),
      },attemptId,proof.take());
      progress.markSuccess();
      if (hasAnalyticsConsent()) void trackCookielessInteraction("form_submit",trackingSource,language,attemptId);
      update({phase:"sent",receipt:{phone,correction:result.phoneCorrection,supplement:result.leadSupplement}});
      window.requestAnimationFrame(()=>stepHeading.current?.focus({preventScroll:true}));
      runFormTelemetry(()=>{
        trackVisitFormEvent("form_submit",surface,trackingSource);
        trackFormSubmit({formType:"informacie",sourceRef:source_ref,trafficSource:attribution.source,
          trafficMedium:attribution.medium,landingPage:attribution.landing_page,ctaSource:trackingSource});
        trackMetaFormConversion("informacie",trackingSource,result.metaEventId);
      });
      runFormTelemetry(()=>onSent?.());
    } catch (cause) {
      if (hasAnalyticsConsent()) {
        const diagnostic=reportInquiryError(cause);
        void trackCookielessInteraction("form_error",trackingSource+":"+diagnostic.stage+inquiryDiagnosticSuffix(diagnostic),language,attemptId);
      }
      update({phase:"draft",error:{text:cause instanceof InquirySubmissionError && cause.recoverySaved
        ? t("Odoslanie zlyhalo, ale kontakt sme zachovali. Ozveme sa vám.","Submission failed, but we saved your contact details.")
        : t("Odoslanie sa nepodarilo. Skúste to znova alebo nám zavolajte.","Submission failed. Try again or call us.")}});
    } finally {busy.current=false;proof.resetAfterAttempt();}
  }

  const dogFields = <div data-visit-dog-fields className="grid min-w-0 grid-cols-2 gap-2">
          <div className="grid min-w-0 grid-rows-[1fr_auto] gap-1">
            {step===1 ? <h3 ref={stepHeading} tabIndex={-1} className="self-end text-xs font-semibold text-forest">
              <label htmlFor={dogId}>{t("Ako sa volá váš psík?","What’s your dog’s name?")}<span aria-hidden="true"> *</span></label>
            </h3> : <label htmlFor={dogId} className="self-end text-xs font-semibold text-forest">{t("Ako sa volá váš psík?","What’s your dog’s name?")}<span aria-hidden="true"> *</span></label>}
            <input data-visit-dog-name id={dogId} name="pes" className="field min-w-0 !px-2.5" placeholder={t("Napr. Rocky","e.g. Rocky")}
              value={state.dog} onChange={e=>update({dog:e.target.value,error:null})} required maxLength={70} autoComplete="off"
              aria-invalid={!!dogError} aria-describedby={dogError?`${dogId}-error`:undefined} />
          </div>
          <div className="grid min-w-0 grid-rows-[1fr_auto] gap-1">
            <label htmlFor={breedId} className="self-end text-xs font-semibold text-forest">{t("Plemeno psíka (nepovinné)","Dog breed (optional)")}</label>
            <input id={breedId} name="plemeno" className="field min-w-0 !px-2.5" placeholder={t("Napr. labrador","e.g. Labrador")}
              value={state.breed} onChange={e=>update({breed:e.target.value,error:null})} maxLength={80}
              aria-invalid={!!breedError} aria-describedby={breedError?`${breedId}-error`:undefined} />
          </div>
          {dogError&&<p id={`${dogId}-error`} role="alert" className="col-span-2 text-sm text-destructive">{dogError}</p>}
          {breedError&&<p id={`${breedId}-error`} role="alert" className="col-span-2 text-sm text-destructive">{breedError}</p>}
        </div>;

  return <div ref={shell} data-visit-form-surface={surface}>
  {state.receipt ? <VisitReceipt receipt={state.receipt} onUpdate={receipt=>update({receipt})} busy={busy}
    headingRef={stepHeading} surface={surface} placement={trackingSource} language={language} compact={chatReceipt} /> :
    <form data-lead-step-form data-lead-ready={ready ? "true" : "false"} aria-busy={!ready} method="post" data-lead-step={step} data-lead-contact-only={fixedContact||undefined} onSubmit={onSubmit} noValidate onInputCapture={progress.onInputCapture}
      onChangeCapture={e=>{trackStart();progress.onChangeCapture(e);}}
      onBlurCapture={progress.onBlurCapture} onInvalidCapture={progress.onInvalidCapture}
      className={(compact?"space-y-3":"space-y-4")+" text-left"}>
      <div data-lead-step-progress className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-forest/75" aria-live="polite">
          <span>{t("Krátky nezáväzný formulár","Short no-obligation enquiry")}</span>
          <span>{t(`Krok ${step} z 2`,`Step ${step} of 2`)}</span>
        </div>
        <div role="progressbar" aria-label={t("Postup formulára","Enquiry progress")} aria-valuenow={step} aria-valuemin={1} aria-valuemax={2} className="h-1.5 overflow-hidden rounded-full bg-forest/10">
          <div className={`h-full rounded-full bg-coral ${step===1?"w-1/2":"w-full"}`} />
        </div>
      </div>
      {step===1 && <fieldset data-lead-dog-step disabled={!ready} className="min-w-0 space-y-3 border-0 p-0">
        {dogFields}
        <button type="submit" data-visit-continue className="visit-submit min-h-12 w-full">
          {t("Pokračovať","Continue")}<ArrowRight size={20} aria-hidden="true" />
        </button>
      </fieldset>}
      {step===2 && <fieldset data-lead-contact-step disabled={!ready} className="min-w-0 space-y-3 border-0 p-0">
        <h3 ref={stepHeading} tabIndex={-1} className="font-display text-lg font-bold text-forest">
          {t("Ako vás môžeme kontaktovať?","How can we contact you?")}
        </h3>
        {fixedContact&&dogFields}
        {puppyCheck&&<p data-puppy-check-disclosure className="text-xs text-forest/75">{t("Výsledok predbežnej kontroly odošleme spolu s kontaktom až po potvrdení formulára.","We’ll send the preliminary check result with your contact details.")}</p>}
        <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-[min(100%,118px)] flex-[1_1_118px] space-y-1">
          <label htmlFor={ownerId} className="block text-xs font-semibold text-forest">{t("Meno a priezvisko","Full name")}</label>
          <input id={ownerId} name="meno" className="field min-h-11 w-full min-w-0" aria-label={t("Meno a priezvisko (nepovinné)","Full name (optional)")} autoComplete="name" maxLength={160} value={state.owner}
            aria-invalid={!!ownerError} aria-describedby={ownerError?`${ownerId}-error`:undefined}
            onChange={e=>update({owner:e.target.value,...(ownerError?{error:null}:{})})} />
          {ownerError&&<p id={`${ownerId}-error`} role="alert" className="text-sm text-destructive">{ownerError}</p>}
        </div>
        <div className="min-w-[min(100%,195px)] flex-[1.4_1_195px] space-y-1">
        <label htmlFor={telId} className="block text-xs font-semibold text-forest">{t("Telefónne číslo","Phone number")}<span aria-hidden="true"> *</span></label>
        <div data-visit-phone-control className="flex min-h-11 min-w-0 items-stretch overflow-hidden rounded-[0.85rem] border border-border bg-card">
          <select name="telefon_predvolba" data-phone-prefix aria-label={t("Predvoľba krajiny","Country calling code")}
            autoComplete="tel-country-code" value={state.phonePrefix}
            onChange={e=>{const prefix=e.target.value,error=phoneError?validatePhone(state.phone,prefix):"";
              update({phonePrefix:prefix,...(phoneError?{error:error?{field:"phone",text:error}:null}:{})});}}
            className="shrink-0 rounded-none border-r border-border bg-secondary/55 px-2 text-base font-semibold text-forest">
            {COUNTRY_CODES.map(code=><option key={code} value={code}>{code}</option>)}
          </select>
          <input data-visit-phone id={telId} name="telefon" type="tel" inputMode="tel" autoComplete="tel" required
            className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base text-foreground"
            placeholder="912 345 675" maxLength={30} value={state.phone} aria-invalid={!!phoneError} aria-describedby={phoneError?`${telId}-error`:undefined}
            onBlur={e=>{const value=e.target.value,error=value.trim()?validatePhone(value):"";
              if(error)update({error:{field:"phone",text:error}});}}
            onChange={e=>{const phone=e.target.value,error=phoneError?validatePhone(phone):"";
              update({phone,...(phoneError?{error:error?{field:"phone",text:error}:null}:{})});}} />
        </div>
        <p id={`${telId}-error`} role={phoneError?"alert":undefined} className="min-h-4 text-xs leading-4 text-destructive">{phoneError}</p>
        </div>
        </div>
        <div className="flex items-start gap-2 text-xs leading-snug text-forest">
          <input id={consentId} name="visit_consent" value="yes" type="checkbox" required className="mt-0.5 shrink-0" checked={state.consent}
            aria-invalid={state.error?.field==="consent"} aria-describedby={state.error?.field==="consent"?`${consentId}-error`:undefined}
            onChange={e=>update({consent:e.target.checked,error:null})} />
          <span><label htmlFor={consentId}>{t("Súhlasím so spracovaním údajov na účel kontaktovania.","I agree to my details being used to contact me.")}</label>{" "}
            <a href={t("/ochrana-osobnych-udajov","/en/privacy")} target="_blank" rel="noreferrer" className="underline">{t("Zásady ochrany údajov","Privacy policy")}</a></span>
        </div>
        {state.error && !["dog","breed","owner","phone"].includes(state.error.field||"") && <p id={`${consentId}-error`} role="alert" className="text-sm text-destructive">{state.error.text}</p>}
        {proof.widget}
        <div data-public-cta-pair={!fixedContact || undefined} className={fixedContact?"flex justify-center":"grid gap-2"}>
          {!fixedContact&&<button type="button" onClick={()=>move(1)} disabled={state.phase==="submitting"} data-public-cta-secondary className="font-semibold text-forest">{t("Späť","Back")}</button>}
          <button type="submit" disabled={state.phase==="submitting"||!proof.ready} data-public-cta-single={fixedContact || undefined} className="visit-submit min-h-12">
            {state.phase==="submitting"?t("Odosielam…","Sending…"):t("Odoslať","Send")}
          </button>
        </div>
      </fieldset>}
    </form>}
  </div>;
}

function VisitReceipt({receipt,onUpdate,busy,headingRef,surface,placement,language,compact}:{
  receipt:Receipt;onUpdate:(data:Receipt)=>void;busy:{current:boolean};headingRef:React.RefObject<HTMLHeadingElement|null>;
  surface:VisitSurface;placement:string;language:"sk"|"en";compact:boolean;
}) {
  const en=language==="en",t=(sk:string,e:string)=>en?e:sk,id=useId();
  const [edit,setEdit]=useState(false),[saving,setSaving]=useState(false),[problem,setProblem]=useState(""),[optionalSaved,setOptionalSaved]=useState(false);
  const phoneField=useRef<HTMLInputElement>(null);
  async function correction(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();if(!receipt.correction||busy.current)return;
    let phone:string;
    try{phone=normalizeVisitPhone(String(new FormData(e.currentTarget).get("correction")||""));}
    catch{setProblem(t("Zadajte platné telefónne číslo.","Enter a valid phone number."));phoneField.current?.focus();return;}
    busy.current=true;setSaving(true);setProblem("");
    try{
      const result=await correctInquiryPhone(receipt.correction,phone);
      onUpdate({...receipt,phone:result.phone,correction:null});setEdit(false);
      window.requestAnimationFrame(()=>headingRef.current?.focus({preventScroll:true}));
      trackVisitFormEvent("form_phone_edit",surface,placement);
      trackLeadFormProgress("lead_phone_corrected",placement);
    }catch{setProblem(t("Číslo sme nevedeli opraviť. Prosíme, zavolajte nám.","We couldn’t update the number. Please call us."));}
    finally{busy.current=false;setSaving(false);}
  }
  async function supplement(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!receipt.supplement||busy.current)return;
    const data=new FormData(e.currentTarget), breed=String(data.get("breed")||"").trim(),age=String(data.get("age")||"").trim();
    if(!breed&&!age){setProblem(t("Vyplňte plemeno alebo vek, prípadne doplnenie preskočte.","Add a breed or age, or skip this step."));return;}
    busy.current=true;setSaving(true);setProblem("");
    try{await supplementVisitInquiry(receipt.supplement,breed,age);onUpdate({...receipt,supplement:null});setOptionalSaved(true);}
    catch{setProblem(t("Doplnenie sme neuložili. Váš kontakt už máme.","We couldn’t save these details. We already have your contact."));}
    finally{busy.current=false;setSaving(false);}
  }
  return <div data-lead-step-success className="space-y-3 text-left">
    {!compact&&<Check className="size-7 text-forest" aria-hidden="true"/>}
    <h3 tabIndex={-1} ref={headingRef} role="status" className="font-display text-lg font-bold text-forest break-words">
      {t("Ďakujeme! Ozveme sa čo najskôr na","Thank you! We’ll call you as soon as possible on")} {receipt.phone}.
    </h3>
    {receipt.correction && (edit?<form onSubmit={correction} className="space-y-2">
      <label htmlFor={`${id}-correct`} className="label-sm">{t("Správne telefónne číslo","Correct phone number")}</label>
      <input ref={phoneField} className="field" id={`${id}-correct`} name="correction" type="tel" inputMode="tel" autoComplete="tel"
        required defaultValue={receipt.phone} aria-describedby={problem?`${id}-problem`:undefined} aria-invalid={!!problem}/>
      <div className="grid grid-cols-2 gap-2"><button type="button" className="min-h-11 underline" onClick={()=>{setEdit(false);setProblem("");}}>{t("Späť","Back")}</button>
        <button type="submit" className="visit-submit min-h-11" disabled={saving}>{t("Uložiť opravu","Save number")}</button></div>
    </form>:<div className="flex flex-wrap items-center gap-x-2 text-sm"><span>{t("Nie je to správne číslo?","Is that number wrong?")}</span>
      <button type="button" className="min-h-11 font-bold underline" onClick={()=>{setProblem("");setEdit(true);window.requestAnimationFrame(()=>phoneField.current?.focus());}}>{t("Upraviť","Edit")}</button></div>)}
    {language==="en" && <VisitCallLink surface={surface} placement={placement} language={language} receipt />}
    {receipt.supplement&&!edit&&<details className="rounded-2xl bg-secondary/60 px-3">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">{t("Pomôžte nám pripraviť sa (nepovinné)","Help us prepare (optional)")}</summary>
      <form className="space-y-2 pb-3" onSubmit={supplement}>
        <label className="label-sm" htmlFor={`${id}-breed`}>{t("Plemeno psíka","Dog’s breed")}</label>
        <input className="field" id={`${id}-breed`} name="breed" maxLength={80} />
        <label className="label-sm" htmlFor={`${id}-age`}>{t("Vek psíka","Dog’s age")}</label>
        <input className="field" id={`${id}-age`} name="age" maxLength={40} placeholder={t("Napr. 2 roky","e.g. 2 years")} />
        <button type="submit" className="visit-submit min-h-11 w-full" disabled={saving}>{t("Odoslať doplnenie","Send additional details")}</button>
      </form>
    </details>}
    {!compact&&<div data-lead-success-links className="flex flex-wrap gap-2 text-sm font-semibold text-forest">
      <a className="inline-flex min-h-11 items-center rounded-xl border border-forest/20 bg-white px-3" href={t("/#podmienky","/en/dog-daycare-kosice#requirements")}>{t("Podmienky prijatia","Admission requirements")}</a>
      <a className="inline-flex min-h-11 items-center rounded-xl border border-forest/20 bg-white px-3" href={t("/#cennik","/en/dog-daycare-kosice#pricing")}>{t("Cenník","Prices")}</a>
    </div>}
    {optionalSaved&&<p role="status" className="text-sm">{t("Ďakujeme, údaje sme doplnili.","Thanks, we’ve added those details.")}</p>}
    {problem&&<p id={`${id}-problem`} role="alert" className="text-sm text-destructive">{problem}</p>}
  </div>;
}
