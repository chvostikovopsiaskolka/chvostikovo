// Separate fixture-ready module; callers supply the existing authenticated portal RPC.
export function mountPassportExtras({ root, dogId, request, isCurrent, scan, chipRoot = root, onAvailable = () => {}, locale = "sk" }) {
  const en = locale === "en";
  const l = (sk, english) => en ? english : sk;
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
  const chip=el("input",null,{inputmode:"numeric",pattern:"[0-9]{15}",maxlength:"15",autocomplete:"off"});
  const camera=el("input",null,{type:"file",accept:"image/*",capture:"environment",id:"passportChipStickerFile"});
  const scanLabel=l("Odfotiť nálepku","Photograph sticker");
  const saveLabel=l("Uložiť číslo čipu","Save chip number");
  const scanButton=typeof scan==="function"?el("label",scanLabel,{for:camera.id,class:"passport-chip-scan-trigger"}):null;
  const save=button(saveLabel,()=>{
    if(!/^[0-9]{15}$/.test(chip.value)){chipNotice.textContent=l("Zadajte presne 15 číslic.","Enter exactly 15 digits.");return;}
    run("save_passport_chip_pilot",{chip_number:chip.value},l("Číslo čipu uložené.","Chip number saved."));
  });
  const list=el("ul");
  const choose=(options)=>{const s=el("select");for(const [id,title] of options)s.append(el("option",title,{value:id}));return s;};
  const kinds={deworming:l("Odčervenie","Deworming"),external_parasites:l("Vonkajšie parazity","External parasites")};
  const states={done:l("Vykonané","Completed"),planned:l("Plánované","Planned")};
  const kind=choose(Object.entries(kinds)), state=choose(Object.entries(states)), date=el("input",null,{type:"date",min:"1900-01-01",max:"2199-12-31"});
  let entry=null;
  const add=button(l("Uložiť záznam","Save record"),async()=>{
    if(!date.value){notice.textContent=l("Zadajte dátum ošetrenia.","Enter the treatment date.");return;}
    entry ||= crypto.randomUUID(); // preserve on failed response for idempotent retry
    if(await run("save_passport_prevention_pilot",{entry_id:entry,kind:kind.value,status:state.value,treatment_on:date.value,remind_on:null},l("Záznam uložený.","Record saved."))){date.value="";entry=null;}
  });
  const controls=[chip,camera,save,kind,state,date,add];
  function draw(data,{renderChip=true}={}){
    snapshot=data;
    fieldset.hidden=chipSet.hidden=false;
    onAvailable();
    if(renderChip)chip.value=data.chip_number??"";
    list.replaceChildren(...data.prevention.map(row=>{
      const li=el("li",`${kinds[row.kind]} · ${row.treatment_on} · ${states[row.status]}`);
      if(data.writes_enabled)li.append(button(l("Upraviť","Edit"),()=>{if(pending)return;entry=row.entry_id;kind.value=row.kind;state.value=row.status;date.value=row.treatment_on;date.focus();}));
      return li;
    }));
  }
  function toggle(){for(const c of controls)c.disabled=pending||snapshot?.writes_enabled!==true;}
  async function run(action,args={},done=""){
    if(!valid()||pending)return false;
    const statusNode=action==="save_passport_chip_pilot"?chipNotice:notice;
    pending=true; operation++; toggle(); statusNode.textContent="";
    try {
      const result=await request({action,dog_id:dogId,...args});
      if(!valid())return false;
      const data=result?.data;
      if(!data||typeof data.writes_enabled!=="boolean"||
         !(data.chip_number===null||typeof data.chip_number==="string"&&/^[0-9]{15}$/.test(data.chip_number))||
         !Array.isArray(data.prevention))throw Error("Invalid pilot response");
      draw(data,{renderChip:action!=="save_passport_prevention_pilot"}); statusNode.textContent=done; return true;
    } catch { if(valid()&&snapshot)statusNode.textContent=error; return false; }
    finally { pending=false;if(valid())toggle(); }
  }
  chip.addEventListener("input",()=>{operation++;});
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
      chip.value=candidate;
      chipNotice.textContent=l("Porovnajte číslo s nálepkou a potvrďte uloženie.","Compare the number with the sticker, then confirm save.");
    } catch { if(valid()&&generation===operation)chipNotice.textContent=l("Skúste ostrejšiu fotku alebo zadajte číslo ručne.","Try a clearer photo, or enter the number manually."); }
  });
  chipSet.append(el("legend",l("Čip","Microchip")),textBox(l("Číslo čipu","Microchip number"),chip),save,chipNotice);
  if(scanButton)chipSet.insertBefore(scanButton,save),chipSet.append(camera);
  fieldset.append(el("legend",l("Prevencia","Prevention")),list,textBox(l("Typ","Type"),kind),textBox(l("Stav","Status"),state),textBox(l("Dátum","Date"),date),add,notice);
  chipRoot.append(chipSet);root.append(fieldset);toggle();void run("get_passport_extras_pilot");
  return ()=>{alive=false;operation++;fieldset.remove();chipSet.remove();};
}
