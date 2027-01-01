import { publicFormVerificationEnabled } from './public-form-verification';
import { INTRO_VISIT_VARIANT, SUPABASE_ENDPOINT, type InquiryInput } from "./inquiry";
import { normalizePhone } from "./phone";
const KEY="chvostikovo_pending_contact_v273";
type Contact = {
  action: "recover_contact";
  form_attempt_id: string;
  form_type: "lead" | "application";
  owner_name?: string;
  lead_variant?: typeof INTRO_VISIT_VARIANT;
  dog_breed?: string;
  intro_visit_identity?: "dog_name";
  phone: string;
  email: string;
  dog_name: string;
  interest_reason: string;
  source_ref: string;
  consent: true;
  expires_at: number;
};

function contact(input: InquiryInput, attemptId: string): Contact | null {
  const introVisit = input.typ === "informacie" && input.lead_variant === INTRO_VISIT_VARIANT;
  const ownerName = String(input.meno ?? "").trim().slice(0, 160);
  const breed = introVisit ? String(input.plemeno ?? "").trim() : undefined;
  const byName = introVisit && input.intro_visit_identity === "dog_name";
  const dogName = byName ? String(input.pes ?? "").trim() : "";
  if (input.consent !== true || (introVisit ? byName ? !dogName || dogName.length > 70 : !breed || breed.length > 80 : !ownerName)) return null;
  let phone: string;
  try { phone = normalizePhone(input.telefon); } catch { return null; }
  return {
    action: "recover_contact",
    form_attempt_id: attemptId,
    form_type: input.typ === "prihlaska" ? "application" : "lead",
    ...(introVisit ? { lead_variant: INTRO_VISIT_VARIANT, ...(byName ? { intro_visit_identity: "dog_name" as const } : breed ? { dog_breed: breed } : {}) } : (ownerName ? { owner_name: ownerName } : {})),
    ...(byName && ownerName ? { owner_name: ownerName } : {}),
    phone,
    email: input.typ === "informacie" ? String(input.email ?? "").slice(0, 254) : "",
    dog_name: input.typ === "prihlaska" ? String(input.pes ?? "").slice(0, 160) : dogName,
    interest_reason: String((input.typ === "prihlaska" ? input.duvod : input.zaujem) ?? "").slice(0, 300),
    source_ref: String(input.source_ref || "/").slice(0, 500),
    consent: true,
    expires_at: Date.now() + 86400000,
  };
}
async function send(value:Contact){try{const r=await fetch(SUPABASE_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(value),signal:AbortSignal.timeout(4000)});const j=await r.json();return r.ok&&j.recovery_saved===true}catch{return false}}
export function stageContactDraft(input:InquiryInput,attemptId:string){const value=contact(input,attemptId);if(value)try{sessionStorage.setItem(KEY,JSON.stringify(value))}catch{}}
export async function preserveFailedContact(input:InquiryInput,attemptId?:string){
  const value=contact(input,attemptId||crypto.randomUUID());if(!value)return false;
  try{sessionStorage.setItem(KEY,JSON.stringify(value))}catch{}
  if(publicFormVerificationEnabled)return false; // A fresh user verification is required; keep the local draft only.
  const saved=await send(value);if(saved)try{sessionStorage.removeItem(KEY)}catch{}return saved;
}
export function clearRecoveredContact(){try{sessionStorage.removeItem(KEY)}catch{}}
async function retryPending(){try{const raw=sessionStorage.getItem(KEY);if(!raw)return;const value=JSON.parse(raw) as Contact;if(value.expires_at<Date.now()){sessionStorage.removeItem(KEY);return}if(!publicFormVerificationEnabled&&await send(value))sessionStorage.removeItem(KEY)}catch{}}
if(typeof window!=="undefined"){window.addEventListener("online",()=>{void retryPending()});setTimeout(()=>{void retryPending()},0)}
