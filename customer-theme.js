/* Apply before the first paint. No network data, account or reservation changes. */
(() => {
  'use strict';
  const root=document.documentElement;
  // URL opt-in is pre-auth layout only. Never infer identity, session or pilot access.
  if(new URLSearchParams(location.search).get('portrait')==='1')root.setAttribute('data-customer-desktop-preview','');
  const key='chvo.customer.theme.v1';
  const media=window.matchMedia?.('(prefers-color-scheme: dark)');
  const valid=value=>value==='light'||value==='dark';
  let preference=null;
  try {const saved=localStorage.getItem(key);if(valid(saved))preference=saved;} catch {}
  const theme=()=>preference||(media?.matches?'dark':'light');
  // Cosmetic hint only, stored beside the existing remembered/session-only
  // account. Never stores a token, raw ID, dog ID, data or authorization.
  const artHint='chvo.customer.boot-art.v1',sessionKey='chvostikovo_customer_session';
  function artFingerprint(id){
    if(typeof id!=='string'||!id)return '';
    let a=2166136261,b=0x9e3779b9;
    for(let i=0;i<id.length;i++){a=Math.imul(a^id.charCodeAt(i),16777619);b=Math.imul(b^id.charCodeAt(i),2246822519);}
    return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
  }
  function storedAccount(){
    for(const name of ['localStorage','sessionStorage'])try{
      const storage=window[name],session=JSON.parse(storage.getItem(sessionKey)||'null');
      if(session?.access_token)return {storage,id:session.user?.id};
    }catch{}
    return null;
  }
  function clearBootArt(){for(const name of ['localStorage','sessionStorage'])try{window[name].removeItem(artHint);}catch{}}
  function rememberBootArt(id){
    const entry=storedAccount();
    if(!entry||entry.id!==id)return;
    const hint=artFingerprint(id);
    if(hint)try{entry.storage.setItem(artHint,hint);}catch{}
  }
  function rememberedBootArt(){
    const entry=storedAccount(),fingerprint=artFingerprint(entry?.id);
    try{if(!fingerprint)return false;const hint=entry.storage.getItem(artHint);if(hint===fingerprint)return true;if(hint)entry.storage.removeItem(artHint);return false;}catch{return false;}
  }
  function paintChrome(){
    // Keep the installed iOS status bar mode fixed; only change the surface under it.
    // The existing launch flags select artwork, never account or pilot access.
    const brandLaunch=root.hasAttribute('data-bellin-first-paint')||root.hasAttribute('data-bellin-splash');
    const passport=root.hasAttribute('data-bella-redesign')&&!!document.getElementById('customerPassportPageV500');
    // Explicit route ownership: the native web-view canvas may be sampled outside the fixed scroller.
    root.toggleAttribute('data-bellin-launch-chrome',brandLaunch);
    root.toggleAttribute('data-bellin-passport-chrome',passport&&!brandLaunch);
    const background=brandLaunch?'#773762':theme()==='dark'?(root.hasAttribute('data-bella-redesign')?'#131216':passport?'#211923':'#17131c'):'#e1c9e6';
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta&&meta.content!==background)meta.content=background;
  }
  function paint() {
    const next=theme();
    root.dataset.customerTheme=next;
    paintChrome();
    for(const button of document.querySelectorAll('button[data-customer-theme-choice]'))button.setAttribute('aria-pressed',String(button.dataset.customerThemeChoice===next));
  }
  function choose(value) {
    if(!valid(value))return;
    preference=value;
    try{localStorage.setItem(key,value);}catch{}
    paint();
  }
  media?.addEventListener?.('change',()=>{if(!preference)paint();});
  window.addEventListener('storage',event=>{
    if(event.key!==key&&event.key!==null)return;
    preference=valid(event.newValue)?event.newValue:null;
    paint();
  });
  document.addEventListener('click',event=>{
    const button=event.target?.closest?.('button[data-customer-theme-choice]');
    if(button)choose(button.dataset.customerThemeChoice);
  });
  paint();
  window.ChvostikovoTheme=Object.freeze({current:theme,paintChrome,rememberBootArt,clearBootArt});
  window.addEventListener('pageshow',paintChrome);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paintChrome()});
  // The existing standalone entry flag selects artwork only. It never grants access.
  (()=>{
    if(!window.matchMedia||!(navigator.standalone||matchMedia('(display-mode: standalone)').matches)||document.hidden)return;
    const explicit=new URLSearchParams(location.search).get('bellin-start')==='1';
    const remembered=rememberedBootArt();
    // Existing explicit install art and already-verified harmless account hint
    // remain presentation-only. Offline/reduced remembered art is static and never delays startup.
    if(!remembered&&(!explicit||navigator.onLine===false||matchMedia('(prefers-reduced-motion: reduce)').matches))return;
    const bar=document.querySelector('meta[name=theme-color]');
    const status=document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]');
    if(!status||!bar)return;
    root.dataset.bellinFirstPaint='';status.content='black-translucent';paintChrome();
    window.endBellinFirstPaint=()=>{
      root.removeAttribute('data-bellin-first-paint');paintChrome();
      window.endBellinFirstPaint=null;
    };
  })();
})();
