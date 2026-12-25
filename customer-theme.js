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
  function paintChrome(){
    // Keep the installed iOS status bar mode fixed; only change the surface under it.
    // The existing launch flags select artwork, never account or pilot access.
    const brandLaunch=root.hasAttribute('data-bellin-first-paint')||root.hasAttribute('data-bellin-splash');
    const passport=root.hasAttribute('data-bella-redesign')&&!!document.getElementById('customerPassportPageV500');
    // Explicit route ownership: the native web-view canvas may be sampled outside the fixed scroller.
    root.toggleAttribute('data-bellin-launch-chrome',brandLaunch);
    root.toggleAttribute('data-bellin-passport-chrome',passport&&!brandLaunch);
    const background=brandLaunch?'#773762':theme()==='dark'?(passport?'#211923':'#17131c'):'#e1c9e6';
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
  window.ChvostikovoTheme=Object.freeze({current:theme,paintChrome});
  window.addEventListener('pageshow',paintChrome);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paintChrome()});
  // The existing standalone entry flag selects artwork only. It never grants access.
  (()=>{
    if(!window.matchMedia||!(navigator.standalone||matchMedia('(display-mode: standalone)').matches)||
      new URLSearchParams(location.search).get('bellin-start')!=='1'||document.hidden||navigator.onLine===false||
      matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    try{if(localStorage.getItem('chvostikovo_customer_session'))return;}catch{return;}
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
