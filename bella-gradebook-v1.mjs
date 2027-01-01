// Isolated candidate view model. Real publisher/Edge/nav integration is intentionally not enabled.
export const subjects=Object.freeze([
 ['civics','Občianska náuka','Civics'],['math','Matematika','Mathematics'],['physical','Telesná výchova','Physical education'],
 ['relationships','Vzťahová výchova','Relationships'],['music','Hudobná výchova','Music'],['geography','Geografia','Geography'],
 ['fur','Chlpatológia','Fur studies'],['rest','Meditačné okienko','Meditation corner']
].map(Object.freeze));
const descriptions=Object.freeze([
 ['Správanie v kolektíve','Behaviour in the group'],['Počet zhltnutých maškŕt','Number of treats gobbled'],['Beh za loptičkou','Chasing a ball'],['Psie priateľstvá','Dog friendships'],['Zvukové prejavy','Vocal expressions'],['Čítanie SMS-iek vo výbehu','Reading messages outdoors'],['Environmentálny prínos srsti','Environmental contribution of fur'],['Oddychovanie v kolektíve psíkov','Resting with other dogs']]);
export const defaultCatalog=Object.freeze(subjects.map(([id,sk,en],i)=>Object.freeze({id,sk,en,description_sk:descriptions[i][0],description_en:descriptions[i][1],active:true,sort_order:i,revision:1})));
export function validateCatalog(raw){
 if(!Array.isArray(raw)||raw.length>200)throw Error('Invalid gradebook catalog');
 const ids=new Set(),allowed=new Set(['id','sk','en','description_sk','description_en','active','sort_order','revision']);
 return raw.map(item=>{
  if(!item||Object.keys(item).some(k=>!allowed.has(k))||typeof item.id!=='string'||!/^([a-z][a-z0-9_]{0,62})$/.test(item.id)||['constructor','prototype'].includes(item.id)||ids.has(item.id)||
   typeof item.sk!=='string'||!item.sk.trim()||item.sk.length>100||typeof item.en!=='string'||!item.en.trim()||item.en.length>100||
   typeof item.description_sk!=='string'||item.description_sk.length>500||typeof item.description_en!=='string'||item.description_en.length>500||typeof item.active!=='boolean'||!Number.isSafeInteger(item.sort_order)||!positiveInt(item.revision))throw Error('Invalid gradebook subject');
  ids.add(item.id);return {...item};
 }).sort((a,b)=>a.sort_order-b.sort_order||a.id.localeCompare(b.id));
}
const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
const validDate=value=>typeof value==='string'&&dayPattern.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const positiveInt=value=>Number.isSafeInteger(value)&&value>0;
const note=value=>typeof value==='string'&&value.length<=500;
const rowKeys=new Set(['date','visit_id','revision','marks','note','day_bee']);
export function validateEntries(raw,catalog=defaultCatalog) {
 const keys=new Set(catalog.map(x=>x.id));
 if(!Array.isArray(raw)) throw Error('Invalid gradebook response');
 const ids=new Set(),dates=new Set();
 const entries=raw.map(entry=>{
  if(!entry||Object.keys(entry).some(k=>!rowKeys.has(k))||!validDate(entry.date)||!positiveInt(entry.visit_id)||ids.has(entry.visit_id)||
   dates.has(entry.date)||!positiveInt(entry.revision)||!note(entry.note)||typeof entry.day_bee!=='boolean'||!entry.marks||
   typeof entry.marks!=='object'||Array.isArray(entry.marks)) throw Error('Invalid gradebook entry');
  ids.add(entry.visit_id);dates.add(entry.date);
  const marks={};
  for(const [key,value] of Object.entries(entry.marks)){
   if(!keys.has(key)||!value||!['bee','pig'].includes(value.mark)||Object.keys(value).some(k=>!['mark','note'].includes(k))||
    ('note' in value&&!note(value.note))) throw Error('Invalid gradebook mark');
   marks[key]={mark:value.mark,note:value.note||''};
  }
  if(entry.day_bee&&(Object.keys(marks).length||entry.note))throw Error('Invalid day-level recognition');
  return {...entry,marks};
 });
 return entries.sort((a,b)=>b.date.localeCompare(a.date));
}
export function entryCounts(entry) {
 return {bee:Number(entry.day_bee)+Object.values(entry.marks).filter(x=>x.mark==='bee').length,
  pig:Object.values(entry.marks).filter(x=>x.mark==='pig').length,notes:Number(!!entry.note.trim())+Object.values(entry.marks).filter(x=>x.note?.trim()).length};
}
export function gradebookBadge(entries,unreadIds) {
 // New pig and note count only. A bee-only entry still produces a generic new-entry notification.
 return entries.filter(e=>unreadIds.has(e.visit_id)).reduce((count,e)=>{const a=entryCounts(e);return count+a.pig+a.notes},0);
}
export function subjectReport(entries,catalog=defaultCatalog) {
 return catalog.filter(item=>item.active||entries.some(e=>e.marks[item.id])).map(({id,sk,en})=>{
  const grades=entries.map(e=>e.marks[id]).filter(Boolean),bees=grades.filter(g=>g.mark==='bee').length;const mark=grades.length<3||bees*2===grades.length?null:bees*2>grades.length?'bee':'pig';
  return {id,sk,en,bees,mark,count:grades.length,ungraded:entries.length-grades.length,
   status:grades.length===0?'none':grades.length<3?'small-sample':'rated'};
 });
}
// Render safe, actual published data only. Icons are supplied from the approved original assets, not drawn here.
// No hidden draft, no dog/account name interpolation into HTML, no network caching or speculative grades.
export function renderGradebook(container,entries,{lang='sk',icons={},catalog=defaultCatalog,today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava'}).format(new Date()),visitId=null,onOpenEntry=()=>{}}={}) {
 const doc=container.ownerDocument,en=lang==='en',tr=(sk,english)=>en?english:sk;
 const node=(name,caption,cls)=>{const e=doc.createElement(name);if(caption!=null)e.textContent=caption;if(cls)e.className=cls;return e};
 container.replaceChildren();container.classList.add('gradebook-view-v1');
 const heading=node('h1',tr('Žiacka knižka','Report card'));container.append(heading);
 const tabs=node('div',null,'gradebook-tabs-v1');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',heading.textContent);container.append(tabs);
 const panels=['entries','subjects','report'].map((key,i)=>{
  const button=node('button',[tr('Zápisy','Entries'),tr('Predmety','Subjects'),tr('Vysvedčenie','Report')][i]);button.type='button';button.setAttribute('role','tab');button.id='gb-tab-'+key;button.setAttribute('aria-controls','gb-panel-'+key);tabs.append(button);
  const panel=node('section');panel.id='gb-panel-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);container.append(panel);
  return {button,panel};
 });
 const pick=index=>panels.forEach(({button,panel},i)=>{button.setAttribute('aria-selected',String(index===i));button.tabIndex=index===i?0:-1;panel.hidden=i!==index});
 panels.forEach(({button},i)=>{button.onclick=()=>pick(i);button.onkeydown=event=>{
  const next=event.key==='ArrowRight'?(i+1)%3:event.key==='ArrowLeft'?(i+2)%3:event.key==='Home'?0:event.key==='End'?2:null;
  if(next!==null){event.preventDefault();pick(next);panels[next].button.focus();}
 }});
 pick(0);
 const [entryPanel,subjectPanel,reportPanel]=panels.map(({panel})=>panel);
 const labelMark=kind=>kind==='bee'?tr('Včelička','Bee'):tr('Ešte trénujeme','Still practising');
 const icon=(kind,decorative=false)=>{const img=icons[kind]?.();if(!img)return node('span',labelMark(kind));img.alt=decorative?'':labelMark(kind);img.removeAttribute('aria-hidden');if(decorative)img.setAttribute('aria-hidden','true');img.classList.add('gradebook-mark-icon-v1');return img};
 const total=entries.map(entryCounts).reduce((a,b)=>({pig:a.pig+b.pig,bee:a.bee+b.bee,notes:a.notes+b.notes}),{pig:0,bee:0,notes:0});
 const overview=node('div',null,'gradebook-counts-v1 gradebook-overall-v1');
 function countBox(kind,n) {
  const box=node('div',null,'gradebook-count-v1 gradebook-count-'+kind); const label=kind==='pig'?tr('Ešte trénujeme','Still practising'):tr('Včeličky','Bees');
  box.append(icon(kind,true),node('strong',String(n)),node('span',label));return box;
 }
 overview.append(countBox('pig',total.pig),countBox('bee',total.bee));container.insertBefore(overview,tabs);
 const dateFormat=new Intl.DateTimeFormat(en?'en-GB':'sk-SK',{dateStyle:'long',timeZone:'UTC'});
 const shortDate=new Intl.DateTimeFormat(en?'en-GB':'sk-SK',{day:'numeric',month:'numeric',timeZone:'UTC'});
 const asDate=date=>new Date(date+'T12:00:00Z');
 const detail=(label,cls)=>{const box=node('details',null,'gradebook-card-v1 '+cls),summary=node('summary');summary.append(node('strong',label));box.append(summary);return {box,summary};};
 const subjectCatalog=catalog.filter(item=>item.active||entries.some(e=>e.marks[item.id]));
  const current=today.slice(0,7),targetEntry=entries.find(e=>e.visit_id===visitId);
  const months=[...new Set([current,...entries.map(e=>e.date.slice(0,7))])].sort().reverse();
  const monthFormat=new Intl.DateTimeFormat(en?'en-GB':'sk-SK',{month:'long',year:'numeric',timeZone:'UTC'});
  const selectors=panels.slice(0,2).map(({panel})=>{
    const select=node('select',null,'gradebook-month');
    select.setAttribute('aria-label',tr('Mesiac','Month'));
    for(const month of months){
      const option=node('option',monthFormat.format(asDate(month+'-01')));option.value=month;select.append(option);
    }
    select.onchange=()=>renderMonth(select.value);
    const toolbar=node('div',null,'gradebook-month-tools');
    const arrow=(direction,caption)=>{
      const button=node('button',direction===1?'‹':'›');
      button.type='button';button.setAttribute('aria-label',caption);
      button.onclick=()=>{const month=months[select.selectedIndex+direction];if(month)renderMonth(month);};
      return button;
    };
    toolbar.append(arrow(1,tr('Predchádzajúci mesiac','Previous month')),select,arrow(-1,tr('Nasledujúci mesiac','Next month')));
    panel.append(toolbar);return select;
  });
  function renderMonth(month,target=null){
    selectors.forEach((select,i)=>{
      select.value=month;
      const toolbar=select.parentElement;
      toolbar.dataset.shortMonth=month.slice(5)+'/'+month.slice(0,4);
      toolbar.firstElementChild.disabled=select.selectedIndex===months.length-1;
      toolbar.lastElementChild.disabled=select.selectedIndex<=0;
      while(toolbar.nextSibling)toolbar.nextSibling.remove();
    });
    const visible=entries.filter(e=>e.date.slice(0,7)===month).sort((a,b)=>b.date.localeCompare(a.date)||b.visit_id-a.visit_id);
   if(!visible.length)entryPanel.append(node('p',tr('Zatiaľ nemáte žiadny zverejnený zápis.','No published entries yet.')));
   for(const entry of visible){
    const {box,summary}=detail(dateFormat.format(asDate(entry.date)),'gradebook-day-v2');
    const counts=entryCounts(entry),rail=node('span',null,'gradebook-day-count-v2');
    for(const kind of ['pig','bee'])if(counts[kind]){const chunk=node('span',null,'gradebook-mini-count-v2');chunk.append(icon(kind),node('b',String(counts[kind])));rail.append(chunk);}
    if(counts.notes){const badge=node('span',String(counts.notes)+' '+tr(counts.notes===1?'poznámka':counts.notes<5?'poznámky':'poznámok','notes'),'gradebook-note-count-v2');rail.append(badge);}
    summary.append(rail);const body=node('div',null,'gradebook-expanded-v2');
    if(entry.day_bee)body.append(node('p',tr('Pochvala za dnešnú návštevu.','Praise for today’s visit.')));
    for(const item of subjectCatalog){
     const value=entry.marks[item.id];if(!value)continue;
     const row=node('div',null,'gradebook-entry-row-v2'),line=node('p',null,'gradebook-subject-line-v1');line.append(node('strong',tr(item.sk,item.en)),icon(value.mark));row.append(line,node('p',tr(item.description_sk,item.description_en),'gradebook-note-v1'));if(value.note?.trim())row.append(node('p',value.note,'gradebook-note-v1'));body.append(row);
    }
    if(entry.note.trim())body.append(node('h3',tr('Poznámka zo škôlky','Note from daycare')),node('p',entry.note,'gradebook-note-v1'));
    if(!counts.bee&&!counts.pig&&!counts.notes)body.append(node('p',tr('Absolvovaná návšteva bez hodnotenia.','Completed visit without a grade.')));
    box.append(body);box.addEventListener("toggle",()=>{if(box.open)onOpenEntry(entry.visit_id);});entryPanel.append(box);
      if(entry.visit_id===target){box.open=true;box.scrollIntoView?.({block:'nearest'});}
   }
   for(const item of subjectCatalog){
    const {box,summary}=detail(tr(item.sk,item.en),'gradebook-subject-v2');if(!item.active)summary.append(node('small',tr('Archivované','Archived')));
    const body=node('div',null,'gradebook-expanded-v2');body.append(node('p',tr(item.description_sk,item.description_en),'gradebook-note-v1'));
    const row=node('div',null,'gradebook-history-v2');row.tabIndex=0;row.setAttribute('role','list');row.setAttribute('aria-label',tr('História hodnotení','Grade history'));
    for(const entry of visible){const value=entry.marks[item.id];if(!value)continue;const grade=node('span',null,'gradebook-history-item-v2');grade.setAttribute('role','listitem');grade.append(icon(value.mark),node('small',shortDate.format(asDate(entry.date))));row.append(grade);
        if(value.note?.trim())body.append(node('p',dateFormat.format(asDate(entry.date))+' · '+value.note,'gradebook-note-v1'));}
    if(row.children.length)body.firstChild.after(row);else body.append(node('small',tr('Zatiaľ nehodnotené','Not assessed yet')));box.append(body);subjectPanel.append(box);
   }
  }
  renderMonth(targetEntry?.date.slice(0,7)||current,targetEntry?.visit_id);
 for(const item of subjectReport(entries,catalog)){
  const card=node('article',null,'gradebook-card-v1 gradebook-report-row-v2');card.append(node('h2',tr(item.sk,item.en)));
  // Approved majority: min 3 published rated observations; exact tie = no final mark.
  const result=node('span',item.mark?null:'—','gradebook-report-result-v2');if(item.mark)result.append(icon(item.mark));if(!item.mark)result.setAttribute('aria-label',item.status==='none'?tr('Zatiaľ nehodnotené','Not assessed yet'):item.status==='small-sample'?tr('Menej ako tri hodnotenia','Fewer than three grades'):tr('Rovnaký počet hodnotení','Equal number of grades'));card.append(result);reportPanel.append(card);
 }
 return {dispose:()=>container.replaceChildren()};
}
