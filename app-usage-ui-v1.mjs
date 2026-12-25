import {normalizeUsageSummary} from './app-usage-v1.mjs';
function element(doc,tag,txt,cls=''){const e=doc.createElement(tag);if(txt!==null)e.textContent=txt;if(cls)e.className=cls;return e;}
const labels={app_open:'Aktívne účty',overview:'Prehľad',reservations:'Rezervácie',passport:'Preukaz psíka',messages:'Správy',gradebook:'Žiacka knižka'};
export function mountUsagePreference(root,choose,language=()=> 'sk'){
 const doc=root.ownerDocument;const card=element(doc,'section',null,'app-usage-preference-v1');card.hidden=true;
 const heading=element(doc,'h3','');const detail=element(doc,'p','');const status=element(doc,'p','');status.role='status';
 const options=element(doc,'div',null,'app-usage-consent-options-v1');
 const yes=element(doc,'button','');yes.type='button';const no=element(doc,'button','');no.type='button';
 yes.onclick=()=>void choose(true);no.onclick=()=>void choose(false);
 options.append(yes,no);card.append(heading,detail,status,options);root.append(card);
 return function render(v){
  const en=language()==='en';const tr=(a,b)=>en?b:a;
  card.hidden=!v.eligible&&v.consent===null&&!v.withdrawPending;
  heading.textContent=tr('Pomôžte nám zlepšiť appku','Help us improve the app');
  detail.textContent=tr('Voliteľné meranie otvorenia appky a jej sekcií. Údaje sú uložené v pseudonymnej podobe 35 dní. V admine vidíme iba súhrny. Bez údajov o psíkoch, textov, reklám či externého sledovania. Súhlas môžete kedykoľvek vypnúť.','Optional measurement of app and section use. Pseudonymous data is retained for 35 days. Admin sees only aggregates. No dog details, message content, ads or third-party tracking. You can withdraw at any time.');
  yes.textContent=tr('Povoliť','Allow');no.textContent=tr('Nepovoliť','Do not allow');
  // Same visual weight; neither choice is preselected.
  yes.hidden=!v.eligible||v.consent===true;no.hidden=v.consent===false&&!v.withdrawPending;
  if(v.withdrawPending)no.textContent=tr('Skúsiť vypnúť znova','Retry withdrawal');
  else if(v.consent===true)no.textContent=tr('Vypnúť meranie','Turn off measurement');
  yes.disabled=!!v.pending;no.disabled=!!v.pending;
  status.textContent=v.pending?tr('Ukladám…','Saving…'):v.error?tr('Zmenu sa nepodarilo potvrdiť. Skúste znova.','Could not confirm the change. Try again.'):v.consent===true?tr('Meranie povolené','Measurement enabled'):v.consent===false?tr('Meranie vypnuté','Measurement off'):'';
 };
}
export function mountAdminUsage(root,read){
 const doc=root.ownerDocument;
 const panel=element(doc,'section',null,'t266-panel app-usage-admin-v1');
 const header=element(doc,'div',null,'t266-title');const h=element(doc,'h3','Používanie zákazníckej appky');header.append(h);
 const notice=element(doc,'p','Voliteľná analytika iba pre účty, ktoré udelili súhlas. Nejde o dochádzku ani návštevnosť webu.');
 const status=element(doc,'p','');status.role='status';
 const body=element(doc,'div',null);
 const refresh=element(doc,'button','Načítať prehľad');refresh.type='button';
 panel.append(header,notice,refresh,status,body);root.append(panel);
 let revision=0;
 function clear(){revision++;body.replaceChildren();status.textContent='';refresh.disabled=false;}
 async function load(){
  const rev=++revision;refresh.disabled=true;body.replaceChildren();status.textContent='Načítavam…';
  try{
   const data=normalizeUsageSummary(await read());if(rev!==revision)return;
   if(!data)throw Error('invalid response');
   if(!data.enabled){status.textContent='Meranie zatiaľ nie je aktivované.';return;}
   status.textContent='Pilot • '+(data.asOf||'')+' • — = menej než 3 účty, nie nula.';
   const table=element(doc,'table',null,'app-usage-summary-v1'),thead=element(doc,'thead',null),tr=element(doc,'tr',null);
   for(const cap of ['Sekcia','Dnes','7 dní','30 dní']){const th=element(doc,'th',cap);th.scope='col';tr.append(th);}
   thead.append(tr);table.append(thead);const tbody=element(doc,'tbody',null);
   for(const row of data.rows){const r=element(doc,'tr',null),th=element(doc,'th',labels[row.section]);th.scope='row';r.append(th);for(const n of row.counts){const td=element(doc,'td',n===null?'—':String(n));if(n===null)td.setAttribute('aria-label','Menej než 3 účty');r.append(td);}tbody.append(r);}
   table.append(tbody);body.append(table);
  }catch{if(rev===revision)status.textContent='Analytiku sa nepodarilo načítať.';}
  finally{if(rev===revision)refresh.disabled=false;}
 }
 refresh.onclick=()=>void load();return {load,clear};
}
