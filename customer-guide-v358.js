/* Optional, account-scoped tour. Demo cards never enter booking state or API payloads. */
(function customerGuideV358(){
  'use strict';
  const $=id=>document.getElementById(id);
  let tour=null,offerTimer=null,epoch=0,writing=null;
  const pending=new Map();
  const account=()=>state.session?.user?.id||'';
  const tr=(sk,en)=>document.documentElement.lang==='en'?en:sk;
  const TOTAL=5;
  const pickerOpen=()=>{const p=$('bookingPickerV37');return !!p&&!p.classList.contains('hidden')&&!p.hasAttribute('data-bellin-inline');};
  const activeSelection=()=>!!document.querySelector('#bookingSelectionTrayV498:not([hidden])');
  const key=id=>'chvo-guide-v358:'+id;
  function saved(id){try{return localStorage.getItem(key(id))}catch(_){return null}}
  function remember(id,result){try{localStorage.setItem(key(id),result)}catch(_){}pending.set(id,result);}
  async function record(result){
    const id=account();if(!id)return;
    remember(id,result);
    if(state.data?.profile){state.data.profile.intro_guide_seen_at=new Date().toISOString();state.data.profile.intro_guide_result=result;}
    if(writing)return;
    writing=(async()=>{
      while(pending.has(id)&&account()===id){
        const value=pending.get(id);
        try{
          await ensureCustomerSessionV357();if(account()!==id)return;
          const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_record_guide_v358',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_result:value})});
          if(!r.ok||await r.json()!==true)return;
          if(pending.get(id)===value)pending.delete(id);
        }catch(_){return;}
      }
    })().finally(()=>{writing=null;});
    return writing;
  }
  function ready(){
    const dogs=state.data?.dogs||[];
    return !!account()&&state.data?.profile?.status==='active'&&dogs.length>0&&window.__customerOnboardingCompleteV75===true&&dogs.every(d=>window.customerDogDetailsCompleteV95?.(d)&&window.customerVaccinationsCompleteV96?.(d));
  }
  function otherModal(){return [...document.querySelectorAll('[role="dialog"]')].some(el=>el.id!=='customerGuideV358'&&!el.classList.contains('hidden')&&getComputedStyle(el).display!=='none');}
  function shell(){
    let root=$('customerGuideV358');if(root)return root;
    root=document.createElement('div');root.id='customerGuideV358';root.className='customer-guide hidden';
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','guideTitleV358');
    root.innerHTML='<div class="guide-spot" aria-hidden="true"></div><section class="guide-card"><div class="guide-top"><span id="guideProgressV358"></span><button id="guideSkipV358" type="button">Preskočiť</button></div><h2 id="guideTitleV358"></h2><p id="guideTextV358"></p><div class="guide-actions"><button id="guideBackV358" class="btn secondary" type="button">Späť</button><button id="guideNextV358" class="btn" type="button">Pokračovať</button></div></section>';
    document.body.append(root);
    $('guideSkipV358').onclick=()=>{if(tour?.release){abort();$('logoutBtn')?.click();}else finish('skipped');};
    $('guideBackV358').onclick=()=>{if(tour?.step>0)void step(tour.step-1);};
    $('guideNextV358').onclick=()=>{if(!tour)return;if(tour.step===-1){if(!tour.release)void record('started');void step(0);}else if(tour.step<TOTAL-1)void step(tour.step+1);else finish('completed');};
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!tour?.release)finish('skipped');}
      if(e.key!=='Tab')return;
      const nodes=[...root.querySelectorAll('button')].filter(b=>!b.hidden&&!b.disabled);
      if(!nodes.length)return;
      if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus();}
    });
    return root;
  }
  function closeGuidePassport(){
    const page=tour?.ownedPassport;if(page&&page.isConnected&&page===$('customerPassportPageV500')&&account()===tour.id)page.querySelector('#customerPassportBackV500')?.click();
    if(tour)tour.ownedPassport=null;
  }
  function navigation(tab){
    closeGuidePassport();window.closeBookingPickerV305?.();switchTab(tab);
  }
  function cleanDemo(){ $('guideDemoReservationV358')?.remove();$('guideDemoGradebookV358')?.remove();$('guidePickerPreviewV360')?.remove();document.querySelectorAll('[data-guide-stashed-v360]').forEach(n=>n.removeAttribute('data-guide-stashed-v360')); }
  function sample(){
    // v428: teach customers to edit in Overview; the booking calendar has no reservation list.
    const markup=window.customerGuidePreviewV360?.(),host=$('designNearest');if(!markup||!host)return null;
    const frame=document.createElement('div');frame.id='guideDemoReservationV358';frame.inert=true;
    frame.innerHTML='<p class="guide-demo-label">'+tr('Ukážka rezervácie','Booking example')+'</p>'
      +'<article class="design-visit-card"><div class="design-nearest-head">'
      +'<strong>📅 '+tr('Plánovaná návšteva','Planned visit')+'</strong><button type="button" class="design-visit-edit">✎ '+tr('Upraviť','Edit')+'</button>'
      +'<span class="design-approved" aria-label="Schválená">✓</span></div>'
      +'<div class="design-visit-entries"><div>🎟️ '+tr('Plánovaný vstup','Planned entry')+'</div></div>'
      +'<button type="button" class="design-friends-button">'+tr('Zobraziť spolužiakov','View classmates')+'</button></article>';
    host.append(frame);return frame;
  }
  function calendarSample(){
    const markup=window.customerGuidePreviewV360?.(),picker=$('bookingPickerV37');if(!markup||!picker)return null;
    picker.querySelector('.booking-picker-card-v37')?.setAttribute('data-guide-stashed-v360','');
    const frame=document.createElement('section');frame.id='guidePickerPreviewV360';frame.className='booking-picker-card-v37 guide-picker-preview-v360';frame.inert=true;
    frame.innerHTML='<div class="booking-picker-days-v37 guide-preview-calendar">'+markup.calendar+'</div><div class="booking-picker-taxi-title-v37">'+tr('Vybraté dni','Selected days')+'</div><div class="booking-picker-taxi-by-day-v91 design-selected-days">'+markup.selected+'</div><button type="button" class="btn full booking-picker-submit-v37">'+tr('Potiahnutím potvrdiť 2 dni','Slide to book 2 days')+'</button>';
    // Capacity and weekday labels come from the shared day renderer; no synthetic booking handlers.
    picker.append(frame);return frame;
  }
  function union(nodes){
    const rects=nodes.filter(Boolean).map(n=>n.getBoundingClientRect()).filter(r=>r.width&&r.height);
    if(!rects.length)return null;
    return {left:Math.min(...rects.map(r=>r.left)),right:Math.max(...rects.map(r=>r.right)),top:Math.min(...rects.map(r=>r.top)),bottom:Math.max(...rects.map(r=>r.bottom))};
  }
  function position(){
    if(!tour)return;
    const root=shell(),spot=root.querySelector('.guide-spot'),card=root.querySelector('.guide-card');
    const width=document.documentElement.clientWidth||innerWidth,height=window.visualViewport?.height||innerHeight;
    const offset=window.visualViewport?.offsetTop||0;root.style.top=offset+'px';root.style.height=height+'px';
    card.style.left=Math.max(10,(width-Math.min(width-20,390))/2)+'px';card.style.width=Math.min(width-20,390)+'px';card.style.maxHeight=Math.max(140,height-28)+'px';
    if(tour.step===-1){spot.hidden=true;root.classList.add('guide-welcome');card.style.top=Math.max(14,(height-card.offsetHeight)/2)+'px';return;}
    root.classList.remove('guide-welcome');
    const preview=$('guidePickerPreviewV360');if(preview)preview.style.setProperty('max-height',Math.max(120,height-card.offsetHeight-32)+'px','important');
    const rect=union(tour.targets||[]);if(!rect){spot.hidden=true;card.style.top='20px';return;}
    spot.hidden=false;
    const top=Math.max(8,Math.min(rect.top-6,height-66)),bottom=Math.max(top+36,Math.min(rect.bottom+6,height-8));
    spot.style.left=Math.max(6,rect.left-6)+'px';spot.style.top=top+'px';spot.style.width=Math.min(width-12,rect.right-rect.left+12)+'px';spot.style.height=(bottom-top)+'px';
    const cardHeight=card.offsetHeight;
    if(bottom+12+cardHeight<=height-10)card.style.top=(bottom+12)+'px';
    else if(top-12-cardHeight>=10)card.style.top=(top-12-cardHeight)+'px';
    else{card.style.top=Math.max(10,height-cardHeight-10)+'px';spot.style.height=Math.max(28,Math.min(bottom-top,height-cardHeight-top-22))+'px';}
  }
  function gradebookSample(){
    const host=$('bellaOverviewGradeV589')||$('bookingDogProfile');if(!host?.parentElement)return null;
    const frame=document.createElement('article');frame.id='guideDemoGradebookV358';frame.className='overview-care-card gradebook-card-v1';frame.inert=true;
    const title=document.createElement('strong');title.textContent=tr('Ukážkový deň v žiackej knižke','Example day in the report card');
    const item=document.createElement('p');item.textContent=tr('Občianska náuka · Včelička za správanie v kolektíve','Civics · Bee for behaviour in the group');
    frame.append(title,item);host.after(frame);return frame;
  }
  async function step(index){
    if(!tour||account()!==tour.id)return abort();
    const current=++epoch;tour.step=index;cleanDemo();shell().classList.toggle('guide-calendar-step',index===1);
    shell().querySelector('.guide-top').append($('guideSkipV358'));
    const titles=[tr('Váš psík a permanentka','Your dog and pass'),tr('Rezervácie','Bookings'),tr('Vaše rezervácie','Your bookings'),tr('Preukaz psíka','Dog record'),tr('Žiacka knižka','Report card')];
    const texts=[
      tr('Na prehľade vidíte psíka, počet využitých vstupov v labkách a dátum Využiť do. Ak máte dvoch psíkov, vyberiete ich pri rezervácii.','See your dog, used visits as paws and the expiry date on Overview. With two dogs, choose who to book.'),
      tr('Vyberte jeden alebo viac dní, prípadne taxi. Rezerváciu potvrďte potiahnutím. Ak už máte schválený termín a kalendár zmizne, otvorte ho cez Pridať rezerváciu.','Choose one or more days and taxi if needed. Slide to confirm. If the calendar is hidden after approval, open it with Add booking.'),
      tr('V karte rezervácie vidíte stav, spolužiakov, možnosť upraviť taxi a zrušiť návštevu.','Your booking card shows its status, classmates, taxi changes and cancellation.'),
      tr('Očkovanie aktualizujete z karty v Prehľade alebo v Preukaze. V Preukaze doplníte prevenciu a veterinára; pri konci platnosti môžete zavolať a zapísať termín.','Update vaccinations from Overview or the dog record. Add prevention and your vet; call and record an appointment when vaccination expiry approaches.'),
      tr('Po návšteve si pozrite, ako sa psíkovi darilo. Toto je len ukážkový deň. Sprievodcu môžete znova otvoriť v Menu.','After a visit, see how your dog did. This is only an example day. Reopen the guide from Menu.')
    ];
    const next=$('guideNextV358');next.disabled=true;
    navigation('booking');
    const addTarget=index===1&&$('bookingOverviewActionV485')?.classList.contains('booking-overview-add')?$('bookingOverviewActionV485'):null;
    if(index===1&&!addTarget&&(state.data?.dogs||[]).every(d=>window.customerVaccinationsCompleteV96?.(d)))window.openBookingPickerV37?.();
    if(index===3&&window.customerBellinBookingPreview?.()===true&&!$('customerPassportPageV500')){
      $('bookingDockDogV485')?.click();tour.ownedPassport=$('customerPassportPageV500');
    }
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(!tour||current!==epoch)return;
    if(index===0)tour.targets=[$('bookingDogProfile')];
    if(index===1)tour.targets=[addTarget||calendarSample()||$('bookingOverviewActionV485')||$('navBookAddV220')];
    if(index===2){const existing=$('designNearest')?.querySelector('.design-visit-card:not(.design-visit-empty)');tour.targets=[existing||sample()];}
    if(index===3)tour.targets=[tour.ownedPassport?.querySelector('.bella-passport-sections')||$('bookingDockDogV485')||$('navDog')||document.querySelector('.bottom-nav')];
    if(index===4)tour.targets=[gradebookSample()||$('navGradebook')||document.querySelector('.bottom-nav')];
    const target=tour.targets.find(Boolean);
    if((index!==1||addTarget)&&index!==3&&target)target.scrollIntoView({block:'start',behavior:'instant'});
    $('guideTitleV358').textContent=titles[index];$('guideTextV358').textContent=texts[index];
    $('guideProgressV358').textContent=(index+1)+tr(' z ',' of ')+TOTAL;$('guideBackV358').hidden=index===0;
    next.textContent=index===TOTAL-1?tr('Dokončiť','Finish'):tr('Pokračovať','Continue');next.disabled=false;position();next.focus({preventScroll:true});
  }  function begin(manual=false,release=null){
    if(tour||!account()||!state.data?.dogs?.length||otherModal())return;
    if(!manual&&!ready())return;if(release&&(release.owner!==account()||typeof release.complete!=="function"||typeof release.done!=="function"))return false;
    const root=shell();tour={id:account(),step:-1,targets:[],tab:state.activeTab,scroll:window.scrollY,focus:document.activeElement,picker:pickerOpen(),release};
    root.classList.remove('hidden','guide-calendar-step');document.documentElement.classList.add('customer-guide-open');
    $('guideProgressV358').textContent='';$('guideTitleV358').textContent=tr('Sprievodca appkou','App guide');$('guideSkipV358').textContent=tr('Preskočiť','Skip');$('guideBackV358').textContent=tr('Späť','Back');
    root.querySelector('.guide-card').append($('guideSkipV358'));
    $('guideTextV358').textContent=tr('V piatich krátkych krokoch vám ukážeme najdôležitejšie funkcie appky. Sprievodcu môžete kedykoľvek preskočiť.','Five short steps show the key app features. You can skip the guide at any time.');
    $('guideBackV358').hidden=true;$('guideNextV358').textContent=tr('Spustiť sprievodcu','Start guide');$('guideNextV358').disabled=false;
    if(release){$('guideTitleV358').textContent=tr('Appka má nový vzhľad','The app has a new look');$('guideTextV358').textContent=tr('V piatich krátkych krokoch vám ukážeme nové funkcie. Potom si prejdete nové podmienky škôlky.','Five short steps show the new features. Then you will review the updated daycare terms.');$('guideSkipV358').textContent=tr('Odhlásiť sa','Sign out');}
    position();$('guideNextV358').focus({preventScroll:true});return true;
  }
  function abort(){
    const previous=tour;closeGuidePassport();tour=null;++epoch;cleanDemo();$('customerGuideV358')?.classList.add('hidden');document.documentElement.classList.remove('customer-guide-open');
    if(previous&&account()===previous.id){window.closeBookingPickerV305?.();switchTab(previous.tab);window.scrollTo(0,previous.scroll);if(previous.picker)window.openBookingPickerV37?.();previous.focus?.isConnected&&previous.focus.focus({preventScroll:true});}
  }
  function finish(result){
    if(!tour)return;
    if(!tour.release){void record(result);abort();return;}
    if(result!=='completed'||tour.saving)return;
    const old=tour,done=old.release.done,next=$('guideNextV358');old.saving=true;next.disabled=true;
    Promise.resolve().then(()=>old.release.complete()).then(ok=>{
      if(tour!==old||account()!==old.id)return;
      if(ok!==true)throw Error('Release receipt not confirmed');abort();done();
    }).catch(()=>{if(tour===old&&account()===old.id){old.saving=false;next.disabled=false;$('guideTextV358').textContent=tr('Potvrdenie sa nepodarilo uložiť. Skúste znova.','Could not save confirmation. Try again.');next.focus({preventScroll:true});}});
  }
  window.customerBeginReleaseGuideV1=release=>begin(true,release);
  function maybeOffer(){
    clearTimeout(offerTimer);
    const id=account(),profile=state.data?.profile;if(!id||!profile||tour)return;
    const release=window.customerReleaseOnboardingConfigV1;if(release&&((profile.release_guide_version===release.version&&profile.release_guide_document_hash===release.hash&&profile.release_guide_completed_at)||window.customerReleaseGuideConfirmedV1?.(id,release.version,release.hash)===true))return;
    if(saved(id)&&!profile.intro_guide_seen_at){void record(saved(id));return;}
    if(profile.intro_guide_eligible!==true||profile.intro_guide_seen_at||saved(id)||!ready())return;
    if(state.activeTab!=='booking'||pickerOpen()||activeSelection()||!$('loading')?.classList.contains('hidden')||otherModal())return;
    begin(false);
  }
  function schedule(){clearTimeout(offerTimer);offerTimer=setTimeout(maybeOffer,350);}
  function mount(){
    const rows=$('menuSettingsGroup')?.querySelector('.customer-menu-rows');if(!rows||$('menuGuideV358'))return;
    const button=document.createElement('button');button.id='menuGuideV358';button.type='button';
    button.innerHTML='<svg aria-hidden="true"><use href="#ci-book"/></svg><span></span><b>›</b>';button.querySelector('span').textContent=tr('Sprievodca appkou','App guide');
    button.onclick=()=>begin(true);rows.insertBefore(button,$('menuLogout'));
  }
  window.customerGuideAbortV358=abort;
  document.addEventListener('customer-onboarding-ready-v358',schedule);
  addCustomerHook('afterBootstrap',()=>{if(tour&&tour.id!==account())abort();mount();schedule();});
  addCustomerHook('afterSwitchTab',()=>{if(!tour)schedule();});
  addCustomerHook('afterRenderDog',()=>{if(tour&&tour.id!==account())abort();});
  window.addEventListener('resize',position);window.visualViewport?.addEventListener('resize',position);
  document.addEventListener('scroll',()=>{if(tour)position();},true);
  mount();
})();
