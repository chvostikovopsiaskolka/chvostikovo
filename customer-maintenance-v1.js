// Parser-inserted boot entry. Single immutable same-origin script; existing SW/CSP remains compatible.
(function(){
  'use strict';
  // v622: approved maintenance holds until the flag is explicitly disabled in a later release.
  const maintenanceEnabled=true;
  const start=Date.parse('2026-12-30T06:00:00Z');
  const ua=navigator.userAgent||'',now=Date.now();
  const ios=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&Number(navigator.maxTouchPoints||0)>1);
  const pause=maintenanceEnabled&&ios&&!window.Capacitor&&!window.ChvoNative?.active&&!/Android/i.test(ua)&&now>=start;
  if(!pause){
    // Share an early, bounded, no-store version check with the app runtime.
    if(!window.Capacitor&&!window.ChvoNative?.active&&navigator.onLine!==false){
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),900);
      window.__customerReleasePreflightV621=fetch('/version.json',{cache:'no-store',credentials:'same-origin',signal:abort.signal})
        .then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>clearTimeout(timer));
    }
    document.documentElement.setAttribute('data-customer-runtime-started','');
    // Replay the fixed trusted markup only, preserving existing parser script ordering.
    document.write(document.getElementById('customerRuntimeScriptsV1').innerHTML);
    return;
  }
  document.documentElement.setAttribute('data-customer-maintenance','');
  document.getElementById('customerMaintenanceFallbackV1').hidden=false;
  // No timed reopening or customer API calls. Only reload the public shell on
  // a genuine foreground return so the operator's later release can take effect.
  window.__customerMaintenanceWindowV1={manualRelease:true};
  let hidden=document.visibilityState==='hidden',resumed=false;
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){hidden=true;return;}
    if(hidden&&!resumed&&document.documentElement.hasAttribute('data-customer-maintenance')){resumed=true;location.reload();}
    else hidden=false;
  });
  if(document.getElementById('customerMaintenanceV1'))return;
  const dialog=document.createElement('dialog');
  if(typeof dialog.showModal!=='function')return;
  dialog.id='customerMaintenanceV1';
  dialog.setAttribute('aria-labelledby','customerMaintenanceTitleV1');
  dialog.setAttribute('aria-describedby','customerMaintenanceMessageV1');
  const en=document.documentElement.lang==='en';
  dialog.innerHTML=`<style>
    #customerMaintenanceV1{position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:auto;overscroll-behavior:contain;color:#fff;background:linear-gradient(173deg,#773762,#994575 27%,#bc5d7b 47%,#dc806a 69%,#ee9a60);font-family:ChvoAuthJakarta,system-ui,sans-serif;text-align:center;isolation:isolate}
    #customerMaintenanceV1::backdrop{background:#773762}
    #customerMaintenanceV1 .maintenance-inner{box-sizing:border-box;min-height:100%;min-height:100dvh;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 32px) 18px calc(env(safe-area-inset-bottom,0px) + 32px);gap:18px}
    #customerMaintenanceV1 .maintenance-logo{width:128px;max-width:45%;height:auto;object-fit:contain;filter:brightness(0) invert(1);margin-block-end:0}
    #customerMaintenanceV1 .maintenance-conversation{display:flex;flex-direction:column;align-items:center;gap:8px;width:min(100%,360px);padding-top:29px}
    #customerMaintenanceV1 .maintenance-aria{position:relative;min-width:0;width:clamp(94px,35vw,138px);aspect-ratio:1024/893;isolation:isolate;margin:0}
    #customerMaintenanceV1 .maintenance-aria>img:not(.maintenance-helmet){display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 8px #54244055)}
    #customerMaintenanceV1 .maintenance-helmet{position:absolute;width:73%;height:auto;left:13%;top:-25%;filter:drop-shadow(0 2px 2px #653b2455);transform:rotate(8deg);pointer-events:none}
    #customerMaintenanceV1 .maintenance-bubble{position:relative;margin:0;box-sizing:border-box;width:100%;min-width:0;padding:24px 23px;border:1px solid #ebdbe5;background:#fff;color:#653450;border-radius:28px;box-shadow:0 6px 20px #54244035;line-height:1.55;overflow-wrap:anywhere;isolation:isolate}
    #customerMaintenanceTitleV1{margin:0 0 11px;font-size:clamp(17px,4.7vw,21px);font-family:"Bella Jakarta",system-ui,sans-serif;font-weight:800!important;line-height:1.28;letter-spacing:-.3px;color:#54263f!important}
    #customerMaintenanceMessageV1{margin:0;font-size:clamp(14px,3.8vw,16px);font-weight:600;line-height:1.5;color:#63364f}
    #customerMaintenanceV1 .maintenance-thanks{display:block;margin-top:12px;font-family:"Bella Jakarta",system-ui,sans-serif;font-weight:800!important;color:#54263f!important}
    @media(max-width:340px){#customerMaintenanceV1 .maintenance-inner{padding-inline:13px;gap:16px}#customerMaintenanceV1 .maintenance-bubble{padding:21px 17px}}
    @media(max-height:520px){#customerMaintenanceV1 .maintenance-inner{gap:9px;padding-block:calc(env(safe-area-inset-top,0px) + 10px) calc(env(safe-area-inset-bottom,0px) + 10px)}#customerMaintenanceV1 .maintenance-conversation{padding-top:25px}#customerMaintenanceV1 .maintenance-aria{width:100px}#customerMaintenanceV1 .maintenance-logo{width:95px}#customerMaintenanceV1 .maintenance-bubble{padding:14px 18px}}

  </style>
  <div class="maintenance-inner">
    <img class="maintenance-logo" src="/email-logo-800-v1.png" alt="Chvostíkovo">
    <div class="maintenance-conversation">
    <div class="maintenance-aria" aria-hidden="true"><img src="/customer-aria-welcome-v478.webp" alt="" width="1024" height="893"><img class="maintenance-helmet" src="/customer-maintenance-helmet-v1.webp" width="420" height="276" alt="" aria-hidden="true"></div>
    <section class="maintenance-bubble bella-aria-bubble">
      <h1 id="customerMaintenanceTitleV1">${en?'We are hard at work on a new version of the app.':'Usilovne pracujeme na novej verzii aplikácie.'}</h1>
      <p id="customerMaintenanceMessageV1">${en?'You cannot sign in to the app at the moment.':'Momentálne sa do aplikácie nedá prihlásiť.'}<strong class="maintenance-thanks">${en?'Thank you for your patience.':'Ďakujeme za trpezlivosť.'}</strong></p>
    </section>
    </div>
  </div>`;
  // Presentation only; the boot gate leaves auth and customer runtime inert.
  document.body.append(dialog);
  dialog.showModal();
  document.getElementById('customerMaintenanceFallbackV1').hidden=true;
  dialog.addEventListener('cancel',e=>e.preventDefault());

  // Cached identity is only an offline prefilter; the server verifies the
  // bearer and active configured pilot before any customer script is loaded.
  const ownerDigest='288c196a3d8f47da8e96737e2c1753be2db7b1864c406c95e312c7687e0dcd66';
  const sessionKey='chvostikovo_customer_session';
  const supabase='https://tlhcqwsluyqpywymjoxn.supabase.co';
  const publicKey='sb_publishable_43vD4AvQwchu1V2MwDbniA_j2tLiLi_';
  function readStored(){
    for(const storage of [localStorage,sessionStorage]){
      try{const raw=storage.getItem(sessionKey),session=JSON.parse(raw||'null');if(session?.access_token)return {storage,raw,session};}catch(_){}
    }
    return null;
  }
  async function digest(id){if(typeof id!=='string'||!id||!crypto.subtle)return '';const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
  const unchanged=entry=>{const current=readStored();return current?.storage===entry.storage&&current.raw===entry.raw;};
  async function request(url,body,access,signal){
    return fetch(supabase+url,{method:'POST',cache:'no-store',signal,headers:{apikey:publicKey,'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{})},body:JSON.stringify(body)});
  }
  async function verify(entry,signal){
    let session=entry.session;
    if(!unchanged(entry))return null;
    let response=await request('/functions/v1/customer-portal-api',{action:'maintenance_access'},session.access_token,signal);
    // Only the prefiltered candidate may rotate its existing refresh token;
    // never try a refresh for a denied permission, offline or transport error.
    if(response.status===401&&typeof session.refresh_token==='string'&&session.refresh_token&&unchanged(entry)){
      const refreshed=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token},null,signal);
      if(!refreshed.ok)return null;
      const next=await refreshed.json();
      if(!next?.access_token||!next?.refresh_token||next.user?.id!==session.user?.id||await digest(next.user.id)!==ownerDigest||!unchanged(entry))return null;
      session=next;
      response=await request('/functions/v1/customer-portal-api',{action:'maintenance_access'},session.access_token,signal);
    }
    if(!response.ok||signal.aborted||!unchanged(entry))return null;
    if((await response.json())?.data?.allowed!==true||signal.aborted||!unchanged(entry))return null;
    if(session!==entry.session){
      if(await digest(session.user?.id)!==ownerDigest||!unchanged(entry))return null;
      entry.storage.setItem(sessionKey,JSON.stringify(session));
      if(readStored()?.session.access_token!==session.access_token)return null;
    }
    return session;
  }
  async function tryOwner(){
    if(navigator.onLine===false||location.hash||new URLSearchParams(location.search).has('email_confirmed'))return;
    const entry=readStored();if(!entry||await digest(entry.session.user?.id)!==ownerDigest||!unchanged(entry))return;
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),7000);
    let approved;
    try{
      const check=()=>verify(entry,abort.signal);
      approved=entry.storage===localStorage&&navigator.locks?.request?await navigator.locks.request(sessionKey+':refresh',{signal:abort.signal},check):await check();
    }finally{clearTimeout(timer);}
    if(!approved||abort.signal.aborted||readStored()?.session.access_token!==approved.access_token)return;
    const account=approved.user.id;
    let closed=false,resolveReady;
    const ready=new Promise(resolve=>{resolveReady=resolve;});
    const permits=session=>!closed&&!!session?.access_token&&session?.user?.id===account;
    const lock=()=>{
      if(closed)return;closed=true;
      document.documentElement.setAttribute('data-customer-maintenance','');
      if(dialog.isConnected&&!dialog.open)try{dialog.showModal()}catch(_){}
      if(!dialog.open)document.getElementById('customerMaintenanceFallbackV1').hidden=false;
    };
    // The guard is in-memory and contains no exported ID or token. It is not
    // authorization: all existing API operations still use real bearer auth.
    Object.defineProperty(window,'__customerMaintenanceOwnerV1',{value:Object.freeze({ready,permits,lock,reload:()=>location.reload()}),configurable:false,writable:false});
    window.addEventListener('storage',event=>{if(event.key===sessionKey&&!permits(readStored()?.session)){lock();location.reload();}});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!permits(readStored()?.session)){lock();location.reload();}});
    if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
    if(!permits(readStored()?.session))return lock();
    // Trusted fixed markup only. Classic scripts and stylesheet execute in
    // parser order; module is deferred until classics finish, as before.
    const nodes=[...document.getElementById('customerRuntimeScriptsV1').content.children];
    if(nodes.some(node=>!((node.tagName==='SCRIPT'&&node.getAttribute('src')&&!node.textContent.trim())||(node.tagName==='LINK'&&node.rel==='stylesheet'&&node.getAttribute('href')))||new URL(node.getAttribute(node.tagName==='SCRIPT'?'src':'href'),location.href).origin!==location.origin))return lock();
    const load=node=>new Promise((resolve,reject)=>{
      const clone=document.createElement(node.tagName.toLowerCase());
      for(const attr of node.attributes)clone.setAttribute(attr.name,attr.value);
      if(clone.tagName==='SCRIPT')clone.async=false;
      let timer=setTimeout(()=>reject(new Error('runtime timeout')),15000);
      clone.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});
      clone.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('runtime load'));},{once:true});
      document.body.append(clone);
    });
    let failed=false;const onError=()=>{failed=true;};window.addEventListener('error',onError);
    try{
      for(const node of [...nodes.filter(n=>n.getAttribute('type')!=='module'),...nodes.filter(n=>n.getAttribute('type')==='module')]){
        if(failed||!permits(readStored()?.session))return lock();
        await load(node);
      }
      if(failed||!permits(readStored()?.session))return lock();
      document.documentElement.setAttribute('data-customer-runtime-started','');
      dialog.close();document.documentElement.removeAttribute('data-customer-maintenance');
      resolveReady();
    }catch(_){lock();}finally{window.removeEventListener('error',onError);}
  }
  void tryOwner().catch(()=>{});
})();
