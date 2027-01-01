'use strict';
/* Edge swipe reuses the existing close actions, including their save/onboarding guards. */
(function installBackSwipe(){
  const layerSelector='[role="dialog"],.legal-modal,.overlay,.v41-dashboard-modal,.settings-modal-v36,.booking-picker-v37:not([data-bellin-inline]),.photo-modal,.notification-popup,.vacc-proof-viewer-v104';
  const visible=el=>el&&!el.closest('.hidden')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
  const customerActive=()=>document.getElementById('appView')&&!document.getElementById('appView').classList.contains('hidden')&&typeof state!=='undefined';
  const pilot=()=>customerActive()&&document.documentElement.hasAttribute('data-bella-redesign');
  const nativePilotSelector='dialog:is(.passport-editor,#passportVaccineDialogV503,#passportPreventionDialog,#vetAppointmentDialog,#bellaVetDialog,.bellin-proof-viewer,[data-passport-weight-dialog])[open]';
  const dirty=new WeakSet();
  document.addEventListener('input',markDirty,true);
  document.addEventListener('change',markDirty,true);
  document.addEventListener('close',e=>dirty.delete(e.target),true);
  function markDirty(e){
    if(!pilot()||!e.target.matches('input:not([type=search]),textarea,select'))return;
    const dialog=e.target.closest(nativePilotSelector);if(dialog)dirty.add(dialog);
  }
  function pilotDialog(){
    const dialogs=[...document.querySelectorAll('dialog[open]')].filter(visible);
    // Focus identifies the native top layer; proof is nested above its parent.
    return document.activeElement?.closest('dialog[open]')||dialogs.at(-1);
  }
  function closePilotDialog(dialog){
    if(!dialog.matches(nativePilotSelector))return;
    // A native back/edge gesture must not discard edits or bypass busy guards.
    if(dialog.matches('#vetAppointmentDialog[data-mode="edit"][data-appointment-step="2"]')){
      const back=dialog.querySelector('.vet-appointment-back');
      if(back&&!back.disabled)back.click();
      return;
    }
    if(dirty.has(dialog)){
      if(typeof toast==='function')toast(document.documentElement.lang==='en'?'Save or close your changes first.':'Najprv uložte alebo zatvorte rozpracované zmeny.');
      return;
    }
    const button=dialog.querySelector(':scope > header button, :scope > div:last-child > button[aria-label]');
    if(button){if(!button.disabled)button.click();return;}
    if(typeof dialog.requestClose==='function')dialog.requestClose();
    else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
  }
  function ignoredPilotSurface(target){
    const ignored=target.closest('[data-swipe-ignore]');
    return ignored&&!ignored.matches(nativePilotSelector);
  }
  const closeButton=top=>{
    // The compact reservation page hides its header; keep its original guarded close action.
    if(top.id==='bookingPickerV37'&&top.classList.contains('design-reservations-page')){
      const close=top.querySelector('#bookingPickerCloseV37');if(close&&!close.disabled)return close;
    }
    return [...top.querySelectorAll('button')].find(b=>visible(b)&&!b.disabled&&(/close|backBtn|ModalBack|CreateBack/i.test(b.id)||b.getAttribute('aria-label')==='Zavrieť'||b.getAttribute('aria-label')==='Zatvoriť'));
  };
  const visibleLayers=()=>[...document.querySelectorAll(layerSelector)].filter(visible).sort((a,b)=>(parseInt(getComputedStyle(a).zIndex)||0)-(parseInt(getComputedStyle(b).zIndex)||0));
  function customerOverview(){
    // Existing close handlers keep mandatory onboarding, unsaved drafts and busy guards.
    for(let i=0;i<12;i++){
      const top=visibleLayers().at(-1);if(!top)break;
      const close=closeButton(top);if(!close)return false;
      close.click();if(visible(top))return false;
    }
    if(visibleLayers().length)return false;
    switchTab('booking');window.scrollTo(0,0);return true;
  }
  function horizontalSurface(target){
    for(let el=target;el&&el!==document.body;el=el.parentElement){
      if(el.matches('.design-overview-carousel,#designBookingCarousel,.photo-modal,.photo-actions-modal')||(el.hasAttribute('data-swipe-ignore')&&!(pilot()&&el.matches(nativePilotSelector))))return true;
      if(el.scrollWidth>el.clientWidth+2&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true;
    }
    return false;
  }
  function backAction(){
    if(customerActive()){
      if(visible(document.getElementById('loading')))return null;
      const top=visibleLayers().at(-1);
      if(top?.id.startsWith('customerBulletin'))return closeButton(top)?()=>closeButton(top).click():null;
      if(top)return closeButton(top)?customerOverview:null;
      return state.activeTab==='booking'?null:customerOverview;
    }
    const authMode=document.getElementById('authView')?.dataset.authMode;
    const authBack=document.getElementById(authMode==='confirm'?'signupBackV554':authMode==='signup'?'showLogin':'authBackV403');
    if(visible(authBack)&&!visible(document.getElementById('loading')))return ()=>authBack.click();
    const layers=[...document.querySelectorAll(layerSelector)].filter(visible);
    layers.sort((a,b)=>(parseInt(getComputedStyle(a).zIndex)||0)-(parseInt(getComputedStyle(b).zIndex)||0));
    const top=layers.at(-1);
    if(top){
      const buttons=[...top.querySelectorAll('button')];
      const close=buttons.find(b=>visible(b)&&!b.disabled&&(/close|backBtn|ModalBack|CreateBack/i.test(b.id)||b.getAttribute('aria-label')==='Zavrieť'||b.getAttribute('aria-label')==='Zatvoriť'));
      return close?()=>close.click():null;
    }
    // Root screens do not navigate out of the installed application.
    if(document.getElementById('dogDetail')){
      const back=document.getElementById('socialBackV1');if(visible(back))return ()=>back.click();
      const stats=document.getElementById('statsSection');if(visible(stats))return ()=>switchTab('menu');
    }else if(document.getElementById('appView')&&!document.getElementById('appView').classList.contains('hidden')&&typeof state!=='undefined'&&state.activeTab==='menu')return ()=>switchTab('booking');
    return null;
  }
  // The Android wrapper minimizes only when the cancellable event is left unhandled.
  // Unlike the overview swipe shortcut, system Back dismisses at most one layer.
  function awayOneLayer(event){
    if(event.defaultPrevented)return;
    const loading=visible(document.getElementById('loading'));
    if(loading){event.preventDefault();return;}
    // App-owned native dialogs sit above z-index-sorted page overlays.
    const remember=document.getElementById('rememberLoginDialogV500');
    if(remember?.open){
      event.preventDefault();
      if(typeof remember.requestClose==='function')remember.requestClose();
      else if(remember.dispatchEvent(new Event('cancel',{cancelable:true})))remember.close();
      return;
    }
    if(pilot()){
      const native=pilotDialog();
      if(native&&native.id!=='bookingDockMenuV485'){event.preventDefault();closePilotDialog(native);return;}
    }
    const chat=document.getElementById('supportChatModalV52');
    if(pilot()&&visible(chat)){event.preventDefault();document.getElementById('supportChatCloseV52')?.click();return;}
    const passportVaccine=document.getElementById('passportVaccineDialogV503');
    const proof=passportVaccine?.querySelector('.bellin-proof-viewer[open]');
    if(proof){event.preventDefault();proof.close();return;}
    if(passportVaccine?.open){event.preventDefault();passportVaccine.close();return;}
    const dock=document.getElementById('bookingDockMenuV485');
    const top=dock?.open&&visible(dock)?dock:visibleLayers().at(-1);
    if(top){
      event.preventDefault();
      const close=top===dock?dock.querySelector('.booking-dock-close'):closeButton(top);
      // closeButton also finds the compact calendar's visually hidden close action.
      if(close&&!close.disabled)close.click();
      return;
    }
    const passport= document.getElementById('customerPassportBackV500');
    if(visible(passport)){event.preventDefault();passport.click();return;}
    if(pilot()){
      const selected=document.querySelector('#bookingPickerV37[data-bellin-inline] #bookingSelectionTrayV498:not([hidden]):not([data-bellin-closing])');
      if(visible(selected)){event.preventDefault();return;}
      if(state.activeTab!=='booking'||document.documentElement.dataset.bellaScreen==='reservations'){
        event.preventDefault();
        const overview=document.getElementById('navBooking');
        if(overview)overview.click();else switchTab('booking');
      }
      return;
    }
    const action=backAction();
    if(action){event.preventDefault();action();}
  }
  document.addEventListener('chvo-native-back',awayOneLayer);
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let start=null;
  document.addEventListener('touchstart',e=>{
    start=null;if(e.touches.length!==1)return;
    const t=e.touches[0];if(e.target.closest('input,textarea,select,[contenteditable="true"],canvas,#photoCropModal,#photoActionsModalV89,.vacc-proof-viewer-v104')||(pilot()?ignoredPilotSurface(e.target):e.target.closest('[data-swipe-ignore]'))||e.target.closest('.bellin-proof-viewer > div:first-child'))return;
    if((ios||pilot())&&customerActive()){
      if(t.clientX>24||horizontalSurface(e.target)||e.target.closest('#bookingPickerSubmitV37,#bookingCalendarScrollV498,.taxi-switch-v479'))return;
      const dock=document.getElementById('bookingDockMenuV485');
      if(!visibleLayers().length&&!dock?.open&&!visible(document.getElementById('customerPassportBackV500'))&&!(pilot()&&(pilotDialog()||document.documentElement.dataset.bellaScreen==='reservations'||visible(document.querySelector('#bookingSelectionTrayV498:not([hidden])'))))&&!backAction())return;
      start={x:t.clientX,y:t.clientY,id:t.identifier,time:Date.now(),action:()=>awayOneLayer(new Event('chvo-native-back',{cancelable:true}))};
      return;
    }
    if(customerActive()){if(t.clientX>44&&horizontalSurface(e.target))return;}
    else if(t.clientX>44)return;
    const action=backAction();if(action)start={x:t.clientX,y:t.clientY,id:t.identifier,time:Date.now(),action};
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!start)return;if(e.touches.length!==1){start=null;return}
    const t=e.touches[0],dx=t.clientX-start.x,dy=Math.abs(t.clientY-start.y);
    if(dy>40||dx< -12){start=null;return}
    if(dx>25&&dx>dy*2.2&&e.cancelable)e.preventDefault();
  },{passive:false});
  document.addEventListener('touchend',e=>{
    const s=start;start=null;if(!s||Date.now()-s.time>1000)return;
    const t=[...e.changedTouches].find(t=>t.identifier===s.id);if(!t)return;
    const dx=t.clientX-s.x,dy=Math.abs(t.clientY-s.y);
    if(dx<80||dy>40||dx<dy*2.2)return;
    if(e.cancelable)e.preventDefault();s.action();
  },{passive:false});
  document.addEventListener('touchcancel',()=>{start=null},{passive:true});
})();

