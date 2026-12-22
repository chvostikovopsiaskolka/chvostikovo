import clinics from './bella-vet-catalogue-v1.js';

const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const index=clinics.map(c=>normalize([c.name,c.alias,c.address].join(' ')));

export function openVet({contact,tr,passportPhoneControl,current,save}){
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
      <label for="vetSearch">${tr('Názov ambulancie','Clinic name')}</label>
      <input id="vetSearch" maxlength="150" type="search" autocomplete="off" placeholder="${tr('Hľadať ambulanciu alebo obec','Search clinics or towns')}">
      <form hidden>
        <label for="vetAddress">${tr('Adresa ambulancie','Clinic address')}</label>
        <input id="vetAddress" required maxlength="300" autocomplete="off" placeholder="${tr('Ulica, číslo a mesto','Street, number and town')}">
        <label for="vetNumber">${tr('Telefón na recepciu','Reception phone')}</label>
        <input id="vetNumber" type="tel" required maxlength="30">
        <small>${tr('Kontakt sa uloží iba do preukazu psíka.','This contact is saved only in the dog record.')}</small>
        <button type="submit" class="vet-primary">${tr('Uložiť veterinára','Save vet')}</button>
      </form>
      <div class="vet-browse">
        <div class="vet-map" data-swipe-ignore hidden>
          <div class="vet-canvas"></div>
          <span class="vet-credit">© Protomaps · © OpenStreetMap contributors</span>
        </div>
        <section class="vet-choice" hidden>
          <strong></strong><span></span><span></span>
          <button type="button" class="vet-primary">${tr('Pridať ako môjho veterinára','Add as my vet')}</button>
        </section>
        <div class="vet-results" role="group" aria-label="${tr('Ambulancie','Clinics')}"></div>
      </div>
      <div role="status"></div>
      <button type="button" class="vet-manual"></button>
    </div>`;
  const el=sel=>dialog.querySelector(sel);
  const close=el('#bellaVetClose'),search=el('#vetSearch'),manual=el('.vet-manual');
  const results=el('.vet-results'),choice=el('.vet-choice'),browse=el('.vet-browse');
  const status=el('[role=status]'),form=el('form'),address=el('#vetAddress'),number=el('#vetNumber');
  const phone=passportPhoneControl(number,tr),mapBox=el('.vet-map');
  const initial=clinics.find(c=>c.name===contact?.name&&c.address===contact.address&&c.phone===contact.phone);
  let selected=initial,items=clinics,busy=false,map,focusAfter;
  const alive=()=>dialog.open&&current();
  const controller=new AbortController();
  const label=()=>manual.textContent=form.hidden
    ?tr('Nenašli ste ambulanciu? Zadať ručne','Clinic missing? Add manually')
    :tr('Späť na vyhľadávanie','Back to search');
  function choose(clinic,focus=false){
    selected=clinic;
    choice.hidden=!clinic;
    results.hidden=!!clinic&&items.length===1;
    if(clinic){
      [clinic.name,clinic.address,clinic.phone].forEach((value,i)=>choice.children[i].textContent=value);
      if(focus){
        el('.vet-choice button').focus({preventScroll:true});
        el('.vet-body').scrollTop=0;
      }
    }
    map?.update(items,selected);
  }
  function filter(){
    const term=normalize(search.value);
    items=clinics.filter((_,i)=>index[i].includes(term));
    results.replaceChildren(...items.map(c=>{
      const b=document.createElement('button'),title=document.createElement('strong'),sub=document.createElement('small');
      b.type='button';title.textContent=c.name;sub.textContent=c.address;
      b.append(title,sub);b.onclick=()=>{if(!busy)choose(c,true);};
      return b;
    }));
    status.textContent=items.length?'':tr('Ambulanciu sme nenašli.','No clinics found.');
    results.scrollTop=0;
    choose(null);
  }
  function mode(edit){
    form.hidden=!edit;browse.hidden=edit;
    search.type=edit?'text':'search';
    search.setCustomValidity('');address.setCustomValidity('');
    search.required=edit;
    status.textContent='';
    if(edit){
      const editing=contact&&!initial&&!search.value;
      if(editing)search.value=contact.name;
      address.value=editing?contact.address:'';phone.sync(editing?contact.phone:null);
      search.placeholder=tr('Názov ambulancie','Clinic name');
    }else{
      search.value='';search.placeholder=tr('Hľadať ambulanciu alebo obec','Search clinics or towns');
      filter();if(initial)choose(initial);
    }
    label();el('.vet-body').scrollTop=0;
  }
  async function submit(data){
    if(busy||!alive()||!data)return;
    busy=true;status.textContent='';
    const controls=dialog.querySelectorAll('button,input,select');
    controls.forEach(node=>node.disabled=true);
    try{
      focusAfter=await save(data);
      dialog.close();
    }catch{
      if(alive())status.textContent=tr('Kontakt sa nepodarilo uložiť. Skúste znova.','Could not save this contact. Try again.');
    }finally{
      busy=false;controls.forEach(node=>node.disabled=false);
    }
  }
  search.oninput=()=>{search.setCustomValidity('');if(form.hidden)filter();};
  address.oninput=()=>address.setCustomValidity('');
  form.onsubmit=event=>{
    event.preventDefault();
    const tel=phone.number();
    for(const field of [search,address]){
      field.setCustomValidity(field.value.trim()?'':tr('Vyplňte toto pole.','Please fill in this field.'));
      if(!field.reportValidity())return;
    }
    number.setCustomValidity(/^\+[1-9]\d{7,14}$/.test(tel)?'':tr('Zadajte platné telefónne číslo.','Enter a valid phone number.'));
    if(form.reportValidity())void submit({name:search.value.trim(),address:address.value.trim(),phone:tel});
  };
  manual.onclick=()=>{mode(form.hidden);search.focus();if(form.hidden)startMap();};
  el('.vet-choice button').onclick=()=>submit(selected);
  close.onclick=()=>dialog.close();
  dialog.oncancel=event=>{if(busy)event.preventDefault();};
  dialog.onclose=()=>{
    controller.abort();map?.destroy();dialog.remove();
    if(current())focusAfter?.focus({preventScroll:true});
  };
  document.body.append(dialog);
  mode(!!contact&&!initial);
  dialog.showModal();
  // Keep the list and manual form usable while WebGL and the first ranges load.
  let started=false;
  async function startMap(){
    if(started)return;
    started=true;
    try{
      const {mountMap}=await import('./bella-vet-map-v1.js');
      if(!alive())return;
      map=await mountMap(mapBox,tr,c=>{if(alive()&&!busy)choose(c,true);},controller.signal);
      if(alive())map?.update(items,selected);
      else map?.destroy();
    }catch{mapBox.hidden=true;}
  }
  if(form.hidden)startMap();
}
