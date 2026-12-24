// Isolated candidate view model. Real publisher/Edge/nav integration is intentionally not enabled.
export const subjects=Object.freeze([
 ['civics','Občianska náuka','Civics'],['math','Matematika','Mathematics'],['physical','Telesná výchova','Physical education'],
 ['relationships','Vzťahová výchova','Relationships'],['music','Hudobná výchova','Music'],['geography','Geografia','Geography'],
 ['fur','Chlpatológia','Fur studies'],['rest','Výchova k oddychu','Rest practice']
].map(Object.freeze));
const keys=new Set(subjects.map(([id])=>id));
const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
const validDate=value=>typeof value==='string'&&dayPattern.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const positiveInt=value=>Number.isSafeInteger(value)&&value>0;
const note=value=>typeof value==='string'&&value.length<=500;
const rowKeys=new Set(['date','visit_id','revision','marks','note','day_bee']);
export function validateEntries(raw) {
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
export function subjectReport(entries) {
 return subjects.map(([id,sk,en])=>{
  const grades=entries.map(e=>e.marks[id]).filter(Boolean);
  return {id,sk,en,bees:grades.filter(g=>g.mark==='bee').length,count:grades.length,ungraded:entries.length-grades.length,
   status:grades.length===0?'none':grades.length<3?'small-sample':'rated'};
 });
}
// Render safe, actual published data only. Icons are supplied from the approved original assets, not drawn here.
// No hidden draft, no dog/account name interpolation into HTML, no network caching or speculative grades.
export function renderGradebook(container,entries,{lang='sk',icons={}}={}) {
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
 if(!entries.length)entryPanel.append(node('p',tr('Zatiaľ nemáte žiadny zverejnený zápis.','No published entries yet.')));
 function countBox(kind,n) {
  const box=node('div',null,'gradebook-count-v1 gradebook-count-'+kind); const label=kind==='pig'?tr('Ešte trénujeme','Still practising'):tr('Včeličky','Bees');
  const img=icons[kind]?.();if(img){img.setAttribute('aria-hidden','true');box.append(img)}
  box.append(node('strong',String(n)),node('span',label));return box;
 }
 for(const entry of entries){
  const card=node('article',null,'gradebook-card-v1');
  const date=new Intl.DateTimeFormat(en?'en-GB':'sk-SK',{dateStyle:'long',timeZone:'UTC'}).format(new Date(entry.date+'T12:00:00Z'));
  card.append(node('h2',date));const counts=entryCounts(entry),rail=node('div',null,'gradebook-counts-v1');
  if(counts.pig)rail.append(countBox('pig',counts.pig));if(counts.bee)rail.append(countBox('bee',counts.bee));if(rail.children.length)card.append(rail);
  if(entry.day_bee)card.append(node('p',tr('Pochvala za dnešnú návštevu.','Praise for today’s visit.')));
  for(const [id,sk,english] of subjects){
   const value=entry.marks[id];if(!value)continue;
   const line=node('p',null,'gradebook-subject-line-v1');line.append(node('strong',tr(sk,english)),node('span',value.mark==='bee'?tr('Včelička','Bee'):tr('Ešte trénujeme','Still practising')));
   card.append(line);if(value.note?.trim())card.append(node('p',value.note,'gradebook-note-v1'));
  }
  if(entry.note.trim()){card.append(node('h3',tr('Poznámka zo škôlky','Note from daycare')),node('p',entry.note,'gradebook-note-v1'))}
  if(!counts.bee&&!counts.pig&&!counts.notes)card.append(node('p',tr('Absolvovaná návšteva bez hodnotenia.','Completed visit without a grade.')));
  entryPanel.append(card);
 }
 for(const [,sk,english] of subjects)subjectPanel.append(node('p',tr(sk,english),'gradebook-card-v1'));
 for(const item of subjectReport(entries)){
  const card=node('article',null,'gradebook-card-v1');card.append(node('h2',tr(item.sk,item.en)));
  card.append(node('p',item.status==='none'?tr('Zatiaľ nehodnotené','Not assessed yet'):tr(item.bees+' '+(item.bees===1?'včelička':item.bees>=2&&item.bees<=4?'včeličky':'včeličiek')+' z '+item.count+' '+(item.count===1?'hodnotenia':'hodnotení'),item.bees+' '+(item.bees===1?'bee':'bees')+' from '+item.count+' '+(item.count===1?'assessment':'assessments'))));
  if(item.status==='small-sample')card.append(node('small',tr('Málo pozorovaní','Too few observations')));
  if(item.ungraded)card.append(node('small',tr(item.ungraded+' bez hodnotenia',item.ungraded+' without a grade')));
  reportPanel.append(card);
 }
 return {dispose:()=>container.replaceChildren()};
}
