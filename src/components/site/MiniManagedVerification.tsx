import { useEffect, useRef, type ComponentType } from "react";
export type MiniVerificationProps={language:"sk"|"en"; onToken:(token:string)=>void; onUnavailable:()=>void};
export type MiniVerification=ComponentType<MiniVerificationProps>;

type TurnstileApi={render:(element:HTMLElement,options:{sitekey:string;action:string;appearance:"always";size:"flexible";"response-field":false;callback:(token:string)=>void;"expired-callback":()=>void;"error-callback":()=>boolean;"timeout-callback":()=>void;language:"sk"|"en"})=>string;remove:(id:string)=>void};
let loading:Promise<TurnstileApi>|undefined;
function loadTurnstile(){
  const target=window as Window&{turnstile?:TurnstileApi};
  if(target.turnstile)return Promise.resolve(target.turnstile);
  if(!loading)loading=new Promise<TurnstileApi>((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;script.defer=true;
    script.onload=()=>target.turnstile?resolve(target.turnstile):reject(Error("verification_unavailable"));
    script.onerror=()=>reject(Error("verification_unavailable"));
    document.head.appendChild(script);
  }).catch(error=>{loading=undefined;throw error;});
  return loading;
}
// Future production adapter: only mount after approved hostname/sitekey binding.
// Neither the preview provider nor the page calls this adapter by default.
export function managedMiniVerification(sitekey:string):MiniVerification{
  return function ManagedMiniVerification({language,onToken,onUnavailable}:MiniVerificationProps){
    const mount=useRef<HTMLDivElement>(null),callbacks=useRef({onToken,onUnavailable});
    callbacks.current={onToken,onUnavailable};
    useEffect(()=>{
      let disposed=false,id:string|undefined,api:TurnstileApi|undefined;
      if(!sitekey.trim()){callbacks.current.onUnavailable();return;}
      void loadTurnstile().then(value=>{
        if(disposed||!mount.current)return;
        api=value;id=api.render(mount.current,{sitekey,action:"mini_survey",appearance:"always",size:"flexible","response-field":false,language,
          callback:token=>callbacks.current.onToken(token),
          "expired-callback":()=>{callbacks.current.onToken("");},
          "timeout-callback":()=>{callbacks.current.onToken("");},
          "error-callback":()=>{callbacks.current.onToken("");callbacks.current.onUnavailable();return true;}});
      }).catch(()=>{if(!disposed)callbacks.current.onUnavailable();});
      return ()=>{disposed=true;if(api&&id)api.remove(id);};
    },[language]);
    return <div ref={mount} data-mini-managed-turnstile aria-label={language==="en"?"Security verification":"Bezpečnostné overenie"} />;
  };
}
