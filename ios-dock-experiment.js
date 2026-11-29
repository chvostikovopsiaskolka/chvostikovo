/* Preview-only iOS experiment. Uses the existing nav and existing scroll owners. */
(function(){
 'use strict';
 const root=document.documentElement;
 if(new URLSearchParams(location.search).get('iosDockPreview')!=='1'||!root.classList.contains('customer-ios-v171'))return;
 const mobile=matchMedia('(max-width:760px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const app=document.getElementById('appView'),overview=document.getElementById('bookingTab'),nav=document.querySelector('.bottom-nav');
 if(!app||!overview||!nav)return;
 let lastOwner=null,lastY=0,timer=0,down=0;
 const show=()=>{clearTimeout(timer);root.removeAttribute('data-ios-dock-moving');down=0};
 const eligible=()=>mobile.matches&&!reduced.matches&&!app.classList.contains('hidden')&&!overview.classList.contains('hidden')&&!overview.inert&&!nav.contains(document.activeElement)&&!document.activeElement?.matches('input,textarea,select,[contenteditable=true]')&&!root.matches('.design-reservations-open,.design-modal-open,.dog-details-open,.support-chat-open-v52,.customer-bulletin-open-v229')&&!document.querySelector('[aria-modal=true]:not(.hidden):not([hidden])');
 const scrollOwner=()=>{const middle=document.getElementById('bellaOverviewScrollV454');return middle&&middle.scrollHeight>middle.clientHeight+1&&getComputedStyle(middle).overflowY==='auto'?middle:document.scrollingElement};
 const reset=()=>{show();lastOwner=null;lastY=0};
 function layout(){root.toggleAttribute('data-ios-dock-preview',mobile.matches);reset()}
 function scroll(event){
  const owner=scrollOwner();
  if(!eligible()||!owner){reset();return}
  if(owner===document.scrollingElement?event.target!==document&&event.target!==owner:event.target!==owner)return;
  const y=Math.max(0,owner.scrollTop);
  if(owner!==lastOwner){lastOwner=owner;lastY=y;return}
  const delta=y-lastY;lastY=y;
  if(y<=2||delta<0){show();return}
  if(delta<=0)return;
  down+=delta;
  if(down>=8)root.setAttribute('data-ios-dock-moving','');
  clearTimeout(timer);timer=setTimeout(show,240);
 }
 document.addEventListener('scroll',scroll,{passive:true,capture:true});
 document.addEventListener('focusin',reset);
 document.addEventListener('visibilitychange',reset);
 nav.addEventListener('click',reset,true);
 window.addEventListener('pageshow',layout);
 mobile.addEventListener?.('change',layout);reduced.addEventListener?.('change',reset);
 const observer=new MutationObserver(reset);
 for(const target of [root,app,overview])observer.observe(target,{attributes:true,attributeFilter:['class','inert','hidden']});
 layout();
})();
