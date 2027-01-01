import {useEffect,useRef,useState,type ComponentType} from "react";
export type MiniVerificationProps={language:"sk"|"en";onToken:(token:string)=>void;onUnavailable:()=>void};
export type MiniVerification=ComponentType<MiniVerificationProps>;
export type VerificationAction="mini_survey"|"web_lead"|"web_application";
type WidgetSize="flexible"|"compact";
type TurnstileApi={render:(element:HTMLElement,options:{sitekey:string;action:VerificationAction;appearance:"always";size:WidgetSize;"response-field":false;callback:(token:string)=>void;"expired-callback":()=>void;"error-callback":()=>boolean;"timeout-callback":()=>void;language:"sk"|"en"})=>string;remove:(id:string)=>void};
let loading:Promise<TurnstileApi>|undefined;
function loadTurnstile(){
  const target=window as Window&{turnstile?:TurnstileApi};
  if(target.turnstile)return Promise.resolve(target.turnstile);
  if(!loading)loading=new Promise<TurnstileApi>((resolve,reject)=>{
    const script=document.createElement("script");
    const timeout=window.setTimeout(()=>fail(),15000);
    function fail(){window.clearTimeout(timeout);script.remove();reject(Error("verification_unavailable"));}
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;script.defer=true;
    script.onload=()=>{window.clearTimeout(timeout);if(target.turnstile)resolve(target.turnstile);else fail();};
    script.onerror=fail;
    document.head.appendChild(script);
  }).catch(error=>{loading=undefined;throw error;});
  return loading;
}
// All public forms reuse one explicit script loader. Sitekey is public, action
// is fixed by the caller and checked independently on the server.
export function managedVerification(sitekey:string,action:VerificationAction):MiniVerification{
  return function ManagedVerification({language,onToken,onUnavailable}:MiniVerificationProps){
    const shell=useRef<HTMLDivElement>(null),mount=useRef<HTMLDivElement>(null),callbacks=useRef({onToken,onUnavailable});
    const [size,setSize]=useState<WidgetSize|null>(null);
    callbacks.current={onToken,onUnavailable};
    useEffect(()=>{
      const el=shell.current;if(!el)return;
      const measure=()=>{const width=el.clientWidth;if(width>0)setSize(width<300?"compact":"flexible");};
      measure();const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
      observer?.observe(el);window.addEventListener("resize",measure);
      return ()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
    },[]);
    useEffect(()=>{
      if(!size)return;
      let disposed=false,id:string|undefined,api:TurnstileApi|undefined;
      callbacks.current.onToken("");
      if(!sitekey.trim()){callbacks.current.onUnavailable();return;}
      void loadTurnstile().then(value=>{
        if(disposed||!mount.current)return;
        api=value;id=api.render(mount.current,{sitekey,action,appearance:"always",size,"response-field":false,language,
          callback:token=>{if(!disposed)callbacks.current.onToken(token);},
          "expired-callback":()=>{if(!disposed){callbacks.current.onToken("");callbacks.current.onUnavailable();}},
          "timeout-callback":()=>{if(!disposed){callbacks.current.onToken("");callbacks.current.onUnavailable();}},
          "error-callback":()=>{if(!disposed){callbacks.current.onToken("");callbacks.current.onUnavailable();}return true;}});
      }).catch(()=>{if(!disposed){callbacks.current.onToken("");callbacks.current.onUnavailable();}});
      return ()=>{disposed=true;if(api&&id)api.remove(id);};
    },[language,size]);
    return <div ref={shell} className="public-form-verifier" data-managed-turnstile={action} data-mini-managed-turnstile={action==="mini_survey"||undefined} data-widget-size={size??"pending"} aria-label={language==="en"?"Security verification":"Bezpečnostné overenie"} style={{width:"100%",minHeight:size==="compact"?140:65}}><div ref={mount} /></div>;
  };
}
export function managedMiniVerification(sitekey:string):MiniVerification {return managedVerification(sitekey,"mini_survey");}
