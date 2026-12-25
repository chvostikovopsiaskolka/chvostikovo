import {createAppUsage} from './app-usage-v1.mjs';
import {mountUsagePreference} from './app-usage-ui-v1.mjs';
export function installCustomerUsage({doc=document,session,ready,pilot,rpc,language,day}){
 const win=doc.defaultView,settings=doc.getElementById('menuSettingsGroup'),rows=settings?.querySelector('.customer-menu-rows');
 if(!rows)throw Error('Missing customer settings mount');
 let render=()=>{},disposed=false,queued=false,last=null,lastPreference=null,activeSettings=settings;
 const visible=()=>doc.visibilityState==='visible'&&ready()&&!!session()?.userId;
 const usage=createAppUsage({session,rpc,visible,day,render:v=>{lastPreference=v;render(v)}});
 render=mountUsagePreference(rows,usage.choose,language);
 const card=rows.querySelector('.app-usage-preference-v1');
 function section(){
  if(!visible())return null;
  if(doc.getElementById('customerPassportPageV500'))return 'passport';
  const chat=doc.getElementById('supportChatModalV52'); if(chat&&!chat.classList.contains('hidden'))return 'messages';
  if(!doc.getElementById('gradebookTab')?.classList.contains('hidden')&&doc.getElementById('gradebookTab'))return 'gradebook';
  const booking=doc.getElementById('bookingTab');
  if(booking&&!booking.classList.contains('hidden'))return doc.documentElement.dataset.bellaScreen==='reservations'?'reservations':'overview';
  return 'app_open';
 }
 function notify(){
  if(disposed||queued)return;queued=true;queueMicrotask(async()=>{queued=false;if(disposed)return;
   const id=session()?.userId??null;
   if(last!==id){usage.clear();last=id}
   if(!visible()||!pilot())return;
   const x=section();if(x)await usage.entered(x);
  });
 }
 // Existing surface changes only; no subtree-wide mutation observer or polling.
 const observer=new win.MutationObserver(changes=>{
  for(const m of changes){for(const node of m.addedNodes||[]){if(node.id==='supportChatModalV52')observer.observe(node,{attributes:true,attributeFilter:['class']});}}
  if(changes.some(m=>m.type==='attributes'||[...m.addedNodes,...m.removedNodes].some(n=>['customerPassportPageV500','supportChatModalV52'].includes(n.id))))notify();
 });
 for(const id of ['appView','bookingTab','gradebookTab','supportChatModalV52']){const el=doc.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['class']});}
 observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-bella-screen']});
 // Passport root is mounted directly into body.
 observer.observe(doc.body,{childList:true});
 function onVisible(){if(visible()&&pilot())void usage.refresh().then(notify);else notify();}
 function onSettings(){if(activeSettings.open&&visible())void usage.refresh();}
 function mountSettings(target){
  if(disposed||!target||!card)return;
  if(activeSettings!==target){activeSettings.removeEventListener('toggle',onSettings);activeSettings=target;activeSettings.addEventListener('toggle',onSettings);}
  if(card.parentElement!==target)target.append(card);if(lastPreference)render(lastPreference);if(target.open)onSettings();
 }
 doc.addEventListener('visibilitychange',onVisible); settings.addEventListener('toggle',onSettings);
 const dockSettings=doc.querySelector('#bookingDockMenuV485 [data-app-usage-target]');if(dockSettings)mountSettings(dockSettings);
 notify();
 return Object.freeze({notify,mountSettings,clear(){last=null;usage.clear()},dispose(){disposed=true;observer.disconnect();doc.removeEventListener('visibilitychange',onVisible);activeSettings.removeEventListener('toggle',onSettings);usage.clear();card?.remove();}});
}
