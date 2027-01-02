import {useEffect,useId,useRef,useState,type FormEvent,type MouseEvent} from "react";
import pugs from "@/assets/mini-two-pugs.png";
import {MINI_SECTION_ID,createMiniSubmission,miniDetails,normalizedMiniPhone,type MiniContact,type MiniFrequency,type MiniSend,type MiniDetails,type MiniSmsStatus} from "@/lib/mini-intake-contract";
import {miniInterestHref,miniPublicReady} from "@/lib/mini-intake-preview";
import {PUBLIC_TURNSTILE_SITEKEY,miniPublicAnonKey} from "@/lib/public-form-verification";
import {managedMiniVerification} from "./MiniManagedVerification";
import {createMiniTransport} from "@/lib/mini-intake-contract";
import {normalizeVisitPhone} from "@/lib/phone";
import {DogSpeechBubble} from "./DogSpeechBubble";
import {ChvostikovoPaw} from "./ChvostikovoPaw";
import {SectionAmbientPaws} from "./SectionAmbientPaws";
import {PrivacyConsentCheckbox} from "./PrivacyConsentCheckbox";
import type {MiniVerification} from "./MiniManagedVerification";
import "./mini-intake.css";

type Language="sk"|"en";
const words={
 sk:{announcement:"Od 1. januára 2027 prijímame aj malé plemená psíkov.",cta:"Mám záujem",heading:"Chvostíkovo je už aj pre nás, malých psíkov!",subtitle:"Pridá sa k nám aj váš psík?",prompt:"Vyplňte krátky nezáväzný formulár nižšie.",question:"Mali by ste záujem o škôlku pre vášho psíka?",regular:"Áno, pravidelne",occasional:"Áno, občas",step:"Krok",of:"z",details:"Povedzte nám niečo o vašom psíkovi",dog:"Meno psíka (nepovinné)",breed:"Plemeno psíka",contact:"Ako vás môžeme kontaktovať?",email:"E-mail",phone:"Telefón",back:"Späť",promise:"Ozveme sa vám a dohodneme si bezplatnú úvodnú návštevu.",submit:"Odoslať nezáväzný záujem",sending:"Odosielam…",success:"Ďakujeme za váš záujem!",preview:"Bezpečnostné overenie zatiaľ nie je aktivované. Formulár ešte neodosiela údaje.",invalid:"Skontrolujte prosím údaje a oboznámenie sa so zásadami.",verify:"Zopakujte prosím bezpečnostné overenie.",failed:"Odoslanie sa nepodarilo. Skúste to znova.",conflict:"Údaje tejto požiadavky sa zmenili. Skúste to znova.",unavailable:"Formulár zatiaľ nie je dostupný. Vaše údaje neboli potvrdené."},
 en:{announcement:"From 1 January 2027, we also welcome small breed dogs.",cta:"I'm interested",heading:"Chvostíkovo is now for us little dogs, too!",subtitle:"Will your dog join us?",prompt:"Fill in the short, no-obligation enquiry below.",question:"Are you interested in daycare for your dog?",regular:"Yes, regularly",occasional:"Yes, occasionally",step:"Step",of:"of",details:"Tell us a little about your dog",dog:"Dog’s name (optional)",breed:"Dog breed",contact:"How can we contact you?",email:"Email",phone:"Phone",back:"Back",promise:"We’ll contact you to arrange a free introductory visit.",submit:"Send a no-obligation enquiry",sending:"Sending…",success:"Thank you for your interest!",preview:"Security verification is not active yet. This form does not submit your details.",invalid:"Please check your details and read the privacy policy.",verify:"Please repeat the security verification.",failed:"We couldn’t send your enquiry. Please try again.",conflict:"This enquiry’s details changed. Please try again.",unavailable:"The form is not available yet. Your details have not been confirmed."}
};
function focusMini(){
  document.getElementById(MINI_SECTION_ID)?.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
}
export function MiniAnnouncement({language="sk"}:{language?:Language}){
  const t=words[language];
  function follow(event:MouseEvent<HTMLAnchorElement>){
    if(event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const target=document.getElementById(MINI_SECTION_ID);
    if(!target)return;
    event.preventDefault();
    window.history.pushState(window.history.state,"",window.location.pathname+window.location.search+"#"+MINI_SECTION_ID);
    target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
    focusMini();
  }
  return <aside className="mini-announcement" data-mini-announcement>
    <p>{t.announcement}</p><a href={miniInterestHref(language)} onClick={follow}>{t.cta}</a>
  </aside>;
}

// A preview without explicit test adapters is non-submitting. No hidden real
// sitekey, query parameter or data bypass.
const ProductionMiniVerification=managedMiniVerification(PUBLIC_TURNSTILE_SITEKEY);
export function MiniPublicIntake({language="sk"}:{language?:Language}){
  if(!miniPublicReady)return <MiniIntakeSection language={language}/>;
  return <MiniIntakeSection language={language} Verification={ProductionMiniVerification} send={createMiniTransport(miniPublicAnonKey,fetch)} smsReceipt/>;
}
export function MiniIntakeSection({language="sk",Verification,send,smsReceipt=false}:{language?:Language;Verification?:MiniVerification;send?:MiniSend;smsReceipt?:boolean}){
  const t=words[language],id=useId();
  const [frequency,setFrequency]=useState<MiniFrequency|null>(null),[step,setStep]=useState<1|2>(1);
  const [dog,setDog]=useState(""),[breed,setBreed]=useState(""),[contact,setContact]=useState<MiniContact>("email");
  const [email,setEmail]=useState(""),[phone,setPhone]=useState(""),[token,setToken]=useState(""),[reset,setReset]=useState(0);
  const [phase,setPhase]=useState<"draft"|"submitting"|"sent">("draft"),[error,setError]=useState("");
  const heading=useRef<HTMLHeadingElement>(null),formRef=useRef<HTMLFormElement>(null),busy=useRef(false);
  const [reviewedPhone,setReviewedPhone]=useState(""),[confirmedPhone,setConfirmedPhone]=useState(""),[locked,setLocked]=useState(false),[terminal,setTerminal]=useState(false),[smsStatus,setSmsStatus]=useState<MiniSmsStatus|undefined>();
  const fixedAttempt=useRef<MiniDetails|undefined>(undefined);
  const en=language==="en";
  const phoneWords=en?{review:"Review phone number",confirm:"Confirm number",edit:"Edit number",confirmed:"Number confirmed",unconfirmed:"Please check and confirm your phone number.",pending:"We could not confirm whether your enquiry was saved. Retry with the same details and a fresh verification.",terminal:"We could not complete this enquiry safely. Please contact us by phone.",smsPending:"We are preparing your confirmation SMS.",smsSent:"We sent your confirmation SMS.",smsFailed:"We received your enquiry, but could not send the confirmation SMS."}:{review:"Skontrolova\u0165 telef\u00f3nne \u010d\u00edslo",confirm:"Potvrdi\u0165 \u010d\u00edslo",edit:"Upravi\u0165 \u010d\u00edslo",confirmed:"\u010c\u00edslo potvrden\u00e9",unconfirmed:"Skontrolujte a potvr\u010fte svoje telef\u00f3nne \u010d\u00edslo.",pending:"Nevieme potvrdi\u0165, \u010di sa v\u00e1\u0161 z\u00e1ujem ulo\u017eil. Sk\u00faste znova s rovnak\u00fdmi \u00fadajmi a nov\u00fdm overen\u00edm.",terminal:"Z\u00e1ujem sa nepodarilo bezpe\u010dne dokon\u010di\u0165. Pros\u00edm, kontaktujte n\u00e1s telefonicky.",smsPending:"Potvrdzovaciu SMS pripravujeme na odoslanie.",smsSent:"Potvrdzovaciu SMS sme odoslali.",smsFailed:"Z\u00e1ujem sme prijali, potvrdzovaciu SMS sa nepodarilo odosla\u0165."};
  const clearPhoneReview=()=>{setReviewedPhone("");setConfirmedPhone("");};
  function readPhone(){return normalizedMiniPhone(String(new FormData(formRef.current!).get("phone")??""),normalizeVisitPhone);}
  function reviewPhone(){if(locked)return;try{const value=readPhone();setReviewedPhone(value);setConfirmedPhone("");setError("");}catch{clearPhoneReview();setError(t.invalid);}}
  function confirmPhone(){if(locked)return;try{const actual=readPhone();if(actual!==reviewedPhone){setReviewedPhone(actual);setConfirmedPhone("");setError(phoneWords.unconfirmed);return;}setConfirmedPhone(actual);setError("");}catch{clearPhoneReview();setError(t.invalid);}}
  const submitter=useRef<ReturnType<typeof createMiniSubmission>|undefined>(undefined);
  if(send&&!submitter.current)submitter.current=createMiniSubmission(send);
  const ready=Boolean(Verification&&send);
  useEffect(()=>{if(window.location.hash==="#"+MINI_SECTION_ID)requestAnimationFrame(focusMini);},[]);
  const resetVerification=()=>{setToken("");setReset(x=>x+1);};
  function move(next:1|2){if(locked)return;if(next===1){resetVerification();clearPhoneReview();}if(next===1&&formRef.current){const data=new FormData(formRef.current);setDog(String(data.get("dog_name")??""));setBreed(String(data.get("dog_breed")??""));if(contact==="email")setEmail(String(data.get("email")??""));else setPhone(String(data.get("phone")??""));resetVerification();}setError("");setStep(next);requestAnimationFrame(()=>heading.current?.focus());}
  function choose(value:MiniFrequency){setFrequency(value);move(2);}
  function chooseContact(value:MiniContact){if(locked)return;clearPhoneReview();setContact(value);setEmail("");setPhone("");setError("");resetVerification();}
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(step!==2||busy.current||phase==="sent"||terminal)return;
    if(!ready||!submitter.current){setError(t.unavailable);return;}
    const form=event.currentTarget,data=new FormData(form);
    let details:MiniDetails;
    try{
      details=fixedAttempt.current??miniDetails({frequency:frequency??"",dogName:String(data.get("dog_name")??""),breed:String(data.get("dog_breed")??""),contact,email:contact==="email"?String(data.get("email")??""):"",phone:contact==="phone"?String(data.get("phone")??""):"",acknowledged:!!form.querySelector<HTMLInputElement>('input[type="checkbox"][required]')?.checked},value=>normalizeVisitPhone(value),smsReceipt?{language,confirmedPhone}:undefined);
    }catch(error){if(error instanceof Error&&error.message==="phone_confirmation_required"){reviewPhone();setError(phoneWords.unconfirmed);}else setError(t.invalid);return;}
    if(!token){setError(t.verify);return;}
    busy.current=true;setPhase("submitting");setError("");
    try{
      const result=await submitter.current(details,token);
      if("ignored" in result){setPhase("draft");return;}
      if(result.ok){setSmsStatus(result.sms_status);setPhase("sent");requestAnimationFrame(()=>heading.current?.focus());return;}
      if(smsReceipt&&["not_saved","submission_pending","submission_conflict"].includes(result.error)){fixedAttempt.current??=details;setLocked(true);if(result.error==="submission_conflict")setTerminal(true);setError(result.error==="submission_conflict"?phoneWords.terminal:phoneWords.pending);resetVerification();setPhase("draft");return;}
      setError(result.error==="verification_required"?t.verify:result.error==="invalid_input"?t.invalid:result.error==="submission_conflict"?t.conflict:["not_available","verification_unavailable","origin_not_allowed"].includes(result.error)?t.unavailable:t.failed);
      resetVerification();setPhase("draft");
    }finally{busy.current=false;}
  }
  return <section id={MINI_SECTION_ID} data-mini-intake className="mini-intake">
    <div className="mini-intake__paws" aria-hidden="true">{Array.from({length:6},(_,i)=><ChvostikovoPaw key={i} outline className={"mini-intake__paw mini-intake__paw--"+i}/>)}</div>
    <div className="mini-intake__inner">
      <div className="mini-intake__greeting">
        <img src={pugs} className="mini-intake__dogs" width={1417} height={1110} alt={language==="sk"?"Dvaja mopslíci":"Two pugs"} loading="lazy" decoding="async" />
        <DogSpeechBubble slimTail className="mini-intake__bubble">
          <h2 className="font-display" tabIndex={-1}>{t.heading}</h2><p className="font-display mini-intake__subtitle">{t.subtitle}</p><p>{t.prompt}</p>
        </DogSpeechBubble>
      </div>
      {phase==="sent"?<div className="mini-intake__form" data-mini-result role="status"><h3 ref={heading} tabIndex={-1}>{t.success}</h3><p>{t.promise}</p>{contact==="phone"&&smsStatus&&smsStatus!=="not_applicable"&&<p data-mini-sms-status={smsStatus}>{smsStatus==="sent"?phoneWords.smsSent:smsStatus==="pending"||smsStatus==="processing"?phoneWords.smsPending:phoneWords.smsFailed}</p>}</div>:
      <form method="post" ref={formRef} className="mini-intake__form" data-mini-form data-mini-step={step} onSubmit={submit} aria-busy={phase==="submitting"}>
        <div className="mini-intake__progress"><span>{t.step} {step} {t.of} 2</span><div role="progressbar" aria-label={t.step} aria-valuenow={step} aria-valuemin={1} aria-valuemax={2}><span style={{width:step===1?"50%":"100%"}}/></div></div>
        {step===1?<fieldset><legend><h3 ref={heading} tabIndex={-1}>{t.question}</h3></legend><div className="mini-intake__choices">
          <button type="button" onClick={()=>choose("regularly")} aria-pressed={frequency==="regularly"}>{t.regular}</button>
          <button type="button" onClick={()=>choose("occasionally")} aria-pressed={frequency==="occasionally"}>{t.occasional}</button>
        </div></fieldset>:<fieldset disabled={phase==="submitting"}>
          <legend><h3 ref={heading} tabIndex={-1}>{t.details}</h3></legend>
          <div className="mini-intake__fields">
            <label htmlFor={id+"-dog"}>{t.dog}<input id={id+"-dog"} name="dog_name" className="field" maxLength={80} readOnly={locked} defaultValue={dog} onChange={e=>setDog(e.target.value)}/></label>
            <label htmlFor={id+"-breed"}>{t.breed} *<input id={id+"-breed"} name="dog_breed" className="field" required maxLength={100} readOnly={locked} defaultValue={breed} onChange={e=>setBreed(e.target.value)}/></label>
          </div>
          <fieldset className="mini-intake__contact"><legend>{t.contact}</legend><div className="mini-intake__choices">
            <label><input type="radio" name="mini_contact_method" value="email" disabled={locked} checked={contact==="email"} onChange={()=>chooseContact("email")}/>{t.email}</label>
            <label><input type="radio" name="mini_contact_method" value="phone" disabled={locked} checked={contact==="phone"} onChange={()=>chooseContact("phone")}/>{t.phone}</label>
          </div>{contact==="email"?<label key="email" htmlFor={id+"-email"}>{t.email} *<input id={id+"-email"} name="email" type="email" className="field" required autoComplete="email" maxLength={254} readOnly={locked} defaultValue={email} onChange={e=>setEmail(e.target.value)}/></label>:
             <label key="phone" htmlFor={id+"-phone"}>{t.phone} *<input id={id+"-phone"} name="phone" type="tel" className="field" required autoComplete="tel" maxLength={30} readOnly={locked} defaultValue={phone} onChange={e=>{setPhone(e.target.value);clearPhoneReview();}}/></label>}{smsReceipt&&contact==="phone"&&<div data-mini-phone-review className="rounded-xl bg-[#fff4f8] border border-[#e7c4d2] p-3 text-center">{reviewedPhone?<><p className="font-semibold">{reviewedPhone}</p>{confirmedPhone===reviewedPhone?<p data-mini-phone-confirmed className="font-bold text-[#26714b]">{phoneWords.confirmed}</p>:<button type="button" data-mini-confirm-phone disabled={locked} className="btn-coral min-h-11" onClick={confirmPhone}>{phoneWords.confirm}</button>}<button type="button" data-mini-edit-phone disabled={locked} className="min-h-11 px-3 font-semibold" onClick={()=>{clearPhoneReview();formRef.current?.querySelector<HTMLInputElement>('input[name="phone"]')?.focus();}}>{phoneWords.edit}</button></>:<button type="button" data-mini-review-phone disabled={locked} className="min-h-11 font-semibold underline" onClick={reviewPhone}>{phoneWords.review}</button>}</div>}</fieldset>
          <div inert={locked||undefined}><PrivacyConsentCheckbox language={language}/></div>
          <p>{t.promise}</p>
          <div className="mini-intake__verification" data-mini-verification>
            {Verification?<Verification key={reset} language={language} onToken={value=>{setToken(value);if(value)setError(previous=>previous===t.verify?"":previous);}} onUnavailable={()=>{setToken("");setError(t.verify);}}/>:<p role="status">{t.preview}</p>}
          </div>
          {error&&<p role="alert" className="mini-intake__error">{error}</p>}{ready&&!token&&error===t.verify&&<button type="button" className="min-h-11 font-semibold underline" onClick={()=>{setError("");resetVerification();}}>{language==="en"?"Repeat verification":"Zopakovať overenie"}</button>}
          <div className="mini-intake__actions"><button type="button" disabled={locked} onClick={()=>move(1)}>{t.back}</button><button type="submit" className="mini-intake__submit" disabled={!ready||!token||phase==="submitting"||terminal||smsReceipt&&contact==="phone"&&!confirmedPhone}>{phase==="submitting"?t.sending:t.submit}</button></div>
        </fieldset>}
      </form>}
    </div>
  </section>;
}

/** The small-breed care explanation belongs near pricing, independently of
 * intake activation. Never offer an anchor to an unmounted form. */
export function MiniCareInfo({language="sk",enabled=false}:{language?:Language;enabled?:boolean}){
  const t=words[language];
  function follow(event:MouseEvent<HTMLAnchorElement>){
    if(event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const target=document.getElementById(MINI_SECTION_ID);if(!target)return;
    event.preventDefault();window.history.pushState(window.history.state,"",window.location.pathname+window.location.search+"#"+MINI_SECTION_ID);
    target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});focusMini();
  }
  return <section data-mini-care-info aria-labelledby="mini-care-info-title" className="relative scroll-mt-24 bg-background px-4 pb-8 pt-14 sm:px-6 sm:pb-12 lg:pt-16">
    <SectionAmbientPaws />
    <div className="relative isolate z-10 mx-auto grid max-w-[1000px] gap-3 rounded-[28px] border border-[#f1dcb6] bg-[#ffe7bd] px-5 pb-6 shadow-card sm:px-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,25%)] lg:min-h-[235px] lg:items-end lg:gap-9 lg:rounded-[32px] lg:px-9 lg:pb-0">
      <div className="relative mx-auto flex h-40 w-full max-w-[250px] items-end justify-center sm:h-48 lg:order-2 lg:h-full lg:max-w-none">
        <div aria-hidden className="pointer-events-none absolute inset-x-1 top-8 bottom-4 rounded-full bg-[radial-gradient(ellipse,#ffcf8877,transparent_72%)]" />
        <img src={pugs} width={1417} height={1110} alt={language==="en"?"Two pugs":"Dvaja mopsíci"} className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-[calc(100%+30px)] w-full object-contain object-bottom drop-shadow-[0_8px_9px_#75491e38] lg:bottom-4 lg:h-[calc(100%+30px)]" loading="lazy" decoding="async" />
      </div>
      <div className="min-w-0 text-center lg:self-center lg:py-8">
        <h2 id="mini-care-info-title" className="font-display text-[clamp(23px,3vw,34px)] font-bold leading-tight tracking-tight text-forest">{language==="en"?"Daycare for small breeds":"Psia škôlka pre malé plemená"}</h2>
        <p data-mini-care-copy className="mx-auto mt-3 max-w-none text-sm leading-relaxed text-forest sm:text-base">{language==="en"?<>We have prepared a <strong>separate space for small breeds</strong>. If it is safe for the dogs, they may also spend time together <strong>in a shared group</strong>. When putting the group together, we consider the dogs' <strong>size, temperament, activity level and the number of dogs</strong>. <strong>We will discuss the suitable arrangement with you</strong> during the introductory visit.</>:<>Pre malé plemená máme pripravený <strong>samostatný priestor</strong>. Ak je to pre psíkov bezpečné, môžu tráviť čas aj <strong>v spoločnej skupine</strong>. Pri jej zostavovaní zohľadňujeme <strong>veľkosť, povahu, aktivitu aj počet psíkov</strong>. <strong>Vhodné zaradenie s vami preberieme</strong> počas úvodnej návštevy.</>}</p>
        {enabled&&<div className="mt-4 text-center"><a href={miniInterestHref(language)} onClick={follow} className="btn-coral inline-flex min-h-11 items-center justify-center">{t.cta}</a></div>}
      </div>
    </div>
  </section>;
}