// Public form verification is independent of marketing consent. The client
// cannot choose server action, hostname, enforcement, or secret.
export type PublicFormKind = 'lead' | 'application';
export type Verification = {ok:true} | {ok:false;status:403|503;error:'verification_required'|'verification_unavailable'};
const rejected = ():Verification => ({ok:false,status:403,error:'verification_required'});
const unavailable = ():Verification => ({ok:false,status:503,error:'verification_unavailable'});
export async function verifyPublicForm({token,kind,origin,secret,required,request=fetch}: {
  token:unknown;kind:PublicFormKind;origin:string;secret:string|undefined;required:boolean;request?:typeof fetch;
}):Promise<Verification>{
  // During the compatibility phase only truly absent legacy proof is allowed;
  // any supplied proof must be checked, even before enforcement is switched on.
  if(token===undefined)return required?rejected():{ok:true};
  if(typeof token!=='string'||!token.trim()||token.length>2048)return rejected();
  if(!secret)return unavailable();
  let hostname:string;
  try {hostname=new URL(origin).hostname;}catch{return rejected();}
  if(!['chvostikovo.sk','www.chvostikovo.sk','chvostikovopsiaskolka.github.io'].includes(hostname))return rejected();
  const action=kind==='application'?'web_application':'web_lead';
  try {
    const response=await request('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(6000),
    });
    if(!response.ok)return unavailable();
    const result=await response.json();
    if(result?.success!==true){
      const codes=Array.isArray(result?.['error-codes'])?result['error-codes']:[];
      return codes.includes('internal-error')||codes.includes('missing-input-secret')||codes.includes('invalid-input-secret')?unavailable():rejected();
    }
    return result.hostname===hostname&&result.action===action?{ok:true}:rejected();
  }catch{return unavailable();}
}
