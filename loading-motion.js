/* Isolated, frame-synchronised loading indicator; no application data access. */
(() => {
  'use strict';
  // This only decorates cold boot; dashboard ornaments still depend on sign-in.
  try{
    const month=new Intl.DateTimeFormat('en',{month:'2-digit',timeZone:'Europe/Bratislava'}).format(new Date());
    if(month==='12')document.documentElement.classList.add('customer-boot-winter-v483');
  }catch(_){}
  // Reveal the cold-start composition only once its portrait can be painted.
  // A slow/broken image leaves the basic paw loader; application startup never
  // awaits this decoration. Registration and the in-app indicator are separate.
  const welcome=document.querySelector('#loading .customer-boot-aria-v482');
  const portrait=welcome?.querySelector('img');
  if(portrait){
    let decoding=false,failed=false;
    const hide=()=>{failed=true;welcome.removeAttribute('data-portrait-ready');};
    const reveal=async()=>{
      if(decoding||failed||!portrait.complete||!portrait.naturalWidth)return;
      decoding=true;
      try{
        if(typeof portrait.decode==='function')await portrait.decode();
        if(!failed&&portrait.complete&&portrait.naturalWidth)welcome.setAttribute('data-portrait-ready','');
      }catch(_){hide();}
    };
    portrait.addEventListener('load',reveal,{once:true});
    portrait.addEventListener('error',hide,{once:true});
    void reveal();
  }
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const arcs=[...document.querySelectorAll('.concept-ring-arc')];
  const paws=[...document.querySelectorAll('.concept-orbit>.concept-paw')];
  let frame=0,previous=0,phase=0,breathe=0;
  const visible=arc=>!document.hidden&&arc.closest('#loading')?.classList.contains('in-app')&&!arc.closest('#loading').classList.contains('hidden');
  const draw=time=>{
    frame=0;
    if(!arcs.some(visible)){previous=0;return;}
    if(previous){
      const delta=Math.max(0,Math.min(time-previous,64));
      phase=(phase+delta/(reduced?.matches?4000:1800))%1;
      breathe=(breathe+delta/2200)%1;
    }
    previous=time;
    for(const arc of arcs)if(visible(arc))arc.style.strokeDashoffset=String(-100*phase);
    // HTML transforms have a stable centre on both WebKit and Android SVG renderers.
    const scale=reduced?.matches?1:1+.055*(.5-.5*Math.cos(2*Math.PI*breathe));
    for(const paw of paws)if(visible(paw))paw.style.transform='scale('+scale+')';
    frame=requestAnimationFrame(draw);
  };
  const resume=()=>{if(!frame&&arcs.some(visible))frame=requestAnimationFrame(draw);};
  for(const loading of new Set(arcs.map(arc=>arc.closest('#loading')).filter(Boolean)))
    new MutationObserver(resume).observe(loading,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',resume);
  reduced?.addEventListener?.('change',()=>{breathe=0;for(const paw of paws)paw.style.transform='scale(1)';resume();});
  resume();
})();

