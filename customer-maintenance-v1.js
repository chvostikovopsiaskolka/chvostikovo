// Maintenance presentation candidate only. No runtime configuration, date, URL,
// storage, remote flag or auth hook can enable this in the shipped build.
// A separately reviewed release must define the authorised service window and
// real enforcement/recovery contract before this visual can be used.
(function(){
  'use strict';
  const MAINTENANCE_PRESENTATION_ENABLED=false;
  if(!MAINTENANCE_PRESENTATION_ENABLED)return;
  // Use the existing iOS/iPadOS signal used by the portal's badge target, while
  // never opting a native Capacitor container or Android into this web view.
  const ua=navigator.userAgent||'';
  if(window.Capacitor||/Android/i.test(ua))return;
  const ios=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&Number(navigator.maxTouchPoints||0)>1);
  if(!ios||document.getElementById('customerMaintenanceV1'))return;
  const dialog=document.createElement('dialog');
  if(typeof dialog.showModal!=='function')return;
  dialog.id='customerMaintenanceV1';
  dialog.setAttribute('aria-labelledby','customerMaintenanceTitleV1');
  dialog.setAttribute('aria-describedby','customerMaintenanceMessageV1');
  const en=document.documentElement.lang==='en';
  dialog.innerHTML=`<style>
    #customerMaintenanceV1{position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:auto;overscroll-behavior:contain;color:#fff;background:linear-gradient(173deg,#773762,#994575 27%,#bc5d7b 47%,#dc806a 69%,#ee9a60);font-family:ChvoAuthJakarta,system-ui,sans-serif;text-align:center;isolation:isolate}
    #customerMaintenanceV1::backdrop{background:#773762}
    #customerMaintenanceV1 .maintenance-inner{box-sizing:border-box;min-height:100%;min-height:100dvh;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 32px) 18px calc(env(safe-area-inset-bottom,0px) + 32px);gap:28px}
    #customerMaintenanceV1 .maintenance-logo{width:128px;max-width:45%;height:auto;object-fit:contain;filter:brightness(0) invert(1);margin-block-end:0}
    #customerMaintenanceV1 .maintenance-conversation{display:grid;grid-template-columns:minmax(0, .33fr) minmax(0, .67fr);align-items:end;gap:0;width:min(100%,440px);padding-top:10px}
    #customerMaintenanceV1 .maintenance-aria{position:relative;min-width:0;width:100%;aspect-ratio:1024/893;isolation:isolate;margin:0;transform:translateY(8px)}
    #customerMaintenanceV1 .maintenance-aria>img:not(.maintenance-helmet){display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 8px #54244055)}
    #customerMaintenanceV1 .maintenance-helmet{position:absolute;width:82%;height:auto;left:8%;top:-34%;filter:drop-shadow(0 2px 2px #653b2455);transform:rotate(-4deg);pointer-events:none}
    #customerMaintenanceV1 .maintenance-bubble{position:relative;margin:0;box-sizing:border-box;width:100%;min-width:0;padding:25px 22px 25px 29px;border:0;background:transparent;color:#653450;border-radius:0;box-shadow:none;line-height:1.55;overflow-wrap:anywhere;isolation:isolate}
    #customerMaintenanceV1 .bella-aria-tail{position:absolute;inset:0 auto 0 -18px;width:calc(100% + 18px);height:100%;z-index:-1;overflow:visible;pointer-events:none;filter:drop-shadow(0 6px 10px rgb(34 18 27 / 28%))}
    #customerMaintenanceV1 .bella-aria-tail path{fill:#fff;stroke:#ebdbe5;stroke-width:1px;stroke-linejoin:round}
    #customerMaintenanceTitleV1{margin:0 0 11px;font-size:clamp(17px,4.7vw,21px);font-family:"Bella Jakarta",system-ui,sans-serif;font-weight:800!important;line-height:1.28;letter-spacing:-.3px;color:#54263f!important}
    #customerMaintenanceMessageV1{margin:0;font-size:clamp(14px,3.8vw,16px);font-weight:600;line-height:1.5;color:#63364f}
    #customerMaintenanceV1 .maintenance-thanks{display:block;margin-top:12px;font-family:"Bella Jakarta",system-ui,sans-serif;font-weight:800!important;color:#54263f!important}
    @media(max-width:340px){#customerMaintenanceV1 .maintenance-inner{padding-inline:13px;gap:24px}#customerMaintenanceV1 .maintenance-conversation{gap:0}#customerMaintenanceV1 .maintenance-bubble{padding:23px 15px 23px 23px}}
    @media(max-height:520px){#customerMaintenanceV1 .maintenance-inner{gap:12px;padding-block:calc(env(safe-area-inset-top,0px) + 14px) calc(env(safe-area-inset-bottom,0px) + 14px)}#customerMaintenanceV1 .maintenance-conversation{width:min(100%,440px);grid-template-columns: minmax(0,118px) minmax(0,1fr);padding-top:0}#customerMaintenanceV1 .maintenance-logo{width:106px}}
  </style>
  <div class="maintenance-inner">
    <img class="maintenance-logo" src="/email-logo-800-v1.png" alt="Chvostíkovo">
    <div class="maintenance-conversation">
    <div class="maintenance-aria" aria-hidden="true"><img src="/customer-aria-welcome-v478.webp" alt="" width="1024" height="893"><img class="maintenance-helmet" src="/customer-maintenance-helmet-v1.webp" width="420" height="276" alt="" aria-hidden="true"></div>
    <section class="maintenance-bubble bella-aria-bubble">
      <h1 id="customerMaintenanceTitleV1">${en?'We are hard at work on a new version of the app.':'Usilovne pracujeme na novej verzii aplikácie.'}</h1>
      <p id="customerMaintenanceMessageV1">${en?'You cannot sign in to the app at the moment.':'Momentálne sa do aplikácie nedá prihlásiť.'}<strong class="maintenance-thanks">${en?'Thank you for your patience.':'Ďakujeme za trpezlivosť.'}</strong></p>
      <svg class="bella-aria-tail" viewBox="0 0 230 42" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path vector-effect="non-scaling-stroke" d="M42 1 H209 Q229 1 229 21 Q229 41 209 41 H42 Q29 41 24 33 C18 36 10 38 1 38 C12 35 20 30 22 24 V19 Q22 1 42 1 Z"/></svg>
    </section>
    </div>
  </div>`;
  // No changes to session, auth, login forms, loading masks, SW, or reservation
  // requests. This modal is only a presentation; it is not access enforcement.
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener('cancel',e=>e.preventDefault());
})();
