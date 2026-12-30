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
    if(hidden&&!resumed){resumed=true;location.reload();}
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
    #customerMaintenanceV1 .maintenance-conversation{display:flex;flex-direction:column;align-items:center;gap:8px;width:min(100%,360px);padding-top:42px}
    #customerMaintenanceV1 .maintenance-aria{position:relative;min-width:0;width:clamp(112px,45vw,178px);aspect-ratio:1024/893;isolation:isolate;margin:0}
    #customerMaintenanceV1 .maintenance-aria>img:not(.maintenance-helmet){display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 8px #54244055)}
    #customerMaintenanceV1 .maintenance-helmet{position:absolute;width:82%;height:auto;left:8%;top:-34%;filter:drop-shadow(0 2px 2px #653b2455);transform:rotate(-4deg);pointer-events:none}
    #customerMaintenanceV1 .maintenance-bubble{position:relative;margin:0;box-sizing:border-box;width:100%;min-width:0;padding:24px 23px;border:1px solid #ebdbe5;background:#fff;color:#653450;border-radius:28px;box-shadow:0 6px 20px #54244035;line-height:1.55;overflow-wrap:anywhere;isolation:isolate}
    #customerMaintenanceV1 .bella-aria-tail{position:absolute;left:calc(50% - 17px);top:-24px;width:34px;height:26px;overflow:visible;pointer-events:none}
    #customerMaintenanceV1 .bella-aria-tail path{fill:#fff;stroke:#ebdbe5;stroke-width:1px;stroke-linejoin:round}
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
      <svg class="bella-aria-tail" viewBox="0 0 34 26" aria-hidden="true" focusable="false"><path d="M1 25 C10 23 14 9 23 1 C21 11 23 22 33 25" vector-effect="non-scaling-stroke"/></svg>
    </section>
    </div>
  </div>`;
  // Presentation only; the boot gate leaves auth and customer runtime inert.
  document.body.append(dialog);
  dialog.showModal();
  document.getElementById('customerMaintenanceFallbackV1').hidden=true;
  dialog.addEventListener('cancel',e=>e.preventDefault());
})();
