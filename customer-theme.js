/* Apply before the first paint. No network data, account or reservation changes. */
(() => {
  'use strict';
  const root=document.documentElement;
  const key='chvo.customer.theme.v1';
  const media=window.matchMedia?.('(prefers-color-scheme: dark)');
  const valid=value=>value==='light'||value==='dark';
  let preference=null;
  try {const saved=localStorage.getItem(key);if(valid(saved))preference=saved;} catch {}
  const theme=()=>preference||(media?.matches?'dark':'light');
  function paintChrome(){
    const orange=root.hasAttribute('data-bella-redesign')&&!root.dataset.bellaScreen&&!root.dataset.dockScreen;
    const background=orange?'#FFA414':theme()==='dark'?'#17131c':'#ffffff';
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta&&meta.content!==background)meta.content=background;
  }
  new MutationObserver(paintChrome).observe(root,{attributes:true,attributeFilter:['data-bella-redesign','data-bella-screen','data-dock-screen']});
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
  window.ChvostikovoTheme=Object.freeze({current:theme});
})();
