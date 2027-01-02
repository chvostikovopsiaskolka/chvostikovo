/* V-039: presentation layer over the current customer runtime. */
(() => {
  'use strict';
  if(/Android/i.test(navigator.userAgent))document.documentElement.classList.add('customer-android');
  const byId = id => document.getElementById(id);
  const icon = name => `<svg aria-hidden="true"><use href="#ci-${name}"/></svg>`;
  // Animate only presentation; keep the dock, scroll owner and writes unchanged.
  const sheetMotions=new WeakMap();
  function lightPilotMotion(target){
    return !!target?.animate&&document.documentElement.matches('[data-bella-redesign]:not([data-customer-theme=dark])')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function stopSheetMotion(target){
    const previous=sheetMotions.get(target);
    if(previous){sheetMotions.delete(target);previous.cancel();}
  }
  function animateSheet(target,opening,done){
    const before=sheetMotions.has(target)?getComputedStyle(target):null;
    const frame=before?{opacity:before.opacity,translate:before.translate}:null;
    stopSheetMotion(target);
    if(!lightPilotMotion(target)){done?.();return;}
    const rest={opacity:1,translate:'0px 0px'}, tucked={opacity:0,translate:'0px 28px'};
    const motion=target.animate([frame??(opening?tucked:rest),opening?rest:tucked],
      {duration:opening?330:250,easing:opening?'cubic-bezier(.22,1,.36,1)':'ease-in',fill:'both'});
    sheetMotions.set(target,motion);
    motion.finished.then(()=>{
      if(sheetMotions.get(target)!==motion)return;
      sheetMotions.delete(target);done?.();motion.cancel();
    },()=>{});
  }
  function animatePassportIcon(button,confirmed=false){
    if(!lightPilotMotion(button))return;
    const glyph=button.querySelector('svg');
    if(!glyph)return;
    const path=glyph.querySelector('path'),old=path?.getAttribute('d');
    if(confirmed&&old)path.setAttribute('d','m5 12 4 4L19 6');
    const animate=()=>glyph.animate([{opacity:.18,filter:'blur(3px)',scale:'.92'},{opacity:1,filter:'blur(0px)',scale:'1'}],
      {duration:190,easing:'ease-out'});
    const motion=animate();
    if(confirmed&&old)motion.finished.then(()=>setTimeout(()=>{
      if(!button.isConnected||path.getAttribute('d')!=='m5 12 4 4L19 6')return;
      path.setAttribute('d',old);
      if(lightPilotMotion(button))animate();
    },420),()=>{});
  }
  let modalReturn = null;
  let rosterDate = null;
  let cancellationResolveV326 = null;
  // Feedback stays on the tapped control; never scale or move the dock itself.
  const feedbackTimersV476=new WeakMap();
  document.addEventListener('click',event=>{
    const control=event.target?.closest?.('.bottom-nav button,.bottom-nav a[href],#appView button,#menuTab summary,#menuTab a[href],.booking-picker-v37 button,.design-modal button,#dogDetailsModal button');
    if(!control||control.disabled||control.getAttribute('aria-disabled')==='true'||control.closest('[inert],.hidden')||control.id==='bookingPickerSubmitV37')return;
    if(control.closest('.bottom-nav')){clearTimeout(feedbackTimersV476.get(control));control.classList.add('nav-feedback-v476');feedbackTimersV476.set(control,setTimeout(()=>control.classList.remove('nav-feedback-v476'),420));}
    else {
      const feedback=node=>{if(!node?.isConnected)return;clearTimeout(feedbackTimersV476.get(node));node.classList.add('tap-feedback-v477');feedbackTimersV476.set(node,setTimeout(()=>node.classList.remove('tap-feedback-v477'),360));};
      feedback(control);
      // The calendar re-renders on selection: animate the actual replacement control.
      if(control.matches('.booking-day-v37[data-date]'))requestAnimationFrame(()=>feedback(byId('bookingPickerDaysV37')?.querySelector('[data-date="'+control.dataset.date+'"]')));
    }
    customerHapticV476(8);
  },true);
  function ensureModal() {
    let root = byId('customerDesignModal');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'customerDesignModal'; root.className = 'design-modal hidden';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'customerDesignModalTitle');
    root.innerHTML = '<section class="design-modal-card"><header><div><h2 id="customerDesignModalTitle"></h2><p id="customerDesignModalSubtitle"></p></div><button type="button" class="design-modal-close" aria-label="Zavrieť">×</button></header><div id="customerDesignModalBody"></div></section>';
    root.querySelector('button').addEventListener('click', closeModal);
    root.addEventListener('click', e => { if (e.target === root) closeModal(); });
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      if (e.key !== 'Tab') return;
      const nodes = [...root.querySelectorAll('button,a[href],input,[tabindex="0"]')].filter(n => !n.disabled);
      if (e.shiftKey && document.activeElement === nodes[0]) { e.preventDefault(); nodes.at(-1)?.focus(); }
      else if (!e.shiftKey && document.activeElement === nodes.at(-1)) { e.preventDefault(); nodes[0]?.focus(); }
    });
    document.body.append(root); return root;
  }
  function closeModal() {
    const resolve=cancellationResolveV326;cancellationResolveV326=null;resolve?.(null);
    const modal=byId('customerDesignModal');
    if(modal?.dataset.bellaModal==='classmates')byId('customerDesignModalBody').replaceChildren();
    modal?.classList.add('hidden'); rosterDate = null;
    document.documentElement.classList.remove('design-modal-open');
    if (modalReturn?.isConnected) modalReturn.focus({preventScroll:true});
  }
  function showModal(title, subtitle, female = true, compact = false, bellinType = '') {
    const root = ensureModal(); modalReturn = document.activeElement;
    byId('customerDesignModalBody').classList.remove('design-classmates-v477');
    root.classList.toggle('design-male', !female);
    root.classList.toggle('design-booking-compact-v486',compact);
    if(bellinType)root.dataset.bellaModal=bellinType;else delete root.dataset.bellaModal;
    byId('customerDesignModalTitle').textContent = title;
    byId('customerDesignModalSubtitle').textContent = subtitle;
    root.classList.remove('hidden'); document.documentElement.classList.add('design-modal-open');
    root.querySelector('button').focus({preventScroll:true});
  }
  window.customerChooseCancelReasonV326=row=>new Promise(resolve=>{
    closeModal();
    if(passportDogV500()&&customerManagementClosedV314(row.reservation_date)){resolve('contact');return;}
    const dog=state.data?.dogs?.find(d=>Number(d.id)===Number(row.dog_id));
    showModal('Zrušiť rezerváciu',`${dog?.name||'Psík'} · ${skDay(row.reservation_date)} ${skDate(row.reservation_date)}`,dog?.sex!=='male',true,passportDogV500()?'cancel':'');
    cancellationResolveV326=resolve;
    byId('customerDesignModalBody').innerHTML='<div class="design-cancel-reasons"><button type="button" data-cancel-reason="none">Bez udania dôvodu</button><button type="button" data-cancel-reason="illness">Psík ochorel</button><button type="button" data-cancel-reason="reschedule">Chcem zmeniť termín</button></div>'+(!passportDogV500()&&customerManagementClosedV314(row.reservation_date)?'<p class="design-cancel-deadline">Po uzávierke odošlite žiadosť o zrušenie v správe škôlke.</p>':'');
    if(passportDogV500()){
      const reasons=byId('customerDesignModalBody');
      reasons.querySelector('[data-cancel-reason=illness]').textContent='Môj psík ochorel';
      if(!customerManagementClosedV314(row.reservation_date))reasons.insertAdjacentHTML('beforeend','<p class="bella-reschedule-note">Pri zmene termínu sa pôvodná rezervácia zruší a otvorí sa kalendár.</p>');
    }
    byId('customerDesignModalBody').querySelectorAll('[data-cancel-reason]').forEach(button=>button.addEventListener('click',()=>{cancellationResolveV326=null;closeModal();resolve(button.dataset.cancelReason);}));
  });
  function selectDog(id) {
    if (!state.data?.dogs?.some(d => Number(d.id) === Number(id))) return false;
    if (Number(state.selectedDogId) !== Number(id)) {
      rememberVaccineDraftV287(); clearVaccinationProofStageV104(); state.selectedDogId = Number(id);
      renderDogSelector(); renderPassSummary(); renderDog(); renderUpcoming(); renderDays();
    }
    return true;
  }
  function openVaccineSummary(id) {
    if(selectDog(id))openDogDetails('vaccinations',false,'summary');
  }
  function vaccineRenewalCardV470(){
    const profile=byId('bookingDogProfile');if(!profile)return;
    let root=byId('customerVaccineRenewalV470');
    if(passportDogV500()){root?.remove();return;}
    const today=bratislavaToday(),soon=vaccineDateAddV470(today,7),isEn=window.ChvostikovoLocale?.getLanguage?.()==='en';
    const names=isEn?{rabies:'Rabies',infectious:'Infectious diseases',kennel_cough:'Kennel cough',lepto_l4:'Leptospirosis L4'}:{rabies:'Besnota',infectious:'Infekčné ochorenia',kennel_cough:'Kotercový kašeľ',lepto_l4:'Leptospiróza L4'};
    const rows=(state.data?.vaccinations||[]),items=(state.data?.dogs||[]).map(dog=>{
      const latest=Object.keys(names).map(type=>rows.filter(v=>Number(v.dog_id)===Number(dog.id)&&v.vaccination_type===type&&v.valid_until).sort((a,b)=>String(b.valid_until).localeCompare(String(a.valid_until)))[0]).filter(Boolean);
      const missing=['rabies','infectious','kennel_cough'].some(type=>!latest.some(v=>v.vaccination_type===type))||!vaccinationProofsForDogV104(dog.id).length;
      return {dog,missing,expired:latest.filter(v=>String(v.valid_until)<today),upcoming:latest.filter(v=>String(v.valid_until)>=today&&String(v.valid_until)<=soon)};
    }).filter(x=>x.missing||x.expired.length||x.upcoming.length);
    if(!items.length){root?.remove();return;}
    if(!root){root=document.createElement('section');root.id='customerVaccineRenewalV470';root.className='design-vaccine-renewal-v470';}
    const anchor=byId('designTicket')||byId('customerInboxV363')||profile;
    if(anchor.nextElementSibling!==root)anchor.after(root);
    const key=JSON.stringify([isEn,today,items.map(x=>[x.dog.id,x.dog.name,x.missing,x.expired.map(v=>[v.vaccination_type,v.valid_until]),x.upcoming.map(v=>[v.vaccination_type,v.valid_until])])]);if(root.dataset.presentationKey===key)return;
    const material=root.querySelector(':scope > .lg-v3-material');root.dataset.presentationKey=key;root.replaceChildren();if(material)root.append(material);
    const update=items.some(x=>x.expired.length||x.upcoming.length);
    const block=document.createElement('div');block.className='design-vaccine-renewal-body-v470';
    const heading=document.createElement('h2');heading.textContent=update?(isEn?'Update vaccinations':'Aktualizujte očkovania'):(isEn?'Complete vaccinations':'Doplňte očkovania');block.append(heading);
    for(const {dog,missing,expired,upcoming} of items){
      if(items.length>1){const name=document.createElement('strong');name.className='vacc-renewal-name-v471';name.textContent=dog.name;block.append(name);}
      if(missing){const p=document.createElement('p');p.textContent=isEn?'Complete vaccinations – upload vaccination record photos and enter expiry dates to unlock bookings.':'Doplňte očkovanie – fotky očkovacieho preukazu a dátum platnosti očkovania pre sprístupnenie rezervácií.';block.append(p);}
      for(const [list,label,kind] of [[expired,isEn?'Expired vaccinations:':'Očkovania po platnosti:','expired'],[upcoming,isEn?'Vaccinations nearing expiry:':'Očkovania pred koncom platnosti:','upcoming']]){
        if(!list.length)continue;
        const p=document.createElement('p');p.className='vacc-renewal-'+kind+'-v471';p.append(document.createTextNode(label+' '));const types=document.createElement('strong');types.textContent=list.map(v=>names[v.vaccination_type]).join(', ')+'.';p.append(types);block.append(p);
      }
    }
    const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=update?(isEn?'Update vaccinations':'Aktualizovať očkovanie'):(isEn?'Complete vaccinations':'Doplniť očkovania');
    button.onclick=()=>startVaccineRenewalQueueV470(items.map(x=>Number(x.dog.id)));
    block.append(button);root.append(block);
  }
  window.customerVaccineRenewalRefreshV470=vaccineRenewalCardV470;
  function approvedForDate(date) {
    return futureItems().some(r => r.reservation_date === date && r.status === 'approved' && state.data.dogs.some(d => Number(d.id) === Number(r.dog_id)));
  }
  function pendingClassmateDog(date) {
    const dog=passportDogV500();
    if(!dog||passportScopeV623(state.data)?.passport_classmates_and_name!==true||passportScopeV623(state.data).passport_vaccine_pilot_dog_id!==dog.id)return null;
    return futureItems().some(row=>row.status==='pending'&&row.can_manage===true&&
      row.reservation_date===date&&Number(row.dog_id)===dog.id)?dog:null;
  }
  async function pendingClassmates(date,preview,onRows,onEligibility){
    const dog=pendingClassmateDog(date),snapshot=state.data,owner=bellaAccountV450();
    if(!dog)return;
    const current=()=>state.data===snapshot&&bellaAccountV450()===owner&&pendingClassmateDog(date)?.id===dog.id;
    const request={action:'get_passport_pending_classmates',dog_id:dog.id,date};
    try {
      const result=await api({...request,preview});
      if(!current())return;
      const dogs=Array.isArray(result?.data?.dogs)?result.data.dogs.filter(row=>!snapshot.dogs.some(own=>Number(own.id)===Number(row.dog_id))):[];
      const anonymous=Math.max(0,Number(result?.data?.anonymous_dogs)||0);
      const rows=[...dogs,...Array.from({length:Math.min(anonymous,preview?3:30)},(_,i)=>({
        name:passportCopyV500('Prihlásený spolužiak','Daycare classmate'),anonymous:true,key:'anonymous-'+i,
      }))].slice(0,preview?3:Infinity);
      for(const row of rows)row.loadingPhoto=!!row.has_photo;
      if(onEligibility(rows)===false)return;
      const photos=rows.filter(row=>row.has_photo);
      const queue=photos.values();
      const worker=async()=>{
        for(const row of queue){
          if(!current())return;
          try {
            const image=(await api({...request,photo_dog_id:row.dog_id}))?.data?.image;
            if(current()&&typeof image==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(image)){
              const decoded=new Image();decoded.src=image;
              await decoded.decode();
              if(current()){
                row.photo_url=image;
                row.photo_updated_at='pending-photo-'+row.dog_id;
              }
            }
          }catch{}
          row.loadingPhoto=false;
          if(current())onRows(rows);
        }
      };
      await Promise.all(photos.slice(0,3).map(worker));
      if(current()&&!photos.length)onRows(rows);
    } catch {
      if(current())onRows(null);
    }
  }
  function retainEligibleClassmates(root,rows,keyAttr){
    if(!root)return;
    const wanted=new Map(rows.map(d=>[String(d.dog_id||d.key||d.name),d]));
    for(const node of [...root.children]){
      const row=wanted.get(node.dataset[keyAttr]);
      const old=node.matches('.design-friend-photo')?node:node.querySelector('.design-friend-photo');
      if(!row||(!row.has_photo&&old?.querySelector('img'))||
        (node.querySelector('strong')?.textContent||old?.querySelector('img')?.alt||row.name)!==row.name)node.remove();
    }
  }
  let pendingModalSnapshot=null,pendingModalScope=null;
  function refreshClassmateModal(){
    if(!rosterDate)return;
    if(approvedForDate(rosterDate)){openFriends(rosterDate);return;}
    if(!pendingClassmateDog(rosterDate)){closeModal();return;}
    if(state.data!==pendingModalSnapshot)openPendingClassmates(rosterDate);
  }
  function openPendingClassmates(date,button){
    const dog=pendingClassmateDog(date);
    if(!dog)return;
    const scope=JSON.stringify([bellaAccountV450(),dog.id,date]);
    const refreshing=rosterDate===date&&pendingModalScope===scope&&!button;
    pendingModalSnapshot=state.data;pendingModalScope=scope;
    const generation=++friendOpenGenerationV404;
    if(!refreshing)openFriends(date,[],true);
    if(button)modalReturn=button;
    const current=()=>generation===friendOpenGenerationV404&&rosterDate===date&&
      pendingModalScope===scope&&!approvedForDate(date);
    void pendingClassmates(date,false,rows=>{
      if(!current())return false;
      openFriends(date,rows);
    },rows=>{
      if(!current())return false;
      retainEligibleClassmates(byId('customerDesignModalBody'),rows,'rosterKey');
      openFriends(date,rows);
    });
  }
  let pendingCardObserver=null;
  function observePendingCard(card){
    if(typeof IntersectionObserver!=='function'||typeof IntersectionObserver.prototype?.unobserve!=='function'){
      paintPendingCard(card);return;
    }
    pendingCardObserver ??= new IntersectionObserver(entries=>{
      for(const entry of entries){
        const target=entry.target;
        if(!entry.isIntersecting&&target.isConnected)continue;
        pendingCardObserver.unobserve(target);
        if(target.isConnected&&target.dataset.status==='pending')paintPendingCard(target);
      }
    });
    pendingCardObserver.observe(card);
  }
  function paintPendingCard(card){
    const date=card.dataset.visitDate,request=Symbol();
    card.rosterRequest=request;
    const current=()=>card.isConnected&&card.rosterRequest===request&&card.dataset.visitDate===date&&
      card.dataset.status==='pending'&&card.hasAttribute('data-pending-roster');
    const strip=card.querySelector('.design-friend-strip');
    if(!strip.children.length)strip.setAttribute('aria-busy','true');
    void pendingClassmates(card.dataset.visitDate,true,rows=>{
      if(!current())return false;
      if(!rows?.some(row=>row.loadingPhoto))strip.removeAttribute('aria-busy');
      reconcilePhotos(strip,rows||[]);
    },rows=>{
      if(!current())return false;
      retainEligibleClassmates(strip,rows,'friendKey');
      reconcilePhotos(strip,rows);
    });
  }
  function friends(date) {
    if (!approvedForDate(date)) return [];
    const day = state.data?.availability?.days?.find(d => d.date === date);
    const own = state.data?.dogs || [];
    const visible = (day?.dogs || []).filter(d => !own.some(o => d.dog_id != null ? Number(o.id) === Number(d.dog_id) : String(o.customer_name || o.name).trim() === String(d.name).trim()));
    const ownNotListed = own.filter(o => futureItems().some(r => Number(r.dog_id)===Number(o.id) && r.reservation_date===date && r.status==='approved') && !(day?.dogs || []).some(d => d.dog_id != null ? Number(d.dog_id)===Number(o.id) : d.name===(o.customer_name||o.name))).length;
    const anonymous = Math.max(0, Number(day?.anonymous_dogs || 0) - ownNotListed);
    visible.sort((a,b)=>Number(!!b.photo_url)-Number(!!a.photo_url));
    return [...visible, ...Array.from({length:anonymous},(_,i) => ({name:'Prihlásený škôlkar',anonymous:true,key:'anonymous-'+i}))];
  }
  // Same compact paw-print symbol as the admin dog list; the icon is decorative.
  function appendBellinPhotoPaws(host) {
    const mark=document.createElement('span');
    mark.className='bellin-photo-fallback-mark';mark.setAttribute('aria-hidden','true');
    mark.textContent='🐾';host.append(mark);return mark;
  }
  function photoNode(dog, className) {
    const el = document.createElement('span'); el.className = className + (dog.sex==='male'?' male':dog.sex==='female'?' female':'');
    el.dataset.friendKey = String(dog.dog_id || dog.key || dog.name);
    const bellin=document.documentElement.hasAttribute('data-bella-redesign');
    const paws=()=>{if(!bellin||el.querySelector('.bellin-photo-fallback-mark'))return;
      el.dataset.bellinPaws='';appendBellinPhotoPaws(el);};
    // Keep one stable frame while a permitted image loads; clear only the fallback when decoded.
    if(dog.loadingPhoto){el.dataset.loadingPhoto='';el.dataset.photoVersion='loading';paws();return el;}
    if (!dog.anonymous && !dog.photo_url) el.dataset.namedFallback='true';
    if (dog.photo_url) {
      const img = document.createElement('img');
      img.alt = dog.name || 'Psík'; img.decoding='async'; img.loading='eager'; img.fetchPriority=passportDogV500()?'auto':'low';
      const reveal = async () => {
        try { if (typeof img.decode === 'function') await img.decode(); } catch (_) {}
        if(el.contains(img)&&img.naturalWidth>0){
          el.classList.add('design-photo-ready-v404');
          el.querySelector('.bellin-photo-fallback-mark')?.remove();delete el.dataset.bellinPaws;
        }
      };
      img.addEventListener('load', () => { void reveal(); }, {once:true});
      img.addEventListener('error', () => {
        if(!el.contains(img))return;
        el.classList.add('design-photo-failed-v404');
        if(!dog.anonymous)el.dataset.namedFallback='true';
        if(bellin){img.remove();paws();}
      }, {once:true});
      el.append(img);paws();img.src = dog.photo_url;
      if (img.complete && img.naturalWidth > 0) void reveal();
    } else if(bellin)paws();
    else el.innerHTML = icon('paw');
    el.dataset.photoVersion = String(dog.photo_updated_at || dog.photo_path || dog.photo_url?.split('?')[0] || '');
    return el;
  }
  // Approved overview photos belong to one current, authorized presentation.
  // Never retain an image when the server omits its URL, roster, or authority.
  function approvedRosterScopeV628(date,rows,pilot){
    const session=state.session,dog=selectedDog();
    if(!pilot||!session?.user?.id||!session.access_token||customerSessionNeedsRefreshV357()||state.data?.profile?.status!=='active'||!dog||!approvedForDate(date))return null;
    const owned=new Set((state.data?.dogs||[]).map(d=>Number(d.id)));
    const reservations=futureItems().filter(r=>r.reservation_date===date&&r.status==='approved'&&owned.has(Number(r.dog_id))).map(r=>[r.id,Number(r.dog_id)]).sort((a,b)=>a[1]-b[1]||Number(a[0])-Number(b[0]));
    if(!reservations.length||reservations.some(r=>!r[0]))return null;
    const identities=rows.map(d=>[String(d.dog_id||d.key||d.name),d.name||'',d.sex||'',!!d.anonymous,!!d.loadingPhoto,!!d.photo_url,d.photo_updated_at||'',d.photo_path||'',d.photo_url?.split('?')[0]||'']);
    return {session,owner:session.user.id,token:session.access_token,dog:Number(dog.id),date,key:JSON.stringify([reservations,identities])};
  }
  function sameApprovedRosterV628(a,b){
    return !!a&&!!b&&a.session===b.session&&a.owner===b.owner&&a.token===b.token&&a.dog===b.dog&&a.date===b.date&&a.key===b.key;
  }
  function reconcilePhotos(root, dogs,strictApproved=false) {
    const wanted = new Set(dogs.map(d => String(d.dog_id || d.key || d.name)));
    [...root.children].forEach(n => { if (!wanted.has(n.dataset.friendKey)) n.remove(); });
    dogs.forEach((dog,i) => {
      const key=String(dog.dog_id || dog.key || dog.name),version=String(dog.photo_updated_at || dog.photo_path || dog.photo_url?.split('?')[0] || '');
      let node=[...root.children].find(n=>n.dataset.friendKey===key);
      if (!node || (strictApproved&&!!node.querySelector('img')&&!dog.photo_url) || (dog.loadingPhoto&&node.dataset.namedFallback) || (!dog.loadingPhoto&&node.dataset.photoVersion!==version) || (dog.has_photo&&dog.photo_url&&node.querySelector('img')?.getAttribute('src')!==dog.photo_url&&!(strictApproved&&node.classList.contains('design-photo-ready-v404')&&node.querySelector('img')?.getAttribute('src')?.split('?')[0]===dog.photo_url.split('?')[0]))) { const next=photoNode(dog,'design-friend-photo'); if(node)node.replaceWith(next); node=next; }
      if(root.children[i]!==node)root.insertBefore(node,root.children[i]||null);
    });
    if(root.closest('[data-bella-card]'))watchBellinRail(root);
  }
  let friendOpenGenerationV404=0;
  async function openFriendsPreparedV404(date,button) {
    if(!approvedForDate(date)){openPendingClassmates(date,button);return;}
    if(passportDogV500()){openFriends(date);if(button)modalReturn=button;return;}
    const generation=++friendOpenGenerationV404,owner=state.session?.user?.id;
    const urls=[...new Set(friends(date).map(d=>d.photo_url).filter(Boolean))].slice(0,12);
    if(!urls.length){openFriends(date);if(passportDogV500()&&button)modalReturn=button;return;}
    const original=button?.innerHTML;
    if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Načítavam fotografie…';}
    try{
      await Promise.race([
        Promise.allSettled(urls.map(url=>new Promise(resolve=>{
          const img=new Image();let finished=false;
          const done=async(ok)=>{if(finished)return;finished=true;clearTimeout(timer);
            if(ok&&typeof img.decode==='function')try{await img.decode()}catch(_){}
            resolve();
          };
          const timer=setTimeout(()=>{void done(false)},3200);
          img.onload=()=>{void done(true)};img.onerror=()=>{void done(false)};img.src=url;
          if(img.complete&&img.naturalWidth>0)void done(true);
        }))),
        new Promise(resolve=>setTimeout(resolve,3400))
      ]);
      if(generation===friendOpenGenerationV404&&state.session?.user?.id===owner&&approvedForDate(date)){
        openFriends(date);if(passportDogV500()&&button)modalReturn=button;
      }
    }finally{
      if(button?.isConnected){button.disabled=false;button.removeAttribute('aria-busy');button.innerHTML=original;}
    }
  }
  // Decorative hooks have no relationship to a dog's identity or equipment.
  function cloakroomRail(group){
    const rail=document.createElementNS('http://www.w3.org/2000/svg','svg');
    rail.setAttribute('class','classmate-rail');
    rail.setAttribute('viewBox','0 0 360 78');
    rail.setAttribute('aria-hidden','true');
    const straps=['#bd7555','#6493a5','#aa7192','#7c9864','#d39842'];
    rail.innerHTML='<rect x="7" y="1" width="346" height="10" rx="5" fill="#aa7752"/><path d="M12 3H348" stroke="#e6bb8a" stroke-width="3" stroke-linecap="round"/>'+
      straps.map((_,i)=>{
        const k=(i+group*2)%5,drop=[39,24,46,34,41][k],reel=k===1||k===3;
        return `<g transform="translate(${36+i*72} 7)" stroke-linecap="round" fill="none">
          <circle r="4" fill="#695148"/><path d="M-1 0v5" stroke="#e0c3a2" stroke-width="4"/>
          <g stroke="${straps[k]}" stroke-width="4">
          ${reel?'<path d="M0 4c-15 0-13 18 2 17S16 4 0 4Z"/><circle cx="7" cy="19" r="8" fill="currentColor" style="color:'+straps[k]+'"/><path d="M7 25Q8 31 0 '+(drop+9)+'" stroke-width="2"/>':
            '<path d="M0 4C-14 3-7 27 0 22S10 4 0 4M0 22Q5 34 0 '+(drop+9)+'"/>'}
          </g><path d="M-4 5Q0 1 4 5" stroke="#fff" opacity=".55" stroke-width="1.5"/>
          <g transform="translate(0 ${drop+9})" stroke="#8c959f" stroke-width="2"><path d="M0 0v4m-2-2h4M0 4c5 0 3 9-1 9S-3 5 0 4Z"/><path d="M2 6l-1 4" stroke="#eef3f6" stroke-width="1.2"/></g></g>`;
      }).join('');
    return rail;
  }
  function openFriends(date,pendingRows,loading=false) {
    if (!approvedForDate(date) && !pendingClassmateDog(date)) return;
    const pilot=!!passportDogV500(),tr=passportCopyV500;
    const updating=rosterDate===date&&!byId('customerDesignModal')?.classList.contains('hidden');
    if(!updating)showModal(pilot?tr('Spolužiaci v škôlke','Daycare classmates'):'Spolužiaci v škôlke',
      skDay(date)+' '+skDate(date),selectedDog()?.sex!=='male',false,pilot?'classmates':'');
    rosterDate=date;
    if(pilot)byId('customerDesignModal').querySelector('.design-modal-close').setAttribute('aria-label',tr('Zavrieť','Close'));
    const body=byId('customerDesignModalBody'); if(!updating)body.replaceChildren();body.classList.add('design-classmates-v477');
    const available=pendingRows===undefined?friends(date):pendingRows;
    const rows=pilot&&Array.isArray(available)?available.slice(0,15):available;
    if(!rows?.length){
      const message=document.createElement('p');message.setAttribute('role','status');
      if(loading){
        message.className='bellin-roster-loading';message.setAttribute('aria-busy','true');
      }
      message.textContent=loading?'':
        rows===null?tr('Spolužiaci teraz nie sú k dispozícii.','Classmates are unavailable right now.'):
        pilot?tr('Zatiaľ tu nie sú ďalší spolužiaci.','No other classmates yet.'):'Zatiaľ tu nie sú ďalší spolužiaci.';
      body.replaceChildren(message);return;
    }
    body.querySelector('p')?.remove();
    const wanted=new Set(rows.map(d=>String(d.dog_id||d.key||d.name)));
    [...body.children].forEach(row=>{if(!wanted.has(row.dataset.rosterKey))row.remove();});
    rows.forEach((d,i)=>{const key=String(d.dog_id||d.key||d.name);let row=[...body.children].find(row=>row.dataset.rosterKey===key);if(!row){row=document.createElement('div');row.className='design-roster-row';row.dataset.rosterKey=key;row.append(photoNode(d,'design-friend-photo'),document.createElement('strong'));}else{const version=String(d.photo_updated_at||d.photo_path||d.photo_url?.split('?')[0]||'');const oldPhoto=row.querySelector('.design-friend-photo');if((d.loadingPhoto&&oldPhoto?.dataset.namedFallback)||(!d.loadingPhoto&&oldPhoto?.dataset.photoVersion!==version)||(d.has_photo&&d.photo_url&&oldPhoto?.querySelector('img')?.getAttribute('src')!==d.photo_url))oldPhoto?.replaceWith(photoNode(d,'design-friend-photo'));}const frame=row.querySelector('.design-friend-photo');if(pilot&&frame){frame.classList.remove('male','female');row.dataset.rosterSex=!d.anonymous&&['male','female'].includes(d.sex)?d.sex:'neutral';}row.dataset.anonymous=String(!!d.anonymous);row.querySelector('strong').textContent=d.name||'Prihlásený škôlkar';if(body.children[i]!==row)body.insertBefore(row,body.children[i]||null);});
    // Decorative rails are intentionally deferred; render only authorized roster rows.
  }
  // Calendar days in Bratislava; inclusive validity, independent of visits and DST.
  function passValidityV452(source){
    if(!overviewEnabledV457())return null;
    const day=value=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return NaN;
      const date=new Date(value+'T00:00:00Z');
      return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date.getTime()/86400000:NaN;
    };
    const start=day(source.dataset.validityStartV452),end=day(source.dataset.validityEndV452),today=day(bratislavaToday());
    if(![start,end,today].every(Number.isFinite)||end<start||end<today)return null;
    const total=end-start+1,remaining=Math.min(total,Math.max(0,end-today+1));
    const elapsedPercent=end===start?(today>=start?100:0):Math.max(0,Math.min(100,(today-start)/(end-start)*100));
    return {remaining,elapsedPercent,level:remaining<=3?'red':remaining/total<.25?'yellow':'green'};
  }
  // One fixed-size pair; CSS alternates without timers or network work.
  function validityCycleV503(date,remaining,prefix=''){
    const dateLabel=prefix&&date.startsWith(prefix)
      ?`<span class="design-validity-prefix">${esc(prefix.trimEnd())}</span> ${esc(date.slice(prefix.length))}`:esc(date);
    return `<span class="validity-cycle-v503"><span class="validity-date-v503">${dateLabel}</span><span class="validity-left-v503">${esc(remaining)}</span></span>`;
  }
  function remainingDaysV503(days,isEn){
    return isEn?`${days} ${days===1?'day':'days'} remaining`:(passportDogV500()&&days>=2&&days<=4?'Zostávajú ':'Zostáva ')+days+' '+vaccinationDaysWordV96(days);
  }
  function ticket() {
    const source=byId('passSummary'),dog=selectedDog(); if(!source||!dog)return;
    let root=byId('designTicket');
    const originalTitle=source.querySelector('span')?.textContent||'Vstup',counts=source.querySelector('strong')?.textContent||'';
    if(counts==='Jednorazový'||counts==='Single visit'||(passportDogV500()&&activePassFor(dog.id)?.status!=='active')){root?.remove();return;}
    if(!root){root=document.createElement('section');root.id='designTicket';root.className='design-ticket';root.setAttribute('aria-label','Permanentka a vstupy');(byId('customerInboxV363')||byId('bookingDogProfile')).after(root);}
    root.classList.toggle('male',dog.sex==='male');
    root.classList.toggle('design-ticket-single',counts==='Jednorazový');
    const isEn=window.ChvostikovoLocale?.getLanguage?.()==='en';
    // Source is translated live (0 z 10 → 0 of 10); neither locale may erase pass paws.
    const match=counts.match(/(\d+)\s+(?:z|of)\s+(\d+)/i),small=[...source.querySelectorAll('small')].map(x=>x.textContent).filter(s=>s!=='Použité vstupy'&&s!=='Visits used').join(' · ');
    const passportProfile=byId('bookingDogProfile');
    const embed=!!(match&&passportDogV500()?.id===dog.id&&passportProfile&&document.documentElement.dataset.bellaScreen!=='reservations');
    root.classList.toggle('passport-embedded-pass',embed);
    const compactPass=embed&&Number(match[2])===20;
    root.toggleAttribute('data-bellin-compact-pass',compactPass);
    if(embed){
      const actions=passportProfile.querySelector(':scope > #bellaOverviewActions');
      if(root.parentElement!==passportProfile||(actions&&root.nextElementSibling!==actions))passportProfile.insertBefore(root,actions);
    }
    if(!embed&&root.parentElement===passportProfile)(byId('customerInboxV363')||passportProfile).after(root);
    const validity=small.replace(/(\d{2})\.(\d{2})\.(\d{4})/g,(_,d,m,y)=>`${d}. ${m}. ${y.slice(-2)}`).replace(/(\d{4})/g,y=>y.slice(-2));
    const date=small.match(/(?:Platí do|Valid until|\bdo)\s+(.*)/i)?.[1];
    const badge=date?(isEn?'Use by ':overviewEnabledV457()?'Využite do ':'Využiť do ')+date:validity.replace(/^(?:Platnosť |Validity )/,'');
    const compactV459=overviewEnabledV457()&&!bellaEnabledV450();
    const usage=match?(isEn?`Used <strong>${Number(match[1])} of ${Number(match[2])} visits</strong>`:`Použité <strong>${Number(match[1])} z ${Number(match[2])} vstupov</strong>`):'';
    root.setAttribute('aria-label',isEn?'Pass and visits':'Permanentka a vstupy');
    const progress=match&&date?(passValidityV452(source)||(source.dataset.validityPendingV635==='true'?{pending:true,elapsedPercent:0,level:'pending'}:null)):null;
    root.classList.toggle('design-pass-validity-v452',!!progress);
    if(progress)root.dataset.validityLevel=progress.level;else delete root.dataset.validityLevel;
    root.classList.toggle('design-pass-stack-v459',compactV459);
    const validityPrefix=embed&&date?(isEn?'Use by ':'Využite do '):'';
    const exactDate=validityPrefix?validityPrefix+date.replace(/\s+/g,''):badge;
    const presentationKey=JSON.stringify([originalTitle,counts,small,dog.sex,isEn,progress,compactV459,embed,exactDate]);
    if(root.dataset.presentationKey===presentationKey)return;
    root.dataset.presentationKey=presentationKey;
    const material=root.querySelector(':scope > .lg-v3-material');
    root.innerHTML=`<div class="design-ticket-head"><h2 aria-label="${esc(originalTitle)}">${icon("ticket")}<span>${esc(originalTitle)}</span></h2></div><div class="design-ticket-usage${compactPass?' design-sr-only':''}">${match?`<p>${usage}</p>`:`<p class="design-single-entry"><strong>${esc(counts==='Jednorazový'?'Jednorazový vstup':counts)}</strong></p>`}${badge?`<span class="design-validity" title="${esc(small)}">${progress&&!progress.pending?validityCycleV503(exactDate,remainingDaysV503(progress.remaining,isEn),validityPrefix):esc(exactDate)}</span>`:''}</div>${match?`<div class="design-paws" aria-hidden="true">${Array.from({length:Number(match[2])},(_,i)=>`<span class="${i<Number(match[1])?'used':''}">${icon(passportDogV500()?'bellin-pass-paw':'pass-paw')}</span>`).join('')}</div>`:''}`;
    if(progress){
      const meter=document.createElement('div');meter.className='design-pass-meter-v452';meter.setAttribute('role','progressbar');meter.setAttribute('aria-label',isEn?'Pass validity elapsed':'Uplynutá platnosť permanentky');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');meter.setAttribute('aria-valuenow',String(Math.round(progress.elapsedPercent)));meter.setAttribute('aria-valuetext',progress.pending?(isEn?'Validity starts with the first visit':'Platnosť začne prvým využitím'):(isEn?`${progress.remaining} days remaining, including today`:`Zostávajúce dni vrátane dneška: ${progress.remaining}`));if(progress.pending)meter.dataset.pendingValidity='true';
      const fill=document.createElement('span');fill.style.width=progress.elapsedPercent+'%';meter.dataset.complete=String(progress.elapsedPercent===100);meter.append(fill);root.querySelector('.design-paws')?.before(meter);
    }
    if(compactV459){
      const head=root.querySelector('.design-ticket-head'),paws=root.querySelector('.design-paws'),usageRow=root.querySelector('.design-ticket-usage'),meter=root.querySelector('.design-pass-meter-v452'),badge=root.querySelector('.design-validity');
      head.after(usageRow);
      if(paws)usageRow.after(paws);
      if(meter)(paws||usageRow).after(meter);
      if(embed){
        if(badge)head.after(badge);
        if(meter)(badge||head).after(meter);
        if(paws)(meter||badge||head).after(paws);
        (paws||meter||badge||head).after(usageRow);
      }else if(badge)(meter||paws||usageRow).after(badge);
    }
    if(material)root.prepend(material);
    if(embed&&progress&&!progress.pending)decorateBellinCutout(root,progress.level==='red'?'expired':progress.level==='yellow'?'soon':'valid');
    else{delete root.dataset.bellinCutout;delete root.dataset.bellinSide;}
  }
  // A locale switch doesn't change the account data; repaint just its pass presentation.
  window.customerDesignRefreshLocaleV420=()=>{if(state.data){ticket();vaccineRenewalCardV470();const gradebook=byId('navGradebook');if(gradebook&&!gradebook.hidden)paintGradebookDockLabel(gradebook);if(byId('dogDetailsModal')?.dataset.mode==='vaccinations')updateVaccinationStatusesV96();/* Only repaint the existing single-visit card. Its binding already includes the current locale and exact pilot scope. */if(byId('bellaOverviewSingleV589'))overviewSingleV589(passportDogV500());if(byId('bellaOverviewVisitsV610'))overviewVisitsV610(passportDogV500());}};
  // Presentation only; booking eligibility and capacity enforcement remain server-owned.
  function calendarCapacityLevelV439(day){
    return day.bookings_open===false?'closed':Number(day.available)<=0?'full':Number(day.occupied)>=6?'limited':'free';
  }
  function overviewGuidanceV442(root){
    if(passportDogV500()&&root.dataset.date==='empty'&&!root.hasAttribute('data-bellin-archive')){
      root.querySelector('.design-booking-guidance-v442')?.remove();return;
    }
    const model=window.customerOverviewBookingGuidanceV442?.();if(!model)return;
    const host=root.querySelector('.design-visit-empty')||root;
    let block=root.querySelector('.design-booking-guidance-v442');
    if(!block){block=document.createElement('div');block.className='design-booking-guidance-v442';block.innerHTML='<div id="designReservationNotice" class="design-empty-reminder"></div><div id="designWeekDeadline"><strong>Nestihli ste rezervovať miesto do nedele?</strong><span>Kliknite na Rezervovať miesto, vyberte deň, odošlite žiadosť a počkajte na schválenie v prípade voľného miesta.</span></div>';}
    if(block.parentElement!==host){const anchor=host.querySelector(':scope > .design-empty-heading,:scope > .design-visits-title');if(anchor)anchor.after(block);else host.prepend(block);}
    const next=block.querySelector('#designReservationNotice'),missed=block.querySelector('#designWeekDeadline');
    if(next.dataset.noticeText!==model.next.text){next.textContent=model.next.text;next.dataset.noticeText=model.next.text;}next.dataset.deadline=model.next.deadline;
    next.dataset.weekFrom=model.next.from;next.dataset.weekTo=model.next.to;next.hidden=!!model.next.hidden;
    missed.dataset.weekFrom=model.from;missed.dataset.weekTo=model.to;missed.hidden=!model.missed||!!passportDogV500();
    let dogLabel=block.querySelector('.design-guidance-dog-v477');
    if(model.dogName){if(!dogLabel){dogLabel=document.createElement('small');dogLabel.className='design-guidance-dog-v477';block.prepend(dogLabel);}dogLabel.textContent=model.dogName;}else dogLabel?.remove();
    block.hidden=next.hidden&&missed.hidden;
  }
  // v450: visual-only, fail-closed account pilot. No account email or raw UUID in the bundle.
  const BELLA_PILOT_ACCOUNT_SHA256_V450='288c196a3d8f47da8e96737e2c1753be2db7b1864c406c95e312c7687e0dcd66';
  // Retain the former pilot identity for rollback. No assistant account is assigned yet.
  const BELLA_ASSISTANT_ACCOUNT_SHA256_V457='';
  let bellaCheckedV450='',bellaAllowedV450='',bellaAssistantAllowedV457=false,bellaPassportAllowedV500=false,bellaEpochV450=0,bellaSizeObserverV453=null,bellaSizeFrameV477=0;
  const bellaAccountV450=()=>String(state.session?.user?.id||'');
  const bellaReadyV450=()=>!!bellaAccountV450()&&!!state.session?.access_token&&state.data?.profile?.status==='active'&&!!state.data?.dogs?.length;
  // v462: approved public presentation; the assistant remains separately hash-gated.
  const OVERVIEW_PUBLIC_V462=true;
  const overviewEnabledV457=()=>bellaReadyV450()&&(OVERVIEW_PUBLIC_V462||bellaAllowedV450===bellaAccountV450());
  const bellaEnabledV450=()=>bellaReadyV450()&&bellaAllowedV450===bellaAccountV450()&&bellaAssistantAllowedV457;
  window.customerOverviewPilotEnabledV457=overviewEnabledV457;
  window.customerBellaPilotEnabledV453=bellaEnabledV450;
  // Local edge elasticity shares one handler across PWA content regions.
  // Never translate the scroll owner, profile or dock; native bundles stay separate.
  function installOverviewRubberV468(scroll,documentScroll=false){
    const root=document.documentElement;
    scroll.classList.add('rubber-content-v477');
    if(scroll.__rubberCleanupV468){scroll.__rubberRefreshV469?.();return;}
    const motionQuery='(prefers-reduced-motion: reduce)';
    const motion=matchMedia(motionQuery),portrait=matchMedia('(min-height:541px)');
    // WebKit can deliver the change notification after a new gesture begins.
    // Read the current preference when deciding whether to own that gesture.
    const reducedMotionNow=()=>matchMedia(motionQuery).matches;
    let gesture=null,offset=0,timer=0,sizeFrame=0;
    const range=()=>{const owner=documentScroll?document.scrollingElement:scroll;return {top:owner.scrollTop,max:Math.max(0,owner.scrollHeight-owner.clientHeight)};};
    // Decide touch ownership before Safari starts a gesture, not after its first move.
    function refreshShort(){
      if(gesture||offset||scroll.classList.contains('rubber-return-v468'))return;
      const short=active()&&!reducedMotionNow()&&range().max<=1;
      if(scroll.classList.contains('rubber-short-v469')!==short)scroll.classList.toggle('rubber-short-v469',short);
    }
    const active=()=>scroll.isConnected&&root.classList.contains('customer-design')&&(documentScroll||root.classList.contains('overview-pilot-active-v457'))&&portrait.matches&&!document.hidden&&!scroll.closest('.hidden,[inert]')&&!root.matches('.design-modal-open,.design-reservations-open,.support-chat-open-v52,.dog-details-open')&&!document.querySelector('.bottom-nav[inert]')&&(window.visualViewport?.scale||1)<=1.01;
    function clear(){
      clearTimeout(timer);gesture=null;offset=0;
      const classes=['rubber-drag-v468','rubber-return-v468','rubber-feedback-v477'].filter(name=>scroll.classList.contains(name));
      if(classes.length)scroll.classList.remove(...classes);
      scroll.style.removeProperty('--overview-rubber-y-v468');refreshShort();
    }
    function finish(spring=true){
      gesture=null;if(!offset||!spring||!active()){clear();return;}
      offset=0;scroll.classList.remove('rubber-drag-v468');scroll.classList.add('rubber-return-v468');
      scroll.style.setProperty('--overview-rubber-y-v468','0px');
      clearTimeout(timer);timer=setTimeout(clear,280);
    }
    function start(event){
      if(!active()||event.touches.length!==1||event.target.closest('input,textarea,select,[contenteditable=true],[role=slider]')){clear();return;}
      clear();const t=event.touches[0],{top,max}=range();
      gesture={id:t.identifier,x:t.clientX,y:t.clientY,top:top<=1,bottom:top>=max-1,short:max<=1,dir:0};
    }
    function move(event){
      if(!gesture)return;
      if(!active()||event.touches.length!==1){finish(false);return;}
      const t=event.touches[0];if(t.identifier!==gesture.id){finish(false);return;}
      const dx=t.clientX-gesture.x,dy=t.clientY-gesture.y;
      if(!gesture.dir){
        if(Math.max(Math.abs(dx),Math.abs(dy))<2)return;
        if(Math.abs(dx)>=Math.abs(dy)||!(dy>0&&gesture.top||dy<0&&gesture.bottom)){gesture=null;return;}
        gesture.dir=Math.sign(dy);
      }
      if(reducedMotionNow()){scroll.classList.add('rubber-feedback-v477');return;}
      // A short scrollport owns vertical feedback via touch-action:pan-x; WebKit
      // can deliver a non-cancelable move even though it has no vertical range.
      // Do not discard that gesture. Long-content native scroll remains guarded.
      if(!event.cancelable&&!gesture.short){finish(false);return;}
      if(event.cancelable)event.preventDefault();
      const distance=Math.max(0,dy*gesture.dir-2);
      offset=gesture.dir*36*distance/(distance+45);
      scroll.classList.add('rubber-drag-v468');
      scroll.style.setProperty('--overview-rubber-y-v468',offset.toFixed(2)+'px');
    }
    const end=()=>finish(true),cancel=()=>finish(false),guard=()=>{if(!active())cancel();else refreshShort();};
    scroll.addEventListener('touchstart',start,{passive:true});
    scroll.addEventListener('touchmove',move,{passive:false});
    scroll.addEventListener('touchend',end,{passive:true});
    scroll.addEventListener('touchcancel',cancel,{passive:true});
    document.addEventListener('visibilitychange',guard);
    motion.addEventListener?.('change',guard);portrait.addEventListener?.('change',guard);
    const observer=new MutationObserver(guard);
    // Resize delivery may be shared by multiple PWA sections and Bella.
    // Apply presentation classes after delivery, never during observer layout.
    const sizes=new ResizeObserver(()=>{
      if(!sizeFrame)sizeFrame=requestAnimationFrame(()=>{sizeFrame=0;refreshShort();});
    });
    function watchChildren(){sizes.disconnect();sizes.observe(scroll);for(const child of scroll.children)sizes.observe(child);refreshShort();}
    const children=new MutationObserver(watchChildren);children.observe(scroll,{childList:true});
    scroll.__rubberRefreshV469=refreshShort;watchChildren();
    observer.observe(root,{attributes:true,attributeFilter:['class']});
    observer.observe(byId('bookingTab'),{attributes:true,attributeFilter:['class','inert','hidden']});
    if(documentScroll)observer.observe(scroll,{attributes:true,attributeFilter:['class','inert','hidden']});
    const nav=document.querySelector('.bottom-nav');if(nav)observer.observe(nav,{attributes:true,attributeFilter:['inert','hidden']});
    scroll.__rubberCleanupV468=()=>{
      cancel();observer.disconnect();sizes.disconnect();children.disconnect();
      if(sizeFrame)cancelAnimationFrame(sizeFrame);sizeFrame=0;
      scroll.classList.remove('rubber-short-v469');delete scroll.__rubberRefreshV469;
      scroll.removeEventListener('touchstart',start);scroll.removeEventListener('touchmove',move);
      scroll.removeEventListener('touchend',end);scroll.removeEventListener('touchcancel',cancel);
      document.removeEventListener('visibilitychange',guard);
      motion.removeEventListener?.('change',guard);portrait.removeEventListener?.('change',guard);
      delete scroll.__rubberCleanupV468;
    };
  }
  function bellaMiddleV454(){
    const overview=byId('bookingTab'),profile=byId('bookingDogProfile');if(!overview||!profile||!overviewEnabledV457())return;
    let scroll=byId('bellaOverviewScrollV454'),created=false;
    if(!scroll){scroll=document.createElement('div');scroll.id='bellaOverviewScrollV454';scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Prehľad');scroll.tabIndex=0;profile.after(scroll);created=true;}
    const bellinHome=!!passportDogV500()&&document.documentElement.dataset.bellaScreen!=='reservations';
    let previous=bellinHome?scroll.querySelector('#bellaOverviewVisitsV610')||scroll.querySelector('#customerNoticeOverviewV376')||scroll.querySelector('#bookingPickerV37'):byId('customerWinterLights-overview');
    if(previous?.parentElement!==scroll)previous=bellinHome&&byId('customerNoticeOverviewV376')?.parentElement===scroll?byId('customerNoticeOverviewV376'):null;
    for(const id of ['customerInboxV363','designTicket','customerVaccineRenewalV470','designNearest','customerNoticeOverviewV376','customerPollMenuV432','notificationList']){
      const node=byId(id);if(!node)continue;
      if(bellinHome&&['designNearest','customerNoticeOverviewV376'].includes(id))continue;
      if(id==='designTicket'&&node.parentElement===profile&&profile.hasAttribute('data-passport-overview'))continue;
      const target=previous?previous.nextElementSibling:scroll.firstElementChild;
      if(node!==target)scroll.insertBefore(node,target);previous=node;
    }
    if(created){window.customerPollRefreshLayoutV454?.();if(bellinHome)window.customerRefreshNoticeOverviewV376?.();}
    if(bellinHome)scroll.__rubberCleanupV468?.();else installOverviewRubberV468(scroll);
    return scroll;
  }
  function restoreBellaMiddleV454(){
    const scroll=byId('bellaOverviewScrollV454');if(!scroll)return;
    scroll.__rubberCleanupV468?.();
    window.customerPollRestoreMenuV454?.();
    while(scroll.firstChild)scroll.before(scroll.firstChild);scroll.remove();
  }
  function hideBellaAssistantV457(){
    document.documentElement.classList.remove('bella-pilot-active-v450');
    bellaSizeObserverV453?.disconnect();bellaSizeObserverV453=null;
    if(bellaSizeFrameV477)cancelAnimationFrame(bellaSizeFrameV477);bellaSizeFrameV477=0;
    byId('customerBellaPilotV450')?.remove();
    byId('bookingTab')?.style.setProperty('--bella-height-v453','0px');
  }
  function clearBellaUiV450(){
    clearOverviewCareV589();byId('bellaOverviewVisitsV610')?.remove();overviewVisitsBindingV610=null;byId('bellaOverviewPassInterestV589')?.remove();
    if(byId('bellaAriaDock'))closeBellinAriaPresentation();
    hideBellaAssistantV457();
    byId('designNearest')?.querySelectorAll('[data-pending-roster] .design-friend-strip').forEach(strip=>strip.replaceChildren());
    if(pendingModalScope&&rosterDate)closeModal();
    window.customerBulletinResetPilotV460?.();
    document.documentElement.classList.remove('overview-pilot-active-v457');
    byId('bookingTab')?.style.removeProperty('--bella-height-v453');
    restoreBellaMiddleV454();
    const ticketRoot=byId('designTicket');
    if(ticketRoot?.classList.contains('design-pass-validity-v452')){ticketRoot.classList.remove('design-pass-validity-v452');delete ticketRoot.dataset.validityLevel;delete ticketRoot.dataset.presentationKey;ticketRoot.querySelector('.design-pass-meter-v452')?.remove();}
    if(!bellaReadyV450())document.querySelectorAll('.bella-capacity-v450').forEach(el=>el.remove());
  }
  window.customerBellaPilotClearV450=()=>{passportTrialV519=null;++bellaEpochV450;bellaCheckedV450='';bellaAllowedV450='';bellaAssistantAllowedV457=false;bellaPassportAllowedV500=false;clearBellaUiV450();syncPassportV500();};
  const bellinEmblem=byId('loading')?.querySelector('.bellin-mark img')?.src||'';
  byId('loading')?.style.setProperty('--signin-emblem','url("'+bellinEmblem+'")');
  byId('authView')?.style.setProperty('--signin-emblem','url("'+bellinEmblem+'")');
  function customerMenuWordmarkAllowedV582(){const id=passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id;return Number.isSafeInteger(id)&&id>0&&passportDogV500()?.id===id;}
  function customerMenuWordmarkV582(){if(!customerMenuWordmarkAllowedV582())return null;const source=byId('authWelcomeBrandV403')?.querySelector('img');if(!source)return null;const mark=source.cloneNode(false);mark.className='customer-menu-wordmark-v582';mark.alt='Chvostíkovo';return mark;}
  function syncCustomerMenuWordmarkV582(){if(!customerMenuWordmarkAllowedV582())document.querySelectorAll('.customer-menu-wordmark-v582,.bella-menu-social[data-pilot-brand]').forEach(mark=>mark.remove());}
  function mountBellinLaunchArt(root){
    // Transfer launch ownership before ending the initial paint; native chrome
    // must not see an overview-colour step between two brand-gradient phases.
    document.documentElement.dataset.bellinSplash='';
    window.endBellinFirstPaint?.();
    root.dataset.bellinBoot='';
    const stage=root.querySelector('.bellin-intro');
    const line=stage?.querySelector('.bellin-mark div span');
    if(line)line.textContent=passportCopyV500('psia \u0161k\u00f4lka','dog daycare');
    window.ChvostikovoTheme?.paintChrome();
    return ()=>{
      root.removeAttribute('data-bellin-boot');
      document.documentElement.removeAttribute('data-bellin-splash');
      window.ChvostikovoTheme?.paintChrome();
      // Keep the static brand node hidden by the launch flags, never remount it.
    };
  }
  let bellinOptInEntryShown=false;
  window.startOptInBellinEntry=done=>{
    const root=byId('loading'),auth=byId('authView');
    if(bellinOptInEntryShown||state.session||!auth||auth.classList.contains('hidden')||
       !root||root.matches('.hidden,.in-app')||!bellinFirstEntryAllowed())return false;
    bellinOptInEntryShown=true;
    const unpaint=mountBellinLaunchArt(root);
    const previousInert=auth.inert;
    auth.inert=true;
    const finish=()=>{
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('offline',finish);
      window.removeEventListener('pagehide',finish);
      unpaint();
      if(!state.session)auth.inert=previousInert;
      done();
    };
    const visibility=()=>{if(document.hidden)finish();};
    const timer=setTimeout(finish,700);
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('offline',finish,{once:true});
    window.addEventListener('pagehide',finish,{once:true});
    return true;
  };
  // This hash only selects artwork. Data and app access still require the authenticated bootstrap.
  function prepareBellinBoot(){
    const root=byId('loading'),session=state.session,account=bellaAccountV450();
    if(!root||root.classList.contains('auth-signin-v558')||root.classList.contains('hidden')||!account||!session?.access_token||!globalThis.crypto?.subtle||
       typeof TextEncoder!=='function'||navigator.onLine===false||!bootstrapInFlight||customerBootAttemptsV423!==1)return;
    let unpaint=null;
    const finish=()=>{
      unpaint?.();unpaint=null;
      window.deferBellinBootHide=null;
      window.finishBellinBoot=null;
      window.removeEventListener('offline',finish);
      window.removeEventListener('pagehide',finish);
    };
    void crypto.subtle.digest('SHA-256',new TextEncoder().encode(account)).then(bytes=>{
      const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!==BELLA_PILOT_ACCOUNT_SHA256_V450||state.session!==session||account!==bellaAccountV450()||
        !bootstrapInFlight||navigator.onLine===false||root.matches('.hidden,.in-app')||
        !byId('authView')?.classList.contains('hidden')||!byId('startupRecoveryV359')?.classList.contains('hidden'))return;
      unpaint=mountBellinLaunchArt(root);
      // The animation never holds an authenticated bootstrap. Ready data wins.
      window.addEventListener('offline',finish,{once:true});
      window.addEventListener('pagehide',finish,{once:true});
      window.finishBellinBoot=completed=>{
        const overview=byId('bookingTab');
        const ready=completed&&!document.hidden&&navigator.onLine!==false&&account===bellaAccountV450()&&
          state.data?.profile?.status==='active'&&!byId('appView')?.classList.contains('hidden')&&
          overview&&!overview.matches('.hidden,[hidden]');
        // Reuse the already verified presentation result before first paint,
        // rather than briefly showing the regular dock while its digest runs.
        if(ready)try{applyBellaPresentation(hash,account,bellaEpochV450);}catch{/* visual enhancement must not gate entry */}
        finish();
        // Animate overview content only. The fixed navigation and status-bar paint
        // never inherit a transform, and auth/recovery need no extra animation.
        if(!ready||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        // Set the animation on the same render as loader dismissal. No RAF or
        // geometry read: Safari can commit visibility and animation together.
        const clear=event=>{
          if(event.target!==overview||event.animationName!=='bellinOverviewArrival')return;
          overview.removeAttribute('data-bellin-arrival');
          overview.removeEventListener('animationend',clear);
          overview.removeEventListener('animationcancel',clear);
        };
        overview.addEventListener('animationend',clear);
        overview.addEventListener('animationcancel',clear);
        overview.dataset.bellinArrival='';
      };
    }).catch(finish);
  }
  prepareBellinBoot();
  let scopedPresentationV623=false;
  function checkBellaV450(){
    const id=bellaAccountV450();
    if(!bellaReadyV450()){if(bellaCheckedV450||bellaAllowedV450)window.customerBellaPilotClearV450();return;}
    const scoped=Object.hasOwn(state.data,'passport_scope_v623');
    if(scoped!==scopedPresentationV623){
      window.customerBellaPilotClearV450();scopedPresentationV623=scoped;
    }
    if(scoped){
      const allowed=state.data.dogs.some(d=>passportScopeV623(state.data,d.id).passport_vaccine_pilot_dog_id===d.id);
      if(!allowed||bellaCheckedV450!==id){
        if(bellaCheckedV450||bellaAllowedV450)window.customerBellaPilotClearV450();
        if(allowed)applyBellaPresentation('',id,bellaEpochV450);
      }
      return;
    }
    if(id===bellaCheckedV450)return;
    window.customerBellaPilotClearV450();bellaCheckedV450=id;
    const epoch=bellaEpochV450;
    // A real authenticated session is needed; browsers without WebCrypto simply see the normal UI.
    if(!globalThis.crypto?.subtle||typeof TextEncoder!=='function')return;
    void crypto.subtle.digest('SHA-256',new TextEncoder().encode(id)).then(bytes=>{
      const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
      applyBellaPresentation(hash,id,epoch);
    }).catch(()=>{if(epoch===bellaEpochV450&&id===bellaAccountV450())bellaCheckedV450='';});
  }
  function applyBellaPresentation(hash,id,epoch){
    if(epoch!==bellaEpochV450||id!==bellaAccountV450()||!bellaReadyV450()||bellaAllowedV450===id)return;
    const assistant=!!BELLA_ASSISTANT_ACCOUNT_SHA256_V457&&hash===BELLA_ASSISTANT_ACCOUNT_SHA256_V457;
    if(hash!==BELLA_PILOT_ACCOUNT_SHA256_V450&&!assistant&&
      !(scopedPresentationV623&&state.data.dogs.some(d=>passportScopeV623(state.data,d.id).passport_vaccine_pilot_dog_id===d.id)))return;
    bellaCheckedV450=id;bellaAllowedV450=id;bellaAssistantAllowedV457=assistant;bellaPassportAllowedV500=!assistant;
    if(!assistant)window.ChvostikovoTheme?.rememberBootArt?.(id);
    vaccineRenewalCardV470();nearest();bellaMiddleV454();renderNotifications();
    if(!assistant&&passportScopeV623(state.data).passport_vet_appointment_details_pilot===true)window.dispatchEvent(new Event('customer-vet-ready-v1'));
    window.customerOpenReleasePreviewV635?.();
    if(byId('bookingPickerV37')&&!byId('bookingPickerV37').classList.contains('hidden'))window.customerDesignRefreshCalendarV351?.();
  }
  // A configured update pilot uses the server-issued dog ID. The existing record still has its presentation gate.
  function passportDogV500(){
    if(!bellaReadyV450()||!bellaPassportAllowedV500||bellaAllowedV450!==bellaAccountV450())return null;
    const chosen=selectedDog();
    const pilotId=passportScopeV623(state.data).passport_vaccine_pilot_dog_id;
    if(Number.isSafeInteger(pilotId))return chosen?.id===pilotId?chosen:null;
    if(Object.hasOwn(state.data,'passport_scope_v623'))return null;
    const matches=state.data.dogs.filter(d=>String(d.name||'').trim().toLowerCase()==='bella');
    return matches.length===1&&chosen&&Number(chosen.id)===Number(matches[0].id)?chosen:null;
  }
  window.customerBellinBookingPreview=()=>!!passportDogV500();
  // Preview is a visual-only convenience for the already server-verified maintenance owner.
  window.customerReleasePreviewAllowedV635=async()=>{const session=state.session,account=bellaAccountV450(),data=state.data,dog=passportDogV500();if(!account||!dog?.active||!session?.access_token||data?.profile?.status!=='active'||window.__customerMaintenanceOwnerV1?.permits(session)!==true||!globalThis.crypto?.subtle||!Object.hasOwn(data,'passport_scope_v623')||passportScopeV623(data,dog.id)?.passport_vaccine_pilot_dog_id!==dog.id)return false;try{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(account))),b=>b.toString(16).padStart(2,'0')).join('');return hash===BELLA_PILOT_ACCOUNT_SHA256_V450&&state.session===session&&state.data===data&&passportDogV500()?.id===dog.id&&window.__customerMaintenanceOwnerV1?.permits(session)===true;}catch{return false;}};
  window.customerVetPresentationReady=()=>bellaReadyV450()&&bellaPassportAllowedV500&&bellaAllowedV450===bellaAccountV450();
  function passportCopyV500(sk,en){return document.documentElement.lang==='en'?en:sk;}
  function careDays(days){
    const n=Math.max(0,days);
    return passportCopyV500(n+' '+(n===1?'deň':n>=2&&n<=4?'dni':'dní'),n+' '+(n===1?'day':'days'));
  }
  // The server exposes this separately from the already active three-type
  // pilot. A local name, preview URL or cached profile is not authorization.
  function passportL4AllowedV607(dog=passportDogV500()){
    return !!dog&&dog.id===passportDogV500()?.id&&dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id&&passportScopeV623(state.data)?.passport_vaccine_l4_pilot===true;
  }
  function vaccineRail(entries,overview){
    const tr=passportCopyV500;
    return `<div class="bellin-vaccine-carousel" role="region" aria-label="${tr('Očkovania','Vaccinations')}" tabindex="0">${entries.filter(e=>!overview||e.key!=='lepto_l4'||e.primary||e.submitted).sort((a,b)=>(a.meter?.days??Infinity)-(b.meter?.days??Infinity)).map(entry=>{
      const {key,label,meter,until,submitted}=entry,active=key!=='lepto_l4'||passportL4AllowedV607(),view=active&&!submitted&&meter?.days>30;
      const tone=submitted?'submitted':entry.tone;
      const urgentAction=!submitted&&!view&&active&&meter&&meter.days<=7;
      const cta=submitted?tr('Doklad uložený','Record saved'):view?tr('Platné','Valid'):key==='lepto_l4'&&(!active||!meter)?tr('Doplniť','Add details'):tr('Aktualizovať','Update');
      const value=submitted||until;
      const missingOptional=key==='lepto_l4'&&entry.hasRecord===false&&!submitted&&!meter;
      const note=submitted?tr('Navrhovaná platnosť do','Proposed expiry'):meter?tr('Platné do:','Valid until:'):tr('Bez dátumu','No date');
      const split=!overview&&document.documentElement.lang!=='en'&&['infectious','kennel_cough'].includes(key);
      const head=split?label.split(' ').map(esc).join('</span> <span>'):'';
      return `<article class="passport-vaccine care-card" data-view-only="${!!view}" id="${overview?'overview':'passport'}Vaccine-${key}" data-status="${tone}">
        <div class="passport-vaccine-head"><strong${split?' data-bellin-two-line':''}>${split?'<span>'+head+'</span>':label}</strong></div>
        <div class="care-remaining">${submitted?tr('Čaká na kontrolu','Pending review'):meter?meter.days<0?tr('Po platnosti','Expired'):tr('Zostáva: ','Remaining: ')+careDays(meter.days):key==='lepto_l4'?tr('Máte ju zaočkovanú zvlášť?','Given separately?'):tr('Chýba platnosť','No expiry yet')}</div>
        <div class="passport-validity"${missingOptional?' aria-hidden="true"':''}>${missingOptional?'':note+'<b>'+(value?esc(skDate(value)):'—')+'</b>'}</div>
        <div class="passport-progress">${meter&&!submitted?`<progress max="100" value="${Math.round(meter.percent)}" aria-label="${label} · ${tr('Platnosť','Validity')}"></progress>`:''}</div>
        <button type="button" class="passport-vaccine-cta"${urgentAction?' data-urgent-action':''} data-${overview?'overview':'passport'}-vaccine="${key}" aria-label="${cta} · ${label}">${cta}</button>
      </article>`;
    }).join('')}</div>`;
  }
  function recordSubmission(dog,key,until){
    if(passportDogV500()?.id!==dog.id)return;
    discardProof(key);
    const pending=passportScopeV623(state.data).passport_pending||={};
    if(until)pending[key]=until;else delete pending[key];
    const section=byId('customerPassportVaccinesV501'),rail=section?.querySelector('.bellin-vaccine-carousel');
    if(rail){
      rail.querySelectorAll('button').forEach(button=>button.stopPreload?.());
      rail.outerHTML=vaccineRail(passportVaccineEntriesV503(dog,bratislavaToday()),false);
      bindCareRail(section,dog);
    }
    if(byId('bellaOverviewVaccines'))window.customerPlaceBellinSectionsV524?.();
    window.customerRefreshBellinAria?.();
  }
  // Short lived, memory-only reads. Never preload a draft, preview or another dog's proof.
  const proofIntents=new Map(),warmAttempts=new Map();
  function discardProof(key){
    const intent=proofIntents.get(key);
    if(!intent)return;
    proofIntents.delete(key);
    clearTimeout(intent.timer);
    intent.image?.removeAttribute('src');
  }
  function purgeProofs(all=false){
    for(const [key,intent] of proofIntents)if(all||!intent.valid())discardProof(key);
    for(const [key,fresh] of warmAttempts)if(all||!fresh())warmAttempts.delete(key);
  }
  window.addEventListener('pagehide',()=>purgeProofs(true));
  function proofRevision(id,key,mutation=customerMutationRevisionV145){
    const rows=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===id&&v.vaccination_type===key);
    // Bootstrap re-signs the same object on resume. Retain every revision field
    // and loss of access, but never use a renewed URL as the document identity.
    const files=(state.data?.vaccination_proofs||[]).filter(v=>Number(v.dog_id)===id).map(file=>
      Number.isSafeInteger(file.id)&&file.id>0&&file.storage_path&&typeof file.image_url==='string'&&file.image_url
        ? {...file,image_url:true} : file);
    return JSON.stringify([rows,files,passportScopeV623(state.data)?.passport_pending?.[key],mutation]);
  }
  function proofDetail(dog,key,prepare=false,freshPermission=false,pendingUntil=null){
    const session=state.session,account=bellaAccountV450(),token=session?.access_token,id=dog.id;
    const revision=proofRevision(id,key),issued=Date.now(),expires=issued+45000;
    const authorized=()=>!!token&&session===state.session&&session.access_token===token&&!customerSessionNeedsRefreshV357(session)&&account===bellaAccountV450()&&
      id===passportDogV500()?.id&&id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id&&(key!=='lepto_l4'||passportL4AllowedV607(dog))&&revision===proofRevision(id,key)&&!bellinPassportTrial(dog);
    const cached=proofIntents.get(key);
    // A matching pending response is read-only. Never replay a completed write grant.
    if(cached?.valid()&&(!freshPermission||!cached.settled||(pendingUntil&&cached.pendingUntil===pendingUntil)))return cached.request;
    discardProof(key);
    if(!authorized())return prepare?null:Promise.reject(Error('Stale proof context'));
    const intent={valid:()=>Date.now()>=issued&&Date.now()<expires&&authorized(),settled:false,warmPhoto:!freshPermission};
    const clear=()=>{if(proofIntents.get(key)===intent)discardProof(key);};
    intent.request=api({action:'get_passport_vaccine',dog_id:id,vaccination_type:key});
    proofIntents.set(key,intent);
    intent.timer=setTimeout(clear,45000);
    intent.ready=intent.request.then(async({data})=>{
      intent.settled=true;
      intent.pendingUntil=data.pending_until;
      const url=data.pending_until?data.pending_proof_url:data.proof_url;
      if(proofIntents.get(key)!==intent||!intent.valid()||!intent.warmPhoto||!url){clear();return;}
      const image=intent.image=new Image();
      image.referrerPolicy='no-referrer';
      image.src=url;
      try{await image.decode();}
      catch{clear();}
    }).catch(clear);
    return intent.request;
  }
  function bindProofIntent(root,dog){
    root.querySelectorAll('.passport-vaccine:is([data-view-only=true],[data-status=submitted]) button').forEach(button=>{
      const key=button.dataset.passportVaccine||button.dataset.overviewVaccine;
      const prepare=()=>{
        if(!button.isConnected||document.hidden||!state.session?.access_token||!(['rabies','infectious','kennel_cough'].includes(key)||key==='lepto_l4'&&passportL4AllowedV607(dog))||
          dog.id!==passportDogV500()?.id||dog.id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id||bellinPassportTrial(dog))return;
        // Throttle speculative reads even on a failed or empty response. An explicit
        // open always retries a miss and still enforces the full mutation revision.
        if(warmAttempts.get(key)?.())return;
        const id=dog.id,session=state.session,token=session.access_token,account=bellaAccountV450();
        // The speculative throttle carries no proof. A clock correction must not
        // schedule a second preload on focus restoration. Real opens still revalidate.
        const revision=proofRevision(id,key,null),expires=Date.now()+45000;
        const fresh=()=>Date.now()<expires&&state.session===session&&session.access_token===token&&
          account===bellaAccountV450()&&id===passportDogV500()?.id&&id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id&&revision===proofRevision(id,key,null);
        warmAttempts.set(key,fresh);
        setTimeout(()=>{if(warmAttempts.get(key)===fresh)warmAttempts.delete(key);},45000);
        proofDetail(dog,key,true);
      };
      button.onpointerdown=button.onpointerenter=prepare;
      button.onfocus=()=>{if(button.matches(':focus-visible')&&!byId('passportVaccineDialogV503'))prepare();};
      button.onpointercancel=()=>{warmAttempts.delete(key);discardProof(key);};
      // The carousel can be below the fold. Warm once after the first paint.
      const warmup=setTimeout(()=>{
        if(!byId('passportVaccineDialogV503'))prepare();
      },350);
      button.stopPreload=()=>clearTimeout(warmup);
    });
    // Write permission must be freshly resolved on explicit open. Share only
    // a still-outstanding pointer intent; never replay a completed permission.
    // A submitted card uses the read-only warm intent above, not the write pointer.
    root.querySelectorAll('.passport-vaccine[data-view-only=false]:not([data-status=submitted]) button').forEach(button=>{
      const key=button.dataset.passportVaccine||button.dataset.overviewVaccine;
      button.onpointerdown=()=>{
        if(!button.isConnected||document.hidden||bellinPassportTrial(dog)||dog.id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id||(key==='lepto_l4'&&!passportL4AllowedV607(dog)))return;
        proofDetail(dog,key,true,true)?.catch(()=>{});
      };
      button.onpointercancel=()=>{if(!byId('passportVaccineDialogV503'))discardProof(key);};
    });
  }
  function bindCareRail(root,dog){
    bindProofIntent(root,dog);
    root.querySelectorAll('.passport-vaccine').forEach(node=>decorateBellinCutout(node,node.dataset.status));
    root.querySelectorAll('.passport-prevention-cards article').forEach(node=>decorateBellinCutout(node,'missing'));
    root.querySelectorAll('[data-passport-vaccine]').forEach(btn=>btn.onclick=()=>{
      const current=passportDogV500();
      if(current?.id===dog.id)showPassportVaccineV503(trialVaccineEntries(bellinPassportTrial(current),current,bratislavaToday()).find(item=>item.key===btn.dataset.passportVaccine),btn);
    });
  }
  function bellinUrgentVaccines(dog,entries){
    if(dog?.id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id)return [];
    return entries.filter(entry=>(entry.key!=='lepto_l4'||passportL4AllowedV607(dog))&&!entry.submitted&&entry.meter&&entry.meter.days<=7);
  }
  function overviewVaccines(){
    const dog=passportDogV500();
    if(!dog)return null;
    // Sort this rail only. For equal or missing dates keep the passport priority.
    const entries=passportVaccineEntriesV503(dog,bratislavaToday())
      .sort((a,b)=>(a.meter?.days??Infinity)-(b.meter?.days??Infinity));
    const block=byId('bellaOverviewVaccines')||document.createElement('section');
    block.id='bellaOverviewVaccines';
    block.toggleAttribute('data-bellin-vaccine-urgent',bellinUrgentVaccines(dog,entries).length>0);
    const key=JSON.stringify([dog.id,document.documentElement.lang,entries,passportL4AllowedV607(dog)]);
    if(block.renderKey!==key){
      block.renderKey=key;
      block.innerHTML='<div class="overview-care-heading overview-vaccine-heading"><h3>'+passportCopyV500('Očkovania','Vaccinations')+'</h3><button type="button" class="care-link">'+passportCopyV500('Preukaz psíka','Dog record')+'</button></div>'+vaccineRail(entries,true);
      bindProofIntent(block,dog);
      watchBellinRail(block.querySelector('.bellin-vaccine-carousel'));
      block.querySelector('.care-link').onclick=()=>{openPassportV500();byId('customerPassportPageV500')?.selectPassportSectionV595?.('customerPassportVaccinesV501');};
      block.querySelectorAll('.passport-vaccine').forEach(node=>decorateBellinCutout(node,node.dataset.status));
      block.onclick=event=>{
        const trigger=event.target.closest('[data-overview-vaccine]'),key=trigger?.dataset.overviewVaccine;
        const current=passportDogV500();
        if(key&&current?.id===dog.id){const entry=passportVaccineEntriesV503(current,bratislavaToday()).find(item=>item.key===key);if(entry&&vetPromptAllowed(current)&&key!=='lepto_l4'&&!entry.submitted&&!(entry.meter?.days>30))showOverviewVaccineChoiceV591(current,entry,trigger);else showPassportVaccineV503(entry,trigger);}
      };
    }
    return block;
  }
  // One explicit choice before the existing proof editor or the native dialler.
  // Local click intent is not evidence that a call or appointment happened.
  function showOverviewVaccineChoiceV591(dog,entry,trigger){
    if(byId('bellaVaccineVisitChoiceV591')||!vetPromptAllowed(dog))return;
    const owner=state.session?.user?.id,token=state.session?.access_token,scope=vetPromptScope(dog),revision=proofRevision(dog.id,entry.key),tr=passportCopyV500;
    const current=()=>owner===state.session?.user?.id&&token===state.session?.access_token&&vetPromptAllowed(dog)&&passportDogV500()?.id===dog.id&&proofRevision(dog.id,entry.key)===revision&&passportVaccineEntriesV503(dog,bratislavaToday()).some(e=>e.key===entry.key&&e.until===entry.until&&!e.submitted);
    const dialog=document.createElement('dialog');dialog.id='bellaVaccineVisitChoiceV591';dialog.setAttribute('aria-labelledby','bellaVaccineVisitTitleV591');
    const make=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;if(tag==='button')e.type='button';return e;};
    const title=make('h2',entry.label);title.id='bellaVaccineVisitTitleV591';title.tabIndex=-1;
    const close=make('button','\u00d7','vaccine-choice-close');close.setAttribute('aria-label',tr('Zavrie\u0165','Close'));
    const head=make('header','');head.append(title,close);const body=make('div','','vaccine-choice-body');
    const callLabel=make('h3',tr('Chcete si dohodn\u00fa\u0165 term\u00edn?','Would you like to arrange an appointment?'));
    const contact=make('button',tr('Zavola\u0165 na veterinu','Call your vet'),'vaccine-choice-option');contact.disabled=true;
    const call=make('a',tr('Zavola\u0165 na recepciu','Call reception'),'vaccine-choice-option');call.hidden=true;
    const status=make('small','','vaccine-choice-status');
    const updateLabel=make('h3',tr('U\u017e ste boli na o\u010dkovan\u00ed?','Already had the vaccination?'));
    const update=make('button',tr('Aktualizova\u0165 o\u010dkovanie','Update vaccination'),'vaccine-choice-option primary');
    body.append(callLabel,contact,call,status,updateLabel,update);dialog.append(head,body);let action=null;
    close.onclick=()=>dialog.close();
    update.onclick=()=>{if(current()){action='proof';dialog.close();}};
    contact.onclick=()=>{if(current()){action='vet';dialog.close();}};
    dialog.addEventListener('close',()=>{dialog.remove();if(!current())return;if(action==='proof')showPassportVaccineV503(entry,trigger);else if(action==='vet')vetPromptGo(dog,'vet');else trigger?.focus({preventScroll:true});},{once:true});
    document.body.append(dialog);dialog.showModal();title.focus({preventScroll:true});
    loadOverviewVetV589(dog).then(async({contact:clinicContact})=>{
      if(!current()||!dialog.open)return;
      if(!/^\+[1-9]\d{7,14}$/.test(clinicContact?.phone||'')){contact.disabled=false;contact.textContent=clinicContact?tr('Overi\u0165 kontakt','Check contact'):tr('Prida\u0165 veterin\u00e1ra','Add vet');return;}
      let getTarget=()=>({phone:clinicContact.phone,kind:'reception'});
      try{const [catalogue,policy]=await Promise.all([import('./bella-vet-catalogue-v1.js'),import('./bella-vet-overview-call-v1.mjs?v='+APP_BUILD)]);const verified=catalogue.matchClinicContact(clinicContact);getTarget=()=>policy.vetOverviewCall(clinicContact,verified)||{phone:clinicContact.phone,kind:'reception'};}catch{}
      if(!current()||!dialog.open)return;
      const paint=event=>{if(!current()){event?.preventDefault();return;}const selected=getTarget(),href='tel:'+selected.phone;if(call.getAttribute('href')!==href)call.setAttribute('href',href);const label=selected.kind==='night'?tr('No\u010dn\u00e1 pohotovos\u0165','Night emergency'):selected.kind==='emergency'||selected.kind==='emergency_contact'?tr('Zavola\u0165 na pohotovos\u0165','Call emergency vet'):tr('Zavola\u0165 na recepciu','Call reception');if(call.textContent!==label)call.textContent=label;};
      paint();call.hidden=false;contact.hidden=true;for(const event of ['pointerdown','focus'])call.addEventListener(event,paint);
      call.addEventListener('click',event=>{paint(event);if(!current()){event.preventDefault();return;}const intent={...entry,stage:entry.meter?.days>7?30:7};vetPromptDismiss(scope,intent);vetPromptReturn={scope,entry:intent,wentAway:false,explicit:true,revision};vetPromptReturnReady=false;dialog.close();});
    }).catch(()=>{if(current()&&dialog.open){contact.disabled=false;contact.textContent=tr('Overi\u0165 kontakt','Check contact');status.textContent=tr('Kontakt sa nepodarilo na\u010d\u00edta\u0165.','Could not load clinic contact.');}});
  }
  function passportVaccineTone(meter){
    return !meter?'missing':meter.days<=7?'expired':meter.days<=30?'soon':'valid';
  }
  function passportVaccineStatus(meter){
    const tr=passportCopyV500;
    if(!meter)return tr('Chýba dátum platnosti','Expiry date missing');
    if(meter.days<0)return tr('Po platnosti','Expired');
    if(meter.days===0)return tr('Platnosť končí dnes','Expires today');
    if(meter.days<=30)return tr('Končí platnosť','Expiring soon');
    return tr('Platné očkovanie','Vaccination valid');
  }
  function passportVaccineEntriesV503(dog,today,compact=false){
    const tr=passportCopyV500,rows=(state.data.vaccinations||[]).filter(row=>Number(row.dog_id)===Number(dog.id));
    const latest=type=>rows.filter(r=>r.vaccination_type===type&&r.valid_until).map(r=>String(r.valid_until).slice(0,10)).filter(v=>vaccineExpiryMeterV471(v,today)).sort().at(-1)||'';
    const hasL4=rows.some(row=>row.vaccination_type==='lepto_l4');
    return [['rabies','Besnota','Rabies'],['infectious','Infekčné ochorenia','Infectious diseases'],['lepto_l4','Leptospiróza','Leptospirosis'],['kennel_cough','Kotercový kašeľ','Kennel cough']].map(([key,sk,en])=>{
      const primary=latest(key),until=primary;
      const l4Missing=key==='infectious'&&hasL4&&!latest('lepto_l4');
      const meter=vaccineExpiryMeterV471(until,today);
      return {key,label:tr(sk,en),primary,until,meter,l4Missing,hasRecord:rows.some(r=>r.vaccination_type===key),submitted:passportScopeV623(state.data).passport_pending?.[key],tone:passportVaccineTone(meter)};
    }).filter(row=>!compact||row.key!=='lepto_l4'||row.primary||row.submitted);
  }
  let passportTrialV519=null;
  function bellinPassportTrial(dog){
    if(new URLSearchParams(location.search).get('bella_nahlad')!=='preukaz'||!dog||passportDogV500()?.id!==dog.id)return null;
    const owner=bellaAccountV450();
    if(passportTrialV519?.owner!==owner||passportTrialV519?.dog!==dog.id){
      const samples={rabies:'2098-04-15',infectious:'2098-09-10',kennel_cough:'2098-11-20'};
      passportTrialV519={owner,dog:dog.id,samples,vet:null};
    }
    return passportTrialV519;
  }
  function trialVaccineEntries(trial,dog,today){
    const tr=passportCopyV500;
    if(!trial)return passportVaccineEntriesV503(dog,today);
    return [['rabies','Besnota','Rabies'],['infectious','Infekčné ochorenia','Infectious diseases'],['kennel_cough','Kotercový kašeľ','Kennel cough']].map(([key,sk,en])=>{
      const until=trial.samples[key],meter=vaccineExpiryMeterV471(until,today);
      return {key,label:tr(sk,en),primary:until,until,meter,tone:passportVaccineTone(meter)};
    });
  }
  function trialProof(entry){
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="232" viewBox="0 0 640 232"><rect width="640" height="232" rx="28" fill="#f3e7f7"/><path d="M66 70h508M66 161h508" stroke="#cfb6db" stroke-width="2"/><text x="320" y="46" text-anchor="middle" fill="#633653" font-family="sans-serif" font-size="21">SKÚŠOBNÝ DOKLAD • NIE JE PLATNÝ</text><text x="320" y="132" text-anchor="middle" fill="#46243b" font-family="sans-serif" font-size="40" font-weight="700">'+esc(entry.label)+'</text><text x="320" y="200" text-anchor="middle" fill="#633653" font-family="sans-serif" font-size="20">'+esc(entry.until)+'</text></svg>');
  }
  function passportArchiveV623(host,dogId,valid){
    const data=state.data;
    if(!data.passport_scope_v623||!Array.isArray(data.vaccination_proofs))return;
    const rows=data.vaccination_proofs.filter(p=>Number(p.dog_id)===dogId);
    if(!rows.length)return;
    const tr=passportCopyV500,archive=document.createElement('details'),label=document.createElement('summary');
    archive.className='passport-archive-v623';
    label.textContent=tr('Staršie doklady','Earlier documents')+' ('+rows.length+')';
    archive.append(label);host.append(archive);
    archive.ontoggle=()=>{
      archive.replaceChildren(label);
      if(!archive.open||!valid(dogId)||data!==state.data)return;
      const note=document.createElement('p');
      note.textContent=tr('Spoločné a nepriradené fotografie. Neurčujú platnosť očkovania.','Shared and unassigned photos. These do not establish vaccination validity.');
      archive.append(note);
      rows.forEach((row,i)=>{
        const photo=new Image(),button=document.createElement('button');
        const unavailable=()=>{button.disabled=true;button.textContent=tr('Fotografia nie je dostupná','Photo unavailable');};
        button.type='button';photo.alt=tr('Starší doklad ','Earlier document ')+(i+1);
        photo.referrerPolicy='no-referrer';photo.loading='lazy';button.append(photo);archive.append(button);
        if(typeof row.image_url!=='string'||!row.image_url.startsWith('https://'))return unavailable();
        photo.onerror=unavailable;photo.src=row.image_url;
        button.onclick=()=>{
          if(valid(dogId)&&data===state.data&&archive.open&&button.isConnected)enlargeProof(archive,photo,button);
        };
      });
    };
  }
  function enlargeProof(dialog,photo,trigger=photo){
    if(!photo.naturalWidth||dialog.querySelector('.bellin-proof-viewer'))return;
    const tr=passportCopyV500,viewer=document.createElement('dialog');
    viewer.className='bellin-proof-viewer';viewer.setAttribute('data-swipe-ignore','');
    viewer.setAttribute('aria-label',photo.alt);
    const viewport=document.createElement('div'),image=new Image(),tools=document.createElement('div');
    image.alt=photo.alt;image.src=photo.currentSrc||photo.src;image.draggable=false;
    viewport.tabIndex=0;viewport.append(image);viewer.append(viewport,tools);
    let scale=1,x=0,y=0;
    const points=new Map();
    function paint(next=scale){
      scale=Math.min(4,Math.max(1,next));
      const fit=Math.min(viewport.clientWidth/photo.naturalWidth,viewport.clientHeight/photo.naturalHeight);
      const clamp=(v,bound)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,bound/2));
      x=clamp(x,photo.naturalWidth*fit*scale-viewport.clientWidth);
      y=clamp(y,photo.naturalHeight*fit*scale-viewport.clientHeight);
      image.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    }
    const close=document.createElement('button');
    close.type='button';close.textContent='×';close.setAttribute('aria-label',tr('Zavrieť','Close'));
    close.onclick=()=>viewer.close();
    // Immediately after a pan Chromium may omit the synthesized click. Accept a
    // single tap ending inside X and consume its compatibility click, if any.
    let tap;
    close.ontouchstart=e=>{tap=e.touches.length===1?e.touches[0]:null;};
    close.ontouchcancel=()=>{tap=null;};
    close.addEventListener('touchend',e=>{
      const start=tap,end=e.changedTouches[0];tap=null;
      if(!start||e.touches.length||!e.cancelable||start.identifier!==end?.identifier||
        Math.hypot(start.clientX-end.clientX,start.clientY-end.clientY)>10||
        document.elementFromPoint(end.clientX,end.clientY)!==close)return;
      e.preventDefault();viewer.close();
    },{passive:false});
    tools.append(close);
    viewport.ondblclick=()=>paint(scale>1?1:2);
    viewport.onpointerdown=e=>{
      if(points.size>=2)return;
      viewport.setPointerCapture(e.pointerId);points.set(e.pointerId,e);
    };
    viewport.onlostpointercapture=e=>points.delete(e.pointerId);
    viewport.onpointermove=e=>{
      const prev=points.get(e.pointerId);if(!prev)return;
      const other=[...points.values()].find(p=>p!==prev);
      points.set(e.pointerId,e);
      if(other){
        const distance=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
        paint(scale*distance(e)/Math.max(1,distance(prev)));
      }else{x+=e.clientX-prev.clientX;y+=e.clientY-prev.clientY;paint();}
    };
    viewer.onkeydown=e=>{
      if(e.key==='+'||e.key==='-')paint(scale+(e.key==='+' ? .5 : -.5));
      else if(e.key.startsWith('Arrow')){
        if(e.key==='ArrowLeft')x+=36;if(e.key==='ArrowRight')x-=36;
        if(e.key==='ArrowUp')y+=36;if(e.key==='ArrowDown')y-=36;paint();
      }else return;
      e.preventDefault();
    };
    viewer.onclose=()=>{viewer.remove();if(dialog.open&&trigger.isConnected&&!trigger.hidden)trigger.focus({preventScroll:true});};
    trigger.focus({preventScroll:true});dialog.append(viewer);viewer.showModal();
  }
  function mountPassportVaccineUpdate(dialog,entry,dog,trial=null,fromAppointment=false,trigger=null){
    const tr=passportCopyV500,account=bellaAccountV450();
    let session=state.session,token=session?.access_token;
    let revision=proofRevision(dog.id,entry.key);
    const sameScope=(surface=dialog)=>surface.isConnected&&surface.open&&session===state.session&&!!token&&token===session.access_token&&account===bellaAccountV450()&&dog.id===passportDogV500()?.id&&
      (entry.key!=='lepto_l4'||passportL4AllowedV607(dog))&&(trial?bellinPassportTrial(dog)===trial:dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id);
    const current=()=>sameScope()&&!customerSessionNeedsRefreshV357(session);
    const request=(action,fields={})=>api({action,dog_id:dog.id,vaccination_type:entry.key,...fields});
    const form=document.createElement('form');
    form.innerHTML=`<img class="passport-vaccine-proof" alt="${tr('Priradený doklad','Linked record')}" hidden>
      <div id="passportVaccineError" role="status" class="passport-vaccine-message"></div>
      <fieldset hidden><legend>${tr('Nová fotografia','New photo')}</legend>
        <input type="file" id="passportVaccineFile" accept="image/*" aria-describedby="passportVaccineError" required>
        <label class="vacc-wizard-add-v470" for="passportVaccineFile"><span aria-hidden="true">+</span><span>${tr('Vybrať fotografiu','Choose photo')}</span></label>
        <div class="proof-choice">
        <img class="passport-vaccine-proof" data-passport-selected-photo alt="${tr('Vybraná fotografia','Selected photo')}" hidden>
        <button type="button" class="bella-replace" hidden aria-label="${tr('Odstrániť fotografiu','Remove photo')}">×</button></div>
        <button type="submit" class="passport-existing-editor" data-upload-slider hidden disabled>${tr('Potiahnite pre nahratie','Slide to upload')}</button>
      </fieldset>
      <fieldset hidden><legend>${tr('Nová platnosť','New expiry')}</legend>
        <label for="passportVaccineUntil">${tr('Nový dátum platnosti','New expiry date')}</label>
        <input type="date" id="passportVaccineUntil" min="${bratislavaToday()}" disabled required>
        <label class="bellin-data-review"><input type="checkbox" required> ${tr('Skontroloval/a som zadané údaje','I checked the details I entered')}</label>
        <button type="submit" class="passport-existing-editor">${tr('Potiahnite na aktualizáciu','Slide to update')}</button>
      </fieldset>`;
    const [photoStep,dateStep]=form.querySelectorAll('fieldset');
    const review=dateStep.querySelector('[type=checkbox]');review.disabled=true;
    const photo=form.querySelector('img'),file=form.querySelector('input[type=file]'),date=form.querySelector('input[type=date]');
    const message=form.querySelector('[role=status]');
    const step=document.createElement('progress');step.max=2;step.value=1;step.setAttribute('aria-label',tr('Postup','Progress'));const count=document.createElement('span');count.className='proof-step-count';count.setAttribute('aria-hidden','true');
    const stepHeader=document.createElement('div');stepHeader.className='proof-step-header';
    const stepLabel=document.createElement('span');stepLabel.className='proof-step-label';stepLabel.setAttribute('aria-hidden','true');stepHeader.append(stepLabel,count);
    const syncStep=(value,hidden=false)=>{step.value=value;step.hidden=stepHeader.hidden=count.hidden=hidden;count.textContent=value===1?tr('Krok 1 z 2','Step 1 of 2'):tr('Krok 2 z 2','Step 2 of 2');stepLabel.textContent=value===2?tr('Nová platnosť','New expiry'):'';};
    dateStep.classList.add('proof-date-step');
    form.prepend(stepHeader,step);syncStep(1);
    const pending=until=>tr('Čaká na kontrolu · Navrhovaná platnosť do ','Pending review · Proposed expiry ')+skDate(until);
    let uploadId=null,busy=false;
    const stop=until=>{syncStep(step.value,true);photoStep.hidden=dateStep.hidden=true;message.classList.add('bella-saved');message.textContent=pending(until);};
    const preview=form.querySelector('[data-passport-selected-photo]');
    const replace=form.querySelector('.bella-replace'),uploadSlider=photoStep.querySelector('[data-upload-slider]');
    let photoSelected=false;
    function syncPhotoSelection(valid){photoSelected=valid;const choices=photoStep.querySelector('.passport-photo-choices');if(choices)choices.hidden=valid;uploadSlider.hidden=uploadSlider.disabled=!valid;photoStep.toggleAttribute('data-photo-empty',!valid);}
    syncPhotoSelection(false);
    replace.onclick=()=>{file.value='';preview.hidden=replace.hidden=true;preview.removeAttribute('src');syncPhotoSelection(false);message.textContent='';file.focus({preventScroll:true});};
    file.onchange=async()=>{
      const selected=file.files[0];
      syncPhotoSelection(false);preview.hidden=true;
      preview.removeAttribute('src');
      replace.hidden=!selected;
      message.textContent='';
      if(!selected)return;
      if(!v105VaccinationPhotoCandidate(selected)){
        file.value='';replace.hidden=true;message.textContent=v105VaccinationPhotoTypeMessage();return;
      }
      try{
        const url=await v105BlobToDataUrl(selected);
        if(!current()||file.files[0]!==selected)return;
        preview.src=url;
        await preview.decode();
        if(current()&&file.files[0]===selected){preview.hidden=false;syncPhotoSelection(true);}
      }catch{
        if(!current()||file.files[0]!==selected)return;
        try{
          const decoded=await v105PrepareProof(selected);
          if(current()&&file.files[0]===selected){preview.src=decoded.dataUrl;await preview.decode();if(current()&&file.files[0]===selected){preview.hidden=false;syncPhotoSelection(true);}}
        }catch{if(current()&&file.files[0]===selected){file.value='';preview.hidden=replace.hidden=true;preview.removeAttribute('src');syncPhotoSelection(false);message.textContent=v105VaccinationPhotoTypeMessage();}}
      }
    };
    dialog.append(form);
    if(trial){
      photo.onerror=()=>{if(current())photo.hidden=true;};
      photo.src=trialProof(entry);photo.hidden=false;
      photo.alt=tr('Skúšobný doklad: ','Sample record: ')+entry.label;
      message.textContent=tr('Skúšobný doklad. Skutočnú fotografiu sem nenahrávajte.','Sample record. Do not upload a real photo here.');
      photoStep.innerHTML='<legend>'+tr('Nová fotografia','New photo')+'</legend><button type="button" class="passport-existing-editor">'+tr('Použiť skúšobnú fotografiu','Use a sample photo')+'</button>';
      photoStep.hidden=false;
      dateStep.querySelector('button').textContent=tr('Uložiť skúšobnú zmenu','Save sample change');
      photoStep.querySelector('button').onclick=()=>{
        if(!current())return;
        syncStep(2);photoStep.hidden=true;dateStep.hidden=false;date.disabled=false;review.closest('label').hidden=true;date.focus();
        message.textContent=tr('Skúšobná fotografia je pripravená.','The sample photo is ready.');
      };
      form.onsubmit=event=>{
        event.preventDefault();
        if(!current()||dateStep.hidden||!date.reportValidity())return;
        if(date.value===entry.primary){message.textContent=tr('Zadajte iný dátum platnosti.','Enter a different expiry date.');return;}
        trial.samples[entry.key]=date.value;
        const section=byId('customerPassportVaccinesV501');
        const rail=section?.querySelector('.bellin-vaccine-carousel');
        if(rail){
          rail.outerHTML=vaccineRail(trialVaccineEntries(trial,dog,bratislavaToday()),false);
          bindCareRail(section,dog);
        }
        photo.src=trialProof({...entry,until:date.value});
        stop(date.value);
        message.textContent=tr('Skúšobná zmena uložená v tomto náhľade. Žiadny doklad sa neodoslal.','Sample change saved in this preview. No record was sent.');
      };
      return;
    }
    for(const button of form.querySelectorAll('button[type=submit]')){
      button.classList.add('proof-slide');
      button.setAttribute('aria-label',button.textContent+' · '+tr('alebo potvrďte klávesom Enter','or press Enter'));
      button.dataset.passportProofSwipe="true";
      window.bindPassportSwipe(button);
    }
    const dots=document.createElement('span');dots.className='proof-busy';dots.hidden=true;
    dots.setAttribute('role','status');dots.setAttribute('aria-label',tr('Spracovanie','Processing'));
    dots.innerHTML='<i></i><i></i><i></i>';form.append(dots);
    let responseLost=false;
    const readOnly=!fromAppointment&&entry.meter?.days>30&&!entry.submitted;
    form.classList.toggle('care-read',readOnly);
    let authorized=false;
    const editing=!readOnly&&!entry.submitted;
    // Missing records can show the form's shape immediately. The actual controls
    // remain disabled until a fresh scoped response confirms write permission.
    const missingEditor=editing&&!entry.meter;
    syncStep(1,true);photoStep.hidden=!missingEditor;photoStep.disabled=true;
    form.noValidate=true;
    const loadingText=readOnly?tr("Načítavam fotografiu…","Loading photo…"):tr("Načítavam údaje…","Loading details…");
    function loadingStatus(text=loadingText){const copy=document.createElement('span');copy.className='proof-loading-copy-v610';copy.textContent=text;message.replaceChildren(copy);message.dataset.proofLoading='';}
    loadingStatus();
    form.setAttribute('aria-busy','true');
    photo.referrerPolicy='no-referrer';
    dialog.proofCurrent=()=>sameScope()&&revision===proofRevision(dog.id,entry.key);
    dialog.resumeProofSession=(previous,next)=>{
      if(session!==previous||next!==state.session||account!==next.user?.id||!next.access_token||revision!==proofRevision(dog.id,entry.key))return;
      session=next;token=next.access_token;
      if(!current())return;
      discardProof(entry.key);
      // Never reuse a previous credential's signed URL or write grant.
      if(busy){dialog.recheckProof=true;return;}
      authorized=false;photoStep.disabled=dateStep.disabled=true;
      dialog.querySelector('.bellin-proof-viewer')?.close();
      photo.hidden=true;photo.removeAttribute('src');
      loadDetail();
    };
    if(editing){
      const camera=document.createElement('button');
      camera.type='button';camera.className='proof-camera';camera.textContent=tr('Odfotiť očkovanie','Photograph vaccination');
      const choices=document.createElement('div');choices.className='passport-photo-choices';
      const label=photoStep.querySelector('label.vacc-wizard-add-v470');
      label.lastElementChild.textContent=tr('Nahrať fotku','Upload photo');
      file.after(choices);choices.append(label,camera);
      let view=null;
      dialog.addEventListener('close',()=>{view?.disposeCamera();view?.remove();view=null;},{once:true});
      const valid=()=>dialog.proofCurrent()&&current()&&authorized&&!busy&&!photoStep.hidden&&!photoSelected&&!form.classList.contains('care-read');
      camera.onclick=async()=>{
        if(!valid()||view||camera.disabled)return;
        camera.disabled=true;
        try{
          ensurePassportExtrasStyleV594();
          const {openPassportCamera}=await import('/passport-extras-bella-v1.mjs?v='+encodeURIComponent(APP_BUILD));
          if(!valid())return;
          await openPassportCamera({root:dialog,valid,l:tr,vaccine:true,register:p=>view=p,
            onExit:()=>{if(valid())camera.focus({preventScroll:true});},
            onUnavailable:copy=>{if(valid())message.textContent=copy;},
            onAccept:value=>{
              if(!valid())return;
              try{
                const files=new DataTransfer();files.items.add(value);file.files=files.files;
                file.dispatchEvent(new Event('change',{bubbles:true}));
              }catch{message.textContent=tr('Vyberte fotografiu z galérie.','Choose a photo from the gallery.');}
            }});
        }catch{if(valid())message.textContent=tr('Vyberte fotografiu z galérie.','Choose a photo from the gallery.');}
        finally{camera.disabled=false;}
      };
    }
    dialog.addEventListener('close',()=>{photo.removeAttribute('src');if(!readOnly&&proofIntents.get(entry.key)?.settled)discardProof(entry.key);},{once:true});
    if(readOnly)dialog.querySelector('.care-info')?.remove();
    dialog.dataset.tone=entry.tone;
    const expiry=document.createElement('p');expiry.className='proof-expiry';
    const dateStamp=document.createElement('strong');dateStamp.textContent=skDate(entry.until);
    if(entry.meter){
      const value=document.createElement('strong');value.textContent=careDays(entry.meter.days);
      const left=document.createElement('span'),right=document.createElement('span');
      left.append(tr('Platné do','Valid until'),dateStamp);right.append(tr('Zostáva','Remaining'),value);
      const line=document.createElement('progress');line.max=100;line.value=Math.round(entry.meter.percent);line.dataset.status=entry.tone;
      line.setAttribute('aria-label',tr('Platnosť','Validity'));expiry.append(left,right,line);
    }
    // The edit summary can render immediately. Read-only data is revealed with its decoded proof.
    if((readOnly||editing)&&!(entry.key==='lepto_l4'&&entry.hasRecord===false&&!entry.submitted&&!entry.meter)){
      if(!entry.meter)expiry.textContent=tr('Bez dátumu','No recorded expiry');
      form.prepend(expiry);
    }
    if(editing)form.dataset.proofEditLoading='';
    // Reserve the final proof box before the authenticated URL arrives. A
    // pending revision still requires fresh permission and its own image.
    if(readOnly||entry.submitted){
      form.classList.add('care-read');form.dataset.proofPhotoLoading='';
    }
    let pendingPhoto=false,readGeneration=0,readTimer=0;
    const finishPhoto=()=>{
      clearTimeout(readTimer);
      form.removeAttribute('aria-busy');delete form.dataset.proofEditLoading;
      delete form.dataset.proofPhotoLoading;delete form.dataset.pendingProofLoading;
      if(message.hasAttribute('data-proof-loading')){delete message.dataset.proofLoading;message.textContent='';}
    };
    const unavailable=document.createElement('p');
    unavailable.setAttribute('role','status');
    unavailable.textContent=tr('Fotografia dokladu nie je dostupná.','Record photo unavailable.');
    function missingPhoto(){
      discardProof(entry.key);photo.hidden=true;photo.removeAttribute('src');
      finishPhoto();photo.after(unavailable);
    }
    // A displayed image can still fail after decode (e.g. resource eviction).
    photo.addEventListener('error',()=>{
      if(dialog.proofCurrent()&&current()&&!photo.hidden&&photo.hasAttribute('src'))missingPhoto();
    });
    function readyImage(url,generation){
      const valid=()=>generation===readGeneration&&current()&&dialog.proofCurrent()&&photo.getAttribute('src')===url;
      photo.referrerPolicy='no-referrer';
      photo.src=url;
      const decoded=typeof photo.decode==='function'?photo.decode():new Promise((resolve,reject)=>{photo.onload=resolve;photo.onerror=reject;});
      decoded.then(()=>{
        if(!valid())return;
        if(!photo.naturalWidth)return missingPhoto();
        photo.hidden=false;finishPhoto();
      },()=>{if(valid())missingPhoto();});
    }
    dialog.addEventListener('close',()=>{++readGeneration;clearTimeout(readTimer);},{once:true});
    function showSubmission(data,reopened=false){
      expiry.remove();stop(data.pending_until);
      if(reopened){
        const status=document.createElement('strong');status.textContent=tr('Očkovanie čaká na kontrolu','Vaccination pending review');
        const strip=document.createElement('span');strip.className='proof-review-strip';strip.setAttribute('aria-hidden','true');
        message.replaceChildren(status,strip);photo.before(message);message.classList.add('proof-review-pending');
      }
      form.classList.add('care-read');
      photo.hidden=true;
      if(!reopened)finishPhoto();photo.removeAttribute('src');
      if(data.pending_until!==entry.submitted){recordSubmission(dog,entry.key,data.pending_until);revision=proofRevision(dog.id,entry.key);}
      // Refuse the approved proof_url while pending. Only the server's distinct, scoped pending URL is eligible.
      if(reopened){
        if(typeof data.pending_proof_url==='string'&&data.pending_proof_url){
          pendingPhoto=true;photo.alt=tr('Odoslaný doklad čakajúci na kontrolu','Submitted record pending review');
          form.dataset.pendingProofLoading='';form.dataset.proofPhotoLoading='';
          form.setAttribute('aria-busy','true');readyImage(data.pending_proof_url,readGeneration);
        }else missingPhoto();
      }
    }
    photo.tabIndex=0;photo.setAttribute('role','button');photo.setAttribute('aria-label',tr('Zväčšiť doklad','Enlarge record'));
    photo.onclick=()=>{if(current()&&(readOnly||pendingPhoto)&&!photo.hidden)enlargeProof(dialog,photo)};
    photo.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();photo.click();}};
    function loadDetail(){
      const generation=++readGeneration;
      const valid=()=>generation===readGeneration&&current()&&dialog.proofCurrent();
      clearTimeout(readTimer);
      unavailable.remove();pendingPhoto=false;
      form.setAttribute('aria-busy','true');
      if(readOnly||entry.submitted){form.dataset.proofPhotoLoading='';form.classList.add('care-read');}
      if(!message.textContent)loadingStatus();
      const failed=()=>{
        if(!valid())return;
        ++readGeneration;
        if(photo.hasAttribute('src'))return missingPhoto();
        discardProof(entry.key);finishPhoto();
        if(!authorized)photoStep.hidden=true;
        message.textContent=tr('Detail sa nepodarilo načítať. Zavrite ho a skúste znova.','Could not load the details. Close and try again.');
      };
      readTimer=setTimeout(failed,15000);
      proofDetail(dog,entry.key,false,!readOnly,entry.submitted).then(({data})=>{
        if(!valid())return;
        if(data.pending_until){
          delete message.dataset.proofLoading;
          showSubmission(data,true);return;
        }
        if(entry.submitted){
          form.classList.remove('care-read');message.classList.remove('proof-review-pending','bella-saved');
          message.textContent='';recordSubmission(dog,entry.key,null);
          revision=proofRevision(dog.id,entry.key);
        }
        if(readOnly){
          form.classList.add('care-read');
          if(data.proof_url)readyImage(data.proof_url,generation);
          else missingPhoto();
          return;
        }
        finishPhoto();
        if(data.writes_enabled===true){
          authorized=true;expiry.remove();syncStep(uploadId?2:1);
          photoStep.hidden=!!uploadId;dateStep.hidden=!uploadId;
          photoStep.disabled=dateStep.disabled=false;
        }else{photoStep.hidden=true;message.textContent=tr('Príjem návrhov je pozastavený.','New submissions are paused.');}
      }).catch(failed);
    }
    loadDetail();
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!current()||busy||!authorized)return;
      if(revision!==proofRevision(dog.id,entry.key)){dialog.close();return;}
      if(!uploadId&&!photoStep.hidden&&(!file.files.length||!photoSelected)){message.textContent=tr('Najprv vyberte fotografiu.','Choose a photo first.');return;}
      if(uploadId&&(!date.value||!date.checkValidity()||!review.checked)){message.textContent=tr('Vyberte platný dátum a potvrďte kontrolu údajov.','Enter a valid expiry date and confirm the details.');return;}
      if(uploadId&&date.value===entry.primary){
        message.textContent=tr('Zadajte nový dátum platnosti.','Enter a different expiry date.');return;
      }
      const pendingCta=!photoStep.hidden?photoStep.querySelector('button[type=submit]'):dateStep.querySelector('button[type=submit]');
      if(document.documentElement.hasAttribute('data-bella-redesign'))pendingCta?.setAttribute('aria-busy','true');
      busy=true;photoStep.disabled=dateStep.disabled=true;dots.hidden=false;form.setAttribute('aria-busy','true');
      message.textContent='';
      try{
        if(photoStep.hidden&&dateStep.hidden)return;
        if(!uploadId){
          const image=await v105PrepareProof(file.files[0]);
          if(!current()||revision!==proofRevision(dog.id,entry.key))return;
          const {data}=await request('upload_passport_vaccine_proof',{image_data:image.dataUrl});
          if(!current())return;
          if(!data?.upload_id)throw Error('Missing receipt');
          uploadId=data.upload_id;syncStep(2);photo.hidden=true;
          photoStep.hidden=true;file.disabled=true;file.value='';syncPhotoSelection(false);dateStep.hidden=false;date.disabled=false;review.disabled=false;
          preview.removeAttribute('src');preview.hidden=true;
          message.textContent='';
        }else{
          const {data,confirmedAt}=await request('submit_passport_vaccine',{upload_id:uploadId,valid_until:date.value,previous_valid_until:entry.primary||null});
          if(!data?.pending_until)throw Error('Missing receipt');
          if(current()){
            showSubmission(data);
            const heading=dialog.querySelector('header').cloneNode(true);
            heading.querySelector('h2').textContent=tr('Doklad uložený','Record saved');
            // v549 returns a proposed expiry, never a submission timestamp. A replay may be on a different day.
            const stamp=responseLost?NaN:Date.parse(confirmedAt);
            const confirmation=Number.isFinite(stamp)?tr('Prijatie potvrdené ','Receipt confirmed ')+new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':'sk-SK',{timeZone:'Europe/Bratislava'}).format(stamp)+'\n':'';
            const badge=document.createElement('span');badge.className='proof-submitted-badge';badge.setAttribute('aria-hidden','true');
            badge.innerHTML=`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${bellinCutoutSymbols.submitted}</svg>`;
            const status=document.createElement('strong');status.textContent=tr('Očkovanie čaká na kontrolu','Vaccination pending review');
            message.replaceChildren(badge,status);if(confirmation){const receipt=document.createElement('span');receipt.textContent=confirmation.trim();message.append(receipt);}
            message.classList.add('proof-submitted-confirmation');
            // End the writable editor only after the server receipt. The acknowledgement
            // owns no form, preview, upload ID or reusable write controls.
            const saved=document.createElement('dialog'),body=document.createElement('div');
            saved.id=dialog.id;saved.setAttribute('aria-labelledby',heading.querySelector('h2').id);
            body.className='care-read';body.append(message);saved.append(heading,body);
            saved.proofCurrent=()=>sameScope(saved)&&revision===proofRevision(dog.id,entry.key);
            disposeProofDialog(dialog);
            showProofSheet(saved,trigger?.isConnected?trigger:byId('passportVaccine-'+entry.key)?.querySelector('button'));
            saved.querySelector('header button').focus({preventScroll:true});
          }
        }
      }catch(_){
        if(uploadId)responseLost=true;
        if(current())message.textContent=uploadId?tr('Návrh sa nepodarilo potvrdiť. Skúste znova alebo otvorte detail pre aktuálny stav.','Could not confirm the draft. Retry, or reopen to check its status.'):
          tr('Fotografiu sa nepodarilo nahrať. Skúste znova.','Could not upload the photo. Try again.');
      }finally{
        pendingCta?.removeAttribute('aria-busy');busy=false;photoStep.disabled=dateStep.disabled=false;dots.hidden=true;form.removeAttribute('aria-busy');
        if(dialog.recheckProof&&current()&&!message.classList.contains('bella-saved')){dialog.recheckProof=false;authorized=false;photoStep.disabled=dateStep.disabled=true;loadDetail();}
        if(current()&&uploadId&&!dateStep.hidden)dateStep.scrollIntoView({block:'nearest'});
      }
    };
  }
  let proofOpening=null;
  async function showPassportVaccineV503(entry,trigger,fromAppointment=false){
    const dog=passportDogV500();
    if(!dog||!entry||byId('passportVaccineDialogV503'))return;
    if(proofOpening?.valid())return;
    const trial=bellinPassportTrial(dog);
    const enabled=(entry.key!=='lepto_l4'||passportL4AllowedV607(dog))&&(!!trial||dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id);
    if(enabled&&!trial&&!fromAppointment&&entry.meter?.days>30&&!entry.submitted){
      const session=state.session,token=session?.access_token,revision=proofRevision(dog.id,entry.key),opening={valid:()=>session===state.session&&token===state.session?.access_token&&dog.id===passportDogV500()?.id};
      proofOpening=opening;
      try{
        const request=proofDetail(dog,entry.key,true);
        // The known bootstrap summary renders now; the scoped request remains in memory.
        if(request)request.catch(()=>{});
      }finally{if(proofOpening===opening)proofOpening=null;}
      if(session!==state.session||token!==state.session?.access_token||dog.id!==passportDogV500()?.id||revision!==proofRevision(dog.id,entry.key)||byId('passportVaccineDialogV503')||trigger&&!trigger.isConnected)return;
    }
    const tr=passportCopyV500,dialog=document.createElement('dialog');
    dialog.id='passportVaccineDialogV503';dialog.setAttribute('aria-labelledby','passportVaccineTitleV503');
    dialog.innerHTML=`<header><h2 id="passportVaccineTitleV503" tabindex="-1" autofocus>${entry.label}</h2><button type="button" aria-label="${tr('Zavrieť','Close')}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 4.5l9 9m0-9-9 9"/></svg></button></header>
      ${entry.key==='infectious'?'<aside class="care-info">'+tr('DHPPi <b>(psinka, infekčná hepatitída, parvoviróza a parainfluenza psov)</b>. Pri spoločnej nálepke s leptospirózou (L4) stačí jeden doklad a jeden dátum cez Infekčné ochorenia.','DHPPi <b>(canine distemper, infectious hepatitis, parvovirus and parainfluenza)</b>. For a combined label with leptospirosis (L4), use one record and one date under Infectious diseases.')+'<strong>'+tr('Samostatná L4 sa zadáva zvlášť.','Enter a separate L4 on its own.')+'</strong></aside>':''}
      ${entry.key==='lepto_l4'?'<aside class="care-info"><button type="button" class="care-link" data-l4-helper>'+tr('Pri spoločnom očkovaní použite kartu „<strong>Infekčné ochorenia</strong>“.','For a combined label use “<strong>Infectious diseases</strong>”.')+'</button></aside>':''}
      ${enabled?'':'<small>'+tr('Samostatná aktualizácia tohto očkovania ešte nie je aktivovaná.','Updating this vaccination separately is not active yet.')+'</small>'}`;
    const link=dialog.querySelector('.care-link');
    if(link)link.onclick=()=>{dialog.addEventListener('close',()=>showPassportVaccineV503(passportVaccineEntriesV503(dog,bratislavaToday()).find(row=>row.key==='infectious')),{once:true});dialog.close();};
    showProofSheet(dialog,trigger);
    if(enabled)mountPassportVaccineUpdate(dialog,entry,dog,trial,fromAppointment,trigger);
    if(matchMedia('(max-width:700px)').matches)animateSheet(dialog,true);
  }
  function showProofSheet(dialog,trigger){
    let pointerClose=false;
    dialog.querySelector('header button').onpointerdown=()=>{pointerClose=true;};
    dialog.querySelector('header button').onkeydown=()=>{pointerClose=false;};
    dialog.querySelector('header button').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      if(!dialog.isConnected)return;dialog.remove();
      if(trigger?.isConnected){
        if(pointerClose){
          trigger.dataset.proofPointerReturn='';
          const clear=()=>{delete trigger.dataset.proofPointerReturn;};
          trigger.addEventListener('blur',clear,{once:true});
          trigger.addEventListener('keydown',clear,{once:true});
        }
        if(!trigger.matches(':focus'))trigger.focus({preventScroll:true});
      }
    },{once:true});
    document.body.append(dialog);
    // Safari taps can leave the scrolling grid as the native return target.
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
    dialog.showModal();
  }
  // Context switches must remove private media before renderAll returns.
  // The native close event is queued and may run after a new account renders.
  function disposeProofDialog(dialog){
    if(!dialog)return;
    dialog.querySelector('.bellin-proof-viewer[open]')?.close();
    dialog.querySelectorAll('img').forEach(image=>image.removeAttribute('src'));
    dialog.close();
    dialog.remove();
  }
  function reconcileProofScope(dog){
    purgeProofs(!dog);
    const proof=byId('passportVaccineDialogV503');
    if(proof&&(!dog||proof.open&&proof.proofCurrent&&!proof.proofCurrent()))disposeProofDialog(proof);
  }
  window.customerInvalidateProofSession=()=>reconcileProofScope(null);
  let passportReturnV500=null,passportAppWasInertV500=false;
  function closePassportV500(restoreFocus=true){
    purgeProofs(!passportDogV500());
    const page=byId('customerPassportPageV500');if(!page)return;
    page.querySelector('#passportDogDetails')?.disposePhotoEditorV605?.();
    closePassportPhotoLayersV605(null);
    page.disposeSectionSpyV595?.();
    page.querySelectorAll('[data-passport-vaccine]').forEach(button=>button.stopPreload?.());
    disposeProofDialog(byId('passportVaccineDialogV503'));
    page.querySelector('#passportVet')?.disposeVetPreview?.();
    byId('bellaVetHoursSuggestionV1')?.close();byId('bellaVetDialog')?.close();
    page.remove();overviewCareStateV589?.resumeVetMap?.();
    if(dockRootV500.dataset.dockScreen==='passport')delete dockRootV500.dataset.dockScreen;
    byId('bookingDockDogV485')?.removeAttribute('aria-current');
    const app=byId('appView'),home=byId('navBooking');
    if(app)app.inert=passportAppWasInertV500;
    if(home?.classList.contains('active')&&dockRootV500.dataset.bellaScreen!=='reservations')home.setAttribute('aria-current','page');
    syncBellaBookingDock();
    const returnOverviewVet=restoreFocus&&passportReturnV500?.classList.contains('overview-vet-passport-v595');
    if(returnOverviewVet){pendingOverviewVetFocusV595={owner:state.session?.user?.id,token:state.session?.access_token,dog:passportDogV500()?.id};requestAnimationFrame(restoreOverviewVetFocusV595);}
    if(restoreFocus&&passportReturnV500?.isConnected)passportReturnV500.focus({preventScroll:true});
    passportReturnV500=null;
    page.onGuideClose?.();vetPromptIntent=null;
    if(restoreFocus&&home?.classList.contains('active')&&(returnOverviewVet||passportScopeV623(state.data)?.passport_vet_appointment_details_pilot===true)&&!overviewCareStateV589)
      window.customerPlaceBellinSectionsV524?.();
    window.customerRefreshBellinAria?.();
  }
  function passportPhoneControl(input,tr){
    const wrapper=document.createElement('span');wrapper.className='passport-phone-control';
    const prefix=document.createElement('input');prefix.type='tel';prefix.inputMode='tel';prefix.autocomplete='tel-country-code';prefix.maxLength=5;
    prefix.setAttribute('aria-label',tr('Medzinárodná telefónna predvoľba','International dialling code'));
    input.inputMode='tel';input.autocomplete='tel-national';
    const country=document.createElement('select'),picker=document.createElement('span');
    picker.className='passport-phone-country';
    country.setAttribute('aria-label',tr('Krajina predvoľby','Dialling country'));
    const names=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames([tr('sk','en')],{type:'region'}):null;
    const codes=['SK421','CZ420','AT43','HU36','PL48','UA380','DE49','GB44','FR33','IT39','ES34','CH41','NL31','IE353','US1'];
    for(const entry of codes){
      const iso=entry.slice(0,2),code='+'+entry.slice(2);
      country.add(new Option((names?.of(iso)||iso)+' '+code,code));
    }
    country.add(new Option(tr('Iná predvoľba','Other code'),''));
    country.onchange=()=>{
      prefix.value=country.value;
      prefix.dispatchEvent(new Event('input',{bubbles:true}));
      if(!country.value)prefix.focus();
    };
    prefix.oninput=()=>{country.value=[...country.options].some(o=>o.value===prefix.value)?prefix.value:''};
    picker.append(country);
    input.before(wrapper);wrapper.append(prefix,picker,input);
    const compact=raw=>String(raw??'').trim().replace(/[\s().-]/g,'').replace(/^00/,'+');
    const sync=raw=>{
      const value=compact(raw);
      const local=value.startsWith('+421')||/^0\d{9}$/.test(value);
      const known=[...country.options].find(o=>o.value&&value.startsWith(o.value))?.value;
      prefix.value=local||!value?'+421':known||'';
      prefix.oninput();
      input.value=known?value.slice(known.length):local?value.slice(1):String(raw??'');
      input.setCustomValidity('');prefix.setCustomValidity('');
    };
    const number=()=>{
      const value=compact(input.value),code=compact(prefix.value);
      if(!value||value.startsWith('+')||!/^[+]?[1-9]\d{0,3}$/.test(code)||!/^\d+$/.test(value))return value;
      const digits=code.replace(/^\+/,'');
      return '+'+digits+(digits==='421'?value.replace(/^0/,''):value);
    };
    for(const field of [input,prefix])field.addEventListener('input',()=>{input.setCustomValidity('');prefix.setCustomValidity('')});
    return {wrapper,sync,number,setEditing(edit){wrapper.hidden=!edit;country.disabled=prefix.disabled=!edit;}};
  }
  function passportPhoneRead(node,raw,empty='—'){
    const text=String(raw??'').trim(),value=text.replace(/[\s().-]/g,'').replace(/^00/,'+');
    const vet=node.classList.contains('passport-vet-contact');
    if(!/^\+?[0-9]{8,15}$/.test(value)){node.textContent=vet?empty:text||empty;return;}
    const link=document.createElement('a');link.className='passport-phone-read';link.href='tel:'+value;
    if(vet)link.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2c-3-1-6-4-7-7l2-2z"/></svg>';
    link.append(document.createTextNode(vet?passportCopyV500('Zavolať na recepciu','Call reception'):text));
    node.replaceChildren(link);
  }

  function reservePassportSaveV621(save){
    if(!save||save.querySelector('.passport-save-resting-v621'))return;
    const rest=document.createElement('span');rest.className='passport-save-resting-v621';rest.append(...save.childNodes);
    const label=document.createElement('span');label.className='passport-save-pending-label';label.setAttribute('aria-hidden','true');
    const spinner=document.createElement('span');spinner.className='passport-save-inline-spinner';spinner.setAttribute('aria-hidden','true');
    label.append(spinner,document.createTextNode(passportCopyV500('Ukladám údaje…','Saving details…')));save.append(rest,label);
  }
  function passportSavePending(save,pending){
    if(pending&&!save.closest('.passport-editor'))return;
    if(pending){
      if(save.closest('dialog[data-passport-photo-editor]'))reservePassportSaveV621(save);
      save.dataset.passportSaving='';save.setAttribute('aria-busy','true');
      save.querySelector('.passport-save-resting-v621')?.setAttribute('aria-hidden','true');
      save.querySelector('.passport-save-pending-label')?.removeAttribute('aria-hidden');
    }else{
      delete save.dataset.passportSaving;save.removeAttribute('aria-busy');
      save.querySelector('.passport-save-resting-v621')?.removeAttribute('aria-hidden');
      save.querySelector('.passport-save-pending-label')?.setAttribute('aria-hidden','true');
    }
  }
  function passportEditor(container,title,controls,content){
    const tr=passportCopyV500,dialog=document.createElement('dialog');
    dialog.className='passport-editor';dialog.setAttribute('data-swipe-ignore','');
    dialog.setAttribute('aria-label',title);
    const header=document.createElement('header'),heading=document.createElement('h2');
    heading.textContent=title;heading.tabIndex=-1;heading.autofocus=true;
    const cancel=controls.querySelector('button[type=button]'),save=controls.querySelector('button[type=submit]');
    const origins=[cancel,...content,save].map(node=>{
      const slot=document.createComment('passport');node.before(slot);return [slot,node];
    });
    const text=document.createElement('span');text.className='passport-save-label';text.textContent=tr('Uložiť údaje','Save details');
    save.append(text);header.append(heading,cancel);dialog.append(header,...content,save);
    container.append(dialog);
    dialog.oncancel=event=>{event.preventDefault();if(event.target!==dialog||dialog.hasAttribute('data-native-chip-picker'))return;if(!cancel.disabled)cancel.click();};
    dialog.showModal();
    return ()=>{
      dialog.close();text.remove();
      const rest=save.querySelector('.passport-save-resting-v621');if(rest)rest.replaceWith(...rest.childNodes);save.querySelector('.passport-save-pending-label')?.remove();
      for(const [slot,node] of origins)slot.replaceWith(node);
      dialog.remove();
    };
  }
  function passportEditFields(root,dog,mode,onDone){
    const tr=passportCopyV500, section=root.querySelector('.passport-contact');
    if(!section||section.querySelector('form'))return;
    const viewer=section.querySelector('[data-passport-owner-read]');
    const editButton=section.querySelector('.passport-edit');
    const form=document.createElement('form');form.className='passport-inline-form';form.id='passportOwnerForm';
    const profile=state.data.profile||{};
    const refined=document.documentElement.hasAttribute('data-bella-redesign');let phoneControl;
    const fields=[
      ['full_name',tr('Meno','Name'),'text',profile.full_name,150],
      ['phone',tr('Telefón','Phone'),'tel',profile.phone,40],
    ];
    const grid=document.createElement('div');grid.className='passport-field-grid';form.append(grid);
    for(const [key,label,type,value,config] of fields){
      const wrap=document.createElement('div'), title=document.createElement('label');
      title.textContent=label;title.htmlFor='passportOwner-'+key;wrap.append(title);
      const input=document.createElement(type==='select'||type==='textarea'?type:'input');
      input.id=title.htmlFor;input.name=key;if(input.tagName==='INPUT')input.type=type;
      if(typeof config==='number')input.maxLength=config;
      if(['full_name','phone','birth_date','breed','sex'].includes(key))input.required=true;
      input.value=value??'';wrap.append(input);grid.append(wrap);
      if(refined&&key==='phone'){phoneControl=passportPhoneControl(input,tr);phoneControl.sync(value);}
    }
    const actions=section.querySelector('.passport-header-actions');
    const save=actions.querySelector('[type=submit]'),cancel=actions.querySelector('[type=button]');
    const message=document.createElement('p');message.setAttribute('role','status');
    form.append(message);
    const account=bellaAccountV450(),current=()=>root.isConnected&&account===bellaAccountV450()&&passportDogV500()?.id===dog.id;
    let closeEditor;
    const restore=()=>{closeEditor?.();form.remove();actions.hidden=true;viewer.hidden=false;editButton.hidden=false;if(onDone)onDone();else editButton.focus({preventScroll:true});};
    const modalEditor=refined&&!!root.querySelector('[data-bellin-passport-fields]');
    cancel.onclick=restore;actions.hidden=false;editButton.hidden=true;viewer.hidden=!modalEditor;viewer.before(form);
    if(modalEditor){
      const email=document.createElement('label'),value=document.createElement('input'),hint=document.createElement('small');
      email.textContent=tr('E-mail','Email');value.readOnly=true;value.value=state.session?.user?.email||'';
      hint.textContent=tr('E-mail je súčasťou prihlasovacieho účtu.','Email is part of your sign-in account.');
      email.append(value,hint);grid.append(email);
      closeEditor=passportEditor(section,tr('Kontaktné údaje majiteľa','Owner contact details'),actions,[form]);
      const name=form.elements.full_name,phone=form.elements.phone;
      const invalid=field=>field===name?!name.value.trim():!/^[+][1-9]\d{7,14}$/.test(phoneControl.number());
      const feedback=field=>field===name?tr('Zadajte meno majiteľa.','Enter the owner name.'):tr('Zadajte platné telefónne číslo.','Enter a valid phone number.');
      for(const field of [name,phone]){
        field.addEventListener('blur',()=>{if(invalid(field))message.textContent=feedback(field);else if(message.textContent===feedback(field))message.textContent='';});
        field.addEventListener('input',()=>{if(message.textContent===feedback(field))message.textContent='';});
      }
    }
    if(!closeEditor)cancel.focus({preventScroll:true});
    animatePassportIcon(save);
    form.onsubmit=async event=>{
      event.preventDefault();if(!current()||save.disabled)return;
      const inputs=Object.fromEntries(new FormData(form)),v=key=>String(inputs[key]||'').trim();
      if(closeEditor&&!v('full_name')){message.textContent=tr('Zadajte meno majiteľa.','Enter the owner name.');return;}
      if(closeEditor&&!/^[+][1-9]\d{7,14}$/.test(phoneControl.number())){message.textContent=tr('Zadajte platné telefónne číslo.','Enter a valid phone number.');return;}
      save.disabled=cancel.disabled=true;passportSavePending(save,true);
      message.textContent='';
      try{
        const body={action:'save_profile',full_name:v('full_name'),phone:phoneControl?phoneControl.number():v('phone')};
        customerMutationRevisionV145++;
        const result=await api(body);if(!current())return;
        Object.assign(state.data.profile,{full_name:result?.data?.full_name??body.full_name,phone:result?.data?.phone??body.phone});
        const {full_name,phone}=state.data.profile;
        const values=viewer.querySelectorAll('dd');
        values[0].textContent=full_name||'—';if(refined)passportPhoneRead(values[1],phone);else values[1].textContent=phone||'—';
        restore();animatePassportIcon(editButton,true);
        toast(tr('Údaje sú uložené.','Details saved.'));
      }catch(error){if(current())message.textContent=error?.message||tr('Údaje sa nepodarilo uložiť.','Could not save your details.');}
      finally{save.disabled=cancel.disabled=false;passportSavePending(save,false);}
    };
  }
  function bindBellinWeightPicker(form,input,current){
    if(!form.hasAttribute('data-passport-top-card')||!input||input.tagName==='SELECT')return;
    const tr=passportCopyV500,page=form.closest('#customerPassportPageV500');
    input.readOnly=true;input.setAttribute('aria-haspopup','dialog');
    const open=()=>{
      if(input.disabled||!current()||!page||page.querySelector('[data-passport-weight-dialog]'))return;
      const dialog=document.createElement('dialog');dialog.dataset.passportWeightDialog='';
      const heading=document.createElement('h3');heading.textContent=tr('Váha','Weight');
      heading.id='bellinWeightTitle';dialog.setAttribute('aria-labelledby',heading.id);
      const values=document.createElement('div');values.className='bellin-weight-columns';
      const original=Number(input.value.replace(',','.'));
      const select=(title,choices)=>{const label=document.createElement('label'),control=document.createElement('select');control.size=3;label.textContent=title;control.setAttribute('aria-label',title);control.append(...choices.map(([value,copy])=>new Option(copy,value)));label.append(control);values.append(label);return control;};
      const kg=select(tr('Kilogramy','Kilograms'),Array.from({length:101},(_,i)=>[String(i),String(i)+' kg']));
      const decimalSeparator=tr(',','.');
      const decimals=Array.from({length:10},(_,i)=>[String(i/10),decimalSeparator+i]);
      const remainder=Number.isFinite(original)&&original>0&&original<100?Number((original-Math.floor(original)).toFixed(6)):0;
      if(remainder&&!decimals.some(([v])=>Number(v)===remainder)){decimals.push([String(remainder),decimalSeparator+String(remainder).slice(2)]);decimals.sort((a,b)=>Number(a[0])-Number(b[0]));}
      const fraction=select(tr('Desatinná časť','Decimal part'),decimals);
      kg.value=String(Number.isFinite(original)&&original>=0?Math.min(100,Math.floor(original)):0);
      fraction.value=String(remainder);
      const actions=document.createElement('div');actions.className='bellin-weight-actions';
      const action=(copy,doIt)=>{const b=document.createElement('button');b.type='button';b.textContent=copy;b.addEventListener('click',doIt);actions.append(b);return b;};
      action(tr('Bez údaja','Clear weight'),()=>{if(current())input.value='';dialog.close()});
      action(tr('Zrušiť','Cancel'),()=>dialog.close());
      const confirm=action(tr('Použiť','Apply'),()=>{if(!current()||confirm.disabled)return;input.value=String(Number((Number(kg.value)+Number(fraction.value)).toFixed(6)));dialog.close()});
      let touched=false;
      const sync=()=>{const max=kg.value==='100';if(max)fraction.value='0';fraction.disabled=max;confirm.disabled=(!touched&&(!input.value||original>100))||Number(kg.value)+Number(fraction.value)<.1;};
      const changed=()=>{touched=true;sync()};kg.addEventListener('change',changed);fraction.addEventListener('change',changed);sync();
      dialog.append(heading,values,actions);page.append(dialog);
      dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
      dialog.addEventListener('close',()=>{dialog.remove();if(current()&&!input.disabled)input.focus({preventScroll:true})},{once:true});
      dialog.showModal();kg.focus();
      for(const wheel of [kg,fraction])wheel.selectedOptions[0]?.scrollIntoView({block:'nearest'});
    };
    input.onclick=open;
    input.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
  }
  function passportNoteHint(key){
    return key==='allergies'?passportCopyV500('Ak má psík alergie alebo iné zdravotné obmedzenia, napíšte nám ich sem.','Tell us about any allergies or other health restrictions your dog has.'):passportCopyV500('Zatiaľ nešpecifikované','Not specified yet');
  }
  function passportNoteReadHint(key,fieldsPilot){return fieldsPilot?passportCopyV500('Neuveden\u00e9','Not specified'):passportNoteHint(key);}
  // v615: owner-reported dietary restrictions; human-readable storage in the existing care field.
  // Only our explicit, recognized format is parsed. Legacy free text stays verbatim.
  const passportAllergenOptionsV615=[['Kuracie','Chicken'],['Hovädzie','Beef'],['Mliečne výrobky','Dairy'],['Pšenica / lepok','Wheat / gluten'],['Jahňacie','Lamb'],['Sója','Soy'],['Ryby','Fish'],['Bravčové','Pork'],['Kukurica','Corn'],['Ryža','Rice']];
  function passportAllergenParseV615(value){
    const raw=typeof value==='string'?value.trim():'';
    if(!raw)return {mode:'unknown',tags:[],note:'',raw};
    if(raw==='Žiadne')return {mode:'none',tags:[],note:'',raw};
    const match=/^Alergény: ([^\n]+)(?:\nPoznámka: ([\s\S]+))?$/.exec(raw);
    if(match){const tags=match[1].split(' · ');if(tags.length===new Set(tags).size&&tags.every(t=>passportAllergenOptionsV615.some(([key])=>key===t)))return {mode:'has',tags,note:match[2]||'',raw};}
    return {mode:'has',tags:[],note:raw,raw};
  }
  function passportAllergenSerializeV615(mode,tags,note){
    if(mode==='unknown')return '';
    if(mode==='none')return 'Žiadne';
    const chosen=passportAllergenOptionsV615.map(([key])=>key).filter(key=>tags.includes(key));
    const details=String(note||'').trim();
    return chosen.length?'Alergény: '+chosen.join(' · ')+(details?'\nPoznámka: '+details:''):details;
  }
  function passportAllergenEditorV615(input,changed){
    const tr=passportCopyV500,initial=passportAllergenParseV615(input.value);
    const panel=document.createElement('div');panel.className='passport-allergen-editor';
    const status=document.createElement('div');status.className='passport-allergen-status';status.setAttribute('role','group');status.setAttribute('aria-label',tr('Alergie a obmedzenia','Allergies and restrictions'));
    const options=document.createElement('div');options.className='passport-allergen-options';options.setAttribute('role','group');options.setAttribute('aria-label',tr('Vyberte alergény','Select allergens'));
    let mode=initial.mode,tags=new Set(initial.tags),other=!!initial.note,dirty=false;
    const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed','false');b.addEventListener('click',fn);return b;};
    const setMode=value=>{mode=value;dirty=true;draw();};
    const none=button(tr('Žiadne','None'),()=>setMode('none')),has=button(tr('Má alergie alebo obmedzenia','Has allergies or restrictions'),()=>setMode('has'));
    status.append(none,has);
    const tagButtons=passportAllergenOptionsV615.map(([key,en])=>{const b=button(tr(key,en),()=>{dirty=true;if(tags.has(key))tags.delete(key);else tags.add(key);draw();});b.dataset.allergen=key;options.append(b);return [key,b];});
    const custom=button(tr('Iné – dopíšem','Other – add a note'),()=>{dirty=true;other=!other;draw();});custom.dataset.allergenOther='';options.append(custom);
    const hint=document.createElement('small');hint.textContent=tr('Môžete vybrať viac možností.','You can select more than one option.');
    panel.append(status,hint,options);input.before(panel);input.value=initial.note;
    const originalPlaceholder=input.placeholder;input.placeholder=tr('Doplňte alergie alebo zdravotné obmedzenia.','Add allergies or health restrictions.');
    function draw(){none.setAttribute('aria-pressed',String(mode==='none'));has.setAttribute('aria-pressed',String(mode==='has'));options.hidden=hint.hidden=mode!=='has';
      for(const [key,b] of tagButtons)b.setAttribute('aria-pressed',String(tags.has(key)));
      custom.setAttribute('aria-pressed',String(other));input.hidden=mode!=='has'||!other;changed?.();}
    const onInput=()=>{dirty=true;};input.addEventListener('input',onInput);draw();
    return {value:()=>dirty?passportAllergenSerializeV615(mode,[...tags],other?input.value:''):initial.raw,
      unchanged:()=>!dirty,valid:()=>mode!=='has'||tags.size>0||(other&&!!input.value.trim()),
      dispose:raw=>{input.removeEventListener('input',onInput);panel.remove();input.hidden=false;input.placeholder=originalPlaceholder;input.value=raw??initial.raw;}};
  }
  function passportRenderAllergensV615(button,value){
    const tr=passportCopyV500,parsed=passportAllergenParseV615(value);
    button.replaceChildren();if(parsed.tags.length){const tags=document.createElement('span');tags.className='passport-allergen-tags';for(const key of parsed.tags){const item=document.createElement('span'),english=passportAllergenOptionsV615.find(([label])=>label===key)?.[1];item.textContent=tr(key,english);tags.append(item);}button.append(tags);}
    if(parsed.note||!parsed.tags.length){const note=document.createElement('span');note.className='passport-allergen-note';note.textContent=parsed.mode==='none'?tr('Žiadne','None'):parsed.note||tr('Neuvedené','Not specified');button.append(note);}
  }
  // Enhance the existing fields in place. FormData, the four guide steps
  // and the independent microchip transaction keep their original owners.
  function dogEditorLayout(form,tr){
    const birth=form.elements.birth_date;
    const fields=form.querySelector('[data-passport-dog-fields]');
    const basic=fields.querySelector('dl');
    const note=form.querySelector('label[for=passportPreview-allergies]'),oldNote=note.textContent;
    const photo=form.querySelector('[data-passport-action=photo]'),oldPhoto=photo?.textContent;
    const slot=document.createComment('weight'),weight=form.elements.weight_kg.closest('.passport-preview-data-tile');
    weight.before(slot);basic.append(weight);
    note.textContent=tr('Alergie a zdravotné obmedzenia','Allergies and health restrictions');
    if(photo)photo.textContent=tr('Zmeniť fotku','Change photo');
    const wasRequired=birth.required;birth.required=false;
    const label=form.querySelector('[data-preview-date-label]');
    label.parentElement.toggleAttribute('data-native-birth',birth.type==='date');
    form.classList.add('dog-record-edit');
    return ()=>{
      form.classList.remove('dog-record-edit');
      slot.replaceWith(weight);birth.required=wasRequired;label.parentElement.removeAttribute('data-native-birth');
      note.textContent=oldNote;
      if(photo)photo.textContent=oldPhoto;
    };
  }
  function bindPassportDogEditV508(root,dog){
    const tr=passportCopyV500,form=root.querySelector('.passport-identity-preview-form');
    if(!form||form.dataset.editing==='true')return;
    const pencil=form.querySelector('[data-passport-action=details]'),cancel=form.querySelector('[data-preview-cancel]'),save=form.querySelector('[type=submit]');
    const message=form.querySelector('[data-passport-dog-status]');
    const editors=[...form.querySelectorAll('[data-preview-edit] :is(input,select,textarea)')];
    const account=bellaAccountV450(),current=()=>root.isConnected&&account===bellaAccountV450()&&passportDogV500()?.id===dog.id;
    const start=editors.map(el=>el.value);
    const modal=form.hasAttribute('data-bellin-passport-fields')&&!form.closest('[data-assigned-guide]');
    let closeEditor,allergenEditor,restoreLayout;
    const updateValues=values=>editors.forEach(el=>{
      const read=el.closest('[data-preview-edit]')?.previousElementSibling;
      if(read?.matches('[data-preview-read]')){
        const note=form.hasAttribute('data-passport-top-card')&&el.tagName==='TEXTAREA';
        read.toggleAttribute('data-note-empty',note&&!values[el.name]);
        const summary=read.querySelector('[data-pair-summary]');
        if(summary){
          summary.textContent=values[el.name]||'—';
          for(const pill of read.querySelectorAll('[data-pair-value]'))pill.dataset.selected=String(pill.dataset.pairValue===el.value);
        }else read.textContent=values[el.name]||(note?passportNoteReadHint(el.name,form.hasAttribute('data-bellin-passport-fields')):'—');
      }
    });
    const renderDate=()=>{const el=form.querySelector('input[type=date]');form.querySelector('[data-preview-date-label]').textContent=el.value?skDate(el.value):form.classList.contains('dog-record-edit')?tr('dd.mm.rrrr','dd.mm.yyyy'):'—';};
    const setEditing=show=>{
      if(!show)restoreLayout?.();
      if(!show&&allergenEditor){const input=form.elements.allergies;allergenEditor.dispose(input.value);allergenEditor=null;}
      if(!show&&closeEditor){
        form.querySelector('[data-passport-private-chip-mount]')?.dispatchEvent(new Event('passport-edit-end'));
        closeEditor();closeEditor=null;
      }
      const profileBounds=show&&modal&&form.hasAttribute("data-profile-summary")?form.querySelector(".passport-portrait").getBoundingClientRect():null;
      form.dataset.editing=String(show);
      message.textContent='';
      for(const node of form.querySelectorAll('[data-preview-edit]'))node.hidden=!show;
      for(const node of form.querySelectorAll('[data-preview-read]'))node.classList.toggle('preview-value-hidden',show);
      for(const el of editors)el.disabled=!show;
      pencil.setAttribute('aria-expanded',String(show));pencil.hidden=show;
      if(show&&form.hasAttribute('data-bellin-passport-fields'))restoreLayout=dogEditorLayout(form,tr);
      if(show&&modal){
        const fields=form.querySelector('[data-passport-dog-fields]');
        const portrait=form.querySelector('.passport-portrait'),tools=form.querySelector('.passport-portrait-tools');
        const bounds=profileBounds||portrait.getBoundingClientRect(),placeholder=document.createElement('div');
        placeholder.className='passport-editor-portrait-placeholder';placeholder.setAttribute('aria-hidden','true');
        placeholder.style.height=bounds.height+'px';portrait.before(placeholder);
        const dismiss=passportEditor(fields.parentElement,tr('Údaje psíka','Dog details'),form.querySelector('.passport-header-actions'),[portrait,tools,fields,message]);
        const dialog=fields.closest('dialog');dialog.dataset.passportPhotoEditor='';reservePassportSaveV621(dialog.querySelector(':scope > button[type=submit]'));
        const photoFrame=document.createElement('div');photoFrame.className='passport-editor-photo-frame';
        portrait.before(photoFrame);photoFrame.append(portrait,tools);
        form.disposePhotoEditorV605=()=>closePassportPhotoLayersV605(dialog);
        // Keep both notes in the dialog's scroll flow, including long placeholders.
        const notes=fields.querySelectorAll('textarea');
        const fit=event=>{
          for(const note of notes){
            if(event&&event.target!==note)continue;
            if(note.hidden){note.closest('dd').style.removeProperty('--note-height');continue;}
            const cell=note.closest('dd');
            cell.style.removeProperty('--note-height');
            // Measure against current text, reserving room for the empty multiline hint.
            note.style.height='auto';
            cell.style.setProperty('--note-height',Math.max(96,note.scrollHeight+2)+'px');
            note.style.height='';
          }
        };
        if(form.hasAttribute('data-bellin-passport-fields'))allergenEditor=passportAllergenEditorV615(form.elements.allergies,()=>fit());
        fit();
        fields.addEventListener('input',fit);
        const observer=new ResizeObserver(([entry])=>{
          if(entry.contentRect.width!==width){width=entry.contentRect.width;fit();}
        });
        let width=fields.clientWidth;
        observer.observe(fields);
        closeEditor=()=>{
          observer.disconnect();
          fields.removeEventListener('input',fit);
          form.disposePhotoEditorV605?.();delete form.disposePhotoEditorV605;
          dismiss();placeholder.remove();
        };
      }else if(show&&form.hasAttribute('data-bellin-passport-fields')&&form.closest('[data-assigned-guide=details]')){
        allergenEditor=passportAllergenEditorV615(form.elements.allergies);
      }
      animatePassportIcon(show?save:pencil);
      if(!show||!modal)(show?save:pencil).focus({preventScroll:true});
    };
    for(const select of form.querySelectorAll('[data-passport-inline-select] select')){
      const display=select.parentElement.querySelector('[data-preview-selected]');
      const draw=()=>{
        display.textContent=select.selectedOptions[0]?.textContent||'—';
        for(const button of select.parentElement.querySelectorAll('[data-choice]'))button.setAttribute('aria-pressed',String(select.value===button.dataset.choice));
      };
      for(const button of select.parentElement.querySelectorAll('[data-choice]')){
        if(modal){
          button.onpointerdown=()=>button.setAttribute('data-pointer-focus','');
          button.onkeydown=button.onblur=()=>button.removeAttribute('data-pointer-focus');
        }
        button.onclick=()=>{
          if(select.disabled)return;
          select.value=select.value===button.dataset.choice&&select.name==='neutered'?'':button.dataset.choice;draw();
        };
      }
      select.onchange=draw;draw();
    }
    bindBellinWeightPicker(form,form.elements.weight_kg,current);
    const birth=form.elements.birth_date;
    if(modal&&birth.type!=='date'){
      birth.placeholder='YYYY-MM-DD';
      birth.pattern='[0-9]{4}-[0-9]{2}-[0-9]{2}';
    }
    setEditing(true);renderDate();
    if(modal){
      const errorFor=field=>{
        const value=String(field.value||'').trim();
        if(['customer_name','breed','sex'].includes(field.name)&&!value)return tr('Doplňte tento údaj.','Enter this detail.');
        if(field===birth&&value&&(!field.validity.valid||value>bratislavaToday()||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)))return tr('Skontrolujte dátum narodenia.','Check the birth date.');
        return '';
      };
      for(const field of editors){
        let shown='';
        field.addEventListener('blur',()=>{const error=errorFor(field);if(error){shown=error;message.textContent=error;}else if(message.textContent===shown)message.textContent='';});
        field.addEventListener('input',()=>{if(shown&&message.textContent===shown)message.textContent='';});
      }
    }
    birth.oninput=birth.onchange=renderDate;
    cancel.onclick=()=>{if(!current())return;editors.forEach((el,i)=>{el.value=start[i];});setEditing(false);};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!current()||save.disabled||form.dataset.editing!=='true')return;
      if(form.closest('[data-assigned-guide=details]')&&form.dataset.dogGuideStep!=='4')return;
      const inputs=new FormData(form),v=key=>String(inputs.get(key)||'').trim();
      if(allergenEditor&&(!allergenEditor.valid()||allergenEditor.value().length>3000)){message.textContent=tr('Vyberte alergén alebo doplňte vlastný údaj (najviac 3000 znakov).','Select an allergen or add details (up to 3000 characters).');return;}
      if(inputs.has('customer_name')&&!v('customer_name')){
        message.textContent=tr('Zadajte meno psíka.','Enter the dog’s name.');return;
      }
      if(modal&&birth.type!=='date'&&v('birth_date')){
        const parsed=new Date(v('birth_date')+'T00:00:00Z');
        if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==v('birth_date')){
          message.textContent=tr('Zadajte platný dátum narodenia (RRRR-MM-DD).','Enter a valid birth date (YYYY-MM-DD).');return;
        }
      }
      if((!form.hasAttribute('data-bellin-passport-fields')&&!v('birth_date'))||!v('breed')||!v('sex')){
        message.textContent=form.hasAttribute('data-bellin-passport-fields')?tr('Doplňte plemeno a pohlavie psíka.','Enter breed and sex.'):tr('Doplňte dátum narodenia, plemeno a pohlavie psíka.','Enter birth date, breed and sex.');return;
      }
      const weightText=v('weight_kg').replace(',','.'),weight=weightText?Number(weightText):null;
      if((weightText&&(!/^\d+(?:\.\d+)?$/.test(weightText)||weight<.1||weight>150))||v('birth_date')>bratislavaToday()){
        message.textContent=tr('Skontrolujte dátum narodenia a váhu (0,1 až 150 kg).','Check birth date and weight (0.1 to 150 kg).');return;
      }
      const temperamentEditor=editors.find(el=>el.name==='temperament');
      // An untouched field is not an instruction to overwrite a newer authoritative note.
      const refreshTemperament=form.hasAttribute('data-bellin-passport-fields')&&(!inputs.has('temperament')||v('temperament')===String(start[editors.indexOf(temperamentEditor)]??'').trim());
      const refreshAllergies=!!allergenEditor&&allergenEditor.unchanged();
      const body={action:'save_dog',dog_id:dog.id,dog_name:passportDogV500().name,
        ...(inputs.has('customer_name')?{customer_name:v('customer_name')} : {}),birth_date:v('birth_date'),age_text:dogAgeText(v('birth_date'))||'',breed:v('breed'),weight_kg:weight,sex:v('sex'),neutered:v('neutered')===''?null:v('neutered')==='true',allergies:allergenEditor?allergenEditor.value():v('allergies'),temperament:v('temperament'),care_fields_version:2};
      save.disabled=cancel.disabled=true;passportSavePending(save,true);
      message.textContent='';
      try{
        if(refreshTemperament||refreshAllergies){
          // Existing v2 API requires both care fields. Preserve a fresher untouched authorized note; an explicit owner edit uses the submitted text.
          const owner=state.session?.user?.id,latest=await api();
          if(!current()||owner!==state.session?.user?.id)return;
          const fresh=latest?.dogs?.find(item=>Number(item.id)===dog.id);
          if(latest?.profile?.status!=='active'||passportScopeV623(latest,dog.id).passport_vaccine_pilot_dog_id!==dog.id||passportScopeV623(latest,dog.id).passport_classmates_and_name!==true||!fresh||!Object.hasOwn(fresh,'temperament')||!(fresh.temperament===null||typeof fresh.temperament==='string'&&fresh.temperament===fresh.temperament.trim()&&fresh.temperament.length<=3000))
            throw Error(tr('Nepodarilo sa overiť aktuálne údaje psíka. Skúste znova.','Could not verify the current dog details. Try again.'));
          if(refreshTemperament)body.temperament=fresh.temperament;
          if(refreshAllergies){if(!(fresh.allergies===null||typeof fresh.allergies==='string'&&fresh.allergies.length<=3000))throw Error(tr('Nepodarilo sa overiť aktuálne alergie.','Could not verify current allergies.'));body.allergies=fresh.allergies??'';}
        }
        customerMutationRevisionV145++;
        const result=await api(body);
        if(!current())return;
        const customerName=result?.data?.customer_name;
        if(inputs.has('customer_name')&&typeof customerName!=='string')throw new Error(tr('Meno sa nepodarilo uložiť.','The name could not be saved.'));
        Object.assign(passportDogV500(),{...(customerName?{name:customerName,customer_name:customerName}:{}),birth_date:body.birth_date,age_text:body.age_text,breed:body.breed,weight_kg:body.weight_kg,sex:body.sex,neutered:body.neutered,allergies:body.allergies,temperament:body.temperament});
        if(temperamentEditor&&refreshTemperament)temperamentEditor.value=body.temperament??'';
        if(allergenEditor)form.elements.allergies.value=body.allergies;
        updateValues({customer_name:customerName,breed:body.breed,sex:form.elements.sex.selectedOptions[0]?.textContent,
          birth_date:skDate(body.birth_date),weight_kg:body.weight_kg==null?'':body.weight_kg+' kg',
          neutered:form.elements.neutered.selectedOptions[0]?.textContent,allergies:body.allergies,temperament:body.temperament});
        form.dataset.passportTone=body.sex;
        if(root.dataset.passportVisualTone)root.dataset.passportVisualTone=body.sex;
        for(const [index,el] of editors.entries())start[index]=el.value;
        setEditing(false);
        renderBellinPassportProfileSummary(form,passportDogV500());
        if(customerName)renderDog();
        animatePassportIcon(pencil,true);
        toast(tr('Údaje sú uložené.','Details saved.'));
        form.dispatchEvent(new Event('bellin-details-saved'));
      }catch(error){if(current())message.textContent=error?.message||tr('Údaje sa nepodarilo uložiť.','Could not save your details.');}
      finally{save.disabled=cancel.disabled=false;passportSavePending(save,false);}
    };
  }
  function renderBellinPassportProfileSummary(form,dog){
    if(!form?.hasAttribute('data-bellin-passport-fields')||!dog)return;
    const tr=passportCopyV500;
    let caption=form.querySelector('.passport-profile-caption');
    if(!caption){
      caption=document.createElement('div');caption.className='passport-profile-caption';form.querySelector('.passport-portrait').after(caption);
    }
    const node=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=value;return n;};
    const name=node('strong','profile-name',dog.name||tr('Neuvedené','Not specified'));
    const sex=dog.sex==='female'?tr('Fenka','Female'):dog.sex==='male'?tr('Pes','Male'):'';
    const neutered=dog.neutered===true?tr(dog.sex==='female'?'Sterilizovaná':dog.sex==='male'?'Kastrovaný':'Kastrácia: áno','Neutered / spayed'):dog.neutered===false?tr('Kastrácia: nie','Not neutered / spayed'):'';
    const breed=node('span','profile-breed',[dog.breed,sex,neutered].filter(Boolean).join(' · ')||'—');
    const factRow=document.createElement('div');factRow.className='profile-facts';
    const age=dogAgeParts(dog.birth_date),en=document.documentElement.lang==='en';
    const ageLabel=!age?'—':en?(age.months<12?(age.months===0?'Under 1 month':age.months+' month'+(age.months===1?'':'s')):age.years+' year'+(age.years===1?'':'s')):dogAgeText(dog.birth_date);
    const weight=dog.weight_kg==null||dog.weight_kg===""||!Number.isFinite(Number(dog.weight_kg))?'—':new Intl.NumberFormat(en?'en':'sk',{maximumFractionDigits:6}).format(Number(dog.weight_kg))+' kg';
    for(const [label,value] of [[tr('Vek','Age'),ageLabel],[tr('Váha','Weight'),weight],[tr('Narodenie','Birthdate'),dog.birth_date?skDate(dog.birth_date):'—']]){
      const cell=document.createElement('div');cell.append(node('small','',label),node('strong','',value||'—'));factRow.append(cell);
    }
    caption.replaceChildren(name,breed,factRow);
    const notes=form.querySelector('[data-chip-allergies-row]');
    for(const [key,label,klass] of [['temperament',tr('Povaha','Temperament'),'profile-temperament-edit'],['allergies',tr('Alergie a zdravotné obmedzenia','Allergies and health restrictions'),'profile-allergy-edit']]){
      const read=notes?.querySelector('[data-passport-note-key='+key+'] [data-preview-read]');
      if(!read)continue;
      let button=read;
      if(read.tagName!=='BUTTON'){
        button=document.createElement('button');button.type='button';button.className=klass;button.dataset.previewRead='';
        button.addEventListener('pointerdown',()=>{button.dataset.pointerFocus='';});
        button.addEventListener('keydown',()=>delete button.dataset.pointerFocus);
        button.addEventListener('click',()=>form.querySelector('[data-passport-action=details]')?.click());
        read.replaceWith(button);
      }
      const value=typeof dog[key]==='string'?dog[key].trim():'';
      button.toggleAttribute('data-note-empty',!value);
      if(key==='allergies')passportRenderAllergensV615(button,value);else button.textContent=value||tr('Neuvedené','Not specified');
      button.setAttribute('aria-label',label+': '+button.textContent+' · '+tr('Upraviť','Edit'));
    }
    form.setAttribute('data-profile-summary','');
  }
  function bindPassportReminders(root,dog){
    const tr=passportCopyV500,account=bellaAccountV450(),key='chv_passport_private_notes_v506:'+account+':'+dog.id;
    const form=root.querySelector('.passport-reminders form'), list=root.querySelector('.passport-reminder-list'), empty=root.querySelector('.passport-reminder-empty');
    const textarea=form.querySelector('textarea'),notice=form.querySelector('[role=status]'),toggle=root.querySelector('[data-passport-action=reminders]');
    const writeList=()=>{list.replaceChildren();for(const line of textarea.value.split(/\r?\n/).map(x=>x.replace(/^\s*[-•]\s*/,'').trim()).filter(Boolean)){
      const item=document.createElement('li');item.textContent=line;list.append(item);
    }empty.hidden=list.childElementCount>0;};
    try{textarea.value=(localStorage.getItem(key)||'').slice(0,1000);}catch{}
    writeList();
    toggle.setAttribute('aria-expanded','false');
    const controls=root.querySelector('.passport-reminders .passport-header-actions');
    const edit=active=>{form.hidden=controls.hidden=!active;list.hidden=active;empty.hidden=active||list.childElementCount>0;toggle.hidden=active;if(active&&textarea.value&&!textarea.value.startsWith('• '))textarea.value='• '+textarea.value;toggle.setAttribute('aria-expanded',String(active));};
    // Mirror just the bullet ink. Native selection, wrapping and IME stay with the textarea.
    const marks=document.createElement('span');
    marks.className='reminder-marks';marks.setAttribute('aria-hidden','true');
    textarea.after(marks);
    const paintMarks=()=>{
      marks.replaceChildren();
      for(const line of textarea.value.split('\n')){
        const row=document.createElement('span');
        if(line.startsWith('•')){
          const dot=document.createElement('b');dot.textContent='•';
          row.append(dot,line.slice(1));
        }else row.textContent=line;
        marks.append(row);
      }
      marks.scrollTop=textarea.scrollTop;
    };
    toggle.onclick=()=>{edit(true);paintMarks();controls.querySelector('button').focus({preventScroll:true});};
    textarea.addEventListener('focus',()=>{if(!textarea.value)textarea.value='• ';paintMarks();});
    textarea.addEventListener('input',paintMarks);
    textarea.addEventListener('scroll',()=>{marks.scrollTop=textarea.scrollTop;});
    textarea.addEventListener('keydown',event=>{
      if(event.key!=='Enter'||event.isComposing||event.shiftKey)return;
      event.preventDefault();
      if(textarea.value.length-textarea.selectionEnd+textarea.selectionStart<=997){textarea.setRangeText('\n• ',textarea.selectionStart,textarea.selectionEnd,'end');paintMarks();}
    });
    controls.querySelector('[data-preview-cancel]').onclick=()=>{try{textarea.value=(localStorage.getItem(key)||'').slice(0,1000);}catch{}notice.textContent='';edit(false);toggle.focus({preventScroll:true});};
    form.onsubmit=event=>{event.preventDefault();
      if(!root.isConnected||account!==bellaAccountV450()||passportDogV500()?.id!==dog.id)return;
      try{if(textarea.value.replace(/[•\s]/g,''))localStorage.setItem(key,textarea.value.slice(0,1000));else localStorage.removeItem(key);}
      catch{notice.textContent=tr('Na tomto zariadení sa poznámku nepodarilo uložiť.','Could not save this note on this device.');return;}
      writeList();edit(false);toggle.focus({preventScroll:true});
    };
  }
  // Monthly totals are authoritative; dated completed visits fill only months without a total.
  // No reservation, pass purchase or billing rows enter the chart.
  function bellaVisitYearSourceV595(dog,today){
    const totals=new Map(),visits=new Map(),seen=new Set(),currentYear=today.slice(0,4);
    for(const item of state.data.monthly_totals||[]){
      const key=String(item.month||'').slice(0,7),count=Number(item.visits);
      if(Number(item.dog_id)===Number(dog.id)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(key)&&key<=today.slice(0,7)&&item.visits!=null&&Number.isInteger(count)&&count>=0)totals.set(key,count);
    }
    for(const item of state.data.visits||[]){
      const date=String(item.visit_date||'').slice(0,10),key=date.slice(0,7);
      if(Number(item.dog_id)!==Number(dog.id)||date>today||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||seen.has(date))continue;
      const parsed=new Date(date+'T12:00:00Z');if(!Number.isFinite(parsed.valueOf())||parsed.toISOString().slice(0,10)!==date)continue;
      seen.add(date);const dates=visits.get(key)||[];dates.push(date);visits.set(key,dates);
    }
    const years=[...new Set([currentYear,...[...totals.keys(),...visits.keys()].map(k=>k.slice(0,4))])].sort().reverse();
    return {totals,visits,years};
  }
  function bellaVisitYearContentV595(source,today,year,view="both"){
    const tr=passportCopyV500,locale=tr('sk-SK','en'),{totals,visits}=source;
    const labels=tr('Jan Feb Mar Apr Máj Jún Júl Aug Sep Okt Nov Dec','Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec').split(' ');
    const data=labels.map((short,i)=>{
      const key=year+'-'+String(i+1).padStart(2,'0'),future=key>today.slice(0,7),dates=visits.get(key)||[];
      const name=new Intl.DateTimeFormat(locale,{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(Number(year),i,1)));
      return {short,name,dates,count:future?null:totals.get(key)??(dates.length||null),future};
    });
    const known=data.filter(row=>row.count!==null),sum=known.reduce((n,row)=>n+row.count,0),unknown=data.some(row=>!row.future&&row.count===null),future=data.some(row=>row.future);
    // An imported monthly total without corresponding completed dates cannot establish a weekday.
    const covered=sum>0&&known.every(row=>row.dates.length===row.count),days=new Map();
    if(covered)for(const row of known)for(const date of row.dates){
      const weekday=new Date(date+'T12:00:00Z').getUTCDay();days.set(weekday,(days.get(weekday)||0)+1);
    }
    const peak=Math.max(0,...days.values()),common=[...days].filter(([,n])=>n===peak).map(([day])=>day).sort((a,b)=>(a+6)%7-(b+6)%7);
    const weekdays=common.map(day=>new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,0,4+day))));
    const shortDays=tr('Ne Po Ut St Št Pi So','Sun Mon Tue Wed Thu Fri Sat').split(' ');
    const titleCase=word=>word.charAt(0).toLocaleUpperCase(locale)+word.slice(1);
    const weekday=common.length>1?common.map(day=>shortDays[day]).join(' / '):weekdays.length?titleCase(weekdays[0]):'—';
    const max=Math.max(1,...known.map(row=>row.count)),barWidth=15,x=i=>14+26.5*i,base=105;
    const stateLabel=row=>row.future?tr('Budúci mesiac','Future month'):row.count===null?tr('Bez údajov','No data'):String(row.count);
    const bars=data.map((row,i)=>{
      const cx=x(i),label=stateLabel(row),status=row.future?'future':row.count===null?'unknown':row.count===0?'zero':'value';
      const h=row.count!==null&&row.count>0?Math.max(3,76*row.count/max):0;
      const mark=status==='value'?'<rect class="passport-visit-bar-v595" x="'+(cx-barWidth/2)+'" y="'+(base-h)+'" width="'+barWidth+'" height="'+h+'" rx="2.5"/><text class="passport-visit-count-v595" x="'+cx+'" y="'+(base-h-5)+'" text-anchor="middle">'+row.count+'</text>':status==='zero'?'<line class="passport-visit-zero-v595" x1="'+(cx-barWidth/2)+'" x2="'+(cx+barWidth/2)+'" y1="'+base+'" y2="'+base+'"/>':'<text class="passport-visit-missing-v595" x="'+cx+'" y="'+base+'" text-anchor="middle">'+(status==='future'?'·':'—')+'</text>';
      return '<g data-visit-month-v595="'+(i+1)+'" data-state="'+status+'" data-count="'+(row.count??'')+'"><title>'+esc(titleCase(row.name)+': '+label)+'</title>'+mark+'<text class="passport-visit-month-v595" x="'+cx+'" y="121" text-anchor="middle">'+esc(row.short)+'</text></g>';
    }).join('');
    if(view!=='chart'){
      // Count each recorded month once. Never infer individual dates from aggregates.
      const keys=[...new Set([...totals.keys(),...visits.keys()])].sort();
      const countFor=k=>totals.get(k)??visits.get(k)?.length;
      const lifetime=keys.reduce((total,k)=>total+countFor(k),0);
      const dates=[...visits.values()].flat().sort();
      const first=keys.find(k=>countFor(k)>0);
      const firstDay=first&&dates[0]?.startsWith(first)&&visits.get(first).length===countFor(first)?skDate(dates[0]):'—';
      const since=new Date(Date.parse(today+'T12:00:00Z')-29*86400000).toISOString().slice(0,10);
      const recentDates=dates.filter(d=>d>=since);
      const recentKeys=[...new Set([since.slice(0,7),today.slice(0,7)])];
      const complete=recentKeys.every(k=>countFor(k)===(visits.get(k)?.length||0));
      const recent=complete?recentDates.length:recentDates.length?recentDates.length+'+':'—';
      const average=known.length?(sum/known.length).toLocaleString(locale,{maximumFractionDigits:1}):'—';
      const metric=(title,key,value)=>'<div><span>'+title+'</span><strong data-visit-'+key+'>'+esc(String(value))+'</strong></div>';
      const metrics='<div class="passport-visit-metrics-v595"><div><span>'+(unknown?tr('Evidované','Recorded'):tr('Spolu','Total'))+'</span><strong data-visit-total-v595>'+ (known.length?sum:'—')+'</strong></div>'+metric(tr('Priemer za mesiac','Monthly average'),'average',average)+'</div>';
      const details='<div class="passport-visit-metrics-v595"><div><span>'+tr('Najčastejší deň','Most frequent day')+'</span><strong data-visit-weekday-v595'+(common.length>1?' data-tie="true" aria-label="'+esc(weekdays.map(titleCase).join(' / '))+'"':common.length?'':' aria-label="'+tr('Nezistené','Not known')+'"')+'>'+esc(weekday)+'</strong></div>'+
        metric(tr('Posledných 30 dní','Last 30 days'),'recent',recent)+
        metric(tr('Prvá návšteva','First visit'),'first',firstDay)+
        metric(tr('Celkovo evidované','All recorded visits'),'lifetime',keys.length?lifetime:'—')+'</div>';
      return view==='metrics'?metrics+details:metrics+visitChart()+details;
    }
    return visitChart();
    function visitChart(){
    const graphSuffix=view==="chart"?"Overview":"Passport";const chart='<svg class="passport-visit-chart-v595" viewBox="0 0 320 128" role="img" aria-labelledby="passportYearChartTitle'+graphSuffix+' passportYearChartDesc'+graphSuffix+'"><title id="passportYearChartTitle'+graphSuffix+'">'+tr('Počet návštev podľa mesiaca','Visits by month')+' · '+esc(year)+'</title><desc id="passportYearChartDesc'+graphSuffix+'">'+esc(data.map(row=>titleCase(row.name)+': '+stateLabel(row)).join('; '))+'</desc><defs><linearGradient id="passportVisitBarGradientV599'+graphSuffix+'" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" class="passport-visit-gradient-light-v599"/><stop offset="48%" class="passport-visit-gradient-mid-v599"/><stop offset="100%" class="passport-visit-gradient-dark-v599"/></linearGradient></defs>'+bars+'</svg>';
      return chart;
    }
  }
  function bellaYearVisits(dog,today){
    const tr=passportCopyV500,source=bellaVisitYearSourceV595(dog,today),year=today.slice(0,4);
    return '<section id="passportVisitsV503" data-visit-chart-v595><div class="passport-heading"><h3>'+tr('Návštevy v škôlke','Daycare visits')+'</h3><select id="passportVisitYearV595" aria-label="'+tr('Rok návštev','Visit year')+'">'+source.years.map(y=>'<option value="'+esc(y)+'"'+(y===year?' selected':'')+'>'+esc(y)+'</option>').join('')+'</select></div><div class="passport-visit-content-v595">'+bellaVisitYearContentV595(source,today,year,'both')+'</div></section>';
  }
  function bindBellaYearVisitsV595(root,dog){
    const select=root.querySelector('#passportVisitYearV595'),content=root.querySelector('.passport-visit-content-v595'),owner=state.session?.user?.id;
    select?.addEventListener('change',()=>{
      if(!owner||state.session?.user?.id!==owner||passportDogV500()?.id!==dog.id||!content?.isConnected)return;
      const today=bratislavaToday(),source=bellaVisitYearSourceV595(dog,today);if(!source.years.includes(select.value))return;
      content.innerHTML=bellaVisitYearContentV595(source,today,select.value,'both');
    });
  }
  let overviewVisitsBindingV610=null;
  function overviewVisitsV610(dog){
    const owner=state.session?.user?.id,eligible=owner&&dog&&passportDogV500()?.id===dog.id;
    let card=byId('bellaOverviewVisitsV610');
    if(!eligible){card?.remove();overviewVisitsBindingV610=null;return null;}
    const tr=passportCopyV500,today=bratislavaToday(),source=bellaVisitYearSourceV595(dog,today),scope=owner+':'+dog.id;
    if(!card||overviewVisitsBindingV610?.scope!==scope){
      card?.remove();card=document.createElement('section');card.id='bellaOverviewVisitsV610';card.className='overview-care-card';card.setAttribute('data-visit-chart-v595','');
      card.innerHTML='<header class="overview-care-heading passport-heading"><h2></h2><select id="overviewVisitYearV610"></select></header><div class="passport-visit-content-v595"></div>';
      overviewVisitsBindingV610={scope,year:today.slice(0,4)};
      card.querySelector('select').addEventListener('change',event=>{
        if(state.session?.user?.id!==owner||passportDogV500()?.id!==dog.id||!card.isConnected)return;
        overviewVisitsBindingV610.year=event.target.value;overviewVisitsV610(passportDogV500());
      });
    }
    const binding=overviewVisitsBindingV610,select=card.querySelector('select');
    if(!source.years.includes(binding.year))binding.year=today.slice(0,4);
    const options=source.years.map(y=>'<option value="'+esc(y)+'">'+esc(y)+'</option>').join('');
    if(select.innerHTML!==options)select.innerHTML=options;
    select.value=binding.year;select.setAttribute('aria-label',tr('Rok návštev','Visit year'));
    card.querySelector('h2').textContent=tr('Návštevy v škôlke','Daycare visits');
    const chart=bellaVisitYearContentV595(source,today,binding.year,'chart'),content=card.querySelector('.passport-visit-content-v595');
    if(binding.chart!==chart){content.innerHTML=chart;binding.chart=chart;}
    return card;
  }
  function updatePassportPortrait(photo,dog){
    const identity=photo.dataset.dogPhotoV260;
    updateDogPhotoV260(photo,dog,passportCopyV500('Fotka psíka','Dog photo'),{fullSize:true,reuseDecoded:document.documentElement.hasAttribute('data-bella-redesign')});
    if(identity===photo.dataset.dogPhotoV260)return;
    photo.style.removeProperty('--passport-photo-source');
    photo.style.removeProperty('--passport-photo-ratio');
    const img=photo.querySelector('img');
    const light=document.documentElement.dataset.customerTheme!=='dark';
    const fallback=()=>{
      if(!light)return null;
      const paws=document.createElement('span');
      paws.className='bellin-photo-paws';paws.setAttribute('role','img');
      paws.setAttribute('aria-label',passportCopyV500('Bez fotografie','No photo'));
      appendBellinPhotoPaws(paws);
      if(!img||img.parentElement!==photo)photo.replaceChildren(paws);
      else photo.append(paws);
      return paws;
    };
    const paws=fallback();
    if(!img)return;
    if(light)img.style.visibility='hidden';
    img.addEventListener('error',()=>{
      if(photo.classList.contains('dog-photo-missing-v412')&&!photo.querySelector('img'))fallback();
    });
    const showBackdrop=()=>{
      if(img.parentElement!==photo)return;
      paws?.remove();if(light)img.style.removeProperty('visibility');
      photo.style.setProperty('--passport-photo-source','url('+JSON.stringify(img.currentSrc)+')');
      photo.style.setProperty('--passport-photo-ratio',String(img.naturalWidth/img.naturalHeight));
    };
    if(img.complete&&img.naturalWidth)showBackdrop();
    img.addEventListener('load',showBackdrop);
  }
  function bindPassportVet(root,dog,trial){
    const tr=passportCopyV500,section=root.querySelector('#passportVet');
    const pencil=section.querySelector('[data-passport-action=trial-vet]');
    const form=section.querySelector('form'),status=section.querySelector('[data-trial-vet-status]');
    const display=section.querySelectorAll('[data-vet-value]'),phone=section.querySelector('.passport-vet-contact');
    const cancel=section.querySelector('[data-trial-vet-cancel]'),save=section.querySelector('[data-vet-save]');
    const actions=section.querySelector('.passport-vet-header-actions');
    const account=bellaAccountV450(),current=()=>root.isConnected&&account===bellaAccountV450()&&
      (trial?bellinPassportTrial(dog)===trial:passportDogV500()?.id===dog.id&&passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id===dog.id);
    const confirmed=!trial&&vetPromptAllowed(dog)?vetConfirmedSnapshot(dog):null;
    let contact=trial?.vet||confirmed?.contact||null, loading=false, loaded=!!trial, busy=false;
    const phoneField=form.elements.phone,refined=document.documentElement.hasAttribute('data-bella-redesign');
    const catalogue=!trial&&refined&&Number.isSafeInteger(dog.id);
    const phoneControl=refined&&!catalogue?passportPhoneControl(phoneField,tr):null;
    const show=editing=>{actions.hidden=!editing;pencil.hidden=editing;pencil.setAttribute('aria-expanded',String(editing));for(const field of [form.elements.name,form.elements.address,phoneField])field.hidden=field.disabled=!editing;phoneControl?.setEditing(editing);for(const value of display)value.hidden=phone.hidden=editing;};
    const render=()=>{
      display[0].textContent=contact?.name||'—';display[1].textContent=contact?.address||'—';
      if(refined)passportPhoneRead(phone,contact?.phone,tr('Telefón ambulancie zatiaľ nie je k dispozícii.','The clinic phone number is not available yet.'));
      else if(contact?.phone && /^[+]?[1-9]\d{7,14}$/.test(contact.phone)){
        const link=document.createElement('a');link.href='tel:'+contact.phone;link.textContent=contact.phone;phone.replaceChildren(link);
      }else phone.textContent=tr('Telefón ambulancie zatiaľ nie je k dispozícii.','The clinic phone number is not available yet.');
    };
    const load=async()=>{
      if(loading)return false;
      loading=pencil.disabled=true;
      if(!contact)status.textContent=tr('Načítavam údaje ambulancie…','Loading clinic details…');
      try{
        const authorized=vetCacheAuthority(dog);
        // Share only concurrent reads. Reopening the explicit Passport must
        // revalidate contact changes even inside the Overview's 60s cache window.
        const result=await readVetContactV608(dog);
        if(!current()||!vetCacheMatches(authorized,vetCacheAuthority(dog)))return false;
        contact=result.data;loaded=true;if(!catalogue)render();status.textContent='';return true;
      }catch{if(current())status.textContent=tr('Údaje ambulancie sa nepodarilo načítať. Skúste znova.','Could not load clinic details. Try again.');return false;}
      finally{loading=pencil.disabled=false;}
    };
    if(catalogue){
      const add=document.createElement('button'),box=form.querySelector('dl');
      add.type='button';add.className='bella-vet-add';
      const mini=document.createElement('div'),miniCanvas=document.createElement('div'),credit=document.createElement('span'),miniOpen=document.createElement('button');
      mini.className='vet-map vet-mini-map';mini.hidden=true;
      miniCanvas.className='vet-canvas';credit.className='vet-credit';credit.textContent='© Protomaps · © OpenStreetMap contributors';
      miniOpen.type='button';miniOpen.className='vet-mini-open';miniOpen.textContent=tr('Otvoriť mapu','Open map');miniOpen.setAttribute('aria-label',tr('Otvoriť mapu veterinára','Open vet map'));
      miniOpen.hidden=true;miniOpen.onclick=()=>pencil.click();
      const miniLoading=document.createElement('span'),miniSpinner=document.createElement('span');
      miniLoading.className='vet-map-loading';miniLoading.setAttribute('role','img');miniLoading.setAttribute('aria-label',tr('Načítavam mapu…','Loading map…'));
      miniSpinner.className='vet-map-spinner';miniSpinner.setAttribute('aria-hidden','true');miniLoading.append(miniSpinner);
      mini.append(miniCanvas,miniLoading,miniOpen,credit);form.prepend(add,mini);
      section.dataset.vetCatalogueCard='';box.classList.add('vet-catalogue-details');
      const hours=document.createElement('section');hours.className='vet-opening-hours';hours.hidden=true;box.after(hours);
      const callActions=document.createElement('div');callActions.className='vet-call-actions';hours.after(callActions);
      const callContact=document.createElement('span');callContact.className='passport-vet-contact vet-catalogue-call';callContact.hidden=true;
      const emergencyCall=document.createElement('a');emergencyCall.className='vet-emergency-call';emergencyCall.hidden=true;callActions.append(emergencyCall,callContact);
      let callTimer=0,refreshCurrentCall=()=>{};
      const stopCallTimer=()=>{clearTimeout(callTimer);callTimer=0;};
      const clearEmergency=()=>{stopCallTimer();refreshCurrentCall=()=>{};delete callActions.dataset.separateEmergency;emergencyCall.hidden=true;emergencyCall.removeAttribute('href');emergencyCall.removeAttribute('data-vet-current-route');emergencyCall.removeAttribute('aria-current');emergencyCall.replaceChildren();if(contact)passportPhoneRead(callContact,contact.phone,'');};
      const callLabel=(link,text,detail)=>{const label=document.createElement('span');label.textContent=text;link.replaceChildren(label);if(detail){const time=document.createElement('small');time.textContent=detail;link.append(time);}};
      const markCurrentCall=(link,choice)=>{
        const selected=choice&&link.getAttribute('href')==='tel:'+choice.phone?choice.certainty:null;
        if(link.getAttribute('data-vet-current-route')===selected)return;
        link.querySelector('.vet-current-contact-v596')?.remove();
        if(!selected){link.removeAttribute('data-vet-current-route');link.removeAttribute('aria-current');return;}
        link.dataset.vetCurrentRoute=selected;link.setAttribute('aria-current','true');
        // The schedule disclaimer already explains that actual availability must be confirmed.
      };
      for(const type of ['focusin','pointerdown'])callActions.addEventListener(type,()=>refreshCurrentCall());
      const renderHours=(clinic,policy,renderVetHours)=>{
        const hoursKey=contactKey();
        clearEmergency();hours.replaceChildren();hours.hidden=!contact;if(!contact)return;
        const heading=document.createElement('strong');heading.textContent=tr('Ordinačné hodiny','Opening hours');hours.append(heading);
        if(clinic?.unverified){const verification=document.createElement('p');verification.textContent=tr('Kontakt a prevádzku si overte telefonicky. Poloha na mape nie je overená.','Confirm contact and operation by phone. Map location is not verified.');hours.append(verification);}
        const info=clinic?.hours;
        if(info){
          renderVetHours(hours,clinic,tr,()=>current()&&contactKey()===hoursKey,{combined:true,append:true,showHeading:false});
          // Only a separately verified public emergency contact may produce an action.
          const emergency=info.emergency;
          if(emergency?.source&&emergency.checked&&emergency.hours&&/^\+[1-9]\d{7,14}$/.test(emergency.phone)&&emergency.phone!==clinic.phone){
            const overnight=emergency.overnight===true;
            emergencyCall.href='tel:'+emergency.phone;callLabel(emergencyCall,overnight?tr('Nočná pohotovosť','Night emergency'):tr('Pohotovosť','Emergency vet'),tr(emergency.hours,emergency.hoursEn||emergency.hours));emergencyCall.hidden=false;
            const reception=callContact.querySelector('a[href^="tel:"]');
            if(reception){
              callActions.dataset.separateEmergency='';
              callLabel(reception,tr('Denná recepcia','Daytime reception'),null);
              refreshCurrentCall=()=>{
                stopCallTimer();if(!current()||contactKey()!==hoursKey||!reception.isConnected)return;
                const now=new Date(),choice=policy?.vetCurrentContact?.(contact,clinic,now);
                const sameDaytime=emergency.daytimePhone===clinic.phone;
                const dayEmergency=sameDaytime&&policy?.vetDaytimeEmergency?.(contact,clinic,now);
                // Weekend morning is published emergency service with a contact
                // to confirm; only the official daytime/night phone intervals are explicit.
                const label=dayEmergency?tr('Denná pohotovosť','Daytime emergency'):tr('Denná recepcia','Daytime reception');
                if(reception.firstElementChild?.textContent!==label)reception.firstElementChild.textContent=label;
                markCurrentCall(reception,choice);markCurrentCall(emergencyCall,choice);
                if(!document.hidden)callTimer=setTimeout(refreshCurrentCall,Math.max(1000,60000-(Date.now()%60000)));
              };
              refreshCurrentCall();
            }
          }
        }
        if(!info){const note=document.createElement('p');note.textContent=tr('Ordinačné hodiny zatiaľ nemáme overené.','Opening hours are not verified yet.');note.className='vet-hours-unknown-v595';hours.append(note);}
      };
      let miniController,miniMap,miniObserver,warmController,miniVersion=0,miniClosed=false,miniKey=null,miniPrepareVersion=0;
      const contactKey=()=>contact?JSON.stringify([contact.name,contact.address,contact.phone]):null;
      const stopMini=({keepFrame=false}={})=>{
        ++miniVersion;warmController?.abort();warmController=null;miniController?.abort();miniController=null;
        miniObserver?.disconnect();miniObserver=null;
        miniMap?.destroy();miniMap=null;miniKey=null;mini.hidden=!keepFrame;delete mini.dataset.mapError;miniOpen.hidden=true;mini.querySelector('.vet-map-links-v595')?.closeChooser?.();mini.querySelector('.vet-map-links-v595')?.remove();miniOpen.textContent=tr('Otvoriť mapu','Open map');
      };
      let appointment;
      const visibility=()=>{
        // Backgrounding alone is not a new identity or a new map.
        if(!current()||miniClosed){stopCallTimer();stopMini();return;}
        if(document.hidden)stopCallTimer();else{refreshCurrentCall();if(!byId('bellaVetDialog')?.open)void prepareMini();}
      };
      document.addEventListener('visibilitychange',visibility);
      section.disposeVetPreview=()=>{miniClosed=true;stopCallTimer();refreshCurrentCall=()=>{};document.removeEventListener('visibilitychange',visibility);stopMini();appointment?.dispose();};
      const prepareAppointment=async()=>{
        if(!loaded||passportScopeV623(state.data)?.passport_vet_appointment_pilot!==true||!contact||!current()||miniClosed)return;
        if(appointment){appointment.setContact(contact);return;}
        try{
          const {mountVetAppointment}=await import('./bella-vet-appointment-v1.mjs');
          if(!current()||miniClosed||appointment)return;
          const details=passportScopeV623(state.data).passport_vet_appointment_details_pilot===true;
          appointment=mountVetAppointment({details,decorateReminder:node=>decorateBellinCutout(node,"action"),root:section,dogId:dog.id,request:api,current:()=>current()&&vetPromptAllowed(dog)&&(passportScopeV623(state.data)?.passport_vet_appointment_details_pilot===true)===details,tr,today:bratislavaToday,onState:(data,clinic)=>vetPromptRemember(dog,data,clinic),
            onVaccines:()=>{root.closest('#customerPassportPageV500')?.selectPassportSectionV595?.('customerPassportVaccinesV501');const vaccineSection=root.querySelector('#customerPassportVaccinesV501');vaccineSection?.querySelector('button')?.focus({preventScroll:true});}});
          appointment.setContact(contact);await appointment.load();if(current()&&vetPromptIntent?.scope===vetPromptScope(dog)&&vetPromptIntent.action==='appointment'){vetPromptIntent=null;section.scrollIntoView({block:'start'});appointment.openAdd();}
        }catch{/* newer backend or optional module unavailable: old vet card remains functional */}
      };
      const prepareMini=async()=>{
        const request=++miniPrepareVersion,key=contactKey();
        if(!contact||!current()||miniClosed){stopMini();return;}
        if(byId('bellaVetDialog')?.open)return;
        if(miniKey!==null&&miniKey!==key)stopMini();
        try{
          const [{matchClinicContact},policy,{renderVetHours}]=await Promise.all([import('./bella-vet-catalogue-v1.js'),import('./bella-vet-overview-call-v1.mjs?v='+APP_BUILD).catch(()=>null),import('./bella-vet-picker-v1.js?v='+encodeURIComponent(APP_BUILD))]);
          if(request!==miniPrepareVersion||key!==contactKey()||!current()||miniClosed||byId('bellaVetDialog')?.open)return;
          const clinic=matchClinicContact(contact);
          if(clinic)display[0].textContent=clinic.name;
          renderHours(clinic,policy,renderVetHours);
          if(!clinic?.point){stopMini();return;}
          if(miniKey===key&&!mini.hasAttribute('data-map-error')){
            if(!document.hidden&&miniMap)miniMap.resume();
            if(miniController)return;
            if(miniObserver){if(!document.hidden){miniObserver.unobserve(mini);miniObserver.observe(mini);}return;}
          }
          // Keep the frame while retrying the very same verified location.
          if(miniKey!==null)stopMini({keepFrame:true});
          const version=miniVersion;miniKey=key;mini.hidden=false;
          const mapModule=await import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD));if(version!==miniVersion||key!==contactKey()||!current()||miniClosed||byId('bellaVetDialog')?.open)return;
          const links=mapModule.makeVetMapLinks(clinic,tr,()=>current()&&!miniClosed&&key===contactKey());if(links)mini.append(links);
          if(document.hidden)return;
          const warm=warmController=new AbortController();
          // Warm public map assets only after an authorized mapped contact resolves.
          void import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD)).then(({warmVetMap})=>{if(!warm.signal.aborted&&version===miniVersion&&current()&&!document.hidden)return warmVetMap(warm.signal);}).catch(()=>{});
          const showMiniError=()=>{if(version!==miniVersion||!current()||miniClosed)return;miniMap?.destroy();miniMap=null;miniController=null;mini.hidden=false;mini.dataset.mapError='';miniOpen.hidden=false;miniOpen.textContent=tr('Mapa je nedostupná. Otvoriť mapu','Map unavailable. Open map');};
          const start=async()=>{
            if(version!==miniVersion||!current()||miniClosed||document.hidden||miniController)return;
            miniObserver?.disconnect();miniObserver=null;
            const controller=miniController=new AbortController();
            try{
              const {mountMap}=await import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD));
              if(controller.signal.aborted||version!==miniVersion||!current())return;
              const mounted=await mountMap(mini,tr,()=>{},controller.signal,{preview:true,onFailure:showMiniError,canMount:()=>version===miniVersion&&current()&&!miniClosed&&!byId('bellaVetDialog')?.open});
              if(!mounted)return;
              if(controller.signal.aborted||version!==miniVersion||!current()||miniController!==controller){mounted.destroy();return;}
              miniMap=mounted;mounted.update([clinic],clinic);
            }catch{showMiniError();}
          };
          if(typeof IntersectionObserver==='function'){
            miniObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void start();},{root:root.closest('#customerPassportPageV500')||null,rootMargin:'100px'});
            miniObserver.observe(mini);
          }else void start();
        }catch{if(request===miniPrepareVersion&&!miniMap)stopMini();}
      };
      actions.remove();
      for(const field of form.querySelectorAll('input'))field.remove();
      for(const label of box.querySelectorAll('label'))label.replaceWith(label.textContent);
      for(const button of [add,pencil])button.setAttribute('aria-haspopup','dialog');
      const update=()=>{
        box.hidden=pencil.hidden=!contact;
        add.hidden=!!contact;
        add.textContent=loaded?tr('Pridať svojho veterinára','Add my vet'):tr('Skúsiť znova','Retry');
        if(contact){
          render();phone.textContent=contact.phone||tr('Telefón ambulancie zatiaľ nie je k dispozícii.','The clinic phone number is not available yet.');
          passportPhoneRead(callContact,contact.phone,'');callContact.hidden=!callContact.querySelector('a[href^="tel:"]');
        }else{callContact.hidden=true;callContact.replaceChildren();}
        clearEmergency();hours.hidden=true;hours.replaceChildren();
        void prepareMini();void prepareAppointment();
      };
      const refresh=async()=>{
        const before=contactKey();
        if(contact)update();else add.hidden=pencil.hidden=box.hidden=true;
        await load();
        if(current()){if(!before||before!==contactKey())update();else {pencil.hidden=false;void prepareAppointment();}if(loaded&&vetPromptIntent?.scope===vetPromptScope(dog)&&['vet','hours'].includes(vetPromptIntent.action)){const intent=vetPromptIntent.action;vetPromptIntent=null;section.scrollIntoView({block:'start'});if(intent==='hours')section.querySelector('[data-vet-hours-suggestion]')?.click();else (contact?pencil:add).click();}}
      };
      add.onclick=pencil.onclick=async event=>{
        const opener=event.currentTarget;
        if(!current()||busy||byId('bellaVetDialog'))return;
        if(!loaded)return refresh();
        busy=true;status.textContent='';++miniPrepareVersion;stopMini();
        try{
          const {openVet}=await import('./bella-vet-picker-v1.js?v='+encodeURIComponent(APP_BUILD));
          if(!current())return;
          openVet({contact,tr,passportPhoneControl,current,opener,onClose:()=>void prepareMini(),save:async({name,address,phone})=>{
            if(!current())return;
            const result=await api({action:'save_passport_vet',dog_id:dog.id,name,address,phone});
            if(!current())return;
            if(!result.data?.phone)throw Error();
            contact=result.data;vetPromptInvalidate(dog);update();
            status.textContent='';
            return pencil;
          }});
        }catch{if(current()){status.textContent=tr('Výber sa nepodarilo otvoriť. Skúste znova.','Could not open the picker. Try again.');void prepareMini();}}
        finally{busy=false;}
      };
      void refresh();
      return;
    }
    pencil.onclick=async()=>{
      if(!current()||!actions.hidden||(!loaded&&!await load())||!current())return;
      for(const field of [form.elements.name,form.elements.address,phoneField])field.value=contact?.[field.name]||'';
      phoneControl?.sync(contact?.phone);
      form.elements.phone.setCustomValidity('');status.textContent='';show(true);cancel.focus({preventScroll:true});
    };
    cancel.onclick=()=>{if(busy)return;show(false);status.textContent='';pencil.focus({preventScroll:true});};
    form.elements.phone.oninput=()=>form.elements.phone.setCustomValidity('');
    form.onsubmit=async event=>{
      event.preventDefault();if(!current()||busy||actions.hidden)return;
      const name=form.elements.name.value.trim(),address=form.elements.address.value.trim(),phone=phoneControl?phoneControl.number():form.elements.phone.value.replace(/[\s().-]/g,'').replace(/^00/,'+').replace(/^0(?=\d{9}$)/,'+421');
      form.elements.phone.setCustomValidity((trial?/^[+]?[1-9]\d{7,14}$/:/^[+][1-9]\d{7,14}$/).test(phone)?'':tr('Zadajte platné telefónne číslo.','Enter a valid phone number.'));
      if(!form.reportValidity()||!name||!address){if(!name||!address)status.textContent=tr('Zadajte názov a adresu ambulancie.','Enter the clinic name and address.');return;}
      busy=save.disabled=cancel.disabled=true;if(document.documentElement.hasAttribute('data-bella-redesign')){save.dataset.passportSaving='';save.setAttribute('aria-busy','true');}
      try{
        if(trial){trial.vet={name,address,phone};contact=trial.vet;}
        else{const result=await api({action:'save_passport_vet',dog_id:dog.id,name,address,phone});if(!current())return;contact=result.data;}
        render();show(false);
        status.textContent=trial?tr('Uložené v skúšobnom náhľade.','Saved in this preview.'):'';
        pencil.focus({preventScroll:true});
      }catch(error){if(current())status.textContent=error?.message||tr('Údaje sa nepodarilo uložiť.','Could not save your details.');}
      finally{delete save.dataset.passportSaving;save.removeAttribute('aria-busy');busy=save.disabled=cancel.disabled=false;}
    };
    show(false);render();if(!trial)void load();
  }
  let passportExtrasWarmV585=null,passportExtrasBootV585=null,passportExtrasWarmTimerV585=0;
  const passportExtrasLifetimeV585=90000;
  function clearPassportExtrasWarmV585(){clearTimeout(passportExtrasWarmTimerV585);passportExtrasWarmTimerV585=0;passportExtrasWarmV585=null;passportExtrasBootV585=null;}
  function passportExtrasCurrentV585(entry,allowHidden=false){return !!entry&&entry===passportExtrasWarmV585&&entry.session===state.session&&entry.token===state.session?.access_token&&!customerSessionNeedsRefreshV357()&&entry.owner===state.session?.user?.id&&entry.data===state.data&&state.data?.profile?.status==='active'&&passportDogV500()?.id===entry.dogId&&passportScopeV623(state.data)?.passport_classmates_and_name===true&&passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id===entry.dogId&&(allowHidden||document.visibilityState!=='hidden')&&Date.now()-entry.started<=passportExtrasLifetimeV585;}
  function startPassportExtrasWarmV585(){
    const dog=passportDogV500(),boot=passportExtrasBootV585;
    if(!dog||!boot||boot.used||boot.session!==state.session||boot.owner!==state.session?.user?.id||boot.data!==state.data||passportScopeV623(state.data)?.passport_classmates_and_name!==true||dog.id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id||document.hidden||navigator.onLine===false||byId('customerPassportPageV500')||bellinPassportTrial(dog))return;
    boot.used=true;
    const entry=passportExtrasEntryV594(dog.id);
    // Load the module and authorized read in parallel; neither is persisted.
    entry.promise=Promise.all([import('/passport-extras-bella-v1.mjs?v='+encodeURIComponent(APP_BUILD)),api({action:'get_passport_extras_pilot',dog_id:dog.id})]).then(([module,result])=>{
      if(!passportExtrasCurrentV585(entry))return null;
      module.validatePassportExtrasResponse(result);entry.module=module;entry.result=result;ensurePassportExtrasStyleV594();return result;
    }).catch(()=>{if(passportExtrasWarmV585===entry)passportExtrasWarmV585=null;return null;});
  }
  function ensurePassportExtrasStyleV594(){
    if(!byId('passportExtrasV1Style')){
      const stylesheet=document.createElement('link');
      stylesheet.id='passportExtrasV1Style';stylesheet.rel='stylesheet';stylesheet.href='/passport-extras-bella-v1.css?v='+encodeURIComponent(APP_BUILD);
      document.head.append(stylesheet);
    }
  }
  function passportExtrasEntryV594(dogId){
    clearTimeout(passportExtrasWarmTimerV585);
    const entry={session:state.session,token:state.session.access_token,owner:state.session.user.id,data:state.data,dogId,started:Date.now(),promise:null,module:null,result:null};
    passportExtrasWarmV585=entry;
    passportExtrasWarmTimerV585=setTimeout(()=>{if(passportExtrasWarmV585===entry)passportExtrasWarmV585=null;},passportExtrasLifetimeV585);
    return entry;
  }
  window.customerPreloadPassportExtrasV585=data=>{
    if(!state.session?.user?.id||state.data!==data||data?.profile?.status!=='active'||passportScopeV623(data).passport_classmates_and_name!==true||!Number.isSafeInteger(passportScopeV623(data).passport_vaccine_pilot_dog_id)||document.hidden)return;
    if(passportExtrasCurrentV585(passportExtrasWarmV585)||passportExtrasBootV585?.session===state.session&&passportExtrasBootV585?.owner===state.session?.user?.id&&passportExtrasBootV585?.data===data)return;
    clearPassportExtrasWarmV585();passportExtrasBootV585={session:state.session,owner:state.session.user.id,data,used:false};startPassportExtrasWarmV585();
  };
  // A verified, bounded in-memory snapshot can survive a temporary backgrounding.
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(!passportExtrasWarmV585?.result)clearPassportExtrasWarmV585();return;}
    // Warm once on return only for the existing verified active session and dog;
    // a token refresh or a changed capability must wait for the successful sync.
    if(!state.session?.user?.id||customerSessionNeedsRefreshV357()||!state.data||byId('customerPassportPageV500')||passportExtrasCurrentV585(passportExtrasWarmV585))return;
    if(passportExtrasBootV585?.session===state.session&&passportExtrasBootV585?.data===state.data&&!passportExtrasBootV585.used)return;
    clearPassportExtrasWarmV585();window.customerPreloadPassportExtrasV585(state.data);
  });
  window.addEventListener('pagehide',event=>{
    if(!event.persisted||!passportExtrasWarmV585?.result||!passportExtrasCurrentV585(passportExtrasWarmV585,true))clearPassportExtrasWarmV585();
  });
  window.clearPassportExtrasWarmV594=clearPassportExtrasWarmV585;
  function bindBellinPassportExtrasV1(root,dog,trial){
    const dogId=dog?.id, account=bellaAccountV450(),owner=state.session?.user?.id;
    // Require the server-issued exact ID; never use the legacy name fallback or preview.
    if(trial||!Number.isSafeInteger(dogId)||dogId!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id)return;
    const valid=id=>root.isConnected&&owner===state.session?.user?.id&&account===bellaAccountV450()&&id===passportDogV500()?.id&&
      state.data?.profile?.status==='active'&&id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id;
    const details=root.querySelector('#passportDogDetails');
    const vaccines=root.querySelector('#customerPassportVaccinesV501');
    const placeholder=vaccines?.querySelector('.passport-prevention-preview');
    const chipPreview=details?.querySelector('[data-passport-chip-preview]');
    if(!details||!vaccines)return;
    const chipMount=document.createElement('div'), preventionMount=document.createElement('div');
    chipMount.hidden=preventionMount.hidden=true;
    chipMount.dataset.passportPrivateChipMount='';
    const inline=details.hasAttribute('data-bellin-passport-fields')&&!!chipPreview;
    if(inline)chipPreview.before(chipMount);else details.after(chipMount);
    const warm=passportExtrasCurrentV585(passportExtrasWarmV585)?passportExtrasWarmV585:null;
    const ready=warm?.result&&warm.module?warm:null;
    if(inline&&!ready){chipPreview.setAttribute('aria-busy','true');chipPreview.querySelector('small')?.remove();}
    let consumed=false,module;
    const request=async payload=>{
      if(!valid(dogId))throw Error('Stale passport extras');
      if(!consumed&&payload.action==='get_passport_extras_pilot'&&warm){consumed=true;const result=await warm.promise;if(valid(dogId)&&passportExtrasCurrentV585(warm)&&result)return result;}
      if(!valid(dogId))throw Error('Stale passport extras');
      // A mutation invalidates the old read. Only a verified server result can replace it.
      clearPassportExtrasWarmV585();
      const session=state.session,token=session.access_token,data=state.data;
      const result=await api(payload);
      if(payload.action==='get_passport_prevention_photo_v2')return result;
      if(valid(dogId)&&session===state.session&&token===state.session?.access_token&&data===state.data&&
        passportScopeV623(state.data)?.passport_classmates_and_name===true&&!document.hidden&&module){
        module.validatePassportExtrasResponse(result);
        const entry=passportExtrasEntryV594(dogId);entry.module=module;entry.result=result;entry.promise=Promise.resolve(result);
      }
      return result;
    };
    const unavailable=()=>{if(inline&&valid(dogId)){chipPreview.removeAttribute('aria-busy');chipPreview.querySelector('strong').textContent=passportCopyV500('Údaj nedostupný','Unavailable');}};
    passportArchiveV623(vaccines,dogId,valid);
    vaccines.append(preventionMount);
    const mount=loadedModule=>{
      if(!valid(dogId))return;
      module=loadedModule;
      module.mountPassportExtras({root:preventionMount,chipRoot:chipMount,dogId,request,isCurrent:valid,inlineChip:inline,onUnavailable:unavailable,initialResponse:ready&&passportExtrasCurrentV585(ready)?ready.result:null,decoratePrevention:inline?(card,tone)=>decorateBellinCutout(card,tone||"missing"):undefined,
        openProofViewer:enlargeProof,preparePreventionPhoto:async photo=>(await v105PrepareProof(photo)).dataUrl,today:bratislavaToday,
        scan:async photo=>(await import('/vendor/chip-scanner-v1/scanner.js')).scanChipPhoto(photo),
        locale:document.documentElement.lang,onAvailable:()=>{
          if(!valid(dogId))return;
          ensurePassportExtrasStyleV594();
          if(placeholder)placeholder.hidden=true;
          if(chipPreview){chipPreview.removeAttribute('aria-busy');chipPreview.hidden=true;}
          chipMount.hidden=preventionMount.hidden=false;
        }});
    };
    if(ready){try{mount(ready.module);}catch{unavailable();}}
    else void import('/passport-extras-bella-v1.mjs?v='+encodeURIComponent(APP_BUILD)).then(mount).catch(unavailable);
    return inline?null:chipMount;
  }
  // Enter only after the existing privacy, assignment, terms and photo
  // consent steps. The server-issued dog ID is mandatory for this flow.
  window.openBellinAssignedGuide=(id,stage,finish)=>{
    const dog=passportDogV500(),account=bellaAccountV450();
    if(!dog||dog.id!==id||id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id||
       bellinPassportTrial(dog)||byId('customerPassportPageV500')||document.documentElement.dataset.customerTheme==='dark')return false;
    openPassportV500();
    const page=byId('customerPassportPageV500'),tr=passportCopyV500;
    if(!page)return false;
    page.querySelector('.bella-passport-sections').hidden=true;
    const form=byId('passportDogDetails'),vaccines=byId('customerPassportVaccinesV501');
    const intro=document.createElement('div'),action=document.createElement('div');
    intro.className='bellin-guide-intro';
    intro.innerHTML='<img src="/customer-aria-welcome-v478.webp" alt="Aria" width="48" height="48"><p></p>';
    action.className='bellin-guide-actions';
    const next=document.createElement('button'),later=document.createElement('button'),back=document.createElement('button'),skip=document.createElement('button');
    next.type=later.type=back.type=skip.type='button';back.textContent=tr('Späť','Back');skip.textContent=tr('Preskočiť čip','Skip microchip');back.hidden=skip.hidden=true;next.className='proof-slide';
    next.textContent=tr('Potiahnite pre pokračovanie','Slide to continue');
    next.setAttribute('aria-label',next.textContent+' · '+tr('alebo potvrďte klávesom Enter','or press Enter'));
    later.textContent=tr('Neskôr','Later');
    action.append(back,skip,next,later);
    const valid=()=>page.isConnected&&account===bellaAccountV450()&&id===passportDogV500()?.id&&id===passportScopeV623(state.data).passport_vaccine_pilot_dog_id;
    let guideStep=1;
    const stepTitles=[['Základné údaje','Basic details'],['Číslo čipu (nepovinné)','Microchip (optional)'],['Povaha','Temperament'],['Alergie a obmedzenia','Allergies and restrictions']];
    const showDetailStep=step=>{
      guideStep=step;form.dataset.dogGuideStep=String(step);form.querySelector('[data-passport-dog-status]').textContent='';
      intro.lastElementChild.textContent=tr('Krok '+step+' zo 4 · '+stepTitles[step-1][0],'Step '+step+' of 4 · '+stepTitles[step-1][1]);
      back.hidden=step===1;skip.hidden=step!==2;later.hidden=true;
      next.textContent=step===4?tr('Potiahnite pre uloženie','Slide to save'):tr('Potiahnite pre pokračovanie','Slide to continue');
      next.setAttribute('aria-label',next.textContent+' · '+tr('alebo potvrďte klávesom Enter','or press Enter'));
      intro.scrollIntoView({block:'start',behavior:'instant'});
    };
    back.onclick=()=>{if(valid()&&guideStep>1)showDetailStep(guideStep-1);};
    skip.onclick=()=>{if(!valid()||guideStep!==2)return;form.querySelector('[data-passport-private-chip-mount]')?.dispatchEvent(new Event('passport-edit-end'));showDetailStep(3);};
    const showVaccines=()=>{
      if(!valid())return;
      delete form.dataset.dogGuideStep;back.hidden=skip.hidden=true;
      next.textContent=tr('Potiahnite pre pokračovanie','Slide to continue');next.setAttribute('aria-label',next.textContent);
      page.dataset.assignedGuide='vaccinations';
      intro.lastElementChild.textContent=tr('Doplňte povinné očkovania. Rezervovať môžete až po splnení podmienok. Veterinára a prevenciu môžete doplniť neskôr.','Add the required vaccinations. Booking remains subject to verification. Vet and preventive care details are optional.');
      const vet=byId('passportVet');
      const hint=document.createElement('p');
      hint.className='bella-vet-hint';
      hint.textContent=tr('Nepovinné. Pridajte ambulanciu, aby ste na ňu mohli rýchlo zavolať z preukazu.','Optional. Add a clinic so you can call it from the dog record.');
      vet.querySelector('form').before(hint);
      vaccines.before(intro);vaccines.after(vet,action);later.hidden=false;
      intro.scrollIntoView({block:'start',behavior:'instant'});
      vaccines.querySelector('button')?.focus({preventScroll:true});
    };
    const leave=()=>{
      if(!valid())return;
      page.dataset.later='true';
      closePassportV500();
    };
    page.onGuideClose=()=>{
      if(account===bellaAccountV450()&&id===passportDogV500()?.id){
        finish(page.dataset.later==='true'&&!customerVaccinationsCompleteV96(passportDogV500()));
      }
    };
    later.onclick=leave;
    window.bindPassportSwipe(next,()=>{
      if(!valid())return;
      if(page.dataset.assignedGuide==='vaccinations'){leave();return;}
      if(form.dataset.editing==='true'){
        if(guideStep===1){const read=key=>String(form.elements[key]?.value||'').trim();if(!read('customer_name')||!read('breed')||!read('sex')||read('birth_date')>bratislavaToday()){form.querySelector('[data-passport-dog-status]').textContent=tr('Doplňte meno, plemeno a pohlavie.','Enter name, breed and sex.');return;}showDetailStep(2);return;}
        if(guideStep===2){const visibleSave=form.querySelector('[data-passport-chip-inline] [data-chip-save]:not([hidden])');if(visibleSave&&!visibleSave.disabled){form.querySelector('[data-passport-dog-status]').textContent=tr('Uložte číslo čipu alebo tento krok preskočte.','Save the microchip number or skip this step.');return;}showDetailStep(3);return;}
        if(guideStep===3){showDetailStep(4);return;}
        const save=form.querySelector('button[type=submit]');
        if(!save.disabled)form.requestSubmit(save);
      }else if(window.customerDogDetailsCompleteV95(passportDogV500()))showVaccines();
      else form.querySelector('[data-passport-action=details]').click();
    });
    if(stage==='vaccinations')showVaccines();
    else{
      page.dataset.assignedGuide='details';
      intro.lastElementChild.textContent=tr('Doplňte údaje psíka. Potom vás prevediem očkovaniami.','Complete your dog’s details. I’ll guide you through vaccinations next.');
      form.before(intro);form.after(action);later.hidden=true;
      form.addEventListener('bellin-details-saved',showVaccines,{once:true});
      form.querySelector('[data-passport-action=details]').click();showDetailStep(1);
    }
    return true;
  };

  window.openVetAppointmentNoticeV580=(id,focusVaccines,kind=null)=>{
    const dog=passportDogV500();
    if(!dog||Number(dog.id)!==id||passportScopeV623(state.data)?.passport_vet_appointment_pilot!==true||
       passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id!==id||bellinPassportTrial(dog))return false;
    openPassportV500();
    const page=byId('customerPassportPageV500');if(!page)return false;
    if(kind!==null){
      if(!focusVaccines||passportScopeV623(state.data).passport_vet_appointment_details_pilot!==true||!['rabies','infectious','kennel_cough'].includes(kind))return false;
      page.selectPassportSectionV595?.('customerPassportVaccinesV501');
      const button=[...page.querySelectorAll('[data-passport-vaccine]')].find(btn=>btn.dataset.passportVaccine===kind);
      // Only a resolved same-day notice requests editing outside the ordinary D30 card window.
      const entry=passportVaccineEntriesV503(dog,bratislavaToday()).find(item=>item.key===kind);
      if(!button||!entry)return false;
      void showPassportVaccineV503(entry,button,true);
      return true;
    }
    const sectionId=focusVaccines?'customerPassportVaccinesV501':'passportVet';
    page.selectPassportSectionV595?.(sectionId);
    const section=page.querySelector('#'+sectionId);
    section?.querySelector('button')?.focus({preventScroll:true});
    return !!section;
  };
  function openPassportV500(focusVaccine,ownerOnly=false){
    const dog=passportDogV500();if(!dog)return;
    const tr=passportCopyV500,profile=state.data.profile||{},today=bratislavaToday();
    if(byId('customerPassportPageV500'))return;disposeOverviewAppointmentV592();overviewCareStateV589?.pauseVetMap?.();
    if(byId('bookingPickerV37')&&!byId('bookingPickerV37').classList.contains('hidden'))window.closeBookingPickerV305?.();
    const page=document.createElement('main');page.id='customerPassportPageV500';page.setAttribute('aria-labelledby','customerPassportTitleV500');
    const heading=document.createElement('header');
    const title=document.createElement('h1');title.id='customerPassportTitleV500';title.textContent=ownerOnly?tr('Moje údaje','My details'):tr('Preukaz psíka','Dog record');title.tabIndex=-1;
    const close=document.createElement('button');close.id='customerPassportBackV500';close.type='button';close.textContent='×';close.setAttribute('aria-label',tr('Späť na prehľad','Back to overview'));close.addEventListener('click',()=>closePassportV500());
    heading.append(title,close);page.append(heading);
    page.addEventListener('keydown',event=>{if(event.key==='Escape'&&!page.querySelector('dialog[open]')&&!byId('passportVaccineDialogV503')?.open){event.preventDefault();closePassportV500();}});
    const root=document.createElement('section');root.id='customerPassportV500';
    const txt=(v)=>esc(String(v??'').trim()||'—');
    const date=v=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v)?skDate(v):'—';
    const trial=bellinPassportTrial(dog),entries=trialVaccineEntries(trial,dog,today);
    const hasVet=!!trial||dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id;
    const refined=document.documentElement.hasAttribute('data-bella-redesign');
    const fieldsPilot=refined&&!trial&&passportScopeV623(state.data)?.passport_classmates_and_name===true&&dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id;

    root.toggleAttribute('data-passport-trial-active',!!trial);
    root.toggleAttribute('data-passport-editors',fieldsPilot);
    if(refined)root.dataset.passportVisualTone=dog.sex==='male'?'male':dog.sex==='female'?'female':'neutral';
    const edit=(action,sk,en)=>(fieldsPilot&&['details','contact','reminders'].includes(action)||action==='trial-vet'&&refined&&!trial&&hasVet)?`<button class="passport-edit edit-text" type="button" data-passport-action="${action}" aria-label="${tr(sk,en)}">${action==='reminders'?tr('Pridať','Add'):tr('Upraviť','Edit')}</button>`:`<button class="passport-edit" type="button" data-passport-action="${action}" aria-label="${tr(sk,en)}" title="${tr(sk,en)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-.8L20 7l-4-4L4.8 15z"/></svg></button>`;
    const headerActions=(kind,form,attrs)=>`<div class="passport-header-actions ${kind==='vet'?'passport-vet-header-actions':''}" ${attrs} hidden>
        <button type="button" class="passport-edit" data-${kind==='vet'?'trial-vet':'preview'}-cancel aria-label="${tr('Zrušiť','Cancel')}" title="${tr('Zrušiť','Cancel')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        <button type="submit" class="passport-edit" form="${form}" ${kind==='vet'?'data-vet-save':''} aria-label="${tr('Uložiť','Save')}" title="${tr('Uložiť','Save')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>
      </div>`;
    const field=(sk,en,value)=>`<div><dt>${tr(sk,en)}</dt><dd>${txt(value)}</dd></div>`;
    const compactChevron='<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 4.5 3 3 3-3"/></svg>';
    const previewField=(key,sk,en,value,raw,type='text',options=[])=>{
      const label=tr(sk,en),id='passportPreview-'+key,safe=esc(String(raw??''));
      const nativeWeight=fieldsPilot&&key==='weight_kg';
      const weightValue=String(raw??'');
      const weights=nativeWeight?Array.from({length:1000},(_,i)=>String((i+1)/10)):[];
      if(nativeWeight&&weightValue&&Number.isFinite(Number(weightValue))&&!weights.includes(weightValue)){weights.push(weightValue);weights.sort((a,b)=>Number(a)-Number(b));}
      const formatWeight=new Intl.NumberFormat(document.documentElement.lang==='en'?'en':'sk',{maximumFractionDigits:6});
      const editor=nativeWeight?`<select id="${id}" name="${key}" data-native-weight disabled><option value="">${tr('Bez údaja','Not specified')}</option>${weights.map(value=>`<option value="${esc(value)}" ${weightValue===value?'selected':''}>${formatWeight.format(Number(value))} kg</option>`).join('')}</select>`:type==='select'?`<select id="${id}" name="${key}" disabled>${options.map(([val,copy])=>`<option value="${val}" ${String(raw??'')===val?'selected':''}>${esc(copy)}</option>`).join('')}</select>`:
        type==='textarea'?`<textarea id="${id}" name="${key}" rows="2" maxlength="3000" placeholder="${esc(passportNoteHint(key))}" disabled>${safe}</textarea>`:
        `<input id="${id}" name="${key}" type="${type}" value="${safe}" ${key==='weight_kg'?'inputmode="decimal"':''} ${type==='date'?'max="'+bratislavaToday()+'"':key==='customer_name'?'required maxlength="100"':'maxlength="150"'} disabled>`;
      const inlineSelect=refined&&type==='select';
      const choices=inlineSelect?'<span class="passport-pair" role="group" aria-label="'+esc(label)+'">'+options.filter(([v])=>v).map(([v,copy])=>'<button type="button" data-choice="'+v+'">'+esc(copy)+'</button>').join('')+'</span>':'';
      const presentation=inlineSelect?`<span class="passport-select-face" aria-hidden="true"><span data-preview-selected>${txt(value)}</span>${compactChevron}</span>`:'';
      const readValue=fieldsPilot&&inlineSelect?txt(value):!value&&type==='textarea'?passportNoteReadHint(key,fieldsPilot):txt(value);
      return `<div class="passport-preview-data-tile"${inlineSelect?' data-passport-inline-select':''}${refined&&type==='textarea'?' data-passport-identity-note'+(fieldsPilot?' data-passport-note-key="'+key+'"':''):''}><dt><label for="${id}">${label}</label></dt><dd><span data-preview-read${refined&&type==='textarea'?' tabindex="0"'+(!value?' data-note-empty':''):''}>${readValue}</span><span class="passport-preview-field" data-preview-edit hidden>${type==='date'?'<span data-preview-date-label aria-hidden="true">'+txt(value)+'</span>':''}${presentation}${editor}${choices}</span></dd></div>`;
    };
    const vetField=(key,sk,en,type,max)=>`<div><dt><label for="passportVet-${key}">${tr(sk,en)}</label></dt><dd>
      <span data-vet-value>—</span>${hasVet?`<input id="passportVet-${key}" name="${key}" type="${type}" required maxlength="${max}" hidden disabled>`:''}</dd></div>`;
    const neutered=dog.neutered==null?'—':dog.neutered?tr('Áno','Yes'):tr('Nie','No');
    const identityFields={
      name:passportScopeV623(state.data).passport_classmates_and_name===true&&passportScopeV623(state.data).passport_vaccine_pilot_dog_id===dog.id?
        previewField('customer_name','Meno','Name',dog.name,dog.name):field('Meno','Name',dog.name),
      sex:previewField('sex','Pohlavie','Sex',dog.sex==='female'?tr('Fenka','Female'):dog.sex==='male'?tr('Pes','Male'):'—',dog.sex,'select',[['','—'],['male',tr('Pes','Male')],['female',tr('Fenka','Female')]]),
      birth:previewField('birth_date',fieldsPilot?'Dátum narodenia':'Narodenie','Date of birth',date(dog.birth_date),dog.birth_date,'date'),
      weight:previewField('weight_kg','Váha','Weight',dog.weight_kg==null?'':dog.weight_kg+' kg',dog.weight_kg),
      breed:previewField('breed','Plemeno','Breed',dog.breed,dog.breed),
      neutered:previewField('neutered',fieldsPilot?'Kastrácia':'Kastrácia / sterilizácia','Neutered / spayed',neutered,dog.neutered==null?'':String(dog.neutered),'select',[['','—'],['true',tr('Áno','Yes')],['false',tr('Nie','No')]]),
    };
    const fieldOrder=refined?['name','breed','sex','neutered','weight','birth']:['name','sex','birth','weight','breed','neutered'];
    const allergyNote=previewField('allergies',fieldsPilot?'Alergie a zdravotné obmedzenia':refined?'Alergie':'Alergie, lieky a iné',fieldsPilot?'Allergies and health restrictions':refined?'Allergies':'Allergies, medication and health restrictions',dog.allergies,dog.allergies,'textarea');
    const temperamentNote=previewField('temperament','Povaha',refined?'Temperament':'Temperament and other information',dog.temperament,dog.temperament,'textarea');
    const detailNotes=fieldsPilot?temperamentNote+allergyNote:allergyNote+temperamentNote;

    const chipPreview=refined?`<div data-passport-chip-preview><span>${tr('Číslo čipu','Microchip number')}</span><strong>—</strong><small>${tr('Skenovanie pripravujeme','Scanning is not available yet')}</small></div>`:'';
    const preventionPreview=refined?`<section class="passport-prevention-preview" aria-label="${tr('Ukážka prevencie','Prevention preview')}">
      <div class="passport-heading"><h4>${tr('Prevencia','Prevention')}</h4><small>${tr('Ukážka bez ukladania a upozornení','Preview only, no saving or reminders')}</small></div>
      <div class="passport-prevention-cards">
        <article class="care-card" data-status="missing"><h5>${tr('Odčervenie','Deworming')}</h5><p>${trial?tr('Príklad: 15. 12. 2026','Example: 15 Dec 2026'):tr('Zatiaľ len ukážka','Preview only')}</p><button disabled type="button">${tr('Doplniť údaje','Add details')}</button></article>
        <article class="care-card" data-status="missing"><h5>${tr('Ochrana proti kliešťom','Tick protection')}</h5><p>${trial?tr('Príklad: platí do 15. 1. 2027','Example: valid through 15 Jan 2027'):tr('Zatiaľ len ukážka','Preview only')}</p><button disabled type="button">${tr('Doplniť údaje','Add details')}</button></article>
      </div></section>`:`<div class="passport-prevention-preview"><div class="passport-heading"><h4>${tr('Prevencia','Prevention')}</h4><small>${tr('Pripravujeme','Coming later')}</small></div>
        <p>${tr('Odčervenie a ochranu pred kliešťami a blchami zatiaľ nie je možné uložiť.','Deworming and tick/flea protection cannot be saved yet.')}</p>
      </div>`;

    root.innerHTML=`
      ${trial?`<aside class="passport-trial-note" data-passport-trial><strong>${tr('Skúšobný preukaz Belly','Bella’s practice record')}</strong><small>${tr('Očkovania a veterinár sú nanečisto. Zmeny ostanú v tomto náhľade do obnovenia stránky.','Vaccinations and vet details are for practice. Changes last until the page is refreshed.')}</small></aside>`:''}
      <form id="passportDogDetails" class="passport-identity-preview-form" ${refined?'data-passport-top-card':''} ${fieldsPilot?'data-bellin-passport-fields':''} data-passport-tone="${dog.sex==='male'?'male':dog.sex==='female'?'female':'neutral'}">
        <div class="passport-identity">
          <div class="passport-details-heading"><h3 id="passportDetailsHeadingV512">${tr('Údaje psíka','Dog details')}</h3>${edit('details','Upraviť údaje psíka','Edit dog details')}${headerActions('dog','passportDogDetails','data-preview-edit')}</div>
          <div class="passport-portrait"><div class="passport-photo"></div></div>
          <div class="passport-portrait-tools">
            <div class="passport-preview-photo-control" data-preview-edit hidden>
              <button type="button" data-passport-action="photo">${tr('Upraviť fotku','Edit photo')}</button>
            </div>
          </div>
          <section data-passport-dog-fields aria-labelledby="passportDetailsHeadingV512"><dl aria-label="${tr('Základné údaje','Basic details')}">
            ${fieldOrder.map(key=>identityFields[key]).join('')}
          </dl>${fieldsPilot?`<dl class="passport-notes passport-identity-notes" data-chip-allergies-row><div data-passport-chip-slot>${chipPreview}</div>${detailNotes}</dl>`:chipPreview}${refined&&!fieldsPilot?`<dl class="passport-notes passport-identity-notes">${detailNotes}</dl>`:''}</section>
        </div>
        ${refined?'':`<section class="passport-extra-preview"><dl class="passport-notes">${detailNotes}</dl></section>`}
        <small role="status" data-passport-dog-status></small>
      </form>
      <section class="passport-reminders"><div class="passport-heading"><h3>${tr('Moje poznámky','My notes')}</h3>${edit('reminders',fieldsPilot?'Pridať pripomienku':'Upraviť pripomienky',fieldsPilot?'Add reminder':'Edit reminders')}${headerActions('notes','passportRemindersForm','')}</div>
        <p class="passport-reminder-empty">${tr('Poznámky zostanú len v tomto zariadení.','Notes stay on this device only.')}</p><ul class="passport-reminder-list"></ul>
        <form id="passportRemindersForm" hidden><label><textarea aria-label="${tr('Moje poznámky','My notes')}" rows="2" maxlength="1000"></textarea></label>
          <p role="status"></p></form>
      </section>
      <details id="passportOwnerDetails" class="passport-contact" open><summary tabindex="-1"><h3><strong><svg class="passport-owner-outline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg>${tr('Kontaktné údaje majiteľa','Owner contact details')}</strong></h3></summary>
        <div class="passport-owner-fields">
          <div class="passport-heading">${edit('contact','Upraviť meno a telefón','Edit name and phone')}${headerActions('contact','passportOwnerForm','')}</div>
          <dl data-passport-owner-read>${field('Meno','Name',profile.full_name)}${field('Telefón','Phone',profile.phone)}</dl>
          <dl class="passport-owner-email">${field('E-mail','Email',state.session?.user?.email)}</dl>
        </div>
      </details>
      <section id="customerPassportVaccinesV501" aria-labelledby="passportVaccinesTitleV570"><h3 id="passportVaccinesTitleV570">${tr('Očkovania','Vaccinations')}</h3>${vaccineRail(entries,false)}
      ${preventionPreview}</section>
      <section id="passportVet" class="passport-vet-section" aria-labelledby="passportVetTitle">
        <div class="passport-heading"><h3 id="passportVetTitle">${tr('Môj veterinár','My vet')}</h3>
          ${hasVet?edit('trial-vet','Upraviť veterinára','Edit vet')+headerActions('vet','passportVetForm',''):`<span class="passport-vet-edit-status">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-.8L20 7l-4-4L4.8 15z"/></svg>
            <small>${tr('Úprava zatiaľ nedostupná','Editing is unavailable')}</small>
          </span>`}
        </div>
        <form id="passportVetForm">
          <dl class="passport-vet">${vetField('name','Názov ambulancie','Clinic name','text',150)}
            ${vetField('address','Adresa ambulancie','Clinic address','text',300)}
            <div class="passport-vet-phone"><dt><label for="passportVet-phone">${tr('Telefón na recepciu','Reception phone')}</label></dt><dd>
              <span class="passport-vet-contact">${tr('Telefón ambulancie zatiaľ nie je k dispozícii.','The clinic phone number is not available yet.')}</span>
              ${hasVet?`<input id="passportVet-phone" name="phone" type="tel" inputmode="tel" required maxlength="30" hidden disabled>`:''}
            </dd></div>
          </dl>
          ${hasVet?'<small role="status" data-trial-vet-status></small>':''}
        </form>
      </section>
      ${bellaYearVisits(dog,today)}
      `;
    if(fieldsPilot)renderBellinPassportProfileSummary(root.querySelector('#passportDogDetails'),dog);
    const sections=document.createElement('nav');
    sections.className='bella-passport-sections';
    sections.setAttribute('aria-label',tr('Sekcie preukazu','Dog record sections'));
    const dogGroup=[root.querySelector('#passportDogDetails'),root.querySelector('.passport-reminders')];
    root.querySelector('#passportOwnerDetails').before(...dogGroup);
    const ownerSummary=root.querySelector('#passportOwnerDetails > summary');
    ownerSummary.addEventListener('click',event=>event.preventDefault());
    if(refined)passportPhoneRead(root.querySelector('[data-passport-owner-read] div:nth-child(2) dd'),profile.phone);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let animation,active,spyFrame=0;
    const selectSection=(control,focus=true)=>{
      if(!control||!page.isConnected)return;
      const changed=active!==control,hadActive=!!active;
      if(changed){
        animation?.cancel();
        active?.button.setAttribute('aria-pressed','false');
        active=control;control.button.setAttribute('aria-pressed','true');
        root.dataset.passportActiveSectionV628=control.section.id;
        if(hadActive&&!motion.matches&&typeof control.section.animate==='function'){
          animation=control.section.animate([{transform:'translateY(7px)'},{transform:'none'}],{duration:170,easing:'ease-out'});
        }
      }
      page.scrollTo({top:0,behavior:'instant'});
      // A switched-out vet menu must not remain open after an explicit transition.
      if(changed)page.dispatchEvent(new Event('scroll'));
      if(focus&&!document.documentElement.hasAttribute('data-bellin-pointer'))control.target.focus({preventScroll:true});
      scheduleSectionSpy();
    };
    const switches=[
      ['#passportDogDetails','Psík','Dog'],
      ['#customerPassportVaccinesV501','Očkovania','Vaccines'],
      ['#passportVet','Veterinár','Vet'],
      ['#passportVisitsV503','Návštevy','Visits'],
    ].flatMap(([selector,sk,en])=>{
      const section=root.querySelector(selector),target=section?.querySelector('h3');
      if(!section||!target)return [];
      const button=document.createElement('button');
      button.type='button';button.textContent=tr(sk,en);
      button.setAttribute('aria-controls',section.id);
      button.setAttribute('aria-pressed','false');
      target.tabIndex=-1;
      const control={button,section,target};
      button.addEventListener('click',()=>{if(page.passportCurrent?.())selectSection(control);});
      sections.append(button);
      return [control];
    });
    page.append(sections,root);document.body.append(page);
    const spyAccount=bellaAccountV450(),pilotId=passportScopeV623(state.data).passport_vaccine_pilot_dog_id;
    page.passportCurrent=()=>spyAccount===bellaAccountV450()&&passportDogV500()?.id===dog.id&&pilotId===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id;
    // Scroll changes only the sticky surface; explicit tabs own the visible panel.
    function updateSectionSpy(){
      spyFrame=0;
      if(!page.isConnected||sections.hidden||document.hidden||!page.passportCurrent())return;
      const stickyRect=sections.getBoundingClientRect(),pageRect=page.getBoundingClientRect();
      sections.toggleAttribute('data-passport-sticky-v595',page.scrollTop>1&&stickyRect.top<=pageRect.top+(parseFloat(getComputedStyle(page).paddingTop)||0)+1);
    }
    function scheduleSectionSpy(){if(!spyFrame)spyFrame=requestAnimationFrame(updateSectionSpy);}
    page.addEventListener('scroll',scheduleSectionSpy,{passive:true});
    window.addEventListener('resize',scheduleSectionSpy,{passive:true});window.visualViewport?.addEventListener('resize',scheduleSectionSpy,{passive:true});window.addEventListener('pageshow',scheduleSectionSpy);document.addEventListener('visibilitychange',scheduleSectionSpy);
    const spyResize=typeof ResizeObserver==='function'?new ResizeObserver(scheduleSectionSpy):null;
    spyResize?.observe(page);spyResize?.observe(root);spyResize?.observe(sections);
    page.selectPassportSectionV595=id=>{if(page.passportCurrent())selectSection(switches.find(control=>control.section.id===id));};
    page.disposeSectionSpyV595=()=>{if(spyFrame)cancelAnimationFrame(spyFrame);spyFrame=0;animation?.cancel();spyResize?.disconnect();page.removeEventListener('scroll',scheduleSectionSpy);window.removeEventListener('resize',scheduleSectionSpy);window.visualViewport?.removeEventListener('resize',scheduleSectionSpy);window.removeEventListener('pageshow',scheduleSectionSpy);document.removeEventListener('visibilitychange',scheduleSectionSpy);};
    if(ownerOnly){
      sections.remove();
      page.dataset.ownerDetails='';
      root.dataset.passportActiveSectionV628='passportOwnerDetails';
    }else selectSection(switches[0],false);
    const app=byId('appView');passportReturnV500=document.activeElement;passportAppWasInertV500=!!app?.inert;
    if(app)app.inert=true;
    dockRootV500.dataset.dockScreen='passport';
    window.ChvostikovoTheme?.paintChrome();
    byId('navBooking')?.removeAttribute('aria-current');
    byId('bookingDockDogV485')?.setAttribute('aria-current','page');
    syncBellaBookingDock();
    title.focus({preventScroll:true});
    updatePassportPortrait(root.querySelector('.passport-photo'),dog);
    bindCareRail(root,dog);
    bindBellaYearVisitsV595(root,dog);
    bindBellinPassportExtrasV1(root,dog,trial);
    if(trial){
      for(const btn of root.querySelectorAll('[data-passport-action]:not([data-passport-action=trial-vet])'))btn.hidden=true;
    }else bindPassportReminders(root,dog);
    if(hasVet)bindPassportVet(root,dog,trial);
    root.querySelector('[data-passport-action=details]')?.setAttribute('aria-expanded','false');
    root.querySelectorAll('[data-passport-action]:not([data-passport-action=reminders])').forEach(btn=>btn.addEventListener('click',event=>{
      if(!passportDogV500())return;
      const action=btn.dataset.passportAction;
      if(action==='details'){bindPassportDogEditV508(root,dog);return;}
      if(action==='contact'){passportEditFields(root,dog,action);return;}
      if(action==='photo'){
        const account=bellaAccountV450();
        const editor=btn.closest('dialog[data-passport-photo-editor]');
        const target={dogId:dog.id,editor,trigger:btn,pointerOrigin:event.detail>0,current:()=>root.isConnected&&account===bellaAccountV450()&&passportDogV500()?.id===dog.id&&(!editor||editor.open&&editor.isConnected)};
        if(target.current())showPhotoActionsV89(passportDogV500(),target);
        return;
      }
    }));
    if(typeof focusVaccine==='string'){page.selectPassportSectionV595?.('customerPassportVaccinesV501');showPassportVaccineV503(entries.find(item=>item.key===focusVaccine),[...root.querySelectorAll('[data-passport-vaccine]')].find(button=>button.dataset.passportVaccine===focusVaccine));}
  }
  function decorateBellaSection(node,kind){
    if(!node||node.querySelector(':scope > .bellin-state-icon'))return;
    node.dataset.bellinSection=kind;
    decorateBellinCutout(node,'action');
    const glyph=kind==='notices'?'<path d="M3 9h4l11-5v16L7 15H3zM7 9v6M5 15l2 6h3l-2-5M21 10v4"/>':
      kind==='calendar'?'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-9 2.5v5m-2.5-2.5h5"/>':
      '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/><path d="M10 13h3l-2 2h2v3h-3"/>';
    node.insertAdjacentHTML('beforeend',`<span class="bellin-state-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg></span>`);
  }
  const bellaCalendarOutline='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';
  const bellaArrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const bellaTaxiIcon='<svg class="bella-taxi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7V5.5h6V7M5 11l1.5-3.1A1.5 1.5 0 0 1 7.9 7h8.2a1.5 1.5 0 0 1 1.4.9L19 11M5 11h14a2 2 0 0 1 2 2v3.5H3V13a2 2 0 0 1 2-2Zm0 5.5v2m14-2v2m-12-5h1.5m7 0H17"/></svg>';
  const bellaSideCarIcon='<svg class="bella-taxi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15v-2l2-1 3-4h7l3 4 3 1v3h-2m-5 0H9m-4 0H3m4-4h10"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/></svg>';
  const bellaApprovedCheck='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 10 3.2 3.2L15.5 6"/></svg>';

  function syncBellaBookingDock(){
    const root=document.documentElement;
    if(!root.hasAttribute('data-bella-redesign'))return;
    const overlay=root.dataset.dockScreen;
    const picker=byId('bookingPickerV37');
    const booking=!!picker&&!picker.classList.contains('hidden')&&!picker.hasAttribute('data-bellin-inline');
    const active=overlay?null:state.activeTab==='gradebook'?'navGradebook':booking?'bellaCalendarDock':root.dataset.bellaScreen==='reservations'?'bellaReservationsDock':'navBooking';
    for(const id of ['navBooking','bellaReservationsDock','bellaCalendarDock','navGradebook']){
      const button=byId(id);if(!button)continue;
      if(id===active)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    byId('bellaCalendarDock')?.setAttribute('aria-expanded',String(booking));
    window.ChvostikovoTheme?.paintChrome();
  }

  // Observe only mounted rails. Re-rendered notices and photos replace their children.
  function watchBellinRail(rail){
    if(!rail||rail.bellinEdges||typeof ResizeObserver==='undefined')return;
    const update=()=>{
      const max=rail.scrollWidth-rail.clientWidth;
      rail.toggleAttribute('data-fade-start',max>1&&rail.scrollLeft>1);
      rail.toggleAttribute('data-fade-end',max>1&&rail.scrollLeft<max-1);
      if(rail.matches('.design-friend-strip')){
        const canScroll=max>1;
        if(canScroll){
          rail.tabIndex=0;
          rail.setAttribute('role','region');
          rail.setAttribute('aria-label',passportCopyV500('Fotky spolužiakov','Classmate photos'));
        }else{
          rail.removeAttribute('tabindex');rail.removeAttribute('role');rail.removeAttribute('aria-label');
        }
      }
      const arrows=rail.parentElement?.querySelector(':scope > .bella-visit-arrows');
      if(arrows){
        arrows.hidden=max<=1;
        arrows.querySelector('[data-bella-visit-step=previous]').disabled=rail.scrollLeft<=1;
        arrows.querySelector('[data-bella-visit-step=next]').disabled=rail.scrollLeft>=max-1;
      }
    };
    rail.bellinEdges=update;
    rail.addEventListener('scroll',update,{passive:true});
    // Toggling the visit arrows resizes the section. Keep those writes out
    // of the delivery cycle shared with the vaccine and photo rails.
    let resizeFrame=0;
    const size=new ResizeObserver(()=>{
      if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{
        resizeFrame=0;
        if(rail.isConnected)update();
      });
    });
    const refresh=()=>{
      size.disconnect();size.observe(rail);
      for(const child of rail.children)size.observe(child);
      update();
    };
    new MutationObserver(refresh).observe(rail,{childList:true});
    refresh();
  }
  window.customerWatchBellinRail=watchBellinRail;
  // Native dialog focus restoration can inherit :focus-visible from a text field on iOS.
  const pilotInput=e=>{
    const root=document.documentElement;
    if(root.hasAttribute('data-bella-redesign')){
      root.toggleAttribute('data-bellin-pointer',e.type==='pointerdown');
      // Text entry in a native sheet can reset Safari focus-visible. Preserve
      // the touch-origin allergy opener through its return; actual keyboard
      // navigation (Tab) releases the marker and keeps keyboard indication.
      if(e.type==='keydown'&&e.key==='Tab')document.querySelectorAll('.profile-allergy-edit[data-pointer-focus]').forEach(button=>delete button.dataset.pointerFocus);
    }
  };
  document.addEventListener('pointerdown',pilotInput,true);
  document.addEventListener('keydown',pilotInput,true);
  // Isolated pilot UI; the backend capability and existing account/dog pilot must both pass.
  let gradebookGenerationV1=0,gradebookScopeV1=null;
  let gradebookWarmV585=null,gradebookBootV585=null,gradebookWarmTimerV585=0;
  const gradebookWarmLifetimeV585=90000;
  function gradebookPilotDogV1(dog=passportDogV500()){
    return state.session?.user?.id&&state.data?.profile?.status==='active'&&passportScopeV623(state.data)?.gradebook_pilot===true&&dog&&
      dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id?dog:null;
  }
  function gradebookClearWarmV585(){
    clearTimeout(gradebookWarmTimerV585);gradebookWarmTimerV585=0;gradebookWarmV585=null;gradebookBootV585=null;
  }
  function gradebookWarmCurrentV585(entry){
    return !!entry&&entry===gradebookWarmV585&&entry.session===state.session&&entry.token===state.session?.access_token&&!customerSessionNeedsRefreshV357()&&entry.owner===state.session?.user?.id&&
      entry.data===state.data&&gradebookPilotDogV1()?.id===entry.dogId&&entry.badge===(passportScopeV623(state.data).gradebook_badge||0)&&
      document.visibilityState!=='hidden'&&Date.now()-entry.started<=gradebookWarmLifetimeV585;
  }
  function gradebookFetchV585(dog){return Promise.all([import('./bella-gradebook-v1.mjs?v='+APP_BUILD),api({action:'get_gradebook_pilot',dog_id:dog.id})]);}
  function gradebookStartWarmV585(){
    const dog=gradebookPilotDogV1(),boot=gradebookBootV585;
    if(!dog||!boot||boot.used||boot.session!==state.session||boot.data!==state.data||document.visibilityState==='hidden'||navigator.onLine===false||state.activeTab==='gradebook')return;
    boot.used=true;
    gradebookReadV594(dog);
  }
  function gradebookReadV594(dog){
    clearTimeout(gradebookWarmTimerV585);
    const entry={session:state.session,token:state.session.access_token,owner:state.session.user.id,data:state.data,dogId:dog.id,badge:passportScopeV623(state.data).gradebook_badge||0,started:Date.now(),promise:null,result:null};
    gradebookWarmV585=entry;
    entry.promise=gradebookFetchV585(dog).then(result=>{
      if(!gradebookWarmCurrentV585(entry))return null;
      const [m,response]=result,catalog=m.validateCatalog(response.data?.subjects);m.validateEntries(response.data?.entries,catalog);
      entry.result=result;return result;
    }).catch(()=>{if(gradebookWarmV585===entry)gradebookWarmV585=null;return null;});
    gradebookWarmTimerV585=setTimeout(()=>{if(gradebookWarmV585===entry)gradebookWarmV585=null;},gradebookWarmLifetimeV585);
    return entry;
  }
  // Called only by the optional background warmup branch of a successful bootstrap.
  // No local storage, receipts, extra writes, or loading delay. Scope may be confirmed asynchronously.
  window.customerPreloadGradebookV585=data=>{
    if(!state.session?.user?.id||state.data!==data||data?.profile?.status!=='active'||passportScopeV623(data).gradebook_pilot!==true||!Number.isSafeInteger(passportScopeV623(data).passport_vaccine_pilot_dog_id)||document.visibilityState==='hidden')return;
    if(gradebookWarmCurrentV585(gradebookWarmV585)||gradebookBootV585?.session===state.session&&gradebookBootV585?.data===data)return;
    gradebookClearWarmV585();gradebookBootV585={session:state.session,data,used:false};gradebookStartWarmV585();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!gradebookWarmV585?.result)gradebookClearWarmV585();});
  window.addEventListener('pagehide',gradebookClearWarmV585);
  function paintGradebookBadgeV1(value){
    const badge=byId('gradebookBadgeV1'),count=Number(value);
    if(!badge)return;
    badge.hidden=!Number.isSafeInteger(count)||count<=0;
    badge.textContent=badge.hidden?'':String(Math.min(count,99))+(count>99?'+':'');
    if(!badge.hidden)badge.setAttribute('aria-label',passportCopyV500(count+' nových poznámok alebo hodnotení',count+' new notes or marks'));
  }
  function clearGradebookPilotV1(){
    gradebookGenerationV1++;gradebookScopeV1=null;gradebookClearWarmV585();paintGradebookBadgeV1(0);
    byId('gradebookViewV1')?.replaceChildren();byId('gradebookViewV1')?.removeAttribute('aria-busy');
    byId('navGradebook')?.removeAttribute('aria-current');
    const nav=byId('navGradebook');if(nav)nav.hidden=true;
    document.documentElement.removeAttribute('data-gradebook-pilot');
    if(state.activeTab==='gradebook')switchTab('booking');
  }
  window.clearGradebookPilotV1=clearGradebookPilotV1;
  function paintGradebookDockLabel(nav){
    nav.setAttribute('aria-label',passportCopyV500('Žiacka knižka','Report card'));nav.querySelector('.gradebook-dock-label').textContent=passportCopyV500('Žiacka\nknižka','Report\ncard');
  }
  function syncGradebookPilotV1(dog){
    const allowed=gradebookPilotDogV1(dog),nav=byId('navGradebook'),root=document.documentElement;
    if(!allowed){if(gradebookScopeV1||root.hasAttribute('data-gradebook-pilot'))clearGradebookPilotV1();return;}
    const scope=String(state.session.user.id)+':'+allowed.id;
    if(gradebookScopeV1&&gradebookScopeV1!==scope){clearGradebookPilotV1();}
    const first=!root.hasAttribute('data-gradebook-pilot');gradebookScopeV1=scope;root.setAttribute('data-gradebook-pilot','');paintGradebookBadgeV1(passportScopeV623(state.data).gradebook_badge||0);if(first)queueMicrotask(()=>window.dispatchEvent(new Event('customer-gradebook-ready-v1')));
    if(nav){nav.hidden=false;nav.setAttribute('aria-controls','gradebookTab');paintGradebookDockLabel(nav);}
    gradebookStartWarmV585();
  }
  async function openGradebookPilotV1(visitId=null){
    const dog=gradebookPilotDogV1(),container=byId('gradebookViewV1');if(!dog||!container)return;
    const generation=++gradebookGenerationV1,owner=state.session.user.id;
    let session=state.session,token=session.access_token,rotated=false;
    const sameView=()=>generation===gradebookGenerationV1&&state.session?.user?.id===owner&&
      state.activeTab==='gradebook'&&gradebookPilotDogV1()?.id===dog.id;
    const current=()=>sameView()&&state.session===session&&state.session?.access_token===token;
    const adoptRotatedSession=()=>{if(!sameView()||current()||rotated)return false;rotated=true;session=state.session;token=session.access_token;return true;};
    switchTab('gradebook');
    const status=document.createElement('p');status.role='status';status.className='gradebook-loading-status-v585';status.textContent=passportCopyV500('Načítava sa žiacka knižka…','Loading report card…');
    const skeleton=document.createElement('div');skeleton.className='gradebook-loading-v585';skeleton.setAttribute('aria-hidden','true');
    skeleton.innerHTML='<i></i><div><i></i><i></i></div><i></i><i></i>';
    const warm=gradebookWarmCurrentV585(gradebookWarmV585)?gradebookWarmV585:null;
    const ready=warm?.result;
    if(!ready){container.replaceChildren(status,skeleton);container.setAttribute('aria-busy','true');}
    try {
      let result=ready||null;
      if(!result){
        result=warm?await warm.promise:null;
        if(!sameView())return;
        if(!current()){if(!adoptRotatedSession())throw Error('Report card session changed');result=null;}
        if(!result||!gradebookWarmCurrentV585(warm)){
          result=await gradebookReadV594(dog).promise;
          if(!sameView())return;
          // The API may renew the same owner's JWT during a read. Never use the
          // old generation's response; authorize one new read under the new token.
          if(!current()&&adoptRotatedSession())result=await gradebookReadV594(dog).promise;
        }
      }
      if(!sameView())return;
      if(!current()||!result)throw Error('Report card read unavailable');
      const [m,response]=result;
      const catalog=m.validateCatalog(response.data?.subjects),entries=m.validateEntries(response.data?.entries,catalog);
      const icon=kind=>()=>{const img=document.createElement('img');img.src='/bella-gradebook-'+kind+'-v1.svg?v='+APP_BUILD;img.alt='';img.width=44;img.height=44;return img;};
      const acknowledged=new Set();let reads=Promise.resolve();
      const onOpenEntry=visitId=>{reads=reads.then(async()=>{
        if(!current()||acknowledged.has(visitId))return;
        if(!passportScopeV623(state.data)?.gradebook_badge&&!(state.data.notifications||[]).some(n=>n.notification_type==='gradebook_entry'&&Number(n.entity_id)===visitId&&!n.read_at))return;
        try {
          const seen=await api({action:'mark_gradebook_read',dog_id:dog.id,visit_ids:[visitId]});
          if(!current())return;
          if(Number.isSafeInteger(seen.data?.badge)&&seen.data.badge>=0){acknowledged.add(visitId);const cached=gradebookWarmCurrentV585(gradebookWarmV585)?gradebookWarmV585:null;passportScopeV623(state.data).gradebook_badge=seen.data.badge;if(cached)cached.badge=seen.data.badge;paintGradebookBadgeV1(seen.data.badge);
            const stamp=new Date().toISOString();for(const notice of state.data.notifications||[])if(notice.notification_type==='gradebook_entry'&&Number(notice.entity_id)===visitId)notice.read_at=stamp;
            syncCustomerAppBadgeV186();
          }
        }catch{/* Failed receipt is retryable on next open; badge remains. */}
      });};
      m.renderGradebook(container,entries,{today:bratislavaToday(),visitId,lang:document.documentElement.lang,catalog,icons:{pig:icon('pig'),bee:icon('bee')},onOpenEntry});
      container.removeAttribute('aria-busy');
    }catch{
      if(!sameView())return;
      container.removeAttribute('aria-busy');status.className='';status.textContent=passportCopyV500('Žiacku knižku sa nepodarilo načítať.','Could not load the report card.');
      const retry=document.createElement('button');retry.type='button';retry.textContent=passportCopyV500('Skúsiť znova','Try again');retry.onclick=()=>openGradebookPilotV1(visitId);container.replaceChildren(status,retry);
    }
  }
  window.openGradebookPilotV1=openGradebookPilotV1;
  // Only an actual successful bootstrap/resync can retarget an identical
  // authorized response. A changed capability/data generation gets a fresh read.
  window.customerRefreshPilotWarmV594=(data,previous,identical=false)=>{
    if(!state.session?.user?.id||state.data!==data)return;
    // An identical bootstrap skips render, even when the session or access changed.
    reconcileProofScope(passportDogV500());
    const safeRetarget=(entry,boot)=>{
      if(!identical||!entry||entry.data!==previous||entry.session!==state.session||
        entry.token!==state.session?.access_token||entry.owner!==state.session?.user?.id)return false;
      entry.data=data;if(boot?.data===previous)boot.data=data;return true;
    };
    safeRetarget(passportExtrasWarmV585,passportExtrasBootV585);
    safeRetarget(gradebookWarmV585,gradebookBootV585);
    if(!passportExtrasCurrentV585(passportExtrasWarmV585)){clearPassportExtrasWarmV585();window.customerPreloadPassportExtrasV585(data);}
    if(!gradebookWarmCurrentV585(gradebookWarmV585)){gradebookClearWarmV585();window.customerPreloadGradebookV585(data);}
  };
  addCustomerHook('afterSwitchTab',tab=>{
    if(tab!=='gradebook'){gradebookGenerationV1++;byId('gradebookViewV1')?.replaceChildren();byId('gradebookViewV1')?.removeAttribute('aria-busy');}
    syncBellaBookingDock();
  });

  function syncBellaShell(dog){
    syncGradebookPilotV1(dog);
    if(!dog||passportScopeV623(state.data)?.passport_classmates_and_name!==true||dog.id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id)clearPassportExtrasWarmV585();else startPassportExtrasWarmV585();
    reconcileProofScope(dog);
    const root=document.documentElement;
    const leaving=root.hasAttribute('data-bella-redesign')&&!dog;
    root.toggleAttribute('data-bella-redesign',!!dog);
    window.ChvostikovoTheme?.paintChrome();
    if(dog)watchBellinRail(byId('vaccProofCurrentV104'));
    window.customerRefreshBellinAria?.();
    if(!dog){
      root.removeAttribute('data-bellin-pointer');
      byId('bellaOverviewVaccines')?.remove();
      if(leaving&&byId('designNearest')?.closest('#bookingPickerV37'))byId('customerInboxV363')?.after(byId('designNearest'));
      if(leaving){byId('designNearest')?.remove();if(byId('bookingPickerV37')?.hasAttribute('data-bellin-inline'))window.closeBookingPickerV305?.();}
      delete root.dataset.bellaScreen;
      byId('bookingDogProfile')?.removeAttribute('data-bellin-profile-layout');
      if(leaving){
        stopBellinScrollCard?.();stopBellinScrollCard=null;bellinDockObserver?.disconnect();bellinDockObserver=null;bellinDockProfile=null;
        root.style.removeProperty('--bellin-nav-offset');root.style.removeProperty('--bellin-profile-height');
      }
      const oldProfile=byId('bookingDogProfile'),oldScroll=byId('bellaOverviewScrollV454');
      if(leaving&&oldProfile?.parentElement===oldScroll)oldScroll.before(oldProfile);
      restoreBellaOverviewPortrait();
      for(const id of ['bellaOverviewActions','bellaBookingsFriends','bellaBookingsDog','bellaCalendarDogs'])byId(id)?.remove();
      byId('bellaReservationsDock')?.remove();
      byId('bellaCalendarDock')?.remove();
      closeBellaPilotMenu?.();
      if(leaving&&byId('navBooking')?.classList.contains('active')&&!root.dataset.dockScreen)byId('navBooking').setAttribute('aria-current','page');
      return;
    }
    winterDecorationV479(byId('bookingDogProfile'),'overview');
    const nav=byId('bookingDockDogV485');
    if(nav&&!byId('bellaReservationsDock')){
      const button=bookingDockButtonV485('bellaReservationsDock','ci-calendar','Rezervácie');
      button.removeAttribute('aria-haspopup');button.removeAttribute('aria-expanded');
      nav.after(button);
    }
    const dock=byId('bellaReservationsDock');
    if(dock){
      dock.hidden=true;
      const label=dock.lastElementChild;
      label.innerHTML='<span class="bella-dock-wide">'+passportCopyV500('Moje rezervácie','My reservations')+'</span><span class="bella-dock-short">'+passportCopyV500('Rezervácie','Reservations')+'</span>';
      dock.setAttribute('aria-label',passportCopyV500('Moje rezervácie','My reservations'));
      if(!byId('bellaCalendarDock')){
        const calendar=bookingDockButtonV485('bellaCalendarDock','ci-calendar','Kalendár');
        calendar.firstElementChild.innerHTML=bellaCalendarOutline;
        calendar.removeAttribute('aria-haspopup');
        calendar.setAttribute('aria-controls','bookingPickerV37');
        dock.after(calendar);
      }
    }
    const calendar=byId('bellaCalendarDock');
    if(calendar){calendar.hidden=true;calendar.lastElementChild.textContent=passportCopyV500('Kalendár','Calendar');}
    syncBellaBookingDock();
  }
  let vetAppointmentProjection=null,vetPromptCache=null,vetPromptPolicy=null,vetPromptIntent=null,vetPromptReturn=null,vetPromptReturnReady=false;
  const vetPromptSeen=new Set(),vetPromptDay=new Set();
  const vetPromptScope=dog=>bellaAccountV450()+':'+dog.id;
  const vetPromptAllowed=dog=>!!dog&&passportScopeV623(state.data)?.passport_vet_appointment_pilot===true&&dog.id===passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id;
  const vetPromptStorage=(scope,key,until,stage)=>'chvo-vet-prompt-v580:'+scope+':'+key+':'+until+':'+stage;
  const vetPromptSeenOnDevice=(scope,key,until,stage)=>{const k=vetPromptStorage(scope,key,until,stage);if(vetPromptSeen.has(k))return true;try{return localStorage.getItem(k)==='1';}catch{return false;}};
  const vetPromptDaySeen=(scope,today)=>{if(vetPromptDay.has(scope+':'+today))return true;try{return localStorage.getItem('chvo-vet-prompt-day-v580:'+scope)===today;}catch{return false;}};
  function vetPromptDismiss(scope,entry){const k=vetPromptStorage(scope,entry.key,entry.until,entry.stage),today=bratislavaToday();vetPromptSeen.add(k);vetPromptDay.add(scope+':'+today);try{localStorage.setItem(k,'1');localStorage.setItem('chvo-vet-prompt-day-v580:'+scope,today);}catch{}}
  const vetCacheAuthority=dog=>({scope:vetPromptScope(dog),session:state.session,owner:state.session?.user?.id,token:state.session?.access_token,allowed:vetPromptAllowed(dog),details:passportScopeV623(state.data)?.passport_vet_appointment_details_pilot===true});
  const vetCacheMatches=(cache,authority)=>!!cache&&!!authority.owner&&!!authority.token&&!customerSessionNeedsRefreshV357(authority.session)&&Object.keys(authority).every(key=>cache[key]===authority[key]);
  const vetConfirmedSnapshot=dog=>{const authority=vetCacheAuthority(dog),cache=vetPromptCache;if(!vetCacheMatches(cache,authority))return null;return cache.snapshot||(!cache.loading&&!cache.error?cache:null);};
  function vetPromptRemember(dog,appointment,contact,invalidateOverview=true){if(!vetPromptAllowed(dog))return;const previous=vetConfirmedSnapshot(dog),changed=!previous||JSON.stringify([previous.contact,previous.appointment])!==JSON.stringify([contact,appointment]);vetPromptCache={...vetCacheAuthority(dog),at:Date.now(),appointment,contact};
    if(invalidateOverview&&changed){disposeOverviewAppointmentV592();overviewCareStateV589?.disposeVetProjection?.();overviewCareStateV589?.disposeVetMap?.();overviewCareStateV589=null;}}
  function vetPromptInvalidate(dog){if(vetPromptCache?.scope===vetPromptScope(dog))vetPromptCache=null;disposeOverviewAppointmentV592();overviewCareStateV589?.disposeVetProjection?.();overviewCareStateV589?.disposeVetMap?.();overviewCareStateV589=null;}
  function vetPromptGo(dog,action){if(!vetPromptAllowed(dog)||dog.id!==passportDogV500()?.id)return;vetPromptIntent={scope:vetPromptScope(dog),action};openPassportV500();window.openVetAppointmentNoticeV580?.(dog.id,false);}
  function vetPromptChoice(dog,entries){if(!vetPromptAllowed(dog)||!byId('navBooking')?.classList.contains('active')||document.documentElement.dataset.bellaScreen||document.documentElement.dataset.dockScreen)return null;const scope=vetPromptScope(dog),today=bratislavaToday();
    if(!vetPromptPolicy||!vetAppointmentProjection){if(!vetPromptChoice.loading){vetPromptChoice.loading=true;Promise.all([import('./bella-vet-prompt-v1.mjs'),import('./bella-vet-appointment-v1.mjs')]).then(([m,v])=>{vetPromptPolicy=m.selectVetPrompt;vetAppointmentProjection=v;window.customerRefreshBellinAria?.();}).catch(()=>{}).finally(()=>{vetPromptChoice.loading=false;});}return null;}
    const returning=vetPromptReturnReady&&vetPromptReturn?.scope===scope&&entries.some(e=>e.key===vetPromptReturn.entry.key&&e.until===vetPromptReturn.entry.until&&!e.submitted&&(vetPromptReturn.explicit?proofRevision(dog.id,e.key)===vetPromptReturn.revision:!!vetPromptReturn.entry.until&&e.meter?.days>=0));
    const entry=returning?vetPromptReturn.entry:vetPromptDaySeen(scope,today)?null:vetPromptPolicy(entries,today,(key,until,stage)=>vetPromptSeenOnDevice(scope,key,until,stage));
    if(!entry)return null;
    if(!vetCacheMatches(vetPromptCache,vetCacheAuthority(dog))||Date.now()-vetPromptCache.at>60000){void loadOverviewVetV589(dog).then(()=>window.customerRefreshBellinAria?.()).catch(()=>{});return null;}
    if(vetPromptCache.loading||vetPromptCache.error||vetPromptCache.appointment?.writes_enabled!==true)return null;
    const a=vetPromptCache.appointment.appointment;if(a?.status==='planned'&&(vetAppointmentProjection.vetAppointmentExpiresAt(a)===null||vetAppointmentProjection.selectVetAppointment([a]))){if(returning){vetPromptReturn=null;vetPromptReturnReady=false;}return null;}
    return {entry,scope,contact:vetPromptCache.contact,returning};
  }
  function vetPromptReturned(){if(vetPromptReturn&&vetPromptReturn.wentAway){vetPromptReturnReady=true;window.customerRefreshBellinAria?.();}}
  window.addEventListener('blur',()=>{if(vetPromptReturn)vetPromptReturn.wentAway=true;});window.addEventListener('focus',vetPromptReturned);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&vetPromptReturn)vetPromptReturn.wentAway=true;else if(!document.hidden)vetPromptReturned();});
  let ariaDemoDismissed=false,ariaOwner='',ariaActive='',ariaLaterConfirmation=null;
  function closeBellinAriaPresentation(){
    ariaActive='';ariaLaterConfirmation=null;
    const host=byId('bellaAriaDock');if(host?.open)host.close();host?.remove();
  }
  function ariaModalMayOpen(){
    const root=document.documentElement;
    if(document.hidden||byId('appView')?.classList.contains('hidden')||byId('bookingTab')?.classList.contains('hidden')||
      root.matches('[data-dock-screen],[data-bella-screen],.design-reservations-open,.design-modal-open,.dog-details-open')||
      document.querySelector('#bookingPickerV37.booking-tray-open-v498'))return false;
    return ![...document.querySelectorAll('dialog[open],[aria-modal="true"]')].some(el=>el.id!=='bellaAriaDock'&&!el.hidden&&!el.classList.contains('hidden')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  }
  function showBellinAriaModal(host,focus){
    if(!ariaModalMayOpen()){closeBellinAriaPresentation();return;}
    if(!host.open){try{host.showModal();}catch(_){closeBellinAriaPresentation();return;}}
    if(focus)host.querySelector('#bellaAriaMessageV561')?.focus({preventScroll:true});
  }
  window.customerRefreshBellinAria=()=>{
    const dog=passportDogV500(),owner=bellaAccountV450();
    if(ariaOwner!==owner){
      closeBellinAriaPresentation();vetPromptCache=null;vetPromptIntent=null;vetPromptReturn=null;vetPromptReturnReady=false;ariaOwner=owner;ariaDemoDismissed=false;
    }
    if(!dog||byId('customerPassportPageV500')||!ariaModalMayOpen()){closeBellinAriaPresentation();return;}
    const tr=passportCopyV500;
    if(ariaLaterConfirmation?.owner===owner&&ariaLaterConfirmation.dogId===dog.id&&byId('bellaAriaDock')?.open)return;
    if(ariaLaterConfirmation)closeBellinAriaPresentation();
    // The sample stays dismissible and never changes the real dog or a persisted flag.
    const demoKey='preview:vaccine';
    const demo=!ariaDemoDismissed&&new URLSearchParams(location.search).get('bella_nahlad')==='ockovanie';
    const notices=window.customerBellinAriaNoticeRowsV561?.()||[];
    const change=notices[0];
    const schoolNotice=!demo&&!change&&state.pushChecked===true&&state.pushEnabled===false?window.customerBellinUnreadSchoolNoticeV634?.():null;
    const allVaccines=passportVaccineEntriesV503(dog,bratislavaToday());const appointmentPrompt=!demo&&!change&&!schoolNotice?vetPromptChoice(dog,allVaccines):null;
    const vaccineKey=entry=>'vaccine:'+dog.id+':'+entry.key+':'+entry.until;
    // Real expiry stays on the actionable overview cards; never duplicate it in the floating Aria dock.
    const vaccine=demo?{key:'rabies',label:tr('Besnota','Rabies'),meter:{days:5}}:null;
    const notification=demo?null:change;
    if(!vaccine&&!notification&&!appointmentPrompt&&!schoolNotice){closeBellinAriaPresentation();return;}
    const key=schoolNotice?'school:'+schoolNotice.id:notification?'notice:'+notification.id:appointmentPrompt?'appointment:'+appointmentPrompt.scope+':'+appointmentPrompt.entry.key+':'+appointmentPrompt.entry.until+':'+appointmentPrompt.entry.stage+':'+appointmentPrompt.returning:(demo?demoKey:vaccineKey(vaccine));
    let text,group=notification?[notification.id]:[];
    if(notification){
      text=notification.body.trim()||notification.title.trim();
      // A staff note and a typed reminder may contain material extra information.
      // Keep every character (including a distinct title) in one scrollable bubble.
      if(notification.vetAction||notification.title.length+notification.body.length>240){
        text=[notification.title.trim(),notification.body.trim()].filter((value,i,all)=>value&&all.indexOf(value)===i).join('\n\n');
      }
      // Standard production cancellation notices already carry the reservation date in their body.
      // Preserve staff notes; localize only the canonical notification without guessing dog-name declension.
      const cancellation=notification.type==='booking_cancelled_by_staff'&&text.match(/^Rezerváciu pre (.+) na (\d{2})\.(\d{2})\.(\d{4}) sme zrušili\.$/u);
      if(cancellation){
        const [,name,day,month,year]=cancellation,date=new Date(Date.UTC(Number(year),Number(month)-1,Number(day)));
        if(date.getUTCFullYear()===Number(year)&&date.getUTCMonth()===Number(month)-1&&date.getUTCDate()===Number(day))text=tr(name==='Bella'&&dog.name==='Bella'?'Rezerváciu na '+day+'.'+month+'. sme pre Bellu zrušili.':'Rezerváciu na '+day+'.'+month+'.'+year+' sme zrušili. Psík: '+name+'.','We cancelled the booking for '+name+' on '+new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(date)+'.');
      }
      // A staff note is significant. Combine only the server's standard dated rejection.
      const rejection=/^Rezerváciu na (\d{2}\.\d{2}\.\d{4}) nebolo možné schváliť\.$/;
      if(notification.type==='booking_rejected'&&rejection.test(text)){
        const matches=notices.filter(n=>n.type===notification.type&&rejection.test(n.body.trim())).slice(0,8);
        group=matches.map(n=>n.id);
        const dates=[...new Set(matches.map(n=>n.body.trim().match(rejection)[1]))];
        if(dates.length>1)text=tr('Rezervácie na '+dates.join(', ')+' neboli schválené.','Bookings for '+dates.join(', ')+' were declined.');
      }
    }else if(schoolNotice){
      text=schoolNotice.title;
    }else if(appointmentPrompt){
      const p=appointmentPrompt;const phone=/^\+[1-9]\d{7,14}$/.test(p.contact?.phone||'');
      text=p.returning?tr('Podarilo sa vám dohodnúť termín?','Did you arrange a date?'):'';
    }else{
      const when=new Intl.RelativeTimeFormat(tr('sk','en'),{numeric:'auto'}).format(vaccine.meter.days,'day');
      const vaccinationText=vaccine.meter.days<0
        ?tr('Očkovanie „'+vaccine.label+'“ je po platnosti.',vaccine.label+' vaccination has expired.')
        :tr('Platnosť očkovania „'+vaccine.label+'“ končí '+when+'.',vaccine.label+' vaccination expires '+when+'.');
      text=demo?tr('Ukážka: ','Preview: ')+vaccinationText:vaccinationText;
    }
    let host=byId('bellaAriaDock');
    if(!host){
      host=document.createElement('dialog');host.id='bellaAriaDock';host.setAttribute('aria-modal','true');host.setAttribute('aria-labelledby','bellaAriaMessageV561');
      host.innerHTML='<img src="/customer-aria-welcome-v478.webp" alt="" width="80" height="80"><div class="bella-aria-bubble"><span class="bella-aria-category" hidden></span><h2 id="bellaAriaMessageV561" tabindex="-1"></h2><p class="bella-aria-copy"></p><div class="bella-aria-vaccine-meta" hidden><strong></strong><div><span></span><b></b></div></div><button class="bella-aria-action" type="button"></button><button class="bella-aria-close" type="button">×</button></div>';
      // A notification is read only by its explicit X, not Escape, backdrop or backgrounding.
      host.addEventListener('cancel',e=>e.preventDefault());
      document.body.append(host);
    }
    const changedKey=ariaActive!==key;ariaActive=key;
    const bubble=host.querySelector('.bella-aria-bubble'),title=bubble.querySelector('h2'),category=bubble.querySelector('.bella-aria-category'),copy=bubble.querySelector('.bella-aria-copy'),meta=bubble.querySelector('.bella-aria-vaccine-meta');
    const heading=schoolNotice?tr('V appke bol uverejnený nový oznam','A new announcement was published in the app'):notification?(notification.title.trim()||tr('Oznam','Notification')):appointmentPrompt?(appointmentPrompt.returning?text:tr('Blíži sa koniec platnosti očkovania','Vaccination expires soon')):tr('Pripomienka očkovania','Vaccination reminder');
    title.textContent=heading;meta.hidden=true;category.hidden=true;
    bubble.removeAttribute('data-later-confirmation');
    if(notification&&text.startsWith(heading+'\n\n'))text=text.slice(heading.length+2);
    else if(notification&&text===heading)text='';
    copy.hidden=!text;
    const passApproval=notification?.type==='pass_request_approved';
    bubble.dataset.reason=schoolNotice?'school':passApproval?'pass-approved':notification?'reservation':'vaccine';
    bubble.toggleAttribute('data-urgent',!!notification&&!passApproval);
    const approvalTail=passApproval?['Platnos\u0165 za\u010dne plyn\u00fa\u0165 prv\u00fdm vyu\u017eit\u00edm.','Validity begins with the first use.'].find(suffix=>text.endsWith(' '+suffix)):null;
    if(approvalTail){
      const tail=document.createElement('span');tail.className='bella-aria-approval-tail';tail.textContent=approvalTail;
      if(copy.textContent!==text||!copy.querySelector('.bella-aria-approval-tail'))copy.replaceChildren(document.createTextNode(text.slice(0,-approvalTail.length)),tail);
    }else if(copy.textContent!==text||copy.querySelector('.bella-aria-approval-tail'))copy.textContent=text;
    const cta=bubble.querySelector('.bella-aria-action');
    const dismissOnly=!!notification&&!notification.vetAction&&!passApproval;
    bubble.toggleAttribute('data-long-notice',!!notification&&text.length>210);
    copy.tabIndex=notification&&text.length>210?0:-1;
    bubble.toggleAttribute('data-dismiss-only',dismissOnly);
    let choices=bubble.querySelector('.bella-aria-vet-actions');
    if(appointmentPrompt){
      cta.hidden=true;bubble.querySelector('.bella-aria-close').hidden=true;bubble.dataset.reason='appointment';bubble.removeAttribute('data-urgent');
      if(!choices){choices=document.createElement('div');choices.className='bella-aria-vet-actions';bubble.append(choices);}
      choices.toggleAttribute('data-returning',appointmentPrompt.returning);const choiceKey=key+':'+JSON.stringify(appointmentPrompt.contact||null);
      const p=appointmentPrompt,entry=p.entry;
      // Use the active vaccine entry rather than a copy of the previous screen's date.
      if(!p.returning){const actual=allVaccines.find(e=>e.key===entry.key&&e.until===entry.until)||entry;
        category.hidden=true;meta.hidden=false;meta.querySelector('strong').textContent=dog.name+' · '+actual.label;
        meta.querySelector('span').textContent=tr('Platné do ','Valid until ')+new Intl.DateTimeFormat(tr('sk-SK','en-GB'),{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(actual.until+'T12:00:00Z'));
        const days=actual.meter.days;meta.querySelector('b').textContent=tr('Zostáva '+days+' '+(days===1?'deň':days>=2&&days<=4?'dni':'dní'),days+' '+(days===1?'day':'days')+' left');
        bubble.dataset.noticeStage=String(entry.stage);
        copy.hidden=true;
      }else {copy.hidden=true;copy.textContent='';}
      if(choices.dataset.key===choiceKey){showBellinAriaModal(host,changedKey);return;}choices.dataset.key=choiceKey;choices.replaceChildren();
      const still=()=>owner===bellaAccountV450()&&dog.id===passportDogV500()?.id&&ariaActive===key;
      const dismiss=()=>{vetPromptDismiss(p.scope,p.entry);vetPromptReturn=null;vetPromptReturnReady=false;closeBellinAriaPresentation();};
      const make=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(still())fn();};choices.append(b);return b;};
      const phone=/^\+[1-9]\d{7,14}$/.test(p.contact?.phone||'');
      choices.toggleAttribute('data-single-ack',!p.returning&&!phone);
      if(!p.returning)make(tr('Beriem na vedomie','Got it'),dismiss);
      else make(tr('Neskôr','Later'),()=>{
        vetPromptDismiss(p.scope,p.entry);vetPromptReturn=null;vetPromptReturnReady=false;
        ariaLaterConfirmation={owner,dogId:dog.id};
        bubble.dataset.laterConfirmation='';title.textContent=tr('Rozumiem.','Understood.');
        copy.hidden=false;copy.replaceChildren(document.createTextNode(tr('Očkovanie si môžete kedykoľvek skontrolovať v preukaze.','You can check the vaccination in the passport at any time.')));
        if(!p.returning&&entry.stage===30&&entry.meter.days>7&&!vetPromptSeenOnDevice(p.scope,entry.key,entry.until,7)){
          const reminder=document.createElement('strong');reminder.textContent=tr('7 dní pred koncom platnosti.','7 days before expiry.');copy.replaceChildren(document.createTextNode(tr('Opäť vám to pripomeniem ','I will remind you again ')),reminder);
        }
        category.hidden=true;meta.hidden=true;choices.replaceChildren();choices.hidden=true;const x=bubble.querySelector('.bella-aria-close');x.hidden=false;x.setAttribute('aria-label',tr('Zavrieť oznam','Dismiss notification'));x.onclick=()=>{if(still()){closeBellinAriaPresentation();window.customerRefreshBellinAria?.();}};title.focus({preventScroll:true});
      });
      choices.hidden=false;
      if(!p.returning&&phone){const a=document.createElement('a');a.textContent=tr('Zavolať na recepciu','Call reception');a.href='tel:'+p.contact.phone;a.className='bella-aria-vet-primary';a.onclick=e=>{if(!still()){e.preventDefault();return;}vetPromptDismiss(p.scope,p.entry);vetPromptReturn={scope:p.scope,entry:p.entry,wentAway:false};vetPromptReturnReady=false;setTimeout(()=>{if(ariaActive===key&&!vetPromptReturnReady)closeBellinAriaPresentation();},0);};choices.append(a);}
      if(p.returning&&phone)make(tr('Zapísať termín','Record appointment'),()=>{dismiss();vetPromptGo(dog,'appointment');}).className='bella-aria-vet-primary';
      showBellinAriaModal(host,changedKey);return;
    }
    choices?.remove();
    cta.hidden=dismissOnly;
    cta.textContent=schoolNotice?tr('Zobraziť oznam','View announcement'):notification?(passApproval?tr('Beriem na vedomie','Got it'):notification.vetAction?(notification.type==='vet_appointment_vaccination'?tr('Pozrieť očkovania','View vaccinations'):tr('Pozrieť termín','View appointment')):''):tr('Aktualizovať očkovanie','Update vaccination');
    cta.onclick=()=>{
      if(owner!==bellaAccountV450()||dog.id!==passportDogV500()?.id||ariaActive!==key)return;
      if(schoolNotice){
        void window.openCustomerAnnouncementV363?.(schoolNotice.id,closeBellinAriaPresentation);
      }else if(notification){
        window.customerBellinActAriaNoticeV561?.(notification.id,true,group);
      }else if(demo){
        ariaDemoDismissed=true;
        closeBellinAriaPresentation();
        openPassportV500();
        byId('customerPassportV500')?.querySelector('#passportVaccine-rabies')?.scrollIntoView?.({block:'center'});
        passportReturnV500=byId('bookingDockDogV485');
      }else{
        openPassportV500(vaccine.key);
        closeBellinAriaPresentation();
        passportReturnV500=byId('bookingDockDogV485');
      }
    };
    const close=bubble.querySelector('.bella-aria-close');
    close.hidden=!notification&&!demo;
    close.setAttribute('aria-label',tr('Zavrieť oznam','Dismiss notification'));
    close.onclick=()=>{
      if(owner!==bellaAccountV450()||dog.id!==passportDogV500()?.id||ariaActive!==key)return;
      if(notification)window.customerBellinActAriaNoticeV561?.(notification.id,false,group);
      else if(demo){ariaDemoDismissed=true;closeBellinAriaPresentation();}
    };
    showBellinAriaModal(host,changedKey);
  };
  let ariaRecheckFrame=0;
  function scheduleAriaRecheck(){
    if(ariaRecheckFrame||!passportDogV500())return;
    ariaRecheckFrame=requestAnimationFrame(()=>{ariaRecheckFrame=0;window.customerRefreshBellinAria?.();});
  }
  const ariaBlockingSelector='[aria-modal="true"],dialog,#bookingTab,#appView,#bookingPickerV37';
  new MutationObserver(records=>{
    if(records.some(r=>r.target===document.documentElement||r.type==='attributes'&&r.target.id!=='bellaAriaDock'&&r.target.matches?.(ariaBlockingSelector)||r.type==='childList'&&[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.id!=='bellaAriaDock'&&n.matches?.(ariaBlockingSelector))))scheduleAriaRecheck();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','aria-modal']});
  new MutationObserver(scheduleAriaRecheck).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-dock-screen','data-bella-screen']});
  window.addEventListener('pagehide',()=>{if(ariaRecheckFrame)cancelAnimationFrame(ariaRecheckFrame);ariaRecheckFrame=0;closeBellinAriaPresentation();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)closeBellinAriaPresentation();else window.customerRefreshBellinAria?.();
  });
  let closeBellaPilotMenu=null;
  function showBellaReservations(show){
    if(!passportDogV500())return;
    if(show)document.documentElement.dataset.bellaScreen='reservations';else delete document.documentElement.dataset.bellaScreen;
    const current=byId('designNearest');if(current?.closest('#bookingPickerV37'))byId('customerInboxV363')?.after(current);
    window.closeBookingPickerV305?.();
    nearest();
    const scroll=byId('bellaOverviewScrollV454');if(scroll)scroll.scrollTop=0;
    const tab=byId('bookingTab');if(tab)tab.scrollTop=0;
    window.scrollTo({top:0,left:0,behavior:'instant'});
  }
  function bellaCompactIdentity(target,container,dogs){
    if(!container)return null;
    const pilot=passportDogV500();
    if(!pilot)return null;
    let card=byId(target);
    if(!card){card=document.createElement('section');card.id=target;card.className='bella-compact-identity';container.prepend(card);}
    const stamp=JSON.stringify(dogs.map(d=>[d.id,d.name]));
    card.classList.toggle('bella-multi',dogs.length>1);
    if(card.dataset.dogs!==stamp){
      card.dataset.dogs=stamp;
      card.innerHTML=dogs.map(d=>`<div class="bella-compact-dog"><div class="bella-compact-photo" aria-hidden="true"></div><strong>${esc(d.name||'Psík')}</strong></div>`).join('');
    }
    card.querySelectorAll('.bella-compact-photo').forEach((photo,i)=>updateDogPhotoV260(photo,dogs[i],''));
    const tr=passportCopyV500,entries=passportVaccineEntriesV503(pilot,bratislavaToday(),true);
    const tag=target==='bellaBookingsDog'?'button':'span';
    let strip=card.querySelector('.bella-compact-vaccines');
    if(!strip){
      strip=document.createElement('div');strip.className='bella-compact-vaccines';strip.setAttribute('role','group');card.append(strip);
      if(tag==='button')strip.addEventListener('click',event=>{
        const button=event.target.closest('button[data-vaccine]');
        if(button&&passportDogV500())openPassportV500(button.dataset.vaccine);
      });
    }
    strip.setAttribute('aria-label',tr('Očkovania · ','Vaccinations · ')+pilot.name);
    const allValid=entries.every(entry=>!entry.submitted&&!entry.l4Missing&&entry.tone==='valid');
    strip.toggleAttribute('data-separate-l4',entries.length===4);
    strip.toggleAttribute('data-all-valid',allValid);
    const markup=allValid?'<span class="bella-all-vaccines-valid">'+bellaApprovedCheck+tr('Všetky očkovania platné','All vaccinations valid')+'</span>':entries.map(({key,label,tone,meter,submitted,l4Missing})=>{
      if(submitted)tone='submitted';else if(l4Missing)tone='missing';
      const stateLabel=submitted?tr('Doklad uložený','Record saved'):passportVaccineStatus(l4Missing?null:meter);
      const glyph={valid:'✓',soon:'!',expired:'!',missing:'?',submitted:'…'}[tone];
      const type=tag==='button'?' type="button"':'';
      return `<${tag}${type} class="passport-overview-status" data-status="${tone}" data-vaccine="${key}" aria-label="${esc(label)} · ${stateLabel}"><strong aria-hidden="true">${glyph}</strong><span>${esc(label)}</span></${tag}>`;
    }).join('');
    if(strip.dataset.markup!==markup){strip.dataset.markup=markup;strip.innerHTML=markup;}
    return card;
  }
  function bellaOverviewDogMeta(dog){
    const age=dogAgeParts(dog.birth_date),en=document.documentElement.lang==='en';
    const ageLabel=!age?'':!en?dogAgeText(dog.birth_date):age.years
      ?age.years+(age.years===1?' year':' years'):age.months
        ?age.months+(age.months===1?' month':' months'):'Under a month';
    return [String(dog.breed||'').trim(),ageLabel].filter(Boolean).join(' · ');
  }
  function bellaSyncPortraitMeta(node,dog){
    const text=bellaOverviewDogMeta(dog);
    node.hidden=!text;
    if(node.textContent!==text)node.textContent=text;
  }
  // Presentation only. The border is one vector with an actual concave notch.
  let bellinCutoutResize;
  function observeBellinCutout(node){
    if(typeof ResizeObserver!=='function')return;
    bellinCutoutResize??=new ResizeObserver(entries=>{
      for(const {target} of entries){
        if(!target.isConnected){bellinCutoutResize.unobserve(target);continue;}
        drawBellinCutout(target);
      }
    });
    bellinCutoutResize.observe(node);
  }
  const bellinCutoutShape='<svg class="bellin-cutout-shape" aria-hidden="true" focusable="false"><path/></svg>';
  const bellinCutoutSymbols={
    submitted:'<path d="M5 2h7l4 4v12H5z M8 10h5 M8 13h4"/>',
    valid:'<path d="m4 10 4 4 8-8"/>',
    soon:'<path stroke-width="1.55" d="M10 2.5 2 17.5h16L10 2.5Z"/><path stroke-width="1.45" d="M10 7.5v4.7 M10 14.6h.01"/>',
    expired:'<path d="M10 4v8 M10 15.5h.01"/>',
    pending:'<circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/>',
    missing:'<path d="M6 10h8"/>'
  };
  function lowerRim(w,h,r){
    // Follow exactly the lower two thirds of the two quadratic corners of the face.
    const y=h-1,x=1+r/9,inset=4;
    return `M ${x} ${y-4*r/9} Q ${1+r/3} ${y} ${1+r} ${y} H ${w-1-r} Q ${w-1-r/3} ${y} ${w-x} ${y-4*r/9} Q ${w-1-r/3} ${y-inset} ${w-1-r} ${y-inset} H ${1+r} Q ${1+r/3} ${y-inset} ${x} ${y-4*r/9} Z`;
  }
  function drawBellinCutout(node){
    if(node.classList.contains('customer-notice-panel-v383')){
      const edge=node.querySelector('.notice-edge');
      const w=node.offsetWidth,h=10;
      if(edge&&w>30){
        edge.setAttribute('viewBox','0 0 '+w+' '+h);
        edge.firstElementChild.setAttribute('d',lowerRim(w,h,13));
      }
      return;
    }

    const vector=node.querySelector(':scope > .bellin-cutout-shape'),path=vector?.firstElementChild;
    const w=node.clientWidth,h=node.clientHeight;
    if(!path||w<45||h<38)return;
    const section=!!node.dataset.bellinSection&&!node.hasAttribute('data-bellin-archive');
    const tiny=node.dataset.bellinCutout==='action'||node.id==='designTicket',n=section?34:27,r=tiny?10:13;
    const corner=node.matches('.design-visit-card,.care-card.passport-vaccine,.passport-prevention-cards article');
    const d=corner?`M 27 1 H ${w-r-1} Q ${w-1} 1 ${w-1} ${r+1} V ${h-r-1} Q ${w-1} ${h-1} ${w-r-1} ${h-1} H ${r+1} Q 1 ${h-1} 1 ${h-r-1} V 23 Q 1 20 3.2 19.9 A 15 15 0 0 0 22.6 1.1 Q 24 1 27 1 Z`:`M ${n+12} 1 H ${w-r-1} Q ${w-1} 1 ${w-1} ${r+1} V ${h-r-1} Q ${w-1} ${h-1} ${w-r-1} ${h-1} H ${r+1} Q 1 ${h-1} 1 ${h-r-1} V ${n+12} Q 1 ${n+2} 11 ${n+2} C ${n-1} ${n+3} ${n+2} ${n-4} ${n+2} 11 Q ${n+2} 1 ${n+12} 1 Z`;
    if(node.hasAttribute('data-bellin-section')||node.id==='designTicket')node.style.setProperty('--bellin-surface-clip',`path("${d}")`);
    if(node.classList.contains('vet-appointment-intro-notify')){node.style.setProperty('--bellin-vet-reminder-clip','path(\"'+d+'\")');node.dataset.bellinReminderFlat='';}
    vector.setAttribute('viewBox',`0 0 ${w} ${h}`);
    if(node.dataset.bellinSection==='calendar')vector.setAttribute('preserveAspectRatio','none');
    path.setAttribute('d',d);
    path.setAttribute('transform',node.dataset.bellinSide==='end'?`translate(${w} 0) scale(-1 1)`:'');
    if(node.matches('#bellaOverviewScrollV454 > #designNearest:not([data-bellin-archive]) .design-visit-card:is([data-status=approved],[data-status=pending]), :is(#customerPassportV500,#bellaOverviewVaccines) .bellin-vaccine-carousel > .passport-vaccine, .passport-prevention-cards article, [data-prevention-row]')){
      let lip=vector.querySelector('.bellin-card-lip');
      if(!lip){
        lip=document.createElementNS('http://www.w3.org/2000/svg','path');
        lip.setAttribute('class','bellin-card-lip');
        vector.append(lip);
        const flat=lip.cloneNode();
        flat.setAttribute('class','bellin-flat-edge');
        vector.append(flat);
      }
      lip.setAttribute('d',`M 3 ${h-6} Q 6 ${h-1} ${r+1} ${h-1} H ${w-r-1} Q ${w-6} ${h-1} ${w-3} ${h-6}`);
      lip.nextElementSibling.setAttribute('d',lowerRim(w,h,r));
    } else vector.querySelectorAll('.bellin-card-lip,.bellin-flat-edge').forEach(edge=>edge.remove());
  }
  function decorateBellinCutout(node,tone,side='start'){
    node.dataset.bellinCutout=tone;
    node.dataset.bellinSide=side;
    if(!node.querySelector(':scope > .bellin-cutout-shape')){
      node.insertAdjacentHTML('afterbegin',bellinCutoutShape);
      observeBellinCutout(node);
    }
    if(tone!=='action'){
      const badge=node.querySelector(':scope > .bellin-state-icon');
      if(!badge||badge.dataset.tone!==tone){
        badge?.remove();
        node.insertAdjacentHTML('beforeend',`<span class="bellin-state-icon" data-tone="${tone}" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${bellinCutoutSymbols[tone]}</svg></span>`);
      }
    }
    drawBellinCutout(node);
  }
  function syncBellaOverviewMessage(){
    window.refreshBellinChatPresence?.();
    const profile=byId('bookingDogProfile');
    const dual=profile?.classList.contains('dual-dog-v241');
    const hasPass=byId('designTicket')?.parentElement===profile;
    const host=dual||hasPass?profile:byId('bellaOverviewPortrait');
    let actions=byId('bellaOverviewActions');
    if(!host||!passportDogV500()||document.documentElement.dataset.bellaScreen==='reservations'){
      actions?.remove();profile?.removeAttribute('data-bellin-profile-layout');return;
    }
    profile.dataset.bellinProfileLayout=dual?'multi':hasPass?'pass':'single';
    if(!actions){
      actions=document.createElement('div');actions.id='bellaOverviewActions';
      actions.innerHTML='<button id="bellaOverviewPassport" type="button"><span class="bellin-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18v14H3z M6 12 5 9l2.5 1h2L12 9l-1 3v1.5a2.5 2.5 0 0 1-5 0z M14 10h4m-4 4h4"/></svg></span><span class="bellin-action-label"></span></button>'
        +'<button id="bellaOverviewMessages" type="button"><span class="bellin-action-icon" aria-hidden="true"><svg aria-hidden="true"><use href="#ci-message"/></svg></span><span class="bellin-action-label"></span><i hidden aria-hidden="true"></i></button>';
      actions.firstElementChild.addEventListener('click',()=>openPassportV500());
      actions.lastElementChild.addEventListener('click',()=>openCustomerChat());
    }
    if(actions.parentElement!==host)host.append(actions);
    const tr=passportCopyV500,chat=byId('bellaOverviewMessages'),badge=chat.lastElementChild;
    let phone=byId('bellaOverviewPhone');
    if(!phone){phone=document.createElement('a');phone.id='bellaOverviewPhone';phone.href=document.querySelector('.call-card[href^=tel]')?.getAttribute('href')||'tel:+421951069395';phone.innerHTML='<span class="bellin-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2c-3-1.2-5.8-4-7-7l2-2-2-5Z"/></svg></span><span class="bellin-action-label"></span>';actions.append(phone);}
    phone.lastElementChild.textContent=tr('Zavolajte nám','Call us');
    const unread=(state.data?.messages||[]).filter(message=>message.sender_role==='staff'&&!message.read_at).length;
    actions.firstElementChild.querySelector('.bellin-action-label').textContent=tr('Preukaz psíka','Dog record');
    actions.firstElementChild.setAttribute('aria-label',tr('Preukaz psíka','Dog record'));
    chat.querySelector('.bellin-action-label').textContent=tr(dual||hasPass?'Napíšte nám':'Napíšte nám správu','Message us');
    chat.dataset.unread=String(unread);
    chat.setAttribute('aria-label',tr('Napíšte nám správu','Message us')+(unread?tr(', '+unread+' neprečítaných',', '+unread+' unread'):''));
    badge.textContent=unread>99?'99+':String(unread);badge.hidden=!unread;
  }
  addCustomerHook('afterUpdateUnread',syncBellaOverviewMessage);
  function restoreBellaOverviewPortrait(){
    const center=byId('bellaOverviewPortrait');
    if(!center)return;
    const avatar=byId('bookingDogAvatar'),name=byId('bookingDogName');
    if(avatar){
      avatar.removeAttribute('role');avatar.removeAttribute('tabindex');avatar.removeAttribute('aria-label');
      byId('bookingDogDetailsOpenV242')?.prepend(avatar);
    }
    if(name)(byId('designDogName')||byId('bookingDogDetailsOpenV242'))?.append(name);
    center.remove();
  }
  function syncPassportV500(){
    syncCustomerMenuWordmarkV582();
    const dog=passportDogV500();
    syncBellaShell(dog);
    const profileRoot=byId('bookingDogProfile');
    const host=profileRoot?.classList.contains('dual-dog-v241')
      ? profileRoot.querySelector('[data-dog-panel="'+Number(dog?.id)+'"] .dual-dog-info-v254')
      : profileRoot?.querySelector('.dog-overview-content');
    profileRoot?.toggleAttribute('data-passport-overview',!!dog&&!!host);
    const openedPhoto=byId('customerPassportV500')?.querySelector('.passport-photo');
    if(dog&&openedPhoto)updatePassportPortrait(openedPhoto,dog);
    const navLabel=byId('bookingDockDogV485')?.lastElementChild;
    if(navLabel)navLabel.textContent=dog?passportCopyV500('Preukaz psíka','Dog record'):passportCopyV500('Môj psík','My dog');
    const menuIcon=byId('bookingDockSettingsV485')?.querySelector('use');
    if(menuIcon)menuIcon.setAttribute('href',dog?'#ci-passport-menu-v503':'#ci-settings');
    // The overview host can disappear for one render while the passport is open.
    // Only the same authorized dog may retain the mounted editor.
    const mounted=byId('customerPassportPageV500');
    if(chatPassport&&(!dog||!mounted?.passportCurrent?.()))window.discardSupportChatV632?.();
    if(dog&&mounted&&!mounted.passportCurrent?.()){closePassportV500(false);return;}
    if(dog&&!host&&mounted)return;
    if(!dog||!host){
      document.querySelectorAll('[data-bellin-section]').forEach(node=>{
        node.querySelectorAll(':scope > :is(.bellin-state-icon,.bellin-cutout-shape)').forEach(part=>part.remove());
        delete node.dataset.bellinSection;delete node.dataset.bellinCutout;delete node.dataset.bellinSide;
      });
      closePassportV500(false);return;
    }
    if(profileRoot.classList.contains('dual-dog-v241')){
      restoreBellaOverviewPortrait();
      for(const row of state.data.dogs||[]){
        const photo=profileRoot.querySelector('[data-dog-panel="'+Number(row.id)+'"] .dual-dog-photo-v254');
        if(!photo)continue;
        let meta=photo.querySelector('.bella-dual-photo-meta');
        if(!meta){meta=document.createElement('small');meta.className='bella-dual-photo-meta';photo.append(meta);}
        photo.dataset.frame=row.sex||'';
        bellaSyncPortraitMeta(meta,row);
      }
    }
    else{
      const avatar=byId('bookingDogAvatar'),name=byId('bookingDogName');
      if(avatar)avatar.dataset.frame=dog.sex||'';
      if(avatar&&name&&!byId('bellaOverviewPortrait')){
        const center=document.createElement('div');center.id='bellaOverviewPortrait';
        const caption=document.createElement('div');caption.className='bella-overview-caption';
        const meta=document.createElement('small');meta.id='bellaOverviewMeta';
        caption.append(meta,name);center.append(avatar,caption);profileRoot.prepend(center);
      }
      const center=byId('bellaOverviewPortrait');
      if(center){
        center.dataset.photoTone=dog.sex==='male'?'blue':dog.sex==='female'?'pink':'neutral';
        if(avatar){
          updateDogPhotoV260(avatar,dog,'');
          avatar.setAttribute('role','button');avatar.tabIndex=0;
          avatar.setAttribute('aria-label',passportCopyV500('Otvoriť fotku: ','View photo: ')+dog.name);
        }
      }
      const meta=byId('bellaOverviewMeta');
      if(meta)bellaSyncPortraitMeta(meta,dog);
    }

  }
  function openBellinPortrait(event){
    const target=event.target?.closest?.('#bellaOverviewPortrait #bookingDogAvatar,#bookingDogProfile [data-dog-panel] .dual-dog-photo-v254');
    const pilot=passportDogV500(),tab=byId('bookingTab');
    if(!target||!pilot||tab?.classList.contains('hidden')||document.documentElement.dataset.bellaScreen==='reservations')return;
    if(event.type==='keydown'&&(!target.matches('#bookingDogAvatar')||!['Enter',' '].includes(event.key)))return;
    const id=target.closest('[data-dog-panel]')?.dataset.dogPanel||pilot.id;
    const dog=state.data.dogs.find(row=>Number(row.id)===Number(id));
    if(!dog)return;
    event.preventDefault();event.stopImmediatePropagation();
    target.focus({preventScroll:true});
    const label=passportCopyV500('Fotka psíka','Dog photo');
    showModal(label,'',dog.sex!=='male',false,'portrait');
    const body=byId('customerDesignModalBody');
    const figure=document.createElement('figure'),photo=document.createElement('div'),caption=document.createElement('figcaption');
    photo.className='bellin-photo-zoom';
    caption.textContent=[dog.name,bellaOverviewDogMeta(dog)].filter(Boolean).join(' · ');
    caption.title=caption.textContent;
    updateDogPhotoV260(photo,dog,label+': '+dog.name,{fullSize:true});
    figure.append(photo,caption);body.replaceChildren(figure);
  }
  document.addEventListener('click',openBellinPortrait,true);
  document.addEventListener('keydown',openBellinPortrait,true);
  // Recover the verified overview presentation on return from background independently of assistant mounting.
  function restoreOverviewPresentationV458(){
    if(!bellaReadyV450())return;
    checkBellaV450();
    if(overviewEnabledV457()){ticket();renderBellaV450();window.customerRefreshNoticeOverviewV376?.();bellaMiddleV454();
      const dog=passportDogV500();
      if(!document.hidden&&!byId('customerPassportPageV500')&&byId('navBooking')?.classList.contains('active')&&vetPromptAllowed(dog)&&(!vetCacheMatches(vetPromptCache,vetCacheAuthority(dog))||Date.now()-vetPromptCache.at>60000))overviewCareStateV589?.refreshVet?.();
    }
  }
  window.addEventListener('pageshow',restoreOverviewPresentationV458);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')restoreOverviewPresentationV458();});
  function bellaCopyV450(){
    const model=window.customerOverviewBookingGuidanceV442?.();if(!model?.next)return null;
    const en=document.documentElement.lang==='en',tr=(sk,english)=>en?english:sk;
    const messages=window.customerBellaNotificationsV454?.()||[];
    const alerts=messages.filter(n=>n.type!=='poll_invitation');
    const alert=alerts.find(n=>/cancel|clos|reject/i.test(n.type))||alerts[0];
    if(alert){const body=[alert.title,alert.body].filter(Boolean).join(' · ');return {text:tr('Haf! ','Woof! ')+body,action:alert.type==='pass_expiry'?tr('Vybrať termín','Choose a date'):tr('Rozumiem','Got it'),notification:alert.id,emphasis:[alert.title]};}
    const notice=window.customerBellaPriorityNoticeV450?.();
    if(notice&&Number.isFinite(notice.id)&&notice.id>0)return {text:tr('Haf! Máme pre vás nový oznam. ','Woof! We have a new announcement. ')+notice.title,action:tr('Otvoriť oznam','Open announcement'),notice:notice.id,emphasis:[notice.title]};
    const poll=window.customerPollPriorityV454?.();
    if(poll){const invite=messages.find(n=>n.type==='poll_invitation');return {text:tr('Haf! Zaujíma nás váš názor. Zapojte sa do hlasovania.','Woof! We would love your opinion. Take part in our poll.'),action:tr('Zobraziť hlasovanie','View poll'),poll:true,notification:invite?.id,emphasis:[tr('hlasovania','poll')]};}
    const next=model.next,clock=overviewClock();
    // Thank owners for a booking on any future date. Use the same selected-dog
    // scope as Overview so switching to an unbooked second dog restores guidance.
    const bookings=next.hasFutureBooking?futureItems(clock.date).filter(r=>Number(r.dog_id)===Number(model.dogId)):[];
    const dogIds=new Set(bookings.map(r=>Number(r.dog_id))),names=(state.data.dogs||[]).filter(d=>dogIds.has(Number(d.id))).map(d=>String(d.name||'')).filter(Boolean);
    const bookAction=tr('Rezervovať miesto','Book a place');
    if(model.missed)return {text:tr('Haf! Nestihli ste rezervovať miesto do nedele? Ak je ešte voľné miesto, vyberte deň a odošlite žiadosť.','Woof! Missed the Sunday deadline? If there is still a free place, choose a date and send a request.'),action:bookAction};
    if(bookings.length&&names.length){
      const joined=new Intl.ListFormat(en?'en':'sk',{style:'long',type:'conjunction'}).format(names);
      const pending=bookings.some(r=>r.status==='pending');
      return {text:pending?tr('Haf! Ďakujeme za rezerváciu. Žiadosť pre '+joined+' čaká na schválenie.','Woof! Thanks for booking. A request for '+joined+' is awaiting approval.'):tr('Haf! Ďakujeme za rezerváciu. Tešíme sa na návštevu: '+joined+'!','Woof! Thanks for booking. We look forward to seeing '+joined+'!'),emphasis:[joined]};
    }
    if(!next.hasFutureBooking&&clock.date===next.deadline&&clock.minutes>=1200)return {text:tr('Haf! Riadna uzávierka na budúci týždeň už skončila. Ak je ešte voľné miesto, pošlite žiadosť.','Woof! The regular deadline for next week has passed. If a place is available, send a request.'),action:bookAction};
    if(!next.hidden){
      const date=new Intl.DateTimeFormat(en?'en-GB':'sk-SK',{day:'numeric',month:'numeric',timeZone:'UTC'}).format(new Date(next.deadline+'T12:00:00Z'));
      const days=Math.max(0,Math.round((Date.parse(next.deadline+'T12:00:00Z')-Date.parse(clock.date+'T12:00:00Z'))/86400000));
      const sk=days===0?'Haf! Dnes do 20:00 rezervujte miesto na ďalší týždeň.':days===1?'Haf! Na rezerváciu zostáva už len 1 deň. Do nedele '+date+' do 20:00.':days<=4?'Haf! Na rezerváciu zostávajú '+(days===2?'už len ':'')+days+' dni. Do nedele '+date+' do 20:00.':'Haf! Rezervujte miesto na ďalší týždeň do nedele '+date+' do 20:00.';
      return {text:tr(sk,'Woof! '+(days===0?'Book today by 8 PM.':days===1?'Only 1 day left to book. By Sunday '+date+' at 8 PM.':days+' days left to book. By Sunday '+date+' at 8 PM.')),action:bookAction};
    }
    return {text:tr('Haf! Tešíme sa na ďalšie dni v Chvostíkove.','Woof! We look forward to more days at Chvostíkovo.')};
  }
  function bellaEmphasizeV455(node,copy){
    const value=String(copy.text||''),key=JSON.stringify([value,copy.emphasis||[]]);
    if(node.dataset.copyKeyV455===key)return;
    const ranges=[];
    for(const word of copy.emphasis||[]){if(!word)continue;const at=value.indexOf(word);if(at>=0)ranges.push([at,at+word.length]);}
    const important=/už len\s+\d+\s+(?:deň|dni|dní)|zostáva(?:jú)?\s+\d+\s+(?:deň|dni|dní)|(?:do\s+)?(?:nedele|nedeľu|nedeľa|Sunday)\s+\d{1,2}\.\s*\d{1,2}\.(?:\s*do\s*\d{1,2}:\d{2})?|\b\d{1,2}\.\s*\d{1,2}\.(?:\s*\d{4})?|\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:AM|PM)\b|čaká na schválenie|zrušen[áéý]|zatvoren[áéý]|voľné miesto|nový oznam|platnosti permanentky|platnosti očkovania|posledný vstup|Only 1 day|\d+ days left|awaiting approval|new announcement|cancelled|closed/giu;
    for(const match of value.matchAll(important))ranges.push([match.index,match.index+match[0].length]);
    ranges.sort((a,b)=>a[0]-b[0]);const merged=[];
    for(const range of ranges){const last=merged.at(-1);if(last&&range[0]<=last[1])last[1]=Math.max(last[1],range[1]);else merged.push(range);}
    const fragment=document.createDocumentFragment();let pos=0;
    for(const [start,end] of merged){fragment.append(document.createTextNode(value.slice(pos,start)));const strong=document.createElement('strong');strong.textContent=value.slice(start,end);fragment.append(strong);pos=end;}
    fragment.append(document.createTextNode(value.slice(pos)));node.replaceChildren(fragment);node.dataset.copyKeyV455=key;
  }
  function renderBellaV450(){
    if(!overviewEnabledV457()){clearBellaUiV450();return;}
    const anchor=byId('designNearest'),overview=byId('bookingTab');if(!anchor||!overview){clearBellaUiV450();return;}
    document.documentElement.classList.add('overview-pilot-active-v457');
    bellaMiddleV454();
    if(!bellaEnabledV450()){hideBellaAssistantV457();return;}
    const copy=bellaCopyV450();if(!copy){hideBellaAssistantV457();return;}
    let host=byId('customerBellaPilotV450');
    if(!host){
      overview.style.setProperty('--bella-height-v453','118px');
      host=document.createElement('section');host.id='customerBellaPilotV450';host.className='bella-pilot-v450';host.setAttribute('translate','no');host.setAttribute('aria-label','Bella');
      const photo=document.createElement('img');photo.src='/bella-pilot-v453.webp';photo.alt='';photo.decoding='async';photo.width=58;photo.height=60;
      const bubble=document.createElement('div');bubble.className='bella-bubble-v450';
      const identity=document.createElement('div');identity.className='bella-identity-v456';
      const name=document.createElement('strong');name.className='bella-name-v456';name.textContent='Bella';identity.append(photo,name);
      const message=document.createElement('p');message.className='bella-message-v450';
      const action=document.createElement('button');action.type='button';action.className='bella-action-v450';action.onclick=()=>{
        if(!bellaEnabledV450())return;
        if(action.dataset.notification)window.customerBellaActNotificationV454?.(Number(action.dataset.notification));
        else if(action.dataset.poll==='true')window.customerPollOpenOverviewV454?.();
        else if(action.dataset.notice)void window.openCustomerAnnouncementV363?.(Number(action.dataset.notice));
        else window.openBookingPickerV37?.();
      };
      bubble.append(message,action);host.append(identity,bubble);
    }
    const msg=host.querySelector('.bella-message-v450'),action=host.querySelector('.bella-action-v450');
    const raw=String(copy.text||'');const greeting=raw.match(/^(Haf!|Woof!)\s*/);
    const body=greeting?raw.slice(greeting[0].length).trimEnd():raw;
    const text=greeting?body+(/[.!?…]$/u.test(body)?' ':'. ')+greeting[1]:body;
    bellaEmphasizeV455(msg,{...copy,text});
    if(action.textContent!==(copy.action||''))action.textContent=copy.action||'';
    action.hidden=!copy.action;action.dataset.booking=String(!!copy.action&&!copy.notification&&!copy.poll&&!copy.notice);action.dataset.notice=copy.notice?String(copy.notice):'';
    action.dataset.notification=copy.notification?String(copy.notification):'';action.dataset.poll=String(!!copy.poll);
    host.dataset.notice=String(!!copy.notice);
    if(host.parentElement!==overview)overview.append(host);
    if(!bellaSizeObserverV453&&typeof ResizeObserver==='function'){
      bellaSizeObserverV453=new ResizeObserver(()=>{
        if(bellaSizeFrameV477)return;
        bellaSizeFrameV477=requestAnimationFrame(()=>{
          bellaSizeFrameV477=0;if(!bellaEnabledV450()||!host.isConnected)return;
          const height=Math.ceil(host.getBoundingClientRect().height),next=height+'px';
          if(height>0&&overview.style.getPropertyValue('--bella-height-v453')!==next)
            overview.style.setProperty('--bella-height-v453',next);
        });
      });
      bellaSizeObserverV453.observe(host);
    }
    document.documentElement.classList.add('bella-pilot-active-v450');
  }
  window.customerBellaRefreshV450=()=>{if(overviewEnabledV457())renderBellaV450();window.customerRefreshBellinAria?.();};
  // Keep the text in the chosen language even when no customer data changes.
  function labelVisitArrows(root){
    root?.querySelector('[data-bella-visit-step=previous]')?.setAttribute('aria-label',passportCopyV500('Predchádzajúca rezervácia','Previous reservation'));
    root?.querySelector('[data-bella-visit-step=next]')?.setAttribute('aria-label',passportCopyV500('Nasledujúca rezervácia','Next reservation'));
  }
  new MutationObserver(()=>{
    if(bellaEnabledV450())renderBellaV450();
    labelVisitArrows(document.querySelector('#designNearest>.bella-visit-arrows'));
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function bellinCapacityLabel(count){
    const unit=count===1?'miesto':count>=2&&count<=4?'miesta':'miest';
    return count+' '+passportCopyV500(unit,count===1?'place':'places');
  }
  function bellaCapacityV450(button,day,showCapacity){
    let bar=button.querySelector('.bella-capacity-v450');
    const capacity=Number(day.capacity),occupied=Number(day.occupied);
    if(!bellaReadyV450()||!showCapacity||!['free','limited'].includes(button.dataset.capacityLevel)||day.capacity==null||day.occupied==null||!Number.isFinite(capacity)||capacity<=0||!Number.isFinite(occupied)||occupied<0){bar?.remove();return;}
    if(!bar){bar=document.createElement('i');bar.className='bella-capacity-v450';bar.setAttribute('aria-hidden','true');bar.append(document.createElement('i'));button.append(bar);}
    bar.firstElementChild.style.width=(Math.min(1,occupied/capacity)*100)+'%';
  }
  // Public dock preserves the legacy actions behind the new accessible entry points.
  function bookingDockLabelV485(sk,en){return document.documentElement.lang==='en'?en:sk;}
  function bookingDockButtonV485(id,iconId,label){
    const button=document.createElement('button');button.id=id;button.type='button';button.className='nav-item-v36 booking-dock-entry';
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
    button.innerHTML='<span class="nav-icon-v36"><svg aria-hidden="true"><use href="#'+iconId+'"/></svg></span><span></span>';
    button.lastElementChild.textContent=label;
    return button;
  }
  function renderBookingDockDogPhoto(button){
    const icon=button?.firstElementChild;
    if(!icon)return;
    const dog=selectedDog();
    let photo=icon.querySelector('.booking-dock-dog-photo');
    if(!dog?.photo_url||!state.session?.user?.id){photo?.remove();return;}
    if(!photo){
      photo=document.createElement('span');photo.className='booking-dock-dog-photo';
      photo.setAttribute('aria-hidden','true');icon.append(photo);
    }
    updateDogPhotoV260(photo,dog,'');
  }
  const dockRootV500=document.documentElement;
  let chatPassport=null;
  function setDockMessageV500(open,restore=true){
    if(open){
      if(dockRootV500.dataset.dockScreen==='messages')return;
      const page=byId('customerPassportPageV500');
      if(page?.passportCurrent?.()){
        chatPassport={page,inert:page.inert,top:page.scrollTop};
        page.inert=true;
        byId('bookingDockDogV485')?.removeAttribute('aria-current');
      }
      dockRootV500.dataset.dockScreen='messages';
    }else if(dockRootV500.dataset.dockScreen==='messages'){
      delete dockRootV500.dataset.dockScreen;
      const prior=chatPassport;chatPassport=null;
      if(prior&&prior.page===byId('customerPassportPageV500')){
        if(restore&&prior.page.passportCurrent?.()){
          prior.page.inert=prior.inert;prior.page.scrollTop=prior.top;
          dockRootV500.dataset.dockScreen='passport';
          byId('bookingDockDogV485')?.setAttribute('aria-current','page');
        }else closePassportV500(false);
      }
    }
    const chat=byId('customerMessagesV363'),home=byId('navBooking');
    if(open){chat?.setAttribute('aria-current','page');home?.removeAttribute('aria-current');}
    else{chat?.removeAttribute('aria-current');if(home?.classList.contains('active')&&dockRootV500.dataset.bellaScreen!=='reservations')home.setAttribute('aria-current','page');}
    syncBellaBookingDock();
  }
  function mountBookingDockV485(){
    if(!document.body||!state.session)return;
    const nav=document.querySelector('.bottom-nav'),legacy=byId('navBookAddV220'),oldMenu=byId('navDog'),messages=byId('customerMessagesV363'),shop=byId('customerShopV414');
    if(!nav||!legacy||!oldMenu||!messages||!shop)return;
    document.documentElement.classList.add('booking-dock-v485');
    if(byId('bookingDockMenuV485')){
      renderBookingDockDogPhoto(byId('bookingDockDogV485'));
      byId('bookingDockDogV485').lastElementChild.textContent=bookingDockLabelV485('Môj psík','My dog');
      byId('bookingDockSettingsV485').lastElementChild.textContent=bookingDockLabelV485('Menu','Menu');
      return;
    }
    const dialog=document.createElement('dialog');dialog.id='bookingDockMenuV485';dialog.className='booking-dock-menu';dialog.setAttribute('aria-labelledby','bookingDockMenuTitleV485');
    const card=document.createElement('section');card.className='booking-dock-card';dialog.append(card);
    let trigger=null,holdInert=[],pilotOverlay=false;
    const backdrop=document.createElement('div');backdrop.className='booking-dock-backdrop-v500';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');
    const dog=bookingDockButtonV485('bookingDockDogV485','ci-dock-paw','Môj psík');
    const settings=bookingDockButtonV485('bookingDockSettingsV485','ci-settings','Menu');
    messages.before(dog);shop.after(settings);renderBookingDockDogPhoto(dog);
    document.body.append(backdrop,dialog);
    function resetDock(restoreFocus=true){
      if(!trigger)return;
      const previous=trigger;trigger=null;previous.setAttribute('aria-expanded','false');
      backdrop.hidden=true;
      if(!pilotOverlay&&(dockRootV500.dataset.dockScreen==='dog'||dockRootV500.dataset.dockScreen==='settings'))delete dockRootV500.dataset.dockScreen;
      dockRootV500.removeAttribute('data-bellin-menu-open');
      pilotOverlay=false;
      for(const [el,wasInert] of holdInert)if(el.isConnected)el.inert=wasInert;
      holdInert=[];
      const home=byId('navBooking');if(home?.classList.contains('active'))home.setAttribute('aria-current','page');
      syncBellaBookingDock();
      if(restoreFocus&&previous.isConnected)previous.focus({preventScroll:true});
    }
    function dismissDock(restoreFocus=true){
      if(restoreFocus&&dialog.open&&pilotOverlay&&lightPilotMotion(dialog)){
        if(dialog.hasAttribute('data-bellin-closing'))return;
        dialog.setAttribute('data-bellin-closing','');dialog.inert=true;
        const previous=trigger;
        resetDock(false);
        // The dock is hidden while the native sheet is open. Restore its trigger
        // only after close has made it visible and native focus restoration has run.
        animateSheet(dialog,false,()=>{
          if(dialog.open)dialog.close();dialog.inert=false;dialog.removeAttribute('data-bellin-closing');
          if(!dialog.open&&previous?.isConnected)previous.focus({preventScroll:true});
        });
        return;
      }
      stopSheetMotion(dialog);
      if(dialog.open)dialog.close();
      dialog.inert=false;dialog.removeAttribute('data-bellin-closing');resetDock(restoreFocus);
    }
    closeBellaPilotMenu=()=>{if(dialog.open&&dialog.hasAttribute('data-bella-menu'))dismissDock(false);};
    dialog.addEventListener('close',()=>{if(!dialog.open){stopSheetMotion(dialog);dialog.inert=false;dialog.removeAttribute('data-bellin-closing');resetDock();}});
    backdrop.addEventListener('click',()=>dismissDock());
    // The dock remains interactive while this non-modal panel is open.
    // After a touch/locale change, keyboard focus can be outside the panel.
    document.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||event.defaultPrevented||!dialog.open)return;
      if(document.querySelector('dialog:modal')||[...document.querySelectorAll('[aria-modal="true"]')].some(el=>el.getClientRects().length))return;
      event.preventDefault();dismissDock();
    });
    dialog.addEventListener('keydown',event=>{if(event.key==='Tab')dialog.dataset.keyboardFocus='true';});
    dialog.addEventListener('pointerdown',()=>{dialog.dataset.keyboardFocus='false';});
    nav.addEventListener('click',event=>{
      const button=event.target.closest('button,a[href]');
      if(!button||!state.session)return;
      if(button.id==='customerShopV414')return;
      if(dockRootV500.dataset.dockScreen==='messages'){
        if(button===messages){event.preventDefault();event.stopImmediatePropagation();return;}
        byId('supportChatCloseV52')?.click();
      }
      if(button===messages&&passportDogV500()){
        event.preventDefault();event.stopImmediatePropagation();
        if(dialog.open)dismissDock(false);
        openCustomerChat();return;
      }
      // A dock overlay preserves the underlying tab and its open entries.
      if(button===settings&&passportDogV500()){
        event.preventDefault();event.stopImmediatePropagation();
        if(dialog.hasAttribute('data-bellin-closing')){
          dismissDock(false);open('settings',settings,event);
        }else if(dialog.open)dismissDock();
        else open('settings',settings,event);
        return;
      }
      if((pilotOverlay||dialog.hasAttribute('data-bellin-closing'))&&dialog.open)dismissDock(false);
      if(dockRootV500.dataset.dockScreen==='passport'&&button.id==='bookingDockDogV485'&&!byId('customerPassportPageV500')?.hasAttribute('data-owner-details')){event.preventDefault();event.stopPropagation();return;}
      if(dockRootV500.dataset.dockScreen==='passport')closePassportV500(false);

      if(passportDogV500()&&button.id!=='bellaCalendarDock'&&byId('bookingPickerV37')&&!byId('bookingPickerV37').classList.contains('hidden')&&!byId('bookingPickerV37').hasAttribute('data-bellin-inline')){
        window.closeBookingPickerV305?.();
        if(!byId('bookingPickerV37').classList.contains('hidden')){event.preventDefault();event.stopPropagation();return;}
      }
      if(button.id==='bookingDockDogV485'&&passportDogV500()){
        event.preventDefault();event.stopPropagation();dismissDock(false);openPassportV500();return;
      }
      if(dialog.open){
        if(button===trigger){event.preventDefault();event.stopPropagation();dismissDock();return;}
        dismissDock(false);
      }
      if(button.id==='navGradebook'&&gradebookPilotDogV1()){event.preventDefault();event.stopPropagation();openGradebookPilotV1();return;}
      if(passportDogV500()&&button.id==='bellaCalendarDock'){
        event.preventDefault();event.stopPropagation();
        const picker=byId('bookingPickerV37');
        if(!picker||picker.classList.contains('hidden'))byId('navBookAddV220')?.click();
        else scrollToBellinCalendar();
        return;
      }
      if(passportDogV500()&&button.id==='bellaReservationsDock'){
        event.preventDefault();event.stopPropagation();showBellaReservations(true);return;
      }
      if(passportDogV500()&&button.id==='navBooking')showBellaReservations(false);
      if(button===messages){
        event.preventDefault();event.stopImmediatePropagation();
        openCustomerChat();
      }
    },true);
    function open(type,button,event){
      if(!state.session||dialog.open)return;
      // Bellin Menu opens from the navigation edge, over the profile.
      dialog.dataset.keyboardFocus=String(!!event?.isTrusted&&event.detail===0&&button.matches(':focus-visible'));
      trigger=button;button.setAttribute('aria-expanded','true');
      pilotOverlay=type==='settings'&&!!passportDogV500();
      if(pilotOverlay)dockRootV500.setAttribute('data-bellin-menu-open','');
      else{
        byId('navBooking')?.removeAttribute('aria-current');
        dockRootV500.dataset.dockScreen=type;
        syncBellaBookingDock();
      }
      const behind=['appView','bookingPickerV37'];
      if(pilotOverlay)behind.push('customerPassportPageV500','supportChatModalV52');
      holdInert=behind.map(byId).filter(Boolean).map(el=>[el,el.inert]);
      for(const [el] of holdInert)el.inert=true;
      renderCard(type);backdrop.hidden=false;dialog.show();
      if(pilotOverlay&&lightPilotMotion(dialog))animateSheet(dialog,true);
      dialog.querySelector('.booking-dock-close')?.focus({preventScroll:true});
    }
    function renderCard(type,prefsOpen=false,contactOpen=false){
      card.replaceChildren();
      const pilot=type==='settings'&&!!passportDogV500();
      dialog.toggleAttribute('data-bella-menu',pilot);
      const heading=document.createElement('h2');heading.id='bookingDockMenuTitleV485';heading.textContent=type==='dog'?bookingDockLabelV485('Môj psík','My dog'):bookingDockLabelV485('Menu','Menu');
      const close=document.createElement('button');close.type='button';close.autofocus=true;close.className='booking-dock-close';close.textContent='×';close.setAttribute('aria-label',bookingDockLabelV485('Zavrieť','Close'));close.addEventListener('click',()=>dismissDock());
      const header=document.createElement('header');header.append(heading,close);card.append(header);
      const addRow=(source,iconId,sk,en,destination=card)=>{
        const row=document.createElement('button');row.type='button';row.className='booking-dock-row';row.dataset.dockAction=source;
        row.innerHTML='<svg aria-hidden="true"><use href="#'+iconId+'"/></svg><span></span><b aria-hidden="true">›</b>';
        row.querySelector('span').textContent=bookingDockLabelV485(sk,en);
        row.addEventListener('click',()=>{
          if(source==='passportOwnerDetails'){
            dismissDock(false);
            if(!passportDogV500())return;
            closePassportV500(false);
            openPassportV500(null,true);return;
          }
          dismissDock();
          if(source==='customerMessagesV363')openCustomerChat();else byId(source)?.click();
        });
        destination.append(row);
      };
      if(type==='dog'){
        addRow('menuDogDetails','ci-paw','Údaje psíka','Dog details');
        addRow('menuVaccinations','ci-syringe','Očkovania','Vaccinations');
        addRow('menuGradebook','ci-book','Žiacka knižka','Report card');
        addRow('menuBulletinV229','ci-bell','Oznamy','Announcements');
      }else if(type==='settings'){
        if(!passportDogV500())addRow('menuContact','ci-user','Moje kontaktné údaje','My contact details');
        else if(pilot){
          const ownerDetails=document.createElement('details');ownerDetails.className='booking-dock-app-settings bella-menu-owner';
          const ownerTitle=document.createElement('summary');ownerTitle.className='booking-dock-row';ownerTitle.dataset.dockAction='passportOwnerDetails';
          ownerTitle.innerHTML='<svg aria-hidden="true"><use href="#ci-user"/></svg><span></span><b aria-hidden="true">⌄</b>';
          ownerTitle.querySelector('span').textContent=bookingDockLabelV485('Moje údaje','My details');ownerDetails.append(ownerTitle);
          const profile=state.data?.profile||{},summary=document.createElement('dl');summary.className='bella-menu-owner-summary';
          for(const [label,value] of [[bookingDockLabelV485('Meno','Name'),profile.full_name],[bookingDockLabelV485('Telefón','Phone'),profile.phone],['E-mail',state.session?.user?.email]]){
            const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=String(value||'–');row.append(dt,dd);summary.append(row);
          }
          const pencil=document.createElement('button');pencil.type='button';pencil.className='passport-edit bella-menu-owner-edit';pencil.setAttribute('aria-label',bookingDockLabelV485('Upraviť údaje','Edit details'));
          pencil.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-.8L20 7l-4-4L4.8 15z"/></svg>';
          pencil.onclick=()=>{
            const dog=passportDogV500();if(!dog)return;
            const originalPage=byId('customerPassportPageV500'),opener=trigger;
            dismissDock(false);
            if(!originalPage)openPassportV500(null,true);
            const page=byId('customerPassportPageV500'),root=page?.querySelector('#customerPassportV500'),section=root?.querySelector('#passportOwnerDetails');
            if(!document.documentElement.hasAttribute('data-bella-redesign')||!root?.querySelector('[data-bellin-passport-fields]')){
              closePassportV500(false);openPassportV500(null,true);byId('passportOwnerDetails')?.querySelector('[data-passport-action=contact]')?.click();return;
            }
            if(!page||!root||!section)return;
            if(!originalPage)page.dataset.menuOwnerTransient='';
            section.dataset.menuOwnerEditor='';
            passportEditFields(root,dog,'contact',()=>{
              section.removeAttribute('data-menu-owner-editor');
              if(!originalPage&&page.isConnected)closePassportV500(false);
              if(opener?.isConnected)opener.focus({preventScroll:true});
            });
          };
          ownerDetails.append(summary,pencil);card.append(ownerDetails);
          addRow('menuGradebook','ci-book','Žiacka knižka','Report card');
          addRow('menuRules','ci-file','Podmienky škôlky','Daycare terms');
          const shopLink=shop.cloneNode(true);shopLink.removeAttribute('id');shopLink.className='booking-dock-row';shopLink.href=shopLink.href.replace('utm_content=bottom_nav','utm_content=menu');shopLink.append(document.createElement('b'));shopLink.lastElementChild.textContent='›';card.append(shopLink);
          const contact=document.createElement('details');contact.className='booking-dock-app-settings bella-menu-contact';contact.open=contactOpen;
          const contactTitle=document.createElement('summary');contactTitle.className='booking-dock-row';contactTitle.dataset.dockAction='daycareContact';
          contactTitle.innerHTML='<svg aria-hidden="true"><use href="#ci-user"/></svg><span></span><b aria-hidden="true">⌄</b>';
          contactTitle.querySelector('span').textContent=bookingDockLabelV485('Kontakt','Contact');
          contact.append(contactTitle);
          const phone=document.querySelector('a.call-card[href^="tel:"]');
          for(const [label,value,destination] of [
            [bookingDockLabelV485('Telefón','Phone'),phone?.querySelector('small')?.textContent.trim()||'+421 951 069 395',phone?.getAttribute('href')||'tel:+421951069395'],
            ['E-mail','chvostikovo.psiaskolka@gmail.com','mailto:chvostikovo.psiaskolka@gmail.com']
          ]){
            const row=document.createElement('a');row.className='booking-dock-row bella-menu-contact-link';row.href=destination;
            const name=document.createElement('span');name.className='bella-menu-contact-label';name.textContent=label;
            const text=document.createElement('span');text.className='bella-menu-contact-value';text.textContent=value;
            row.append(name,text);contact.append(row);
          }
          card.append(contact);
        } else addRow('menuBulletinV229','ci-bell','Oznamy','Announcements');
        if(!pilot){
          addRow('menuPrivacy','ci-shield','Súkromie','Privacy');
          addRow('menuRules','ci-file','Podmienky škôlky','Daycare terms');
        }
        const deletion=document.querySelector('#menuSettingsGroup .menu-deletion-link-v407')?.cloneNode(true);
        if(deletion){
          deletion.classList.add('booking-dock-row');
          deletion.querySelector('span').textContent=bookingDockLabelV485('Požiadať o vymazanie účtu','Request account deletion');
          if(!pilot)card.append(deletion);
        }
        addRow('menuGuideV358','ci-book','Sprievodca appkou','App guide');
        const prefs=document.createElement('details');prefs.className='booking-dock-app-settings';prefs.open=prefsOpen;prefs.dataset.appUsageTarget='';
        const summary=document.createElement('summary');summary.className='booking-dock-row';summary.dataset.dockAction='appSettings';
        summary.innerHTML='<svg aria-hidden="true"><use href="#ci-settings"/></svg><span></span><b aria-hidden="true">⌄</b>';
        summary.querySelector('span').textContent=bookingDockLabelV485('Nastavenia aplikácie','App settings');
        prefs.append(summary);card.append(prefs);
        const notifications=document.createElement('div');notifications.className='booking-dock-row';
        notifications.innerHTML='<svg aria-hidden="true"><use href="#ci-bell"/></svg><span></span><button id="bookingDockPushV485" class="push-switch" type="button" role="switch"><span></span></button>';
        const label=bookingDockLabelV485('Upozornenia','Notifications');notifications.children[1].textContent=label;
        const push=notifications.querySelector('button');push.setAttribute('aria-label',label);
        push.setAttribute('aria-checked',String(!!state.pushEnabled));push.classList.toggle('active',!!state.pushEnabled);

        prefs.append(notifications);
        const localeSource=byId('customerLocaleInMenuV409'),locale=localeSource?.cloneNode(true);
        if(locale){
          locale.removeAttribute('id');locale.classList.add('booking-dock-row','booking-dock-locale');
          const language=bookingDockLabelV485('Jazyk','Language');locale.setAttribute('aria-label',language);locale.querySelector(':scope > span').textContent=language;
          for(const choice of locale.querySelectorAll('button[data-customer-locale]')){
            const chosen=choice.dataset.customerLocale;
            choice.setAttribute('aria-pressed',String(document.documentElement.lang===chosen));
            choice.addEventListener('click',()=>{
              localeSource.querySelector('button[data-customer-locale="'+chosen+'"]')?.click();
              renderCard(type,true,!!card.querySelector('.bella-menu-contact[open]'));
              card.querySelector('button[data-customer-locale="'+chosen+'"]')?.focus({preventScroll:true});
            });
          }
          prefs.append(locale);
        }
        if(window.ChvostikovoTheme){
          const appearance=document.createElement('div');appearance.className='booking-dock-row booking-dock-theme';
          const title=document.createElement('span');title.textContent=bookingDockLabelV485(pilot?'Vzhľad':'Režim','Appearance');
          const choices=document.createElement('div');choices.className='booking-dock-theme-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label',title.textContent);
          for(const [value,sk,en] of [['light','Svetlý','Light'],['dark','Tmavý','Dark']]){
            const choice=document.createElement('button');choice.type='button';choice.dataset.customerThemeChoice=value;
            choice.textContent=bookingDockLabelV485(sk,en);choice.setAttribute('aria-pressed',String(window.ChvostikovoTheme.current()===value));choices.append(choice);
          }
          appearance.append(title,choices);prefs.append(appearance);
        }
        if(pilot){
          addRow('menuPrivacy','ci-shield','Súkromie','Privacy',prefs);
          addRow('menuGuideV358','ci-book','Sprievodca appkou','App guide',prefs);
          if(deletion)prefs.append(deletion);
          prefs.append(notifications);
          if(locale)prefs.append(locale);
          const theme=prefs.querySelector('.booking-dock-theme');
          if(theme)prefs.append(theme);
          const glyph=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
          const sun=glyph('M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5');
          locale?.insertAdjacentHTML('afterbegin',glyph('M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20'));
          theme?.insertAdjacentHTML('afterbegin',sun);
          theme?.querySelectorAll('button').forEach(button=>{
            button.setAttribute('aria-label',button.textContent);
            button.innerHTML=button.dataset.customerThemeChoice==='light'?sun:glyph('M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z');
          });
        }
        window.customerUsageAdapterV1?.mountSettings(prefs);
        addRow('menuLogout','ci-logout','Odhlásiť sa','Sign out');
        if(pilot){
          const social=document.createElement('div');social.className='bella-menu-social';const scoped=customerMenuWordmarkAllowedV582();if(scoped)social.dataset.pilotBrand='';
          for(const [selector,label,platform] of [['.customer-social-facebook-v223','Facebook','facebook'],['.customer-social-instagram-v223','Instagram','instagram']]){
            const source=document.querySelector(selector);if(!source)continue;
            const link=document.createElement('a');link.href=source.href;link.target=source.target;link.rel=source.rel;
            if(scoped){link.dataset.platform=platform;const circle=document.createElement('span');circle.className='bella-menu-social-icon';circle.setAttribute('aria-hidden','true');const svg=source.querySelector('svg');if(svg)circle.append(svg.cloneNode(true));const text=document.createElement('span');text.textContent=label;link.append(circle,text);}
            else link.textContent=label;
            social.append(link);
          }
          card.append(social);
        }
        const footer=document.createElement('footer');footer.className='booking-dock-footer';
        footer.append(
          document.createElement('div'),
          document.createElement('div')
        );
        const version=byId('menuBuildVersion')?.textContent||'';
        footer.children[0].textContent=pilot?bookingDockLabelV485('Zákaznícka appka · ','Customer app · ')+version:version;
        footer.children[1].textContent='© '+(byId('menuCopyrightYear')?.textContent||new Date().getFullYear())+' Chvostíkovo · '+bookingDockLabelV485('Všetky práva vyhradené.','All rights reserved.');
        const mark=pilot?customerMenuWordmarkV582():null;if(mark)footer.append(mark);card.append(footer);
      }
    }
    dog.addEventListener('click',event=>open('dog',dog,event));
    settings.addEventListener('click',event=>open('settings',settings,event));
    customerHooks.afterSwitchTab.push(()=>{if(dialog.open)dialog.close();});
  }
  let bellinCalendarKeyV621='',bellinCalendarRevealedV621=false;
  function bellinCalendarStateV621(){
    // Use the existing portal's assigned, active dogs and canonical active reservations.
    // A booked row processed as attended is already excluded by futureItems().
    const dogs=(state.data?.dogs||[]).filter(d=>d.active!==false),ids=new Set(dogs.map(d=>Number(d.id)));
    const rows=futureItems().filter(r=>ids.has(Number(r.dog_id)));
    const approved=new Set(rows.filter(r=>r.status==='approved').map(r=>Number(r.dog_id)));
    const key=JSON.stringify([bellaAccountV450(),dogs.map(d=>Number(d.id)),rows.map(r=>[r.dog_id,r.reservation_date,r.status])]);
    if(key!==bellinCalendarKeyV621){bellinCalendarKeyV621=key;bellinCalendarRevealedV621=false;}
    return {dogs,hasAny:rows.length>0,allApproved:dogs.length>0&&dogs.every(d=>approved.has(Number(d.id)))};
  }
  function scrollToBellinCalendar(){
    if(!passportDogV500())return;
    bellinCalendarStateV621();bellinCalendarRevealedV621=true;
    byId('bookingPickerV37')?.removeAttribute('data-calendar-collapsed-v621');
    if(document.documentElement.dataset.bellaScreen==='reservations')byId('navBooking')?.click();
    placeBellaInlineCalendar();
    requestAnimationFrame(()=>{
      const inline=byId('bookingPickerV37'),calendar=byId('bookingPickerDaysV37'),scroll=byId('bellaOverviewScrollV454');
      if(!passportDogV500()||!inline?.hasAttribute('data-bellin-inline')||!calendar||!scroll?.contains(calendar))return;
      const offset=parseFloat(getComputedStyle(scroll).scrollPaddingTop)||6;
      scroll.scrollTo({top:scroll.scrollTop+calendar.getBoundingClientRect().top-scroll.getBoundingClientRect().top-offset,
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      if(!calendar.hasAttribute('tabindex'))calendar.tabIndex=-1;calendar.focus({preventScroll:true});
    });
  }
  function placeBookingDockOverviewV485(root,active){

    const title=root.querySelector('.design-visits-title'),body=root.querySelector('.design-visit-card.design-visit-empty')||root;
    const pilot=!!passportDogV500();
    if(!title)return;
    let button=root.querySelector('.booking-overview-cta');
    if(pilot&&!active&&root.dataset.date==='empty'&&document.documentElement.dataset.bellaScreen!=='reservations'&&!root.hasAttribute('data-bellin-archive')){
      button?.remove();
      return;
    }
    if(!button){button=document.createElement('button');button.type='button';button.className='booking-overview-cta';button.id='bookingOverviewActionV485';button.addEventListener('click',()=>{
      if(!passportDogV500()){byId('navBookAddV220')?.click();return;}
      scrollToBellinCalendar();
    });}
    button.classList.toggle('booking-overview-add',active);
    const label=active?bookingDockLabelV485('Pridať rezerváciu +','Add booking +'):bookingDockLabelV485('Prihlásiť psíka','Book for my dog');
    if(!pilot&&button.textContent!==label)button.textContent=label;
    const parent=pilot&&root.hasAttribute('data-bellin-compact-cta')?title:pilot?root:active?title:body;
    if(button.parentElement!==parent)parent.append(button);
  }
  function placeBookingDockSocialV485(inbox,scroll){
    if(!inbox)return;
    const social=document.querySelector('.customer-social-v223');if(!social)return;
    const region=scroll||inbox.parentElement;
    const anchor=region?.querySelector('#bellaOverviewVisitsV610')||region?.querySelector('#customerNoticeOverviewV376')||region?.querySelector('#designNearest')||inbox;
    if(anchor.parentElement&&anchor.nextElementSibling!==social)anchor.after(social);
  }
  function bellaReservationActions(card,rows,multi){
    const tr=passportCopyV500;
    let group=card.querySelector('.bella-booking-actions');
    const active=rows.filter(row=>['approved','pending'].includes(row.status));
    if(!active.length){group?.remove();return;}
    if(!group){
      group=document.createElement('div');group.className='bella-booking-actions';card.append(group);
      group.addEventListener('click',event=>{
        const button=event.target.closest('button[data-bella-action]');
        if(!button||!passportDogV500())return;
        const row=group.bookingRows.find(r=>String(r.dog_id)===button.dataset.bellaActionDog);
        if(!row)return;
        const ids=reservationActionIds(row);
        if(button.dataset.bellaAction==='taxi'&&window.customerDesignCanEditTaxi?.(row)===true)window.customerDesignOpenTaxi?.(ids.request,ids.reservation);
        if(button.dataset.bellaAction==='cancel'&&reservationCanCancel(row))void window.customerDesignCancelBookingV428?.(ids.request,ids.reservation);
      });
    }
    group.bookingRows=active;
    const archive=document.documentElement.dataset.bellaScreen==='reservations';
    const markup=active.map(row=>{
      const dog=state.data.dogs.find(d=>Number(d.id)===Number(row.dog_id));
      const taxiAllowed=window.customerDesignCanEditTaxi?.(row)===true,taxiExists=!!taxiLabel(row.taxi_mode);
      const taxi=taxiExists?tr('Upraviť odvoz','Edit transport'):tr('Pridať odvoz','Add transport');
      const cancel=tr('Zrušiť rezerváciu','Cancel booking');
      const direction=!archive?({
        pickup:tr('Taxi do škôlky','Transport to daycare'),
        dropoff:tr('Taxi zo škôlky','Transport from daycare'),
        pickup_dropoff:tr('Taxi do aj zo škôlky','Round-trip transport')
      })[row.taxi_mode]:'';
      const pending=row.status==='pending';
      const detail=!pending&&(direction||multi&&dog);
      const taxiButton=`<button type="button" data-bella-action="taxi" data-bella-action-dog="${Number(row.dog_id)}" ${taxiAllowed?'':'disabled'} aria-label="${esc(taxi)}">${archive?bellaTaxiIcon:'<span aria-hidden="true">+</span>'}${archive?taxi:tr('Psí taxi','Dog taxi')}</button>`;
      const cancelButton=`<button type="button" data-bella-action="cancel" data-bella-action-dog="${Number(row.dog_id)}" ${reservationCanCancel(row)?'':'disabled'} aria-label="${esc(cancel)}" title="${esc(cancel)}"><span aria-hidden="true">×</span><span class="bella-cancel-label">${archive&&!pending?cancel:tr('Storno','Cancel')}</span></button>`;
      return `<div class="bella-booking-action-row"${pending?' data-pending':''}${multi&&dog?' role="group" aria-label="'+esc(dog.name)+'"':''}>
        ${detail?'<small class="bella-action-direction">'+esc((multi&&dog?dog.name+(direction?' · ':''):'')+(direction||''))+'</small>':''}
        ${pending?cancelButton:archive?taxiButton+cancelButton:cancelButton+taxiButton}
        ${pending||taxiAllowed?'':'<small class="bella-booking-action-note">'+tr('Odvoz teraz nemožno upraviť.','Transport cannot be edited right now.')+'</small>'}
      </div>`;
    }).join('');
    if(group.previewMarkup!==markup){group.innerHTML=markup;group.previewMarkup=markup;}
  }
  // The card is an overlay. Keep its layout box (and therefore the scroll padding)
  // constant. Only animate the existing photos, ticket and their visible clip.
  function watchBellinScrollCard(profile,scroll){
    const root=document.documentElement,tab=byId('bookingTab');
    if(!scroll||!tab||!profile.animate||!CSS.supports('clip-path','inset(0 round 15px)'))return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let last=scroll.scrollTop,baseline=last,timer,compact=false;
    const effects=[];
    function reset(){
      clearTimeout(timer);
      for(const effect of effects)effect.cancel();
      effects.length=0;compact=false;delete profile.dataset.bellinCompact;
      last=baseline=scroll.scrollTop;
    }
    function expand(){
      if(!compact)return;
      compact=false;
      if(motion.matches){reset();return;}
      for(const effect of effects)effect.reverse();
      effects[0].onfinish=()=>{if(!compact)reset();};
    }
    function shrink(){
      if(effects.length){
        for(const effect of effects)effect.reverse();
        return;
      }
      const photos=[...profile.querySelectorAll('#bellaOverviewPortrait,.dual-dog-photo-v254')].filter(el=>el.offsetWidth);
      if(!photos.length||photos.length>2)return;
      const box=profile.getBoundingClientRect(),ticket=profile.querySelector(':scope > #designTicket');
      const paws=ticket?.querySelector('.design-paws');
      const rects=photos.map(el=>el.getBoundingClientRect()),first=rects[0];
      const size=Math.min(72,Math.floor(first.width*.92)),pad=6,gap=5;
      if(size<44)return;
      const stack=photos.length===2&&!ticket;
      const height=pad*2+size+(stack?size+gap:0);
      const ticketBox=ticket?.getBoundingClientRect(),pawBox=paws?.getBoundingClientRect();
      if(ticket&&(!pawBox?.height||!ticketBox.width))return;
      const left=box.left+pad+photos.length*(size+gap);
      const banner=!ticket&&!stack?byId('bellaOverviewSingleV589'):null;
      const panel=ticketBox||banner?.getBoundingClientRect();
      const scale=panel?.width?Math.min(1.08,(box.right-pad-left)/panel.width):1;
      const clipWidth=panel?.width?Math.min(box.width,left-box.left+panel.width*scale+pad):size+2*pad;
      const offset=Math.max(0,(box.width-clipWidth)/2);
      profile.dataset.bellinCompact='';
      const animate=(node,from,to)=>effects.push(node.animate([from,to],{
        duration:motion.matches?0:180,easing:'cubic-bezier(.25,.8,.35,1)',fill:'both'
      }));
      animate(profile,{clipPath:'inset(0px 0px 0px 0px round 17px)'},
        {clipPath:'inset(0px '+offset+'px '+(box.height-height)+'px '+offset+'px round 15px)'});
      photos.forEach((photo,i)=>{
        const r=rects[i],scale=size/r.width;
        const x=box.left+offset+pad+size/2+(stack?0:i*(size+gap))-r.left-r.width/2;
        const y=box.top+pad+size/2+(stack?i*(size+gap):0)-r.top-r.height/2;
        animate(photo,{transform:'translate(0px,0px) scale(1)'},{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'});
        const name=photo.querySelector('#bookingDogName,.dual-dog-name-v241');
        if(name)animate(name,{scale:'1',transformOrigin:'center bottom'},{scale:String(Math.min(1.35,1/scale)),transformOrigin:'center bottom'});
      });
      const fade=node=>animate(node,{opacity:1},{opacity:0});
      if(!ticket){
        if(banner&&panel.height&&panel.width){
          const x=left+offset-panel.left,y=box.top+pad-panel.top;
          animate(banner,{transformOrigin:'0 0',transform:'translate(0px,0px) scale(1,1)'},
            {transformOrigin:'0 0',transform:'translate('+x+'px,'+y+'px) scale('+scale+','+size/panel.height+')'});
          const copy=banner.querySelector('.banner-offer-copy');
          if(copy){
            const textScale=Math.min(.94,(size-6)/copy.getBoundingClientRect().height);
            animate(copy,{transformOrigin:'left center',transform:'scale(1)'},
              {transformOrigin:'left center',transform:'scale('+textScale/scale+','+textScale*panel.height/size+')'});
          }
        }else if(stack){
          const offer=byId('bellaOverviewSingleV589');if(offer)fade(offer);
        }
        return;
      }

      // Center the painted paws, not their padded grid (which includes the
      // expanded validity slot). Keep the existing clipped-card geometry.
      const pawRects=[...paws.querySelectorAll('svg')].map(node=>node.getBoundingClientRect()).filter(r=>r.width&&r.height);
      const center=pawRects.length?(Math.min(...pawRects.map(r=>r.top))+Math.max(...pawRects.map(r=>r.bottom)))/2:pawBox.top+pawBox.height/2;
      const centerX=pawRects.length?(Math.min(...pawRects.map(r=>r.left))+Math.max(...pawRects.map(r=>r.right)))/2:pawBox.left+pawBox.width/2;
      const centerShift=ticketBox.width/2-(centerX-ticketBox.left);
      const rawDx=left+offset-ticketBox.left+centerShift*scale;
      const dx=Math.max(left+offset-ticketBox.left,Math.min(box.right-offset-pad-ticketBox.left-ticketBox.width*scale,rawDx));
      const dy=box.top+height/2-ticketBox.top-(center-ticketBox.top)*scale;
      const half=Math.min(size/2/scale,Math.max(25,pawBox.height/2+4));
      const meter=ticket.querySelector('.design-pass-meter-v452'),meterBox=meter?.getBoundingClientRect();
      const top=Math.max(0,Math.min(center-ticketBox.top-half,meterBox?.height?meterBox.top-ticketBox.top-5:Infinity)),bottom=Math.max(0,ticketBox.bottom-center-half);
      animate(ticket,{transformOrigin:'0 0',transform:'translate(0px,0px) scale(1)',clipPath:'inset(0px 0px 0px 0px round 10px)'},
        {transformOrigin:'0 0',transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',clipPath:'inset('+top+'px 0px '+bottom+'px round 10px)'});
      if(meterBox?.height){const meterY=ticketBox.top+dy+(meterBox.top-ticketBox.top)*scale-box.top;const shift=Math.max(0,(2-meterY)/scale);if(shift)animate(meter,{transform:'translateY(0px)'},{transform:'translateY('+shift+'px)'});}
      ticket.querySelectorAll('.design-ticket-head,.design-validity,.design-ticket-usage').forEach(fade);
    }
    function move(){
      const y=Math.max(0,scroll.scrollTop);
      if(y===last)return;
      last=y;
      // Either direction is active scrolling, including returning to the top.
      // Keep the fixed layout and compact visual until the same inactivity timer.
      if(!compact){
        if(Math.abs(y-baseline)<12||!root.hasAttribute('data-bella-redesign')||root.dataset.bellaScreen==='reservations'||
          !profile.dataset.bellinProfileLayout||!profile.offsetWidth||tab.inert||byId('customerPassportPageV500')||
          document.querySelector('dialog[open],#bookingSelectionTrayV498:not([hidden])'))return;
        shrink();compact=effects.length>0;
      }
      clearTimeout(timer);const lastScroll=last;
      timer=setTimeout(()=>{
        // WebKit can delay the visual timeline while its scroll event arrives on time.
        // Never reverse an unfinished shrink: it would appear to skip the compact state.
        const finish=()=>{if(compact&&last===lastScroll){baseline=last;expand();}};
        if(effects.some(effect=>effect.playState==='running')){
          Promise.allSettled(effects.map(effect=>effect.finished)).then(()=>{
            if(compact&&last===lastScroll){clearTimeout(timer);timer=setTimeout(finish,100);}
          });
        }else finish();
      },360);
    }
    const controller=new AbortController(),options={signal:controller.signal,passive:true};
    scroll.addEventListener('scroll',move,options);
    for(const event of ['pagehide','pageshow'])window.addEventListener(event,reset,options);
    // Safari can resize only the viewport height as the browser bars slide.
    let width=innerWidth;
    window.addEventListener('resize',()=>{if(width!==innerWidth){width=innerWidth;reset();}},options);
    document.addEventListener('visibilitychange',reset,options);
    // A pointer focuses the photo before click. Moving it in that interval
    // would send the click to the card instead of the selected dog.
    profile.addEventListener('focusin',event=>{
      if(event.target.matches(':focus-visible'))reset();
    },options);
    profile.addEventListener('pointerdown',()=>{
      if(compact){clearTimeout(timer);timer=setTimeout(expand,700);}
    },options);
    profile.addEventListener('pointercancel',reset,options);
    motion.addEventListener('change',reset,options);
    const observer=new MutationObserver(reset);
    observer.observe(tab,{attributes:true,attributeFilter:['class','inert']});
    observer.observe(profile,{childList:true});
    const tray=byId('bookingSelectionTrayV498');
    if(tray)observer.observe(tray,{attributes:true,attributeFilter:['hidden']});
    return ()=>{reset();observer.disconnect();controller.abort();};
  }
  let bellinDockObserver=null,bellinDockProfile=null,stopBellinScrollCard;
  function measureBellinProfileDock(profile){
    const nav=document.querySelector('.bottom-nav');
    if(!nav||bellinDockProfile===profile)return;
    bellinDockObserver?.disconnect();
    stopBellinScrollCard?.();
    stopBellinScrollCard=watchBellinScrollCard(profile,byId('bellaOverviewScrollV454'));
    bellinDockProfile=profile;
    const measure=()=>{
      if(!profile.isConnected||!profile.getClientRects().length)return;
      const navOffset=Math.ceil((parseFloat(getComputedStyle(nav).bottom)||0)+nav.getBoundingClientRect().height);
      const root=document.documentElement;
      const px=navOffset+'px';
      if(root.style.getPropertyValue('--bellin-nav-offset')!==px)root.style.setProperty('--bellin-nav-offset',px);
      // Keep the first content row below the card at rest, while the actual
      // scrollport extends behind it. Never size a mask across the safe area.
      const tab=byId('bookingTab'),scroll=byId('bellaOverviewScrollV454');
      if(!tab||!scroll||!tab.contains(profile)||!passportDogV500())return;
      const top=Math.max(0,Math.ceil(profile.getBoundingClientRect().bottom-scroll.getBoundingClientRect().top+12))+'px';
      if(tab.style.getPropertyValue('--bellin-overlay-spacing')!==top)tab.style.setProperty('--bellin-overlay-spacing',top);
    };
    bellinDockObserver=new ResizeObserver(measure);
    bellinDockObserver.observe(nav);bellinDockObserver.observe(profile);
    measure();
  }
  function bellinOverviewBookingPrompt(){
    const dog=passportDogV500();
    if(!dog)return null;
    const tr=passportCopyV500;
    let prompt=byId('bellinOverviewBook');
    if(!prompt){
      prompt=document.createElement('div');prompt.id='bellinOverviewBook';
      const deadline=document.createElement('p'),button=document.createElement('button');
      button.type='button';button.className='booking-overview-cta';
      button.addEventListener('click',scrollToBellinCalendar);
      prompt.append(deadline,button);
    }
    const model=window.customerOverviewBookingGuidanceV442?.(),next=model?.next,clock=overviewClock();
    const available=(state.data?.availability?.days||[]).some(day=>day.date>=next?.from&&day.date<=next?.to&&day.bookings_open!==false);
    const showDeadline=!!next?.deadline&&available&&!next.hasFutureBooking&&
      (clock.date<next.deadline||clock.date===next.deadline&&clock.minutes<1200);
    const deadline=prompt.firstElementChild,button=prompt.lastElementChild;
    const date=showDeadline?skDate(next.deadline).replace(/\s*\d{4}$/,''):'';
    deadline.hidden=!showDeadline;
    deadline.textContent=showDeadline?tr('Prosíme o rezerváciu do nedele '+date+' do 20:00','Please book by Sunday '+date+' at 20:00'):'';
    const names=bellinCalendarStateV621().dogs.map(d=>String(d.name||'').trim()).filter(Boolean).map(n=>/^bella$/i.test(n)?'Bellku':n);
    const name=names.join(tr(' a ',' and '));
    button.textContent=name?tr((names.length>1?'Prihláste ':'Prihlásiť ')+name+' do škôlky','Book daycare for '+name):tr('Prihlásiť psíka do škôlky','Book daycare for your dog');
    return prompt;
  }

  // A single scoped promise shared by overview and the existing 30/7 reminder.
  let vetContactInFlightV608=null;
  function readVetContactV608(dog){
    const authority=vetCacheAuthority(dog),prior=vetContactInFlightV608;
    if(vetCacheMatches(prior,authority))return prior.promise;
    const entry={...authority};vetContactInFlightV608=entry;
    entry.promise=api({action:'get_passport_vet',dog_id:dog.id}).finally(()=>{if(vetContactInFlightV608===entry)vetContactInFlightV608=null;});
    return entry.promise;
  }
  function loadOverviewVetV589(dog){
    const authority=vetCacheAuthority(dog),owner=state.session?.user?.id,token=authority.token;
    const isCurrent=()=>state.session?.user?.id===owner&&state.session?.access_token===token&&passportDogV500()?.id===dog.id&&vetCacheMatches(authority,vetCacheAuthority(dog));
    if(vetCacheMatches(vetPromptCache,authority)&&Date.now()-vetPromptCache.at<=60000){
      if(vetPromptCache.promise)return vetPromptCache.promise;
      if(!vetPromptCache.error&&!vetPromptCache.loading)return Promise.resolve({contact:vetPromptCache.contact,appointment:vetPromptCache.appointment});
    }
    const snapshot=vetConfirmedSnapshot(dog),pending={...authority,at:Date.now(),loading:true,snapshot};vetPromptCache=pending;
    pending.promise=Promise.all([readVetContactV608(dog),vetPromptAllowed(dog)?api({action:passportScopeV623(state.data).passport_vet_appointment_details_pilot===true?'get_passport_vet_appointment_details_v1':'get_passport_vet_appointment_pilot',dog_id:dog.id}):Promise.resolve({data:null})]).then(([c,a])=>{
      if(!isCurrent()||vetPromptCache!==pending)throw Error('Stale vet scope');
      if(!(c.data===null||typeof c.data?.name==='string')||vetPromptAllowed(dog)&&(typeof a.data?.writes_enabled!=='boolean'||(!a.data.appointment&&a.data.appointment!==null)))throw Error('Invalid vet response');
      vetPromptCache={...authority,at:Date.now(),contact:c.data,appointment:a.data};return {contact:c.data,appointment:a.data};
    }).catch(error=>{if(vetPromptCache===pending)vetPromptCache={...authority,at:Date.now(),error:true,snapshot};throw error;});return pending.promise;
  }
  let overviewSingleBindingV589;
  function overviewSingleV589(dog){
    const profile=byId('bookingDogProfile'),eligible=dog&&profile?.dataset.bellinProfileLayout==='single'&&!activePassFor(dog.id);
    let card=byId('bellaOverviewSingleV589');if(!eligible){card?.remove();overviewSingleBindingV589=null;return;}
    const tr=passportCopyV500,owner=state.session?.user?.id,token=state.session?.access_token;
    const pending=(state.data.pass_requests||[]).some(r=>r.status==='pending'&&(Number(r.dog_id)===dog.id||(r.dog_ids||[]).map(Number).includes(dog.id)));
    const queued=(state.data.passes||[]).some(p=>p.status==='queued'&&passAllowsDogV244(p,dog.id));
    const key=JSON.stringify([dog.id,dog.name,pending,queued,document.documentElement.lang]);
    if(card&&overviewSingleBindingV589?.owner===owner&&overviewSingleBindingV589.token===token&&overviewSingleBindingV589.key===key)return;card?.remove();card=document.createElement('div');card.id='bellaOverviewSingleV589';overviewSingleBindingV589={owner,token,key};
    const make=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;return e};
    // Owner-approved final design preview: this is only rendered in the existing Bellin pilot.
    card.dataset.offer='1';
    const art=make('div','');art.className='banner-offer-art';
    // Decorative example of the existing pass design; no actual entitlement or used visits.
    const sampleWindow=make('div','');sampleWindow.className='banner-pass-window-v595';sampleWindow.setAttribute('aria-hidden','true');
    const sample=make('div','');sample.className='banner-pass-sample';sample.setAttribute('aria-hidden','true');
    sample.append(make('strong',tr('Permanentka','Pass')));const paws=make('div','');paws.className='banner-pass-paws';paws.innerHTML=Array.from({length:10},()=>icon('pass-paw')).join('');sample.append(paws);sampleWindow.append(sample);art.append(sampleWindow);
    const copy=make('div','');copy.className='banner-offer-copy';const title=make('strong',tr('S permanentkou','With a pass'));title.className='banner-offer-title';copy.append(title);
    const amount=make('span','');amount.className='banner-amount';amount.append(make('small',tr('ušetríte pri 10 vstupoch','Save on 10 visits')));amount.append(make('b',tr('až 50 €','up to €50')));copy.append(amount);
    if(pending||queued){const status=make('small',pending?tr('Záujem evidujeme','Interest recorded'):tr('Permanentka je pripravená','Pass is prepared'));status.className='banner-pass-status';copy.append(status);}
    art.append(copy);card.append(art);
    profile.append(card);
  }

let overviewCareStateV589,pendingOverviewVetFocusV595;
function restoreOverviewVetFocusV595(){
  const wanted=pendingOverviewVetFocusV595;if(!wanted)return;
  if(wanted.owner!==state.session?.user?.id||wanted.token!==state.session?.access_token||wanted.dog!==passportDogV500()?.id){pendingOverviewVetFocusV595=null;return;}
  if(byId('customerPassportPageV500')||!byId('navBooking')?.classList.contains('active'))return;
  const entry=overviewCareStateV589,button=entry?.nodes[0]?.querySelector('.overview-vet-passport-v595');
  if(!entry||entry.scope.owner!==wanted.owner||entry.scope.token!==wanted.token||entry.scope.dog!==wanted.dog||!button?.isConnected)return;
  button.focus({preventScroll:true});
  if(document.activeElement===button)pendingOverviewVetFocusV595=null;
}

function disposeOverviewAppointmentV592(){overviewCareStateV589?.disposeAppointment?.();}
function clearOverviewCareV589(){const dog=passportDogV500();if(!dog||!vetCacheMatches(vetPromptCache,vetCacheAuthority(dog)))vetPromptCache=null;pendingOverviewVetFocusV595=null;disposeOverviewAppointmentV592();overviewCareStateV589?.disposeVetProjection?.();overviewCareStateV589?.disposeVetMap?.();byId('bellaVaccineVisitChoiceV591')?.close();byId('bellaOverviewVetV589')?.remove();byId('bellaOverviewGradeV589')?.remove();byId('bellaOverviewSingleV589')?.remove();overviewSingleBindingV589=null;overviewCareStateV589=null;}
function overviewCareSectionsV589(dog){
  if(!dog||!passportScopeV623(state.data)?.passport_classmates_and_name||dog.id!==passportScopeV623(state.data)?.passport_vaccine_pilot_dog_id){vetPromptCache=null;clearOverviewCareV589();return [];}
  const tr=passportCopyV500,make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
  const scope={owner:state.session?.user?.id,token:state.session?.access_token,data:state.data,dog:dog.id,appointmentAllowed:vetPromptAllowed(dog),details:passportScopeV623(state.data)?.passport_vet_appointment_details_pilot===true,hoursSuggestion:passportScopeV623(state.data)?.passport_vet_hours_suggestion_pilot===true,gradeAllowed:!!gradebookPilotDogV1(dog),badge:passportScopeV623(state.data)?.gradebook_badge||0};
  const existing=overviewCareStateV589,prior=existing?.scope;
  if(existing?.appointmentOpen?.()&&prior.owner===scope.owner&&prior.dog===scope.dog&&scope.appointmentAllowed&&prior.appointmentAllowed&&prior.details===scope.details){
    if(prior.token!==scope.token||prior.data!==scope.data){prior.token=scope.token;prior.data=scope.data;void existing.revalidateAppointment?.();}
    return existing.nodes;
  }
  const current=()=>overviewCareStateV589===entry&&state.session?.user?.id===scope.owner&&state.session?.access_token===scope.token&&state.data===scope.data&&passportDogV500()?.id===scope.dog;
  if(existing&&prior.owner===scope.owner&&prior.appointmentAllowed===scope.appointmentAllowed&&prior.details===scope.details&&prior.token===scope.token&&prior.dog===scope.dog&&prior.hoursSuggestion===scope.hoursSuggestion&&prior.gradeAllowed===scope.gradeAllowed){
    if(prior.data!==scope.data||prior.badge!==scope.badge){prior.data=scope.data;prior.badge=scope.badge;existing.refreshData?.();}existing.refreshVetProjection?.();
    return existing.nodes;
  }
  disposeOverviewAppointmentV592();overviewCareStateV589?.disposeVetProjection?.();overviewCareStateV589?.disposeVetMap?.();byId('bellaOverviewVetV589')?.remove();byId('bellaOverviewGradeV589')?.remove();
  const vet=make('section',null,'overview-care-card');vet.id='bellaOverviewVetV589';
  const grade=make('section',null,'overview-care-card');grade.id='bellaOverviewGradeV589';
  const entry=overviewCareStateV589={scope,nodes:[vet,null]};
  function header(section,title,sub){const head=make('header',null,'overview-care-heading');head.append(make('h2',title));if(sub)head.append(make('small',sub));section.append(head);}
  const markImage=kind=>{const img=make('img');img.src='/bella-gradebook-'+kind+'-v1.svg?v='+APP_BUILD;img.alt=kind==='bee'?tr('Včielka','Bee'):tr('Ešte trénujeme','Still practising');return img;};
  const action=(tag,txt,cls,fn)=>{const b=make(tag,txt,'overview-care-action '+cls);if(tag==='button'){b.type='button';b.onclick=fn;}return b;};
  header(vet,tr('Môj veterinár','My vet'));
  vet.setAttribute('aria-busy','true');
  // Share the existing authorized vet and gradebook reads; no new writes or receipts.
  let renderedVetKey=null,vetRead=0,gradeRead=0,vetRender=0,gradeConfirmedAt=0;
  const renderVet=async ({contact,appointment})=>{if(!current())return;const key=JSON.stringify([contact,appointment]);if(renderedVetKey===key){vet.querySelector('[data-vet-refresh-error]')?.remove();entry.refreshVetHours?.();entry.refreshVetProjection?.();return;}renderedVetKey=key;const rendering=++vetRender;entry.disposeVetProjection?.();entry.disposeVetMap?.();entry.disposeVetMap=entry.pauseVetMap=entry.resumeVetMap=null;vet.replaceChildren();header(vet,tr('Môj veterinár','My vet'));
    const passportLink=action('button',tr('Preukaz psíka','Dog record'),'overview-vet-passport-v595',()=>{if(!current()||passportDogV500()?.id!==dog.id)return;openPassportV500();const page=byId('customerPassportPageV500');if(!page)return;passportReturnV500=passportLink;page.selectPassportSectionV595?.('passportVet');});vet.querySelector('.overview-care-heading').append(passportLink);
    if(pendingOverviewVetFocusV595)requestAnimationFrame(restoreOverviewVetFocusV595);

    if(!contact){vet.append(make('p',tr('Zatiaľ nemáte vybraného veterinára.','No vet selected yet.'),'overview-care-muted'));const b=action('button',tr('Pridať veterinára','Add vet'),'primary overview-care-add-vet-empty',()=>vetPromptGo(dog,'vet'));if(vetPromptAllowed(dog))vet.append(b);return;}
    vet.append(make('strong',contact.name,'overview-care-name'),make('p',contact.address,'overview-care-muted'));

    const schedule=make('p',null,'overview-care-schedule'),row=make('div',null,'overview-care-actions'),hoursBox=make('section',null,'vet-hours-box-v595 overview-vet-hours-v595'),hoursHeading=make('p',tr('Ordinačné hodiny','Opening hours'),'overview-care-hours-title-v594');hoursBox.hidden=true;
    hoursBox.append(hoursHeading,schedule);vet.append(hoursBox);
    let clinic=null,resolveTarget=()=>({phone:contact.phone,kind:'reception'}),resolveHours=()=>({status:'missing'}),formatHours=h=>tr('Ordina\u010dn\u00e9 hodiny neoveren\u00e9','Opening hours unverified');
    try{const [catalogue,policy]=await Promise.all([import('./bella-vet-catalogue-v1.js'),import('./bella-vet-overview-call-v1.mjs?v='+APP_BUILD)]);clinic=catalogue.matchClinicContact(contact);resolveTarget=()=>policy.vetOverviewCall(contact,clinic)||{phone:contact.phone,kind:'reception'};resolveHours=()=>policy.vetOverviewHours(contact,clinic);formatHours=h=>policy.vetHoursSummaryText(h,tr);}catch{}if(!current()||rendering!==vetRender)return;
    hoursBox.hidden=!clinic?.hours;
    if(clinic?.point){
      const frame=make('div',null,'vet-map vet-mini-map vet-overview-map-v595'),canvas=make('div',null,'vet-canvas'),credit=make('span','© Protomaps · © OpenStreetMap contributors','vet-credit'),loading=make('span',null,'vet-map-loading'),spinner=make('span',null,'vet-map-spinner');
      frame.setAttribute('role','group');frame.setAttribute('aria-label',tr('Mapa ambulancie','Clinic map'));loading.setAttribute('role','img');loading.setAttribute('aria-label',tr('Načítavam mapu','Loading map'));spinner.setAttribute('aria-hidden','true');loading.append(spinner);frame.append(canvas,loading,credit);vet.querySelector('.overview-care-heading').after(frame);
      let controller,map,observer,disposed=false,version=0,mapModule,staticFrame;
      const available=()=>!disposed&&current()&&frame.isConnected&&!byId('customerPassportPageV500')&&byId('navBooking')?.classList.contains('active');
      const clearStatic=()=>{staticFrame?.node.remove();staticFrame=null;delete frame.dataset.mapSnapshot;delete frame.dataset.loaded;delete frame.dataset.settled;};
      const pause=()=>{
        ++version;observer?.disconnect();observer=null;
        // Static Overview map only. A settled same-clinic frame survives section
        // changes without retaining a second WebGL context or refetching tiles.
        if(!disposed&&current()&&map){const captured=map.captureStaticFrame?.();if(captured){clearStatic();staticFrame=captured;frame.append(captured.node);}}
        controller?.abort();controller=null;map?.destroy();map=null;
        if(staticFrame&&!disposed){frame.dataset.mapSnapshot='';frame.dataset.loaded='';frame.dataset.settled='';}
        else if(disposed)clearStatic();
        frame.querySelector('.vet-map-links-v595')?.closeChooser?.();
      };
      const fail=()=>{if(available()){frame.dataset.mapError='';controller=null;map=null;loading.replaceChildren(make('small',tr('Mapa je nedostupná.','Map unavailable.')));}};
      const start=async()=>{
        if(!available()||document.hidden||controller||staticFrame)return;
        observer?.disconnect();observer=null;const mine=++version,active=controller=new AbortController();delete frame.dataset.mapError;loading.replaceChildren(spinner);
        try{
          mapModule??=await import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD));if(!available()||active.signal.aborted||mine!==version)return;
          if(!frame.querySelector('.vet-map-links-v595')){const links=mapModule.makeVetMapLinks(clinic,tr,available);if(links)frame.append(links);}
          const mounted=await mapModule.mountMap(frame,tr,()=>{},active.signal,{preview:true,retainStaticFrame:true,canMount:()=>available()&&mine===version&&controller===active,onFailure:()=>{if(mine===version)fail();}});
          if(!mounted)return;if(!available()||active.signal.aborted||mine!==version){mounted.destroy();return;}map=mounted;mounted.update([clinic],clinic);
        }catch{if(mine===version)fail();}
      };
      const resume=()=>{if(!available()||document.hidden)return;if(staticFrame){const rect=frame.getBoundingClientRect();if(Math.abs(rect.width-staticFrame.width)<=2&&Math.abs(rect.height-staticFrame.height)<=2)return;clearStatic();}if(map){map.resume();return;}if(controller||observer)return;if(typeof IntersectionObserver==='function'){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))void start();},{root:byId('bellaOverviewScrollV454')||null,rootMargin:'800px 0px'});observer.observe(frame);}else void start();};
      const onVisibility=()=>{if(!document.hidden)resume();};document.addEventListener('visibilitychange',onVisibility);
      const warm=new AbortController();void import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD)).then(m=>{if(current()&&!disposed&&!document.hidden&&!warm.signal.aborted)return m.warmVetMap(warm.signal);}).catch(()=>{});
      entry.pauseVetMap=pause;entry.resumeVetMap=resume;entry.disposeVetMap=()=>{disposed=true;warm.abort();pause();document.removeEventListener('visibilitychange',onVisibility);};resume();
    }
    let a=null;
    if(/^\+[1-9]\d{7,14}$/.test(contact.phone||'')){
      a=action('a','','primary');row.append(a);
    }
    const refreshCallTarget=event=>{if(!current()){event?.preventDefault();return;}const target=resolveTarget(),h=resolveHours();
      schedule.textContent=formatHours(h);schedule.dataset.hoursState=h.status;
      if(a){a.href='tel:'+target.phone;const uvlf=clinic?.clinic_id==='registry:13460733';a.textContent=target.kind==='night'?tr('Nočná pohotovosť','Night emergency'):uvlf&&['emergency','emergency_contact'].includes(target.kind)?tr('Denná pohotovosť','Daytime emergency'):target.kind==='emergency'?tr('Pohotovosť','Emergency vet'):target.kind==='emergency_contact'?tr('Pohotovosť – kontakt','Emergency contact'):tr('Zavolať na recepciu','Call reception');}
    };
    entry.refreshVetHours=refreshCallTarget;refreshCallTarget();if(a)for(const type of ['pointerdown','focus','click'])a.addEventListener(type,refreshCallTarget);
    const projection=await import('./bella-vet-appointment-v1.mjs');if(!current()||rendering!==vetRender)return;vetAppointmentProjection=projection;
    let projectionTimer=null,projectionData=null,projectedRecord=null;
    const clearProjection=()=>{clearTimeout(projectionTimer);projectionTimer=null;};
    const resumeProjection=()=>{if(current()&&projectionData&&!entry.appointmentOpen?.()&&projection.selectVetAppointment([projectionData.appointment])!==projectedRecord)renderAppointment(projectionData);};
    const onProjectionVisibility=()=>{if(!document.hidden)resumeProjection();};
    entry.refreshVetProjection=resumeProjection;entry.disposeVetProjection=()=>{clearProjection();document.removeEventListener('visibilitychange',onProjectionVisibility);window.removeEventListener('pageshow',onProjectionVisibility);entry.refreshVetProjection=null;};
    document.addEventListener('visibilitychange',onProjectionVisibility);window.addEventListener('pageshow',onProjectionVisibility);
    const renderAppointment=(data,focus=false)=>{
      clearProjection();projectionData=data;projectedRecord=projection.selectVetAppointment([data?.appointment]);
      const expires=projection.vetAppointmentExpiresAt(projectedRecord);if(expires!==null)projectionTimer=setTimeout(()=>{if(current()&&!entry.appointmentOpen?.())renderAppointment(data);},Math.max(1,Math.min(expires-Date.now(),2147483647)));
      vet.querySelector('.overview-care-appointment')?.remove();row.querySelector('[data-overview-appointment]')?.remove();
      if(projectedRecord){
        const a=projectedRecord,stamp=skDate(a.scheduled_on)+' '+a.scheduled_time,summary=make('div',null,'overview-care-appointment');summary.tabIndex=-1;const schedule=make('div',null,'overview-care-appointment-row');schedule.append(make('strong',tr('Najbližší termín','Next appointment')),make('strong',stamp));summary.append(schedule);const labels={rabies:tr('besnota','rabies'),infectious:tr('infekčné ochorenia','infectious diseases'),kennel_cough:tr('kotercový kašeľ','kennel cough')};const reason=a.purpose==='vaccination'?tr('Očkovanie','Vaccination')+(labels[a.vaccination_type]?' – '+labels[a.vaccination_type]:''):tr('Iná návšteva','Other visit');summary.append(make('strong',reason,'overview-care-appointment-purpose'));vet.append(summary);if(focus)summary.focus({preventScroll:true});
      }else if(data?.writes_enabled===true&&vetPromptAllowed(dog)&&!(data.appointment?.status==='planned'&&projection.vetAppointmentExpiresAt(data.appointment)===null)){
        const add=action('button',tr('Pridať termín','Add appointment'),'secondary',async()=>{
          if(!current()||!vetPromptAllowed(dog)||entry.disposeAppointment||byId('vetAppointmentDialog')||byId('customerPassportPageV500'))return;
          add.disabled=true;let editor=null,closed=false,latest=data;
          const valid=()=>!closed&&overviewCareStateV589===entry&&state.session?.user?.id===scope.owner&&passportDogV500()?.id===scope.dog&&passportScopeV623(state.data)?.passport_classmates_and_name===true&&vetPromptAllowed(dog)&&(passportScopeV623(state.data)?.passport_vet_appointment_details_pilot===true)===scope.details&&vet.isConnected&&!byId('customerPassportPageV500')&&byId('navBooking')?.classList.contains('active');
          const dispose=()=>{if(closed)return;closed=true;editor?.dispose();entry.disposeAppointment=null;entry.appointmentOpen=null;entry.revalidateAppointment=null;if(add.isConnected)add.disabled=false;};
          entry.disposeAppointment=dispose;
          const finish=updated=>{const restore=valid();dispose();if(!restore)return;scope.data=state.data;scope.token=state.session?.access_token;renderAppointment(updated||latest,true);};
          try{
            const {mountVetAppointment}=await import('./bella-vet-appointment-v1.mjs');if(!valid()){dispose();return;}
            editor=mountVetAppointment({details:passportScopeV623(state.data).passport_vet_appointment_details_pilot===true,root:vet,dogId:dog.id,request:api,current:valid,tr,today:bratislavaToday,dialogOnly:true,onState:(value,clinic)=>{latest=value;vetPromptRemember(dog,value,clinic,false);},onClose:finish,onVaccines:()=>{}});
            entry.appointmentOpen=()=>editor?.isOpen();entry.revalidateAppointment=()=>editor?.revalidate();
            editor.setContact(clinic?{...contact,name:clinic.name}:contact,contact);await editor.load();if(!valid()){dispose();return;}
            if(!editor.openAdd()){finish(latest);if(!projection.selectVetAppointment([latest?.appointment]))toast(tr('Termín momentálne nemožno pridať.','Cannot add an appointment right now.'));}
          }catch{if(valid())toast(tr('Termín sa nepodarilo otvoriť. Skúste znova.','Could not open appointment. Try again.'));dispose();}
        });add.dataset.overviewAppointment='';row.prepend(add);if(focus)add.focus({preventScroll:true});
      }
      if(row.children.length&&!row.isConnected)vet.insertBefore(row,vet.querySelector('.overview-care-appointment'));
    };renderAppointment(appointment);
  };
  const refreshVet=()=>{const mine=++vetRead;void loadOverviewVetV589(dog).then(result=>{if(mine===vetRead&&current())return renderVet(result);}).catch(()=>{if(mine===vetRead&&current()&&!vet.querySelector('[data-vet-refresh-error]')){if(!renderedVetKey){vet.replaceChildren();header(vet,tr('Môj veterinár','My vet'));}const error=make('p',tr('Údaje ambulancie sa nepodarilo obnoviť.','Could not refresh clinic details.'),'overview-care-muted');error.dataset.vetRefreshError='';vet.append(error);}}).finally(()=>{if(mine===vetRead&&current())vet.removeAttribute('aria-busy');});};
  const removeGrade=()=>{grade.remove();entry.nodes[1]=null;grade.removeAttribute('aria-busy');delete grade.dataset.refreshFailed;};
  const refreshGrade=()=>{const mine=++gradeRead;
    if(!current()||!gradebookPilotDogV1(dog)||customerSessionNeedsRefreshV357()){removeGrade();return;}
    if(entry.nodes[1]===grade)grade.setAttribute('aria-busy','true');
  window.customerPreloadGradebookV585(state.data);
  const warm=gradebookWarmCurrentV585(gradebookWarmV585)?gradebookWarmV585:null;
  (warm?warm.promise:gradebookFetchV585(dog)).then(async result=>{if(!current()||mine!==gradeRead)return;if(!result)result=await gradebookFetchV585(dog);if(!current()||mine!==gradeRead)return;
    if(!gradebookPilotDogV1(dog)||customerSessionNeedsRefreshV357()){removeGrade();return;}
    const [m,response]=result,catalog=m.validateCatalog(response.data?.subjects),latest=m.validateEntries(response.data?.entries,catalog)[0];
    if(!latest){removeGrade();return;}gradeConfirmedAt=Date.now();grade.removeAttribute('aria-busy');delete grade.dataset.refreshFailed;grade.replaceChildren();grade.dataset.publishedDate=latest.date;header(grade,tr('Žiacka knižka','Report card'),skDate(latest.date));
    const grid=make('div',null,'overview-care-marks');for(const subject of catalog){const v=latest.marks[subject.id];if(!v)continue;const line=make('div',null,'overview-care-mark');line.append(make('span',tr(subject.sk,subject.en)),markImage(v.mark));grid.append(line);}
    if(grid.children.length)grade.append(grid);else grade.append(make('p',latest.day_bee?tr('Pochvala za návštevu.','Praise for visit.'):tr('Návšteva bez hodnotenia.','Visit without grade.'),'overview-care-muted'));
    // Existing published notes only; never generate or mark read.
    const pigNotes=catalog.filter(subject=>latest.marks[subject.id]?.mark==='pig'&&latest.marks[subject.id].note.trim()).map(subject=>({label:tr(subject.sk,subject.en),note:latest.marks[subject.id].note}));
    if(latest.note.trim())grade.append(make('p',latest.note,'overview-care-muted'));for(const subject of catalog){const mark=latest.marks[subject.id];if(mark?.mark==='bee'&&mark.note.trim())grade.append(make('p',tr(subject.sk,subject.en)+': '+mark.note,'overview-care-muted'));}if(pigNotes.length){const tip=make('div',null,'overview-care-note');tip.append(markImage('pig'));const text=make('div');for(const n of pigNotes)text.append(make('p',n.note));tip.append(text);grade.append(tip);}
      grade.querySelector('.overview-care-heading').append(action('button',tr('Otvoriť žiacku','Open report card'),'overview-grade-open',()=>{
        if(current()&&gradebookPilotDogV1()?.id===dog.id)void openGradebookPilotV1(latest.visit_id);
      }));
    entry.nodes[1]=grade;window.customerPlaceBellinSectionsV524?.();
  }).catch(()=>{
    if(!current()||mine!==gradeRead)return;
    if(!gradebookPilotDogV1(dog)||customerSessionNeedsRefreshV357()){removeGrade();return;}
    // Do not mistake a failed refresh for an authoritative empty response.
    if(entry.nodes[1]===grade&&Date.now()-gradeConfirmedAt>gradebookWarmLifetimeV585){removeGrade();return;}
    if(entry.nodes[1]===grade){grade.removeAttribute('aria-busy');grade.dataset.refreshFailed='';if(!grade.querySelector('[data-grade-refresh-error]')){const note=make('p',tr('Zápis sa nepodarilo obnoviť.','Could not refresh the report.'),'overview-care-muted');note.dataset.gradeRefreshError='';grade.append(note);}}
  });
  };
  entry.refreshVet=refreshVet;entry.refreshData=()=>{refreshVet();refreshGrade();};entry.refreshData();
  return entry.nodes;
}

  let overviewDayTimer;
  function refreshOverviewDay(){
    clearTimeout(overviewDayTimer);
    if(document.hidden||!gradebookPilotDogV1())return;
    const day=bratislavaToday();
    overviewDayTimer=setTimeout(()=>{
      if(day!==bratislavaToday())window.customerPlaceBellinSectionsV524?.();
      else refreshOverviewDay();
    },60010-Date.now()%60000);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&gradebookPilotDogV1())window.customerPlaceBellinSectionsV524?.();
    else clearTimeout(overviewDayTimer);
  });
  function placeBellinSections(scroll,notice,picker,nearest){
    if(!scroll||!picker?.hasAttribute('data-bellin-inline')||!nearest)return;
    const booking=bellinCalendarStateV621(),reserved=booking.hasAny;
    picker.toggleAttribute('data-calendar-collapsed-v621',booking.allApproved&&!bellinCalendarRevealedV621&&!(window.bellinDraftDates?.()||[]).length);
    const empty=!reserved&&nearest.dataset.date==='empty'&&!!nearest.querySelector('.design-visit-empty');
    // Draft dates belong only to the selection tray. Overview shows persisted reservations.
    const prompt=reserved?null:bellinOverviewBookingPrompt();
    if(!prompt)byId('bellinOverviewBook')?.remove();
    nearest.toggleAttribute('data-bellin-empty',empty);
    nearest.removeAttribute('data-has-drafts');
    nearest.querySelector('.care-drafts')?.remove();
    const dog=passportDogV500(),[vet,grade]=overviewCareSectionsV589(dog)||[];overviewSingleV589(dog);
    overviewCareStateV589?.refreshVetHours?.();
    const today=bratislavaToday();
    if(grade)refreshOverviewDay();
    const days=grade?(Date.parse(today)-Date.parse(grade.dataset.publishedDate))/86400000:NaN;
    if(grade)grade.hidden=!(days>=0&&days<=7);
    const unreadNotice=notice?.dataset.bellinUnread==='true'?notice:null;
    const order=[prompt,nearest,days===0?grade:null,vet,unreadNotice,picker,unreadNotice?null:notice,days!==0?grade:null];
    if(passportDogV500()){
      const vaccines=overviewVaccines();
      if(vaccines){
        const urgent=vaccines.hasAttribute('data-bellin-vaccine-urgent');
        if(urgent&&grade&&!grade.hidden){const old=order.indexOf(grade);if(old>=0)order.splice(old,1);}
        const index=urgent?order.indexOf(unreadNotice||picker):order.length;
        order.splice(index,0,vaccines,...(urgent&&grade&&!grade.hidden?[grade]:[]));
      }
      order.push(overviewVisitsV610(dog));
      notice?.querySelectorAll('.customer-notice-panel-v383').forEach(panel=>{
        if(panel.querySelector('.notice-edge'))return;
        panel.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="notice-edge"><path/></svg>');
        observeBellinCutout(panel);
        drawBellinCutout(panel);
      });
    }
    let cursor=scroll.firstChild;
    for(const node of order.filter(Boolean)){if(node!==cursor)scroll.insertBefore(node,cursor);cursor=node.nextSibling;}
  }
  window.customerPlaceBellinSectionsV524=()=>{
    if(!passportDogV500()||document.documentElement.dataset.bellaScreen==='reservations')return;
    placeBellinSections(byId('bellaOverviewScrollV454'),byId('customerNoticeOverviewV376'),byId('bookingPickerV37'),byId('designNearest'));
  };
  let bellaInlineQueued=false;
  function placeBellaInlineCalendar(){
    if(!passportDogV500()||document.documentElement.dataset.bellaScreen==='reservations'){clearOverviewCareV589();byId('bellaOverviewVisitsV610')?.remove();overviewVisitsBindingV610=null;return;}
    if(bellaInlineQueued)return;
    bellaInlineQueued=true;
    requestAnimationFrame(()=>{
      bellaInlineQueued=false;
      const tab=byId('bookingTab'),nearest=byId('designNearest'),profile=byId('bookingDogProfile');
      if(!passportDogV500()||!tab||tab.classList.contains('hidden')||!nearest||!profile||document.documentElement.dataset.bellaScreen==='reservations')return;
      let picker=byId('bookingPickerV37');
      if(!picker||picker.classList.contains('hidden'))window.openBookingPickerV37?.(null,null,true);
      picker=byId('bookingPickerV37');
      if(!picker?.hasAttribute('data-bellin-inline'))return;
      const card=picker.querySelector('.booking-picker-card-v37'),tray=byId('bookingSelectionTrayV498');
      if(!card||!tray)return;
      const scroll=bellaMiddleV454();if(!scroll)return;
      if(profile.nextElementSibling!==scroll)scroll.before(profile);
      const notice=byId('customerNoticeOverviewV376');
      decorateBellaSection(notice,'notices');
      decorateBellaSection(byId('bookingPickerDaysV37'),'calendar');
      measureBellinProfileDock(profile);
      placeBellinSections(scroll,notice,picker,nearest);
    });
  }
  function nearest() {
    checkBellaV450();mountBookingDockV485();
    const pilot=!!passportDogV500(),list=pilot&&document.documentElement.dataset.bellaScreen==='reservations';
    if(list){
      const oldProfile=byId('bookingDogProfile'),oldScroll=byId('bellaOverviewScrollV454');
      if(oldProfile?.parentElement===oldScroll)oldScroll.before(oldProfile);
      const identity=bellaCompactIdentity('bellaBookingsDog',byId('bookingTab'),[passportDogV500()]);
      if(identity&&!byId('bellaBookingsFriends')){
        const friends=document.createElement('section');friends.id='bellaBookingsFriends';
        friends.innerHTML='<h2></h2><p></p>';
        identity.after(friends);
      }
      const friends=byId('bellaBookingsFriends');
      if(friends){
        friends.firstElementChild.textContent=passportCopyV500('Najlepší kamoši','Closest daycare friends');
        friends.lastElementChild.textContent=passportCopyV500('Prehľad spoločných návštev zatiaľ nie je k dispozícii.','Shared visit history is not available yet.');
      }
    }else{byId('bellaBookingsDog')?.remove();byId('bellaBookingsFriends')?.remove();}
    syncPassportV500();
    if(list)byId('navBooking')?.removeAttribute('aria-current');
    if(!state.data){clearBellaUiV450();return;}
    if(!selectedDog()){clearBellaUiV450();byId('designNearest')?.remove();byId('designTicket')?.remove();byId('designBulletinTitle')?.remove();return;}
    ticket();
    const anchor=document.querySelector('#designTicket:not(.passport-embedded-pass)')||byId('customerInboxV363');if(!anchor)return;
    let root=byId('designNearest');
    if(list&&root)anchor.after(root);
    if(!root){root=document.createElement('section');root.id='designNearest';root.className='design-nearest';anchor.after(root);}
    root.toggleAttribute('data-bellin-archive',list);
    const clock=overviewClock(),end=new Date(clock.date+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+14);
    const all=futureItems().filter(r=>overviewDayVisible(r.reservation_date,clock));
    const bucket=[...new Set(all.filter(r=>pilot||r.reservation_date<end.toISOString().slice(0,10)).map(r=>r.reservation_date))].sort();
    const dates=bucket;
    if(dates.length){
      if(!root.querySelector('.design-overview-carousel'))root.innerHTML='<div class="design-visits-title"><h2>📅 Moje rezervácie</h2><small>Posuňte pre zobrazenie ďalších dní →</small></div><div class="design-overview-carousel" role="region" aria-label="Rezervované návštevy" tabindex="0"></div>';
      root.querySelector('.design-visits-title small').hidden=list||dates.length<4;
      const carousel=root.querySelector('.design-overview-carousel');
      if(pilot&&!list){
        watchBellinRail(carousel);
        const hint=root.querySelector('.design-visits-title small');
        hint.hidden=dates.length<4;
        let arrows=root.querySelector('.bella-visit-arrows');
        if(!arrows){
          arrows=document.createElement('div');arrows.className='bella-month-arrows bella-visit-arrows';
          arrows.hidden=true;
          for(const [delta,key] of [[-1,'previous'],[1,'next']]){
            const button=document.createElement('button');button.type='button';button.dataset.bellaVisitStep=key;button.textContent=delta<0?'‹':'›';
            button.addEventListener('click',event=>{
              const cards=[...carousel.children],start=cards[0]?.offsetLeft||0,max=carousel.scrollWidth-carousel.clientWidth;
              const destinations=[...new Set(cards.map(card=>Math.min(max,card.offsetLeft-start)))];
              const target=delta<0?[...destinations].reverse().find(x=>x<carousel.scrollLeft-2):destinations.find(x=>x>carousel.scrollLeft+2);
              if(target===undefined)return;
              carousel.scrollTo({left:target,behavior:'instant'});carousel.bellinEdges?.();
              if(event.detail===0&&button.disabled)arrows.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
            });
            arrows.append(button);
          }
          root.append(arrows);
        }
        labelVisitArrows(arrows);
        carousel.bellinEdges?.();
      }else root.querySelector('.bella-visit-arrows')?.remove();
      carousel.dataset.single=String(dates.length===1);
      if(pilot&&!list&&!carousel.onkeydown){
        carousel.onkeydown=event=>{
          if(event.target!==carousel||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
          const cards=[...carousel.children];
          if(cards.length<2)return;
          const origin=cards[0].offsetLeft;
          const index=cards.reduce((nearest,card,i)=>Math.abs(card.offsetLeft-origin-carousel.scrollLeft)
            <Math.abs(cards[nearest].offsetLeft-origin-carousel.scrollLeft)?i:nearest,0);
          const next=event.key==='ArrowLeft'?index-1:event.key==='ArrowRight'?index+1:
            event.key==='Home'?0:event.key==='End'?cards.length-1:null;
          if(next===null)return;
          event.preventDefault();
          carousel.scrollLeft=cards[Math.max(0,Math.min(next,cards.length-1))].offsetLeft-origin;
        };
      }else if(!pilot||list)carousel.onkeydown=null;
      [...carousel.children].forEach(card=>{if(!dates.includes(card.dataset.visitDate)){pendingCardObserver?.unobserve(card);card.remove();}});
      dates.forEach((date,i)=>{
        const approved=approvedForDate(date),pending=all.some(r=>r.reservation_date===date&&r.status==='pending'),status=approved?'approved':pending?'pending':'rejected';
        const pendingRoster=pilot&&status==='pending'&&!!pendingClassmateDog(date);
        const hasRoster=approved||pendingRoster;
        let card=[...carousel.children].find(n=>n.dataset.visitDate===date);
        if(!card){card=document.createElement('article');card.className='design-visit-card';card.dataset.visitDate=date;}
        const locale=document.documentElement.lang;
        const approvedRows=approved?friends(date).slice(0,pilot?3:5):[];
        const rosterScope=approvedRosterScopeV628(date,approvedRows,pilot);
        const sameRoster=card.dataset.status==='approved'&&sameApprovedRosterV628(card.approvedRosterScope,rosterScope);
        // Detach only a currently matching strip during a presentation rebuild.
        // On any authority/roster change discard previous image nodes immediately.
        const existingStrip=card.querySelector('.design-friend-strip');
        if(!sameRoster&&card.dataset.status==='approved'&&pilot)existingStrip?.replaceChildren();
        const retainedStrip=sameRoster?existingStrip:null;
        card.approvedRosterScope=rosterScope;
        if(card.dataset.status!==status||card.hasAttribute('data-bella-card')!==pilot||(pilot&&(card.dataset.bellaList!==String(list)||card.dataset.bellaLocale!==locale||card.hasAttribute('data-pending-roster')!==pendingRoster))){
          if(pilot){card.dataset.bellaList=String(list);card.dataset.bellaLocale=locale;}
          card.toggleAttribute('data-pending-roster',pendingRoster);
          card.pendingSnapshot=null;card.pendingScope=null;
          card.dataset.status=status;card.toggleAttribute('data-bella-card',pilot);
          card.innerHTML=`<div class="design-nearest-head">${icon('calendar')}<strong><span class="design-visit-label"></span>${esc(skDay(date).slice(0,2).toLowerCase())} ${esc(skDate(date).replace(/\s*20\d{2}$/, ''))}</strong><button type="button" class="design-visit-edit" aria-label="Upraviť rezerváciu na ${esc(skDate(date))}"><span aria-hidden="true">✎</span> Upraviť</button>${approved?'<span class="design-approved" aria-label="Schválená">✓</span>':status==='pending'?'<span class="design-visit-status pending" aria-label="Čaká na schválenie" title="Čaká na schválenie">?</span>':'<span class="design-visit-status rejected" aria-label="Zamietnutá" title="Zamietnutá">×</span>'}</div>${hasRoster?'<div class="design-friends-line"><div class="design-friend-strip"></div></div>':`<p class="design-waiting-friends">${status==='pending'?'Čaká na schválenie. Spolužiakov uvidíte po schválení rezervácie.':'Rezervácia bola zamietnutá.'}</p>`}<div class="design-visit-footer"><div class="design-visit-entries"></div>${hasRoster?'<button type="button" class="design-friends-button design-friends-inline">Zobraziť spolužiakov v škôlke <span aria-hidden="true">›</span></button>':''}</div>`;
          if(retainedStrip)card.querySelector('.design-friend-strip')?.replaceWith(retainedStrip);
          if(pilot){
            const tr=passportCopyV500,head=card.querySelector('.design-nearest-head');
            head.querySelector('svg')?.remove();
            const dateLabel=head.querySelector('strong');
            const day=new Date(date+'T12:00:00Z'),en=document.documentElement.lang==='en';
            const shortDay=(en?['SUN','MON','TUE','WED','THU','FRI','SAT']:['ne','po','ut','str','štv','pi','so'])[day.getUTCDay()];
            const shortDate=new Intl.DateTimeFormat(en?'en':'sk-SK',{month:'numeric',day:'numeric',timeZone:'Europe/Bratislava'}).format(day);
            dateLabel.innerHTML='<span class="bella-booking-day">'+shortDay+'</span><span class="bella-booking-date">'+esc(list?shortDate:shortDate.replace(/\s+/g,''))+'</span>';
            head.querySelector('.design-approved,.design-visit-status')?.remove();
            const statusName=document.createElement('span');statusName.className='bella-booking-status';
            statusName.textContent=approved?tr('Schválená','Confirmed'):status==='pending'?tr('Čaká na schválenie','Awaiting approval'):tr('Zamietnutá','Declined');
            if(status==='pending'&&!list){
              statusName.textContent=tr('Čaká','Pending');
              statusName.setAttribute('aria-label',tr('Čaká na schválenie','Awaiting approval'));
              statusName.title=statusName.getAttribute('aria-label');
              dateLabel.after(statusName);
            }else if(status==='pending')head.after(statusName);
            else if(list)dateLabel.after(statusName);
            else{
              head.append(card.querySelector('.design-visit-entries'));
              card.append(statusName);
            }
            if(status==='pending')card.querySelector('.design-waiting-friends')?.remove();
            if(approved){
              const check=document.createElement('span');check.className='bella-booking-check';
              check.setAttribute('role','img');check.setAttribute('aria-label',tr('Potvrdená rezervácia','Confirmed booking'));
              check.innerHTML=bellaApprovedCheck;head.append(check);
            }
            const edit=head.querySelector('.design-visit-edit');edit.innerHTML='<span class="bella-edit-label"><span>'+tr('Upraviť','Edit')+'</span>'+bellaArrow+'</span>';
            const directions=document.createElement('div');directions.className='bella-booking-directions';directions.hidden=true;head.append(directions);
          }
          if(hasRoster){
            const roster=card.querySelector('.design-friends-button');
            if(pilot){
              roster.textContent=passportCopyV500('Zobraziť spolužiakov','View classmates');
              if(!list){
                const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='›';roster.append(arrow);
              }
            }
            roster.addEventListener('click',event=>{void openFriendsPreparedV404(date,event.currentTarget)});
          }
          card.querySelector('.design-visit-edit').addEventListener('click',()=>window.customerDesignEditReservation(date));
        }
        card.setAttribute('aria-label',`${i===0?'Najbližšia návšteva, ':''}${skDay(date)} ${skDate(date)}`);
        if(!pilot)card.querySelector('.design-visit-label').textContent='Najbližšia návšteva · ';
        const entryRows=all.filter(r=>r.reservation_date===date),multi=(state.data.dogs||[]).length>1;
        const directions=[];
        card.querySelector('.design-visit-entries').innerHTML=entryRows.map(row=>{
          if(pilot&&row.status==='pending')return '';
          const {label,number,total}=bookingEntrySummaryV326(row),dog=state.data.dogs.find(d=>Number(d.id)===Number(row.dog_id));
          const tr=passportCopyV500,taxi=pilot?({
            pickup:tr('S odvozom do škôlky','Transport to daycare'),
            dropoff:tr('S odvozom zo škôlky','Transport from daycare'),
            pickup_dropoff:tr('S odvozom do/zo škôlky','Round-trip transport')
          })[row.taxi_mode]:'';
          if(taxi)directions.push((multi&&dog?dog.name+' · ':'')+taxi);
          if(pilot&&number>0&&total>=number)return '';
          // Overview cards only show reservation details and transport; the persisted billing/entry summary remains untouched elsewhere.
          if(pilot&&!list)return '';
          if(!label)return '';
          const entry=label?`${icon('ticket')}${multi?esc(dog?.name||'Psík')+' · ':''}${esc(label)}`:'';
          if(!pilot)return `<div>${entry}</div>`;
          return `<div class="bella-entry-row"><span>${entry}</span></div>`;
        }).join('');
        if(pilot){
          const line=card.querySelector('.bella-booking-directions');
          line.innerHTML=directions.length?(list?bellaTaxiIcon:bellaSideCarIcon)+'<span>'+esc(directions.join(' · '))+'</span>':'';
          line.hidden=status==='pending'||!list||directions.length===0;
          const edit=card.querySelector('.design-visit-edit');
          card.querySelector('.bella-booking-status').hidden=status==='approved';
          edit.setAttribute('hidden','');
          bellaReservationActions(card,entryRows,multi);
        }
        if(pilot){
          decorateBellinCutout(card,status==='approved'?'valid':status==='pending'?'pending':'expired','end');
          const symbol=card.querySelector(':scope > .bellin-state-icon');
          if(status==='pending'){
            symbol.setAttribute('aria-hidden','true');
            symbol.removeAttribute('role');symbol.removeAttribute('aria-label');
          }else{
            symbol.removeAttribute('aria-hidden');symbol.setAttribute('role','img');
            symbol.setAttribute('aria-label',status==='approved'?passportCopyV500('Potvrdená rezervácia','Confirmed booking'):passportCopyV500('Zamietnutá rezervácia','Declined booking'));
          }
        }
        else{delete card.dataset.bellinCutout;delete card.dataset.bellinSide;}
        if(carousel.children[i]!==card)carousel.insertBefore(card,carousel.children[i]||null);
        if(approved){
          const rows=approvedRows,strip=card.querySelector('.design-friend-strip');
          reconcilePhotos(strip,rows,pilot);
          let empty=card.querySelector('.design-no-friends');
          if(!rows.length&&!empty){empty=document.createElement('p');empty.className='design-no-friends';empty.textContent='Zatiaľ sa neprihlásil žiaden spolužiak.';strip.after(empty);}
          if(rows.length)empty?.remove();
        }else if(pendingRoster&&card.pendingSnapshot!==state.data){
          card.pendingSnapshot=state.data;
          const scope=JSON.stringify([bellaAccountV450(),pendingClassmateDog(date)?.id,date]);
          const strip=card.querySelector('.design-friend-strip');
          if(card.pendingScope!==scope)strip.replaceChildren();
          card.pendingScope=scope;
          if(!strip.children.length)strip.setAttribute('aria-busy','true');
          if(strip.childElementCount)paintPendingCard(card);
          else observePendingCard(card);
        }

      });
    }else{
      const key=all.length?'outside-range':'empty';
      if(root.dataset.date!==key||root.querySelector('.design-overview-carousel')){
        root.dataset.date=key;root.innerHTML=`<div class="design-visits-title"><h2>📅 Moje rezervácie</h2></div><article class="design-visit-card design-visit-empty"><p class="design-empty-heading">${all.length?'Najbližšia rezervácia je neskôr než o dva týždne.':'Zatiaľ nemáte vytvorenú rezerváciu.'}</p></article>`;
      }
    }
    if(!pilot||list)byId('bellinOverviewBook')?.remove();
    const hasActive=all.some(r=>r.status==='pending'||r.status==='approved');
    root.toggleAttribute('data-bellin-compact-cta',pilot&&!list&&hasActive);
    placeBookingDockOverviewV485(root,hasActive);
    if(!pilot&&root.hasAttribute('data-bellin-section')){
      root.querySelectorAll(':scope > :is(.bellin-state-icon,.bellin-cutout-shape)').forEach(node=>node.remove());
      delete root.dataset.bellinSection;delete root.dataset.bellinCutout;delete root.dataset.bellinSide;
    }
    if(pilot){
      decorateBellaSection(root,'bookings');
      const title=root.querySelector('.design-visits-title h2');
      const heading='<span>'+passportCopyV500('Moje rezervácie','My reservations')+'</span>';
      if(title.innerHTML!==heading)title.innerHTML=heading;
      const empty=root.querySelector('.design-empty-heading');
      if(!list&&empty)empty.textContent=all.length
        ?passportCopyV500('Najbližšia rezervácia je neskôr než o dva týždne.','Your next reservation is more than two weeks away.')
        :passportCopyV500('Nemáte rezerváciu.','You have no reservation.');
      const cta=byId('bookingOverviewActionV485');
      if(cta){
        const copy=!list&&!all.length?passportCopyV500('Rezervovať miesto','Book a place'):'<span class="bella-add-face"><span class="bella-add-plus" aria-hidden="true">+</span><span>'+passportCopyV500('Pridať rezerváciu','Add a reservation')+'</span></span>';
        if(cta.innerHTML!==copy)cta.innerHTML=copy;
        cta.classList.toggle('bella-booking-add',!list&&hasActive);
        const parent=root.hasAttribute('data-bellin-compact-cta')?title.parentElement:root;
        if(cta.parentElement!==parent)parent.append(cta);
        const arrows=root.querySelector(':scope>.bella-visit-arrows');if(!list&&hasActive&&arrows&&title.parentElement.nextElementSibling!==arrows)title.parentElement.after(arrows);
      }
    }
    root.querySelector('.compact-overview-v437')?.remove();
    overviewGuidanceV442(root);
    syncBellaOverviewMessage();
    byId('designBulletinTitle')?.remove();
    const inbox=byId('customerInboxV363'),profile=byId('bookingDogProfile'),scroll=byId('bellaOverviewScrollV454');if(inbox&&scroll&&overviewEnabledV457()){if(!pilot||list){const first=[...scroll.children].find(node=>node.id!=='customerWinterLights-overview');if(first!==inbox)scroll.insertBefore(inbox,first||null);}}else if(inbox&&profile?.nextElementSibling!==inbox)profile?.after(inbox);
    window.customerRefreshNoticeOverviewV376?.();
    if(overviewEnabledV457())renderBellaV450();
    placeBookingDockSocialV485(inbox,scroll);
    if(pilot)placeBellaInlineCalendar();
  }
  // Decorative only; use the same local daycare date as the existing calendar.
  // Refresh only on its normal render/open lifecycle, never schedule background work.
  function winterDecorationV479(anchor,surface){
    const active=!!state.session&&!!state.data?.dogs?.length&&/^\d{4}-12-(?:0[1-9]|[12]\d|3[01])$/.test(bratislavaToday());
    document.documentElement.classList.toggle('customer-winter-v480',active);
    if(!active){['customerWinterLights-overview','customerWinterLights-calendar','customerWinterStockings'].forEach(id=>byId(id)?.remove());return;}
    const stockings=surface==='stockings',id=stockings?'customerWinterStockings':'customerWinterLights-'+surface;
    let line=byId(id);
    if(!anchor||(surface==='overview'&&passportDogV500())){line?.remove();return;}
    if(!line){
      line=document.createElement('div');
      line.id=id;
      if(!stockings)line.className='customer-winter-lights-v479';
      line.setAttribute('aria-hidden','true');
      if(!stockings){
        // Two repeats of the original four-bulb wire, with staggered lit filaments.
        for(const [index,phase] of [0,1.3,.55,1.75,1,.25,1.6,.8].entries()){
          const bulb=document.createElement('span');
          bulb.className='winter-lit-bulb';
          bulb.style.left=((index+.5)*12.5)+'%';
          bulb.style.animationDelay=-phase+'s';
          line.append(bulb);
        }
      }
    }
    if(surface==='calendar'){if(anchor.previousElementSibling!==line)anchor.before(line);}
    else if(surface==='overview'&&!passportDogV500()&&byId('bellaOverviewScrollV454')){
      const scroll=byId('bellaOverviewScrollV454');if(scroll.firstElementChild!==line)scroll.prepend(line);
    }else if(anchor.nextElementSibling!==line)anchor.after(line);
  }
  function layout() {
    document.documentElement.classList.toggle('customer-liquid-v364',!!state.session&&!!state.data);
    if(!state.data){byId('bookingDockMenuV485')?.close();winterDecorationV479(null,'overview');return;}
    document.documentElement.classList.add('customer-design');
    const profile=byId('bookingDogProfile'),content=profile?.querySelector('.dog-overview-content');
    if(content&&!byId('designDogName')){
      const name=document.createElement('button');name.type='button';name.id='designDogName';name.className='design-dog-name';
      name.append(byId('bookingDogName'));content.prepend(name);
      name.addEventListener('click',()=>byId('bookingDogDetailsOpenV242').click());
      byId('bookingGradebook').before(byId('bookingVisitCount'));
    }
    if(profile)profile.dataset.designSex=selectedDog()?.sex||'';
    byId('bookingVisitCount')?.querySelector('.design-visits-emoji')?.remove();
    byId('bookingMultiDogsV241')?.querySelectorAll('.dual-dog-visits-v254').forEach(el=>{if(!el.querySelector('.design-visits-emoji'))el.insertAdjacentHTML('afterbegin','<span class="design-visits-emoji" aria-hidden="true">'+icon('chart')+'</span>');});
    const nav=byId('navBooking');if(nav){const label=nav.querySelector(':scope > span:last-child');if(label)label.textContent='Prehľad';}
    ticket();vaccineRenewalCardV470();nearest();
    winterDecorationV479(profile,'overview');
    refreshClassmateModal();
  }
  function reservationPresentationV360(root,preview=false){
    root?.querySelectorAll('.reserved-roster-v37').forEach(details=>{const card=details.closest('[data-date]'),date=card?.dataset.date;if(!date||(!preview&&!approvedForDate(date)))return;const button=document.createElement('button');button.type='button';button.className='design-carousel-friends';button.textContent='Pozrite si spolužiakov v škôlke ›';if(!preview)button.addEventListener('click',()=>openFriends(date));details.replaceWith(button);});
  }
  window.customerGuideReservationPresentationV360=root=>reservationPresentationV360(root,true);
  const originalDays=customerRenderers.days;
  customerRenderers.days=(...args)=>{const out=originalDays?.(...args);reservationPresentationV360(byId('weekDays'));nearest();if(!byId('bookingPickerV37')?.classList.contains('hidden'))window.customerDesignPickerRender?.();return out;};
  // Controls for the existing snap rail only: no extra month or calendar instance.
  function addBellaMonthArrows(calendar){
    const rail=calendar.querySelector('.calendar-month-rail-v445');
    if(!rail||rail.hasAttribute('data-bella-month-arrows'))return;
    const panes=[...rail.querySelectorAll(':scope > .calendar-month-pane-v445')];
    if(panes.length<2)return;
    const headers=panes.map(pane=>pane.querySelector(':scope > .calendar-month-header-v447'));
    if(headers.some(header=>!header))return;
    rail.setAttribute('data-bella-month-arrows','');
    const speech=rail.querySelector('[data-bellin-month-hint]');
    if(speech&&document.documentElement.dataset.customerTheme!=='dark'){
      const pane=speech.parentElement,last=speech.previousElementSibling;
      const place=()=>{
        if(!last||!pane.isConnected)return;
        const free=pane.getBoundingClientRect().bottom-last.getBoundingClientRect().bottom;
        speech.toggleAttribute('data-fits',free>=speech.offsetHeight+4);
        speech.style.bottom=Math.max(0,(free-speech.offsetHeight)/2)+'px';
      };
      place();requestAnimationFrame(place);
      if(window.ResizeObserver){
        let frame=0;
        const observer=new ResizeObserver(()=>{
          if(!pane.isConnected){observer.disconnect();return;}
          if(!frame)frame=requestAnimationFrame(()=>{frame=0;place();});
        });
        observer.observe(pane);observer.observe(last);
      }
    }
    const offset=i=>panes[i].getBoundingClientRect().left-panes[0].getBoundingClientRect().left;
    const active=()=>panes.reduce((best,pane,i)=>Math.abs(offset(i)-rail.scrollLeft)<Math.abs(offset(best)-rail.scrollLeft)?i:best,0);
    function revealMonthHeader(target){
      const scroll=byId('bellaOverviewScrollV454');
      if(!scroll?.contains(rail)||!calendar.closest('[data-bellin-inline]'))return;
      const rect=headers[target].getBoundingClientRect(),clip=scroll.getBoundingClientRect();
      const dock=document.querySelector('.bottom-nav'),tray=byId('bookingSelectionTrayV498');
      const limit=Math.min(clip.bottom,dock&&getComputedStyle(dock).visibility!=='hidden'?dock.getBoundingClientRect().top:clip.bottom,tray&&!tray.hidden?tray.getBoundingClientRect().top:clip.bottom)-8;
      if(rect.bottom>limit)scroll.scrollTop+=rect.bottom-limit;
    }
    const buttons=headers.map((header,i)=>{
      const group=document.createElement('div');group.className='bella-month-arrows';header.append(group);
      return [-1,1].map(delta=>{
        const target=i+delta,button=document.createElement('button');button.type='button';
        button.dataset.bellaMonthStep=delta<0?'previous':'next';button.textContent=delta<0?'‹':'›';
        button.setAttribute('aria-label',delta<0?passportCopyV500('Predchádzajúci mesiac','Previous month'):passportCopyV500('Nasledujúci mesiac','Next month'));
        button.disabled=target<0||target>=panes.length;
        button.addEventListener('click',event=>{
          if(button.disabled)return;
          rail.scrollTo({left:offset(target),behavior:'instant'});setActive();revealMonthHeader(target);
          if(event.detail===0)buttons[target].find(b=>!b.disabled)?.focus({preventScroll:true});
        });
        group.append(button);return button;
      });
    });
    const fixed=document.createElement('div');fixed.className='bella-month-arrows bella-month-arrows-fixed';rail.before(fixed);
    const fixedButtons=[-1,1].map(delta=>{
      const button=document.createElement('button');button.type='button';
      button.dataset.bellaMonthStep=delta<0?'previous':'next';button.textContent=delta<0?'‹':'›';
      button.setAttribute('aria-label',delta<0?passportCopyV500('Predchádzajúci mesiac','Previous month'):passportCopyV500('Nasledujúci mesiac','Next month'));
      button.addEventListener('click',event=>{
        const target=active()+delta;
        if(target<0||target>=panes.length)return;
        rail.scrollTo({left:offset(target),behavior:'instant'});setActive();revealMonthHeader(target);
        if(event.detail===0&&button.disabled)fixedButtons.find(b=>!b.disabled)?.focus({preventScroll:true});
      });
      fixed.append(button);return button;
    });
    function setActive(){
      const current=active();
      fixedButtons[0].disabled=current===0;fixedButtons[1].disabled=current===panes.length-1;
      buttons.forEach((row,i)=>row.forEach(b=>b.tabIndex=i===current&&!b.disabled?0:-1));
    }
    function updateEdges(){
      rail.toggleAttribute('data-bellin-edges-moving',Math.abs(offset(active())-rail.scrollLeft)>.35);
    }
    rail.addEventListener('scroll',()=>{
      setActive();
      updateEdges();
    },{passive:true});
    rail.addEventListener('scrollend',updateEdges);

    setActive();
  }
  window.customerDesignPickerRender=()=>{
    checkBellaV450();
    const picker=byId('bookingPickerV37'),card=picker?.querySelector('.booking-picker-card-v37');if(!card)return;
    // Resume/bootstrap can advance availability while this page remains open.
    const calendar=byId('bookingPickerDaysV37');if(!calendar)return;
    const days=window.customerPickerDisplayedDays?.()||[],tiles=calendar.querySelectorAll('.booking-day-v37[data-date]');
    if((days[0]?.date||'')!==(tiles[0]?.dataset.date||'')||(days[days.length-1]?.date||'')!==(tiles[tiles.length-1]?.dataset.date||'')){window.customerDesignRefreshCalendarV351?.();return;}
    picker.classList.add('design-reservations-page');picker.setAttribute('role','region');picker.removeAttribute('aria-modal');
    byId('bookingPickerTitleV37').textContent='Rezervácie';
    const close=byId('bookingPickerCloseV37');if(!close.querySelector('svg'))close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    // Reservations live in Overview only; preserve the original hidden #weekDays data source.
    const legacy=byId('designMyBookings');
    if(legacy){const weeks=byId('weekDays');if(weeks)byId('bookingTab')?.append(weeks);legacy.remove();}
    byId('designBookingCarousel')?.remove();byId('designBookingSwipeHint')?.remove();
    // Reservation guidance is owned exclusively by the Overview card.
    picker.querySelectorAll('#designReservationNotice,#designWeekDeadline').forEach(node=>{if(!node.closest('#designNearest'))node.remove();});

    const selectedSection=byId('bookingPickerTaxiSectionV91');
    const taxiTitle=byId('designSelectedDaysTitle')||selectedSection?.querySelector('.booking-picker-taxi-title-v37');
    if(taxiTitle){taxiTitle.id='designSelectedDaysTitle';taxiTitle.hidden=selectedSection.classList.contains('hidden');}
    picker.querySelectorAll('.booking-day-v37').forEach(button=>{const day=state.data?.availability?.days?.find(d=>d.date===button.dataset.date);if(!day)return;button.dataset.capacityLevel=day.bookings_open===false?'closed':button.classList.contains('booked')?'reserved':calendarCapacityLevelV439(day);button.title='Obsadené '+Number(day.occupied||0)+' z '+Number(day.capacity||0)+' miest';button.setAttribute('aria-label',new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en':'sk-SK',{weekday:'long',day:'numeric',month:'numeric'}).format(new Date(day.date+'T12:00:00'))+' · '+(button.querySelector(':scope > span')?.textContent||'')+' · '+button.title);
      const span=button.querySelector(':scope > span');if(span){
        const showCapacity=!button.disabled&&!button.classList.contains('booked')&&button.dataset.full!=='true'&&button.dataset.capacityLevel!=='closed';
        const count=Math.max(0,Number(day.available)||0);
        const shortCount=showCapacity&&passportDogV500()&&['free','limited'].includes(button.dataset.capacityLevel);
        if(showCapacity)span.textContent=shortCount?bellinCapacityLabel(count):'Voľné: '+count;
        span.querySelector('.design-capacity-dot')?.remove();
        span.classList.remove('calendar-count-hidden-v439');
        bellaCapacityV450(button,day,showCapacity);
        if(showCapacity)button.setAttribute('aria-label',new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en':'sk-SK',{weekday:'long',day:'numeric',month:'numeric'}).format(new Date(day.date+'T12:00:00'))+' · '+(shortCount?span.textContent:passportCopyV500('Voľné: ','Free: ')+count));
      }
    });
    // Keep repeated-days suggestions ahead of the calendar, without any reservations strip.
    byId('designCapacityLegend')?.remove();
    if(taxiTitle){
      const selected=!selectedSection.classList.contains('hidden');
      picker.classList.toggle('has-selected-days-v393',selected);
      const submit=byId('bookingPickerSubmitV37'),error=byId('bookingPickerErrorV95');
      let calendarScroll=byId('bookingCalendarScrollV498'),tray=byId('bookingSelectionTrayV498');
      if(!tray){
        calendarScroll=document.createElement('div');calendarScroll.id='bookingCalendarScrollV498';
        tray=document.createElement('section');tray.id='bookingSelectionTrayV498';tray.setAttribute('aria-labelledby',taxiTitle.id);
        const calendarNodes=[...card.children].filter(node=>![taxiTitle,selectedSection,error,submit].includes(node));
        card.prepend(calendarScroll,tray);calendarScroll.append(...calendarNodes);
        tray.append(submit,taxiTitle,selectedSection,error);
        const list=byId('bookingPickerTaxiByDayV91');
        list.tabIndex=0;
        list.setAttribute('role','region');list.setAttribute('aria-labelledby',taxiTitle.id);
        // Keep the original reservation controls under their existing picker for
        // delegation/styles, but paint the inline sheet in the browser top layer.
        const layerOpen=()=>tray.hasAttribute('popover')&&tray.matches(':popover-open');
        const clearLayer=()=>{
          tray.removeAttribute('data-bellin-tray-painted');
          if(layerOpen())try{tray.hidePopover();}catch{}
          tray.removeAttribute('popover');tray.removeAttribute('data-bellin-inline-fallback');
        };
        const fallbackLayer=()=>{
          clearLayer();tray.setAttribute('data-bellin-inline-fallback','');
        };
        const wantsLayer=()=>!tray.hidden&&picker.hasAttribute('data-bellin-inline')&&!!passportDogV500()&&!picker.classList.contains('hidden')&&!picker.inert&&!byId('bookingTab')?.classList.contains('hidden')&&!byId('appView')?.classList.contains('hidden')&&!byId('appView')?.inert&&!document.documentElement.hasAttribute('data-dock-screen')&&!document.querySelector('#passRenewalModalV38:not(.hidden)');
        const syncLayer=()=>{
          if(!wantsLayer()){clearLayer();return false;}
          if(tray.hasAttribute('data-bellin-inline-fallback'))return false;
          if(typeof tray.showPopover!=='function'){fallbackLayer();return false;}
          if(!tray.hasAttribute('popover'))tray.setAttribute('popover','manual');
          if(!layerOpen())try{tray.showPopover();}catch{fallbackLayer();return false;}
          return layerOpen();
        };
        let hitRetry=0;
        const fit=(retry=false)=>{
          if(tray.hidden||tray.hasAttribute('data-bellin-closing')){clearLayer();return;}
          if(picker.hasAttribute('data-bellin-inline')&&!wantsLayer()){clearLayer();return;}
          const viewport=window.visualViewport;
          if(picker.hasAttribute('data-bellin-inline'))tray.style.setProperty('--bellin-sheet-visual-bottom',Math.max(0,innerHeight-(viewport?viewport.offsetTop+viewport.height:innerHeight))+'px');
          const paintedLayer=picker.hasAttribute('data-bellin-inline')&&syncLayer();
          const inline=picker.hasAttribute('data-bellin-inline'),overview=inline?byId('bellaOverviewScrollV454'):null;
          const rows=[...list.children],first=rows[0],second=rows[1],dock=picker.ownerDocument.querySelector('.bottom-nav');
          const bottom=pendingDockBottom(dock);
          if(bottom!==null&&picker.style.getPropertyValue('--booking-dock-clear-v498')!==bottom+'px')picker.style.setProperty('--booking-dock-clear-v498',bottom+'px');
          if(first&&inline&&passportDogV500()){
            const third=rows[Math.min(2,rows.length-1)];
            const box=list.getBoundingClientRect(),r=third.getBoundingClientRect();
            const style=getComputedStyle(list);
            const cap=Math.ceil(r.bottom-box.top+list.scrollTop+(parseFloat(style.paddingBottom)||0)+(parseFloat(style.borderBottomWidth)||0)+2)+'px';
            if(list.style.getPropertyValue('--bellin-pilot-list-cap')!==cap)list.style.setProperty('--bellin-pilot-list-cap',cap);
          }
          if(first&&!inline){
            const ordinary=first.querySelector('.taxi-switch-v479')?.offsetHeight||44;
            const activeRow=rows.find(row=>row.querySelector('.taxi-directions-v459,.calendar-taxi-popover-v438'));
            // Reserve the first two ordinary rows. While editing transport, give
            // the list room for the open controls without covering the calendar.
            const target=activeRow?Math.max(ordinary*2+16,activeRow.offsetHeight+6):
              (second?second.offsetTop+second.offsetHeight-first.offsetTop:first.offsetHeight);
            const cap=Math.max(44,target+20)+'px';
            if(list.style.getPropertyValue('--booking-list-cap-v498')!==cap)list.style.setProperty('--booking-list-cap-v498',cap);
          }
          if(overview&&paintedLayer){
            const rect=tray.getBoundingClientRect(),ar=submit.getBoundingClientRect();
            const bottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
            const hit=document.elementFromPoint(ar.left+ar.width/2,ar.top+ar.height/2);
            const painted=rect.height>0&&rect.top>=0&&rect.bottom<=bottom+1&&ar.height>=44&&ar.bottom<=rect.bottom+1&&!!hit&&submit.contains(hit);
            if(painted){
              // WebKit can paint a new dvh before delivering resize. Couple the
              // reservation to the tray cap, keeping keyboard clearance outside it.
              const clearance=Math.ceil(byId('bookingTab').getBoundingClientRect().bottom-rect.bottom);
              // The clipped list will grow back immediately, but never past its three-row cap.
              const listCap=parseFloat(list.style.getPropertyValue('--bellin-pilot-list-cap'))||0;
              const clipped=Math.max(0,Math.min(list.scrollHeight,listCap)-list.clientHeight);
              const reserve='max(0px, min('+Math.round(rect.height+clipped)+'px, var(--bellin-sheet-limit)) + '+clearance+'px)';
              if(overview.style.getPropertyValue('--bellin-sheet-height')!==reserve)overview.style.setProperty('--bellin-sheet-height',reserve);
              tray.setAttribute('data-bellin-tray-painted','');hitRetry=0;
            }else{
              tray.removeAttribute('data-bellin-tray-painted');
              if(retry){fallbackLayer();return;}if(!hitRetry)hitRetry=requestAnimationFrame(()=>{hitRetry=0;
                if(!wantsLayer()||tray.hasAttribute('data-bellin-inline-fallback'))return;
                const ar=submit.getBoundingClientRect(),target=document.elementFromPoint(ar.left+ar.width/2,ar.top+ar.height/2);
                if(!target||!submit.contains(target)){fallbackLayer();return;}
                fit(true);
              });
            }
          }else if(overview)tray.removeAttribute('data-bellin-tray-painted');
        };
        function pendingDockBottom(dock){
          const box=dock?.getBoundingClientRect();
          return box?.height?Math.max(0,Math.ceil(innerHeight-box.top+6)):null;
        }
        if(typeof ResizeObserver==='function'){
          let fitFrame=0;
          const observer=new ResizeObserver(()=>{
            // The pilot transport controls also resize their own observed list.
            // Keep the initial synchronous fit, defer feedback from WebKit layout.
            if(!picker.hasAttribute('data-bellin-inline')&&!passportDogV500()){fit();return;}
            if(!fitFrame)fitFrame=requestAnimationFrame(()=>{fitFrame=0;fit();});
          }),dock=picker.ownerDocument.querySelector('.bottom-nav');
          observer.observe(card);observer.observe(tray);observer.observe(list);if(dock)observer.observe(dock);
        }
        taxiTitle.textContent='Vybraté dni';
        tray.fitBookingTrayV498=fit;tray.clearBellinLayerV604=clearLayer;
        const layerWatch=new MutationObserver(()=>{if(!wantsLayer())clearLayer();else fit();});
        layerWatch.observe(picker,{attributes:true,attributeFilter:['class','inert','data-bellin-inline']});
        if(byId('bookingTab'))layerWatch.observe(byId('bookingTab'),{attributes:true,attributeFilter:['class','inert']});
        if(byId('appView'))layerWatch.observe(byId('appView'),{attributes:true,attributeFilter:['class','inert']});
        layerWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-dock-screen','data-bella-redesign']});
        window.addEventListener('pageshow',fit);window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
      }
      // Keep native controls and handlers; pilot ordering only.
      if(picker.hasAttribute('data-bellin-inline')&&passportDogV500()){
        if(tray.lastElementChild!==submit)tray.append(submit);
      }else if(tray.firstElementChild!==submit)tray.prepend(submit);
      const visible=selected||!submit.hidden||!error.classList.contains('hidden');
      const wasVisible=picker.classList.contains('booking-tray-open-v498');
      const previousScroll=wasVisible?calendarScroll.scrollTop:picker.scrollTop;
      picker.classList.toggle('booking-tray-open-v498',visible);
      // The selected-days tray owns the only reservation action while the dock
      // is hidden. It must paint synchronously with selection state: an
      // interrupted WebKit opening animation could leave opacity=0 indefinitely
      // while the overview had already reserved the sheet's height.
      stopSheetMotion(tray);
      tray.hidden=!visible;
      if(!visible)tray.clearBellinLayerV604?.();
      else if(!wasVisible)tray.removeAttribute('data-bellin-inline-fallback');
      tray.inert=false;
      tray.removeAttribute('data-bellin-closing');
      tray.fitBookingTrayV498();
      if(visible&&!wasVisible){picker.scrollTop=0;calendarScroll.scrollTop=previousScroll;}
      else if(!visible&&wasVisible)picker.scrollTop=previousScroll;
    }
    if(passportDogV500()){
      const scroller=byId('bookingCalendarScrollV498')||card;
      const dogs=state.data?.dogs||[];
      const compact=bellaCompactIdentity('bellaCalendarDogs',scroller,dogs.length>1?dogs.slice(0,2):[passportDogV500()]);
      const head=close.closest('.booking-picker-head-v37');
      if(head&&compact&&head.nextElementSibling!==compact)head.after(compact);
      byId('customerWinterLights-calendar')?.remove();
      // Calendar rendering replaces its children after each day selection.
      // Reapply the same section contour without an additional booking render.
      if(picker.hasAttribute('data-bellin-inline'))decorateBellaSection(calendar,'calendar');
      addBellaMonthArrows(calendar);
      if(picker.hasAttribute('data-bellin-inline'))window.customerPlaceBellinSectionsV524?.();
      byId('bookingPickerTitleV37').textContent=passportCopyV500('Kalendár','Calendar');
      close.setAttribute('aria-label',passportCopyV500('Zavrieť kalendár','Close calendar'));
    }else{
      byId('bellaCalendarDogs')?.remove();
      close.setAttribute('aria-label',passportCopyV500('Zavrieť','Close'));
      winterDecorationV479(calendar,'calendar');
    }
    winterDecorationV479(calendar,'stockings');
  };
  const reservationActionIds=row=>({
    request:row._legacy||row.can_manage===false?0:Number(row.id)||0,
    reservation:row._legacy||row.can_manage===false?Number(row.reservation_id)||0:0
  });
  const reservationCanCancel=row=>row.can_manage!==false||(row.status==='approved'&&Number(row.reservation_id)>0);
  window.customerDesignEditReservation=date=>{
    const dogIds=new Set((state.data?.dogs||[]).map(d=>Number(d.id)));
    const rows=futureItems().filter(row=>row.reservation_date===date&&['pending','approved'].includes(row.status)&&dogIds.has(Number(row.dog_id)));
    if(!rows.length){toast('Táto rezervácia už nie je dostupná.');return;}
    rosterDate=null;
    let selected=rows[0];
    const dogOf=row=>(state.data?.dogs||[]).find(d=>Number(d.id)===Number(row.dog_id));
    const bellin=!!passportDogV500();
    function redraw(){
      const body=byId('customerDesignModalBody');
      const dogPicker=rows.length>1
        ?'<div class="design-edit-dogs" role="group" aria-label="Vyberte psíka">'+rows.map(row=>'<button type="button" data-edit-dog="'+Number(row.dog_id)+'" aria-pressed="'+String(row===selected)+'">'+esc(dogOf(row)?.name||'Psík')+'</button>').join('')+'</div>'
        :'';
      const taxiAllowed=window.customerDesignCanEditTaxi?.(selected)===true;
      const cancelAllowed=reservationCanCancel(selected);
      body.innerHTML=dogPicker+'<div class="design-edit-actions">'
        +'<button type="button" data-edit-action="taxi" '+(taxiAllowed?'':'disabled')+'>'+(bellin?bellaTaxiIcon:'<span aria-hidden="true">🚕</span>')+'<span>'+(taxiLabel(selected.taxi_mode)?(bellin?'Upraviť odvoz':'Upraviť taxi'):(bellin?'Pridať odvoz':'Pridať taxík'))+'</span></button>'
        +'<button type="button" data-edit-action="cancel" '+(cancelAllowed?'':'disabled')+'><span aria-hidden="true">✕</span><span>Zrušiť rezerváciu</span></button></div>'
        +(!taxiAllowed?'<p class="design-edit-hint">Taxík pri tejto rezervácii nemožno teraz upraviť.</p>':'');
      body.querySelectorAll('[data-edit-dog]').forEach(button=>button.addEventListener('click',()=>{
        selected=rows.find(r=>Number(r.dog_id)===Number(button.dataset.editDog))||selected;redraw();
      }));
      body.querySelector('[data-edit-action="taxi"]')?.addEventListener('click',()=>{
        if(!taxiAllowed)return;const ids=reservationActionIds(selected);closeModal();
        window.customerDesignOpenTaxi?.(ids.request,ids.reservation);
      });
      body.querySelector('[data-edit-action="cancel"]')?.addEventListener('click',()=>{
        if(!cancelAllowed)return;const ids=reservationActionIds(selected);closeModal();
        void window.customerDesignCancelBookingV428?.(ids.request,ids.reservation);
      });
    }
    showModal('Upraviť rezerváciu',skDay(date)+' '+skDate(date),dogOf(selected)?.sex!=='male',true,bellin?'edit':'');
    redraw();
  };
  let taxiReturnV328=null,taxiPickerInertV328=false;
  window.customerDesignTaxiOpened=()=>{
    const picker=byId('bookingPickerV37'),taxi=byId('bookingTaxiEditV201');if(!taxi)return;
    taxiReturnV328=document.activeElement;taxiPickerInertV328=!!picker?.inert;
    if(picker&&!picker.classList.contains('hidden'))picker.inert=true;
    document.body.append(taxi);taxi.classList.remove('design-inline-taxi');taxi.classList.add('design-taxi-modal');
    taxi.setAttribute('role','dialog');taxi.setAttribute('aria-modal','true');
    taxi.toggleAttribute('data-bella-taxi-modal',!!passportDogV500());
    if(passportDogV500()){
      const title=byId('taxiEditTitleV201'),send=byId('taxiEditSendV201'),labels={pickup:'Odvoz do škôlky',pickup_dropoff:'Odvoz do aj zo škôlky',dropoff:'Odvoz zo škôlky'};
      if(title.textContent==='Pridať taxík')title.textContent='Pridať odvoz';
      if(title.textContent==='Prajete si zmeniť typ taxíka?')title.textContent='Upraviť odvoz';
      if(send.textContent==='Pridať taxík')send.textContent='Pridať odvoz';
      for(const row of taxi.querySelectorAll('[data-edit-taxi]')){
        if(row.querySelector('.bella-taxi-choice-copy'))continue;
        const original=row.firstElementChild,copy=document.createElement('span');copy.className='bella-taxi-choice-copy';
        copy.innerHTML=bellaTaxiIcon+'<span>'+labels[row.dataset.editTaxi]+'</span>';
        original.classList.add('bella-taxi-original');
        original.after(copy);
      }
    }
    document.documentElement.classList.add('design-modal-open');
    byId('taxiEditCloseV201').focus({preventScroll:true});
  };
  window.customerDesignTaxiClosed=()=>{
    const picker=byId('bookingPickerV37');if(picker)picker.inert=taxiPickerInertV328;
    byId('bookingTaxiEditV201')?.removeAttribute('data-bella-taxi-modal');
    document.documentElement.classList.remove('design-modal-open');
    if(taxiReturnV328?.isConnected)taxiReturnV328.focus({preventScroll:true});taxiReturnV328=null;
  };
  let chatPickerScroll=null,chatPickerInert=false;
  window.customerDesignKeepPickerForChat=()=>{const picker=byId('bookingPickerV37');if(!picker||picker.classList.contains('hidden'))return false;if(chatPickerScroll===null){chatPickerScroll=picker.scrollTop;chatPickerInert=picker.inert;}picker.inert=true;return true;};
  window.customerDesignChatOpened=({fromBookingPrompt=false}={})=>{
    const useDock=!!state.session&&!!byId('bookingDockMenuV485')&&!fromBookingPrompt;
    setDockMessageV500(useDock);
    const modal=byId('supportChatModalV52');
    modal?.setAttribute('aria-modal',String(!useDock||modal.hasAttribute('data-bellin-aria-chat')));
    return window.customerDesignKeepPickerForChat();
  };
  window.customerDesignChatClosed=(restore=true)=>{setDockMessageV500(false,restore);byId('supportChatModalV52')?.setAttribute('aria-modal','true');const picker=byId('bookingPickerV37');if(chatPickerScroll!==null&&picker&&!picker.classList.contains('hidden')){picker.inert=restore&&chatPickerInert;if(restore)picker.scrollTop=chatPickerScroll;if(restore&&!picker.hasAttribute('data-bellin-inline')){document.documentElement.classList.add('design-reservations-open');byId('bookingTab').inert=true;}}chatPickerScroll=null;};
  window.customerDesignPickerOpened=()=>{window.customerDesignPickerRender();if(!byId('bookingPickerV37')?.hasAttribute('data-bellin-inline')){document.documentElement.classList.add('design-reservations-open');byId('bookingTab').inert=true;}syncBellaBookingDock();};
  window.customerDesignPickerClosed=()=>{byId('bookingSelectionTrayV498')?.clearBellinLayerV604?.();if(!byId('bookingTaxiEditV201')?.classList.contains('hidden')){byId('bookingTaxiEditV201')?.classList.add('hidden');window.customerDesignTaxiClosed();}byId('bookingPickerV37').inert=false;document.documentElement.classList.remove('design-reservations-open');byId('bookingTab').inert=false;syncBellaBookingDock();placeBellaInlineCalendar();};
  customerHooks.afterSwitchTab.push(()=>{const nearest=byId('designNearest');if(nearest?.closest('#bookingPickerV37'))byId('customerInboxV363')?.after(nearest);window.closeBookingPickerV305?.();layout();});
  // Reuse the same gesture owner for document-scrolled sections. Never translate
  // the app/body or its fixed dock, and never fetch/reload for a visual pull.
  for(const id of ['menuTab','dogTab','staffTab','messagesTab']){const section=byId(id);if(section)installOverviewRubberV468(section,true);}
  customerHooks.afterRenderDog.push(layout);customerHooks.afterRenderPassSummary.push(layout);customerHooks.afterBootstrap.push(layout);
  document.addEventListener('click',e=>{const single=e.target.closest('#bookingVaccinationStatus'),dual=e.target.closest('.dual-dog-status-v254');if(!single&&!dual)return;e.preventDefault();e.stopImmediatePropagation();openVaccineSummary(dual?Number(dual.dataset.dogOpenV254):state.selectedDogId);},true);
  // Consent or booking changes invalidate an already open roster immediately.
  customerHooks.afterApi.push(body=>{if(body?.action!=='get_passport_pending_classmates')refreshClassmateModal();});
  if(state.data)layout();
})();


