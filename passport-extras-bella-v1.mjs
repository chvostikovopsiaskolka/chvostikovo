// Separate fixture-ready module; callers supply the existing authenticated portal RPC.
export function validatePassportExtrasResponse(result) {
  const data=result?.data;
  if(!data||typeof data.writes_enabled!=="boolean"||
     !(data.chip_number===null||typeof data.chip_number==="string"&&/^[0-9]{15}$/.test(data.chip_number))||
     !Array.isArray(data.prevention))throw Error("Invalid pilot response");
  return data;
}
export function mountPassportExtras({ root, dogId, request, isCurrent, scan, chipRoot = root, inlineChip = false, decoratePrevention, onAvailable = () => {}, onUnavailable = () => {}, locale = "sk", initialResponse = null }) {
  const en = locale === "en";
  const l = (sk, english) => en ? english : sk;
  const dateLabel=value=>{const parts=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value??"");return parts?`${Number(parts[3])}. ${Number(parts[2])}. ${parts[1]}`:"-";};
  let alive = true, operation = 0, pending = false, snapshot;
  const valid = () => alive && root.isConnected && isCurrent(dogId);
  const el = (tag, text, attrs = {}) => {
    const node = root.ownerDocument.createElement(tag);
    if (text) node.textContent = text;
    Object.entries(attrs).forEach(([key,value]) => node.setAttribute(key,value));
    return node;
  };
  const button = (text, fn) => {
    const b = el("button",text,{type:"button"});
    b.addEventListener("click",fn); return b;
  };
  const textBox = (label, field) => {
    const node=el("label",label); node.append(field); return node;
  };
  const fieldset=el("fieldset",null,{"data-passport-prevention-extras":""});
  const chipSet=el("fieldset",null,{"data-passport-chip-extras":""});
  fieldset.hidden=chipSet.hidden=true;
  const error=l("Údaje sa nepodarilo načítať alebo uložiť. Skúste znova.","Could not load or save. Try again.");
  const notice=el("p","",{role:"status","aria-live":"polite"});
  const chipNotice=el("p","",{role:"status","aria-live":"polite"});
  const chip=el("input",null,{id:"passportChipNumberV1",inputmode:"numeric",pattern:"[0-9]{15}",maxlength:"15",autocomplete:"off",
    ...(inlineChip?{form:"passportChipStandaloneV1",placeholder:l("Zadajte alebo odfoťte číslo","Enter or photograph the number")}: {})});
  const camera=el("input",null,{type:"file",accept:"image/*",...(inlineChip?{form:"passportChipStandaloneV1"}:{capture:"environment"}),id:"passportChipStickerFile"});
  const scanLabel=inlineChip?l("Odfotiť alebo vybrať obrázok","Photograph or choose an image"):l("Odfotiť nálepku","Photograph sticker");
  const saveLabel=l("Uložiť číslo čipu","Save chip number");
  const scanButton=typeof scan==="function"?el("label",inlineChip?"":scanLabel,{for:camera.id,class:"passport-chip-scan-trigger","aria-label":scanLabel}):null;
  const save=button(inlineChip?l("Uložiť","Save"):saveLabel,()=>{
    if(!/^[0-9]{15}$/.test(chip.value)){chipNotice.textContent=l("Zadajte presne 15 číslic.","Enter exactly 15 digits.");return;}
    run("save_passport_chip_pilot",{chip_number:chip.value},l("Číslo čipu uložené.","Chip number saved."));
  });
  const list=el("ul");
  if(inlineChip){
    chipSet.dataset.passportChipInline="";
    const summary=el("div",null,{"data-chip-summary":""});
    const feedback=el("small","",{role:"status"});
    let reset;
    const copy=button("",async()=>{
      const saved=snapshot?.chip_number;
      if(!valid()||!/^\d{15}$/.test(saved??""))return;
      let status;
      try{
        await root.ownerDocument.defaultView.navigator.clipboard.writeText(saved);
        status=l("Skopírované","Copied");
      }catch{status=l("Vyberte a skopírujte číslo ručne.","Select and copy the number manually.");}
      if(!valid()||snapshot?.chip_number!==saved)return;
      clearTimeout(reset);feedback.textContent=status;
      reset=setTimeout(()=>{feedback.textContent="";},2200);
    });
    copy.hidden=true;
    copy.setAttribute("aria-label",l("Kopírovať číslo čipu","Copy microchip number"));
    copy.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/></svg>';
    summary.append(el("strong",l("Číslo čipu","Microchip number")),el("span","—"),copy,feedback);
    chipRoot.append(summary);
    chipRoot.addEventListener("passport-edit-end",()=>{
      operation++;chip.value=snapshot?.chip_number??"";camera.value="";chipNotice.textContent="";showChipAction();
    });
    chip.setAttribute("aria-label",l("Číslo čipu","Microchip number"));
    camera.setAttribute("aria-label",scanLabel);
    save.setAttribute("aria-label",saveLabel);
    if(scanButton){
      const icon=root.ownerDocument.createElementNS("http://www.w3.org/2000/svg","svg");
      icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");
      icon.innerHTML='<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.3"/>';
      scanButton.append(icon);
    }
    chip.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();if(!save.hidden&&!save.disabled)save.click();}});
  }
  function showChipAction(){
    if(!inlineChip)return;
    const edited=!!chip.value&&chip.value!==(snapshot?.chip_number??"");
    save.hidden=!edited||snapshot?.writes_enabled!==true;
    if(scanButton)scanButton.hidden=!save.hidden;
  }
  const choose=(options)=>{const s=el("select");for(const [id,title] of options)s.append(el("option",title,{value:id}));return s;};
  const kinds={deworming:l("Odčervenie","Deworming"),external_parasites:l("Vonkajšie parazity","External parasites")};
  const states={done:l("Vykonané","Completed"),planned:l("Plánované","Planned")};
  const kind=choose(Object.entries(kinds)), state=choose(Object.entries(states)), date=el("input",null,{type:"date",min:"1900-01-01",max:"2199-12-31"});
  let entry=null;
  const cardMode=typeof decoratePrevention==="function", cards=[];
  const rail=cardMode?el("div",null,{class:"bellin-vaccine-carousel",role:"region","aria-label":l("Prevencia","Prevention")}):null;
  const title=cardMode?el("h4",l("Prevencia","Prevention")):null;
  const editorTitle=el("legend",l("Prevencia","Prevention"));
  const dialog=cardMode?el("dialog",null,{id:"passportPreventionDialog","aria-labelledby":"passportPreventionTitle"}):null;
  const dialogTitle=dialog?el("h2","",{id:"passportPreventionTitle",tabindex:"-1",autofocus:""}):null;
  if(dialog){
    const header=el("header");
    const dismiss=button("",()=>dialog.close());
    dismiss.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 4.5l9 9m0-9-9 9"/></svg>';
    dismiss.setAttribute("aria-label",l("Zavrieť","Close"));
    header.append(dialogTitle,dismiss);dialog.append(header,fieldset);
    dialog.addEventListener("close",()=>{for(const c of cards)c.action.setAttribute("aria-expanded","false");});
  }
  const typeLabel=textBox(l("Typ","Type"),kind);
  function history(){
    const items=(snapshot?.prevention??[]).filter(row=>!cardMode||row.kind===kind.value);
    list.replaceChildren(...items.map(row=>{
      const li=el("li",`${kinds[row.kind]} · ${dateLabel(row.treatment_on)} · ${states[row.status]}`);
      if(snapshot.writes_enabled)li.append(button(l("Upraviť","Edit"),()=>{if(pending)return;entry=row.entry_id;kind.value=row.kind;state.value=row.status;date.value=row.treatment_on;date.focus();}));
      return li;
    }));
  }
  if(cardMode){
    root.dataset.passportPreventionCards="";
    typeLabel.hidden=true;fieldset.id="passportPreventionEditorV570";list.tabIndex=-1;
    for(const [id,title] of Object.entries(kinds)){
      const card=el("article",null,{class:"passport-vaccine care-card","data-status":"missing"});
      const head=el("div",null,{class:"passport-vaccine-head"});head.append(el("strong",title));
      const status=el("div",null,{class:"care-remaining"});
      const details=el("div",null,{class:"passport-validity"});
      const action=button(l("Doplniť údaje","Add details"),()=>{
        if(!valid()||pending)return;
        if(dialog.open)return;
        entry=null;kind.value=id;state.value="done";date.value="";notice.textContent="";
        dialogTitle.textContent=title;history();fieldset.hidden=false;dialog.showModal();
        for(const c of cards)c.action.setAttribute("aria-expanded",String(c.id===id));
        dialogTitle.focus({preventScroll:true});
      });
      action.className="passport-vaccine-cta";
      action.setAttribute("data-prevention-edit",id);
      action.setAttribute("aria-expanded","false");action.setAttribute("aria-haspopup","dialog");action.setAttribute("aria-controls",dialog.id);
      card.append(head,status,details,el("div",null,{class:"passport-progress"}),action);
      rail.append(card);cards.push({id,title,card,status,details,action});
    }
  }

  const add=button(l("Uložiť záznam","Save record"),async()=>{
    if(!date.value){notice.textContent=l("Zadajte dátum ošetrenia.","Enter the treatment date.");return;}
    entry ||= crypto.randomUUID(); // preserve on failed response for idempotent retry
    if(await run("save_passport_prevention_pilot",{entry_id:entry,kind:kind.value,status:state.value,treatment_on:date.value,remind_on:null},l("Záznam uložený.","Record saved."))){date.value="";entry=null;if(dialog?.open)dialog.close();}
  });
  const controls=[chip,camera,save,kind,state,date,add];
  function draw(data,{renderChip=true}={}){
    snapshot=data;
    if(!cardMode)fieldset.hidden=false;
    chipSet.hidden=false;
    onAvailable();
    if(renderChip)chip.value=data.chip_number??"";
    const summary=chipRoot.querySelector("[data-chip-summary] span");
    if(summary){
      summary.textContent=data.chip_number??"—";
      summary.nextElementSibling.hidden=!data.chip_number;
      summary.parentElement.querySelector("small").textContent="";
    }
    showChipAction();
    history();
    for(const c of cards){
      const today=data.prevention.filter(row=>row.kind===c.id)
        .reduce((latest,row)=>!latest||row.treatment_on>latest.treatment_on?row:latest,null);
      const copy=today?(data.writes_enabled?l("Zobraziť a upraviť","View and edit"):l("Zobraziť záznamy","View records")):l("Doplniť údaje","Add details");
      c.status.textContent=today?states[today.status]:l("Zatiaľ bez záznamu","No entry yet");
      c.details.replaceChildren(el("span",l("Dátum ošetrenia","Treatment date")),el("b",dateLabel(today?.treatment_on)));
      c.action.textContent=copy;c.action.setAttribute("aria-label",copy+" · "+c.title);
      const tone=today?.status==="done"?"valid":today?.status==="planned"?"pending":"missing";
      c.card.dataset.status=tone;decoratePrevention(c.card,tone);
    }
  }
  function toggle(){
    for(const c of controls)c.disabled=pending||snapshot?.writes_enabled!==true;
    for(const c of cards)c.action.disabled=pending||!(snapshot?.writes_enabled||snapshot?.prevention.some(row=>row.kind===c.id));
  }
  async function run(action,args={},done=""){
    if(!valid()||pending)return false;
    const statusNode=action==="save_passport_chip_pilot"?chipNotice:notice;
    pending=true; operation++; toggle(); statusNode.textContent="";
    try {
      const result=await request({action,dog_id:dogId,...args});
      if(!valid())return false;
      const data=validatePassportExtrasResponse(result);
      draw(data,{renderChip:action!=="save_passport_prevention_pilot"}); statusNode.textContent=done; return true;
    } catch { if(valid()){if(snapshot)statusNode.textContent=error;else onUnavailable();} return false; }
    finally { pending=false;if(valid())toggle(); }
  }
  chip.addEventListener("input",()=>{operation++;showChipAction();});
  camera.addEventListener("change",async()=>{
    const file=camera.files?.[0]; camera.value="";
    if(!file||!valid()||pending||!snapshot?.writes_enabled)return;
    const generation=++operation, original=chip.value;
    chipNotice.textContent=l("Čítam nálepku…","Reading sticker…");
    try {
      const candidate=await scan(file);
      if(!valid()||generation!==operation||chip.value!==original)return;
      if(!/^[0-9]{15}$/.test(candidate??""))throw Error("No unique chip");
      if(original && original!==candidate && !root.ownerDocument.defaultView.confirm(l("Nahradiť číslo vo formulári?","Replace the number in this field?"))){chipNotice.textContent="";return;}
      chip.value=candidate;showChipAction();
      chipNotice.textContent=l("Porovnajte číslo s nálepkou a potvrďte uloženie.","Compare the number with the sticker, then confirm save.");
    } catch { if(valid()&&generation===operation)chipNotice.textContent=l("Skúste ostrejšiu fotku alebo zadajte číslo ručne.","Try a clearer photo, or enter the number manually."); }
  });
  if(inlineChip){
    const row=el("div",null,{"data-passport-chip-row":""});
    const legend=el("legend",l("Číslo čipu","Microchip number"));
    row.append(chip);
    if(scanButton)row.append(scanButton,camera);
    row.append(save);chipSet.append(legend,row,chipNotice);showChipAction();
  }else{
    chipSet.append(el("legend",l("Čip","Microchip")),textBox(l("Číslo čipu","Microchip number"),chip),save,chipNotice);
    if(scanButton)chipSet.insertBefore(scanButton,save),chipSet.append(camera);
  }
  if(!dialog)fieldset.append(editorTitle);
  fieldset.append(list,typeLabel,textBox(l("Stav","Status"),state),textBox(l("Dátum","Date"),date),add,notice);
  if(rail)root.append(title,rail);
  chipRoot.append(chipSet);root.append(dialog||fieldset);
  if(initialResponse&&valid()){try{draw(validatePassportExtrasResponse(initialResponse));}catch{void run("get_passport_extras_pilot");}}
  else void run("get_passport_extras_pilot");
  toggle();
  return ()=>{alive=false;operation++;(dialog||fieldset).remove();chipSet.remove();title?.remove();rail?.remove();if(cardMode)delete root.dataset.passportPreventionCards;};
}
