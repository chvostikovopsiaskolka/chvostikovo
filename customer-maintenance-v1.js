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
    #customerMaintenanceV1 .maintenance-conversation{display:grid;grid-template-columns:minmax(0, .36fr) minmax(0, .64fr);align-items:center;gap:8px;width:min(100%,440px);padding-top:10px}
    #customerMaintenanceV1 .maintenance-aria{position:relative;min-width:0;width:100%;aspect-ratio:1024/893;isolation:isolate;margin:0}
    #customerMaintenanceV1 .maintenance-aria img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 8px #54244055)}
    #customerMaintenanceV1 .maintenance-helmet{position:absolute;width:82%;height:auto;left:8%;top:-19%;filter:drop-shadow(0 2px 2px #653b2455);transform:rotate(-4deg);pointer-events:none}
    #customerMaintenanceV1 .maintenance-bubble{position:relative;margin:0;box-sizing:border-box;width:100%;min-width:0;padding:19px 15px;border:1px solid #fff;background:#fff;color:#653450;border-radius:27px;box-shadow:0 12px 28px #5c24402e;line-height:1.55;overflow-wrap:anywhere;isolation:isolate}
    #customerMaintenanceV1 .maintenance-bubble::before{content:'';position:absolute;top:calc(50% + clamp(13px,5vw,25px));left:-10px;width:13px;height:14px;transform:translateY(-50%) rotate(45deg);background:#fff;border-radius:3px;z-index:-1}
    #customerMaintenanceTitleV1{margin:0 0 11px;font-size:clamp(17px,4.7vw,21px);font-weight:800;line-height:1.28;letter-spacing:-.3px;color:#773762}
    #customerMaintenanceMessageV1{margin:0;font-size:clamp(14px,3.8vw,16px);font-weight:600;line-height:1.5;color:#63364f}
    #customerMaintenanceV1 .maintenance-thanks{display:block;margin-top:12px;font-weight:800;color:#773762}
    @media(max-width:340px){#customerMaintenanceV1 .maintenance-inner{padding-inline:13px;gap:24px}#customerMaintenanceV1 .maintenance-conversation{gap:7px}#customerMaintenanceV1 .maintenance-bubble{padding:16px 12px}}
    @media(max-height:520px){#customerMaintenanceV1 .maintenance-inner{gap:12px;padding-block:calc(env(safe-area-inset-top,0px) + 14px) calc(env(safe-area-inset-bottom,0px) + 14px)}#customerMaintenanceV1 .maintenance-conversation{width:min(100%,440px);grid-template-columns: minmax(0,118px) minmax(0,1fr);padding-top:0}#customerMaintenanceV1 .maintenance-logo{width:106px}}
  </style>
  <div class="maintenance-inner">
    <img class="maintenance-logo" src="/email-logo-800-v1.png" alt="Chvostíkovo">
    <div class="maintenance-conversation">
    <div class="maintenance-aria" aria-hidden="true"><img src="/customer-aria-welcome-v478.webp" alt="" width="1024" height="893"><svg class="maintenance-helmet" viewBox="0 0 160 80" aria-hidden="true" focusable="false"><defs><linearGradient id="maintHatV1" x2="0.24" y2="1"><stop stop-color="#ffdf78"/><stop offset="1" stop-color="#f5a735"/></linearGradient></defs><path fill="url(#maintHatV1)" stroke="#c77d1f" stroke-width="2" d="M13 57C14 32 29 13 55 9L62 3Q80 -1 98 3L105 9C131 13 146 32 147 57L153 63Q157 68 152 72Q80 82 8 72Q3 68 7 63Z"/><path fill="none" stroke="#fff0b0" stroke-width="3" stroke-linecap="round" d="M24 49C31 24 48 18 57 17M71 8V48M91 8V48"/><path fill="#d68b24" stroke="#c77d1f" stroke-width="1.5" d="M10 60Q80 67 150 60L153 65Q155 69 151 71Q80 80 9 71Q5 68 7 65Z"/></svg></div>
    <section class="maintenance-bubble">
      <h1 id="customerMaintenanceTitleV1">${en?'We are hard at work on a new version of the app.':'Usilovne pracujeme na novej verzii aplikácie.'}</h1>
      <p id="customerMaintenanceMessageV1">${en?'You cannot sign in to the app at the moment.':'Momentálne sa do aplikácie nedá prihlásiť.'}<strong class="maintenance-thanks">${en?'Thank you for your patience.':'Ďakujeme za trpezlivosť.'}</strong></p>
    </section>
    </div>
  </div>`;
  // No changes to session, auth, login forms, loading masks, SW, or reservation
  // requests. This modal is only a presentation; it is not access enforcement.
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener('cancel',e=>e.preventDefault());
})();
