// Bella-only appointment editor. A record is a personal reminder, never a clinic booking.
const vetAppointmentClock=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const localMinute=ms=>{const p=Object.fromEntries(vetAppointmentClock.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);};
// The server stores local clinic time. Match PostgreSQL's later valid instant
// for an ambiguous autumn wall time; reject a nonexistent spring wall time.
export function vetAppointmentExpiresAt(record){
  if(record?.status!=='planned'||typeof record.scheduled_on!=='string'||typeof record.scheduled_time!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(record.scheduled_on)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(record.scheduled_time))return null;
  const [y,m,d]=record.scheduled_on.split('-').map(Number),[h,min]=record.scheduled_time.split(':').map(Number),wall=Date.UTC(y,m-1,d,h,min);
  if(!Number.isFinite(wall)||new Date(wall).toISOString().slice(0,10)!==record.scheduled_on)return null;
  const offsets=[wall-86400000,wall,wall+86400000].map(probe=>localMinute(probe)-probe);
  const matches=[...new Set(offsets.map(offset=>wall-offset))].filter(instant=>localMinute(instant)===wall);
  return matches.length?Math.max(...matches)+3600000:null;
}
export function selectVetAppointment(records,nowMs=Date.now()){
  if(!Array.isArray(records)||!Number.isFinite(nowMs))return null;
  return records.map(record=>({record,expires:vetAppointmentExpiresAt(record)})).filter(item=>item.expires!==null&&item.expires>nowMs).sort((a,b)=>a.expires-b.expires)[0]?.record??null;
}
export function mountVetAppointment({root, dogId, request, current, tr, today, onVaccines, onState, decorateReminder, dialogOnly=false, onClose, details=false, now=()=>Date.now()}) {
  const action=verb=>verb+'_passport_vet_appointment_'+(details?'details_v1':'pilot');
  const doc=root.ownerDocument;
  const el=(tag,text,attrs={})=>{const n=doc.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
  const button=(text,fn,attrs={})=>{const b=el('button',text,{type:'button',...attrs});b.onclick=fn;return b;};
  let alive=true,contact=null,state=null,busy=false,op=0,editId=null,editRevision=0,recheck=null,viewEpoch=0,clinicIdentity=null,expiryTimer=null;
  const valid=()=>alive&&root.isConnected&&current();
  const card=el('section',null,{'class':'vet-appointment-card','aria-labelledby':'vetAppointmentTitle'});card.hidden=true;
  const title=el('h4',tr('Najbližší termín u veterinára','Next vet appointment'),{id:'vetAppointmentTitle'});
  const intro=el('div',null,{'class':'vet-appointment-intro'}),introText=el('p',tr('Zapíšte si dátum, čas a dôvod návštevy.','Save the date, time and reason for your visit.'));const introNotify=el('p',null,{'class':'vet-appointment-intro-notify',hidden:''}),bell=doc.createElementNS('http://www.w3.org/2000/svg','svg'),bellUse=doc.createElementNS('http://www.w3.org/2000/svg','use'),introNotifyText=el('span',tr('Termín vám pripomenieme deň vopred o 16:00.','We will remind you the day before at 16:00.'));bell.setAttribute('class','vet-appointment-bell');bell.setAttribute('viewBox','0 0 24 24');bell.setAttribute('aria-hidden','true');bellUse.setAttribute('href','#ci-bell');bell.append(bellUse);introNotify.append(bell,introNotifyText);intro.append(el('h4',tr('Chystáte sa na veterinu?','Planning a vet visit?'),{id:'vetAppointmentIntroTitle'}),introText,introNotify);intro.hidden=true;
  const detail=el('div',null,{'class':'vet-appointment-details'}),feedback=el('p',null,{role:'status','aria-live':'polite'});
  const add=button(tr('Pridať termín','Add appointment'),()=>open(false),{'class':'vet-appointment-primary'});
  const edit=button(tr('Upraviť','Edit'),e=>toggleMenu(e.detail===0),{'class':'vet-appointment-edit','aria-expanded':'false','aria-controls':'vetAppointmentOptions'});
  edit.addEventListener('pointerdown',()=>edit.dataset.pointerFocus='');edit.addEventListener('keydown',()=>delete edit.dataset.pointerFocus);edit.addEventListener('blur',()=>delete edit.dataset.pointerFocus);
  const menu=el('div',null,{id:'vetAppointmentOptions','class':'vet-appointment-menu',hidden:'','data-swipe-ignore':''});
  const change=button(tr('Zmeniť dátum/čas','Change date/time'),()=>{hideMenu(true);open(true);});
  const cancel=button(tr('Zrušiť termín','Cancel appointment'),()=>{hideMenu(true);openCancel();});
  menu.append(change,cancel);doc.body.append(menu);
  const alignMenu=()=>{if(menu.hidden)return;const r=edit.getBoundingClientRect();const height=doc.documentElement.clientHeight;menu.style.top=(r.bottom+3+menu.offsetHeight<=height-8?r.bottom+3:Math.max(8,r.top-menu.offsetHeight-3))+'px';menu.style.left=Math.max(8,Math.min(r.right-menu.offsetWidth,doc.documentElement.clientWidth-menu.offsetWidth-8))+'px';};
  function hideMenu(restore=false){if(menu.hidden)return;menu.hidden=true;edit.setAttribute('aria-expanded','false');if(restore&&valid()&&!edit.hidden)edit.focus({preventScroll:true});}
  function toggleMenu(keyboard){if(!valid()||busy||edit.hidden)return;if(!menu.hidden){hideMenu(true);return;}menu.hidden=false;edit.setAttribute('aria-expanded','true');alignMenu();if(keyboard)change.focus({preventScroll:true});}
  const outside=e=>{if(!menu.hidden&&!menu.contains(e.target)&&!edit.contains(e.target))hideMenu();};
  const key=e=>{if(e.key==='Tab')delete edit.dataset.pointerFocus;if(!menu.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();hideMenu(true);}};
  const moved=()=>{if(menu.hidden)return;const r=edit.getBoundingClientRect();if(r.bottom<=0||r.top>=doc.documentElement.clientHeight)hideMenu();else alignMenu();};doc.addEventListener('pointerdown',outside,true);doc.addEventListener('keydown',key,true);doc.addEventListener('scroll',moved,true);doc.defaultView.addEventListener('resize',moved);
  const update=button(tr('Aktualizovať očkovania','Update vaccinations'),()=>onVaccines(),{'class':'vet-appointment-primary'});update.hidden=true;
  const retry=button(tr('Skúsiť znova','Retry'),()=>void load());retry.hidden=true;
  const actions=el('div',null,{'class':'vet-appointment-actions'});actions.append(add,update,retry);const heading=el('header',null,{'class':'vet-appointment-heading'});heading.append(title,edit);card.append(heading,detail,intro,actions,feedback);
  if(!dialogOnly&&root.id==='passportVet')root.after(card);else root.append(card);
  const dialog=el('dialog',null,{id:'vetAppointmentDialog','aria-labelledby':'vetAppointmentDialogTitle','data-swipe-ignore':''});
  const head=el('header'),modalTitle=el('h2','',{id:'vetAppointmentDialogTitle',tabindex:'-1'});
  const close=button('×',()=>dialog.close(),{'aria-label':tr('Zavrieť','Close'),'class':'vet-appointment-close'});const clinic=el('p',null,{'class':'vet-appointment-clinic'});head.append(modalTitle,clinic,close);
  const form=el('form',null,{'aria-labelledby':modalTitle.id});
  const date=el('input',null,{type:'date',required:'',id:'vetAppointmentDate'}),time=el('input',null,{type:'time',required:'',id:'vetAppointmentTime',step:'60'});
  // Native radio choices preserve one authorized server value; no multi-kind write.
  function choices(id,legend,items){
    const group=el('fieldset',null,{id,'class':'vet-appointment-choices'}),row=el('div',null,{'class':'vet-appointment-choice-row'});
    group.append(el('legend',legend),row);
    const radios=items.map(([value,name])=>{const radio=el('input',null,{type:'radio',name:id,value,id:id+'-'+value});const label=el('label',null,{for:radio.id});label.append(radio,el('span',name));row.append(label);return radio;});
    Object.defineProperties(group,{value:{get:()=>radios.find(r=>r.checked)?.value||'',set:value=>{for(const r of radios)r.checked=r.value===value;}},required:{get:()=>radios.some(r=>r.required),set:value=>{for(const r of radios)r.required=!!value;}}});
    return group;
  }
  const purpose=choices('vetAppointmentPurpose',tr('D\u00f4vod n\u00e1v\u0161tevy','Purpose'),[['vaccination',tr('O\u010dkovanie','Vaccination')],['other',tr('In\u00fd d\u00f4vod','Other reason')]]);purpose.value='vaccination';purpose.required=true;
  const field=(name,input,hint)=>{
    const label=el('label',name,{for:input.id});
    if(!hint){label.append(input);return label;}
    const control=el('span',null,{'class':'vet-appointment-native-control'}),visual=el('span',hint,{'class':'vet-appointment-native-hint','aria-hidden':'true'}),description=el('span',hint,{id:input.id+'Hint','class':'vet-appointment-sr'});
    input.setAttribute('aria-label',name);input.setAttribute('aria-describedby',description.id);control.append(input,visual);label.append(control,description);
    input.syncEmpty=()=>control.toggleAttribute('data-empty',!input.value);
    input.addEventListener('input',input.syncEmpty);input.addEventListener('change',input.syncEmpty);input.syncEmpty();return label;
  };
  const fields=el('div',null,{'class':'vet-appointment-fields'}),reasonFields=el('div',null,{'class':'vet-appointment-fields vet-appointment-reason-fields'});fields.append(field(tr('Dátum','Date'),date,tr('Vyberte dátum','Choose date')),field(tr('Čas','Time'),time,tr('Vyberte čas','Choose time')));reasonFields.append(purpose);
  const reason=el('input',null,{id:'vetAppointmentReason',type:'text',maxlength:'200',autocomplete:'off',spellcheck:'false'});
  const kinds=new Map([['',tr('Vyberte druh','Select a vaccine')],['rabies',tr('Besnota','Rabies')],['infectious',tr('Infekčné ochorenia','Infectious diseases')],['kennel_cough',tr('Kotercový kašeľ','Kennel cough')]]);
  const kind=choices('vetAppointmentKind',tr('Druh o\u010dkovania','Vaccine'),[...kinds].filter(([value])=>value));
  const vaccineField=kind;
  const reasonField=field(tr('Súkromný dôvod (voliteľné, max. 200 znakov)','Private reason (optional, max 200 characters)'),reason);
  if(details){
    reasonFields.append(vaccineField,reasonField);
  }
  function syncPurpose(){
    const vaccination=purpose.value==='vaccination';
    vaccineField.hidden=!vaccination;kind.disabled=!vaccination||step!==2;
    kind.required=details&&vaccination;
    reasonField.hidden=vaccination;reason.disabled=vaccination||step!==2;
    copyNotify();
  }
  const note=el('p',tr('Termín si dohodnite s ambulanciou.','Please arrange the appointment with the clinic.'),{'class':'vet-appointment-note'});
  note.append(doc.createTextNode(' '+tr('Pripomienka je iba pre vás.','This reminder is just for you.')));
  const notify=el('p','',{'class':'vet-appointment-note vet-appointment-notify'});
  const status=el('p',null,{role:'status','aria-live':'polite'});
  let step=1;const stepLabel=el('p',null,{'class':'vet-appointment-step-label','aria-live':'polite'}),progress=el('progress',null,{max:'2',value:'1','aria-label':tr('Krok formulára','Form step')}),stepSummary=el('p',null,{'class':'vet-appointment-step-summary'});
  const saveLabel=tr('Uložiť termín','Save appointment'),cancelLabel=tr('Zrušiť termín','Cancel appointment');
  const save=el('button',saveLabel,{type:'submit','class':'vet-appointment-primary'});
  const confirm=button(cancelLabel,()=>void cancelAppointment(),{'class':'vet-appointment-primary'});confirm.hidden=true;
  const saveDone=tr('Uložené ✓','Saved ✓'),cancelDone=tr('Zrušené ✓','Cancelled ✓');
  // Both labels occupy the same grid cell; preserve natural CTA geometry on success.
  for(const [control,rest,done] of [[save,saveLabel,saveDone],[confirm,cancelLabel,cancelDone]]){
    control.replaceChildren(el('span',rest,{'class':'vet-appointment-rest-v621'}),el('span',done,{'class':'vet-appointment-done-v621','aria-hidden':'true'}));
  }
  function showResultLabel(control,saved){const rest=control.querySelector('.vet-appointment-rest-v621'),done=control.querySelector('.vet-appointment-done-v621');rest.setAttribute('aria-hidden',String(saved));done.setAttribute('aria-hidden',String(!saved));if(saved)control.dataset.saved='';else delete control.dataset.saved;}
  const next=button(tr('Pokračovať','Continue'),()=>advance(),{'class':'vet-appointment-primary vet-appointment-next'}),back=button(tr('Späť','Back'),()=>showStep(1,true),{'class':'vet-appointment-back'});
  const stepActions=el('div',null,{'class':'vet-appointment-step-actions'});stepActions.append(note,next,back,save);
  form.append(stepLabel,progress,fields,stepSummary,reasonFields,notify,stepActions);dialog.append(head,form,confirm,status);doc.body.append(dialog);
  function showStep(value,focus=false){
    step=value;dialog.dataset.appointmentStep=String(value);stepLabel.textContent=tr('Krok '+value+' z 2','Step '+value+' of 2');progress.value=value;
    fields.hidden=value!==1;reasonFields.hidden=stepSummary.hidden=notify.hidden=value!==2;note.hidden=next.hidden=value!==1;save.hidden=back.hidden=value!==2;
    purpose.disabled=value!==2;syncPurpose();
    if(value===2)stepSummary.textContent=format({scheduled_on:date.value,scheduled_time:time.value});
    if(focus)(value===1?modalTitle:purpose.querySelector('input:checked')||purpose.querySelector('input'))?.focus({preventScroll:true});
  }
  function validDateTime(){return date.value>=today()&&date.value<=date.max&&/^\d{2}:\d{2}$/.test(time.value)&&date.checkValidity()&&time.checkValidity();}
  function advance(){if(!valid()||busy||recheck||conflict)return;if(!date.reportValidity()||!time.reportValidity()||!validDateTime())return;showStep(2,true);}
  const say=s=>{feedback.textContent=s;status.textContent=s;};
  const ready=()=>state?.writes_enabled===true&&!!contact&&(state.appointment===null||state.appointment?.status==='cancelled'||vetAppointmentExpiresAt(state.appointment)!==null);
  const record=()=>selectVetAppointment([state?.appointment],now());
  const canEdit=()=>!!record();
  const clearExpiry=()=>{if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}};
  function scheduleExpiry(a){
    clearExpiry();const expires=vetAppointmentExpiresAt(a);
    if(expires===null||!retry.hidden)return;
    const remaining=expires-now();
    if(remaining>0)expiryTimer=setTimeout(()=>{expiryTimer=null;if(valid()&&retry.hidden)render();},Math.min(remaining,2147483647));
  }
  const format=a=>a.scheduled_on.split('-').reverse().map(Number).join('. ')+' '+a.scheduled_time;
  function render(){
    if(!valid())return;card.hidden=dialogOnly||!state||(!contact&&!record());detail.replaceChildren();
    introNotify.hidden=state?.reminders_enabled!==true;const a=record();scheduleExpiry(a);if(a){detail.append(el('strong',format(a)),el('strong',a.purpose==='vaccination'?tr('Očkovanie','Vaccination'):tr('Iná návšteva','Other visit'),{'class':'vet-appointment-purpose-summary'}));if(details&&kinds.has(a.vaccination_type)&&a.vaccination_type)detail.lastChild.textContent+=' – '+kinds.get(a.vaccination_type).toLocaleLowerCase(doc.documentElement.lang||'sk');if(a.scheduled_on<today())detail.append(el('small',tr('Predchádzajúci termín','Previous appointment')));}
    card.classList.toggle('vet-appointment-empty',!a);heading.hidden=!a;detail.hidden=!a;intro.hidden=!!a||!ready();card.setAttribute('aria-labelledby',a?'vetAppointmentTitle':'vetAppointmentIntroTitle');
    if(!dialogOnly&&root.id==='passportVet'){
      if(intro.hidden&&actions.parentElement!==card)intro.after(actions);
      else if(!intro.hidden&&actions.parentElement!==intro)introNotify.before(actions);
    }
    if(!intro.hidden&&!introNotify.hidden)decorateReminder?.(introNotify);else{introNotify.querySelector(":scope > .bellin-cutout-shape")?.remove();delete introNotify.dataset.bellinCutout;delete introNotify.dataset.bellinSide;}
    add.hidden=!ready()||canEdit();edit.hidden=!ready()||!canEdit();cancel.hidden=!state?.writes_enabled||!canEdit();if(edit.hidden)hideMenu();
    update.hidden=!(a?.purpose==='vaccination'&&a.scheduled_on===today());actions.hidden=add.hidden&&update.hidden&&retry.hidden;
    if(a?.scheduled_on===today()&&a.purpose==='vaccination')detail.append(el('small',tr('Po návšteve nezabudnite doplniť nové údaje o očkovaní.','After the visit, remember to update vaccination details.')));
    for(const b of [add,edit,change,cancel,save,confirm,close,retry,next,back])b.disabled=busy;
    if(recheck||conflict)save.disabled=confirm.disabled=next.disabled=true;
    for(const b of [save,confirm])b.setAttribute('aria-busy',String(busy&&!b.hasAttribute('data-saved')));
  }
  function setContact(value,verified=value){contact=value;clinicIdentity=verified;render();}
  function copyNotify(){if(state?.reminders_enabled!==true){notify.textContent=tr('Pripomienky zatiaľ nie sú zapnuté.','Reminders are not enabled yet.');return;}notify.textContent=tr('Termín vám pripomenieme deň vopred o 16:00.','We will remind you the day before at 16:00.')+(purpose.value==='vaccination'?' '+tr('Po očkovaní vám pripomenieme zápis do preukazu psíka.','After vaccination we will remind you to update the dog record.'):'');}
  purpose.onchange=syncPurpose;
  let conflict=false;
  dialog.addEventListener('close',()=>{viewEpoch++;reason.value='';kind.value='';if(conflict&&!dialogOnly)void load();});
  const changed=()=>tr('Termín sa medzitým zmenil. Zatvorte panel a skontrolujte aktuálny termín.','This appointment changed. Close the panel and check the current appointment.');
  function resetFeedback(){conflict=false;status.textContent='';status.classList.remove('vet-appointment-sr');for(const button of [save,confirm])showResultLabel(button,false);}
  function showForm(){form.hidden=false;confirm.hidden=true;resetFeedback();render();}
  function open(editing){if(!valid()||busy||dialog.open||!ready())return;const a=editing?record():null;
    viewEpoch++;editId=a?.appointment_id??crypto.randomUUID();editRevision=state?.appointment?.revision??0;
    dialog.dataset.mode='edit';modalTitle.textContent=editing?tr('Upraviť termín','Edit appointment'):tr('Nový termín','New appointment');clinic.textContent=contact.name==='V-Kit · Furča'?'V-Kit Furča':contact.name;
    date.min=today();const limit=new Date(today()+'T00:00:00Z');limit.setUTCDate(limit.getUTCDate()+366);date.max=limit.toISOString().slice(0,10);date.value=a?.scheduled_on??'';time.value=a?.scheduled_time??'';date.syncEmpty();time.syncEmpty();purpose.value=a?.purpose??'vaccination';kind.value=a?.vaccination_type??'';reason.value=a?.other_reason??'';showStep(1);showForm();dialog.showModal();modalTitle.focus({preventScroll:true});}
  function openCancel(){if(!valid()||busy||dialog.open||!canEdit())return;const a=record();viewEpoch++;editId=a.appointment_id;editRevision=a.revision;dialog.dataset.mode='cancel';modalTitle.textContent=tr('Zrušiť termín?','Cancel appointment?');clinic.textContent=tr('Zruší sa iba vaša pripomienka, nie rezervácia v ambulancii.','Only your reminder is cancelled, not the clinic appointment.')+' '+format(a);form.hidden=true;confirm.hidden=false;resetFeedback();render();dialog.showModal();modalTitle.focus({preventScroll:true});}
  dialog.addEventListener('cancel',e=>{
    if(busy){e.preventDefault();return;}
    if(dialog.dataset.mode==='edit'&&step===2){e.preventDefault();if(!back.disabled)showStep(1,true);}
  });
  if(dialogOnly)dialog.addEventListener('close',()=>onClose?.(state));
  const error=()=>tr('Termín sa nepodarilo uložiť. Skúste znova.','Could not save your appointment. Try again.');
  async function load(){const n=++op;try{const result=await request({action:action('get'),dog_id:dogId});if(!valid()||n!==op)return;if(typeof result.data?.writes_enabled!=='boolean'||(!result.data.appointment&&result.data.appointment!==null))return;state=result.data;onState?.(state,contact);retry.hidden=true;feedback.textContent='';render();}catch{if(valid()&&n===op){clearExpiry();card.hidden=dialogOnly;intro.hidden=true;add.hidden=edit.hidden=cancel.hidden=update.hidden=true;retry.hidden=false;actions.hidden=false;hideMenu();detail.replaceChildren();say(tr('Termín sa nepodarilo načítať.','Could not load appointment.'));}}}
  async function mutate(payload){if(!valid()||busy||conflict||recheck)return;busy=true;const n=++op;resetFeedback();feedback.textContent='';render();let ok=false;
    try{const result=await request({...payload,dog_id:dogId});if(!valid()||n!==op)return;if(typeof result.data?.writes_enabled!=='boolean'||!result.data.appointment)throw Error();state=result.data;onState?.(state,contact);ok=true;feedback.textContent='';const isCancel=payload.action===action('cancel'),cta=isCancel?confirm:save,label=isCancel?cancelDone:saveDone;cta.setAttribute('aria-busy','false');showResultLabel(cta,true);status.classList.add('vet-appointment-sr');status.textContent=label;await new Promise(resolve=>setTimeout(resolve,850));if(!valid()||n!==op)return;dialog.close();}
    catch(err){
      if(valid()&&n===op){
        conflict=details&&['Appointment changed','Termín sa zmenil. Znova otvorte preukaz.'].includes(err.message);
        if(conflict&&dialogOnly){
          // Reload advances op. Restore the close control after it settles.
          await load();
          if(valid()){busy=false;render();save.disabled=true;}
        }
        if(valid())say(conflict?changed():error());
      }
    }finally{busy=false;if(valid()&&n===op){if(ok)resetFeedback();render();if(conflict)save.disabled=confirm.disabled=true;if(ok&&!dialogOnly)(record()?edit:add).focus({preventScroll:true});}}}
  form.onsubmit=e=>{e.preventDefault();if(step===1){advance();return;}if(!validDateTime()){showStep(1,true);date.reportValidity();return;}if(!form.reportValidity())return;void mutate({action:action('save'),appointment_id:editId,expected_revision:editRevision,scheduled_on:date.value,scheduled_time:time.value,purpose:purpose.value,...(details?(purpose.value==='vaccination'?{vaccination_type:kind.value}:{other_reason:reason.value.trim()}):{})});};
  // A body-owned dialog cannot lose its native top layer when Overview moves its cards.
  // Recheck the authorized clinic and expected revision before enabling save after resume.
  const clinicKey=c=>c?JSON.stringify([String(c.name||'').replace(/\s*\u2022\s*/g,' ').trim(),String(c.address||'').trim(),String(c.phone||'').replace(/\s/g,'')]):null;
  function revalidate(){
    if(!dialog.open)return Promise.resolve(false);
    if(!valid()){dialog.close();return Promise.resolve(false);}
    if(busy)return Promise.resolve(false);
    if(recheck)return recheck;
    const expected=clinicKey(clinicIdentity),revision=editRevision,epoch=viewEpoch;save.disabled=confirm.disabled=next.disabled=true;
    const revoke=()=>{state={writes_enabled:false,appointment:null};contact=clinicIdentity=null;onState?.(state,contact);dialog.close();render();};
    recheck=Promise.all([request({action:'get_passport_vet',dog_id:dogId}),request({action:action('get'),dog_id:dogId})]).then(([c,a])=>{
      if(!valid()||!dialog.open||viewEpoch!==epoch)return false;
      if(clinicKey(c.data)!==expected||a.data?.writes_enabled!==true||(!a.data.appointment&&a.data.appointment!==null)){revoke();return false;}
      state=a.data;
      if((state.appointment?.revision??0)!==revision){onState?.(state,contact);dialog.close();return false;}
      return true;
    }).catch(()=>{if(valid()&&dialog.open&&viewEpoch===epoch)revoke();return false;}).finally(()=>{recheck=null;if(valid()&&dialog.open)render();});
    return recheck;
  }
  const resumed=()=>{if(!doc.hidden){if(dialog.open)void revalidate();else if(retry.hidden)render();}};
  doc.addEventListener('visibilitychange',resumed);doc.defaultView.addEventListener('pageshow',resumed);
  async function cancelAppointment(){await mutate({action:action('cancel'),appointment_id:editId,expected_revision:editRevision});}
  return {setContact,revalidate,isOpen:()=>dialog.open,openAdd(){if(valid()&&!canEdit())open(false);return dialog.open;},load,dispose(){alive=false;op++;clearExpiry();hideMenu();menu.remove();doc.removeEventListener('pointerdown',outside,true);doc.removeEventListener('keydown',key,true);doc.removeEventListener('scroll',moved,true);doc.defaultView.removeEventListener('resize',moved);doc.removeEventListener('visibilitychange',resumed);doc.defaultView.removeEventListener('pageshow',resumed);if(dialog.open)dialog.close();dialog.remove();card.remove();}};
}
