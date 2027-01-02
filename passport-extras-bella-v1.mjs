// Separate fixture-ready module; callers supply the existing authenticated portal RPC.
export function validatePassportExtrasResponse(result) {
  const data=result?.data;
  if(!data||typeof data.writes_enabled!=="boolean"||
     !(data.chip_number===null||typeof data.chip_number==="string"&&/^[0-9]{15}$/.test(data.chip_number))||
     !Array.isArray(data.prevention))throw Error("Invalid pilot response");
  return data;
}
export async function openPassportCamera(options){
  const {root,valid,onExit,onAccept,scan,register,l,vaccine=false,prevention=false,onUnavailable}=options;
  if(!valid()||document.hidden)return;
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
  const fullPage=vaccine&&!prevention;
  let disposed=false;
    const panel=el("dialog",null,{"data-passport-chip-review":"","aria-modal":"true","aria-labelledby":"passportChipReviewTitle","data-swipe-ignore":""});
    const header=el("header"),title=el("h2",prevention?l("Odfotiť záznam","Photograph record"):vaccine?l("Odfotiť očkovanie","Photograph vaccination"):l("Naskenujte číslo čipu","Scan the microchip number"),{id:"passportChipReviewTitle",tabindex:"-1"});
    const close=button("×",()=>leave(false));close.setAttribute("aria-label",l("Zavrieť skenovanie","Close scan"));
    const frame=el("section",null,{"data-chip-review-image":""}),video=el("video",null,{playsinline:"",muted:"","aria-hidden":"true"});
    video.muted=true;
    const target=el("div",null,{"data-chip-target":"","aria-hidden":"true"});
    const status=el("p",l("Zapínam kameru…","Starting camera…"),{role:"status"});
    const result=el("div",null,{"data-chip-recognized":""}),number=el("strong");
    result.append(el("small",l("Rozpoznané číslo","Recognized number")),number);
    let stream,track,candidate,watch,timer,light=false;
    const active=()=>!disposed&&panel.open&&valid()&&!document.hidden;
    function stop(){
      clearTimeout(timer);
      stream?.getTracks().forEach(t=>t.stop());
      if(!vaccine){panel.removeAttribute("data-chip-camera-ready");video.hidden=true;target.hidden=true;}
      video.srcObject=null;stream=track=null;torch.hidden=true;light=false;
    }
    function leave(manual){
      if(disposed)return;
      const restore=active();
      panel.disposeCamera();panel.close();panel.remove();register(null);
      if(restore)onExit(manual);
    }
    const torch=button(l("Svetlo","Light"),async()=>{
      if(!active()||!track)return;
      try{await track.applyConstraints({advanced:[{torch:!light}]});light=!light;torch.setAttribute("aria-pressed",String(light));}
      catch{torch.hidden=true;}
    });
    torch.hidden=true;torch.setAttribute("aria-pressed","false");
    torch.setAttribute("aria-label",torch.textContent);
    torch.innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14 2 4 14h7l-1 8 10-12h-7z"/></svg>';
    const capture=button(fullPage?l("Odfotiť stranu","Capture page"):vaccine?l("Odfotiť riadok","Capture row"):l("Naskenovať údaje","Scan details"),readFrame);
    const retry=button(l("Skenovať znova","Scan again"),()=>{leave(false);void openPassportCamera(options);});
    const accept=button(fullPage?l("Použiť fotku","Use photo"):vaccine?l("Použiť výrez","Use crop"):l("Použiť číslo","Use number"),()=>{
      if(!active()||!(vaccine?candidate instanceof File:/^\d{15}$/.test(candidate||"")))return;
      const value=candidate;leave(false);onAccept(value);
    });
    const manual=button(l("Zadať číslo ručne","Enter number manually"),()=>leave(true));
    const actions=el("div",null,{"data-chip-review-actions":""});
    result.hidden=capture.hidden=retry.hidden=accept.hidden=true;
    header.append(title,close);frame.append(video,target,torch);
    if(!vaccine){manual.dataset.chipManualAction="";capture.dataset.chipCaptureAction="";retry.dataset.chipRetryAction="";accept.dataset.chipAcceptAction="";actions.append(manual);}
    actions.append(capture,retry,accept);
    const controls=el("div",null,{"data-chip-review-controls":""});
    controls.append(status,result,actions);
    panel.append(header,frame,controls);
    function fail(copy){
      if(!active())return leave(false);
      stop();capture.hidden=true;retry.hidden=false;panel.dataset.error="";
      status.textContent=copy;
    }
    async function readFrame(){
      if(!active()||!track||capture.disabled||!video.videoWidth)return;
      capture.disabled=true;capture.hidden=true;
      status.textContent=fullPage?l("Pripravujem fotku…","Preparing photo…"):vaccine?l("Pripravujem výrez…","Preparing crop…"):l("Rozpoznávam číslo…","Reading number…");
      const canvas=document.createElement("canvas");
      try{
        // The vaccine preview contains the entire camera frame. Only chip and
        // treatment guides map a centered crop through object-fit:cover.
        let w=video.videoWidth,h=video.videoHeight;
        if(!w||!h)throw Error();
        if(!fullPage){
          const v=video.getBoundingClientRect(),r=target.getBoundingClientRect();
          const scale=Math.max(v.width/w,v.height/h);
          w=r.width/scale;h=r.height/scale;
        }
        const ratio=Math.min(1,1800/Math.max(w,h));
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        canvas.getContext("2d").drawImage(video,(video.videoWidth-w)/2,(video.videoHeight-h)/2,w,h,0,0,canvas.width,canvas.height);
        stop();
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,vaccine?"image/jpeg":"image/png",.92));
        if(!active())return leave(false);
        if(!blob)throw Error();
        if(vaccine){
        candidate=new File([blob],"vaccination.jpg",{type:"image/jpeg"});
        const image=el("img",null,{alt:prevention?l("Výrez záznamu","Treatment record crop"):l("Strana očkovacieho preukazu","Vaccination record page")});
        image.src=await new Promise((resolve,reject)=>{
          const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
        });
        if(!active())return leave(false);
        panel.disposePreview=()=>image.removeAttribute("src");
        await image.decode();if(!active())return leave(false);
        frame.replaceChildren(image);retry.hidden=accept.hidden=false;
        status.textContent=prevention?l("Skontrolujte nálepku alebo dátum.","Check the sticker or date."):l("Skontrolujte dátumy, nálepku a podpis.","Check dates, sticker and signature.");
        return;
      }
      candidate=await scan(blob);
        if(!active())return leave(false);
        if(!/^[0-9]{15}$/.test(candidate||""))throw Error();
        number.textContent=candidate.replace(/(\d{3})(?=\d)/g,"$1 ");
        result.hidden=retry.hidden=accept.hidden=false;
        status.textContent=l("Skontrolujte číslo podľa nálepky.","Check the number against the sticker.");
      }catch{fail(fullPage?l("Fotku sa nepodarilo spracovať. Skúste znova.","Photo processing failed. Try again."):vaccine?l("Výrez sa nepodaril. Skúste znova.","Could not crop. Try again."):l("Číslo je nečitateľné. Skúste lepšie svetlo alebo ho zadajte ručne.","Cannot read the number. Try better lighting or enter it manually."));}
      finally{canvas.width=canvas.height=0;}
    }
    const check=()=>{if(!active())leave(false);};
    const hide=()=>leave(false);
    panel.disposeCamera=()=>{
      disposed=true;candidate=null;panel.disposePreview?.();clearInterval(watch);stop();document.removeEventListener("visibilitychange",check);window.removeEventListener("pagehide",hide);
    };
    panel.addEventListener("cancel",event=>{event.preventDefault();event.stopPropagation();leave(false);});
    panel.addEventListener("close",hide,{once:true});
    panel.toggleAttribute("data-vaccine-camera",vaccine);panel.toggleAttribute("data-full-page",fullPage);register(panel);root.append(panel);panel.showModal();title.focus({preventScroll:true});
    document.addEventListener("visibilitychange",check);window.addEventListener("pagehide",hide);
    watch=setInterval(check,200);
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error();
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920}},audio:false});
      if(!active()){media.getTracks().forEach(t=>t.stop());return leave(false);}
      stream=media;track=media.getVideoTracks()[0];if(!track)throw Error();
      track.addEventListener("ended",hide,{once:true});
      timer=setTimeout(()=>fail(l("Kamera sa zastavila. Skúste znova.","Camera stopped. Try again.")),60000);
      video.srcObject=media;await video.play();
      if(!active()||!track)return leave(false);
      if(!video.videoWidth||!video.videoHeight)throw Error();
      if(!vaccine)panel.setAttribute("data-chip-camera-ready","");
      torch.hidden=track.getCapabilities?.().torch!==true;
      status.textContent=prevention?l("Nech je viditeľná nálepka alebo dátum zápisu v preukaze.","Show the sticker or the date of the record."):
        vaccine?l("Odfoťte celú stranu s očkovaním. Skontrolujte, či sú dátumy, nálepka a podpis čitateľné.","Photograph the entire vaccination page. Make sure dates, sticker and signature are readable."):
        l("Zarovnajte číslo alebo čiarový kód do rámika.","Align the number or barcode inside the frame.");
      capture.hidden=false;
    }catch{
      if(vaccine){
        const report=active();leave(false);
        if(report)onUnavailable?.(l("Kamera nie je dostupná. Nahrajte fotku zo zariadenia.","Camera unavailable. Upload a photo from your device."));
      }else fail(l("Kamera nie je dostupná. Povoľte prístup alebo zadajte číslo ručne.","Camera unavailable. Allow access or enter the number manually."));
    }
  }

export function mountPassportExtras({ root, dogId, request, isCurrent, scan, preparePreventionPhoto, openProofViewer, today = () => new Date().toISOString().slice(0,10), chipRoot = root, inlineChip = false, decoratePrevention, onAvailable = () => {}, onUnavailable = () => {}, locale = "sk", initialResponse = null }) {
  const en = locale === "en";
  const l = (sk, english) => en ? english : sk;
  const dateLabel=value=>{const parts=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value??"");return parts?`${Number(parts[3])}. ${Number(parts[2])}. ${parts[1]}`:"-";};
  let alive = true, operation = 0, pending = false, snapshot, scanDialog=null;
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
    const node=el("label",label); if(["passportPreventionDateV2","passportPreventionReminderV2"].includes(field.id)){const control=el("span",null,{class:"prevention-v2-native-date"});control.append(field);node.append(control);}else node.append(field); return node;
  };
  const fieldset=el("fieldset",null,{"data-passport-prevention-extras":""});
  const chipSet=el("fieldset",null,{"data-passport-chip-extras":""});
  fieldset.hidden=chipSet.hidden=true;
  const error=l("Údaje sa nepodarilo načítať alebo uložiť. Skúste znova.","Could not load or save. Try again.");
  const notice=el("p","",{role:"status","aria-live":"polite"});
  const badge=el("span","",{"data-chip-format":"","aria-hidden":"true"});
  const chipNotice=el("p","",{role:"status","aria-live":"polite"});
  const chip=el("input",null,{id:"passportChipNumberV1",inputmode:"numeric",pattern:"[0-9]{15}",maxlength:inlineChip?"32":"15",autocomplete:"off",
    ...(inlineChip?{form:"passportChipStandaloneV1",placeholder:l("Zadajte ručne","Enter manually")}: {})});
  const camera=el("input",null,{type:"file",accept:"image/*",...(inlineChip?{form:"passportChipStandaloneV1"}:{capture:"environment"}),id:"passportChipStickerFile"});
  const scanLabel=inlineChip?l("Naskenovať číslo čipu","Scan the microchip number"):l("Odfotiť nálepku","Photograph sticker");
  const saveLabel=l("Uložiť číslo čipu","Save chip number");
  const scanButton=typeof scan!=="function"?null:inlineChip?button("",openChipCamera):el("label",scanLabel,{for:camera.id,class:"passport-chip-scan-trigger","aria-label":scanLabel});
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
      let status,success=false;
      try{
        await root.ownerDocument.defaultView.navigator.clipboard.writeText(saved);
        status=l("Skopírované","Copied");success=true;
      }catch{status=l("Vyberte a skopírujte číslo ručne.","Select and copy the number manually.");}
      if(!valid()||snapshot?.chip_number!==saved)return;
      clearTimeout(reset);summary.toggleAttribute("data-copy-success",success);feedback.textContent=status;
      reset=setTimeout(()=>{summary.removeAttribute("data-copy-success");feedback.textContent="";},2200);
    });
    copy.hidden=true;
    copy.setAttribute("aria-label",l("Kopírovať číslo čipu","Copy microchip number"));
    copy.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/></svg>';
    summary.append(el("strong",l("Číslo čipu","Microchip number")),el("span","—"),copy,feedback);
    chipRoot.append(summary);
    chipRoot.addEventListener("passport-edit-end",()=>{
      operation++;closeScanReview();chip.value=snapshot?.chip_number??"";camera.value="";chipNotice.textContent="";showChipAction();
    });
    chip.setAttribute("aria-label",l("Číslo čipu","Microchip number"));
    camera.setAttribute("aria-label",scanLabel);
    save.setAttribute("aria-label",saveLabel);save.dataset.chipSave="";
    if(scanButton){
      scanButton.className="passport-chip-scan-trigger";
      scanButton.setAttribute("aria-label",scanLabel);
      const icon=root.ownerDocument.createElementNS("http://www.w3.org/2000/svg","svg");
      icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");
      icon.innerHTML='<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.3"/>';
      scanButton.append(icon,el("span",l("Naskenovať","Scan"),{"data-chip-scan-text":""}),el("small",l("Namierte kameru na nálepku čipu","Point the camera at the sticker")));
    }
    chip.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();if(!save.hidden&&!save.disabled)save.click();}});
  }
  function closeScanReview(){
    const view=scanDialog;scanDialog=null;
    if(!view)return;
    view.disposeCamera();
    if(view.open)view.close();
    view.remove();
  }
  async function openChipCamera(){
    if(!valid()||pending||scanDialog||!snapshot?.writes_enabled||document.hidden)return;
    const generation=++operation,original=chip.value;
    await openPassportCamera({root:chipRoot,l,scan,register:p=>scanDialog=p,
      valid:()=>generation===operation&&valid()&&chip.value===original&&snapshot?.writes_enabled&&!pending,
      onExit:manual=>(manual?chip:scanButton).focus({preventScroll:true}),
      onAccept:value=>{chip.value=value;chip.dispatchEvent(new Event("input",{bubbles:true}));if(!save.hidden&&!save.disabled)save.focus({preventScroll:true});else scanButton?.focus({preventScroll:true});chipSet.scrollIntoView({block:"center",behavior:"instant"});}});
  }
  function showChipAction(){
    if(!inlineChip)return;
    const empty=!chip.value,ok=/^\d{15}$/.test(chip.value);
    const edited=!empty&&chip.value!==(snapshot?.chip_number??"");
    save.hidden=!ok||!edited||snapshot?.writes_enabled!==true;
    chipSet.toggleAttribute("data-chip-empty",empty);
    chip.setAttribute("aria-invalid",String(!empty&&!ok));
    chipNotice.dataset.validation=empty?"":ok?"valid":"invalid";
    badge.textContent=empty?"":ok?"✓":"×";
    chipNotice.textContent=empty||ok?"":l("⚠ Zadajte presne 15 číslic.","⚠ Enter exactly 15 digits.");
    if(scanButton){
      scanButton.disabled=!snapshot?.writes_enabled||pending;
      scanButton.querySelector("[data-chip-scan-text]").textContent=empty?l("Naskenovať","Scan"):l("Skenovať","Scan");
    }
  }
  const choose=(options)=>{const s=el("select");for(const [id,title] of options)s.append(el("option",title,{value:id}));return s;};
  const kinds={deworming:l("Odčervenie","Deworming"),external_parasites:l("Vonkajšie parazity","External parasites")};
  const states={done:l("Vykonané","Completed"),planned:l("Plánované","Planned")};
  const kind=choose(Object.entries(kinds)), state=choose(Object.entries(states)), date=el("input",null,{type:"date",min:"1900-01-01",max:"2199-12-31"});
  let entry=null, v2Generation=0, v2Draft=null;
  const v2Enabled=()=>cardMode&&snapshot?.prevention_v2_enabled===true;
  const v2Writable=()=>v2Enabled()&&snapshot?.prevention_v2_writes_enabled===true;
  const cardMode=typeof decoratePrevention==="function", cards=[];
  const rail=cardMode?el("div",null,{class:"bellin-vaccine-carousel",role:"region","aria-label":l("Prevencia","Prevention")}):null;
  const title=cardMode?el("h4",l("Prevencia","Prevention")):null;
  const editorTitle=el("legend",l("Prevencia","Prevention"));
  const dialog=cardMode?el("dialog",null,{id:"passportPreventionDialog","aria-labelledby":"passportPreventionTitle"}):null;
  const dialogTitle=dialog?el("h2","",{id:"passportPreventionTitle",tabindex:"-1",autofocus:""}):null;
  let v2HeaderEdit=null,preventionCamera=null;
  function stopPreventionCamera(){
    preventionCamera?.disposeCamera();preventionCamera?.remove();preventionCamera=null;
  }
  if(dialog){
    const header=el("header");
    const dismiss=button("",()=>dialog.close());
    dismiss.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 4.5l9 9m0-9-9 9"/></svg>';
    dismiss.setAttribute("aria-label",l("Zavrieť","Close"));
    v2HeaderEdit=button('',()=>{});v2HeaderEdit.append(el('span','+ ',{'aria-hidden':'true'}),el('span',l('Pridať ošetrenie','Add treatment')));v2HeaderEdit.className='prevention-v2-header-edit';v2HeaderEdit.hidden=true;
    dismiss.classList.add('prevention-v2-close');header.append(dialogTitle,v2HeaderEdit,dismiss);dialog.append(header,fieldset);
    dialog.addEventListener("close",()=>{
      if(dialog.open)return;
      stopPreventionCamera();
      const trigger=cards.find(c=>c.action.getAttribute('aria-expanded')==='true')?.action;
      if(valid()&&trigger?.isConnected)trigger.focus({preventScroll:true});
      v2Generation++; v2Draft=null; if(v2HeaderEdit){v2HeaderEdit.hidden=true;v2HeaderEdit.onclick=null;} if(v2Body) v2Body.replaceChildren(); for(const c of cards)c.action.setAttribute("aria-expanded","false");});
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
        action.focus({preventScroll:true});
        if(v2Enabled()){openPreventionV2(id);return;}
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

  // V2 retains V1 when either backend gate is off. Never infer capability from local state.
  const v2Body=dialog?el('section',null,{'class':'prevention-v2-body',hidden:''}):null;
  if(dialog)dialog.append(v2Body);
  const rowsFor=id=>(snapshot?.prevention||[]).filter(row=>row.kind===id);
  const recordOrder=(a,b)=>b.treatment_on.localeCompare(a.treatment_on)||Number(String(b.version||'0').split(':')[0])-Number(String(a.version||'0').split(':')[0])||String(b.entry_id).localeCompare(String(a.entry_id));
  const latestDone=id=>rowsFor(id).filter(row=>row.status==='done').sort(recordOrder)[0]||null;
  const focusV2=()=>dialogTitle.focus({preventScroll:true});
  const muted=(text)=>el('p',text,{class:'prevention-v2-muted'});
  const statusText=()=>el('p','',{role:'status','aria-live':'polite',class:'prevention-v2-status'});
  const photoSpinner=()=>el('span',null,{class:'passport-save-inline-spinner prevention-photo-spinner','aria-hidden':'true'});
  const primary=(text,fn)=>{const b=button(text,fn);b.className='prevention-v2-primary';return b;};
  const quiet=(text,fn)=>{const b=button(text,fn);b.className='prevention-v2-text';return b;};
  const pair=(title,value)=>{const d=el('div',null,{class:'prevention-v2-pair'});d.append(el('span',title),el('strong',value));return d;};
  const delta=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
  function dueText(row){if(!row?.next_reminder)return l('Bez pripomienky','No reminder');const n=delta(row.next_reminder,today());return n>0?l('Pripomienka o '+n+' dní','Reminder in '+n+' days'):n===0?l('Pripomienka dnes','Reminder today'):l('Termín pripomienky uplynul','Reminder date passed');}
  function dueValue(row){const n=delta(row.next_reminder,today());return n>0?l('o '+n+' '+(n===1?'deň':n>=2&&n<=4?'dni':'dní'),'in '+n+' '+(n===1?'day':'days')):n===0?l('dnes','today'):l('termín uplynul','date passed');}
  function progress(row){const node=el('progress',null,{max:'100',value:'0','aria-label':l('Čas do zvolenej pripomienky','Time until selected reminder')});const span=delta(row.next_reminder,row.treatment_on);if(span>0)node.value=Math.max(0,Math.min(100,100*delta(today(),row.treatment_on)/span));return node;}
  function setV2(id){stopPreventionCamera();v2Generation++;v2HeaderEdit.hidden=true;v2HeaderEdit.onclick=null;v2Body.replaceChildren();v2Body.hidden=false;fieldset.hidden=true;dialogTitle.textContent=kinds[id];dialog.dataset.preventionV2='';}
  function openPreventionV2(id){setV2(id);dialog.showModal();for(const c of cards)c.action.setAttribute('aria-expanded',String(c.id===id));const row=latestDone(id);if(row||rowsFor(id).length||!v2Writable())showV2Record(id,row);else editV2(id,null);focusV2();}
  function privatePhoto(row, target, auto=false, photoTarget=target){
    const note=statusText();const load=quiet(l('Zobraziť fotku','View photo'),async()=>{
      if(!valid()||!dialog.open||!load.isConnected||load.disabled)return;
      const generation=v2Generation;load.disabled=true;load.setAttribute('aria-busy','true');load.setAttribute('aria-label',l('Načítavam fotografiu','Loading photo'));load.replaceChildren(photoSpinner());note.classList.add('design-sr-only');note.textContent=l('Načítavam fotografiu','Loading photo');
      try{const result=await request({action:'get_passport_prevention_photo_v2',dog_id:dogId,entry_id:row.entry_id});
        if(!valid()||!dialog.open||generation!==v2Generation||!load.isConnected)return;
        const image=result?.data?.image_data;
        if(typeof image!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))throw Error('No photo');
        const photo=el('img',null,{class:'prevention-v2-photo',alt:l('Fotografia ošetrenia','Treatment photo')});photo.src=image;
        await photo.decode();
        if(!valid()||!dialog.open||generation!==v2Generation||!load.isConnected)return;
        if(openProofViewer){
          photo.tabIndex=0;photo.setAttribute('role','button');photo.setAttribute('aria-label',l('Zväčšiť fotografiu','Enlarge photo'));
          photo.onclick=()=>{if(valid()&&dialog.open&&generation===v2Generation)openProofViewer(dialog,photo);};
          photo.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();photo.click();}};
        }
        if(photoTarget===target)load.replaceWith(photo);else{load.remove();note.before(photo);}note.textContent='';
      }catch{if(valid()&&generation===v2Generation&&load.isConnected){note.classList.remove('design-sr-only');note.textContent=error;load.disabled=false;load.removeAttribute('aria-busy');load.removeAttribute('aria-label');load.textContent=l('Zobraziť fotku','View photo');}}
    });
    load.classList.add('prevention-v2-photo-load');target.append(load);photoTarget.append(note);
    if(auto)target.addEventListener('toggle',()=>{if(target.open&&load.isConnected&&!load.disabled)load.click();});
  }
  function showV2Record(id,row){
    setV2(id);v2Draft=null;
    if(row){
      const box=el('div',null,{class:'prevention-v2-summary'});box.append(pair(l('Vykonané','Completed'),dateLabel(row.treatment_on)),pair(l('Ďalšia pripomienka','Next reminder'),row.next_reminder?dateLabel(row.next_reminder):l('Nenastavená','Not set')));
      if(row.next_reminder){box.append(progress(row));const due=pair(l('Pripomienka','Reminder'),dueValue(row));due.classList.add('prevention-v2-summary-due');box.append(due);}
      const summaryActions=el('div',null,{class:'prevention-v2-summary-actions'}),photoContent=el('div',null,{class:'prevention-v2-summary-photo'});
      if(row.has_photo)privatePhoto(row,summaryActions,false,photoContent);
      if(v2Writable()&&row.version){const edit=quiet(l('Upraviť','Edit'),()=>editV2(id,row));edit.dataset.preventionEditRecord=row.entry_id;summaryActions.append(edit);}
      if(summaryActions.childElementCount)box.append(summaryActions);
      if(row.has_photo)box.append(photoContent);
      v2Body.append(box);
    }else v2Body.append(muted(l('Zatiaľ bez vykonaného ošetrenia.','No completed treatment yet.')));
    const history=rowsFor(id).filter(item=>item.entry_id!==row?.entry_id).sort(recordOrder);
    if(history.length){
      const section=el('details',null,{class:'prevention-v2-history'});
      section.append(el('summary',l('Staršie a plánované záznamy','Older and planned records')));
      for(const item of history){
        const record=el('details',null,{class:'prevention-v2-history-record','data-prevention-history-entry':item.entry_id,'data-completed':String(item.status==='done')});
        const label=el('summary');label.append(el('strong',dateLabel(item.treatment_on)),el('span',states[item.status]||''));record.append(label);
        if(item.status==='done'){
          record.append(pair(l('Dátum ošetrenia','Treatment date'),dateLabel(item.treatment_on)),pair(l('Pripomienka','Reminder'),item.next_reminder?dateLabel(item.next_reminder):l('Nenastavená','Not set')));
          if(v2Writable()&&item.version){
            const edit=quiet(l('Upraviť','Edit'),()=>editV2(id,item));
            edit.dataset.preventionEditRecord=item.entry_id;record.append(edit);
          }
          if(item.has_photo)privatePhoto(item,record,true);
        }else if(item.remind_on)record.append(pair(l('Pôvodná pripomienka','Original reminder'),dateLabel(item.remind_on)));
        section.append(record);
      }
      v2Body.append(section);
    }
    if(v2Writable()){v2HeaderEdit.hidden=false;v2HeaderEdit.onclick=()=>editV2(id,null);}
    focusV2();
  }
  function editV2(id,row){if(!valid()||!v2Writable())return;v2Draft={id,row,entry:row?.entry_id||crypto.randomUUID(),date:row?.treatment_on||today(),next:row?.next_reminder||'',file:null,image:null,photoMode:'keep',operation:null,lastKey:null};showV2Step1();}
  function renderStep(n){
    setV2(v2Draft.id);
    v2Body.append(el('div',l('Krok '+n+' z 2','Step '+n+' of 2'),{class:'prevention-v2-step'}),
      el('progress',null,{max:'2',value:String(n),'aria-label':l('Postup','Progress')}));
  }
  function showV2Step1(){const d=v2Draft;if(!d||!valid())return;renderStep(1);const treatment=el('input',null,{type:'date',min:'1900-01-01',max:today(),id:'passportPreventionDateV2'});treatment.value=d.date;
    const picker=el('input',null,{type:'file',accept:'image/jpeg,image/png,.jpg,.jpeg,.png',id:'passportPreventionPhotoV2',class:'prevention-v2-file'});
    const label=el('label',null,{for:picker.id,class:'vacc-wizard-add-v470 prevention-v2-picker'});label.append(el('span','+ ',{'aria-hidden':'true'}),el('span',l('Nahrať fotku','Upload photo')));
    const choices=el('div',null,{class:'passport-photo-choices'});
    const epoch=v2Generation;
    const canCapture=()=>valid()&&dialog.open&&epoch===v2Generation&&v2Draft===d&&v2Writable()&&!picker.disabled&&!choices.hidden;
    const camera=button(l('Odfotiť záznam','Photograph record'),async()=>{
      if(!canCapture()||preventionCamera)return;
      note.textContent='';
      await openPassportCamera({root:dialog,valid:canCapture,l,vaccine:true,prevention:true,
        register:view=>preventionCamera=view,
        onExit:()=>{if(canCapture())camera.focus({preventScroll:true});},
        onUnavailable:copy=>{if(canCapture())note.textContent=copy;},
        onAccept:file=>{
          if(!canCapture())return;
          try{
            const transfer=new DataTransfer();transfer.items.add(file);picker.files=transfer.files;
            picker.dispatchEvent(new Event('change',{bubbles:true}));
          }catch{note.textContent=l('Nahrajte fotku zo zariadenia.','Upload a photo from your device.');}
        }});
    });
    camera.className='proof-camera';choices.append(label,camera);
    const info=muted(l('Fotografia nie je povinná.','Photo is optional.'));
    const proof=el('div',null,{class:'proof-choice'}),preview=el('img',null,{class:'passport-vaccine-proof',alt:l('Vybraná fotografia','Selected photo'),hidden:''});
    const note=statusText();
    const remove=button('×',()=>{d.file=null;d.image=null;d.existingImage=null;d.photoMode='remove';picker.value='';preview.hidden=true;preview.removeAttribute('src');choices.hidden=false;info.hidden=false;info.textContent=l('Fotografia nie je povinná.','Photo is optional.');remove.hidden=true;note.textContent='';picker.focus({preventScroll:true});});
    remove.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';remove.className='bella-replace';remove.setAttribute('aria-label',l('Odstrániť fotografiu','Remove photo'));remove.hidden=true;proof.append(preview,remove);
    function showPreview(image){if(!image)return;preview.src=image;preview.hidden=false;remove.hidden=false;choices.hidden=true;info.hidden=true;}
    if(d.image)showPreview(d.image);
    else if(d.row?.has_photo&&d.photoMode==='keep'){
      if(d.existingImage)showPreview(d.existingImage);
      else {const generation=v2Generation,spinner=photoSpinner();proof.dataset.photoLoading='';proof.setAttribute('aria-busy','true');proof.append(spinner);choices.hidden=true;info.hidden=true;note.classList.add('design-sr-only');note.textContent=l('Načítavam fotografiu','Loading photo');
        const finishLoading=()=>{spinner.remove();proof.removeAttribute('data-photo-loading');proof.removeAttribute('aria-busy');note.classList.remove('design-sr-only');};
        request({action:'get_passport_prevention_photo_v2',dog_id:dogId,entry_id:d.row.entry_id}).then(result=>{
          if(!valid()||!dialog.open||generation!==v2Generation||d.photoMode!=='keep')return;
          const photo=result?.data?.image_data;if(typeof photo!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))throw Error('Missing photo');
          d.existingImage=photo;finishLoading();showPreview(photo);note.textContent='';
        }).catch(()=>{if(valid()&&dialog.open&&generation===v2Generation&&d.photoMode==='keep'){finishLoading();choices.hidden=false;info.hidden=false;note.textContent=l('Fotografiu sa nepodarilo načítať. Uložená fotografia zostane zachovaná.','Could not load photo. The existing photo is retained.');}});
      }
    }
    picker.addEventListener('change',async()=>{const file=picker.files?.[0];if(!file)return;
      const type=String(file.type||'').toLowerCase(),name=String(file.name||'').toLowerCase();
      if(!(/\.(?:jpe?g|png)$/.test(name)||['image/jpeg','image/png'].includes(type))||file.size>20*1024*1024){picker.value='';note.textContent=l('Vyberte čitateľnú fotografiu JPG alebo PNG.','Choose a readable JPG or PNG image.');return;}
      const generation=v2Generation;picker.disabled=true;remove.disabled=true;next.disabled=true;note.textContent=l('Spracúvam fotografiu…','Preparing photo…');
      try{if(typeof preparePreventionPhoto!=='function')throw Error('No converter');const converted=await preparePreventionPhoto(file);
        if(!valid()||!dialog.open||generation!==v2Generation||picker.files[0]!==file)return;
        d.file=file;d.image=converted;d.photoMode='replace';showPreview(converted);note.textContent='';
      }catch{if(valid()&&dialog.open&&generation===v2Generation){picker.value='';note.textContent=l('Fotografiu sa nepodarilo spracovať. Skúste inú.','Could not prepare photo. Try another.');}}
      finally{if(valid()&&dialog.open&&generation===v2Generation){picker.disabled=false;remove.disabled=false;next.disabled=false;}}
    });    const next=primary(l('Pokračovať','Continue'),async()=>{if(!valid()||!dialog.open||next.disabled||!v2Writable())return;if(!treatment.value||!treatment.checkValidity()){note.textContent=l('Zadajte dátum vykonaného ošetrenia.','Enter a completed treatment date.');return;}d.date=treatment.value;if(d.file&&!d.image){const generation=v2Generation;next.disabled=true;picker.disabled=true;remove.disabled=true;treatment.disabled=true;note.textContent=l('Spracúvam fotografiu…','Preparing photo…');try{if(typeof preparePreventionPhoto!=='function')throw Error('No converter');d.image=await preparePreventionPhoto(d.file);}catch{if(valid()&&dialog.open&&generation===v2Generation){note.textContent=l('Fotografiu sa nepodarilo spracovať. Skúste inú.','Could not prepare photo. Try another.');next.disabled=false;picker.disabled=false;remove.disabled=false;treatment.disabled=false;}return;}if(!valid()||!dialog.open||generation!==v2Generation||v2Draft!==d)return;}showV2Step2();});
    next.classList.add('prevention-v2-next');
    v2Body.append(el('h3',l('Dátum ošetrenia','Treatment date')),textBox(l('Kedy bolo ošetrenie vykonané?','When was the treatment completed?'),treatment),info,choices,picker,proof,note,next);focusV2();
  }
  function showV2Step2(){const d=v2Draft;if(!d||!valid())return;renderStep(2);const reminder=el('input',null,{type:'date',min:today(),max:'2199-12-31',id:'passportPreventionReminderV2'});reminder.value=d.next;const mode=choose([['manual',l('Vlastný dátum','Custom date')],['1',l('O 1 mesiac od ošetrenia','1 month after treatment')],['3',l('O 3 mesiace od ošetrenia','3 months after treatment')],['6',l('O 6 mesiacov od ošetrenia','6 months after treatment')],['none',l('Bez pripomienky','No reminder')]]);mode.value=d.next?'manual':'none';const label=textBox(l('Dátum pripomienky','Reminder date'),reminder);label.hidden=mode.value==='none';const note=statusText();mode.addEventListener('change',()=>{label.hidden=mode.value==='none';if(mode.value==='none'){reminder.value='';return;}if(mode.value==='manual')return;const [y,m,day]=d.date.split('-').map(Number),target=new Date(Date.UTC(y,m-1+Number(mode.value),1));target.setUTCDate(Math.min(day,new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate()));reminder.value=target.toISOString().slice(0,10);});reminder.addEventListener('input',()=>{mode.value='manual';});
    const previous=quiet(l('Späť','Back'),()=>{d.next=reminder.value;showV2Step1();});const saveV2=primary(l('Uložiť záznam','Save record'),async()=>{
      if(!valid()||!dialog.open||pending||saveV2.disabled||!v2Writable())return;const next=mode.value==='none'?null:reminder.value;
      if(next!==null&&(!next||next<=d.date||next<today()&&next!==d.row?.next_reminder)){note.textContent=l('Vyberte budúci dátum po ošetrení alebo bez pripomienky.','Select a future date after treatment or no reminder.');return;}
      const key=JSON.stringify([d.date,next,d.photoMode,d.image]);if(key!==d.lastKey){d.operation=crypto.randomUUID();d.lastKey=key;}saveV2.disabled=previous.disabled=mode.disabled=reminder.disabled=true;note.textContent='';if(root.ownerDocument.documentElement.hasAttribute('data-bella-redesign')){saveV2.dataset.bellinCtaSave='';saveV2.setAttribute('aria-busy','true');}const generation=v2Generation;
      const ok=await run('save_passport_prevention_v2_pilot',{entry_id:d.entry,kind:d.id,treatment_on:d.date,next_reminder:next,expected_version:d.row?.version??null,operation_id:d.operation,photo_mode:d.photoMode,...(d.photoMode==='replace'?{image_data:d.image}:{})});
      saveV2.removeAttribute('aria-busy');if(!valid()||!dialog.open||generation!==v2Generation)return;if(ok){showV2Record(d.id,latestDone(d.id));return;}note.textContent=error;saveV2.disabled=previous.disabled=mode.disabled=reminder.disabled=false;
    });
    const footer=el('div',null,{class:'prevention-v2-footer'});footer.append(previous,saveV2);
    v2Body.append(el('h3',l('Pripomienka opakovania','Repeat reminder')),muted(l('Vyberte vlastný termín. Nejde o odporúčanie liečby ani platnosť ošetrenia.','Choose your own date. This is not a treatment recommendation or expiry.')),textBox(l('Kedy pripomenúť?','When to remind?'),mode),label,note,footer);focusV2();
  }
  const add=button(l("Uložiť záznam","Save record"),async()=>{
    if(!date.value){notice.textContent=l("Zadajte dátum ošetrenia.","Enter the treatment date.");return;}
    entry ||= crypto.randomUUID(); // preserve on failed response for idempotent retry
    if(await run("save_passport_prevention_pilot",{entry_id:entry,kind:kind.value,status:state.value,treatment_on:date.value,remind_on:null},l("Záznam uložený.","Record saved."))){date.value="";entry=null;if(dialog?.open)dialog.close();}
  });
  const controls=[chip,camera,save,kind,state,date,add];
  if(inlineChip&&scanButton)controls.push(scanButton);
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
      summary.parentElement.removeAttribute("data-copy-success");
      summary.parentElement.querySelector("small").textContent="";
    }
    showChipAction();
    history();
    for(const c of cards){
      if(v2Enabled()){
        const row=latestDone(c.id),legacy=rowsFor(c.id)[0];
        const current=row||legacy;
        c.status.textContent=row?dueText(row):legacy?states[legacy.status]:l("Zatiaľ bez záznamu","No entry yet");
        c.details.replaceChildren(el("span",l("Dátum ošetrenia","Treatment date")),el("b",dateLabel(current?.treatment_on)));
        const copy=current?l("Zobraziť","View"):l("Doplniť údaje","Add details");c.action.textContent=copy;c.action.setAttribute("aria-label",copy+" · "+c.title);
        c.card.dataset.status=row?"valid":legacy?"pending":"missing";decoratePrevention(c.card,c.card.dataset.status);
        const bar=c.card.querySelector(".passport-progress");if(bar){bar.replaceChildren();if(row?.next_reminder)bar.append(progress(row));}
        continue;
      }
      if(v2Body&&dialog.hasAttribute('data-prevention-v2')){v2Generation++;v2Draft=null;v2Body.replaceChildren();v2Body.hidden=true;delete dialog.dataset.preventionV2;if(dialog.open)dialog.close();}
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
    for(const c of cards)c.action.disabled=pending||!((v2Enabled()?v2Writable():snapshot?.writes_enabled)||snapshot?.prevention.some(row=>row.kind===c.id));
  }
  async function run(action,args={},done=""){
    if(!valid()||pending)return false;
    const statusNode=action==="save_passport_chip_pilot"?chipNotice:notice;
    const loadingButton=action==="save_passport_chip_pilot"?save:action==="save_passport_prevention_pilot"?add:null;
    if(root.ownerDocument.documentElement.hasAttribute('data-bella-redesign')&&loadingButton){loadingButton.dataset.bellinCtaSave='';loadingButton.setAttribute('aria-busy','true');}
    pending=true; operation++; toggle(); statusNode.textContent="";
    try {
      const result=await request({action,dog_id:dogId,...args});
      if(!valid())return false;
      const data=validatePassportExtrasResponse(result);
      draw(data,{renderChip:!action.startsWith("save_passport_prevention")}); statusNode.textContent=done; return true;
    } catch { if(valid()){if(snapshot)statusNode.textContent=error;else onUnavailable();} return false; }
    finally { loadingButton?.removeAttribute('aria-busy');pending=false;if(valid())toggle(); }
  }
  chip.addEventListener("input",()=>{operation++;showChipAction();});
  if(!inlineChip)camera.addEventListener("change",async()=>{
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
    const legend=el("legend",l("Číslo čipu","Microchip number"));legend.append(el("small",l("Môžete doplniť neskôr","You can add it later"),{"data-guide-chip-hint":""}));
    const field=el("div",null,{"data-chip-field":""});field.append(chip,badge);row.append(field);chip.setAttribute("aria-describedby","chipStatusV616");chipNotice.id="chipStatusV616";
    if(scanButton)row.append(scanButton);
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
  return ()=>{alive=false;operation++;closeScanReview();stopPreventionCamera();(dialog||fieldset).remove();chipSet.remove();title?.remove();rail?.remove();if(cardMode)delete root.dataset.passportPreventionCards;};
}
