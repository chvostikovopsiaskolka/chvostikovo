import clinics,{matchClinicContact} from './bella-vet-catalogue-v1.js';
// Use the same versioned singleton as the Overview and passport mini-map.
const {makeVetMapLinks}=await import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD));

const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const index=clinics.map(c=>normalize([c.name,c.alias,c.address].join(' ')));

export function renderVetHours(box,clinic,tr,current,{combined=false,append=false,showHeading=true}={}){
    if(!append){box.replaceChildren();box.hidden=!clinic;}if(!clinic)return;
    const add=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;box.append(e);return e;};
    if(showHeading)add('strong',tr('Ordina\u010dn\u00e9 hodiny','Opening hours'));
    const info=clinic.hours;
    if(!info?.source||!info.checked){add('small',tr('Ordina\u010dn\u00e9 hodiny nie s\u00fa overen\u00e9. Overte ich telefonicky.','Opening hours are not verified. Confirm by phone.'));return;}
    const weekly=add('div','','vet-hours-box-v595'),table=document.createElement('div');table.className='vet-hours-table';weekly.append(table);table.setAttribute('role','table');table.setAttribute('aria-label',tr('Cel\u00fd rozpis ordina\u010dn\u00fdch hod\u00edn','Full opening hours'));
    for(const [sk,en,time,englishTime] of info.rows||[]){
      const row=document.createElement('div'),day=document.createElement('span'),value=document.createElement('span');
      row.className='vet-hours-row';row.setAttribute('role','row');day.setAttribute('role','cell');value.setAttribute('role','cell');day.textContent=tr(sk,en);
      const intervals=tr(time,englishTime||time).split(/,\s*(?=\d{1,2}:\d{2})/);intervals.forEach((v,i)=>{if(i)value.append(document.createElement('br'));value.append(document.createTextNode(v.replace(/\b(\d):(?=\d{2})/g,'0$1:')));});
      row.append(day,value);table.append(row);
    }
    if(info.notice){const note=document.createElement('small');note.className='vet-hours-week-note-v595';note.textContent=tr(...info.notice);weekly.append(note);}
    const emergency=info.emergency;
    if(emergency?.source&&emergency.checked&&/^\+[1-9]\d{7,14}$/.test(emergency.phone||'')){
      const emergencyHeading=document.createElement('strong');emergencyHeading.textContent=tr('Pohotovostné čísla','Emergency numbers');
      const emergencyBox=document.createElement('div');emergencyBox.className=combined?'vet-emergency-box-v595 vet-emergency-unified-v595':'vet-hours-box-v595 vet-emergency-box-v595';
      if(combined){emergencyHeading.className='vet-emergency-unified-title-v595';weekly.append(emergencyHeading,emergencyBox);}else box.append(emergencyHeading,emergencyBox);
      const emergencyRow=(time,phone)=>{
        const row=document.createElement('div'),label=document.createElement('span'),link=document.createElement('a');
        row.className='vet-emergency-row-v595';label.textContent=time;link.href='tel:'+phone;link.textContent=phone;link.addEventListener('click',e=>{if(!current())e.preventDefault();});
        const icon=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');icon.setAttribute('aria-hidden','true');icon.setAttribute('viewBox','0 0 24 24');path.setAttribute('d','M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2c-3-1-6-4-7-7l2-2z');icon.append(path);link.prepend(icon);
        row.append(label,link);emergencyBox.append(row);
      };
      if(emergency.daytimeHours&&/^\+[1-9]\d{7,14}$/.test(emergency.daytimePhone||''))emergencyRow(emergency.daytimeHours,emergency.daytimePhone);
      emergencyRow(tr(emergency.hours,emergency.hoursEn||emergency.hours),emergency.phone);
    }
    add('small',tr('Overen\u00e9 '+info.checked.split('-').reverse().join('.')+'. Sviatky a zmeny overte telefonicky.','Verified '+info.checked+'. Confirm holiday hours and changes by phone.'),'vet-hours-disclaimer-v594');
  }

export function openVet({contact,tr,passportPhoneControl,current,opener,save,onClose,canSuggestHours,onSuggestHours}){
  const dialog=document.createElement('dialog');
  dialog.id='bellaVetDialog';
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-labelledby','bellaVetTitle');
  dialog.setAttribute('data-swipe-ignore','');
  dialog.innerHTML=`
    <header><h2 id="bellaVetTitle" tabindex="-1" autofocus>${tr('Môj veterinár','My vet')}</h2>
      <button type="button" id="bellaVetClose" aria-label="${tr('Zavrieť','Close')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
    </header>
    <div class="vet-body">
        <div class="vet-map" data-swipe-ignore>
          <div class="vet-canvas"></div>
          <span class="vet-map-loading" role="img" aria-label="${tr('Načítavam mapu…','Loading map…')}"><span class="vet-map-spinner" aria-hidden="true"></span></span>
          <button type="button" class="vet-map-retry" hidden>${tr('Mapa je nedostupná. Skúsiť znova','Map unavailable. Retry')}</button>
          <span class="vet-credit">© Protomaps · © OpenStreetMap contributors</span>
        </div>
      <div class="vet-panel" data-expanded="false">
        <button type="button" class="vet-panel-handle" aria-controls="vetResults" aria-expanded="false" aria-label="${tr('Rozbaliť výsledky','Expand results')}" data-swipe-ignore><span aria-hidden="true"></span></button>

      <label for="vetSearch" hidden>${tr('Názov ambulancie','Clinic name')}</label>
      <div class="vet-query">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15.2 15.2 5.3 5.3"/></svg>
        <input id="vetSearch" maxlength="150" type="search" autocomplete="off">
      </div>
      <form hidden>
        <label for="vetAddress">${tr('Adresa ambulancie','Clinic address')}</label>
        <input id="vetAddress" required maxlength="300" autocomplete="off" placeholder="${tr('Ulica, číslo a mesto','Street, number and town')}">
        <label for="vetNumber">${tr('Telefón na recepciu','Reception phone')}</label>
        <input id="vetNumber" type="tel" required maxlength="30">
        <small>${tr('Kontakt sa uloží iba do preukazu psíka.','This contact is saved only in the dog record.')}</small>
        <div class="vet-actions"><button type="submit" class="vet-primary">${tr('Uložiť','Save')}</button></div>
      </form>
      <div class="vet-browse">
        <div id="vetCount" aria-live="polite" aria-atomic="true"></div>
        <div class="vet-results" id="vetResults" role="listbox" aria-label="${tr('Ambulancie','Clinics')}"></div>
        <section class="vet-choice" hidden>
          <strong id="vetChosen"></strong><span id="vetStreet"></span><span id="vetTel"></span><small id="vetContactVerification" hidden></small><div class="vet-choice-hours-v591" hidden></div>
          <button type="button" class="vet-primary" aria-describedby="vetChosen vetStreet vetTel vetContactVerification">${tr('Pridať ako môjho veterinára','Add as my vet')}</button>
          <button type="button" class="vet-hours-suggest-v1" data-vet-hours-suggestion hidden>${tr('Doplniť ordinačné hodiny','Suggest opening hours')}</button>
        </section>
      </div>
      <div role="status"></div>
      <button type="button" class="vet-manual"></button>
      </div>
    </div>`;
  const el=sel=>dialog.querySelector(sel);
  const close=el('#bellaVetClose'),search=el('#vetSearch'),manual=el('.vet-manual');
  const results=el('.vet-results'),choice=el('.vet-choice'),browse=el('.vet-browse');
  const count=el('#vetCount'),suggestHours=el('[data-vet-hours-suggestion]');let closeSuggestion=null;
  const status=el('.vet-panel [role=status]'),form=el('form'),address=el('#vetAddress'),number=el('#vetNumber');
  const phone=passportPhoneControl(number,tr),mapBox=el('.vet-map'),panel=el('.vet-panel'),handle=el('.vet-panel-handle');
  // A manually saved contact is never placed by name alone.

  const initial=matchClinicContact(contact);
  const saved=initial||(contact&&{name:contact.name,address:contact.address,phone:contact.phone});
  let selected,items=clinics,busy=false,map,focusAfter=opener,active=-1;
  const alive=()=>dialog.open&&current();
  suggestHours.onclick=async()=>{if(!alive()||busy||!selected||selected.hours||!canSuggestHours?.(selected)||!onSuggestHours||closeSuggestion)return;const picked=selected;try{const opened=await onSuggestHours(picked,suggestHours,()=>alive()&&selected===picked,()=>{closeSuggestion=null;});if(opened)closeSuggestion=opened;}catch{if(alive())status.textContent=tr('Návrh sa nepodarilo otvoriť. Skúste znova.','Could not open the suggestion. Try again.');}};
  let dragged=false,dragStart=null,mapWasVisible=true;
  // Search sheet rides above the visual keyboard, not inside the map layout.
  // Read a fresh absolute boundary on each change; never accumulate camera offsets.
  const body=el('.vet-body'),viewport=window.visualViewport;
  let viewportFrame=0;
  function syncSearchViewport(){
    cancelAnimationFrame(viewportFrame);
    viewportFrame=requestAnimationFrame(()=>{
      if(!alive())return;
      const browseMode=form.hidden&&choice.hidden;
      if(!form.hidden&&viewport){
        dialog.style.setProperty('--vet-height',Math.floor(viewport.height)+'px');
        dialog.style.setProperty('--vet-bottom',Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px');
      }
      const bottom=browseMode&&viewport?Math.max(0,body.getBoundingClientRect().bottom-(viewport.offsetTop+viewport.height)):0;
      // Do not resize or pan the map; only move its independent overlay.
      panel.style.setProperty('--vet-keyboard-bottom',Math.round(bottom)+'px');
    });
  }
  viewport?.addEventListener('resize',syncSearchViewport);
  viewport?.addEventListener('scroll',syncSearchViewport);
  window.addEventListener('resize',syncSearchViewport);
  search.addEventListener('focus',syncSearchViewport);
  search.addEventListener('blur',syncSearchViewport);

  const setExpanded=value=>{
    panel.dataset.expanded=String(value);
    handle.setAttribute('aria-expanded',String(value));
    handle.setAttribute('aria-label',value?tr('Zmenšiť výsledky','Collapse results'):tr('Rozbaliť výsledky','Expand results'));
  };
  handle.onpointerdown=event=>{
    if(event.button!==0&&event.pointerType==='mouse')return;
    dragStart=event.clientY;dragged=false;
    try{handle.setPointerCapture(event.pointerId);}catch(_){}
  };
  handle.onpointerup=event=>{
    if(dragStart===null)return;
    const dy=event.clientY-dragStart;dragStart=null;
    if(Math.abs(dy)>22){dragged=true;setExpanded(dy<0);}
  };
  handle.onpointercancel=()=>{dragStart=null;dragged=false;};
  handle.onkeydown=()=>{dragged=false;};
  handle.onclick=()=>{if(dragged){dragged=false;return;}setExpanded(panel.dataset.expanded!=='true');};

  function label(){
    if(!form.hidden)manual.textContent=tr('Späť na vyhľadávanie','Back to search');
    else manual.textContent=items.length?tr('Nenašli ste ambulanciu? Zadať ručne','Clinic missing? Add manually'):tr('Zadať ručne','Add manually');
  }
  function highlight(i){
    results.children[active]?.setAttribute('aria-selected','false');
    active=i;
    const option=results.children[i];
    if(!option){search.removeAttribute('aria-activedescendant');return;}
    option.setAttribute('aria-selected','true');
    search.setAttribute('aria-activedescendant',option.id);
    const row=option.getBoundingClientRect(),list=results.getBoundingClientRect();
    if(row.top<list.top)results.scrollTop+=row.top-list.top;
    if(row.bottom>list.bottom)results.scrollTop+=row.bottom-list.bottom;
  }
  function expand(open){
    open=!!open&&!!normalize(search.value);
    results.hidden=count.hidden=!open;
    setExpanded(open);
    search.setAttribute('aria-expanded',String(open));
    if(!open)highlight(-1);
  }
  function renderWeekly(clinic){renderVetHours(el('.vet-choice-hours-v591'),clinic,tr,()=>alive()&&selected===clinic);}
  function choose(clinic,focus=false){
    selected=clinic;
    const viewing=!!clinic&&clinic===saved;
    choice.hidden=!clinic;renderWeekly(clinic);
    suggestHours.hidden=!(clinic&&!clinic.hours&&canSuggestHours?.(clinic)===true);
    manual.hidden=!!clinic;
    el('.vet-query').hidden=viewing;handle.hidden=!!clinic;
    if(viewing)items=initial?[initial]:[];
    el('.vet-choice .vet-primary').textContent=viewing?tr('Zmeniť veterinára','Change vet'):
      contact?tr('Uložiť','Save'):tr('Pridať ako môjho veterinára','Add as my vet');
    expand(!clinic);
    if(clinic){
      [clinic.name,clinic.address,clinic.phone].forEach((value,i)=>choice.children[i].textContent=value);
      const verification=el('#vetContactVerification');verification.hidden=!clinic.unverified;verification.textContent=clinic.unverified?tr('Kontakt a prevádzku si overte telefonicky. Poloha na mape nie je overená.','Confirm contact and operation by phone. Map location is not verified.'):'';
      if(focus){
        el('.vet-choice .vet-primary').focus({preventScroll:true});
        el('.vet-body').scrollTop=0;
      }
    }
    const previousLinks=mapBox.querySelector('.vet-map-links-v595');previousLinks?.closeChooser?.();previousLinks?.remove();
    const links=makeVetMapLinks(clinic,tr,()=>alive()&&selected===clinic);
    if(links)mapBox.append(links);
    map?.setInteractive(!selected);map?.update(items,selected);syncSearchViewport();
  }
  function filter(){
    const term=normalize(search.value);
    items=clinics.filter((_,i)=>index[i].includes(term));
    highlight(-1);
    results.replaceChildren(...(term?items:[]).map((c,i)=>{
      const b=document.createElement('button'),title=document.createElement('strong'),sub=document.createElement('small');
      b.type='button';b.id='vetOption-'+i;b.tabIndex=-1;
      b.setAttribute('role','option');b.setAttribute('aria-selected','false');
      title.textContent=c.name;sub.textContent=c.address+(c.unverified?' · '+tr('Kontakt na overenie','Contact to verify'):'');
      b.append(title,sub);b.onclick=()=>{if(!busy)choose(c,true);};
      return b;
    }));
    const n=items.length;
    label();
    count.textContent=n+' '+tr(n===1?'výsledok':n>=2&&n<=4?'výsledky':'výsledkov',n===1?'result':'results');
    status.textContent=n?'':tr('Ambulanciu sme nenašli.','No clinics found.');
    results.scrollTop=0;
    choose(null);
  }
  let query;
  function mode(edit){
    if(edit&&form.hidden&&dialog.open){query=search.value;mapWasVisible=!mapBox.hidden;}
    if(edit){mapBox.hidden=true;handle.hidden=true;}else{handle.hidden=false;if(query!==undefined)mapBox.hidden=!mapWasVisible;}
    form.hidden=!edit;browse.hidden=edit;
    if(edit)el('.vet-actions').prepend(manual);
    else panel.append(manual);
    search.type=edit?'text':'search';
    el('label[for=vetSearch]').hidden=!edit;
    el('.vet-query svg').toggleAttribute('hidden',edit);
    if(edit)highlight(-1);
    const attrs={role:'combobox','aria-label':tr('Hľadať ambulanciu alebo obec','Search clinics or towns'),
      'aria-controls':'vetResults','aria-autocomplete':'list','aria-expanded':'false',enterkeyhint:'search'};
    for(const [key,value] of Object.entries(attrs)){
      if(edit)search.removeAttribute(key);else search.setAttribute(key,value);
    }
    for(const field of fields)showError(field,'');
    search.required=edit;
    status.textContent='';
    if(edit){
      const editing=contact&&!initial&&!search.value;
      if(editing)search.value=contact.name;
      address.value=editing?contact.address:'';phone.sync(editing?contact.phone:null);
      search.placeholder=tr('Názov ambulancie','Clinic name');
    }else{
      search.value=query??'';search.placeholder=tr('Ambulancia alebo obec','Clinic or town');
      if(query===undefined){if(saved)choose(saved);else filter();}
      else expand(!selected);
    }
    label();el('.vet-body').scrollTop=0;syncSearchViewport();
  }
  async function submit(data){
    if(busy||!alive()||!data)return;
    busy=true;status.textContent='';
    const saving=form.hidden?choice.querySelector('button'):form.querySelector('[type=submit]');
    saving.dataset.passportSaving='';saving.setAttribute('aria-busy','true');
    const controls=dialog.querySelectorAll('button,input,select');
    controls.forEach(node=>node.disabled=true);
    try{
      focusAfter=await save(data);
      dialog.close();
    }catch{
      if(alive())status.textContent=tr('Kontakt sa nepodarilo uložiť. Skúste znova.','Could not save this contact. Try again.');
    }finally{
      busy=false;delete saving.dataset.passportSaving;saving.removeAttribute('aria-busy');controls.forEach(node=>node.disabled=false);
    }
  }
  search.oninput=()=>{search.setCustomValidity('');if(form.hidden)filter();};
  search.onfocus=search.onclick=()=>{if(form.hidden&&results.hidden)expand(true);};
  search.onkeydown=event=>{
    if(!form.hidden||busy||event.isComposing||event.altKey||event.metaKey||event.ctrlKey)return;
    const key=event.key;
    if(key==='Escape'){
      event.preventDefault();
      if(results.hidden)dialog.close();else expand(false);
    }else if(key==='ArrowDown'||key==='ArrowUp'){
      event.preventDefault();
      if(!normalize(search.value))return;
      expand(true);
      const n=items.length;
      if(n)highlight(key==='ArrowDown'?Math.min(active+1,n-1):active<0?n-1:Math.max(0,active-1));
    }else if(key==='Enter'&&!results.hidden){
      event.preventDefault();
      const match=active>=0?items[active]:normalize(search.value)&&items[0];
      if(match&&!event.repeat)choose(match,true);
    }
  };
  const invalidMessage=field=>field===number?!/^\+[1-9]\d{7,14}$/.test(phone.number())?tr('Zadajte platné telefónne číslo.','Enter a valid phone number.'):'':!field.value.trim()?tr('Vyplňte toto pole.','Please fill in this field.'):'';
  const fields=[search,address,number];
  form.noValidate=true;
  function showError(field,message){
    const error=el('#'+field.id+'Error');
    field.setCustomValidity(message);
    error.hidden=!message;
    error.textContent=message;
    if(message){
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',error.id);
    }else{
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }
  for(const field of fields){
    const error=document.createElement('small');
    error.className='vet-field-error';
    error.id=field.id+'Error';
    error.setAttribute('role','alert');
    (field.closest('.vet-query,.passport-phone-control')||field).after(error);
    field.addEventListener('input',()=>{if(!form.hidden)showError(field,'');});
  }
  number.closest('.passport-phone-control').addEventListener('input',event=>{
    if(event.target!==number)showError(number,'');
  });
  form.onsubmit=event=>{
    event.preventDefault();
    let first;
    for(const field of fields){
      showError(field,invalidMessage(field));
      if(!field.validity.valid)first??=field;
    }
    if(first){
      // WebKit can leave the top of a focused input behind the sheet header.
      first.focus({preventScroll:true});
      const field=first.getBoundingClientRect(),pane=body.getBoundingClientRect();
      if(field.top<pane.top+32||field.bottom+32>pane.bottom){
        body.scrollTop+=field.top-pane.top-(pane.height-field.height)/2;
      }
      return;
    }
    void submit({name:search.value.trim(),address:address.value.trim(),phone:phone.number()});
  };
  manual.onclick=()=>{
    mode(form.hidden);
    el('#bellaVetTitle').focus({preventScroll:true});
    if(form.hidden){if(map)map.resume();else if(!mapBox.hasAttribute('data-map-error'))startMap();}
  };
  el('.vet-choice .vet-primary').onclick=()=>{
    if(saved&&selected===saved){
      search.value='';filter();
      el('#bellaVetTitle').focus({preventScroll:true});
    }else void submit(selected);
  };
  close.onclick=()=>dialog.close();
  dialog.oncancel=event=>{if(busy)event.preventDefault();};
  dialog.onclose=()=>{
    mapBox.querySelector('.vet-map-links-v595')?.closeChooser?.();cancelAnimationFrame(viewportFrame);viewport?.removeEventListener('resize',syncSearchViewport);viewport?.removeEventListener('scroll',syncSearchViewport);window.removeEventListener('resize',syncSearchViewport);
    closeSuggestion?.();closeSuggestion=null;stopMap();document.removeEventListener('visibilitychange',visibility);dialog.remove();
    if(current()){focusAfter?.focus({preventScroll:true});onClose?.();}
  };
  document.body.append(dialog);
  mode(false);
  dialog.showModal();syncSearchViewport();
  // Keep the list and manual form usable while WebGL and the first ranges load.
  let started=false,attempt;
  const retry=el('.vet-map-retry');
  function stopMap(){attempt?.abort();attempt=null;map?.destroy();map=null;started=false;}
  const visibility=()=>{if(document.hidden){stopMap();mapBox.hidden=!form.hidden;delete mapBox.dataset.mapError;retry.hidden=true;}else if(alive()&&form.hidden)void startMap();};
  document.addEventListener('visibilitychange',visibility);
  const failMap=active=>{if(!alive()||active!==attempt||active.signal.aborted)return;started=false;map?.destroy();map=null;mapBox.hidden=!form.hidden;mapBox.dataset.mapError='';retry.hidden=false;};
  retry.onclick=()=>void startMap();
  async function startMap(){
    if(started||!alive()||document.hidden||!form.hidden)return;
    started=true;delete mapBox.dataset.mapError;retry.hidden=true;mapBox.hidden=false;
    const active=attempt=new AbortController();
    try{
      const {mountMap}=await import('./bella-vet-map-v1.js?v='+encodeURIComponent(APP_BUILD));
      if(!alive()||active.signal.aborted||active!==attempt)return;
      if(!form.hidden){started=false;return;}
      const mounted=await mountMap(mapBox,tr,c=>{if(alive()&&!busy)choose(c,true);},active.signal,{canMount:()=>alive()&&form.hidden&&active===attempt,onFailure:()=>failMap(active)});
      if(!alive()||active.signal.aborted||active!==attempt){mounted?.destroy();return;}
      if(!mounted){started=false;return;}
      map=mounted;map.setInteractive(!selected);map.update(items,selected);
    }catch{failMap(active);}
  }
  if(form.hidden)startMap();
}
