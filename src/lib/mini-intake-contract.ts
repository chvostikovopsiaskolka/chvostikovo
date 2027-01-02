// Mini enquiries have their own endpoint and payload; never send them via the
// existing lead/enrolment funnel. The approved preview flag is not an enablement
// for production traffic or Turnstile.
export const MINI_ENDPOINT = "https://tlhcqwsluyqpywymjoxn.supabase.co/functions/v1/mini-survey-submit";
export const MINI_SECTION_ID = "mini-zaujem";
export type MiniFrequency = "regularly" | "occasionally";
export type MiniContact = "email" | "phone";
export type MiniDetails = {frequency:MiniFrequency; dog_breed:string; dog_name?:string; email?:string; phone?:string; language?:"sk"|"en"; phone_confirmed?:true};
export type MiniPayload = MiniDetails & {submission_id:string; turnstile_token:string};
export type MiniSmsStatus = "pending"|"processing"|"sent"|"failed"|"not_queued"|"not_applicable";
export type MiniResult = {ok:true; sms_status?:MiniSmsStatus} | {ok:false; error:string};
const smsStatuses = new Set<MiniSmsStatus>(["pending","processing","sent","failed","not_queued","not_applicable"]);
export function normalizedMiniPhone(value:string,normalizePhone:(value:string)=>string){const normalized=normalizePhone(value);if(!/^\+[1-9]\d{7,14}$/.test(normalized))throw Error("invalid_input");return normalized;}
export type MiniSend = (payload:MiniPayload)=>Promise<MiniResult>;
export type MiniInput = {frequency:string; dogName:string; breed:string; contact:string; email:string; phone:string; acknowledged:boolean};

export function miniDetails(input:MiniInput, normalizePhone:(value:string)=>string,v2?:{language:"sk"|"en"; confirmedPhone?:string}):MiniDetails {
  const frequency=input.frequency, breed=input.breed.trim(), name=input.dogName.trim();
  if ((frequency!=="regularly"&&frequency!=="occasionally")||!breed||breed.length>100||name.length>80||!input.acknowledged)
    throw Error("invalid_input");
  const email=input.email.trim(), phone=input.phone.trim();
  if ((input.contact!=="email"&&input.contact!=="phone")||!!email===!!phone)
    throw Error("invalid_input");
  const base:MiniDetails={frequency,dog_breed:breed,...(name?{dog_name:name}:{}),...(v2?{language:v2.language}:{})};
  if(input.contact==="email"){
    if(!email||phone||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("invalid_input");
    return {...base,email};
  }
  if(!phone||email||phone.length>30)throw Error("invalid_input");
  let normalized:string;
  try { normalized=normalizedMiniPhone(phone,normalizePhone); } catch { throw Error("invalid_input"); }
  if(v2&&v2.confirmedPhone!==normalized)throw Error("phone_confirmation_required");
  return {...base,phone:normalized,...(v2?{phone_confirmed:true as const}:{})};
}

// An explicit fetch dependency and an approved public JWT are required for
// integration. No default live requester is installed in preview or public UI.
export function createMiniTransport(publicAnonKey:string, request:typeof fetch):MiniSend {
  if(!publicAnonKey.trim()||typeof request!=="function")throw Error("not_available");
  return async payload=>{
    let response:Response;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      response=await request(MINI_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:publicAnonKey,Authorization:"Bearer "+publicAnonKey},body:JSON.stringify(payload),signal:controller.signal});
    }catch{return {ok:false,error:"not_saved"};}
    finally{clearTimeout(timeout);}
    let data:unknown;
    try{data=await response.json();}catch{return {ok:false,error:"not_saved"};}
    if(response.status===200&&data&&typeof data==="object"&&"ok" in data&&data.ok===true&&Object.keys(data).length===1)return {ok:true};
    if(response.status===200&&data&&typeof data==="object"&&"ok" in data&&data.ok===true&&Object.keys(data).length===2&&"sms_status" in data&&smsStatuses.has(data.sms_status as MiniSmsStatus))return {ok:true,sms_status:data.sms_status as MiniSmsStatus};
    const codes:Record<number,readonly string[]>={400:["invalid_input"],403:["verification_required","origin_not_allowed"],409:["submission_conflict"],503:["not_available","not_saved","verification_unavailable"]};
    const error=data&&typeof data==="object"&&"ok" in data&&data.ok===false&&"error" in data&&typeof data.error==="string"?data.error:"";
    return {ok:false,error:codes[response.status]?.includes(error)?error:"not_saved"};
  };
}

// Lock concurrent attempts, keep a stable UUID for identical data on retry,
// and never reuse a token supplied by the previous verification.
export function createMiniSubmission(send:MiniSend,uuid:()=>string=()=>crypto.randomUUID()){
  let last="", id="", busy=false, completed=false, lastToken="", uncertain=false, terminal=false;
  return async(details:MiniDetails,token:string):Promise<MiniResult|{ignored:true}>=>{
    if(busy||completed)return {ignored:true};
    if(terminal)return {ok:false,error:"submission_conflict"};
    if(!token||token.length>2048||token===lastToken)return {ok:false,error:"verification_required"};
    const key=JSON.stringify(details);
    if(key!==last){
      if(uncertain)return {ok:false,error:"submission_pending"};
      id=uuid();
      if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))return {ok:false,error:"not_available"};
      last=key;
    }
    busy=true;lastToken=token;
    try{
      const result=await send({...details,submission_id:id,turnstile_token:token});
      if(result.ok===true)completed=true;
      else if(result.error==="not_saved")uncertain=true;
      else if(result.error==="submission_conflict")terminal=true;
      return result;
    }catch{uncertain=true;return {ok:false,error:"not_saved"};}
    finally{busy=false;}
  };
}
