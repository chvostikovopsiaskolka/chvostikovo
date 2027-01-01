import {useEffect,useRef,useState} from "react";
import {PUBLIC_TURNSTILE_SITEKEY,publicFormVerificationEnabled} from "@/lib/public-form-verification";
import {InquirySubmissionError} from "@/lib/form-errors";
import {managedVerification} from "./MiniManagedVerification";
const LeadVerification=managedVerification(PUBLIC_TURNSTILE_SITEKEY,"web_lead");
const ApplicationVerification=managedVerification(PUBLIC_TURNSTILE_SITEKEY,"web_application");

export function usePublicFormVerification(language:"sk"|"en",kind:"lead"|"application",active=true){
  const [hydrated,setHydrated]=useState(false),[token,setToken]=useState(""),[failed,setFailed]=useState(false),[epoch,setEpoch]=useState(0);
  const proof=useRef(""),consumed=useRef(false);
  const enabled=publicFormVerificationEnabled;
  useEffect(()=>setHydrated(true),[]);
  useEffect(()=>{if(!active){proof.current="";consumed.current=false;setToken("");setFailed(false);}},[active]);
  function changed(value:string){proof.current=value;setToken(value);if(value)setFailed(false);}
  function reset(){proof.current="";consumed.current=false;setToken("");setFailed(false);setEpoch(n=>n+1);}
  function take(){
    if(!enabled)return undefined;
    if(!proof.current)throw new InquirySubmissionError("verification");
    const value=proof.current;proof.current="";setToken("");consumed.current=true;return value;
  }
  const component=kind==="lead"?LeadVerification:ApplicationVerification;
  const Verification=component;
  return {hydrated,ready:hydrated&&(!enabled||!!token),take,resetAfterAttempt(){if(consumed.current)reset();},
    widget:enabled&&active?<div className="min-w-0 w-full" data-public-form-verification={kind}>
      <Verification key={epoch} language={language} onToken={changed} onUnavailable={()=>setFailed(true)}/>
      {failed&&<div role="status" className="text-sm text-destructive"><p>{language==="en"?"Security verification expired or is unavailable. Please try again.":"Bezpečnostné overenie vypršalo alebo nie je dostupné. Skúste to znova."}</p><button type="button" className="min-h-11 font-semibold underline" onClick={reset}>{language==="en"?"Repeat verification":"Zopakovať overenie"}</button></div>}
    </div>:null};
}
