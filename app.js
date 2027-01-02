
function createCompactChatLayout(modal,card,thread,input){
 let frame=0,preferred=0,baselineHeight=0,stickToBottom=true;
 const nearBottom=()=>thread.scrollHeight-thread.scrollTop-thread.clientHeight<90;
 function latest(){requestAnimationFrame(()=>{thread.scrollTop=thread.scrollHeight;stickToBottom=true})}
 function resizeInput(){
  const keep=stickToBottom||nearBottom();
  input.style.height='0px';
  const style=getComputedStyle(input),line=parseFloat(style.lineHeight)||24;
  const padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom),border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
  const max=line*3+padding+border;
  input.style.height=Math.min(input.scrollHeight+border,max)+'px';
  input.style.overflowY=input.scrollHeight+border>max?'auto':'hidden';
  if(keep)latest();
 }
 function layout(force=false){
  frame=0;if(!force&&modal.classList.contains('hidden'))return;
  const v=window.visualViewport;
  const h=Math.max(200,Math.round(v?.height||innerHeight||document.documentElement.clientHeight));
  const top=Math.max(0,Math.round(v?.offsetTop||0));
  baselineHeight=Math.max(baselineHeight,h);
  const keyboardOpen=baselineHeight-h>80;
  modal.dataset.chatKeyboard=String(keyboardOpen);
  const bellinTyping=keyboardOpen&&modal.hasAttribute('data-bellin-aria-chat');
  const topGap=keyboardOpen?8:12,bottomGap=bellinTyping?0:keyboardOpen?18:12;
  if(!preferred){
    const full=Math.max(document.documentElement.clientHeight||0,innerHeight||0,baselineHeight,h);
    preferred=Math.min(560,Math.max(320,full*.56));
  }
  const cardHeight=Math.min(preferred,Math.max(180,h-topGap-bottomGap));
  const cardTop=top+(bellinTyping?Math.max(topGap,h-cardHeight):Math.max(topGap,Math.round((h-cardHeight)/2)));
  modal.style.setProperty('--chat-card-top',cardTop+'px');
  modal.style.setProperty('--chat-card-height',cardHeight+'px');
  if(stickToBottom||document.activeElement===input)latest();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>layout(false))}
 thread.addEventListener('scroll',()=>{stickToBottom=nearBottom()},{passive:true});
 input.addEventListener('input',resizeInput);
 input.addEventListener('focus',()=>{stickToBottom=true;schedule();latest()});
 input.addEventListener('blur',schedule);
 window.visualViewport?.addEventListener('resize',schedule);
 window.visualViewport?.addEventListener('scroll',schedule);
 window.addEventListener('resize',schedule);
 modal.addEventListener('touchmove',event=>{
  const target=event.target;
  if(thread.contains(target)||input.contains(target))return;
  event.preventDefault();
 },{passive:false});
 return {
  prepare(){preferred=0;baselineHeight=0;stickToBottom=true;layout(true)},
  open(){layout(true);resizeInput();latest();schedule()},
  close(){input.blur();if(frame)cancelAnimationFrame(frame);frame=0;modal.style.removeProperty('--chat-card-top');modal.style.removeProperty('--chat-card-height')},
  resizeInput,latest
 };
}
(function preservePhoneLayout(){
    // Screen dimensions remain stable when the keyboard opens or the phone rotates.
    if (matchMedia('(pointer:coarse)').matches) {
      const portraitWidth = Math.min(screen.width, screen.height);
      if (portraitWidth >= 280 && portraitWidth <= 520) {
        document.documentElement.style.setProperty('--phone-portrait-width', portraitWidth + 'px');
        document.documentElement.classList.add('phone-portrait-layout');
      }
    }

})();
'use strict';

/* v30: hard zoom lock for installed customer PWA on iOS */
(function customerPwaZoomLockV30(){
  const standalone=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true;
  const isiOS=/iphone|ipad|ipod/i.test(navigator.userAgent); if(!standalone||!isiOS||window.__chvostikovoCustomerZoomLockV30)return;
  window.__chvostikovoCustomerZoomLockV30=true;
  const viewport=document.querySelector('meta[name="viewport"]');
  if(viewport)viewport.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  document.documentElement.style.touchAction='pan-x pan-y';
  document.body?.style.setProperty('touch-action','pan-x pan-y');
  const blockMultiTouch=e=>{if(e.touches&&e.touches.length>1)e.preventDefault()};
  document.addEventListener('touchstart',blockMultiTouch,{passive:false,capture:true});
  document.addEventListener('touchmove',blockMultiTouch,{passive:false,capture:true});
  ['gesturestart','gesturechange','gestureend'].forEach(type=>document.addEventListener(type,e=>e.preventDefault(),{passive:false,capture:true}));
  let tapStart=null,lastTap=null;
  document.addEventListener('touchstart',e=>{const t=e.touches[0];tapStart=e.touches.length===1?{x:t.clientX,y:t.clientY,moved:false}:null},{passive:true,capture:true});
  document.addEventListener('touchmove',e=>{const t=e.touches[0];if(tapStart&&t&&(Math.abs(t.clientX-tapStart.x)>8||Math.abs(t.clientY-tapStart.y)>8))tapStart.moved=true},{passive:true,capture:true});
  document.addEventListener('touchend',e=>{const start=tapStart;tapStart=null;if(!start||start.moved){lastTap=null;return}const now=Date.now();if(lastTap&&now-lastTap.at<280&&Math.abs(start.x-lastTap.x)<20&&Math.abs(start.y-lastTap.y)<20&&e.cancelable)e.preventDefault();lastTap={...start,at:now}},{passive:false,capture:true});
  document.addEventListener('touchcancel',()=>{tapStart=null;lastTap=null},{passive:true,capture:true});
})();
// Approved canonical terms 1.1; dormant until the server returns this exact active identity.
window.customerReleaseOnboardingConfigV1={"version":"1.1","effectiveDate":"2027-01-01","hash":"186af0b960872fd1dadb2bdadd222a113c9dc351ffd72c0f64a108ae021994c0","title":"Podmienky psej škôlky Chvostíkovo","paragraphs":[{"text":"1. Zdravotný stav psa","bold":[[0,21]]},{"text":"Majiteľ je povinný pravdivo a včas informovať Chvostíkovo o zdravotnom stave psa, jeho ochoreniach, alergiách, zdravotných obmedzeniach, užívaných liekoch a ďalších skutočnostiach, ktoré môžu ovplyvniť jeho pobyt v škôlke. Vďaka tomu môžeme priebeh dňa prispôsobiť jeho potrebám.","bold":[[19,80]]},{"text":"Psík musí byť v dobrom zdravotnom stave, bez prenosných infekčných ochorení a schopný bezpečne sa zúčastňovať kolektívnych aktivít. Hárajúce feny do škôlky neprijímame.","bold":[[41,75],[132,168]]},{"text":"Ak sa pred pobytom alebo počas neho prejavia zdravotné ťažkosti, príznaky infekčného ochorenia alebo iný stav, pri ktorom nie je vhodné pokračovať v kolektívnom pobyte, Chvostíkovo môže podľa okolností upraviť alebo v daný deň ukončiť pobyt psa a kontaktovať jeho majiteľa.","bold":[[202,272]]},{"text":"2. Pobyt v kolektíve a zodpovednosť","bold":[[0,35]]},{"text":"Majiteľ berie na vedomie, že psia škôlka je kolektívne prostredie, v ktorom dochádza k prirodzenej interakcii medzi psami, spoločnej hre, pohybu a vzájomnému kontaktu. Chvostíkovo zabezpečuje počas pobytu psov primeraný dohľad a prijíma opatrenia na predchádzanie konfliktom a minimalizovanie rizika zranenia.","bold":[[210,226]]},{"text":"Aj pri riadnom dohľade však môže dôjsť k náhlej a nepredvídateľnej reakcii psa, konfliktu medzi psami, škrabnutiu, odrenine, pohryzeniu alebo inému zraneniu.","bold":[[41,78]]},{"text":"Prevádzkovateľ psej škôlky Chvostíkovo nenesie zodpovednosť za zranenie alebo škodu, ktorá vznikne v dôsledku bežnej a nepredvídateľnej interakcie psov v kolektíve, pokiaľ bol zo strany dohliadajúceho personálu zabezpečený primeraný dohľad a dodržané bezpečnostné postupy.","bold":[[110,163],[223,239],[242,271]]},{"text":"Toto ustanovenie sa nevzťahuje na prípady, keď by k udalosti došlo v dôsledku zanedbania primeraného dohľadu, porušenia bezpečnostných povinností alebo iného pochybenia prevádzkovateľa alebo dohliadajúceho personálu.","bold":[[78,215]]},{"text":"Majiteľ je povinný pravdivo informovať Chvostíkovo o známych prejavoch agresie, konfliktnom správaní, strážení zdrojov alebo iných okolnostiach, ktoré môžu mať vplyv na bezpečnosť psa, ostatných psov alebo personálu.","bold":[[51,118]]},{"text":"3. Hygiena","bold":[[0,10]]},{"text":"Psík by mal mať základné hygienické návyky v interiéri. Majiteľ je povinný psa pred ranným príchodom do škôlky primerane vyvenčiť.","bold":[[5,54],[67,129]]},{"text":"4. Očkovanie a prevencia","bold":[[0,24]]},{"text":"Psík musí mať platné očkovanie proti besnote, infekčným ochoreniam (DHPPi+L) a kotercovému kašľu. Psík musí byť pravidelne odčervovaný a chránený proti vonkajším parazitom. Pri úvodnej návšteve je majiteľ povinný preukázať platnosť požadovaných očkovaní očkovacím preukazom. Pri registrácii v zákazníckej aplikácii majiteľ zároveň zadá dátumy platnosti povinných očkovaní a nahrá fotografie očkovacieho preukazu, aby bolo možné údaje priebežne evidovať a kontrolovať. Ak očkovania nie sú platné, Chvostíkovo môže ďalšiu návštevu psa dočasne pozastaviť.","bold":[[14,96],[112,171],[213,273],[331,411],[468,552]]},{"text":"5. Správanie psa","bold":[[0,16]]},{"text":"Psík musí byť socializovaný, zvládnuteľný a nekonfliktný voči ľuďom aj ostatným psom. Do kolektívu neprijímame agresívne psy, psy s neprimeranými prejavmi agresie alebo psy, ktorých správanie predstavuje neprimerané riziko pre ostatných psov alebo personál. Majiteľ je povinný oznámiť všetky známe problémy so správaním psa, najmä agresiu, výrazné stráženie zdrojov, opakované napádanie iných psov alebo inú okolnosť, ktorá môže ovplyvniť bezpečný pobyt v kolektíve. Ak sa počas pobytu prejaví správanie nezlučiteľné s bezpečnou prevádzkou škôlky, Chvostíkovo môže pobyt psa v daný deň ukončiť. Pri závažnom alebo opakovanom problematickom správaní si Chvostíkovo vyhradzuje právo ďalšie návštevy psa pozastaviť alebo psa zo škôlky natrvalo vylúčiť.","bold":[[14,84],[86,258],[269,323],[681,748]]},{"text":"6. Veterinárne ošetrenie","bold":[[0,24]]},{"text":"V prípade náhleho zhoršenia zdravotného stavu, úrazu alebo inej situácie vyžadujúcej pozornosť Chvostíkovo neodkladne kontaktuje majiteľa a podľa závažnosti situácie zváži ďalšie potrebné kroky. Ak zdravotný stav psa vyžaduje veterinárne ošetrenie alebo bezodkladný presun na veterinárne pracovisko, majiteľ potvrdením týchto podmienok udeľuje Chvostíkovu súhlas so zabezpečením prevozu psa k veterinárnemu lekárovi a potrebného veterinárneho ošetrenia. Ak sa majiteľa nepodarí včas zastihnúť a zdravotný stav psa neumožňuje odklad, Chvostíkovo môže zabezpečiť potrebné veterinárne ošetrenie aj bez jeho okamžitej prítomnosti. Náklady na veterinárne ošetrenie znáša majiteľ psa, pokiaľ nevznikli v dôsledku konania, za ktoré zodpovedá Chvostíkovo.","bold":[[95,195],[336,677]]},{"text":"7. Rezervácia miesta a zrušenie rezervácie","bold":[[0,42]]},{"text":"Miesto v škôlke je potrebné rezervovať vopred prostredníctvom zákazníckej aplikácie alebo po dohode s Chvostíkovom. Kapacita škôlky je obmedzená a potvrdením rezervácie je pre konkrétneho psa rezervované miesto na daný deň.","bold":[[28,45]]},{"text":"Ak sa psík rezervovaného pobytu nemôže zúčastniť, majiteľ je povinný rezerváciu zrušiť najneskôr do 19:00 hod. dňa pred plánovanou návštevou.","bold":[[87,140]]},{"text":"Po 19:00 hod. sa rezervácia považuje za záväznú a Chvostíkovo počíta s účasťou psa a drží pre neho rezervované miesto. Ak sa pes následne návštevy nezúčastní, rezervovaný vstup sa považuje za využitý.","bold":[[0,47],[159,199]]},{"text":"Vo výnimočných prípadoch, najmä pri náhlom ochorení psa, úraze alebo inej závažnej nepredvídateľnej udalosti, môže Chvostíkovo neskoré zrušenie rezervácie posúdiť individuálne a rozhodnúť, že vstup nebude považovaný za využitý.","bold":[[127,175]]},{"text":"8. Permanentka","bold":[[0,14]]},{"text":"Permanentka je neprenosná a je viazaná na konkrétneho psa. Dvaja psíkovia z jednej rodiny, ktorí sú evidovaní v škôlke, môžu po dohode využívať jednu permanentku s 10 spoločnými vstupmi.","bold":[[0,25],[164,185]]},{"text":"Prvú permanentku je možné zakúpiť až po troch absolvovaných návštevách psíka v škôlke. Permanentka je určená pre pravidelnú dochádzku.","bold":[[37,70],[113,133]]},{"text":"Cena 10-vstupovej permanentky je 200 €.","bold":[[0,39]]},{"text":"Platnosť permanentky je 5 týždňov od prvého využitého vstupu. Platnosť teda nezačína dňom zakúpenia, ale dňom, keď je z nej prvýkrát použitý vstup. Nevyužité vstupy po skončení platnosti prepadávajú.","bold":[[0,61],[148,199]]},{"text":"Permanentky zakúpené pred 1. 1. 2027, ako aj existujúce permanentky bez spoľahlivo evidovaného dátumu zakúpenia, zostávajú v platnosti podľa pôvodne dohodnutých podmienok.","bold":[[135,170]]},{"text":"9. Vyzdvihnutie a odvoz psa","bold":[[0,27]]},{"text":"Služba vyzdvihnutia alebo odvozu psa je dostupná po predchádzajúcej rezervácii a v závislosti od aktuálnej kapacity Chvostíkova. Aktuálna cena služby je uvedená v platnom cenníku.","bold":[[49,78],[153,178]]},{"text":"10. Záverečné ustanovenia","bold":[[0,25]]},{"text":"Majiteľ potvrdením týchto podmienok vyhlasuje, že si ich prečítal, porozumel im a súhlasí s nimi. Podmienky sa vzťahujú na psa alebo psov priradených k jeho zákazníckemu účtu, pri ktorých boli podmienky potvrdené. Chvostíkovo môže podmienky primerane aktualizovať. V prípade zmeny, ktorá má vplyv na práva alebo povinnosti majiteľa, môže byť majiteľ pri ďalšom použití zákazníckej aplikácie vyzvaný na potvrdenie novej verzie podmienok.","bold":[[57,96],[402,435]]}],"baselines":[{"version":"2026-10-03","hash":"d484212c87891e1ff69d206238f79fa3b021fbeb4afec043d82dafda37aa442d","sk":["Článok 1: Spresnili sme povinnosť informovať nás o zdravotnom stave psíka a podmienku pobytu bez prenosných infekčných ochorení.","Článok 2: Znenie zostáva rovnaké; zvýraznili sme primeraný dohľad, prirodzené riziká kolektívu a zodpovednosť.","Článok 6: Doplnili sme súhlas so zabezpečením prevozu k veterinárovi a potrebného veterinárneho ošetrenia; pri neodkladnom stave môžeme zabezpečiť ošetrenie aj bez okamžitej prítomnosti majiteľa.","Článok 8: Nová 10-vstupová permanentka stojí 200 € a platí 5 týždňov od prvého využitia. Upravili sme aj spoločnú permanentku a pravidlo prvých troch návštev. Staršie permanentky a permanentky bez spoľahlivého dátumu zostávajú podľa pôvodných podmienok."],"en":["Article 1: We clarified the duty to tell us about your dog's health and the requirement to be free of transmissible infectious diseases.","Article 2: The wording is unchanged; we highlighted reasonable supervision, natural group risks and responsibility.","Article 6: We added consent to arrange transport to a vet and necessary treatment; in an urgent situation care can be arranged without the owner's immediate presence.","Article 8: A new 10-visit pass costs €200 and lasts five weeks from first use. Shared passes and the first three visits rule are clarified. Older passes and passes without a reliable purchase date retain their original terms."]}]};
const APP_BUILD='v635';
const APP_VERSION='2.0.308';
// Optional tactile feedback. No native dependency and no failure if vibration is unavailable.
function customerHapticV476(ms){try{if(!document.hidden&&typeof navigator.vibrate==='function')navigator.vibrate(ms)}catch(_){}}
// Keep the collector's dated build contract while the menu displays APP_BUILD.
// Only optional analytics RPCs use this captured transport; ordinary app diagnostics remain unchanged.
const appUsageFetchV1=typeof window.fetch==='function'?window.fetch.bind(window):null;
const APP_TELEMETRY_BUILD='20261023-customer-'+APP_BUILD;
const CUSTOMER_IOS_V171=(()=>{
  const ua=navigator.userAgent||'';
  const iOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  document.documentElement.classList.toggle('customer-ios-v171',iOS);
  return iOS;
})();
// iOS home-screen badge follows unread customer data, not the number of received pushes.
const CUSTOMER_BADGE_EXCLUDED_V186=new Set(['staff_message_customer','customer_message_admin','pass_request_admin','pass_interest_registered','vet_appointment_before','weekly_booking_reminder','weekly_booking_reminder_test','announcement_push']);
function customerUnreadBadgeCountV186(){
  if(!state.session||!state.data)return null;
  const messages=(state.data.messages||[]).filter(m=>m.sender_role==='staff'&&!m.read_at).length;
  const notices=(state.data.notifications||[]).filter(n=>!n.read_at&&!CUSTOMER_BADGE_EXCLUDED_V186.has(n.notification_type)&&careNotificationIsCurrent(n)).length;
  return messages+notices;
}
async function setCustomerAppBadgeV186(count){
  if(!CUSTOMER_IOS_V171)return;
  const safe=Math.max(0,Math.floor(Number(count)||0));
  try{
    if(safe>0&&'setAppBadge' in navigator)await navigator.setAppBadge(safe);
    else if(safe===0&&'clearAppBadge' in navigator)await navigator.clearAppBadge();
    else if(safe===0&&'setAppBadge' in navigator)await navigator.setAppBadge(0);
  }catch(_){}
  if(!('serviceWorker' in navigator))return;
  try{
    const message={type:'SET_CUSTOMER_BADGE_COUNT_V186',count:safe,updatedAt:Date.now()};
    if(navigator.serviceWorker.controller)navigator.serviceWorker.controller.postMessage(message);
    else (await navigator.serviceWorker.ready).active?.postMessage(message);
  }catch(_){}
}
function syncCustomerAppBadgeV186(){
  const count=customerUnreadBadgeCountV186();
  if(count!==null)void setCustomerAppBadgeV186(count);
}
async function clearCustomerAppBadgeV171(){await setCustomerAppBadgeV186(0);}


const termsVersionLabel=version=>window.customerTermsVersionLabel(version);
const TERMS_ACCEPTANCE_TEXT='Potvrdzujem, že som si Podmienky psej škôlky Chvostíkovo prečítal/a, ich obsahu rozumiem a súhlasím s nimi.';
const CUSTOMER_PUBLIC_URL='https://app.chvostikovo.sk/';
const CUSTOMER_EMAIL_CONFIRM_URL=CUSTOMER_PUBLIC_URL+'email-confirmed.html';
const SUPABASE_URL='https://tlhcqwsluyqpywymjoxn.supabase.co';
const SUPABASE_KEY='sb_publishable_43vD4AvQwchu1V2MwDbniA_j2tLiLi_';
const API=SUPABASE_URL+'/functions/v1/customer-portal-api';
const PUSH_API=SUPABASE_URL+'/functions/v1/admin-push';
const VAPID='BCFhf2kRc1P8blGDHKugmyBhCOfa-x8qbYSMo_qeO-650GSxg3I6naMHVqFTs7UOrTXotemfg9LhNElm56Zhv6k';
const SESSION_KEY='chvostikovo_customer_session';
const REMEMBER_LOGIN_CHOICE_KEY='chvostikovo_customer_remember_choice';
const PASSWORD_MIN_MESSAGE='Minimálne 8 znakov, malé a veľké písmeno a aspoň 1 číslica.';
const PASSWORD_STRONG_RE=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
let state={data:null,session:null,storage:localStorage,selectedDogId:null,activeTab:'booking',pushChecked:false,pushEnabled:false};
try{window.ChvoTelemetry?.init({app:'customer',build:APP_TELEMETRY_BUILD,base:SUPABASE_URL,key:SUPABASE_KEY,getToken:()=>state.session?.access_token||'',isReady:()=>document.getElementById('loading')?.classList.contains('hidden')===true,getSurface:()=>{
 if(!document.getElementById('supportChatModalV52')?.classList.contains('hidden'))return 'messages';
 if(!document.getElementById('dogDetailsModal')?.classList.contains('hidden'))return 'dog-details';
 const picker=document.getElementById('bookingPickerV37');
 if(picker&&!picker.classList.contains('hidden')&&!picker.hasAttribute('data-bellin-inline'))return 'reservations';
 return state.activeTab==='menu'?'menu':'overview';
}});}catch(_){}
// One concurrent read for onboarding, settings and rules; never share account state.
let customerTermsReadV146=null;
let bootstrapInFlight=null,lastResumeRefresh=0;
let customerBootAttemptsV423=0,customerLastApiTimingV423=null,customerResumeStartedV423=0;
function customerStartupTimingV423(timing){
  const ua=navigator.userAgent||'',browser=ua.match(/(SamsungBrowser|Firefox|Edg|Chrome|Version)\/(\d+)/);
  const record={...timing,build:APP_BUILD,platform:/Android/.test(ua)?'Android':/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iOS':'desktop',browser:browser?browser[1]+'/'+browser[2]:'Other'};
  window.__chvoStartupTimingV423=record;
  // Local, bounded and anonymous. Server RUM requires a separately verified collector contract.
  window.__chvoStartupHistoryV423=[...(window.__chvoStartupHistoryV423||[]).slice(-9),record];
  try{window.ChvoTelemetry?.startup?.(record)}catch(_){}
}
// v392: Retry one transient transport failure on authenticated read-only GETs.
// Never repeat mutations, mask HTTP failures, or cross a logout/account change.
async function customerReadJsonV391(url,ownerId){
  if(!ownerId)throw new Error('Najprv sa prihláste.');
  let firstError=null;
  for(let attempt=0;attempt<2;attempt++){
    if(!state.session||state.session.user?.id!==ownerId)throw Object.assign(new Error('Účet sa zmenil.'),{code:'session_changed'});
    if(attempt){
      if(navigator.onLine===false||document.visibilityState==='hidden')throw firstError;
      await new Promise(resolve=>setTimeout(resolve,450));
      if(!state.session||state.session.user?.id!==ownerId)throw Object.assign(new Error('Účet sa zmenil.'),{code:'session_changed'});
      if(navigator.onLine===false||document.visibilityState==='hidden')throw firstError;
    }
    const session=await ensureCustomerSessionV357();
    if(session.user?.id!==ownerId)throw Object.assign(new Error('Účet sa zmenil.'),{code:'session_changed'});
    try{
      const response=await fetch(url,{method:'GET',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token},cache:'no-store'});
      const raw=await response.text();
      return {response,rows:response.ok?(raw?JSON.parse(raw):[]):null};
    }catch(error){
      if(attempt||!['TypeError','NetworkError'].includes(error?.name)||navigator.onLine===false||document.visibilityState==='hidden')throw error;
      firstError=error;
    }
  }
}

async function readActiveCustomerTermsV146(force=false){
  if(!state.session)return null;
  if(customerSessionNeedsRefreshV357()||sessionRefreshInFlight)await ensureCustomerSessionV357();
  const session=state.session;
  const key=String(session.user?.id||'')+'|'+session.access_token;
  const current=customerTermsReadV146;
  if(current?.key===key&&(current.pending||(!force&&Date.now()-current.at<60000)))return current.promise;
  const entry={key,at:Date.now(),pending:true,promise:null};
  entry.promise=(async()=>{
    const now=new Date().toISOString();
    const {response,rows}=await customerReadJsonV391(SUPABASE_URL+'/rest/v1/portal_terms_documents?active=eq.true&effective_from=lte.'+encodeURIComponent(now)+'&select=id,version,title,body,document_hash,effective_from&order=effective_from.desc&limit=1',session.user?.id);
    if(!response.ok)throw new Error('Pravidlá sa nepodarilo načítať.');
    return rows?.[0]||null;
  })();
  customerTermsReadV146=entry;
  try{return await entry.promise}catch(error){if(customerTermsReadV146===entry)customerTermsReadV146=null;throw error}finally{entry.pending=false}
}
const customerHooks={
  afterRenderPassSummary:[],
  afterRenderDog:[],
  afterRenderMessages:[],
  afterUpdateUnread:[],
  afterRenderStaff:[],
  afterApi:[],
  afterBootstrap:[],
  afterSwitchTab:[]
};
const customerRenderers={announcements:null,upcoming:null,days:null};
function addCustomerHook(name,fn){if(typeof fn==='function'&&customerHooks[name])customerHooks[name].push(fn)}
function runCustomerHooks(name,...args){for(const fn of customerHooks[name]||[]){try{fn(...args)}catch(error){console.warn('Customer hook failed',name,error)}}}

const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const skDate=v=>{if(!v)return'';try{return new Intl.DateTimeFormat('sk-SK',{day:'numeric',month:'numeric',year:'numeric'}).format(new Date(String(v).slice(0,10)+'T12:00:00'))}catch(_){return String(v)}};
const skDay=v=>{try{return new Intl.DateTimeFormat('sk-SK',{weekday:'long'}).format(new Date(v+'T12:00:00'))}catch(_){return''}};
const skTime=v=>{try{return new Intl.DateTimeFormat('sk-SK',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(v))}catch(_){return''}};
function bratislavaToday(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),map=Object.fromEntries(parts.map(x=>[x.type,x.value]));return map.year+'-'+map.month+'-'+map.day}
function dogAgeParts(birthDate,today=bratislavaToday()){if(!birthDate)return null;const b=String(birthDate).slice(0,10).split('-').map(Number),t=String(today).slice(0,10).split('-').map(Number);if(b.length!==3||t.length!==3||b.some(Number.isNaN)||t.some(Number.isNaN))return null;let months=(t[0]-b[0])*12+t[1]-b[1]-(t[2]<b[2]?1:0);if(months<0)return null;return{months,years:Math.floor(months/12)}}
function dogAgeText(birthDate,today){const age=dogAgeParts(birthDate,today);if(!age)return'';if(age.months<12){if(age.months===0)return'menej ako mesiac';if(age.months===1)return'1 mesiac';if(age.months>=2&&age.months<=4)return age.months+' mesiace';return age.months+' mesiacov'}if(age.years===1)return'1 rok';if(age.years>=2&&age.years<=4)return age.years+' roky';return age.years+' rokov'}
function toast(msg,duration=3300,tone=''){const el=$('toast');el.textContent=msg;el.toggleAttribute('data-booking-success',tone==='booking-success');if(tone==='booking-success'){const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','m5 12 4 4L19 6');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2.5');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');icon.append(path);el.prepend(icon);}el.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.add('hidden'),duration)}
function loading(on,finishColdBootstrap=false,skipBellinHold=false){const el=$('loading');if(!el)return;if(!on&&finishColdBootstrap&&!skipBellinHold&&window.deferBellinBootHide?.(()=>loading(false,true,true)))return;const inApp=!!on&&!$('appView')?.classList.contains('hidden');el.classList.toggle('in-app',inApp);el.classList.toggle('hidden',!on);if(!on){window.endBellinFirstPaint?.();window.finishBellinBoot?.(finishColdBootstrap);el.classList.remove('in-app');scheduleCustomerUpdateApply()}}
function box(type,msg){return `<div class="${type}-box">${esc(msg)}</div>`}
function authMessage(type,msg){$('authMessage').innerHTML=box(type,msg)}
function currentSession(){for(const s of [localStorage,sessionStorage]){try{const x=JSON.parse(s.getItem(SESSION_KEY)||'null');if(x?.access_token){if(window.__customerMaintenanceOwnerV1&&!window.__customerMaintenanceOwnerV1.permits(x)){window.__customerMaintenanceOwnerV1.lock();return null}state.storage=s;return x}}catch(_){}}return null}
function saveSession(s,remember=true){if(window.__customerMaintenanceOwnerV1&&!window.__customerMaintenanceOwnerV1.permits(s)){window.__customerMaintenanceOwnerV1.lock();throw Object.assign(new Error('Prihlásenie nie je dostupné.'),{sessionInvalid:true})}if(state.session?.user?.id!==s?.user?.id){window.ChvostikovoTheme?.clearBootArt?.();window.customerUsageReadyIdV1=null;window.customerUsageAdapterV1?.clear();window.clearGradebookPilotV1?.();window.ChvoCustomerOwnMediaV474?.release();window.customerBellaPilotClearV450?.();}state.storage=remember?localStorage:sessionStorage;state.storage.setItem(SESSION_KEY,JSON.stringify(s));(remember?sessionStorage:localStorage).removeItem(SESSION_KEY);state.session=s}
function clearSession(){window.customerReleaseInfoAbortV1?.();window.discardSupportChatV632?.();window.ChvostikovoTheme?.clearBootArt?.();window.clearGradebookPilotV1?.();window.clearPassportExtrasWarmV594?.();window.ChvoCustomerOwnMediaV474?.release();document.documentElement.classList.remove('customer-liquid-v364');window.customerGuideAbortV358?.();window.customerBulletinAbortV358?.();void clearCustomerAppBadgeV171();localStorage.removeItem(SESSION_KEY);sessionStorage.removeItem(SESSION_KEY);state.session=null;state.data=null;window.customerUsageReadyIdV1=null;window.customerUsageAdapterV1?.clear();vaccineRenewalQueueV470=null;window.customerBellaPilotClearV450?.();state.selectedDogId=0;clearVaccinationProofStageV104();stopCustomerLive();['passInterestConfirmationV44','schoolTermsModal','schoolRulesModalV55','dogDetailsModal','privacyInfoModal','waitingDogAssignmentModalV75','pushOnboardingModalV75','shareOnboardingModalV75','dogDetailsOnboardingModalV75','announcementModalV75','betaVersionModal'].forEach(id=>$(id)?.classList.add('hidden'));window.__customerOnboardingCompleteV75=false;window.__customerMaintenanceOwnerV1?.lock()}
async function authFetch(path,opts={}){if(window.__customerMaintenanceOwnerV1&&(/grant_type=password|\/auth\/v1\/(signup|recover)/.test(path)))throw new Error('Prihlásenie nie je dostupné.');const r=await fetch(SUPABASE_URL+path,{...opts,headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json',...(opts.headers||{})}});const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(_){data=txt}if(!r.ok){const error=new Error(data?.msg||data?.error_description||data?.message||'Požiadavka sa nepodarila.');error.status=r.status;error.code=data?.code||data?.error_code||'';if(error.code==='user_banned'||/user is banned/i.test(error.message))error.message='Prístup k účtu je zablokovaný. Kontaktujte Chvostíkovo.';throw error}return data}
let sessionRefreshInFlight=null,sessionRefreshOwnerV357=null;
// A suspended tab must adopt the token another tab rotated before using its copy.
function syncStoredCustomerSessionV441(){
  let stored;
  try{
    const raw=state.storage.getItem(SESSION_KEY);
    // An access-token-only in-memory session has no persisted refresh identity.
    // Keep that existing flow; the API still validates its token and privileges.
    if(!raw&&!state.session?.refresh_token)return false;
    stored=JSON.parse(raw||'null');
  }catch(_){return false}
  if(stored?.refresh_token===state.session?.refresh_token&&stored?.access_token===state.session?.access_token)return false;
  if(!stored?.access_token){clearSession();return true}
  // A different stored session is not the in-flight, server-confirmed token rotation.
  globalThis.window?.customerInvalidateProofSession?.();
  if(stored.user?.id!==state.session?.user?.id){const remember=state.storage===localStorage;if(window.__customerMaintenanceOwnerV1){window.__customerMaintenanceOwnerV1.lock();state.session=null;state.data=null;stopCustomerLive();window.__customerMaintenanceOwnerV1.reload();return true}clearSession();saveSession(stored,remember)}
  else state.session=stored;
  return true;
}
function customerSessionNeedsRefreshV357(session=state.session){
  if(!session?.access_token)return false;
  let expires=Number(session.expires_at);
  if(!Number.isFinite(expires)||expires<=0){
    try{const payload=session.access_token.split('.')[1];expires=Number(JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/'))).exp)}catch(_){expires=0}
  }
  // Local scheduling only. The server still validates the token and account.
  return expires>0&&expires*1000<=Date.now()+60000;
}
async function ensureCustomerSessionV357(){
  syncStoredCustomerSessionV441();
  const session=state.session;
  if(!session?.access_token)throw Object.assign(new Error('Najprv sa prihláste.'),{sessionInvalid:true});
  if(sessionRefreshInFlight&&sessionRefreshOwnerV357===session)await sessionRefreshInFlight;
  else if(customerSessionNeedsRefreshV357(session))await refreshSession();
  if(!state.session||state.session.user?.id!==session.user?.id)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});
  return state.session;
}
async function syncCustomerOwnerTermsV423(version){
  const account=state.session?.user?.id;
  const assertAccount=()=>{if(!account||state.session?.user?.id!==account)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'})};
  for(let attempt=0;attempt<2;attempt++){
    assertAccount();
    const session=await ensureCustomerSessionV357();assertAccount();
    const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_sync_owner_terms_v254',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_terms_version:version}),cache:'no-store'});
    assertAccount();
    if(response.status===401&&!attempt){if(state.session.access_token===session.access_token)await refreshSession();assertAccount();continue;}
    if(!response.ok)throw new Error('Potvrdené podmienky sa nepodarilo načítať. Skúste to znova.');
    const rows=await response.json();assertAccount();
    if(!Array.isArray(rows))throw new Error('Neplatná odpoveď pri načítaní podmienok.');
    window.seedCustomerTermsAcceptancesV396?.(account,version,rows);return rows;
  }
}
async function refreshSession(){
  syncStoredCustomerSessionV441();
  const previous=state.session;
  if(sessionRefreshInFlight&&sessionRefreshOwnerV357===previous)return sessionRefreshInFlight;
  if(!previous?.refresh_token)throw Object.assign(new Error('Prihlásenie vypršalo.'),{sessionInvalid:true});
  const token=previous.refresh_token,remember=state.storage===localStorage;
  const execute=async()=>{
    syncStoredCustomerSessionV441();
    if(state.session!==previous){if(state.session?.user?.id===previous.user?.id)return state.session;throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'})}
    let s;
    try{s=await authFetch('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:token})})}
    catch(error){syncStoredCustomerSessionV441();if(state.session!==previous){if(state.session?.user?.id===previous.user?.id)return state.session;throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'})}error.sessionInvalid=/^(refresh_token_not_found|refresh_token_already_used|invalid_grant|user_banned|session_not_found|session_expired)$/.test(error.code||'');error.authRefreshTransient=!error.sessionInvalid;throw error}
    syncStoredCustomerSessionV441();
    if(state.session!==previous&&state.session?.user?.id===previous.user?.id)return state.session;
    if(state.session!==previous)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});
    if(!s?.access_token||!s?.refresh_token)throw Object.assign(new Error('Server nevrátil úplnú reláciu. Skúste znova.'),{authRefreshTransient:true});
    saveSession(s,remember);
    // Only the completed, server-authorized rotation can continue a pilot draft.
    if(previous.user?.id===s.user?.id)globalThis.document?.getElementById?.('passportVaccineDialogV503')?.resumeProofSession?.(previous,s);
    startCustomerLive(true);return s;
  };
  // Web Locks are available in current Chromium/WebKit. The legacy fallback
  // still coalesces this page and reconciles storage before/after the request.
  const run=remember&&navigator.locks?.request?navigator.locks.request(SESSION_KEY+':refresh',execute):execute();
  sessionRefreshInFlight=run;sessionRefreshOwnerV357=previous;
  try{return await run}finally{if(sessionRefreshInFlight===run){sessionRefreshInFlight=null;sessionRefreshOwnerV357=null}}
}
// A quote is read-only: retry a broken transport once without repeating a booking write.
async function sharedQuoteResponseV265(opts){
  for(let attempt=0;attempt<2;attempt++){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    try{
      const response=await fetch(API,{...opts,signal:controller.signal});
      const text=await response.text();return {response,text};
    }catch(error){
      if(attempt===0&&navigator.onLine!==false)continue;
      throw new Error('Nepodarilo sa spojiť so škôlkou. Skontrolujte pripojenie a skúste rezerváciu znova.');
    }finally{clearTimeout(timer)}
  }
}
// One recovery attempt for a read-only transport failure; writes are never replayed here.
async function customerReadResponseV367(opts,session,resumeTimeoutRetry=false){
 const started=performance.now();
 const owner=session.user?.id;let firstError;
 const changed=()=>!state.session||state.session.user?.id!==owner;
 const sessionChanged=()=>Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});
 for(let attempt=0;attempt<2;attempt++){
  if(changed())throw sessionChanged();
  if(attempt){
   await new Promise(resolve=>setTimeout(resolve,350));
   if(changed())throw sessionChanged();
   if(navigator.onLine===false||document.visibilityState==='hidden')throw firstError;
   await ensureCustomerSessionV357();
   if(changed())throw sessionChanged();
   opts={...opts,headers:{...opts.headers,Authorization:'Bearer '+state.session.access_token}};
  }
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{const response=await fetch(API,{...opts,signal:controller.signal});const text=await response.text();customerLastApiTimingV423={durationMs:Math.round(performance.now()-started)};return {response,text,token:opts.headers.Authorization.slice(7)};}
  catch(error){
   const timedOut=controller.signal.aborted;
   const failure=timedOut?Object.assign(new Error('Načítanie trvá príliš dlho. Skúste to znova.'),{name:'TimeoutError'}):error;
   if(attempt||!(timedOut?resumeTimeoutRetry:['TypeError','NetworkError'].includes(error?.name))||navigator.onLine===false||document.visibilityState==='hidden')throw failure;
   firstError=failure;
  }finally{clearTimeout(timer)}
 }
}
async function apiCore(body=null,retry=true,resumeTimeoutRetry=false){const session=await ensureCustomerSessionV357();if(!state.session)throw new Error('Najprv sa prihláste.');let token=state.session.access_token;const opts={method:body?'POST':'GET',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'}};if(!globalThis.window?.Capacitor&&!globalThis.window?.ChvoNative?.active)opts.headers['x-client-info']='chvo-pwa/623';if(body)opts.body=JSON.stringify(body);const quote=body?.action==='shared_booking_v257'&&!body.operation_id;const result=quote?await sharedQuoteResponseV265(opts):!body?await customerReadResponseV367(opts,session,resumeTimeoutRetry):null;if(result?.token)token=result.token;const r=result?result.response:await fetch(API,opts);const txt=result?result.text:await r.text();let data={};try{data=txt?JSON.parse(txt):{}}catch(_){data={error:txt}}if(!state.session||state.session.user?.id!==session.user?.id)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});if(r.status===401&&retry){if(state.session.access_token===token)await refreshSession();return apiCore(body,false)}if(data.code==='account_blocked'){clearSession();showAuth('login');authMessage('error',data.error);throw new Error(data.error)}if(!r.ok||data.error)throw new Error(data.error||'Požiadavka sa nepodarila.');if(body?.action==='submit_passport_vaccine'&&data?.data?.pending_until)data.confirmedAt=r.headers?.get?.('Date')||null;return data}
let customerApiMutationsInFlight=0;
async function api(body=null,retry=true,resumeTimeoutRetry=false){if(body)customerApiMutationsInFlight++;try{const result=await apiCore(body,retry,resumeTimeoutRetry);runCustomerHooks('afterApi',body,result);return result}catch(error){try{window.ChvoTelemetry?.capture('operation.error',{operation:'customer-operation',action:body?.action,error})}catch(_){}throw error}finally{if(body)customerApiMutationsInFlight--;scheduleCustomerUpdateApply()}}
function showAuth(mode='login'){window.customerReleaseInfoAbortV1?.();if(window.__customerMaintenanceOwnerV1){window.__customerMaintenanceOwnerV1.lock();return}if(mode==='welcome')mode='login';if($('bookingDockMenuV485')?.open)$('bookingDockMenuV485').close();$('authView').dataset.authMode=mode;$('authView').setAttribute('aria-labelledby',mode==='confirm'?'signupConfirmTitleV554':['forgot','newPassword'].includes(mode)?'authFormTitleV403':'authSloganV554');$('startupRecoveryV359')?.classList.add('hidden');if($('startupRecoveryV359'))$('startupRecoveryV359').inert=true;$('supportChatBtnV52')?.classList.add('hidden');$('supportChatModalV52')?.classList.add('hidden');document.documentElement.classList.remove('support-chat-open-v52');document.documentElement.classList.remove('customer-awaiting-dog-v107');$('appView').inert=false;$('appView').classList.add('hidden');$('authView').inert=false;$('authView').classList.remove('hidden');window.ChvostikovoTheme?.paintChrome();const welcome=mode==='welcome';$('authWelcomeV403')?.classList.toggle('hidden',!welcome);$('authFormHeaderV403')?.classList.toggle('hidden',mode!=='forgot');$('authFormTitleV403')?.classList.toggle('hidden',!['forgot','newPassword'].includes(mode));$('signupConfirmV554')?.classList.toggle('hidden',mode!=='confirm');$('authMessage').replaceChildren();$('authAccountSwitchV403')?.classList.toggle('hidden',welcome||!['login','signup'].includes(mode));if($('authFormTitleV403'))$('authFormTitleV403').textContent=mode==='signup'?'Vytvoriť účet':mode==='forgot'?'Obnova hesla':mode==='newPassword'?'Nové heslo':'Prihlásenie';$('authBackV403')?.classList.toggle('hidden',mode==='newPassword');if($('authBackV403'))$('authBackV403').setAttribute('aria-label',mode==='forgot'?'Späť na prihlásenie':'Späť na úvod');for(const id of ['loginForm','signupForm','forgotForm','newPasswordForm'])$(id).classList.add('hidden');$('showLogin').classList.toggle('active',mode==='login');$('showSignup').classList.toggle('active',mode==='signup');$('showLogin').setAttribute('aria-pressed',String(mode==='login'));$('showSignup').setAttribute('aria-pressed',String(mode==='signup'));if(mode!=='confirm')$(mode==='signup'?'signupForm':mode==='forgot'?'forgotForm':mode==='newPassword'?'newPasswordForm':'loginForm').classList.remove('hidden')}
function showApp(){$('startupRecoveryV359')?.classList.add('hidden');if($('startupRecoveryV359'))$('startupRecoveryV359').inert=true;$('authView').classList.add('hidden');$('authView').inert=true;$('appView').classList.remove('hidden');window.ChvostikovoTheme?.paintChrome()}
function showStartupRecoveryV359(){
  $('authView').classList.add('hidden');$('authView').inert=true;window.ChvostikovoTheme?.paintChrome();
  const view=$('startupRecoveryV359');view.inert=false;view.classList.remove('hidden');
  $('startupRetryV359').onclick=async()=>{const button=$('startupRetryV359');if(button.disabled||!state.session)return;button.disabled=true;try{await bootstrap()}finally{button.disabled=false}};
}
function pluralDogs(n){return n===1?'1 prihlásený psík':n+' prihlásených psíkov'}
function taxiLabel(mode){return ({pickup:'🚕 Vyzdvihnutie',dropoff:'🚕 Dovoz domov',pickup_dropoff:'🚕 Vyzdvihnutie aj dovoz domov'})[mode]||''}
// Resolve the current account and dog at use time, including on an async return.
// A malformed or mismatched v623 envelope never falls back to the legacy pilot.
function passportScopeV623(data,id){
  if(!data||!Object.hasOwn(data,'passport_scope_v623'))return data;
  const grant=data.passport_scope_v623,account=state.session?.user?.id;
  if(!state.session?.access_token||!account||grant?.account_id!==account||
    data.profile?.status!=='active'||!Array.isArray(grant.dogs)||!Array.isArray(data.dogs))return {};
  if(id===undefined)id=selectedDog()?.id;
  if(!Number.isSafeInteger(id)||id<=0||!data.dogs.some(d=>d.id===id&&d.active===true))return {};
  const matches=grant.dogs.filter(d=>d?.passport_vaccine_pilot_dog_id===id);
  return matches.length===1&&matches[0].passport_classmates_and_name===true?matches[0]:{};
}
function gradebookNoticeDogV623(data,visit){
  if(!Object.hasOwn(data,'passport_scope_v623'))return data.passport_vaccine_pilot_dog_id;
  const rows=data.passport_scope_v623?.visits;
  const routes=Array.isArray(rows)?rows.filter(r=>r?.visit_id===visit):[];
  return routes.length===1&&passportScopeV623(data,routes[0].dog_id)?.gradebook_pilot===true?routes[0].dog_id:null;
}
function selectedDog(){const dogs=state.data?.dogs||[];return dogs.find(d=>Number(d.id)===Number(state.selectedDogId))||dogs[0]||null}
function dogName(id){return (state.data?.dogs||[]).find(d=>Number(d.id)===Number(id))?.name||'Psík'}

function authorizeOwnThumbsV474(data){
 const media=window.ChvoCustomerOwnMediaV474,account=state.session?.user?.id;
 if(!media||!account)return;
 const identities=new Map((data?.dogs||[]).map(d=>[String(d.id),dogPhotoIdentityV260(d)]));
 media.activate(account,data?.dogs||[],state.storage===localStorage,(id)=>state.session?.user?.id===account&&(state.data?.dogs||[]).some(d=>String(d.id)===id&&identities.get(id)===dogPhotoIdentityV260(d)));
}
function dogPhotoIdentityV260(dog){return [state.session?.user?.id||'',dog?.id,dog?.photo_path||String(dog?.photo_url||'').split('?')[0],dog?.photo_updated_at||''].join('|')}
function updateDogPhotoV260(root,dog,alt='Fotka psíka',{fullSize=false,reuseDecoded=false}={}){
  if(!root)return;
  const key=dogPhotoIdentityV260(dog);
  if(root.dataset.dogPhotoV260!==key){
    root.replaceChildren();root.dataset.dogPhotoV260=key;
    if(dog?.photo_url){
      const img=document.createElement('img');
      img.decoding='async';img.fetchPriority='high';img.alt=alt;
      const cached=window.ChvoCustomerOwnMediaV474?.source(dog);
      // A passport can start with the already-decoded authorized Overview photo.
      // Keep that visible while upgrading to the full signed URL if necessary.
      const reusable=reuseDecoded?[...document.querySelectorAll('#bookingDogProfile [data-dog-photo-v260]')].find(node=>node.dataset.dogPhotoV260===key&&node.querySelector('img')?.complete&&node.querySelector('img')?.naturalWidth>0)?.querySelector('img'):null;
      const decodedSource=reusable?.currentSrc||reusable?.src;
      const primary=fullSize?decodedSource||dog.photo_url:cached||dog.photo_url;
      let fallback=fullSize?(decodedSource||cached):dog.photo_url;
      img.addEventListener('error',()=>{
        if(root.dataset.dogPhotoV260!==key||img.parentElement!==root)return;
        if(fallback&&fallback!==img.getAttribute('src')){
          img.src=fallback;
          fallback=null;
          return;
        }
        root.replaceChildren(document.createTextNode('🐾'));
        root.classList.add('dog-photo-missing-v412');
      });
      root.append(img);
      img.src=primary;
      root.classList.remove('dog-photo-missing-v412');
      if(fullSize&&decodedSource&&decodedSource!==dog.photo_url){
        const full=new Image();full.referrerPolicy='no-referrer';full.src=dog.photo_url;
        const session=state.session,token=session?.access_token;
        const authorized=()=>root.isConnected&&root.dataset.dogPhotoV260===key&&img.parentElement===root&&session===state.session&&!!token&&token===state.session?.access_token&&!customerSessionNeedsRefreshV357(session)&&state.session?.user?.id&&
          (state.data?.dogs||[]).some(candidate=>dogPhotoIdentityV260(candidate)===key&&candidate.photo_url===dog.photo_url);
        const ready=typeof full.decode==='function'?full.decode():new Promise((resolve,reject)=>{full.onload=resolve;full.onerror=reject;});
        ready.then(()=>{if(authorized())img.src=full.src;}).catch(()=>{});
      }
    }else{
      root.textContent='🐾';
      root.classList.add('dog-photo-missing-v412');
    }
  }
  const img=root.querySelector('img');if(img)img.alt=alt;
  stabilizeDogVisualV218(root);
}
// Keep a decoded/cached photo in the DOM; only reveal new images after they load.
function stabilizeDogVisualV218(root){
  if(!root)return;
  root.querySelectorAll('img').forEach(img=>{
    if(img.dataset.photoBoundV218==='1')return;
    img.dataset.photoBoundV218='1';
    const ready=()=>img.classList.add('photo-ready-v218');
    if(img.complete&&img.naturalWidth>0)ready();
    else img.addEventListener('load',ready,{once:true});
  });
}
async function preloadDogVisualV56(data=state.data){
  await Promise.all((data?.dogs||[]).map(async dog=>{
    const key=dogPhotoIdentityV260(dog);
    if(!dog.photo_url||[...document.querySelectorAll('[data-dog-photo-v260]')].some(el=>el.dataset.dogPhotoV260===key&&el.querySelector('img')))return;
    try{const cached=await Promise.race([window.ChvoCustomerOwnMediaV474?.read(dog)||Promise.resolve(null),new Promise(resolve=>setTimeout(resolve,120))]);if(state.data!==data)return;const img=new Image();img.fetchPriority='high';img.src=cached||dog.photo_url;const ready=typeof img.decode==='function'?img.decode():new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1380))])}catch(_){}
  }));
}

async function preloadFirstScreenFriendsV404(data=state.data){
  // No extra backend reads: warm only actual next approved-day thumbnails from
  // the already authorized availability payload, not the whole dog directory.
  const approvedDates=[...new Set(futureItems().filter(r=>r.status==='approved').map(r=>r.reservation_date))].slice(0,2);
  const urls=[...new Set((data?.availability?.days||[])
    .filter(day=>approvedDates.includes(day.date))
    .flatMap(day=>(day.dogs||[]).map(d=>d.photo_url).filter(Boolean)))].slice(0,6);
  if(!urls.length)return;
  await Promise.allSettled(urls.map(url=>new Promise(resolve=>{
    const img=new Image();img.fetchPriority='low';let done=false;
    const finish=async(ok)=>{
      if(done)return;done=true;clearTimeout(timer);
      if(ok&&typeof img.decode==='function')try{await img.decode()}catch(_){}
      resolve();
    };
    const timer=setTimeout(()=>finish(false),2400);
    img.onload=()=>{void finish(true)};
    img.onerror=()=>{void finish(false)};
    img.src=url;
    if(img.complete&&img.naturalWidth>0)void finish(true);
  })));
}

async function settleCustomerFirstPhotosV291(limit=850,viewport=null){
 let images=[...($('appView')?.querySelectorAll('img')||[])].filter(img=>img.getAttribute('src')&&!img.closest('.hidden,.design-friend-strip,.design-friend-photo'));
 // PERF-UX pilot: the loader must never wait for an offscreen photo.
 // Fail closed to existing behaviour when real layout geometry is not available.
 if(viewport&&viewport.width>0&&viewport.height>0){
   images=images.filter(img=>{
     const box=img.getBoundingClientRect?.();
     if(!box||!Number.isFinite(box.top)||!Number.isFinite(box.left)||!(box.width>0&&box.height>0))return true;
     return box.bottom>0&&box.right>0&&box.top<viewport.height&&box.left<viewport.width;
   });
 }
 images=images.slice(0,24);
 if(!images.length)return true;
 const decoded=new Set();
 const ready=Promise.allSettled(images.map(async img=>{
   if(!img.complete)await new Promise(resolve=>{
     const done=()=>{img.removeEventListener('load',done);img.removeEventListener('error',done);resolve()};
     img.addEventListener('load',done,{once:true});img.addEventListener('error',done,{once:true});
     if(img.complete)done();
   });
   if(img.complete&&img.naturalWidth>0){
     if(typeof img.decode==='function')try{await img.decode()}catch(_){return}
     decoded.add(img);
   }
 }));
 await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,limit))]);
 return decoded.size===images.length;
}

function bootstrapCore(showSpinner=true){
  if(bootstrapInFlight)return bootstrapInFlight;
  const bootStartedAtV421=performance.now();
  const first=customerBootAttemptsV423++===0,kind=first?(performance.getEntriesByType?.('navigation')?.[0]?.type==='reload'?'reload':'cold'):window.__chvoStartupTimingV423?.status==='complete'?'refresh':'recovery';
  const started=first?0:bootStartedAtV421,account=state.session?.user?.id;
  let apiReadyAtV421=bootStartedAtV421,bootCompletedV423=false,dataReadyAtV423=bootStartedAtV421,photosDoneAtV423=0,apiMsV423=0,interruptedV423=document.visibilityState==='hidden',photosReadyV424=false,photosReadyAtV424=0;
  const hidden=()=>{if(document.visibilityState==='hidden')interruptedV423=true};
  const pagehide=()=>{interruptedV423=true;customerStartupTimingV423({kind,status:'interrupted',totalMs:Math.round(performance.now()-started)})};
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',pagehide);
  customerStartupTimingV423({kind,status:'pending',totalMs:0});
  if(showSpinner)loading(true);
  const run=(async()=>{try{
    const d=await api();if(!state.session||state.session.user?.id!==account)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});state.data=d;authorizeOwnThumbsV474(d);apiReadyAtV421=performance.now();apiMsV423=customerLastApiTimingV423?.durationMs||0;
    const hasAssignedDog=!!d.dogs?.length;
    document.documentElement.classList.toggle('customer-awaiting-dog-v107',!hasAssignedDog);
    if(!state.selectedDogId&&hasAssignedDog)state.selectedDogId=Number(d.dogs[0].id);
    // v291: Keep the existing loader over the first data/photo/notice render.
    // No fake "no notices" flash; never remount an unchanged image after revealing.
    // Own photos and notice data/preview run in parallel; the notice preview has its
    // own bound inside the existing overall bound, not a second serialized wait.
    const ownPhotos=preloadDogVisualV56(d),notices=Promise.resolve(loadAnnouncements()).then(()=>window.customerPreloadOverviewNoticesV404?Promise.race([
      Promise.resolve(window.customerPreloadOverviewNoticesV404()).catch(()=>{}),
      new Promise(resolve=>setTimeout(resolve,700))
    ]):undefined);
    await Promise.race([
      Promise.allSettled([ownPhotos,notices]).then(()=>{photosDoneAtV423=performance.now()}),
      new Promise(resolve=>setTimeout(resolve,2900))
    ]);
    if(!state.session||state.session.user?.id!==account)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});
    showApp();renderAll();dataReadyAtV423=performance.now();
    // Optional pilot reads start as soon as the authenticated shell has rendered;
    // never add them to the first-photo/announcement gate.
    window.customerRefreshPilotWarmV594?.(d,null,false);
    const firstPhotoViewportV581=passportScopeV623(d).passport_classmates_and_name===true&&
      (d.dogs||[]).some(dog=>dog.id===passportScopeV623(d).passport_vaccine_pilot_dog_id)
      ?{width:document.documentElement.clientWidth,height:document.documentElement.clientHeight}:null;
    photosReadyV424=await settleCustomerFirstPhotosV291(850,firstPhotoViewportV581);photosReadyAtV424=performance.now();
    if(state.session?.user?.id!==account)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'});
    bootCompletedV423=true;window.customerUsageReadyIdV1=account;
    startCustomerLive();
    // v421: Friends' future-day photos are optional warmup, not part of the first-screen
    // dog-photo + announcements stability gate. Launch after the visible shell.
    setTimeout(()=>{
      if(state.session&&state.data===d&&document.visibilityState!=='hidden'){
        void window.ChvoCustomerOwnMediaV474?.warm(d.dogs||[]);
        void preloadFirstScreenFriendsV404(d).catch(()=>{});
        // Pilot reads were launched immediately after renderAll above.
      }
    },0);
    if(typeof ensurePushState==='function')Promise.resolve(ensurePushState()).finally(()=>{
      if(state.data&&typeof applyPushToggle==='function')applyPushToggle();
    });
  }catch(e){
    if(e.code==='session_changed')return;
    const message=String(e?.message||'');
    const staleAuth=e.sessionInvalid===true||(!e.authRefreshTransient&&/prihl|vypršalo|refresh\s*token|invalid\s+(?:refresh\s+)?token|jwt|token\s+not\s+found|unauthorized/i.test(message));
    if(staleAuth){
      clearSession();
      showAuth('login');
      if($('authMessage'))$('authMessage').innerHTML='';
      // v431: expired sessions return to login without an install popup.
    }else if(state.session){
      if($('appView')?.classList.contains('hidden'))showStartupRecoveryV359();
      else toast('Údaje sa nepodarilo obnoviť. Skúste to znova o chvíľu.');
    }else{showAuth('login');toast('Aplikáciu sa nepodarilo načítať. Skúste to znova.');}
  }})();
  bootstrapInFlight=run.finally(()=>{
    document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pagehide);
    if(showSpinner)loading(false,first&&bootCompletedV423);
    if(bootCompletedV423&&state.data&&!$('appView')?.classList.contains('hidden')){
      const end=performance.now();
      // Timings only: no account, dog, photo URL or token leaves the app.
      window.__chvoBootTimingV421={totalMs:Math.round(end-bootStartedAtV421),apiMs:Math.round(apiReadyAtV421-bootStartedAtV421),firstRenderMs:Math.round(end-apiReadyAtV421)};
    }
    customerStartupTimingV423({kind,status:interruptedV423?'interrupted':bootCompletedV423?'complete':'failed',totalMs:Math.round(performance.now()-started),apiMs:apiMsV423,dataMs:Math.round(dataReadyAtV423-bootStartedAtV421),photosMs:photosReadyV424?Math.round(photosReadyAtV424-apiReadyAtV421):null,photosReady:photosReadyV424,photosSettled:!!photosDoneAtV423});
    bootstrapInFlight=null;
  });
  return bootstrapInFlight;
}
async function bootstrap(showSpinner=true){const result=await bootstrapCore(showSpinner);runCustomerHooks('afterBootstrap',result);return result}
function renderUpcoming(){return typeof customerRenderers.upcoming==='function'?customerRenderers.upcoming():undefined}
function overviewClock(now=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now),m=Object.fromEntries(parts.map(p=>[p.type,p.value]));return {date:m.year+'-'+m.month+'-'+m.day,minutes:Number(m.hour)*60+Number(m.minute)}}
function overviewDayVisible(date,clock=overviewClock()){return date>clock.date||date===clock.date&&clock.minutes<18*60}
let overviewCutoffTimer=null;
function scheduleOverviewCutoff(){clearTimeout(overviewCutoffTimer);overviewCutoffTimer=null;if(document.visibilityState!=='visible'||!state.data)return;const now=new Date(),clock=overviewClock(now),minutes=clock.minutes<1080?1080-clock.minutes:([0,4].includes(new Date(clock.date+'T12:00:00Z').getUTCDay())&&clock.minutes<1200?1200-clock.minutes:1440-clock.minutes);overviewCutoffTimer=setTimeout(()=>{overviewCutoffTimer=null;renderDays()},Math.max(1000,minutes*60000-now.getSeconds()*1000-now.getMilliseconds()))}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&state.data)renderDays();else{clearTimeout(overviewCutoffTimer);overviewCutoffTimer=null}});
function renderDays(){const out=typeof customerRenderers.days==='function'?customerRenderers.days():undefined;scheduleOverviewCutoff();return out}
function renderAll(){renderWeekHeader();renderNotifications();renderPassSummary();renderUpcoming();renderDays();renderMessages();renderDogSelector();renderDog();renderProfile();renderStaff();updateUnread()}

/* consolidated stability: unchanged resume data does not touch the DOM */
function customerDataFingerprintV18(data){
  try{
    return JSON.stringify(data??null,(key,value)=>{
      if(key==='photo_url'||key==='image_url'||key==='imageUrl'||key==='signed_url'||key==='signedUrl')return undefined;
      return value;
    });
  }catch(_){return ''}
}
function nextPaintV18(fn){
  return new Promise(resolve=>requestAnimationFrame(()=>{try{fn()}finally{resolve()}}));
}

/* v45: one authenticated Realtime socket, coalesced component resyncs, and resume recovery. */
let customerLiveSocket=null,customerLiveHeartbeat=0,customerLiveReconnect=0,customerLiveAttempt=0,customerSyncTimer=0,customerSyncInFlight=null;
const customerPendingScopes=new Set();
function customerLiveRecord(message){return message?.payload?.data?.record||message?.payload?.record||message?.payload?.data?.new||null}
function queueCustomerSync(scope='all',delay=180){customerPendingScopes.add(scope);clearTimeout(customerSyncTimer);customerSyncTimer=setTimeout(flushCustomerSync,delay)}
async function flushCustomerSync(){
  if(customerSyncInFlight){customerPendingScopes.add('all');return customerSyncInFlight}
  if(!state.session||document.visibilityState==='hidden')return;
  const scopes=new Set(customerPendingScopes);customerPendingScopes.clear();
  const resumeStarted=customerResumeStartedV423;customerResumeStartedV423=0;let syncFailed=false,syncCompleted=false;
  customerSyncInFlight=(async()=>{try{
    const mutationRevision=customerMutationRevisionV145;
    const previousData=state.data;
    const previousFingerprint=customerDataFingerprintV18(previousData);
    const previousDogs=new Map((previousData?.dogs||[]).map(d=>[Number(d.id),d]));
    const next=await api(null,true,!!resumeStarted);
    if(dogSaveInFlightV145||mutationRevision!==customerMutationRevisionV145){customerPendingScopes.add('all');return}

    for(const dog of (next.dogs||[])){
      const previous=previousDogs.get(Number(dog.id));
      const samePhoto=previous&&String(previous.photo_path||'')===String(dog.photo_path||'')&&String(previous.photo_updated_at||'')===String(dog.photo_updated_at||'');
      if(samePhoto&&previous?.photo_url)dog.photo_url=previous.photo_url;
      else if(dog.photo_path&&!dog.photo_url&&previous?.photo_url&&String(dog.photo_path)===String(previous.photo_path))dog.photo_url=previous.photo_url;
    }

    const nextFingerprint=customerDataFingerprintV18(next);
    state.data=next;authorizeOwnThumbsV474(next);
    document.documentElement.classList.toggle('customer-awaiting-dog-v107',!(next.dogs||[]).length);
    scheduleWaitingDogFallbackV101();
    syncCustomerAppBadgeV186();
    const nextDogs=next.dogs||[];
    if(!state.selectedDogId&&nextDogs.length)state.selectedDogId=Number(nextDogs[0].id);
    if(state.selectedDogId&&!nextDogs.some(d=>Number(d.id)===Number(state.selectedDogId)))state.selectedDogId=nextDogs.length?Number(nextDogs[0].id):null;
    window.customerRefreshPilotWarmV594?.(next,previousData,!!previousData&&!!previousFingerprint&&previousFingerprint===nextFingerprint);

    // Same build + same data = keep the existing DOM exactly as it is.
    if(previousData&&previousFingerprint===nextFingerprint){
      if(scopes.has('all')||scopes.has('announcements'))await loadAnnouncements(scopes.has('announcements'));
      syncCompleted=true;return;
    }

    const all=scopes.has('all')||previousDogs.size!==nextDogs.length;
    const renderDogNeeded=all||scopes.has('passes')||scopes.has('dog');
    if(renderDogNeeded)await preloadDogVisualV56(next);

    await nextPaintV18(()=>{
      if(all||scopes.has('bookings')){
        renderWeekHeader();
        renderUpcoming();
        renderDays();
      }
      if(all||scopes.has('messages')){
        renderMessages();
        updateUnread();
      }
      if(all||scopes.has('passes')||scopes.has('bookings'))renderPassSummary();
      if(all||scopes.has('dog')){
        renderDogSelector();
        renderProfile();
      }
      if(renderDogNeeded)renderDog();
      if(all||scopes.has('notifications'))renderNotifications();
      renderStaff();
      if(typeof window.runCustomerOnboardingV75==='function')window.runCustomerOnboardingV75();
    });

    if(all||scopes.has('announcements'))await loadAnnouncements(scopes.has('announcements'));
    syncCompleted=true;
  }catch(error){
    syncFailed=true;
    if(navigator.onLine)console.warn('Live resync zlyhal',error)
  }finally{
    if(resumeStarted)customerStartupTimingV423({kind:'resume',status:document.visibilityState==='hidden'||!syncCompleted&&!syncFailed?'interrupted':syncFailed?'failed':'complete',totalMs:Math.round(performance.now()-resumeStarted),apiMs:customerLastApiTimingV423?.durationMs||0});
    customerSyncInFlight=null;
    if(customerPendingScopes.size)queueCustomerSync('all',80)
  }})();
  return customerSyncInFlight;
}
function customerScopeForMessage(message){
  const table=message?.payload?.data?.table||message?.payload?.table||'';
  if(table==='portal_live_events')return customerLiveRecord(message)?.scope||'all';
  if(table==='customer_booking_requests'||table==='portal_day_settings')return 'bookings';
  if(table==='customer_pass_requests')return 'passes';
  if(table==='portal_announcements')return 'announcements';
  if(table==='portal_notifications'){
    const type=String(customerLiveRecord(message)?.notification_type||'');
    if(type==='dog_approved')return 'all';
    if(type.includes('message'))return 'messages';if(type.includes('pass'))return 'passes';if(type.includes('announcement'))return 'announcements';return 'bookings';
  }
  if(['customer_dog_submissions','customer_owner_links','dogs','vaccinations','portal_dog_onboarding','portal_terms_acceptances'].includes(table))return 'all';
  return 'all';
}
function scheduleCustomerReconnect(){if(!state.session||customerLiveReconnect)return;const wait=[1000,2000,5000,10000,20000,30000][Math.min(customerLiveAttempt++,5)];customerLiveReconnect=setTimeout(()=>{customerLiveReconnect=0;startCustomerLive(true)},wait)}
function stopCustomerLive(){clearInterval(customerLiveHeartbeat);clearTimeout(customerLiveReconnect);customerLiveHeartbeat=customerLiveReconnect=0;if(customerLiveSocket){const socket=customerLiveSocket;customerLiveSocket=null;try{socket.close()}catch(_){}}}
function startCustomerLive(force=false){
  if(!state.session?.access_token||document.visibilityState==='hidden')return;
  if(customerSessionNeedsRefreshV357()||(sessionRefreshInFlight&&sessionRefreshOwnerV357===state.session)){
    void ensureCustomerSessionV357().then(()=>startCustomerLive(force)).catch(()=>{if(!customerSessionNeedsRefreshV357())scheduleCustomerReconnect()});return;
  }
  if(customerLiveSocket&&!force&&[WebSocket.OPEN,WebSocket.CONNECTING].includes(customerLiveSocket.readyState))return;
  stopCustomerLive();
  const url=SUPABASE_URL.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SUPABASE_KEY)+'&vsn=1.0.3';
  let socket;try{socket=new WebSocket(url)}catch(error){console.warn('Realtime spojenie sa nepodarilo otvoriť',error);scheduleCustomerReconnect();return}customerLiveSocket=socket;
  socket.onopen=()=>{if(socket!==customerLiveSocket)return;customerLiveAttempt=0;const changes=['customer_booking_requests','customer_pass_requests','portal_notifications','portal_announcements','portal_day_settings','portal_live_events','customer_dog_submissions','customer_owner_links','dogs','vaccinations'].map(table=>({event:'*',schema:'public',table}));socket.send(JSON.stringify({topic:'realtime:customer-portal',event:'phx_join',payload:{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:changes,private:false},access_token:state.session.access_token},ref:'1',join_ref:'1'}));customerLiveHeartbeat=setInterval(()=>{if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(Date.now()),join_ref:null}))},20000);scheduleWaitingDogFallbackV101()};
  socket.onmessage=event=>{try{const message=JSON.parse(event.data);if(message.event==='postgres_changes')queueCustomerSync(customerScopeForMessage(message))}catch(_){}};
  socket.onerror=()=>{};socket.onclose=()=>{if(socket!==customerLiveSocket)return;customerLiveSocket=null;clearInterval(customerLiveHeartbeat);customerLiveHeartbeat=0;scheduleCustomerReconnect()};
}
function renderWeekHeader(){const days=state.data?.availability?.days||[];const el=$('weekTitle');if(!el)return;if(!days.length){el.textContent='Nasledujúce dni';return}const a=String(days[0].date||''),b=String(days[days.length-1].date||'');const pa=a.split('-').map(Number),pb=b.split('-').map(Number);if(pa.length<3||pb.length<3){el.textContent='Nasledujúce dni';return}el.textContent=pa[0]===pb[0]?`${pa[2]}. ${pa[1]}. – ${pb[2]}. ${pb[1]}. ${pb[0]}`:`${pa[2]}. ${pa[1]}. ${pa[0]} – ${pb[2]}. ${pb[1]}. ${pb[0]}`}
function careNotificationIsCurrent(n,today=bratislavaToday()){if(n.visible_from&&n.visible_from>today)return false;if(n.visible_until&&n.visible_until<today)return false;if(n.notification_type==='vaccination_expiry'){const vaccination=(state.data?.vaccinations||[]).find(v=>Number(v.id)===Number(n.entity_id));return !!vaccination?.valid_until&&vaccination.valid_until>=today&&vaccination.valid_until<=vaccineDateAddV470(today,7)&&n.event_key===`vaccination:${vaccination.dog_id}:${vaccination.vaccination_type}:${vaccination.valid_until}`}if(n.notification_type==='pass_expiry'){const pass=(state.data?.passes||[]).find(p=>Number(p.id)===Number(n.entity_id));const remaining=pass?Number(pass.total_entries)-Number(pass.used_entries):0;return !!pass&&pass.status==='active'&&pass.no_expiry!==true&&remaining>5&&pass.valid_until>=today&&n.event_key===`pass_expiry:${pass.id}:${pass.valid_until}:14`}if(n.notification_type==='dog_birthday'){const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(n.entity_id));return !!dog?.birth_date&&String(dog.birth_date).slice(5)===today.slice(5)}return true}
const customerClosedNotificationIdsV59=new Set();
function customerCareAction(n){
  $('notificationPopup')?.classList.add('hidden');
  if(n.notification_type==='pass_expiry'){
    const pass=(state.data?.passes||[]).find(p=>Number(p.id)===Number(n.entity_id));
    if(pass){state.selectedDogId=Number(pass.dog_id);renderDogSelector();renderDog()}
    switchTab('booking');
    const openPicker=window.openBookingPickerV37;
    if(typeof openPicker==='function')setTimeout(()=>openPicker(),0);
    else setTimeout(()=>$('openBookingPickerV37')?.click(),0);
  }else{
    const vaccination=(state.data?.vaccinations||[]).find(v=>Number(v.id)===Number(n.entity_id));
    if(vaccination){state.selectedDogId=Number(vaccination.dog_id);renderDogSelector();renderDog()}
    switchTab('menu');openDogDetails('vaccinations',false,'photos');
  }
}
function vaccinationCopyV234(n){
  const body=String(n.body||'');
  if(n.notification_type!=='vaccination_expiry')return body;
  const record=(state.data?.vaccinations||[]).find(v=>Number(v.id)===Number(n.entity_id));
  if(record?.vaccination_type==='infectious'&&(state.data?.vaccinations||[]).some(v=>Number(v.dog_id)===Number(record.dog_id)&&v.vaccination_type==='lepto_l4')){
    return body.replaceAll('DHPPi+L','DHPPi');
  }
  return body;
}
const vaccinationCarePolicyV233='Po skončení platnosti aktualizujte dátum aj fotografiu očkovacieho preukazu. Zdravie psíkov je pre nás prvoradé.';
const customerDogApprovalReadsV312=new Map();
async function acknowledgeAssignedDogNoticeV312(){
  const userId=state.session?.user?.id;
  if(!userId||window.__customerOnboardingCompleteV75!==true||!(state.data?.dogs||[]).length)return;
  const ids=(state.data.notifications||[]).filter(n=>n.notification_type==='dog_approved'&&!n.read_at).map(n=>Number(n.id)).filter(id=>Number.isSafeInteger(id)&&id>0);
  if(!ids.length)return;
  const key=userId+':'+ids.join(',');
  if(customerDogApprovalReadsV312.has(key))return customerDogApprovalReadsV312.get(key);
  const task=(async()=>{
    try{
      await api({action:'mark_notifications_read',notification_ids:ids});
      if(state.session?.user?.id!==userId)return;
      const stamp=new Date().toISOString();
      (state.data?.notifications||[]).forEach(n=>{if(n.notification_type==='dog_approved'&&ids.includes(Number(n.id)))n.read_at=stamp;});
      syncCustomerAppBadgeV186();
    }catch(_){/* Retry on a later ordinary refresh; do not interrupt onboarding. */}
    finally{customerDogApprovalReadsV312.delete(key);}
  })();
  customerDogApprovalReadsV312.set(key,task);
  return task;
}
function hideBellinPassExpiryNotice(n){return n.notification_type==='pass_expiry'&&window.customerBellinBookingPreview?.()===true}
function bellinAriaNoticeRowsV561(){
  if(window.__customerOnboardingCompleteV75!==true||window.customerBellinBookingPreview?.()!==true
    ||!state.session?.user?.id||typeof window.customerRefreshBellinAria!=='function'
    ||matchMedia('(max-height:420px) and (orientation:landscape)').matches)return [];
  const allowed=new Set(['booking_cancelled_by_staff','booking_rejected','day_closed']);
  if(state.pushChecked===true&&state.pushEnabled===false)allowed.add('pass_request_approved');
  const rows=(state.data?.notifications||[]).filter(n=>{
    const id=Number(n.id);
    if(!allowed.has(n.notification_type)||n.read_at||!Number.isSafeInteger(id)||id<=0
      ||customerClosedNotificationIdsV59.has(id)||!careNotificationIsCurrent(n)
      ||!(String(n.title||'').trim()||String(n.body||'').trim()))return false;
    return true;
  });
  return rows;
}
window.customerBellinAriaNoticeRowsV561=()=>bellinAriaNoticeRowsV561().map(n=>({
  id:Number(n.id),type:n.notification_type,title:String(n.title||''),body:String(n.body||''),vetAction:vetNoticeAvailable(n)
}));
// Only acknowledge the exact set presented, even if a refresh brings new rows.
window.customerBellinActAriaNoticeV561=(id,selectDate,group=[id])=>{
  const rows=bellinAriaNoticeRowsV561(),row=rows.find(n=>Number(n.id)===id);
  if(!row)return;
  const ids=row.notification_type==='booking_rejected'
    ?[...new Set(rows.filter(n=>n.notification_type===row.notification_type&&group.includes(Number(n.id))).map(n=>Number(n.id)))]:[id];
  void acknowledgeCustomerPopupRowsV454(ids);renderNotifications();
  if(selectDate&&vetNoticeAvailable(row))void openVetNotice(Number(row.entity_id),Number(row.id),row.notification_type==='vet_appointment_vaccination');
};

function customerPopupRowsV454(){return (state.data?.notifications||[]).filter(n=>!hideBellinPassExpiryNotice(n)&&!(window.customerBellinBookingPreview?.()===true&&n.notification_type==='vet_appointment_vaccination')&&!n.read_at&&!customerClosedNotificationIdsV59.has(Number(n.id))&&!['pass_interest_registered','dog_approved','vet_appointment_before','weekly_booking_reminder','weekly_booking_reminder_test','staff_message_customer','announcement_push','vaccination_expiry','vaccination_milestone_push','gradebook_entry'].includes(n.notification_type)&&careNotificationIsCurrent(n)).slice(0,5)}
function bellaPopupRowsV454(){
  if(window.__customerOnboardingCompleteV75!==true||window.customerBellaPilotEnabledV453?.()!==true||matchMedia('(max-height:420px) and (orientation:landscape)').matches)return [];
  // Only short informational rows that the old popup could acknowledge. Retain the vaccine policy and lengthy notices in their original UI.
  const docked=new Set(bellinAriaNoticeRowsV561().map(n=>Number(n.id)));
  return customerPopupRowsV454().filter(n=>!docked.has(Number(n.id))&&!(window.customerBellinBookingPreview?.()===true&&n.notification_type==='day_closed')&&Number.isSafeInteger(Number(n.id))&&Number(n.id)>0&&n.notification_type!=='vaccination_expiry'&&String(n.title||'').length+String(n.body||'').length<=240&&(n.notification_type!=='poll_invitation'||window.customerPollPriorityV454?.()));
}
window.customerBellaNotificationsV454=()=>bellaPopupRowsV454().map(n=>({id:Number(n.id),type:String(n.notification_type||''),title:String(n.title||''),body:vaccinationCopyV234(n)}));
async function acknowledgeCustomerPopupRowsV454(ids){
  if(!state.session?.user?.id||!ids.length)return;
  ids.forEach(id=>customerClosedNotificationIdsV59.add(id));
  const stamp=new Date().toISOString();
  (state.data?.notifications||[]).forEach(n=>{if(ids.includes(Number(n.id)))n.read_at=stamp});
  syncCustomerAppBadgeV186();
  try{await api({action:'mark_notifications_read',notification_ids:ids})}catch(_){queueCustomerSync('notifications',80)}
}
const vetNoticeAvailable=row=>['vet_appointment_before','vet_appointment_vaccination'].includes(row.notification_type)&&
  passportScopeV623(state.data,Number(row.entity_id))?.passport_vet_appointment_pilot===true&&passportScopeV623(state.data,Number(row.entity_id)).passport_vaccine_pilot_dog_id===Number(row.entity_id);
let vetNoticeRequest=0;
async function openVetNotice(dogId,noticeId,vaccines){
  const n=++vetNoticeRequest,session=state.session,account=session?.user?.id;
  const rights=()=>passportScopeV623(state.data,dogId);
  const typed=rights()?.passport_vet_appointment_details_pilot===true;
  const current=()=>n===vetNoticeRequest&&account&&session===state.session&&session.user.id===account&&
    rights()?.passport_vet_appointment_pilot===true&&rights().passport_vaccine_pilot_dog_id===dogId&&
    (rights().passport_vet_appointment_details_pilot===true)===typed&&
    state.data.dogs?.some(d=>d.active!==false&&Number(d.id)===dogId);
  if(!current())return false;
  let kind=null;
  if(typed&&noticeId!==null){
    if(!Number.isSafeInteger(noticeId)||noticeId<=0)return false;
    try{
      const {data}=await api({action:'resolve_passport_vet_notice_details_v1',dog_id:dogId,notice_id:noticeId});
      if(!current()||!['appointment','vaccines'].includes(data?.route))return false;
      vaccines=data.route==='vaccines';
      kind=data.vaccination_type;
      if(kind!==null&&(!vaccines||!['rabies','infectious','kennel_cough'].includes(kind)))return false;
    }catch{if(current())toast('Pripomienku sa nepodarilo overiť.');return false;}
  }
  state.selectedDogId=dogId;renderDogSelector();renderDog();switchTab('booking');
  return window.openVetAppointmentNoticeV580?.(dogId,vaccines,kind);
}
window.customerBellaActNotificationV454=id=>{
  const row=bellaPopupRowsV454().find(n=>Number(n.id)===Number(id));if(!row)return;
  void acknowledgeCustomerPopupRowsV454([Number(row.id)]);renderNotifications();
  if(row.notification_type==='pass_expiry')customerCareAction(row);
  else if(vetNoticeAvailable(row))void openVetNotice(Number(row.entity_id),Number(row.id),row.notification_type==='vet_appointment_vaccination');
  else if(row.notification_type==='poll_invitation')window.customerPollOpenOverviewV454?.();
};
function renderNotifications(){
  if(window.__customerOnboardingCompleteV75!==true){$('notificationPopup')?.classList.add('hidden');return}
  void acknowledgeAssignedDogNoticeV312();
  const careRows=(state.data?.notifications||[]).filter(n=>n.notification_type==='pass_expiry'&&!hideBellinPassExpiryNotice(n)&&careNotificationIsCurrent(n)).slice(0,12);
  const notice=$('notificationList'),booking=$('bookingTab');
  const scroll=window.customerOverviewPilotEnabledV457?.()===true?$('bellaOverviewScrollV454'):null;
  if(notice&&booking&&notice.parentElement!==(scroll||booking)){if(scroll)scroll.append(notice);else $('bookingDogProfile')?.insertAdjacentElement('afterend',notice);}
  const groups=new Map();
  for(const n of careRows){
    const vaccination=(state.data?.vaccinations||[]).find(v=>Number(v.id)===Number(n.entity_id));
    const key=n.notification_type==='vaccination_expiry'?`vaccination:${vaccination?.dog_id}:${n.visible_until}`:n.event_key;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(n);
  }
  notice.innerHTML=[...groups.values()].map(group=>`<div class="care-notice"><strong>${esc(group[0].title)}</strong><p>${group.map(n=>esc(vaccinationCopyV234(n))).join('<br>')}</p>${group[0].notification_type==='vaccination_expiry'?`<p class="vacc-policy-note-v233">${esc(vaccinationCarePolicyV233)}</p>`:''}<button class="btn secondary compact" type="button" data-care-notice="${Number(group[0].id)}">${group[0].notification_type==='pass_expiry'?'Vybrať termín':'Pozrieť očkovania'}</button></div>`).join('');
  notice.querySelectorAll('[data-care-notice]').forEach(b=>b.addEventListener('click',()=>{const row=careRows.find(n=>Number(n.id)===Number(b.dataset.careNotice));if(row)customerCareAction(row)}));
  const routed=new Set([...bellaPopupRowsV454(),...bellinAriaNoticeRowsV561()].map(n=>Number(n.id)));
  const bellin=window.customerBellinBookingPreview?.()===true;
  const rows=customerPopupRowsV454().filter(n=>!routed.has(Number(n.id))&&!(bellin&&n.notification_type==='booking_approved'));
  window.customerRefreshBellinAria?.();
  if(window.customerBellaPilotEnabledV453?.()===true)window.customerBellaRefreshV450?.();
  let modal=$('notificationPopup');
  if(!rows.length){modal?.classList.add('hidden');return}
  if(!modal){
    document.body.insertAdjacentHTML('beforeend','<div id="notificationPopup" class="notification-popup hidden" role="dialog" aria-modal="true" aria-label="Správy zo škôlky"><div class="notification-popup-card"><button id="notificationPopupClose" class="notification-popup-close" type="button" aria-label="Zavrieť">×</button><h2 id="notificationPopupTitle" class="hidden">Oznam pre majiteľov škôlkarov</h2><div id="notificationPopupList" class="notification-popup-list"></div></div></div>');
    modal=$('notificationPopup');
  }
  const visibleIds=rows.map(n=>Number(n.id)).filter(Boolean);
  $('notificationPopupTitle').classList.toggle('hidden',!rows.some(n=>n.notification_type==='announcement_push'));
  modal.querySelector('.notification-popup-card').classList.toggle('notification-popup-without-heading',!rows.some(n=>n.notification_type==='announcement_push'));
  const list=$('notificationPopupList');
  list.innerHTML=rows.map(n=>`<div class="notification-popup-item"><strong>${esc(n.title||'Upozornenie')}</strong><div>${esc(vaccinationCopyV234(n))}</div>${n.notification_type==='vaccination_expiry'?`<p class="vacc-policy-note-v233">${esc(vaccinationCarePolicyV233)}</p>`:''}${vetNoticeAvailable(n)&&state.data.passport_vet_appointment_details_pilot===true?`<button type="button" class="btn compact" data-popup-vet="${Number(n.id)}">${n.notification_type==='vet_appointment_before'?'Pozrieť termín':'Pozrieť očkovania'}</button>`:''}${['pass_expiry','vaccination_expiry'].includes(n.notification_type)?`<button type="button" class="btn compact" data-popup-care="${Number(n.id)}">${n.notification_type==='pass_expiry'?'Vybrať termín':'Pozrieť očkovania'}</button>`:''}</div>`).join('');
  list.querySelectorAll('[data-popup-care]').forEach(b=>b.addEventListener('click',()=>{const row=rows.find(n=>Number(n.id)===Number(b.dataset.popupCare));if(row){close();customerCareAction(row)}}));
  const close=async()=>{
    modal.classList.add('hidden');
    await acknowledgeCustomerPopupRowsV454(visibleIds);
  };
  list.querySelectorAll('[data-popup-vet]').forEach(button=>button.onclick=()=>{
    const row=rows.find(n=>Number(n.id)===Number(button.dataset.popupVet));
    if(!row||!vetNoticeAvailable(row))return;
    void close();
    void openVetNotice(Number(row.entity_id),Number(row.id),row.notification_type==='vet_appointment_vaccination');
  });
  $('notificationPopupClose').onclick=close;
  const hasOtherModal=[...document.querySelectorAll('[aria-modal="true"]')].some(el=>el!==modal&&!el.classList.contains('hidden'));
  if(!hasOtherModal)modal.classList.remove('hidden');
}
function passAllowsDogV244(pass,dogId){return Number(pass.dog_id)===Number(dogId)||(pass.dog_ids||[]).map(Number).includes(Number(dogId))}
function sharedDogBillingV260(dogId){return (state.data?.shared_dog_ids||[]).map(Number).includes(Number(dogId))||(state.data?.passes||[]).some(p=>passAllowsDogV244(p,dogId)&&p.is_shared)||(state.data?.pass_requests||[]).some(p=>p.status==='pending'&&p.dog_ids?.length===2&&passAllowsDogV244(p,dogId))}
function activePassFor(dogId){const today=bratislavaToday();return (state.data?.passes||[]).find(p=>passAllowsDogV244(p,dogId)&&p.status==='active'&&Number(p.used_entries)<Number(p.total_entries)&&(!p.valid_until||p.valid_until>=today))||(state.data?.passes||[]).find(p=>passAllowsDogV244(p,dogId)&&p.status==='queued')||null}
/* v299: grandfather the historically issued 20-entry pass; do not offer it to new customers. */
function legacyPassRenewalTotalV299(dogId){
  const passes=(state.data?.passes||[]).filter(p=>passAllowsDogV244(p,dogId))
    .sort((a,b)=>Number(b.id)-Number(a.id));
  const current=passes.find(p=>p.status==='active'||p.status==='queued')||passes[0];
  return Number(current?.total_entries)===20?20:10;
}
function renewalAlreadyPreparedV299(dogId,currentPassId=0){
  return (state.data?.pass_requests||[]).some(r=>r.status==='pending'&&passAllowsDogV244(r,dogId))
    ||(state.data?.passes||[]).some(p=>passAllowsDogV244(p,dogId)
      &&Number(p.used_entries)<Number(p.total_entries)
      &&(p.status==='queued'
        ||(currentPassId>0&&Number(p.id)!==Number(currentPassId)&&p.status==='active')));
}
// Actual historical status, never inferred from a projected last reservation.
function bellinEndedPassRenewalV628(dogId){
  if(renewalAlreadyPreparedV299(dogId))return null;
  const today=bratislavaToday(),passes=(state.data?.passes||[]).filter(p=>passAllowsDogV244(p,dogId));
  if(passes.some(p=>p.status==='queued'||p.status==='active'&&Number(p.used_entries)<Number(p.total_entries)&&(p.no_expiry||!p.valid_until||p.valid_until>=today)))return null;
  const prior=passes.slice().sort((a,b)=>Number(b.id)-Number(a.id))[0];
  if(!prior||!Number.isSafeInteger(Number(prior.id))||![10,20].includes(Number(prior.total_entries)))return null;
  const used=Number(prior.used_entries),total=Number(prior.total_entries);
  if(prior.status==='used_up'||Number.isInteger(used)&&used>=total)return {kind:'exhausted',passId:Number(prior.id),total};
  if(!prior.no_expiry&&(prior.status==='expired'||prior.status==='active'&&/^\d{4}-\d{2}-\d{2}$/.test(prior.valid_until||'')&&prior.valid_until<today))return {kind:'expired',passId:Number(prior.id),total};
  return null;
}
function bellinProjectedFinalV628(dogId,date,passId=0,quoteTotal=0){
  const pass=(state.data?.passes||[]).find(p=>Number(p.id)===Number(passId)&&passAllowsDogV244(p,dogId))
    ||(!passId?(state.data?.passes||[]).find(p=>passAllowsDogV244(p,dogId)&&p.status==='active'&&Number(p.used_entries)<Number(p.total_entries)&&(!p.valid_from||p.valid_from<=date)&&(p.no_expiry||!p.valid_until||p.valid_until>=date)):null);
  if(!pass||pass.status!=='active'||Number(pass.used_entries)>=Number(pass.total_entries)||![10,20].includes(Number(pass.total_entries))||pass.valid_from&&pass.valid_from>date||!pass.no_expiry&&pass.valid_until&&pass.valid_until<date||renewalAlreadyPreparedV299(dogId,Number(pass.id)))return null;
  const total=Number(pass.total_entries);
  if(quoteTotal!==total&&!futureItems().some(r=>Number(r.dog_id)===Number(dogId)&&r.reservation_date===date&&['pending','approved'].includes(r.status)&&!r.planned_pass_request_id&&(!r.pass_id||Number(r.pass_id)===Number(pass.id))&&Number(r.projected_pass_total||r.planned_pass_total)===total&&Number(r.projected_entry_number||r.planned_entry_number)===total))return null;
  return {passId:Number(pass.id),total};
}
// A dismissed automatic renewal offer is remembered per account, actual pass and stage on this device.
const renewalOfferDismissedV635=new Set();
function renewalOfferKeyV635(account,dogId,pass,stage){
  const id=Number(pass?.id);if(!account||!Number.isSafeInteger(id)||id<=0||!['last-covered','ended'].includes(stage)||!passAllowsDogV244(pass,dogId))return '';
  const dogs=pass.is_shared?[...new Set((pass.dog_ids||[]).map(Number))].sort((a,b)=>a-b):[Number(dogId)];
  if(!dogs.length||pass.is_shared&&(dogs.length!==2||dogs.some(n=>!Number.isSafeInteger(n)||!(state.data?.dogs||[]).some(d=>Number(d.id)===n)))||dogs.some(n=>!Number.isSafeInteger(n)||n<=0))return '';
  return 'chvo-renewal-dismiss-v635:'+account+':'+dogs.join(',')+':'+id+':'+stage;
}
function renewalOfferSeenV635(key){if(!key)return false;if(renewalOfferDismissedV635.has(key))return true;try{return localStorage.getItem(key)==='1';}catch{return false;}}
function renewalOfferDismissV635(key){if(!key)return;renewalOfferDismissedV635.add(key);try{localStorage.setItem(key,'1');}catch{}}
function bellinFutureExpiryV628(dog,date){const pass=bellinDraftPassForDay(dog,date).expired;return pass?.valid_until>=bratislavaToday()?pass:null;}
// Read-only draft indication; booking submission still uses the authoritative quote.
function bellinDraftPassForDay(dog,date,allocatedPassId=0){
  if(dog.default_entry_type==='free')return {single:false};
  const passes=(state.data?.passes||[]).filter(pass=>passAllowsDogV244(pass,dog.id));
  const pending=(state.data?.pass_requests||[]).some(row=>row.status==='pending'&&passAllowsDogV244(row,dog.id));
  const covers=passes.some(pass=>Number(pass.id)!==allocatedPassId&&['active','queued'].includes(pass.status)
    &&Number(pass.used_entries)<Number(pass.total_entries)
    &&(!pass.valid_from||pass.valid_from<=date)&&(pass.no_expiry||!pass.valid_until||pass.valid_until>=date));
  if(covers||pending)return {single:false};
  const expired=passes.filter(pass=>['active','expired'].includes(pass.status)&&!pass.no_expiry&&pass.valid_until&&pass.valid_until<date)
    .sort((a,b)=>b.valid_until.localeCompare(a.valid_until))[0];
  return {single:true,expired};
}
// The purchase date selects the contract, not the first scheduled visit.
function passFiveWeeksV628(total,purchasedOn){return Number(total)===10&&typeof purchasedOn==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(purchasedOn)&&purchasedOn>='2027-01-01'}
function passProjectedExpiryV628(start,total,purchasedOn){
  if(!start)return null;
  const [year,month,day]=start.split('-').map(Number);
  if(passFiveWeeksV628(total,purchasedOn))return new Date(Date.UTC(year,month-1,day+35)).toISOString().slice(0,10);
  const endMonth=new Date(Date.UTC(year,month-1+2,1)),lastDay=new Date(Date.UTC(endMonth.getUTCFullYear(),endMonth.getUTCMonth()+1,0)).getUTCDate();
  endMonth.setUTCDate(Math.min(day,lastDay));return endMonth.toISOString().slice(0,10);
}
function plannedPassSummaryV162(dogId){
  const interest=(state.data?.pass_requests||[]).find(p=>passAllowsDogV244(p,dogId)&&p.status==='pending');
  if(!interest)return null;
  const total=Number(interest.total_entries)||10,today=bratislavaToday(),fiveWeeks=passFiveWeeksV628(total,today);
  const sameInterestDog=r=>fiveWeeks?passAllowsDogV244(interest,r.dog_id):Number(r.dog_id)===Number(dogId);
  const dates=[...(state.data?.reservations||[]).filter(r=>sameInterestDog(r)&&r.status==='booked'&&!r.pass_id&&Number(r.planned_entry_number)>0&&Number(r.planned_pass_total)===total),
    ...(state.data?.requests||[]).filter(r=>sameInterestDog(r)&&['pending','approved'].includes(r.status)&&Number(r.planned_pass_request_id)===Number(interest.id))]
    .map(r=>String(r.reservation_date)).filter(date=>date>=today).sort();
  const start=dates[0]||null;
  const until=passProjectedExpiryV628(start,total,today);
  return {total,start,until,fiveWeeks};
}
function renderPassSummaryCore(){
  const source=$('passSummary');
  delete source.dataset.validityStartV452;delete source.dataset.validityEndV452;delete source.dataset.validityPendingV635;
  const d=selectedDog(),today=bratislavaToday();
  const completedToday=d?(state.data?.passes||[]).find(pass=>passAllowsDogV244(pass,d.id)&&Number(pass.used_entries)===Number(pass.total_entries)&&(state.data?.reservations||[]).some(r=>Number(r.dog_id)===Number(d.id)&&Number(r.pass_id)===Number(pass.id)&&r.status==='attended'&&r.reservation_date===today)):null;
  const p=completedToday||(d?activePassFor(d.id):null),planned=d?plannedPassSummaryV162(d.id):null;
  if(p){
    // Use only the actual dates of the same active pass rendered below; never infer a private progress period.
    if(p.status==='active'&&!p.no_expiry&&p.valid_from&&p.valid_until){source.dataset.validityStartV452=p.valid_from;source.dataset.validityEndV452=p.valid_until;}
    const firstBooked=Number(p.used_entries)===0?(state.data?.reservations||[]).filter(r=>(Number(r.dog_id)===Number(d.id)||(passFiveWeeksV628(p.total_entries,p.purchased_on)&&passAllowsDogV244(p,r.dog_id)))&&Number(r.pass_id)===Number(p.id)&&r.status==='booked'&&r.reservation_date>=today).map(r=>r.reservation_date).sort()[0]:null;
    let start=p.valid_from||firstBooked,until=p.valid_until;
    if(start&&!until&&!p.no_expiry)until=passProjectedExpiryV628(start,p.total_entries,p.purchased_on);
    if(p.status==='active'&&!p.no_expiry&&Number(p.used_entries)===0&&!p.valid_from&&!p.valid_until&&firstBooked&&until)source.dataset.validityPendingV635='true';
    const validity=(p.status==='queued'&&p.no_expiry===true)?'':p.no_expiry===true?'<small>Platnosť bez obmedzenia</small>':Number(p.used_entries)===0&&start?`<small>Platnosť od ${skDate(start)}${until?` do ${skDate(until)}`:''}</small>`:until?`<small>Platí do ${skDate(until)}</small>`:'';
    $('passSummary').innerHTML=`<span>Permanentka</span><small>Použité vstupy</small><strong>${Number(p.used_entries)||0} z ${Number(p.total_entries)||0}</strong>${validity}`;
    return;
  }
  if(planned){$('passSummary').innerHTML=`<span>Permanentka</span><small>Použité vstupy</small><strong>0 z ${planned.total}</strong>${planned.start?`<small>Platnosť od ${skDate(planned.start)} do ${skDate(planned.until)}</small>`:(planned.fiveWeeks?'<small class="pass-validity-pending" title="Platí 5 týždňov od prvého použitia">5 týždňov od 1. vstupu</small>':'<small class="pass-validity-pending" title="Platí 2 mesiace od prvého použitia">2 mesiace od 1. vstupu</small>')}`;return}
  if(d?.default_entry_type==='free'){
    $('passSummary').innerHTML='<span>Vstup</span><strong class="free-entry-label-v96">Bezplatne</strong>';
    return;
  }
  $('passSummary').innerHTML='<span>Vstup</span><strong class="single-entry-label-v75">Jednorazový</strong>';
}
let customerPassSummaryDate='';
function renderPassSummary(){customerPassSummaryDate=bratislavaToday();const out=renderPassSummaryCore();runCustomerHooks('afterRenderPassSummary',out);return out}
function futureItems(today=overviewClock().date){const reservations=state.data?.reservations||[];const inactive=new Set(reservations.filter(r=>r.status!=='booked').map(r=>Number(r.id)));const requests=(state.data?.requests||[]).filter(r=>r.reservation_date>=today&&['pending','approved'].includes(r.status)&&!inactive.has(Number(r.reservation_id)));const covered=new Set(requests.map(r=>Number(r.reservation_id)).filter(Boolean));const legacy=reservations.filter(r=>r.status==='booked'&&r.reservation_date>=today&&!covered.has(Number(r.id))).map(r=>({...r,status:'approved',_legacy:true,reservation_id:r.id}));return [...requests,...legacy].sort((a,b)=>String(a.reservation_date).localeCompare(String(b.reservation_date)))}
function bookingEntrySummaryV326(row){
  const reservation=(state.data?.reservations||[]).find(r=>Number(r.id)===Number(row.reservation_id));
  const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(row.dog_id));
  const number=Number(reservation?.planned_entry_number||reservation?.actual_entry_number||row.projected_entry_number||row.planned_entry_number)||0,total=Number(reservation?.planned_pass_total||reservation?.actual_pass_total||row.projected_pass_total||row.planned_pass_total)||0;
  const passId=Number(row.pass_id||reservation?.pass_id)||0;
  const isPlanned=!!row.planned_pass_request_id||!!(passId&&(state.data?.passes||[]).some(p=>Number(p.id)===passId&&p.status==='queued'));
  const type=reservation?.entry_type||row.entry_type||dog?.default_entry_type;
  const pendingSingle=row.status==='pending'&&!number&&!total&&!reservation&&row.billing_choice==='auto'&&!row.projected_pass_id&&!row.planned_pass_request_id&&type!=='free';
  return {isPlanned,number,total,label:number&&total?`Plánovaný vstup ${number} z ${total}`:pendingSingle||type==='single'?'Jednorazový vstup':type==='free'?'Bezplatný vstup':type==='pass'?'Vstup z permanentky':''};
}
function customerManagementClosedV314(date,now=new Date()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||'')))return false;
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
  const clock={date:parts.year+'-'+parts.month+'-'+parts.day,minutes:Number(parts.hour)*60+Number(parts.minute)},previous=new Date(date+'T12:00:00Z');previous.setUTCDate(previous.getUTCDate()-1);
  const cutoffDate=previous.toISOString().slice(0,10);
  return clock.date>cutoffDate||(clock.date===cutoffDate&&clock.minutes>=19*60);
}
async function cancelBooking(btn){
  const accountId=state.session?.user?.id;
  const requestId=Number(btn.dataset.request)||0,reservationId=Number(btn.dataset.reservation)||0;
  const row=(state.data?.requests||[]).find(r=>Number(r.id)===requestId)||(state.data?.reservations||[]).find(r=>Number(r.id)===reservationId)||(state.data?.requests||[]).find(r=>reservationId>0&&Number(r.reservation_id)===reservationId);
  if(!row)return;
  const reasonChoice=await window.customerChooseCancelReasonV326?.(row);
  if(!reasonChoice||accountId!==state.session?.user?.id)return;
  const reason=reasonChoice==='illness'?'Psík ochorel':reasonChoice==='reschedule'?'Chcem zmeniť termín':null;
  if(reasonChoice==='contact'||customerManagementClosedV314(row.reservation_date)){
    const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(row.dog_id));
    window.customerDesignKeepPickerForChat?.();
    window.openCustomerLateBookingMessage?.(Number(row.dog_id),row.reservation_date,'Dobrý deň, prosím o zrušenie rezervácie pre '+(dog?.name||'psíka')+' na '+skDay(row.reservation_date)+' '+skDate(row.reservation_date)+'.'+(reason?' Dôvod: '+reason+'.':''),true);
    return;
  }
  if(btn.disabled)return;btn.disabled=true;
  let rebookDogId=null;
  try{loading(true);await api({action:'cancel_booking',request_id:requestId,reservation_id:reservationId,reason});if(accountId!==state.session?.user?.id)return;const linkedId=reservationId||Number(row.reservation_id)||0,reservation=(state.data?.reservations||[]).find(r=>Number(r.id)===linkedId);row.status='cancelled';if(reservation)reservation.status='cancelled';if(linkedId)for(const request of state.data?.requests||[])if(Number(request.reservation_id)===linkedId)request.status='cancelled';renderUpcoming();renderDays();renderMessages();renderPassSummary();toast(reasonChoice==='reschedule'?'Rezervácia bola zrušená. Vyberte nový termín.':'Rezervácia bola zrušená.');queueCustomerSync('bookings',80);if(reasonChoice==='reschedule')rebookDogId=Number(row.dog_id)||null;}catch(e){toast(e.message)}finally{btn.disabled=false;loading(false)}
  if(rebookDogId&&accountId===state.session?.user?.id){
    if(state.activeTab!=='booking')switchTab('booking');
    window.openBookingPickerV37?.(rebookDogId);
    if(!$('bookingPickerV37')?.classList.contains('hidden')){
      const title=$('bookingPickerTitleV37');
      title?.setAttribute('tabindex','-1');
      title?.focus({preventScroll:true});
    }
  }
}
async function cancelTaxiV326(btn){
  if(btn.disabled)return;
  const requestId=Number(btn.dataset.taxiCancelRequest)||0,reservationId=Number(btn.dataset.taxiCancelReservation)||0;
  const row=futureItems().find(r=>requestId?Number(r.id)===requestId&&!r._legacy:Number(r.reservation_id)===reservationId);
  if(!row)return;
  if(customerManagementClosedV314(row.reservation_date)){
    window.customerDesignKeepPickerForChat?.();
    window.openCustomerLateBookingMessage?.(Number(row.dog_id),row.reservation_date,'Dobrý deň, prosím o zrušenie iba taxíka pre '+dogName(row.dog_id)+' na '+skDate(row.reservation_date)+'. Rezerváciu škôlky ponechajte.',true);return;
  }
  btn.disabled=true;
  const accountId=state.session?.user?.id;
  try{loading(true);const result=await authFetch('/rest/v1/rpc/portal_cancel_taxi_v326',{method:'POST',headers:{Authorization:'Bearer '+state.session.access_token},body:JSON.stringify({p_request_id:requestId||null,p_reservation_id:reservationId||null})});if(accountId!==state.session?.user?.id)return;const id=Number(result.reservation_id)||0;for(const request of state.data?.requests||[])if((id&&Number(request.reservation_id)===id)||Number(request.id)===requestId)Object.assign(request,{taxi_mode:'none',taxi_amount:0,requested_taxi_mode:null,requested_taxi_amount:null,taxi_change_status:null});const reservation=(state.data?.reservations||[]).find(r=>Number(r.id)===id);if(reservation)Object.assign(reservation,{taxi_mode:'none',taxi_service:'none',taxi_amount:0});renderDays();renderUpcoming();toast('Taxík bol zrušený. Rezervácia zostáva platná.');queueCustomerSync('bookings',80);return true;}catch(e){toast(e.message||'Taxík sa nepodarilo zrušiť.');}finally{btn.disabled=false;loading(false);}
}
function bookingFor(dogId,date){return (state.data?.requests||[]).find(r=>Number(r.dog_id)===Number(dogId)&&r.reservation_date===date&&['pending','approved'].includes(r.status))||(state.data?.reservations||[]).find(r=>Number(r.dog_id)===Number(dogId)&&r.reservation_date===date)}
function applyLocalBooking(result,fallback,deferRender=false){const row=result?.data||result?.booking||result?.request||fallback;if(!row)return;const rows=state.data?.requests||(state.data.requests=[]),index=rows.findIndex(r=>Number(r.id)===Number(row.id));if(index>=0)rows[index]={...rows[index],...row};else rows.push({...fallback,...row});if(!deferRender){renderUpcoming();renderDays();renderMessages();renderPassSummary()}}
async function loadAnnouncements(force=false){return customerRenderers.announcements?customerRenderers.announcements(force):undefined}
function renderMessagesCore(){const rows=state.data?.messages||[];$('messageThread').innerHTML=rows.length?rows.map(m=>`<div class="message-bubble ${m.sender_role==='customer'?'mine':''}"><p>${esc(m.body)}</p><small>${skTime(m.created_at)}</small></div>`).join(''):'<div class="message-empty">Zatiaľ tu nemáte žiadne správy.</div>';setTimeout(()=>{$('messageThread').scrollTop=$('messageThread').scrollHeight},0);const opts=futureItems();$('messageBooking').innerHTML='<option value="">Bez konkrétnej rezervácie</option>'+opts.map(r=>`<option value="${r.id||''}">${esc(dogName(r.dog_id))} · ${skDate(r.reservation_date)}</option>`).join('')}
function renderMessages(){const out=renderMessagesCore();runCustomerHooks('afterRenderMessages',out);return out}
function updateUnreadCore(){const unread=(state.data?.messages||[]).some(m=>m.sender_role==='staff'&&!m.read_at);$('messageUnread').classList.toggle('hidden',!unread);$('menuMessageUnread')?.classList.toggle('hidden',!unread)}
function updateUnread(){const out=updateUnreadCore();runCustomerHooks('afterUpdateUnread',out);syncCustomerAppBadgeV186();return out}
function renderDogSelector(){const dogs=state.data?.dogs||[];$('dogSelectorWrap').classList.toggle('hidden',dogs.length<=1);const options=dogs.map(d=>`<option value="${d.id}" ${Number(d.id)===Number(state.selectedDogId)?'selected':''}>${esc(d.name)}</option>`).join('');$('dogSelector').innerHTML=options;const booking=$('bookingDogSelector');if(booking){booking.classList.toggle('hidden',dogs.length<=1);booking.innerHTML=options}}
function totalVisits(dog){const visits=(state.data?.visits||[]).filter(v=>Number(v.dog_id)===Number(dog.id)).length;const monthly=(state.data?.monthly_totals||[]).filter(m=>Number(m.dog_id)===Number(dog.id)).reduce((s,m)=>s+Number(m.visits||0),0);return Math.max(Number(dog.legacy_total_visits)||0,visits,monthly)}
function ensureDogFormInModalV51(){
  const modal=$('dogDetailsModal'),form=$('dogForm'),card=modal?.querySelector('.dog-details-card');
  if(form&&card&&form.parentElement!==card)card.appendChild(form);
}

let dogEditorKeyboardBoundV211=false,dogEditorResizeFrameV211=0;
let dogEditorPageScrollV370=0,dogEditorReturnFocusV370=null;
function clearDogEditorViewportV211(){
 const modal=$('dogDetailsModal');if(!modal)return;
 modal.style.removeProperty('--dog-editor-height-v211');
 modal.style.removeProperty('--dog-editor-top-v211');
}
function fitDogEditorViewportV211(){
 dogEditorResizeFrameV211=0;
 const modal=$('dogDetailsModal');
 if(!modal||modal.classList.contains('hidden'))return;
 const viewport=window.visualViewport;
 const visibleHeight=Math.max(240,Math.round(viewport?.height||window.innerHeight));
 const offsetTop=Math.max(0,Math.round(viewport?.offsetTop||0));
 modal.style.setProperty('--dog-editor-height-v211',visibleHeight+'px');
 modal.style.setProperty('--dog-editor-top-v211',offsetTop+'px');
 const active=document.activeElement,card=modal.querySelector('.dog-details-card');
 if(!card||!active||!modal.contains(active)||!active.matches('textarea,input,select'))return;
 requestAnimationFrame(()=>{
  if(modal.classList.contains('hidden')||document.activeElement!==active)return;
  const a=active.getBoundingClientRect(),c=card.getBoundingClientRect();
  const bottom=Math.min(c.bottom,offsetTop+visibleHeight-12);
  if(a.bottom>bottom)card.scrollTop+=a.bottom-bottom+24;
  else if(a.top<c.top+8)card.scrollTop-=c.top+8-a.top;
 });
}
function requestDogEditorFitV211(){
 if(!dogEditorResizeFrameV211)dogEditorResizeFrameV211=requestAnimationFrame(fitDogEditorViewportV211);
}
function ensureDogEditorKeyboardV211(){
 if(dogEditorKeyboardBoundV211)return;
 dogEditorKeyboardBoundV211=true;
 const modal=$('dogDetailsModal');if(!modal)return;
 modal.addEventListener('focusin',event=>{
  if(event.target.matches('textarea,input,select')){
   requestDogEditorFitV211();
   setTimeout(requestDogEditorFitV211,110);
   setTimeout(requestDogEditorFitV211,300);
  }
 });
 modal.addEventListener('input',event=>{
  if(event.target.matches('textarea'))requestDogEditorFitV211();
 });
 window.visualViewport?.addEventListener('resize',requestDogEditorFitV211,{passive:true});
 window.visualViewport?.addEventListener('scroll',requestDogEditorFitV211,{passive:true});
 window.addEventListener('resize',requestDogEditorFitV211,{passive:true});
}

let dogDetailsModeV96='details',dogDetailsMandatoryV96=false,dogDetailsSnapshotV96='';
// v470: one vaccination editor, read-only summary and a two-step photo/date flow.
let vaccineWizardViewV470='summary',vaccineRenewalQueueV470=null;
function startVaccineRenewalQueueV470(ids){
 const account=state.session?.user?.id,own=state.data?.dogs||[];
 const dogs=[...new Set(ids.map(Number))].filter(id=>own.some(d=>Number(d.id)===id));
 if(!account||!dogs.length||!$('dogDetailsModal')?.classList.contains('hidden'))return false;
 vaccineRenewalQueueV470={account,ids:dogs,index:0};
 return openQueuedVaccineDogV470();
}
function openQueuedVaccineDogV470(){
 const q=vaccineRenewalQueueV470;
 if(!q||q.account!==state.session?.user?.id){vaccineRenewalQueueV470=null;return false;}
 while(q.index<q.ids.length){
  const id=q.ids[q.index],dog=(state.data?.dogs||[]).find(d=>Number(d.id)===id);
  if(!dog){q.index++;continue;}
  clearVaccinationProofStageV104();state.selectedDogId=id;
  renderDogSelector();renderDog();renderPassSummary();renderUpcoming();renderDays();
  openDogDetails('vaccinations',false,'photos');return true;
 }
 vaccineRenewalQueueV470=null;return false;
}
function advanceVaccineRenewalQueueV470(dogId){
 const q=vaccineRenewalQueueV470;
 if(!q||q.account!==state.session?.user?.id||q.ids[q.index]!==Number(dogId)){vaccineRenewalQueueV470=null;return false;}
 q.index++;return openQueuedVaccineDogV470();
}

function vaccineDateAddV470(iso,days){const d=new Date(String(iso).slice(0,10)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):'';}
function customerEstablishedDogV470(dog){return !!dog&&(state.data?.visits||[]).some(v=>Number(v.dog_id)===Number(dog.id)&&v.visit_date&&String(v.visit_date)<=bratislavaToday());}
function customerVaccinationsBookingEligibleV470(dog,day=bratislavaToday()){
 if(!dog||!day)return false;
 const rows=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===Number(dog.id));
 const required=['rabies','infectious','kennel_cough',...(rows.some(v=>v.vaccination_type==='lepto_l4')?['lepto_l4']:[])];
 const floor=vaccineDateAddV470(day,customerEstablishedDogV470(dog)?-20:0);
 return !!floor&&vaccinationProofsForDogV104(dog.id).length>0&&required.every(type=>rows.some(v=>v.vaccination_type===type&&v.valid_until&&String(v.valid_until)>=floor));
}
function syncVaccineWizardV470(){
 const modal=$('dogDetailsModal'),active=dogDetailsModeV96==='vaccinations',view=vaccineWizardViewV470;
 if(!modal)return;
 if(active)modal.dataset.vaccineView=view;else delete modal.dataset.vaccineView;
 const busy=active&&(window.__vaccinationProofProcessingV105===true||!!vaccinationProofUploadInFlightV143||vaccProofEditBusyV244);
 const photos=active&&view==='photos',dates=active&&view==='dates',summary=active&&view==='summary';
 const hasPhoto=active&&vaccinationProofsForDogV104(Number($('dogId')?.value||0)).length>0;
 const pending=active&&vaccinationProofFilesV104.length>0;
 const dog=selectedDog(),isEn=window.ChvostikovoLocale?.getLanguage?.()==='en',title=$('dogDetailsTitle');
 if(active&&title){const label=(isEn?'Vaccinations':'Očkovania')+((state.data?.dogs||[]).length>1&&dog?.name?' · '+dog.name:'');if(title.textContent!==label)title.textContent=label;}
 const next=$('vaccWizardNextV470'),edit=$('vaccWizardEditV470'),back=$('vaccWizardBackV470'),add=$('vaccWizardAddV470'),input=$('vaccProofLibraryV104');
 if(next){next.classList.toggle('hidden',!photos);next.disabled=!photos||busy||pending||!hasPhoto;next.setAttribute('aria-busy',String(!!busy));next.textContent=busy?'Ukladám fotografie…':'Pokračovať';}
 edit?.classList.toggle('hidden',!summary);
 back?.classList.toggle('hidden',!dates);if(back)back.disabled=!!busy;
 if(add){add.classList.toggle('hidden',!photos);add.setAttribute('aria-disabled',String(!photos||busy||pending||vaccinationProofsForDogV104(Number($('dogId')?.value||0)).length>=5));}
 if(input)input.disabled=!photos||!!busy||!!pending||vaccinationProofsForDogV104(Number($('dogId')?.value||0)).length>=5;
 const submit=$('dogForm')?.querySelector('button[type="submit"]');if(submit){submit.classList.toggle('hidden',active&&!dates);submit.disabled=!!busy;}
 for(const id of ['rabiesUntil','infectiousUntil','kennelUntil','leptoL4UntilV211']){const field=$(id);if(field)field.disabled=active&&!dates;}
 $('vaccWizardStepV470')?.classList.toggle('hidden',!photos&&!dates);
 const step=$('vaccWizardStepV470');if(step){step.dataset.step=dates?'2':'1';step.textContent=photos?(isEn?'Step 1 of 2':'Krok 1 z 2'):(isEn?'Step 2 of 2':'Krok 2 z 2');}
 if(summary){const l4=$('leptoL4DetailsV211');if(l4&&$('leptoL4UntilV211')?.value)l4.open=true;}
 const editLabel=$('vaccWizardEditV470');if(summary&&editLabel)editLabel.textContent=['rabiesUntil','infectiousUntil','kennelUntil'].every(id=>!!$(id)?.value)?(isEn?'Update vaccinations':'Aktualizovať očkovania'):(isEn?'Complete vaccinations':'Doplniť očkovania');
 const later=$('dogVaccinationsLaterV413');if(later){later.classList.toggle('hidden',!active||summary||!dogDetailsMandatoryV96||customerVaccinationsCompleteV96(selectedDog()));later.disabled=!!busy;}
}
function setVaccineWizardV470(view){vaccineWizardViewV470=view;syncVaccineWizardV470();renderVaccinationProofsV104(Number($('dogId')?.value||0));const modal=$('dogDetailsModal');if(modal){modal.scrollTop=0;modal.querySelector('.dog-details-card')?.scrollTo?.(0,0);}requestDogEditorFitV211();}

let dogSaveInFlightV145=false,customerMutationRevisionV145=0;
function customerVaccinationsCompleteV96(dog){
  if(!dog)return false;
  const required=['rabies','infectious','kennel_cough'];
  const rows=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===Number(dog.id));
  const proofs=(state.data?.vaccination_proofs||[]).filter(p=>Number(p.dog_id)===Number(dog.id));
  const today=typeof bratislavaClockV95==='function'?bratislavaClockV95().date:new Date().toISOString().slice(0,10);
  return proofs.length>0&&required.every(type=>rows.some(v=>v.vaccination_type===type&&v.valid_until&&String(v.valid_until)>=today))&&(!rows.some(v=>v.vaccination_type==='lepto_l4')||rows.some(v=>v.vaccination_type==='lepto_l4'&&v.valid_until&&String(v.valid_until)>=today));
}
window.customerVaccinationsCompleteV96=customerVaccinationsCompleteV96;

/* v307: explain missing versus expired vaccinations before opening the booking picker.
   Use already loaded scoped dog/vaccination/proof data; leave the server booking gate unchanged. */
let bookingVaccineReturnFocusV307=null;
function bookingVaccineProblemsV307(){
  const today=typeof bratislavaClockV95==='function'?bratislavaClockV95().date:new Date().toISOString().slice(0,10);
  return (state.data?.dogs||[]).filter(dog=>!customerVaccinationsBookingEligibleV470(dog)).map(dog=>{
    const rows=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===Number(dog.id));
    const proofs=(state.data?.vaccination_proofs||[]).filter(p=>Number(p.dog_id)===Number(dog.id));
    let missing=proofs.length===0,expired=false;
    for(const type of ['rabies','infectious','kennel_cough','lepto_l4']){
      const ofType=rows.filter(v=>v.vaccination_type===type);
      if(type==='lepto_l4'&&!ofType.length)continue;
      if(!ofType.length||!ofType.some(v=>v.valid_until))missing=true;
      if(ofType.some(v=>v.valid_until&&String(v.valid_until)<today))expired=true;
    }
    return {dog,missing,expired};
  });
}
function closeBookingVaccineGateV307(restoreFocus=true){
  const modal=$('bookingVaccineModalV307');
  if(!modal||modal.classList.contains('hidden'))return;
  modal.classList.add('hidden');
  document.documentElement.classList.remove('customer-modal-open');
  if(restoreFocus&&bookingVaccineReturnFocusV307?.isConnected)bookingVaccineReturnFocusV307.focus({preventScroll:true});
  bookingVaccineReturnFocusV307=null;
}
function openBookingVaccineGateV307(){
  const problems=bookingVaccineProblemsV307();
  if(!problems.length)return false;
  let modal=$('bookingVaccineModalV307');
  if(!modal){
    modal=document.createElement('div');
    modal.id='bookingVaccineModalV307';
    modal.className='legal-modal booking-vaccine-modal-v307 hidden';
    modal.setAttribute('role','dialog');
    modal.setAttribute('aria-modal','true');
    modal.setAttribute('aria-labelledby','bookingVaccineTitleV307');
    modal.setAttribute('aria-describedby','bookingVaccineBodyV307');
    modal.innerHTML='<section class="legal-card booking-vaccine-card-v307"><button type="button" class="legal-close booking-vaccine-close-v307" aria-label="Zavrieť">×</button><span class="legal-kicker">🐾 Pred rezerváciou</span><h2 id="bookingVaccineTitleV307"></h2><p id="bookingVaccineBodyV307" class="booking-vaccine-body-v307"></p><div id="bookingVaccineListV307" class="booking-vaccine-list-v307"></div><button type="button" class="booking-vaccine-cancel-v307">Zavrieť</button></section>';
    modal.querySelector('.booking-vaccine-close-v307').addEventListener('click',()=>closeBookingVaccineGateV307());
    modal.querySelector('.booking-vaccine-cancel-v307').addEventListener('click',()=>closeBookingVaccineGateV307());
    modal.addEventListener('click',e=>{if(e.target===modal)closeBookingVaccineGateV307()});
    modal.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();closeBookingVaccineGateV307();return}
      if(e.key!=='Tab')return;
      const focusable=[...modal.querySelectorAll('button:not([disabled]):not([hidden])')];
      const first=focusable[0],last=focusable[focusable.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    });
    document.body.append(modal);
  }
  const hasMissing=problems.some(x=>x.missing),hasExpired=problems.some(x=>x.expired);
  $('bookingVaccineTitleV307').textContent=hasMissing&&hasExpired?'Doplňte alebo aktualizujte očkovania':hasMissing?'Doplňte očkovania':'Aktualizujte očkovania';
  const many=(state.data?.dogs||[]).length>1;
  const bellin=window.customerBellinBookingPreview?.()===true;
  modal.toggleAttribute('data-bellin-ordinary-aria',bellin);
  modal.querySelector('.booking-vaccine-cancel-v307').hidden=bellin;
  $('bookingVaccineBodyV307').textContent='Pred rezerváciou je potrebné doplniť alebo aktualizovať povinné očkovania '+(many?'vašich psíkov.':'vášho psíka.')+(many||!bellin?' Vyberte psíka a otvorte jeho očkovania.':' Otvorte jeho očkovania.');
  const list=$('bookingVaccineListV307');list.replaceChildren();
  for(const item of problems){
    const row=document.createElement('div');row.className='booking-vaccine-row-v307';
    const info=document.createElement('div');info.className='booking-vaccine-info-v307';
    const name=document.createElement('strong');name.textContent=item.dog.name||'Psík';
    const detail=document.createElement('small');
    detail.textContent=item.missing&&item.expired?'Chýbajúce aj neplatné očkovania':item.missing?'Chýbajúce očkovania alebo fotka očkovacieho preukazu.':'Očkovania po platnosti';
    info.append(name,detail);
    const action=document.createElement('button');action.type='button';action.className='booking-vaccine-action-v307';
    action.textContent=bellin?'Otvoriť očkovania':'Otvoriť očkovania ›';
    action.setAttribute('aria-label','Otvoriť očkovania: '+(item.dog.name||'Psík'));
    action.addEventListener('click',()=>{
      const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(item.dog.id));
      closeBookingVaccineGateV307(false);
      if(!dog)return;
      if(Number(state.selectedDogId)!==Number(dog.id)){
        rememberVaccineDraftV287();clearVaccinationProofStageV104();
        state.selectedDogId=Number(dog.id);
        renderDogSelector();renderPassSummary();renderDog();renderUpcoming();renderDays();
      }
      switchTab('menu');
      openDogDetails('vaccinations',false,'photos');
    });
    row.append(info,action);list.append(row);
  }
  // With two dogs, do not make the vaccinated dog wait for the other dog's update.
  for(const dog of (state.data?.dogs||[]).filter(d=>customerVaccinationsBookingEligibleV470(d))){
    if(!problems.length)continue;
    const row=document.createElement('div');row.className='booking-vaccine-row-v307 booking-vaccine-ready-row-v307';
    const info=document.createElement('div');info.className='booking-vaccine-info-v307';
    const name=document.createElement('strong');name.textContent=dog.name||'Psík';
    const detail=document.createElement('small');detail.textContent=customerVaccinationsCompleteV96(dog)?'Očkovania sú platné':'Rezerváciu je možné zadať. Aktualizujte očkovania.';
    info.append(name,detail);
    const action=document.createElement('button');action.type='button';
    action.className='booking-vaccine-action-v307 booking-vaccine-ready-v307';
    action.textContent='Rezervovať iba tohto psíka ›';
    action.setAttribute('aria-label','Rezervovať psíka: '+(dog.name||'Psík'));
    action.addEventListener('click',()=>{
      closeBookingVaccineGateV307(false);
      switchTab('booking');
      window.openBookingPickerV37?.(Number(dog.id));
    });
    row.append(info,action);list.append(row);
  }
  bookingVaccineReturnFocusV307=document.activeElement;
  modal.classList.remove('hidden');
  document.documentElement.classList.add('customer-modal-open');
  modal.querySelector('.booking-vaccine-action-v307')?.focus({preventScroll:true});
  return true;
}

function dogFormSnapshotV96(){
  const form=$('dogForm');if(!form)return'';
  // Most existing controls have an id but no name, so FormData omitted edits.
  return JSON.stringify([...form.querySelectorAll('input,select,textarea')].filter(el=>el.id).map(el=>[
    el.id,el.type==='checkbox'||el.type==='radio'?el.checked:el.type==='file'?[...el.files||[]].map(f=>[f.name,f.size,f.lastModified]):el.value
  ]));
}
function vaccinationDaysWordV96(n){return n===1?'deň':n>=2&&n<=4?'dni':'dní'}
function vaccinationValidityV96(validUntil){
  if(!validUntil)return {kind:'neutral',text:'Platnosť: dátum konca zatiaľ nebol zadaný'};
  const todayIso=typeof bratislavaClockV95==='function'?bratislavaClockV95().date:new Date().toISOString().slice(0,10);
  const today=new Date(todayIso+'T12:00:00'),until=new Date(String(validUntil).slice(0,10)+'T12:00:00');
  const days=Math.round((until-today)/86400000);
  if(!Number.isFinite(days))return {kind:'neutral',text:'Platnosť: dátum konca zatiaľ nebol zadaný'};
  if(days<0){const n=Math.abs(days);return {kind:'expired',text:'Platnosť: skončila pred '+n+' '+vaccinationDaysWordV96(n)}}
  if(days===0)return {kind:'warning',text:'Platnosť: končí dnes'};
  return {kind:days<=7?'warning':'valid',text:'Platnosť: ešte '+days+' '+vaccinationDaysWordV96(days)};
}
// The available date is expiry, not administration: meter is a final-365-day countdown.
function vaccineExpiryMeterV471(until,today){
 if(!until||!today)return null;
 const end=Date.parse(String(until).slice(0,10)+'T12:00:00Z'),start=Date.parse(String(today).slice(0,10)+'T12:00:00Z');
 if(!Number.isFinite(end)||!Number.isFinite(start))return null;
 const days=Math.round((end-start)/86400000);
 return {days,percent:Math.min(100,Math.max(0,(365-days)/365*100)),kind:days<3?'expired':days<30?'warning':'valid'};
}
// One visual status and icon; server eligibility and the D7 reminders are separate.
function vaccineStatusLevelV477(until,today=bratislavaToday()){
 const meter=vaccineExpiryMeterV471(until,today);
 return !meter||meter.days<0?'expired':meter.days<30?'warning':'valid';
}
function vaccineStatusIconV477(level){
 const icon=document.createElement('span');
 icon.className='vacc-summary-icon-v473 vacc-status-icon-v477';icon.dataset.level=level;icon.setAttribute('role','img');
 icon.setAttribute('aria-label',level==='expired'?'Neplatné alebo neúplné očkovanie':level==='warning'?'Blížiaci sa koniec platnosti':'Platné očkovanie');
 const shape=level==='warning'?'<path class="vacc-status-shape-v477" d="M10.3 4.2a2 2 0 0 1 3.4 0l8 13.5A2 2 0 0 1 20 21H4a2 2 0 0 1-1.7-3.3z"/>':'<circle class="vacc-status-shape-v477" cx="12" cy="12" r="10"/>';
 icon.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+shape+'<path class="vacc-status-mark-v477" d="'+(level==='valid'?'m7.5 12 3 3 6-6':'M12 8v5m0 4h.01')+'"/></svg>';
 return icon;
}
function dogVaccineStatusV477(dog){
 if(!customerVaccinationsCompleteV96(dog))return 'expired';
 const rows=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===Number(dog.id));
 const types=['rabies','infectious','kennel_cough',...(rows.some(v=>v.vaccination_type==='lepto_l4')?['lepto_l4']:[])];
 return types.some(type=>{
  const latest=rows.filter(v=>v.vaccination_type===type&&v.valid_until).sort((a,b)=>String(b.valid_until).localeCompare(String(a.valid_until)))[0];
  return latest&&vaccineStatusLevelV477(latest.valid_until)==='warning';
 })?'warning':'valid';
}
function updateVaccinationStatusesV96(){
  // Both locations share the display status; booking eligibility is unchanged.
  for(const [inputId,statusId] of [['rabiesUntil','rabiesStatusV96'],['infectiousUntil','infectiousStatusV96'],['kennelUntil','kennelStatusV96'],['leptoL4UntilV211','leptoL4StatusV211']]){
    const box=$(statusId);if(!box)continue;
    const value=vaccinationValidityV96($(inputId)?.value||'');
    box.className='vaccine-validity-v96 '+value.kind;
    box.textContent='';
    const until=$(inputId)?.value||'',today=typeof bratislavaClockV95==='function'?bratislavaClockV95().date:bratislavaToday(),meter=vaccineExpiryMeterV471(until,today),en=window.ChvostikovoLocale?.getLanguage?.()==='en';
    box.className='vaccine-validity-v96 '+(meter?.kind||'neutral');
    const status=document.createElement('span');status.className='vacc-validity-label-v471';status.textContent=meter?(meter.days<0?(en?'Expired '+(-meter.days)+(-meter.days===1?' day ago':' days ago'):'Platnosť skončila pred '+(-meter.days)+(-meter.days===1?' dňom':' dňami')):meter.days===0?(en?'Expires today':'Platnosť končí dnes'):(en?meter.days+(meter.days===1?' day remaining':' days remaining'):(meter.days>=2&&meter.days<=4?'Zostávajú ':'Zostáva ')+meter.days+' '+vaccinationDaysWordV96(meter.days))):(en?'Expiry date not entered':'Dátum platnosti nie je zadaný');
    if(meter){
      const track=document.createElement('div');track.className='vacc-expiry-track-v471';track.setAttribute('role','progressbar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(Math.round(meter.percent)));track.setAttribute('aria-label',en?'Final 365 days before expiry':'Posledných 365 dní do skončenia platnosti');track.setAttribute('aria-valuetext',status.textContent);track.title=track.getAttribute('aria-label');
      const fill=document.createElement('i');fill.style.width=meter.percent+'%';track.append(fill);box.append(track);
    }
    const foot=document.createElement('div');foot.className='vacc-expiry-foot-v471';foot.append(status);
    if(meter){const badge=document.createElement('span');badge.className='vacc-expiry-date-v471';const parts=until.split('-');badge.textContent=(en?'Valid until ':'Platnosť do ')+Number(parts[2])+'. '+Number(parts[1])+'. '+parts[0];foot.append(badge);}
    box.append(foot);
    // Display status only; the booking/D7 contract and expiry meter stay unchanged.
    box.append(vaccineStatusIconV477(vaccineStatusLevelV477(until,today)));
  }
  const l4=$('leptoL4DetailsV211');if(l4)l4.dataset.hasDate=String(!!$('leptoL4UntilV211')?.value);
}
function updateVaccineSplitLabelV234(){
 const input=$('leptoL4UntilV211'),box=input?.closest('.vaccine-box'),active=!!input?.value;
 const title=box?.querySelector('strong'),hint=box?.querySelector('.vaccine-disease-hint-v96 span:last-child');
 if(title)title.textContent=active?'Infekčné ochorenia (DHPPi)':'Infekčné ochorenia (DHPPi+L)';
 if(hint)hint.textContent=active?'Psia parainfluenza':'Psia parainfluenza · leptospiróza';
 if(input&&!input.dataset.v234Bound){input.dataset.v234Bound='1';input.addEventListener('change',updateVaccineSplitLabelV234)}
}
function openDogDetails(mode='details',mandatory=false,vaccineView=mandatory?'photos':'summary'){
  ensureDogFormInModalV51();const dog=selectedDog();if(!dog)return;
  ensureDogEditorKeyboardV211();
  if(mode!=='vaccinations')clearVaccinationProofStageV104();
  rememberVaccineDraftV287();
  if(Number($('dogId')?.value)!==Number(dog.id)){clearVaccinationProofStageV104();$('vaccProofEditorV244')?.classList.add('hidden')}
  if(mode==='vaccinations')vaccineWizardViewV470=vaccineView;
  fillDogForm(dog,true);
  const draft=mode==='vaccinations'&&vaccineView!=='summary'&&vaccineDraftsV287.get(vaccineKeyV287(dog.id));
  if(draft)['rabiesUntil','infectiousUntil','kennelUntil','leptoL4UntilV211'].forEach((id,i)=>$(id).value=draft[i]);
  vaccinationProofFilesV104=mode==='vaccinations'&&vaccineView!=='summary'?(vaccineStagesV287.get(vaccineKeyV287(dog.id))||[]):[];
  $('vaccineErrorV287')?.remove();updateVaccineSplitLabelV234();
  const l4=$('leptoL4DetailsV211');
  if(l4 && mode==='vaccinations' && mandatory)l4.open=true;
  applyDogDetailsModeV96(mode,mandatory);updateVaccinationStatusesV96();bindVaccinationProofInputsV104();renderVaccinationProofsV104(dog.id);
  renderDetailsPhoto(dog);
  dogDetailsSnapshotV96=dogFormSnapshotV96();
  const editor=$('dogDetailsModal');
  if(editor.classList.contains('hidden')){dogEditorPageScrollV370=window.scrollY;dogEditorReturnFocusV370=document.activeElement;}
  editor.classList.remove('hidden');document.documentElement.classList.add('dog-details-open');
  editor.scrollTop=0;
  const editorCard=editor.querySelector('.dog-details-card');if(editorCard)editorCard.scrollTop=0;
  requestDogEditorFitV211();
  requestAnimationFrame(()=>{if(editor.classList.contains('hidden'))return;requestDogEditorFitV211();editor.scrollTop=0;if(editorCard)editorCard.scrollTop=0});
}

/* v276: generic dog actions ask which authorised dog to edit, without changing existing per-dog cards. */
let dogChoiceReturnFocusV276=null;
function closeDogChoiceV276(restoreFocus=true){
  const modal=$('dogChoiceModalV276');
  if(!modal||modal.classList.contains('hidden'))return;
  modal.classList.add('hidden');document.documentElement.classList.remove('dog-choice-open-v276');
  if(restoreFocus&&dogChoiceReturnFocusV276?.isConnected)dogChoiceReturnFocusV276.focus({preventScroll:true});
}
function openDogWithChoiceV276(mode='details'){
  const dogs=state.data?.dogs||[];
  if(dogs.length<=1){openDogDetails(mode,false);return}
  const modal=$('dogChoiceModalV276'),list=$('dogChoiceListV276');
  if(!modal||!list)return;
  dogChoiceReturnFocusV276=document.activeElement;
  $('dogChoiceContextV276').textContent=mode==='vaccinations'?'Očkovania':'Údaje psíka';
  list.replaceChildren();
  for(const dog of dogs){
    const button=document.createElement('button');button.type='button';button.className='dog-choice-item-v276';
    button.setAttribute('aria-label',(mode==='vaccinations'?'Otvoriť očkovania: ':'Otvoriť údaje: ')+(dog.name||'Psík'));
    const avatar=document.createElement('span');avatar.className='dog-choice-avatar-v276';
    if(dog.photo_url){const img=document.createElement('img');img.src=dog.photo_url;img.alt='';img.decoding='async';avatar.append(img)}
    else avatar.textContent='🐾';
    const name=document.createElement('strong');name.textContent=dog.name||'Psík';
    const arrow=document.createElement('span');arrow.className='dog-choice-arrow-v276';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');
    button.append(avatar,name,arrow);
    button.addEventListener('click',()=>{
      const current=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(dog.id));
      if(!current){closeDogChoiceV276();return}
      closeDogChoiceV276(false);
      if(Number(state.selectedDogId)!==Number(current.id)){
        rememberVaccineDraftV287();clearVaccinationProofStageV104();state.selectedDogId=Number(current.id);
        renderDogSelector();renderPassSummary();renderDog();renderUpcoming();renderDays();
      }
      openDogDetails(mode,false);
    });
    list.append(button);
  }
  modal.classList.remove('hidden');document.documentElement.classList.add('dog-choice-open-v276');
  list.querySelector('button')?.focus({preventScroll:true});
}
$('dogChoiceCloseV276')?.addEventListener('click',()=>closeDogChoiceV276());
$('dogChoiceModalV276')?.addEventListener('click',e=>{if(e.target===$('dogChoiceModalV276'))closeDogChoiceV276()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dogChoiceModalV276')?.classList.contains('hidden')){e.preventDefault();closeDogChoiceV276()}
});
function closeDogDetails(force=false,preserveRenewal=false){
  if(!force&&(dogDetailsMandatoryV96||window.__vaccinationProofProcessingV105||vaccinationProofUploadInFlightV143||vaccProofEditBusyV244))return false;
  if(!force&&dogFormSnapshotV96()!==dogDetailsSnapshotV96&&!confirm('Máte neuložené zmeny. Zavrieť bez uloženia?'))return false;
  rememberVaccineDraftV287();$('dogDetailsModal').classList.add('hidden');document.documentElement.classList.remove('dog-details-open');
  if($('dogDetailsModal').contains(document.activeElement))document.activeElement.blur();
  if(dogEditorResizeFrameV211)cancelAnimationFrame(dogEditorResizeFrameV211);dogEditorResizeFrameV211=0;
  clearDogEditorViewportV211();repairCustomerScrollV60();
  requestAnimationFrame(()=>{if(!$('dogDetailsModal').classList.contains('hidden'))return;window.scrollTo(0,dogEditorPageScrollV370);if(dogEditorReturnFocusV370?.isConnected)dogEditorReturnFocusV370.focus({preventScroll:true});});
  if(!preserveRenewal)vaccineRenewalQueueV470=null;
  dogDetailsMandatoryV96=false;dogDetailsModeV96='details';vaccineWizardViewV470='summary';syncVaccineWizardV470();return true;
}
function renderDogProfilePrompt(){for(const id of ['bookingNotice','dogStatus']){const root=$(id);if(root)root.innerHTML=''}}
function renderDetailsPhoto(dog=selectedDog()){
  const preview=$('dogDetailsPhotoPreview'),button=$('dogDetailsPhotoButton');
  if(!preview||!button)return;
  updateDogPhotoV260(preview,dog);
  preview.className='dog-details-photo-preview '+dogSexClassV100(dog);
  $('dogDetailsPhotoControl').className='dog-details-photo-control '+dogSexClassV100(dog);
  button.setAttribute('aria-label',dog?.photo_url?'Upraviť, zmeniť alebo zmazať fotku':'Pridať fotku');
  button.title=button.getAttribute('aria-label');
  if(!$('dogDetailsModal')?.classList.contains('hidden'))syncDogDetailsSexTintV297();
}
function dogSexClassV100(dog){return dog?.sex==='male'?'dog-male-v100':dog?.sex==='female'?'dog-female-v100':'dog-neutral-v100'}
function renderDogHeaderV56(dog){
  const root=$('dogProfilePhoto');if(!root)return;
  const sexClass=dogSexClassV100(dog);
  const key=String(state.session?.user?.id||'')+'|'+String(dog.id||'');
  if(!root.querySelector('.dog-hub-v99')||root.dataset.dogVisualKey!==key){
    root.innerHTML=`<div class="card dog-photo-feature-v99 ${sexClass}"><div class="dog-photo-paws-v99" aria-hidden="true"></div><div class="dog-photo-feature-inner-v99"><div class="profile-photo-wrap"><span class="dog-avatar profile">🐾</span><button id="dogPhotoActionBtnV89" class="photo-pencil" type="button" title="${dog.photo_url?'Upraviť fotku':'Pridať fotku'}" aria-label="${dog.photo_url?'Upraviť fotku':'Pridať fotku'}">✎</button></div><h2 class="dog-photo-name">${esc(dog.name)}</h2></div></div>
    <div class="card dog-hub-v99"><div class="dog-hub-grid-v99">
      <button id="dogDataOpenV96" class="dog-hub-tile-v99" type="button"><span class="dog-hub-emoji-v99">📝</span><strong>Údaje psíka</strong></button>
      <button id="dogVaccinationsOpenV96" class="dog-hub-tile-v99" type="button"><span class="dog-hub-emoji-v99">💉</span><strong>Očkovania</strong></button>
      <button id="schoolRulesCardV55" class="dog-hub-tile-v99" type="button"><span class="dog-hub-emoji-v99">📄</span><strong>Pravidlá škôlky</strong></button>
      <button id="dogVisitsOpenV99" class="dog-hub-tile-v99 dog-hub-visits-v100" type="button"><span class="dog-hub-emoji-v99">🐾</span><strong>Návštevy psíka v škôlke</strong></button>
      <button class="dog-hub-tile-v99 dog-hub-gradebook-v99" type="button" disabled><span class="dog-hub-emoji-v99">📚</span><span><strong>Žiacka knižka</strong><small>Pripravujeme</small></span></button>
      <button id="dogMenuOpenV99" class="dog-hub-tile-v99" type="button"><span class="dog-hub-emoji-v99">⚙️</span><strong>Nastavenia</strong></button>
    </div></div>`;
    root.dataset.dogVisualKey=key;
    $('dogDataOpenV96')?.addEventListener('click',()=>openDogWithChoiceV276('details'));
    $('dogVaccinationsOpenV96')?.addEventListener('click',()=>openDogWithChoiceV276('vaccinations'));
    $('dogVisitsOpenV99')?.addEventListener('click',()=>window.openDogVisitsV99?.());
    $('dogMenuOpenV99')?.addEventListener('click',()=>window.openCustomerSettingsV102?.());
  }
  const photo=root.querySelector('.dog-avatar.profile');updateDogPhotoV260(photo,dog,dog.name||'Fotka psíka');
  root.querySelector('.dog-photo-name').textContent=dog.name||'Psík';
  root.querySelector('.dog-photo-feature-v99').className='card dog-photo-feature-v99 '+sexClass;
  const action=$('dogPhotoActionBtnV89');action.title=dog.photo_url?'Upraviť fotku':'Pridať fotku';action.setAttribute('aria-label',action.title);
  action.onclick=()=>{const current=selectedDog();current?.photo_url?showPhotoActionsV89(current):selectNewDogPhotoV89()};
}
function renderDogCore(){ensureDogFormInModalV51();const dog=selectedDog();if(!dog){syncDogPrivacyV488(null);$('dogProfilePhoto').innerHTML='';$('dogProfilePhoto').removeAttribute('data-dog-visual-key');$('dogProfileSettings').innerHTML='';$('dogStats').innerHTML=box('info','Psíka najprv priradí Chvostíkovo k vášmu účtu.');$('dogForm').classList.add('hidden');renderDogProfilePrompt();return}$('dogForm').classList.remove('hidden');state.selectedDogId=Number(dog.id);renderDogHeaderV56(dog);renderDetailsPhoto(dog);stabilizeDogVisualV218($('dogProfilePhoto'));stabilizeDogVisualV218($('dogDetailsPhotoPreview'));const cachedPush=state.pushChecked?!!state.pushEnabled:(typeof Notification!=='undefined'&&Notification.permission==='granted'&&localStorage.getItem('chvostikovo_push_enabled')==='1');$('dogProfileSettings').innerHTML=`<div class="card profile-settings"><div class="privacy-row"><div><strong>Upozornenia</strong><small>Rezervácie, správy a oznamy z Chvostíkova.</small></div><button id="pushToggle" class="push-switch syncing ${cachedPush?'active':''}" type="button" aria-label="Upozornenia"><span></span></button></div></div>`;$('pushToggle').addEventListener('click',togglePush);applyPushToggle();$('dogStats').innerHTML='';fillDogForm(dog);renderDogProfilePrompt()}
function renderDog(){const out=renderDogCore();runCustomerHooks('afterRenderDog',out);return out}
function dogCareFields(d){return {allergies:String(d?.allergies||''),temperament:String(d?.temperament||'')}}
function dogBreedWeightValueV124(d){
  const breed=String(d?.breed||'').trim(),rawWeight=Number(d?.weight_kg);
  if(!Number.isFinite(rawWeight)||rawWeight<=0||/\d+(?:[.,]\d+)?\s*kg\b/i.test(breed))return breed;
  const weight=Number.isInteger(rawWeight)?String(rawWeight):String(rawWeight).replace('.',',');
  return (breed?breed+', ':'')+weight+' kg';
}
function parseDogBreedWeightV124(value){
  const text=String(value||'').trim(),match=text.match(/^(.*?)(?:\s*[,;|\/-]?\s*)(\d+(?:[.,]\d+)?)\s*kg\s*$/i);
  if(!match)return {breed:text,weight_kg:null};
  const breed=String(match[1]||'').replace(/[\s,;|\/-]+$/,'').trim(),weight=Number(String(match[2]).replace(',','.'));
  return {breed,weight_kg:Number.isFinite(weight)&&weight>0?weight:null};
}
/* v297: display age and field warnings while entering a date, not only after blur.
   Onboarding may start with an empty date; never save a future birthday. */
function syncDogAgeField(){
  const input=$('dogBirthDate'),age=$('dogAge');
  if(!input||!age)return;
  const today=bratislavaToday(),birth=input.value;
  input.max=today;
  const future=!!birth&&birth>today;
  if(future)input.setAttribute('aria-invalid','true');else input.removeAttribute('aria-invalid');
  $('dogBirthDateErrorV297')?.classList.toggle('hidden',!future);
  const calculated=future?'':dogAgeText(birth);
  age.value=calculated;age.readOnly=true;age.setAttribute('aria-readonly','true');
  age.placeholder=future?'Opravte dátum narodenia':calculated?'Vypočítané z dátumu narodenia':'Vek po zadaní dátumu narodenia';
  age.title=future?'Dátum narodenia nemôže byť v budúcnosti.':'Vek sa automaticky vypočíta po zadaní dátumu narodenia.';
}
/* v297: live preview of gender tint uses unsaved form selection; never alters dog data or image nodes. */
function syncDogDetailsSexTintV297(){
  const sex=$('dogSex')?.value,cls=sex==='male'?'dog-male-v100':sex==='female'?'dog-female-v100':'dog-neutral-v100';
  for(const id of ['dogDetailsPhotoControl','dogDetailsPhotoPreview']){
    const root=$(id);if(!root)continue;
    root.classList.remove('dog-male-v100','dog-female-v100','dog-neutral-v100');
    root.classList.add(cls);
  }
}
function syncDogInlineChoicesV297(){
  for(const id of ['dogSex','dogNeutered']){
    const input=$(id),group=input?.parentElement?.querySelector('.dog-inline-choices-v297');
    if(!group)continue;
    for(const btn of group.querySelectorAll('[data-choice-v297]')){
      const checked=btn.dataset.choiceV297===input.value;
      btn.setAttribute('aria-checked',String(checked));
      btn.tabIndex=checked||(!input.value&&btn===group.firstElementChild)?0:-1;
    }
  }
}
/* v298: show two explicit choices on all platforms, retaining the original
   nullable select as the sole saved value for one or two assigned dogs. */
// Native option text may already be translated when the editor mounts.
// Buttons must originate from canonical Slovak labels so SK/EN can round-trip.
const dogChoiceSkLabelsV412={dogSex:{male:'Pes',female:'Suka'},dogNeutered:{true:'Áno',false:'Nie'}};
function mountDogInlineChoicesV297(){
  for(const id of ['dogSex','dogNeutered']){
    const select=$(id);
    if(!select||select.dataset.inlineChoicesV298==='1')continue;
    const group=document.createElement('div');
    group.className='dog-inline-choices-v297';group.setAttribute('role','radiogroup');
    group.setAttribute('aria-label',select.parentElement?.querySelector('label')?.textContent?.trim()||id);
    for(const option of select.options){
      if(!option.value)continue; // missing data means neither button is selected
      const btn=document.createElement('button');
      btn.type='button';btn.className='dog-inline-choice-v297';btn.textContent=dogChoiceSkLabelsV412[id]?.[option.value]||option.textContent;
      btn.dataset.choiceV297=option.value;btn.setAttribute('role','radio');
      btn.addEventListener('click',()=>{
        select.value=btn.dataset.choiceV297;
        select.dispatchEvent(new Event('change',{bubbles:true}));
        syncDogInlineChoicesV297();
      });
      group.appendChild(btn);
    }
    group.addEventListener('keydown',event=>{
      const buttons=[...group.querySelectorAll('[data-choice-v297]')];
      const current=buttons.indexOf(document.activeElement);
      let next=-1;
      if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(current+1)%buttons.length;
      if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(current+buttons.length-1)%buttons.length;
      if(event.key==='Home')next=0;
      if(event.key==='End')next=buttons.length-1;
      if(next<0)return;
      event.preventDefault();buttons[next].focus();buttons[next].click();
    });
    select.after(group);select.dataset.inlineChoicesV298='1';
    select.classList.add('dog-inline-native-select-v298');select.setAttribute('aria-hidden','true');select.tabIndex=-1;
    select.addEventListener('change',syncDogInlineChoicesV297);
  }
  syncDogInlineChoicesV297();
}
function fillDogForm(d,force=false){
  if(!force&&!$('dogDetailsModal')?.classList.contains('hidden'))return;
  $('dogId').value=d.id;syncDogPrivacyV488(d);$('dogName').value=d.name||'';$('dogBirthDate').value=d.birth_date||'';syncDogAgeField();$('dogBreed').value=d.breed||'';$('dogWeight').value=d.weight_kg??'';$('dogSex').value=d.sex||'';$('dogNeutered').value=d.neutered===true?'true':d.neutered===false?'false':'';syncDogInlineChoicesV297();syncDogDetailsSexTintV297();
  const care=dogCareFields(d);if($('dogAllergies'))$('dogAllergies').value=care.allergies;if($('dogTemperament'))$('dogTemperament').value=care.temperament;
  const allergiesDetails=$('dogAllergiesDetailsV298');if(allergiesDetails)allergiesDetails.open=!!care.allergies.trim();
  const vs=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===Number(d.id));
  for(const [type,inputId] of [['rabies','rabiesUntil'],['infectious','infectiousUntil'],['kennel_cough','kennelUntil'],['lepto_l4','leptoL4UntilV211']]){
    const v=vs.find(x=>x.vaccination_type===type)||{};$(inputId).value=v.valid_until||'';
  }
  const savedL4=vs.some(v=>v.vaccination_type==='lepto_l4'&&v.valid_until);
  const details=$('leptoL4DetailsV211');if(details)details.open=savedL4;
  updateVaccinationStatusesV96();
  renderVaccinationProofsV104(d.id);
}
let vaccinationProofFilesV104=[];
let vaccinationProofReplaceModeV104=false; const vaccinationFreshUploadV234=new Set();
const vaccineDraftsV287=new Map(),vaccineStagesV287=new Map(),vaccineRetriesV287=new Map();
const vaccineKeyV287=id=>String(state.session?.user?.id||'')+':'+Number(id);
function vaccineErrorV287(message,target='vaccProofReplaceV104'){
 let box=$('vaccineErrorV287');if(!box){box=document.createElement('div');box.id='vaccineErrorV287';box.className='error vaccination-error-alert-v289';box.setAttribute('role','alert');box.tabIndex=-1;$('dogVaccinationFieldsV96').prepend(box)}
 box.textContent=message;box.hidden=false;box.focus({preventScroll:true});box.scrollIntoView?.({block:'nearest',behavior:'smooth'});
 $(target)?.setAttribute('aria-invalid','true');
}
function rememberVaccineDraftV287(){const id=Number($('dogId')?.value);if(id&&dogDetailsModeV96==='vaccinations'&&vaccineWizardViewV470!=='summary'&&!$('dogDetailsModal')?.classList.contains('hidden')){vaccineDraftsV287.set(vaccineKeyV287(id),['rabiesUntil','infectiousUntil','kennelUntil','leptoL4UntilV211'].map(id=>$(id)?.value||''));vaccineStagesV287.set(vaccineKeyV287(id),vaccinationProofFilesV104.slice())}}


function vaccinationProofsForDogV104(dogId){
  return (state.data?.vaccination_proofs||[]).filter(p=>Number(p.dog_id)===Number(dogId));
}
function ensureVaccinationProofViewerV104(){
  let modal=$('vaccProofViewerV104');if(modal)return modal;
  document.body.insertAdjacentHTML('beforeend','<div id="vaccProofViewerV104" class="vacc-proof-viewer-v104 hidden" role="dialog" aria-modal="true"><button id="vaccProofViewerCloseV104" class="vacc-proof-viewer-close-v104" type="button" aria-label="Zavrieť">×</button><img id="vaccProofViewerImgV104" alt="Fotografia očkovacieho preukazu"></div>');
  modal=$('vaccProofViewerV104');
  const close=()=>modal.classList.add('hidden');
  $('vaccProofViewerCloseV104').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});
  return modal;
}
function openVaccinationProofViewerV104(url){
  if(!url)return;const modal=ensureVaccinationProofViewerV104();$('vaccProofViewerImgV104').src=url;installVaccinationViewerZoomV244(modal);window.resetVaccViewerZoomV244?.();modal.classList.remove('hidden');
}
async function saveDog(e){
  e.preventDefault();
  if(dogSaveInFlightV145)return;
  if(dogDetailsModeV96==='vaccinations'&&vaccineWizardViewV470!=='dates')return;
  const savedAccountV287=state.session?.user?.id;
  const savedMode=dogDetailsModeV96,mandatoryFlow=dogDetailsMandatoryV96,neut=$('dogNeutered').value,birthDate=$('dogBirthDate').value,sex=$('dogSex').value,ageText=dogAgeText(birthDate)||selectedDog()?.age_text||'',dogId=Number($('dogId').value);
  syncDogAgeField();
  if(birthDate&&birthDate>bratislavaToday()){
    $('dogBirthDate')?.focus({preventScroll:true});
    toast('Dátum narodenia nemôže byť v budúcnosti.');
    return;
  }
  if(savedMode==='details'){
    const breed=$('dogBreed').value.trim(),weightText=String($('dogWeight').value||'').trim();
    const weight=weightText?Number(weightText.replace(',','.')):null;
    if(!birthDate||!breed||!sex){
      toast('Doplňte povinné údaje: dátum narodenia, plemeno a pohlavie psíka.');
      if(!birthDate)$('dogBirthDate')?.focus({preventScroll:true});
      else if(!breed)$('dogBreed')?.focus({preventScroll:true});
      else $('dogSex')?.closest('.grid2')?.querySelector('.dog-inline-choice-v297')?.focus({preventScroll:true});
      return;
    }
    if(weightText&&(!Number.isFinite(weight)||weight<=0||weight>150)){
      toast('Ak zadávate váhu, použite hodnotu od 0,1 do 150 kg.');
      $('dogWeight')?.focus({preventScroll:true});
      return;
    }
  }
  const vaccinations=[
    {type:'rabies',valid_until:$('rabiesUntil').value},
    {type:'infectious',valid_until:$('infectiousUntil').value},
    {type:'kennel_cough',valid_until:$('kennelUntil').value}
  ];
  if(savedMode==='vaccinations'){
    const missingVacc=vaccinations.find(v=>!v.valid_until);
    if(missingVacc){
      vaccineErrorV287('Doplňte dátumy platnosti všetkých troch povinných očkovaní.');
      return;
    }
    const today=typeof bratislavaClockV95==='function'?bratislavaClockV95().date:new Date().toISOString().slice(0,10);
    const expiredVacc=vaccinations.find(v=>String(v.valid_until||'')<today);
    if(expiredVacc){
      vaccineErrorV287('Očkovanie je po platnosti. Po skutočnom preočkovaní zadajte nový dátum „Platí do“ a priložte aktuálnu fotografiu dokladu. Dátum neposúvajte bez preočkovania.');return;
    }
  }
  const l4Date=$('leptoL4UntilV211')?.value||'';
  const hadL4=Boolean((state.data?.vaccinations||[]).find(v=>Number(v.dog_id)===dogId&&v.vaccination_type==='lepto_l4'));
  if(savedMode==='vaccinations'){
    const today=bratislavaToday();
    if(hadL4&&!l4Date){vaccineErrorV287('Evidovanú L4 nemožno vymazať. Ak máte spoločnú DHPPi+L vakcínu, kontaktujte škôlku.');return;}
    if(l4Date&&l4Date<today){vaccineErrorV287('L4 je po platnosti. Po preočkovaní zadajte nový dátum a aktuálnu fotografiu dokladu.');return;}
    const prior=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===dogId);
    const oldDate=(type)=>String(prior.find(v=>v.vaccination_type===type)?.valid_until||'');
    const changed=vaccinations.some(v=>!!oldDate(v.type)&&oldDate(v.type)!==String(v.valid_until||''))||
      (l4Date!==oldDate('lepto_l4')&&(hadL4||!!l4Date)&&prior.length>0);
    if(!changed&&prior.length>=3&&vaccinations.every(v=>oldDate(v.type)===String(v.valid_until||''))&&!vaccinationFreshUploadV234.has(vaccineKeyV287(dogId))){
      // No real vaccination change: never claim an update or create a staff-review event.
      $('vaccineErrorV287')?.setAttribute('hidden','');
      closeDogDetails(true);
      toast('Dátumy očkovaní zostali nezmenené. Nie je potrebná ďalšia kontrola škôlkou.');
      return;
    }
    // The server is authoritative for fresh proof use, including a persisted upload
    // from an earlier session. An in-memory upload flag cannot reject that retry.
  }
  const breedWeight={breed:$('dogBreed').value.trim(),weight_kg:$('dogWeight').value.trim()?Number($('dogWeight').value.replace(',','.')):null};
  const body={action:'save_dog',dog_id:dogId,dog_name:$('dogName').value,age_text:ageText,birth_date:birthDate||null,breed:breedWeight.breed,weight_kg:breedWeight.weight_kg,sex,neutered:neut===''?null:neut==='true',allergies:$('dogAllergies')?.value||'',temperament:$('dogTemperament')?.value||'',care_fields_version:2};
  if(savedMode==='vaccinations'){body.vaccinations=vaccinations;body.require_vaccination_proof=true;body.lepto_l4_until=l4Date||null;body.include_optional_l4=!!(l4Date||hadL4)}
  try{
    dogSaveInFlightV145=true;customerMutationRevisionV145++;
    loading(true);
    if(window.__vaccinationProofProcessingV105){toast('Počkajte, kým sa fotografie spracujú.');return}
    if(vaccinationProofUploadInFlightV143)await vaccinationProofUploadInFlightV143;
    if(savedMode==='vaccinations'&&vaccinationProofFilesV104.length)await uploadVaccinationProofsV104(true);
    if(savedMode==='vaccinations'&&!vaccinationProofsForDogV104(dogId).length){
      vaccineErrorV287('Nahrajte aspoň jednu aktuálnu fotografiu očkovacieho preukazu.');return;
    }
    const result=await api(body);
    // The optional L4 is a separate vaccine entry, not a fourth mandatory requirement.
    // Skip the RPC when nothing was ever recorded, to avoid unnecessary requests.
    if(savedMode==='vaccinations'&&(l4Date||hadL4)&&!result?.data?.vaccinations_atomic_v287){
      try{
        await authFetch('/rest/v1/rpc/portal_set_optional_l4',{
          method:'POST',
          headers:{Authorization:'Bearer '+state.session.access_token},
          body:JSON.stringify({p_dog_id:dogId,p_valid_until:l4Date||null})
        });
      }catch(error){throw new Error('Tri povinné očkovania sú uložené, ale samostatné L4 sa nepodarilo uložiť. Skúste uloženie znova.');}
    }
    if(savedAccountV287!==state.session?.user?.id)return;
    const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===dogId);
    if(dog)Object.assign(dog,{name:body.dog_name,age_text:body.age_text,birth_date:body.birth_date||null,breed:body.breed||null,weight_kg:body.weight_kg?Number(body.weight_kg):null,sex:body.sex||null,neutered:body.neutered,allergies:body.allergies||null,temperament:body.temperament||null});
    if(state.data&&savedMode==='vaccinations'){
      const other=(state.data.vaccinations||[]).filter(v=>Number(v.dog_id)!==dogId||!['rabies','infectious','kennel_cough','lepto_l4'].includes(v.vaccination_type));
      state.data.vaccinations=[...other,...vaccinations.map(v=>({dog_id:dogId,vaccination_type:v.type,valid_until:v.valid_until})),...(l4Date?[{dog_id:dogId,vaccination_type:'lepto_l4',valid_until:l4Date}]:[])];
      if(result?.data?.onboarding_complete){
        state.data.dog_onboarding=state.data.dog_onboarding||[];
        const row=state.data.dog_onboarding.find(x=>Number(x.dog_id)===dogId);
        if(row){row.details_prompt_answered_at=new Date().toISOString();row.details_prompt_skipped=false}
        else state.data.dog_onboarding.push({dog_id:dogId,details_prompt_answered_at:new Date().toISOString(),details_prompt_skipped:false});
      }
    }
    if(Number($('dogId').value)!==dogId||Number(state.selectedDogId)!==dogId){queueCustomerSync('all',80);return}
    dogDetailsSnapshotV96=dogFormSnapshotV96();
    if(savedMode==='details'&&mandatoryFlow){
      // Complete the core dog profile independently of the separate vaccination gate.
      await api({action:'set_dog_details_prompt',dog_id:dogId,skipped:false});
      state.data.dog_onboarding=state.data.dog_onboarding||[];
      const onboardingRow=state.data.dog_onboarding.find(row=>Number(row.dog_id)===dogId);
      if(onboardingRow){onboardingRow.details_prompt_answered_at=new Date().toISOString();onboardingRow.details_prompt_skipped=false}
      else state.data.dog_onboarding.push({dog_id:dogId,details_prompt_answered_at:new Date().toISOString(),details_prompt_skipped:false});
      if(customerVaccinationsCompleteV96(dog)){
        closeDogDetails(true);renderDog();renderPassSummary();renderUpcoming();renderDays();queueCustomerSync('all',80);
        window.runCustomerOnboardingV75?.();
        toast('Údaje psíka sú uložené. Platné očkovania ostali zachované.');
        return;
      }
      vaccineWizardViewV470='photos';applyDogDetailsModeV96('vaccinations',true);fillDogForm(dog,true);bindVaccinationProofInputsV104();dogDetailsSnapshotV96=dogFormSnapshotV96();toast('Údaje sú uložené. Očkovania môžete doplniť aj neskôr.');return;
    }
    $('dogDetailsOnboardingModalV75')?.classList.add('hidden');
    closeDogDetails(true,savedMode==='vaccinations');renderDog();renderPassSummary();renderUpcoming();renderDays();
    if(savedMode==='vaccinations')vaccinationFreshUploadV234.delete(vaccineKeyV287(dogId));vaccineDraftsV287.delete(vaccineKeyV287(dogId));vaccineStagesV287.delete(vaccineKeyV287(dogId));
    const nextDog=savedMode==='vaccinations'&&advanceVaccineRenewalQueueV470(dogId);
    toast(nextDog?'Očkovanie je uložené. Pokračujte ďalším psíkom.':savedMode==='vaccinations'?'Očkovanie bolo aktualizované. Rezervácie sú opäť sprístupnené.':'Údaje psíka sú uložené.',savedMode==='vaccinations'?6500:3300);
    queueCustomerSync('all',80);
  }catch(e){if(savedMode==='vaccinations')vaccineErrorV287(e.message);else toast(e.message)}finally{dogSaveInFlightV145=false;customerMutationRevisionV145++;loading(false);window.runCustomerOnboardingV75?.()}
}
function ensurePassInterestConfirmation(){
  if($('passInterestConfirmationV44'))return;
  document.body.insertAdjacentHTML('beforeend','<div id="passInterestConfirmationV44" class="legal-modal hidden" role="dialog" aria-modal="true" aria-labelledby="passInterestConfirmationTitleV44"><div class="legal-card"><div class="legal-kicker">Chvostíkovo</div><h2 id="passInterestConfirmationTitleV44">Záujem o permanentku</h2><div class="legal-body"></div><button id="passInterestConfirmationCloseV44" class="btn full" type="button">Ďakujem</button></div></div>');
  $('passInterestConfirmationCloseV44').onclick=()=>$('passInterestConfirmationV44').classList.add('hidden');
}
function showPassInterestConfirmation(){toast(document.documentElement.lang==='en'?'We received your interest in a pass.':'Záujem o permanentku sme prijali.');}
function openSharedPassRequestV260(dogId){
  $('passInterestConfirmationV44')?.remove();ensurePassInterestConfirmation();
  const modal=$('passInterestConfirmationV44'),card=modal.querySelector('.legal-card'),dogs=state.data?.dogs||[],account=state.session?.user?.id;
  card.querySelector('h2').textContent='Záujem o permanentku';
  const content=card.querySelector('.legal-body');
  content.innerHTML='<label>Permanentka pre<select class="input" data-pass-scope>'+dogs.map(d=>'<option value="'+d.id+'">'+esc(d.name)+'</option>').join('')+(dogs.length===2?'<option value="both">Spoločná · '+dogs.map(d=>esc(d.name)).join(' a ')+'</option>':'')+'</select></label><label>Počet vstupov<select class="input" data-pass-total><option value="10">10 vstupov · 200 €</option></select></label><p>Platnosť začne prvým využitím. Kúpu potvrdí personál.</p><p role="alert" data-pass-error></p>';
  const shared=(state.data.passes||[]).find(p=>p.is_shared&&passAllowsDogV244(p,dogId));
  content.querySelector('[data-pass-scope]').value=dogs.length===2&&(shared||!activePassFor(dogId))?'both':String(dogId);
  const scopePicker=content.querySelector('[data-pass-scope]'),totalPicker=content.querySelector('[data-pass-total]');
  const refreshLegacyTotal=()=>{
    const ids=scopePicker.value==='both'?dogs.map(d=>Number(d.id)):[Number(scopePicker.value)];
    const eligible=ids.length>0&&ids.every(id=>legacyPassRenewalTotalV299(id)===20);
    totalPicker.innerHTML='<option value="10">10 vstupov · 200 €</option>'+(eligible?'<option value="20">20 vstupov · 320 €</option>':'');
    totalPicker.value=eligible?'20':'10';
  };
  scopePicker.addEventListener('change',refreshLegacyTotal);refreshLegacyTotal();
  const send=$('passInterestConfirmationCloseV44');send.textContent='Odoslať záujem';send.onclick=null;
  const back=document.createElement('button');back.type='button';back.className='btn secondary full';back.textContent='Späť';card.append(back);modal.classList.remove('hidden');
  return new Promise(resolve=>{
    let operation=crypto.randomUUID(),lastPayload='',busy=false;
    const finish=row=>{modal.remove();resolve(row)};back.onclick=()=>{if(!busy)finish(null)};
    send.onclick=async()=>{
      if(busy)return;busy=true;send.disabled=back.disabled=true;if(document.documentElement.hasAttribute('data-bella-redesign'))send.setAttribute('aria-busy','true');
      const ids=content.querySelector('[data-pass-scope]').value==='both'?dogs.map(d=>Number(d.id)):[Number(content.querySelector('[data-pass-scope]').value)];
      const total=Number(content.querySelector('[data-pass-total]').value),payload=JSON.stringify([ids,total]);if(lastPayload&&payload!==lastPayload)operation=crypto.randomUUID();lastPayload=payload;
      try{
        const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_request_pass_v244',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_dog_ids:ids,p_total_entries:total,p_operation_id:operation})});
        const data=await r.json();if(!r.ok)throw Error(data?.message||'Záujem sa nepodarilo odoslať.');if(state.session?.user?.id!==account){finish(null);return}const row=Array.isArray(data)?data[0]:data;
        state.data.pass_requests=state.data.pass_requests||[];if(!state.data.pass_requests.some(p=>Number(p.id)===Number(row.id)))state.data.pass_requests.unshift(row);
        renderPassSummary();renderDog();queueCustomerSync('all',80);toast('Záujem o permanentku sme prijali.');finish(row);
      }catch(e){content.querySelector('[data-pass-error]').textContent=e.message}finally{send.removeAttribute('aria-busy');busy=false;send.disabled=back.disabled=false}
    };
  });
}
const passRenewalOperationsV261=new Map();
async function requestPass(totalEntries,{dogId=Number(state.selectedDogId),showConfirmation=true,renewal=false}={}){
  if(!renewal&&state.data?.shared_passes_enabled&&((state.data.dogs||[]).length===2||sharedDogBillingV260(dogId)))return openSharedPassRequestV260(dogId);
  const total=Number(totalEntries)||10;
  if(![10,20].includes(total)||(total===20&&legacyPassRenewalTotalV299(dogId)!==20))return null;
  const account=state.session?.user?.id;
  const pass=renewal&&state.data?.shared_passes_enabled?(state.data.passes||[]).find(p=>p.is_shared&&p.status==='active'&&passAllowsDogV244(p,dogId)):null;
  const ids=pass?[...new Set((pass.dog_ids||[]).map(Number))].sort((a,b)=>a-b):[dogId];
  if(pass&&(ids.length!==2||ids.some(id=>!(state.data.dogs||[]).some(d=>Number(d.id)===id)))){toast('O obnovu spoločnej permanentky požiadajte škôlku.');return null}
  const operationKey=account+'|'+(pass?.id||dogId)+'|'+total;
  const useV244=!!pass||total===20;
  if(useV244&&!passRenewalOperationsV261.has(operationKey))passRenewalOperationsV261.set(operationKey,crypto.randomUUID());
  const body=useV244?{p_dog_ids:ids,p_total_entries:total,p_operation_id:passRenewalOperationsV261.get(operationKey)}:{p_dog_id:dogId,p_total_entries:total};
  try{
    loading(true);
    const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+(useV244?'portal_request_pass_v244':'portal_request_pass'),{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(_){data=txt}
    if(!r.ok)throw new Error(data?.message||data?.error||'Záujem sa nepodarilo odoslať.');
    if(state.session?.user?.id!==account)return null;
    const row=Array.isArray(data)?data[0]:data;
    if(row&&typeof row==='object'){state.data.pass_requests=state.data.pass_requests||[];if(!state.data.pass_requests.some(x=>Number(x.id)===Number(row.id)))state.data.pass_requests.unshift(row)}
    renderPassSummary();renderDog();queueCustomerSync('bookings',0);if(showConfirmation)showPassInterestConfirmation(pass?ids:[],total);return row;
  }catch(e){toast(e.message);return null}finally{loading(false)}
}
async function offerRecentPassRenewalV157(dogId,isCurrent=()=>true){
  const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_pass_renewal_eligible',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_dog_id:dogId})});
  if(!response.ok)throw new Error('Nepodarilo sa overiť permanentku. Skúste to znova.');
  if(await response.json()!==true)return true;
  if(Number(state.selectedDogId)!==dogId||!isCurrent())return false;
  if(renewalAlreadyPreparedV299(dogId))return true;
  const renewalTotal=legacyPassRenewalTotalV299(dogId);
  return new Promise(resolve=>{
    const modal=document.createElement('div');modal.className='legal-modal';modal.id='recentPassRenewalV157';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','recentPassTitleV157');
    modal.innerHTML='<div class="legal-card"><div class="legal-kicker">Chvostíkovo</div><h2 id="recentPassTitleV157">Máte záujem o novú permanentku?</h2><p>Predchádzajúca permanentka sa skončila alebo už má rezervované všetky vstupy. Chcete pokračovať s novou 10-vstupovou permanentkou?</p><p>Rezervácie sa budú počítať ako vstupy z novej 10-vstupovej permanentky. Permanentku uhradíte pri najbližšej návšteve škôlky.</p><div class="stack"><button type="button" class="btn full" data-renewal="yes">Áno, mám záujem</button><button type="button" class="btn secondary full" data-renewal="single">Pokračovať jednorazovo</button><button type="button" class="btn secondary full" data-renewal="cancel">Späť</button></div></div>';
    if(renewalTotal===20)modal.innerHTML=modal.innerHTML.replaceAll('10-vstupov','20-vstupov');
    modal.toggleAttribute('data-bellin-ordinary-aria',window.customerBellinBookingPreview?.()===true);
    const finish=result=>{modal.remove();resolve(result)};
    modal.querySelector('[data-renewal="single"]').onclick=()=>finish(true);
    modal.querySelector('[data-renewal="cancel"]').onclick=()=>finish(false);
    modal.querySelector('[data-renewal="yes"]').onclick=async()=>{
      if(Number(state.selectedDogId)!==dogId||!isCurrent()){finish(false);return}
      modal.querySelectorAll('button').forEach(b=>b.disabled=true);
      const row=await requestPass(renewalTotal,{dogId,showConfirmation:false,renewal:true});
      if(row){finish(true);showPassInterestConfirmation([],renewalTotal)}
      else modal.querySelectorAll('button').forEach(b=>b.disabled=false);
    };
    document.body.append(modal);
  });
}
function renderProfile(){const p=state.data?.profile||{};$('profileName').value=p.full_name||'';$('profileEmail').value=p.email||'';$('profilePhone').value=p.phone||''}
async function saveProfile(e){e.preventDefault();try{await api({action:'save_profile',full_name:$('profileName').value,phone:$('profilePhone').value});toast('Kontaktné údaje sú uložené.');await bootstrap(false)}catch(e){toast(e.message)}}
const dogPrivacyPendingV488=new Set();
function syncDogPrivacyV488(dog){
  const row=$('dogVisibilityRowV488'),button=$('privacyToggle');if(!row||!button)return;
  const id=Number(dog?.id),valid=Number.isSafeInteger(id)&&id>0;
  row.classList.toggle('hidden',!valid);
  const granted=valid&&Boolean(dog.share_name_photo);
  button.classList.toggle('active',granted);button.setAttribute('aria-checked',String(granted));
  button.disabled=!valid||dogPrivacyPendingV488.has(id);
}
async function togglePrivacy(){
  const id=Number($('dogId')?.value),d=selectedDog(),button=$('privacyToggle');
  if(!state.session||!d||Number(d.id)!==id||!button||button.disabled||$('dogDetailsModal').classList.contains('hidden')||$('dogBasicFieldsV96').classList.contains('hidden'))return;
  const previous=Boolean(d.share_name_photo),granted=!previous;
  dogPrivacyPendingV488.add(id);d.share_name_photo=granted;syncDogPrivacyV488(d);
  try{await api({action:'set_photo_visibility',dog_id:id,granted});toast(granted?'Zdieľanie je zapnuté.':'Zdieľanie je vypnuté.')}
  catch(e){d.share_name_photo=previous;toast(e.message)}
  finally{dogPrivacyPendingV488.delete(id);const current=selectedDog();if(current&&Number(current.id)===Number($('dogId')?.value))syncDogPrivacyV488(current)}
}
function ensurePhotoEditor(){
  if($('photoCropModal'))return;
  document.body.insertAdjacentHTML('beforeend',`<div id="photoCropModal" class="photo-modal hidden"><div class="photo-modal-card"><div class="photo-modal-head"><div><strong>Upraviť fotku</strong><small>Fotku posuňte jedným prstom. Dvoma prstami ju priblížte.</small></div><button id="photoCropClose" class="icon-btn" type="button">✕</button></div><div class="crop-shell"><canvas id="photoCropCanvas" width="640" height="640"></canvas></div><p id="photoCropErrorV554" class="photo-crop-error-v554 hidden" role="alert"></p><div class="photo-modal-actions"><button id="photoCropCancel" class="btn secondary" type="button">Zrušiť</button><button id="photoCropSave" class="btn" type="button">Použiť fotku</button></div></div></div>`);
  $('photoCropClose').onclick=$('photoCropCancel').onclick=closePhotoEditor;
  $('photoCropSave').onclick=saveCroppedPhoto;
  bindPhotoGesturesV89($('photoCropCanvas'));
}
function bindPhotoGesturesV89(canvas){
  if(!canvas||canvas.__photoGesturesV89)return;
  canvas.__photoGesturesV89=true;
  const pointers=new Map();
  let pinch=null;
  canvas.resetPhotoGestures=()=>{pointers.clear();pinch=null;};
  canvas.style.touchAction='none';
  const point=e=>{const r=canvas.getBoundingClientRect(),ratio=640/r.width;return{x:(e.clientX-r.left)*ratio,y:(e.clientY-r.top)*ratio}};
  const startPinch=()=>{
    if(pointers.size<2||!state.photoEdit){pinch=null;return}
    const [a,b]=[...pointers.values()].slice(0,2),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},dist=Math.hypot(a.x-b.x,a.y-b.y)||1,e=state.photoEdit;
    const base=Math.max(640/e.img.width,640/e.img.height),scale=base*e.zoom;
    pinch={dist,startZoom:e.zoom,imgX:(mid.x-e.ox)/scale,imgY:(mid.y-e.oy)/scale};
  };
  canvas.addEventListener('pointerdown',e=>{
    if(!state.photoEdit)return;
    e.preventDefault();
    if(e.isPrimary&&e.pointerType==='touch')canvas.resetPhotoGestures();
    const p=point(e);pointers.set(e.pointerId,p);
    try{canvas.setPointerCapture(e.pointerId)}catch(_){}
    if(pointers.size===2)startPinch();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!state.photoEdit||!pointers.has(e.pointerId))return;
    e.preventDefault();
    const prev=pointers.get(e.pointerId),next=point(e);
    pointers.set(e.pointerId,next);
    if(pointers.size>=2){
      if(!pinch)startPinch();
      const [a,b]=[...pointers.values()].slice(0,2),dist=Math.hypot(a.x-b.x,a.y-b.y)||1,mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},edit=state.photoEdit;
      const nextZoom=Math.max(1,Math.min(3,pinch.startZoom*(dist/pinch.dist)));
      const base=Math.max(640/edit.img.width,640/edit.img.height),scale=base*nextZoom;
      edit.zoom=nextZoom;
      edit.ox=mid.x-pinch.imgX*scale;
      edit.oy=mid.y-pinch.imgY*scale;
      clampPhotoOffset();
      drawPhotoCrop();
    }else{
      const edit=state.photoEdit;
      edit.ox+=next.x-prev.x;
      edit.oy+=next.y-prev.y;
      clampPhotoOffset();
      drawPhotoCrop();
    }
  });
  const release=e=>{
    pointers.delete(e.pointerId);
    if(pointers.size<2)pinch=null;
    else startPinch();
  };
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release);
  window.addEventListener('blur',canvas.resetPhotoGestures);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')canvas.resetPhotoGestures();});
}
function ensurePhotoActionsV89(){
  if($('photoActionsModalV89'))return;
  document.body.insertAdjacentHTML('beforeend',`<div id="photoActionsModalV89" class="photo-modal photo-actions-modal-v89 hidden"><div class="photo-actions-card-v89"><div class="photo-modal-head"><div><strong>Fotka psíka</strong><small>Vyberte, čo chcete s fotkou urobiť.</small></div><button id="photoActionsCloseV89" class="icon-btn" type="button">✕</button></div><div class="photo-actions-list-v89"><button id="photoEditCurrentV89" class="btn secondary" type="button">Upraviť aktuálnu fotku</button><label id="photoReplaceV89" for="dogPhotoReplaceNativeV302" class="btn secondary photo-direct-label-v302">Nahrať novú fotku<input id="dogPhotoReplaceNativeV302" type="file" accept="image/*" aria-label="Nahrať novú fotku"></label><button id="photoDeleteV89" class="btn danger" type="button">Zmazať fotku</button></div><p id="photoActionStatusV610" role="status" hidden></p></div></div>`);
  $('photoActionsCloseV89').onclick=closePhotoActionsV89;
  $('photoActionsModalV89').addEventListener('click',e=>{if(e.target===$('photoActionsModalV89'))closePhotoActionsV89()});
  // v304: native label activation forwards the user gesture to the visually
  // hidden input. No full-button transparent input for iOS to highlight,
  // no scripted .click(), and no changes to picker/modal lifecycle.
  const direct=$('dogPhotoReplaceNativeV302');
  direct.addEventListener('click',()=>{
    direct.__passportPhotoPressedV506=direct.__passportPhotoTargetV506;
    window.__customerPhotoPickerV88=true;
    setTimeout(()=>{if(!window.__customerPhotoDecodeV88)window.__customerPhotoPickerV88=false},20000);
  });
  direct.addEventListener('change',openPhotoEditor);
  direct.addEventListener('cancel',()=>{direct.__passportPhotoPressedV506=null;window.__customerPhotoPickerV88=false;});
}
// A native passport sheet is in the top layer; existing photo dialogs must be above it, not behind it.
function showPassportPhotoLayerV605(node,target,close){
  if(!target?.editor&&!(target&&document.documentElement.hasAttribute('data-bella-redesign')))return;
  if(!target.current())return;
  const host=document.createElement('dialog');host.className='passport-photo-layer-v605';
  host.setAttribute('aria-label',node.querySelector('.photo-modal-head strong')?.textContent||'Fotka psíka');
  host.__passportPhotoEditorV605=target.editor;
  host.__passportReturn=target.trigger;host.__passportPointerOrigin=target.pointerOrigin===true;node.__passportPhotoLayerV605=host;
  document.body.append(host);host.append(node);
  host.addEventListener('cancel',e=>{if(e.target===host){e.preventDefault();close();}});
  if(target.trigger?.isConnected)target.trigger.focus({preventScroll:true});
  host.showModal();
  if(document.documentElement.hasAttribute('data-bella-redesign')&&['photoActionsModalV89','photoCropModal'].includes(node.id)){
    const title=node.querySelector('.photo-modal-head strong'),x=node.querySelector('.photo-modal-head button');
    if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
    if(x){x.setAttribute('aria-label',document.documentElement.lang==='en'?'Close':'Zavrieť');x.onpointerdown=()=>x.dataset.pointerFocus='';x.onkeydown=x.onblur=()=>delete x.dataset.pointerFocus;}
    if(node.id==='photoCropModal'){
      const shell=node.querySelector('.crop-shell'),canvas=node.querySelector('canvas'),help=node.querySelector('.photo-modal-head small');
      if(shell&&canvas&&help){
        help.id='bellinPhotoCropHelp';canvas.setAttribute('aria-describedby',help.id);
        const hint=document.createElement('span');hint.className='bellin-crop-hint';hint.setAttribute('aria-hidden','true');hint.textContent=help.textContent;shell.append(hint);
        const dismiss=()=>{hint.remove();clearTimeout(timer);shell.removeEventListener('pointerdown',dismiss);host.removeEventListener('keydown',dismiss);};
        const timer=setTimeout(dismiss,4000);shell.addEventListener('pointerdown',dismiss,{once:true});host.addEventListener('keydown',dismiss,{once:true});
        host.__bellinPhotoCleanup=()=>{dismiss();canvas.removeAttribute('aria-describedby');help.removeAttribute('id');};
      }
    }
  }
}
function releasePassportPhotoLayerV605(node){
  const host=node?.__passportPhotoLayerV605;if(!host)return;
  delete node.__passportPhotoLayerV605;
  host.__bellinPhotoCleanup?.();
  const trigger=host.__passportReturn;
  if(host.open)host.close();document.body.append(node);host.remove();
  if(trigger?.isConnected&&!trigger.disabled&&trigger.getClientRects().length){
    trigger.__photoPointerReturnCleanupV634?.();
    if(host.__passportPointerOrigin){
      // WebKit can mark a programmatically restored pointer focus as focus-visible.
      // Suppress only this explicit pointer return, restoring any original inline styles on keyboard interaction or blur.
      const properties=['outline','box-shadow'],prior=properties.map(key=>[key,trigger.style.getPropertyValue(key),trigger.style.getPropertyPriority(key)]);
      trigger.setAttribute('data-photo-pointer-return','');for(const key of properties)trigger.style.setProperty(key,'none','important');
      const reset=()=>{trigger.removeAttribute('data-photo-pointer-return');for(const [key,value,priority] of prior){if(value)trigger.style.setProperty(key,value,priority);else trigger.style.removeProperty(key);}trigger.removeEventListener('keydown',reset,true);trigger.removeEventListener('blur',reset);delete trigger.__photoPointerReturnCleanupV634;};
      trigger.__photoPointerReturnCleanupV634=reset;trigger.addEventListener('keydown',reset,{once:true,capture:true});trigger.addEventListener('blur',reset,{once:true});
    }
    trigger.focus({preventScroll:true});
  }
}
function closePassportPhotoLayersV605(editor){
  if($('photoActionsModalV89')?.__passportPhotoLayerV605?.__passportPhotoEditorV605===editor)closePhotoActionsV89();
  if($('photoCropModal')?.__passportPhotoLayerV605?.__passportPhotoEditorV605===editor)closePhotoEditor();
}
function photoActionFeedbackV610(text=''){
  const status=$('photoActionStatusV610');if(status){status.textContent=text;status.hidden=!text;}
}
function closePhotoActionsV89(){
  photoActionFeedbackV610();
  $('photoActionsModalV89')?.classList.add('hidden');releasePassportPhotoLayerV605($('photoActionsModalV89'));
  const direct=$('dogPhotoReplaceNativeV302');if(direct)direct.__passportPhotoTargetV506=null;
}
function selectNewDogPhotoV89(){
  // Legacy no-photo path only. A replacement in an existing profile uses
  // dogPhotoReplaceNativeV302 directly, without programmatic input.click().
  $('dogPhotoInput')?.click();
}
function showPhotoActionsV89(dog,passportTarget=null){
  ensurePhotoActionsV89();
  $('photoActionsModalV89').dataset.dogId=String(dog.id);
  $('dogPhotoReplaceNativeV302').__passportPhotoTargetV506=passportTarget;
  $('photoEditCurrentV89').onclick=()=>{
    if(passportTarget&&document.documentElement.hasAttribute('data-bella-redesign')){
      const button=$('photoEditCurrentV89'),direct=$('dogPhotoReplaceNativeV302'),del=$('photoDeleteV89');if(button.disabled)return;
      button.disabled=direct.disabled=del.disabled=true;photoActionFeedbackV610('Otváram fotografiu…');
      void openExistingPhotoEditorV89(dog,passportTarget,true).finally(()=>{button.disabled=direct.disabled=del.disabled=false});
      return;
    }
    closePhotoActionsV89();openExistingPhotoEditorV89(dog,passportTarget);
  };
  $('photoDeleteV89').onclick=()=>deleteCurrentDogPhotoV89(dog,passportTarget);
  $('photoActionsModalV89').classList.remove('hidden');
  showPassportPhotoLayerV605($('photoActionsModalV89'),passportTarget,closePhotoActionsV89);
}
function fileDataUrlV88(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(reader.error||new Error('read failed'));reader.readAsDataURL(file)})}
function imageFromDataUrlV88(dataUrl){return new Promise((resolve,reject)=>{const img=new Image();let done=false;const finish=(ok)=>{if(done)return;done=true;clearTimeout(timer);ok?resolve(img):reject(new Error('decode failed'))};const timer=setTimeout(()=>finish(false),15000);img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=dataUrl})}
async function decodePhotoFileV88(file){
  if(typeof createImageBitmap==='function'){
    try{const bitmap=await createImageBitmap(file);if(bitmap?.width&&bitmap?.height)return bitmap}catch(_){}
  }
  const dataUrl=await fileDataUrlV88(file);
  const img=await imageFromDataUrlV88(dataUrl);
  if(!img.width||!img.height)throw new Error('decode failed');
  return img
}
function beginPhotoEditV89(img,options={}){
  ensurePhotoEditor();
  $('photoCropCanvas').resetPhotoGestures?.();
  const startZoom=Math.max(1,Math.min(3,Number(options.startZoom)||1));
  state.photoEdit={img,url:null,zoom:startZoom,ox:0,oy:0,passportTarget:options.passportTarget||null};
  clampPhotoOffset(true);
  drawPhotoCrop();
  $('photoCropModal').classList.remove('hidden');
  showPassportPhotoLayerV605($('photoCropModal'),options.passportTarget,closePhotoEditor);
}
async function openPhotoEditor(e){
  const file=e.target.files?.[0];
  window.__customerPhotoPickerV88=false;
  const passportTarget=e.target.__passportPhotoPressedV506||e.target.__passportPhotoTargetV506;
  e.target.__passportPhotoPressedV506=null;
  if(!file)return;
  const keepPhotoChooser=e.target.id==='dogPhotoReplaceNativeV302'&&passportTarget&&document.documentElement.hasAttribute('data-bella-redesign');
  if(keepPhotoChooser)photoActionFeedbackV610('Otváram fotografiu…');
  if(e.target.id==='dogPhotoReplaceNativeV302'&&!keepPhotoChooser)closePhotoActionsV89();
  window.__customerPhotoDecodeV88=true;
  try{
    const img=await decodePhotoFileV88(file);
    if(passportTarget&&!passportTarget.current()){img.close?.();return;}
    if(keepPhotoChooser){
      if(e.target.__passportPhotoTargetV506!==passportTarget){img.close?.();return;}
      closePhotoActionsV89();
    }
    if(passportTarget)beginPhotoEditV89(img,{passportTarget});else beginPhotoEditV89(img);
  }catch(_){
    const heic=/hei[cf]/i.test(String(file.type||''))||/\.hei[cf]$/i.test(String(file.name||''));
    const message=heic?'Túto HEIC fotku iPhone nevedel spracovať. Skúste inú fotku alebo screenshot.':'Fotku sa nepodarilo načítať. Skúste ju vybrať znova.';
    if(keepPhotoChooser&&e.target.__passportPhotoTargetV506===passportTarget)photoActionFeedbackV610(message);else toast(message);
  }finally{
    window.__customerPhotoDecodeV88=false;
    window.__customerPhotoPickerV88=false;
    e.target.value=''
  }
}
async function openExistingPhotoEditorV89(dog,passportTarget=null,retainChooser=false){
  if(!dog?.photo_url||passportTarget&&!passportTarget.current())return;
  try{
    if(!retainChooser)loading(true);
    window.__customerPhotoDecodeV88=true;
    const response=await fetch(dog.photo_url,{cache:'no-store'});
    if(!response.ok)throw new Error('download failed');
    const blob=await response.blob();
    const img=await decodePhotoFileV88(blob);
    // The stored profile image is already square-cropped. Start slightly zoomed
    // so there is immediately room to reposition it with one finger.
    if(passportTarget&&!passportTarget.current()){img.close?.();return;}
    if(retainChooser){
      // Do not open a stale crop after the user dismisses the chooser.
      if($('dogPhotoReplaceNativeV302')?.__passportPhotoTargetV506!==passportTarget){img.close?.();return;}
      closePhotoActionsV89();
    }
    beginPhotoEditV89(img,{startZoom:1.12,passportTarget});
  }catch(_){
    const message='Aktuálnu fotku sa nepodarilo otvoriť na úpravu. Skúste nahrať novú.';
    if(retainChooser&&$('dogPhotoReplaceNativeV302')?.__passportPhotoTargetV506===passportTarget)photoActionFeedbackV610(message);else toast(message);
  }finally{window.__customerPhotoDecodeV88=false;if(!retainChooser)loading(false)}
}
async function deleteCurrentDogPhotoV89(dog,passportTarget=null){
  if(!dog?.photo_url||passportTarget&&!passportTarget.current())return closePhotoActionsV89();
  if(!confirm('Naozaj chcete zmazať profilovú fotku psíka?')||passportTarget&&!passportTarget.current())return;
  try{
    loading(true);
    await api({action:'delete_dog_photo',photo_scope:'account',dog_id:Number(dog.id)});
    closePhotoActionsV89();if(passportTarget&&!passportTarget.current())return;
    dog.photo_url=null;dog.photo_path=null;dog.photo_updated_at=new Date().toISOString();
    toast('Fotka bola zmazaná.');
    await bootstrap(false);
  }catch(e){toast(e.message||'Fotku sa nepodarilo zmazať.')}
  finally{loading(false)}
}
function clampPhotoOffset(reset=false){const e=state.photoEdit;if(!e)return;const base=Math.max(640/e.img.width,640/e.img.height),scale=base*e.zoom,w=e.img.width*scale,h=e.img.height*scale;if(reset){e.ox=(640-w)/2;e.oy=(640-h)/2}e.ox=Math.min(0,Math.max(640-w,e.ox));e.oy=Math.min(0,Math.max(640-h,e.oy))}
function drawPhotoCrop(){const e=state.photoEdit;if(!e)return;const c=$('photoCropCanvas'),ctx=c.getContext('2d'),base=Math.max(640/e.img.width,640/e.img.height),scale=base*e.zoom;ctx.clearRect(0,0,640,640);ctx.drawImage(e.img,e.ox,e.oy,e.img.width*scale,e.img.height*scale)}
function closePhotoEditor(){$('photoCropErrorV554')?.classList.add('hidden');$('photoCropCanvas')?.resetPhotoGestures?.();if(state.photoEdit?.url)URL.revokeObjectURL(state.photoEdit.url);try{state.photoEdit?.img?.close?.()}catch(_){}state.photoEdit=null;$('photoCropModal')?.classList.add('hidden');releasePassportPhotoLayerV605($('photoCropModal'))}
function photoJpegData(){
  const edit=state.photoEdit,target=edit?.passportTarget;
  if(target?.editor&&target.current()&&window.customerBellinBookingPreview?.()===true){
    // The preview stays 640 logical units; render the *same* crop directly from
    // the original decoded raster instead of enlarging the preview canvas.
    const scale=Math.max(640/edit.img.width,640/edit.img.height)*edit.zoom;
    let size=Math.max(1,Math.min(1080,Math.floor(640/scale)));
    const canvas=document.createElement('canvas');
    for(let attempt=0;attempt<4;attempt++){
      canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),factor=size/640;
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.drawImage(edit.img,edit.ox*factor,edit.oy*factor,edit.img.width*scale*factor,edit.img.height*scale*factor);
      for(const q of [.9,.84,.78,.72,.68,.62,.56]){
        const data=canvas.toDataURL('image/jpeg',q),bytes=Math.ceil((data.length-data.indexOf(',')-1)*3/4);
        if(data.startsWith('data:image/jpeg;base64,')&&bytes<900000)return data;
      }
      size=Math.max(1,Math.floor(size*.85));
    }
    throw new Error('Photo could not fit the existing upload limit');
  }
  const c=$('photoCropCanvas');for(const q of [.9,.84,.78,.72]){const data=c.toDataURL('image/jpeg',q),bytes=Math.ceil((data.length-data.indexOf(',')-1)*3/4);if(bytes<900000)return data}return c.toDataURL('image/jpeg',.68);
}
let customerPhotoUploadingV554=false;
async function saveCroppedPhoto(e){
  const edit=state.photoEdit;
  if(!edit||customerPhotoUploadingV554)return;
  const target=edit.passportTarget;
  if(target&&!target.current())return closePhotoEditor();
  const button=e?.currentTarget||$('photoCropSave');
  const dialog=$('photoCropModal');
  customerPhotoUploadingV554=true;
  if(button)button.disabled=true;
  const error=$('photoCropErrorV554');error?.classList.add('hidden');if(error)error.textContent='';
  dialog?.setAttribute('aria-busy','true');
  try{
    await api({action:'upload_dog_photo',photo_scope:'account',dog_id:target?.dogId??Number(state.selectedDogId),image_data:photoJpegData()});
    if(state.photoEdit!==edit)return;
    closePhotoEditor();if(target&&!target.current())return;
    toast('Fotka je uložená.');await bootstrap(false);
  }catch(e){if(state.photoEdit===edit&&error){error.textContent='Fotku sa nepodarilo nahrať. Skúste znova.';error.classList.remove('hidden')}}
  finally{customerPhotoUploadingV554=false;if(button)button.disabled=false;dialog?.removeAttribute('aria-busy')}
}
function urlBase64ToUint8Array(s){const p='='.repeat((4-s.length%4)%4),b=(s+p).replace(/-/g,'+').replace(/_/g,'/'),raw=atob(b);return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))}
async function registerSW(){if('serviceWorker'in navigator)try{await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})}catch(e){console.warn(e)}}

/* Check a static release marker only on foreground entry, never by polling. */
const CUSTOMER_UPDATE_INTERVAL=5*60*1000;
const CUSTOMER_UPDATE_CHECK_KEY='chvostikovo-release-check-v1';
const CUSTOMER_UPDATE_ATTEMPT_KEY='chvostikovo-release-reload-v1';
let customerUpdateCheckInFlight=null,customerUpdateLastCheck=0,customerUpdatePending='',customerUpdateRequired=false,customerUpdateReloading=false,customerUpdateApplyTimer=0,customerPreflightUsedV621=false;
const customerUpdateFieldBaselines=new WeakMap(),customerUpdateDirtyFields=new Set();
function customerUpdateFieldValue(el){return el.type==='checkbox'||el.type==='radio'?String(el.checked):String(el.value??el.textContent??'')}
function customerUpdateVisible(el){return !!el?.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'}
function customerUpdateSafe(){
  if(document.visibilityState!=='visible'||navigator.onLine===false||customerApiMutationsInFlight||bootstrapInFlight||customerSyncInFlight||dogSaveInFlightV145||vaccinationProofUploadInFlightV143||state.photoEdit||window.__customerPhotoPickerV88||window.__customerPhotoDecodeV88||window.__vaccinationProofProcessingV105)return false;
  if(customerUpdateVisible($('loading')))return false;
  if(document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return false;
  if([...document.querySelectorAll('[aria-modal="true"],dialog.passport-photo-layer-v605[open],dialog[data-passport-photo-editor][open]')].some(customerUpdateVisible))return false;
  if(['supportMessageBodyV52','messageBody'].some(id=>String($(id)?.value||'').trim()))return false;
  for(const el of customerUpdateDirtyFields){
    if(!el.isConnected){customerUpdateDirtyFields.delete(el);continue}
    if(customerUpdateVisible(el)&&customerUpdateFieldValue(el)!==customerUpdateFieldBaselines.get(el))return false;
  }
  return true;
}
function customerReleaseNumberV621(build){const m=/^v([1-9][0-9]{0,6})$/.exec(build||'');return m?Number(m[1]):0}
function setCustomerReleaseV621(release){
  const build=release?.build,current=customerReleaseNumberV621(APP_BUILD),next=customerReleaseNumberV621(build),min=customerReleaseNumberV621(release?.minimumSupportedBuild);
  // A required release must be an explicitly published newer numbered build, never a downgrade
  // or unknown response. Optional update behavior remains compatible with older markers.
  if(typeof build!=='string'||! /^[A-Za-z0-9_-]{1,100}$/.test(build))return;
  customerUpdatePending=build===APP_BUILD||(current&&next&&next<current)?'':build;
  customerUpdateRequired=!window.Capacitor&&!window.ChvoNative?.active&&!!customerUpdatePending&&current>0&&next>current&&min>current&&min<=next&&release?.channel==='beta';
}
function showRequiredCustomerUpdateV621(){
  if(!customerUpdateRequired||!customerUpdatePending)return false;
  if($('customerRequiredUpdateV621'))return true;
  const dialog=document.createElement('dialog');dialog.id='customerRequiredUpdateV621';dialog.setAttribute('aria-labelledby','customerRequiredUpdateTitleV621');dialog.setAttribute('aria-modal','true');
  const en=document.documentElement.lang==='en';
  dialog.innerHTML='<div class="required-update-inner-v621"><img class="required-update-logo-v621" src="/email-logo-800-v1.png" alt="Chvostíkovo"><img class="required-update-aria-v621" src="/customer-aria-welcome-v478.webp" alt=""><section class="required-update-bubble-v621"><h1 id="customerRequiredUpdateTitleV621">'+(en?'A new version is available.':'Je k dispozícii nová aktualizácia.')+'</h1><p>'+(en?'Update the app to continue.':'Aktualizujte aplikáciu, aby ste mohli pokračovať.')+'</p><button class="required-update-action-v621" type="button">'+(en?'Update':'Aktualizovať')+'</button></section></div>';
  const button=dialog.querySelector('button');
  dialog.addEventListener('cancel',e=>e.preventDefault());
  button.addEventListener('click',()=>{
    if(customerUpdateReloading)return;
    customerUpdateReloading=true;button.disabled=true;button.setAttribute('aria-busy','true');
    // User initiated, never automatic repeat; storage may be unavailable in installed PWA.
    try{sessionStorage.setItem(CUSTOMER_UPDATE_ATTEMPT_KEY,customerUpdatePending)}catch(_){}
    window.location.reload();
  });
  document.body.append(dialog);
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');button.focus();
  return true;
}
async function customerPreflightRequiredV621(){
  if(customerPreflightUsedV621||window.ChvoNative?.active||window.Capacitor)return false;
  customerPreflightUsedV621=true;
  const pending=window.__customerReleasePreflightV621;if(!pending)return false;
  const release=await pending;
  if(release){customerUpdateLastCheck=Date.now();try{sessionStorage.setItem(CUSTOMER_UPDATE_CHECK_KEY,String(customerUpdateLastCheck))}catch(_){};setCustomerReleaseV621(release);}
  return customerUpdateRequired&&showRequiredCustomerUpdateV621();
}
function applyPendingCustomerUpdate(){
  if(!customerUpdatePending||customerUpdateReloading||!customerUpdateSafe())return false;
  if(customerUpdateRequired)return showRequiredCustomerUpdateV621();
  try{
    if(sessionStorage.getItem(CUSTOMER_UPDATE_ATTEMPT_KEY)===customerUpdatePending)return false;
    // Persist before reloading: even a stale HTML response cannot cause a reload loop.
    sessionStorage.setItem(CUSTOMER_UPDATE_ATTEMPT_KEY,customerUpdatePending);
    if(sessionStorage.getItem(CUSTOMER_UPDATE_ATTEMPT_KEY)!==customerUpdatePending)return false;
  }catch(_){return false}
  customerUpdateReloading=true;
  window.location.reload();
  return true;
}
function scheduleCustomerUpdateApply(){
  if(!customerUpdatePending||customerUpdateReloading)return;
  clearTimeout(customerUpdateApplyTimer);
  customerUpdateApplyTimer=setTimeout(()=>{customerUpdateApplyTimer=0;applyPendingCustomerUpdate()},250);
}
async function checkCustomerRelease(){
  if(window.Capacitor||window.ChvoNative?.active)return;
  if(document.visibilityState!=='visible'||navigator.onLine===false||customerUpdateReloading)return;
  if(applyPendingCustomerUpdate())return;
  if(customerUpdateCheckInFlight)return customerUpdateCheckInFlight;
  const now=Date.now();
  try{customerUpdateLastCheck=Math.max(customerUpdateLastCheck,Number(sessionStorage.getItem(CUSTOMER_UPDATE_CHECK_KEY))||0)}catch(_){}
  if(customerUpdateLastCheck&&now-customerUpdateLastCheck<CUSTOMER_UPDATE_INTERVAL)return;
  customerUpdateLastCheck=now;
  try{sessionStorage.setItem(CUSTOMER_UPDATE_CHECK_KEY,String(now))}catch(_){}
  customerUpdateCheckInFlight=(async()=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000);
    try{
      const response=await fetch('/version.json',{cache:'no-store',credentials:'same-origin',signal:controller.signal});
      if(!response.ok)return;
      const release=await response.json();setCustomerReleaseV621(release);
      applyPendingCustomerUpdate();
    }catch(_){}finally{clearTimeout(timer)}
  })().finally(()=>{customerUpdateCheckInFlight=null});
  return customerUpdateCheckInFlight;
}
document.addEventListener('focusin',event=>{
  const el=event.target;if(!el?.matches?.('input,textarea,select,[contenteditable="true"]'))return;
  if(!customerUpdateDirtyFields.has(el))customerUpdateFieldBaselines.set(el,customerUpdateFieldValue(el));
});
document.addEventListener('input',event=>{
  const el=event.target;if(!el?.matches?.('input,textarea,select,[contenteditable="true"]'))return;
  if(!customerUpdateFieldBaselines.has(el))customerUpdateFieldBaselines.set(el,el.defaultValue??'');
  if(customerUpdateFieldValue(el)===customerUpdateFieldBaselines.get(el))customerUpdateDirtyFields.delete(el);else customerUpdateDirtyFields.add(el);
});
for(const event of ['click','focusout','change','reset'])document.addEventListener(event,scheduleCustomerUpdateApply);
async function pushSubscription(){if(!('serviceWorker'in navigator))return null;const reg=await navigator.serviceWorker.ready;return reg.pushManager.getSubscription()}
function applyPushToggle(){for(const id of ['pushToggle','bookingDockPushV485']){const b=$(id);if(!b)continue;b.classList.toggle('active',!!state.pushEnabled);b.classList.remove('syncing');b.setAttribute('aria-checked',state.pushEnabled?'true':'false')}}
function customerWebPushMigratedV397(){return !window.ChvoNative?.active&&localStorage.getItem('chvo-web-push-migrated')==='1'}
let customerPushSyncInFlightV216=null;
let customerPushSyncLastSuccessV216={key:'',at:0};
let customerPushSyncLastFailureV216={key:'',at:0};
async function syncPushSubscriptionV75(sub){
  if(customerWebPushMigratedV397())return false;
  if(!sub||!state.session?.access_token)throw new Error('Prihlásenie alebo odber upozornení chýba.');
  const account=state.session?.user?.id;
  const assertAccount=()=>{if(!account||state.session?.user?.id!==account)throw Object.assign(new Error('Účet sa zmenil. Skúste znova.'),{code:'session_changed'})};
  const key=String(state.session?.user?.id||state.session?.access_token||'')+'|'+String(sub.endpoint||'');
  const now=Date.now();
  if(customerPushSyncInFlightV216?.key===key)return customerPushSyncInFlightV216.promise;
  if(customerPushSyncLastSuccessV216.key===key&&now-customerPushSyncLastSuccessV216.at<300000)return true;
  if(customerPushSyncLastFailureV216.key===key&&now-customerPushSyncLastFailureV216.at<60000)throw new Error('Synchronizácia upozornení bola nedávno neúspešná.');
  async function send(retry){
    assertAccount();
    await ensureCustomerSessionV357();
    assertAccount();
    const token=state.session?.access_token;
    if(customerWebPushMigratedV397())return false;
    if(!token)throw new Error('Prihlásenie vypršalo.');
    const r=await fetch(PUSH_API,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({audience:'customer',action:'subscribe',subscription:sub.toJSON()})});
    assertAccount();
    if(!r.ok){
      let data={};try{data=await r.json()}catch(_){}
      assertAccount();
      const reason=String(data?.error||data?.message||'');
      if(retry&&(r.status===400||r.status===401)&&/vypršal|vypršalo|expired|jwt/i.test(reason)){
        if(state.session?.access_token===token)await refreshSession();
        return send(false);
      }
      throw new Error('Upozornenia sa nepodarilo synchronizovať.');
    }
    return true;
  }
  const promise=send(true).then(()=>{
    assertAccount();
    customerPushSyncLastSuccessV216={key,at:Date.now()};
    customerPushSyncLastFailureV216={key:'',at:0};
    if(state.data)state.data.push_subscription_active=true;
    return true;
  }).catch(error=>{
    if(state.session?.user?.id===account)customerPushSyncLastFailureV216={key,at:Date.now()};
    throw error;
  }).finally(()=>{if(customerPushSyncInFlightV216?.promise===promise)customerPushSyncInFlightV216=null;});
  customerPushSyncInFlightV216={key,promise};
  return promise;
}
async function completePushPromptV75(){
  const account=state.session?.user?.id;
  const result=await api({action:'complete_push_prompt'}),at=result?.data?.answered_at||new Date().toISOString();
  if(state.data?.profile)state.data.profile.push_prompt_answered_at=at;
  window.ChvoNative?.markPushPromptAnswered?.(account);
  return at;
}

/* v426: account-scoped native Capacitor FCM bridge, separate from Web Push. */
let customerNativeBoundV426=null;
function openNativeNotificationV426(){
  const native=window.ChvoNative;
  if(!native?.active||!state.session?.user?.id||!state.data||window.__customerOnboardingCompleteV75!==true)return;
  const query=native.takeNotification?.();if(!query)return;
  const params=new URLSearchParams(query);
  if(params.get('recipient')!==state.session.user.id){toast('Toto upozornenie patrí inému účtu.');return;}
  const url=new URL(location.href);
  ['open','conversation','announcement','recipient','dog','section','visit','notice'].forEach(key=>url.searchParams.delete(key));
  for(const [key,value] of params)url.searchParams.set(key,value);
  history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  window.dispatchEvent(new Event('chvo-native-notification-v426'));
}
function customerAttachNativePushV426(){
  const native=window.ChvoNative;
  if(!native?.active||typeof native.attach!=='function')return false;
  if(customerNativeBoundV426===native)return true;
  customerNativeBoundV426=native;
  native.attach({
    getSession:()=>state.session,
    ensureSession:()=>ensureCustomerSessionV357(),
    setPush:on=>{
      state.pushChecked=true;state.pushEnabled=!!on;
      localStorage.setItem('chvostikovo_push_enabled',on?'1':'0');
      applyPushToggle();
      const settings=$('settingsPushToggleV37');
      if(settings){settings.classList.toggle('active',!!on);settings.setAttribute('aria-checked',on?'true':'false');settings.classList.remove('syncing');}
      return !!on;
    },
    completePushPrompt:()=>completePushPromptV75(),
    notify:message=>toast(String(message||'Upozornenia sa nepodarilo nastaviť.')),
    resume:()=>refreshOnResume(),pause:()=>stopCustomerLive(),
    flush:()=>window.ChvoTelemetry?.flush?.(),
    openNotification:()=>openNativeNotificationV426()
  });
  void native.prepareLaunch?.().catch(()=>{});
  return true;
}
window.customerAttachNativePushV426=customerAttachNativePushV426;
document.addEventListener('customer-onboarding-ready-v358',openNativeNotificationV426);
addCustomerHook('afterBootstrap',()=>setTimeout(openNativeNotificationV426,0));
// Analytics is independent of technical diagnostics and never blocks bootstrap.

addCustomerHook('afterBootstrap',()=>{
 if(!state.data||$('appView')?.classList.contains('hidden'))return;
 if(window.customerUsageAdapterV1){window.customerUsageAdapterV1.notify();return;}
 if(window.customerUsageLoadingV1)return;
 window.customerUsageLoadingV1=true;
 void import('./app-usage-adapter-v1.mjs').then(({installCustomerUsage})=>{
  window.customerUsageAdapterV1=installCustomerUsage({
   session:()=>state.session?.user?.id?{userId:state.session.user.id,token:state.session.access_token}:null,
   ready:()=>!!state.data&&!$('appView')?.classList.contains('hidden'),
   pilot:()=>state.data?.passport_classmates_and_name===true,
   language:()=>document.documentElement.lang==='en'?'en':'sk',
   rpc:async(name,body,token)=>{
    if(!appUsageFetchV1||!['portal_app_usage_status_v1','portal_app_usage_consent_v1','portal_app_usage_record_v1'].includes(name))throw Error('Unsupported analytics operation');
    const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),8000);
    try{const res=await appUsageFetchV1(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:abort.signal});
    if(!res.ok)throw Error('Analytics unavailable');return await res.json();}finally{clearTimeout(timeout);}
   }
  });
 }).catch(()=>{}).finally(()=>{window.customerUsageLoadingV1=false});
});

async function ensurePushState(force=false){
  if(window.ChvoNative?.active){
    if(state.pushChecked&&!force)return state.pushEnabled;
    const on=!!await window.ChvoNative.ensurePush();
    state.pushChecked=true;state.pushEnabled=on;applyPushToggle();return on;
  }
  if(customerWebPushMigratedV397()){state.pushChecked=true;state.pushEnabled=false;return false}
  if(state.pushChecked&&!force)return state.pushEnabled;
  let on=false;
  try{
    if('serviceWorker'in navigator&&typeof Notification!=='undefined'){
      const sub=await pushSubscription();on=!!sub&&Notification.permission==='granted';
      if(on&&state.session){await syncPushSubscriptionV75(sub);if(!state.data?.profile?.push_prompt_answered_at)await completePushPromptV75()}
    }
  }catch(e){console.warn('Push synchronizácia zlyhala',e)}
  state.pushChecked=true;state.pushEnabled=on;localStorage.setItem('chvostikovo_push_enabled',on?'1':'0');return on;
}
async function enablePushForCurrentUserV75(){
  if(window.ChvoNative?.active){await window.ChvoNative.enablePush();return true;}
  if(!('serviceWorker'in navigator)||typeof Notification==='undefined'||!('PushManager'in window))throw new Error('Toto zariadenie nepodporuje push upozornenia.');
  const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
  if(permission!=='granted')throw new Error('Upozornenia neboli povolené.');
  const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(VAPID)});
  const migrated=customerWebPushMigratedV397();localStorage.removeItem('chvo-web-push-migrated');
  try{await syncPushSubscriptionV75(sub);await completePushPromptV75()}catch(error){if(migrated)localStorage.setItem('chvo-web-push-migrated','1');throw error}
  state.pushChecked=true;state.pushEnabled=true;if(state.data)state.data.push_subscription_active=true;
  localStorage.setItem('chvostikovo_push_enabled','1');applyPushToggle();return true;
}
async function togglePush(){
  const b=$('pushToggle');if(!b||b.disabled)return;
  if(window.ChvoNative?.active){await window.ChvoNative.togglePush(b);return;}
  b.disabled=true;
  try{
    const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(sub&&state.pushEnabled){
      await fetch(PUSH_API,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({audience:'customer',action:'unsubscribe',endpoint:sub.endpoint})});
      await sub.unsubscribe();state.pushChecked=true;state.pushEnabled=false;if(state.data)state.data.push_subscription_active=false;
      localStorage.setItem('chvostikovo_push_enabled','0');applyPushToggle();toast('Upozornenia sú vypnuté.');
    }else{await enablePushForCurrentUserV75();toast('Upozornenia sú zapnuté.')}
  }catch(e){await ensurePushState(true);applyPushToggle();toast(e.message||'Upozornenia sa nepodarilo zmeniť.')}finally{b.disabled=false}
}
function renderStaffCore(){const is=!!state.data?.is_staff;$('navStaff').classList.toggle('hidden',!is);if(!is)return;const s=state.data?.staff||{};$('staffSummary').innerHTML=`<div class="stats-grid"><div class="stat-card"><span>Nové účty</span><strong>${(s.profiles||[]).filter(x=>x.status==='pending').length}</strong></div><div class="stat-card"><span>Rezervácie</span><strong>${(s.bookings||[]).length}</strong></div></div><div class="card"><strong>Správa žiadostí</strong><p class="hint">Kompletné schvaľovanie zostáva v internej Chvostíkovo aplikácii.</p></div>`}
function renderStaff(){const out=renderStaffCore();runCustomerHooks('afterRenderStaff',out);return out}
function repairCustomerScrollV60(){
  const html=document.documentElement;
  const pairs=[
    ['settings-open-v36','#dogSettingsModalV36'],
    ['booking-picker-open-v37','#bookingPickerV37'],
    ['dog-details-open','#dogDetailsModal'],
    ['support-chat-open-v52','#supportChatModalV52']
  ];
  for(const [cls,sel] of pairs){const el=document.querySelector(sel);if(!el||el.classList.contains('hidden'))html.classList.remove(cls)}
  document.body.style.touchAction='pan-y';
}
function switchTabCore(tab){const changed=state.activeTab!==tab;repairCustomerScrollV60();if(tab==='menu'&&state.activeTab!=='menu'){const dog=$('menuDogGroup'),settings=$('menuSettingsGroup');if(dog)dog.open=false;if(settings)settings.open=false}state.activeTab=tab;for(const t of ['booking','messages','dog','menu','staff','gradebook'])$(t+'Tab').classList.toggle('hidden',t!==tab);for(const t of ['Booking','Messages','Staff','Gradebook'])$('nav'+t)?.classList.toggle('active',t.toLowerCase()===tab);$('navDog')?.classList.toggle('active',tab==='menu');if(changed)window.scrollTo({top:0,left:0,behavior:'instant'})}
function switchTab(tab){const openChat=tab==='messages';if(openChat&&window.customerBellinBookingPreview?.())return openCustomerChat();if(tab==='dog'||openChat)tab='menu';const out=switchTabCore(tab);runCustomerHooks('afterSwitchTab',tab,out);if(openChat)openCustomerChat();return out}
function openCustomerChat(){if(typeof window.openCustomerSupportChatV176==='function')return window.openCustomerSupportChatV176();$('supportChatBtnV52')?.click()}
async function sendMessage(e){e.preventDefault();const body=$('messageBody').value.trim();if(!body)return;try{const btn=e.submitter;btn.disabled=true;const result=await api({action:'send_message',message:body,booking_request_id:Number($('messageBooking').value)||null}),row=result?.data||result?.message||{id:-Date.now(),body,sender_role:'customer',created_at:new Date().toISOString()};(state.data.messages||(state.data.messages=[])).push(row);$('messageBody').value='';renderMessages();updateUnread();switchTab('messages');toast('Správa bola odoslaná.');queueCustomerSync('messages',80)}catch(e){toast(e.message)}finally{e.submitter&&(e.submitter.disabled=false)}}
function handleRecoveryHash(){
  const hash=new URLSearchParams(location.hash.replace(/^#/,'')),access=hash.get('access_token'),refresh=hash.get('refresh_token'),type=hash.get('type');
  if(hash.get('error')||hash.get('error_code')){history.replaceState(null,'',location.pathname);showAuth('login');authMessage('error','Odkaz je neplatný alebo jeho platnosť vypršala. Vyžiadajte si nový potvrdzovací e-mail alebo obnovenie hesla.');return true}
  if(access&&refresh){
    if(type==='signup'){
      location.replace(CUSTOMER_EMAIL_CONFIRM_URL+location.hash);
      return true;
    }
    saveSession({access_token:access,refresh_token:refresh,expires_in:Number(hash.get('expires_in'))||3600,token_type:'bearer'},true);
    history.replaceState(null,'',location.pathname+location.search);
    if(type==='recovery'){showAuth('newPassword');return true}
  }
  return false
}
function handleVerifiedEmailReturn(){
  const params=new URLSearchParams(location.search);
  if(params.get('email_confirmed')!=='1')return false;
  let verified=null;
  try{verified=JSON.parse(sessionStorage.getItem('chvostikovo_verified_email_return')||'null');sessionStorage.removeItem('chvostikovo_verified_email_return')}catch(_){}
  params.delete('email_confirmed');
  history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():''));
  if(!verified||typeof verified.email!=='string'||typeof verified.at!=='number'||Date.now()-verified.at>300000||verified.at>Date.now())return false;
  showAuth('login');
  $('loginEmail').value=String(verified.email).trim().toLowerCase();
  authMessage('info','E-mail je potvrdený. Môžete sa prihlásiť.');
  loading(false);
  return true;
}
// The opt-in installation marker selects only the signed-out introduction.
// It is neither an account claim nor persisted access to any pilot features.
function bellinFirstEntryAllowed(){
  return (navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches===true)&&
    new URLSearchParams(location.search).get('bellin-start')==='1'&&!document.hidden&&navigator.onLine!==false&&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
function showCustomerFirstEntry(){
  if(!bellinFirstEntryAllowed()){loading(false);return;}
  if(document.readyState!=='loading'){
    if(!window.startOptInBellinEntry?.(()=>loading(false)))loading(false);
    return;
  }
  // app.js precedes the design script. If that optional script is late or
  // fails, reveal auth without waiting for the presentation.
  const unlisten=()=>{
    clearTimeout(watchdog);
    document.removeEventListener('DOMContentLoaded',start);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('offline',fallback);
    window.removeEventListener('pagehide',fallback);
  };
  const fallback=()=>{unlisten();loading(false);};
  const visibility=()=>{if(document.hidden)fallback();};
  const start=()=>{unlisten();if(!window.startOptInBellinEntry?.(()=>loading(false)))loading(false);};
  const watchdog=setTimeout(fallback,220);
  document.addEventListener('DOMContentLoaded',start,{once:true});
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('offline',fallback,{once:true});
  window.addEventListener('pagehide',fallback,{once:true});
}
async function init(){if(window.__customerMaintenanceOwnerV1){await window.__customerMaintenanceOwnerV1.ready;if(!window.__customerMaintenanceOwnerV1.permits(currentSession())){window.__customerMaintenanceOwnerV1.lock();return}}registerSW();if(await customerPreflightRequiredV621())return;if(readRememberLoginChoiceV500()==='no')$('rememberLogin').checked=false;if(window.__customerMaintenanceOwnerV1){if(location.hash||new URLSearchParams(location.search).has('email_confirmed')){window.__customerMaintenanceOwnerV1.lock();return}}else if(handleRecoveryHash()||handleVerifiedEmailReturn()){loading(false);return}state.session=currentSession();if(state.session)await bootstrap();else{showAuth('login');showCustomerFirstEntry()}}
$('authCreateAccountV403')?.addEventListener('click',()=>showAuth('signup'));$('authHaveAccountV403')?.addEventListener('click',()=>showAuth('login'));$('authBackV403')?.addEventListener('click',()=>showAuth('login'));
$('showLogin').addEventListener('click',()=>showAuth('login'));$('showSignup').addEventListener('click',()=>{showAuth('signup');const view=$('authView');view.focus({preventScroll:true});view.scrollTop=0;window.scrollTo({top:0,left:0,behavior:'instant'})});$('forgotPasswordBtn').addEventListener('click',()=>showAuth('forgot'));$('backToLogin').addEventListener('click',()=>showAuth('login'));
const pendingLoginEmail=localStorage.getItem('chvostikovo_pending_login_email');if(pendingLoginEmail&&!$('loginEmail').value)$('loginEmail').value=normalizeCustomerEmailV418(pendingLoginEmail);
(function customerSignupPasswordV19(){
  if(window.__customerSignupPasswordV19)return;window.__customerSignupPasswordV19=true;
  const first=$('signupPassword');if(!first)return;
  const firstGroup=first.parentElement;
  // v419: legacy signup eyes duplicated the shared v79 controls; only keep booking error styling.
  const style=document.createElement('style');style.id='customer-signup-password-v19-style';style.textContent='.booking-picker-error-v95{margin:10px 0 12px;padding:12px 13px;border:1px solid #fdba74;border-radius:14px;background:#fff7ed;color:#9a3412;font-size:13px;line-height:1.4}.booking-picker-error-v95 strong{display:block;margin-bottom:5px}.booking-picker-error-v95 button{margin-top:9px}';document.head.appendChild(style);
  if(!$('signupPasswordAgain')){
    const group=document.createElement('div');group.innerHTML='<label for="signupPasswordAgain">Zopakujte heslo</label><input id="signupPasswordAgain" class="input" type="password" autocomplete="new-password" minlength="8" required>';
    firstGroup?.insertAdjacentElement('afterend',group);
  }
  const infectious=[...document.querySelectorAll('.vaccine-box strong')].find(el=>el.textContent.trim()==='Infekčné ochorenia');
  if(infectious&&!document.getElementById('infectiousInfoV19')){infectious.textContent='Infekčné ochorenia (DHPPi+L)';infectious.insertAdjacentHTML('afterend','<div id="infectiousInfoV19" class="hint" style="margin-top:5px">Psinka · infekčný zápal pečene · parvoviróza · psia parainfluenza · leptospiróza</div>')}
})();
// v418: normalize common mixed-case email input without changing stored identities or passwords.
function normalizeCustomerEmailV418(value){return String(value||'').trim().toLowerCase()}
function isUnconfirmedCustomerEmailV558(error){return String(error?.code||'').toLowerCase()==='email_not_confirmed'||/email not confirmed/i.test(String(error?.message||''))}
function customerLoginErrorMessageV418(error){
 const code=String(error?.code||'').toLowerCase(),message=String(error?.message||'');
 if(isUnconfirmedCustomerEmailV558(error))return 'E-mail ešte nie je potvrdený.';
 if(code==='invalid_credentials'||/invalid login credentials/i.test(message))return 'Nesprávny e-mail alebo heslo. Ak ste ešte nepotvrdili e-mail, najprv použite najnovší potvrdzovací odkaz. Inak skúste obnoviť heslo.';
 if(code==='email_address_invalid'||/invalid e-?mail/i.test(message))return 'Skontrolujte formát e-mailovej adresy a skúste to znova.';
 if(error?.status===429||/rate limit|too many requests/i.test(message))return 'Priveľa pokusov. Chvíľu počkajte a skúste to znova.';
 return message||'Prihlásenie sa nepodarilo. Skúste to znova.';
}
// Device-local preference, not credentials or an account identifier.
function readRememberLoginChoiceV500(){
 try{const value=localStorage.getItem(REMEMBER_LOGIN_CHOICE_KEY);return value==='yes'||value==='no'?value:''}catch(_){return ''}
}
function askRememberLoginV500(){
 const dialog=$('rememberLoginDialogV500');
 if(readRememberLoginChoiceV500()||typeof dialog?.showModal!=='function')return Promise.resolve(false);
 dialog.returnValue='';
 try{dialog.showModal()}catch(_){return Promise.resolve(false)}
 return new Promise(resolve=>dialog.addEventListener('close',()=>{
  const choice=dialog.returnValue;
  if(choice==='yes'||choice==='no')try{localStorage.setItem(REMEMBER_LOGIN_CHOICE_KEY,choice)}catch(_){}
  resolve(choice==='yes');
 },{once:true}));
}
let customerLoginSubmittingV500=false;
$('loginForm').addEventListener('submit',async e=>{
 e.preventDefault();
 if(customerLoginSubmittingV500||e.submitter?.disabled)return;
 customerLoginSubmittingV500=true;
 try{
  if(e.submitter)e.submitter.disabled=true;
  const checkbox=$('rememberLogin'),password=$('loginPassword');
  // Capture the user's choice at submit, not after a slow request.
  let remember=checkbox.checked;
  $('loading')?.classList.add('auth-signin-v558');
  loading(true);
  const email=normalizeCustomerEmailV418($('loginEmail').value);
  $('loginEmail').value=email;
  const session=await authFetch('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:password.value})});
  if(!session?.access_token)throw new Error('Prihlásenie sa nepodarilo. Skúste to znova.');
  password.value='';
  if(!remember&&!readRememberLoginChoiceV500()){
   loading(false);
   remember=await askRememberLoginV500();
   checkbox.checked=remember;
   loading(true);
  }
  saveSession(session,remember);
  localStorage.removeItem('chvostikovo_pending_login_email');
  await bootstrap(false);
 }catch(error){
  if(isUnconfirmedCustomerEmailV558(error)){
   $('loginPassword').value='';
   showCustomerConfirmationV558($('loginEmail').value,'E-mail ešte nie je potvrdený.');
  }else authMessage('error',customerLoginErrorMessageV418(error));
 }
 finally{customerLoginSubmittingV500=false;if(e.submitter)e.submitter.disabled=false;loading(false);$('loading')?.classList.remove('auth-signin-v558');window.ChvostikovoTheme?.paintChrome()}
});
function showCustomerConfirmationV558(email,title='Poslali sme vám odkaz na aktiváciu účtu'){
 $('signupConfirmAddressV554').textContent=email;
 $('signupConfirmTitleV554').textContent=title;
 showAuth('confirm');
 $('signupConfirmV554').focus();
}
let confirmationResendPendingV554=false;
async function resendCustomerConfirmationV554(e){
 if(confirmationResendPendingV554)return;
 const input=$('loginEmail'),button=e.currentTarget,address=$('signupConfirmAddressV554');
 const email=normalizeCustomerEmailV418(address.textContent);
 input.value=email;
 if(!email||!input.checkValidity()){authMessage('error','Najprv zadajte platný e-mail použitý pri registrácii.');input.focus();return}
 const last=Number(sessionStorage.getItem('chvostikovo_confirmation_resend_v418')||0);
 if(last>0&&Date.now()-last<120000){authMessage('info','Nový odkaz môžete vyžiadať najskôr o 2 minúty. Skontrolujte zatiaľ posledný e-mail.');return}
 button.disabled=true;confirmationResendPendingV554=true;
 try{
  await authFetch('/auth/v1/resend?redirect_to='+encodeURIComponent(CUSTOMER_PUBLIC_URL),{method:'POST',body:JSON.stringify({type:'signup',email})});
  sessionStorage.setItem('chvostikovo_confirmation_resend_v418',String(Date.now()));
  authMessage('info','Ak e-mail čaká na potvrdenie, poslali sme nový odkaz. Otvorte iba najnovšiu správu a nežiadajte opakovane ďalšie odkazy.');
 }catch(error){authMessage('error',customerLoginErrorMessageV418(error))}
 finally{button.disabled=false;confirmationResendPendingV554=false}
}
$('signupResendV554')?.addEventListener('click',resendCustomerConfirmationV554);
$('signupBackV554')?.addEventListener('click',()=>{showAuth('login');$('loginEmail').focus()});
function showExistingSignupAccount(email){
  showAuth('login');
  $('loginEmail').value=email;
  $('forgotEmail').value=email;
  authMessage('info','Pre tento e-mail už máte účet. Prihláste sa alebo si obnovte heslo.');
}
$('signupForm').addEventListener('submit',async e=>{e.preventDefault();if(e.submitter?.disabled)return;const password=$('signupPassword').value,passwordAgain=$('signupPasswordAgain')?.value||'',signupEmail=normalizeCustomerEmailV418($('signupEmail').value);$('signupEmail').value=signupEmail;if(!PASSWORD_STRONG_RE.test(password)){authMessage('error',PASSWORD_MIN_MESSAGE);$('signupPassword').focus();return}if(password!==passwordAgain){authMessage('error','Heslá sa nezhodujú.');$('signupPasswordAgain')?.focus();return}try{if(e.submitter)e.submitter.disabled=true;loading(true);localStorage.setItem('chvostikovo_pending_login_email',signupEmail);const data=await authFetch('/auth/v1/signup?redirect_to='+encodeURIComponent(CUSTOMER_PUBLIC_URL),{method:'POST',body:JSON.stringify({email:signupEmail,password,data:{full_name:$('signupName').value.trim(),phone:$('signupPhone').value.trim(),dog_name:$('signupDogName').value.trim(),privacy_notice_version:'privacy-v1',privacy_notice_acknowledged_at:new Date().toISOString()}})});const identities=data?.identities??data?.user?.identities;if(!data?.access_token&&Array.isArray(identities)&&identities.length===0){showExistingSignupAccount(signupEmail)}else if(data?.access_token){saveSession(data,true);localStorage.removeItem('chvostikovo_pending_login_email');await bootstrap(false)}else{$('loginEmail').value=signupEmail;$('signupPassword').value='';$('signupPasswordAgain').value='';showCustomerConfirmationV558(signupEmail)}}catch(e){if(e.code==='user_already_exists'||/^User already registered[.!]?$/i.test(e.message||''))showExistingSignupAccount(signupEmail);else authMessage('error',e.message)}finally{if(e.submitter)e.submitter.disabled=false;loading(false)}});
$('forgotForm').addEventListener('submit',async e=>{e.preventDefault();try{await authFetch('/auth/v1/recover?redirect_to='+encodeURIComponent(CUSTOMER_PUBLIC_URL),{method:'POST',body:JSON.stringify({email:normalizeCustomerEmailV418($('forgotEmail').value)})});authMessage('success','Odkaz na obnovu hesla sme poslali na váš e-mail.')}catch(e){authMessage('error',e.message)}});
$('newPasswordForm').addEventListener('submit',async e=>{e.preventDefault();const password=$('newPassword').value;if(!PASSWORD_STRONG_RE.test(password)){authMessage('error',PASSWORD_MIN_MESSAGE);$('newPassword').focus();return}if(password!==$('newPasswordAgain').value){authMessage('error','Heslá sa nezhodujú.');return}try{await authFetch('/auth/v1/user',{method:'PUT',headers:{Authorization:'Bearer '+state.session.access_token},body:JSON.stringify({password})});authMessage('success','Heslo je zmenené.');await bootstrap()}catch(e){authMessage('error',e.message)}});
$('logoutBtn').addEventListener('click',async()=>{
  ['dogSettingsModalV36','privacyInfoModal','schoolTermsModal','schoolRulesModalV55','dogDetailsModal','waitingDogAssignmentModalV75','pushOnboardingModalV75','shareOnboardingModalV75','dogDetailsOnboardingModalV75','announcementModalV75','betaVersionModal','customerContactModal','customerGradebookModal'].forEach(id=>$(id)?.classList.add('hidden'));
  document.documentElement.classList.remove('settings-open-v36','customer-modal-open');
  if(state.session&&window.ChvoNative?.active)try{await window.ChvoNative.logout(state.session)}catch(_){}
  const logoutToken=state.session?.access_token;
  clearSession();showAuth('login'); // End locally before awaiting a pending refresh/logout.
  try{if(logoutToken)await authFetch('/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+logoutToken}})}catch(_){}finally{window.__customerMaintenanceOwnerV1?.reload()}
});
$('navBooking').addEventListener('click',()=>switchTab('booking'));$('navDog').addEventListener('click',()=>switchTab('menu'));$('navMessages').addEventListener('click',()=>switchTab('messages'));$('navStaff').addEventListener('click',()=>switchTab('staff'));
$('dogSelector').addEventListener('change',e=>{const editing=!$('dogDetailsModal')?.classList.contains('hidden'),mode=dogDetailsModeV96,view=vaccineWizardViewV470;rememberVaccineDraftV287();clearVaccinationProofStageV104();state.selectedDogId=Number(e.target.value);renderPassSummary();renderDog();if(editing)openDogDetails(mode,false,view==='summary'?'summary':'photos')});['input','change'].forEach(type=>$('dogBirthDate').addEventListener(type,syncDogAgeField));
$('dogSex').addEventListener('change',syncDogDetailsSexTintV297);
mountDogInlineChoicesV297();['rabiesUntil','infectiousUntil','kennelUntil','leptoL4UntilV211'].forEach(id=>['input','change'].forEach(type=>$(id)?.addEventListener(type,()=>{$('vaccineErrorV287')?.remove();$(id)?.removeAttribute('aria-invalid');updateVaccinationStatusesV96();renderVaccinationProofsV104()})));$('dogForm').addEventListener('submit',saveDog);$('privacyToggle').addEventListener('click',togglePrivacy);$('vaccWizardEditV470')?.addEventListener('click',()=>openDogDetails('vaccinations',false,'photos'));$('vaccWizardNextV470')?.addEventListener('click',()=>{if(!$('vaccWizardNextV470').disabled)setVaccineWizardV470('dates')});$('vaccWizardBackV470')?.addEventListener('click',()=>setVaccineWizardV470('photos'));$('dogVaccinationsLaterV413')?.addEventListener('click',()=>{
  const dog=selectedDog();if(!dog||dogDetailsModeV96!=='vaccinations')return;
  window.customerPostponeVaccinationsV413?.(dog.id);
  closeDogDetails(true);
  window.runCustomerOnboardingV75?.();
});$('dogDetailsClose').addEventListener('click',()=>closeDogDetails(false));$('dogDetailsModal').addEventListener('click',e=>{if(e.target===$('dogDetailsModal'))e.preventDefault()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dogDetailsModal').classList.contains('hidden'))closeDogDetails(false)});$('profileForm').addEventListener('submit',saveProfile);$('accountToggle').addEventListener('click',()=>$('profileForm').classList.toggle('hidden'));$('messageForm').addEventListener('submit',sendMessage);
$('bookingDogSelector').addEventListener('change',e=>{state.selectedDogId=Number(e.target.value);renderDogSelector();renderPassSummary();renderDog();renderUpcoming();renderDays()});
// v242: the hero's photo/name and blank surface open the existing "Údaje psíka" editor.
// Do not steal clicks from vaccination, visits, gradebook, pass actions or dog selection.
$('bookingDogDetailsOpenV242')?.addEventListener('click',()=>openDogWithChoiceV276('details'));
$('bookingDogProfile')?.addEventListener('click',event=>{
  const target=event.target;
  if(!(target instanceof Element))return;
  if(target.closest('button,a,select,input,textarea,label,[role="button"],[role="link"],[contenteditable="true"]'))return;
  // The authorized Bellin overview has explicit portrait zoom and Passport editing.
  // Blank card, pass and decorative advertisement are not editing targets.
  if(document.documentElement.hasAttribute('data-bella-redesign')&&bookingDogProfile.hasAttribute('data-passport-overview'))return;
  openDogWithChoiceV276('details');
});

$('dogDetailsPhotoButton').addEventListener('click',()=>{const dog=selectedDog();if(dog?.photo_url)showPhotoActionsV89(dog);else selectNewDogPhotoV89()});
$('dogPhotoInput').addEventListener('click',()=>{window.__customerPhotoPickerV88=true;setTimeout(()=>{if(!window.__customerPhotoDecodeV88)window.__customerPhotoPickerV88=false},15000)});
$('dogPhotoInput').addEventListener('change',openPhotoEditor);
$('dogPhotoInput').addEventListener('cancel',()=>{window.__customerPhotoPickerV88=false;});
$('bookingVaccinationStatus').addEventListener('click',()=>openDogWithChoiceV276('vaccinations'));
$('bookingVisitCount').addEventListener('click',()=>window.openDogVisitsV99?.());
function openCustomerRules(){return window.openCustomerRulesV55?.()}
function closeCustomerSmallModal(id){$(id).classList.add('hidden');document.documentElement.classList.remove('customer-modal-open')}
function openCustomerGradebook(){if(document.documentElement.hasAttribute('data-gradebook-pilot')){window.openGradebookPilotV1?.();return;}$('customerGradebookModal').classList.remove('hidden');document.documentElement.classList.add('customer-modal-open')}
$('menuRules').addEventListener('click',openCustomerRules);
$('bookingGradebook').addEventListener('click',openCustomerGradebook);
$('menuGradebook').addEventListener('click',openCustomerGradebook);
$('customerGradebookClose').addEventListener('click',()=>closeCustomerSmallModal('customerGradebookModal'));
$('customerGradebookModal').addEventListener('click',e=>{if(e.target===$('customerGradebookModal'))closeCustomerSmallModal('customerGradebookModal')});
$('menuDogDetails').addEventListener('click',()=>openDogWithChoiceV276('details'));
$('menuVaccinations').addEventListener('click',()=>openDogWithChoiceV276('vaccinations'));
$('menuMessage').addEventListener('click',openCustomerChat);
$('menuContact').addEventListener('click',()=>{const card=document.querySelector('.account-card');if(card)$('customerContactContent').appendChild(card);renderProfile();$('profileForm').classList.remove('hidden');$('customerContactModal').classList.remove('hidden');document.documentElement.classList.add('customer-modal-open');requestAnimationFrame(renderProfile)});
$('customerContactClose').addEventListener('click',()=>closeCustomerSmallModal('customerContactModal'));
$('customerContactModal').addEventListener('click',e=>{if(e.target===$('customerContactModal'))closeCustomerSmallModal('customerContactModal')});
function openMenuSettings(section){window.openCustomerSettingsV102?.(section)}
$('menuNotifications').addEventListener('click',()=>openMenuSettings('notifications'));
$('menuLogout').addEventListener('click',()=>$('logoutBtn').click());
$('menuBuildVersion').textContent='Beta '+APP_VERSION;
$('menuCopyrightYear').textContent=String(new Date().getFullYear());
window.addEventListener('pageshow',()=>setTimeout(repairCustomerScrollV60,0));
window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(repairCustomerScrollV60));
async function refreshOnResume(){
  const now=Date.now();
  void checkCustomerRelease();
  if(window.__customerPhotoPickerV88===true||window.__customerPhotoDecodeV88===true)return;
  if(!state.session||document.visibilityState==='hidden'||now-lastResumeRefresh<5000||bootstrapInFlight)return;
  if(state.data&&customerPassSummaryDate!==bratislavaToday())renderPassSummary();
  lastResumeRefresh=now;
  customerResumeStartedV423=performance.now();
  try{await ensureCustomerSessionV357()}catch(error){customerStartupTimingV423({kind:'resume',status:'failed',totalMs:Math.round(performance.now()-customerResumeStartedV423)});customerResumeStartedV423=0;if(error.sessionInvalid){clearSession();showAuth('login');authMessage('error','Prihlásenie vypršalo. Prihláste sa znova.')}return;}
  if(document.visibilityState==='hidden'){customerStartupTimingV423({kind:'resume',status:'interrupted',totalMs:Math.round(performance.now()-customerResumeStartedV423)});customerResumeStartedV423=0;return;}
  if(!$('startupRecoveryV359')?.classList.contains('hidden')){customerResumeStartedV423=0;await bootstrap();return;}
  startCustomerLive();
  queueCustomerSync('all',40);
}
window.addEventListener('focus',refreshOnResume);window.addEventListener('online',refreshOnResume);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshOnResume();else stopCustomerLive()});
let waitingDogFallbackV101=0;
function scheduleWaitingDogFallbackV101(){
  clearTimeout(waitingDogFallbackV101);
  if(!state.session||document.visibilityState==='hidden'||(state.data?.dogs||[]).length)return;
  waitingDogFallbackV101=setTimeout(()=>{
    waitingDogFallbackV101=0;
    if(state.session&&document.visibilityState==='visible'&&!(state.data?.dogs||[]).length){
      queueCustomerSync('all',0);
      scheduleWaitingDogFallbackV101();
    }
  },15000);
}
customerHooks.afterBootstrap.push(scheduleWaitingDogFallbackV101);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')scheduleWaitingDogFallbackV101();else{clearTimeout(waitingDogFallbackV101);waitingDogFallbackV101=0}});
setTimeout(scheduleWaitingDogFallbackV101,1500);
(function betaUiV75Runtime(){
  const badge=$('betaVersionBadge'),modal=$('betaVersionModal'),close=$('betaVersionClose'),messages=$('betaVersionMessages');if(!badge||!modal)return;
  badge.addEventListener('click',()=>modal.classList.remove('hidden'));close?.addEventListener('click',()=>modal.classList.add('hidden'));modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden')});messages?.addEventListener('click',()=>{modal.classList.add('hidden');switchTab('messages')});
})();
customerAttachNativePushV426();
init().finally(()=>{void checkCustomerRelease()});
/* consolidated booking layout: section heading + reservation deadline */
function ensureBookingLayout(){
  const booking=$('bookingTab'),week=$('weekDays');if(!booking||!week)return;
  const oldHead=[...booking.querySelectorAll('.section-head')].find(x=>x.querySelector('h2')?.textContent?.trim()==='Vyberte deň');
  if(oldHead)oldHead.remove();
  if(!booking.querySelector('.booking-section-head')){
    week.insertAdjacentHTML('beforebegin','<div class="section-head booking-section-head"><div><h2>Vyberte deň</h2><span id="weekTitle" class="week-range-v36">Nasledujúce dni</span></div></div><div id="deadlineText" class="deadline-card"><strong>Prosíme o rezerváciu na ďalší týždeň do nedele 20:00.</strong><span class="hidden"></span></div>');
  }
}
ensureBookingLayout();
function placeDeadlineV59(){
  const deadline=$('deadlineText'),board=$('customerBulletinV229'),upcoming=$('upcomingBookings');
  // Keep ONE existing, dynamic reminder; move its element inside the noticeboard.
  if(deadline&&board){if(deadline.parentElement!==board)board.appendChild(deadline);return}
  if(deadline&&upcoming&&deadline.nextElementSibling!==upcoming)upcoming.parentElement?.insertBefore(deadline,upcoming);
}
placeDeadlineV59();

/* v75: persistent announcement cards + read-on-close modal */
(function customerAnnouncementsV75Runtime(){
  async function markAnnouncementModalReadV75(id){
    try{
      const r=await fetch(SUPABASE_URL+'/rest/v1/portal_announcement_dismissals?on_conflict=announcement_id,user_id',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({announcement_id:Number(id)})});
      if(!r.ok)throw new Error('Oznam sa nepodarilo označiť ako prečítaný.');
    }catch(e){toast(e.message||'Oznam sa nepodarilo označiť ako prečítaný.')}
  }
  function ensureAnnouncementModalV75(){
    let modal=$('announcementModalV75');if(modal)return modal;
    document.body.insertAdjacentHTML('beforeend','<div id="announcementModalV75" class="legal-modal announcement-modal-v75 hidden" role="dialog" aria-modal="true" aria-labelledby="announcementModalTitleV75"><div class="legal-card announcement-modal-card-v75"><button id="announcementModalCloseV75" class="legal-close" type="button" aria-label="Zavrieť">×</button><div class="legal-kicker">Oznam Chvostíkova</div><h2 id="announcementModalTitleV75"></h2><div id="announcementModalBodyV75" class="legal-body"></div></div></div>');return $('announcementModalV75');
  }
  function showAnnouncementModalV75(row){
    if(!row||window.__customerOnboardingCompleteV75!==true)return;
    const modal=ensureAnnouncementModalV75();modal.dataset.announcementId=String(row.id);$('announcementModalTitleV75').textContent=row.title||'Oznam';$('announcementModalBodyV75').textContent=row.body||'';
    $('announcementModalCloseV75').onclick=async()=>{const id=Number(modal.dataset.announcementId||0);modal.classList.add('hidden');if(id)await markAnnouncementModalReadV75(id)};
    modal.classList.remove('hidden');
  }
  let announcementsInFlightV391=null;
  customerRenderers.announcements=async()=>{
    const ownerId=state.session?.user?.id;
    if(!ownerId)return;
    if(announcementsInFlightV391?.ownerId===ownerId)return announcementsInFlightV391.promise;
    const promise=(async()=>{
      try{
        const [ann,dis]=await Promise.all([
          customerReadJsonV391(SUPABASE_URL+'/rest/v1/portal_announcements?active=eq.true&select=id,title,body,valid_until,created_at&order=created_at.desc&limit=10',ownerId),
          customerReadJsonV391(SUPABASE_URL+'/rest/v1/portal_announcement_dismissals?select=announcement_id',ownerId)
        ]);
        if(!ann.response.ok||state.session?.user?.id!==ownerId)return;
        const now=Date.now(),rows=(ann.rows||[]).filter(a=>!a.valid_until||new Date(a.valid_until).getTime()>now);
        const dismissed=dis.response.ok?new Set((dis.rows||[]).map(x=>Number(x.announcement_id))):new Set();
        $('announcementNotice').innerHTML=rows.length?'<div class="portal-announcements">'+rows.map(a=>'<div class="portal-announcement" data-announcement-id="'+Number(a.id)+'"><div class="portal-announcement-head">📣 <strong>'+esc(a.title)+'</strong></div><div class="portal-announcement-body">'+esc(a.body)+'</div></div>').join('')+'</div>':'';
        const unread=rows.find(a=>!dismissed.has(Number(a.id)));if(unread)showAnnouncementModalV75(unread);else $('announcementModalV75')?.classList.add('hidden');
      }catch(e){console.warn('Oznamy sa nepodarilo načítať',e)}
    })();
    announcementsInFlightV391={ownerId,promise};
    try{return await promise}finally{if(announcementsInFlightV391?.promise===promise)announcementsInFlightV391=null}
  };
})();
(function installGuideV83(){
  // Android distribution uses the native app; keep the iOS home-screen guide.
  if(/android/i.test(navigator.userAgent)||window.Capacitor?.isNativePlatform?.())return;
  const KEY='chvostikovo_install_guide_seen_v1';
  let deferredPrompt=null,installTimer=null,installConfirmed=false;
  const standalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||window.navigator.standalone===true;
  const platform=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)?'ios':/android/i.test(navigator.userAgent)?'android':'other';

  function installedUi(){
    installConfirmed=true;
    if(installTimer){clearTimeout(installTimer);installTimer=null}
    ensureGuide();
    const steps=document.querySelector('#installGuideModal .install-steps');
    if(steps)steps.innerHTML='<div class="install-step"><b>✓</b><span><strong>Chrome potvrdil pridanie aplikácie.</strong><br>Ikona Chvostíkova sa môže zobraziť až po chvíli. Otvorte aplikáciu cez jej ikonu v telefóne.</span></div>';
    const ib=document.getElementById('installGuideInstallBtn');
    if(ib){ib.classList.add('hidden');ib.disabled=false;ib.textContent='Nainštalovať aplikáciu'}
    const cb=document.getElementById('installGuideContinue');
    if(cb)cb.textContent='Rozumiem';
    sessionStorage.setItem(KEY,'1');
  }

  function pendingUi(){
    const steps=document.querySelector('#installGuideModal .install-steps');
    if(steps)steps.innerHTML='<div class="install-step"><b>…</b><span><strong>Android spracúva inštaláciu.</strong><br>Dokončenie aj bezpečnostná kontrola môžu chvíľu trvať. Sledujte systémové upozornenia.</span></div>';
    const ib=document.getElementById('installGuideInstallBtn');
    if(ib){ib.disabled=true;ib.textContent='Inštaluje sa…'}
    if(installTimer)clearTimeout(installTimer);
    installTimer=setTimeout(()=>{
      if(installConfirmed||standalone())return installedUi();
      const target=document.querySelector('#installGuideModal .install-steps');
      if(target)target.innerHTML='<div class="install-step"><b>!</b><span><strong>Chrome zatiaľ nepotvrdil výsledok inštalácie.</strong><br>Skontrolujte ikonu Chvostíkova na ploche alebo medzi aplikáciami. Ak tam je, skúste ju otvoriť. Pri upozornení na nebezpečnú aplikáciu ochranu neobchádzajte; zatiaľ používajte Chrome a dajte nám vedieť.</span></div>';
      const b=document.getElementById('installGuideInstallBtn');
      if(b){b.classList.add('hidden');b.disabled=false;b.textContent='Nainštalovať aplikáciu'}
      const cb=document.getElementById('installGuideContinue');
      if(cb)cb.textContent='Zavrieť';
    },30000);
  }

  window.addEventListener('appinstalled',installedUi);
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();
    deferredPrompt=e;
    ensureGuide();
    if(platform()==='android'){const steps=document.querySelector('#installGuideModal .install-steps');if(steps)steps.innerHTML='<div class="install-step"><span>Kliknite na <strong>Nainštalovať aplikáciu</strong> a potvrďte inštaláciu. Android môže aplikáciu bezpečnostne kontrolovať. Ak upozorní na nebezpečnú aplikáciu, prečítajte si podrobnosti a pri bezpečnostnom riziku inštaláciu prerušte. Chvostíkovo možno používať aj v Chrome.</span></div>'}
    const b=document.getElementById('installGuideInstallBtn');
    if(b){b.classList.remove('hidden');b.disabled=false;b.textContent='Nainštalovať aplikáciu'}
    // v431: browser install offers never interrupt authentication.
  });

  function ensureGuide(){
    if(document.getElementById('installGuideModal'))return;
    const p=platform();
    const steps=p==='ios'
      ?'<div class="install-step"><b>1</b><span>V Safari otvorte <strong>⋯ → Zdieľať → Zobraziť viac</strong>.</span></div><div class="install-step"><b>2</b><span>Vyberte <strong>Pridať na plochu</strong>.</span></div><div class="install-step"><b>3</b><span>Zapnite <strong>Otvoriť ako webovú apku</strong>, potvrďte <strong>Pridať</strong> a otvorte Chvostíkovo cez ikonu na ploche.</span></div>'
      :p==='android'
      ?'<div class="install-step"><span>Otvorte tento odkaz v <strong>Chrome</strong>. Keď prehliadač ponúkne inštaláciu, kliknite na <strong>Nainštalovať aplikáciu</strong> a potvrďte ju. Ak Android varuje pred nebezpečnou aplikáciou, prečítajte si podrobnosti a pri bezpečnostnom riziku inštaláciu prerušte. Chvostíkovo môžete používať aj v Chrome.</span></div>'
      :'<div class="install-step"><b>1</b><span>Otvorte menu prehliadača.</span></div><div class="install-step"><b>2</b><span>Vyberte možnosť <strong>Inštalovať aplikáciu</strong> alebo <strong>Pridať na plochu</strong>.</span></div>';
    document.body.insertAdjacentHTML('beforeend','<div id="installGuideModal" class="install-guide-modal hidden" role="dialog" aria-modal="true" aria-labelledby="installGuideTitle"><div class="install-guide-card"><button id="installGuideClose" class="install-guide-close" type="button" aria-label="Zavrieť">×</button><div class="install-guide-logo">Chvostíkovo</div><h2 id="installGuideTitle">Pridajte si Chvostíkovo ako aplikáciu</h2><p>Je to najjednoduchší spôsob, ako mať rezervácie, správy a upozornenia vždy poruke.</p><div class="install-steps">'+steps+'</div><button id="installGuideInstallBtn" class="btn full hidden" type="button">Nainštalovať aplikáciu</button><button id="installGuideContinue" class="btn secondary full" type="button">Zavrieť</button></div></div>');
    document.getElementById('installGuideModal')?.classList.toggle('install-guide-ios',p==='ios');
    if(deferredPrompt)document.getElementById('installGuideInstallBtn')?.classList.remove('hidden');
    const close=()=>{sessionStorage.setItem(KEY,'1');document.getElementById('installGuideModal')?.classList.add('hidden')};
    document.getElementById('installGuideClose')?.addEventListener('click',close);
    document.getElementById('installGuideContinue')?.addEventListener('click',close);
    document.getElementById('installGuideInstallBtn')?.addEventListener('click',async()=>{
      if(!deferredPrompt)return;
      const prompt=deferredPrompt;
      deferredPrompt=null;
      let choice=null;
      try{
        // Play Protect may interrupt the browser flow; a dismissed result does not prove no icon was added.
        await Promise.resolve(prompt.prompt());
        choice=await prompt.userChoice.catch(()=>null);
      }catch(_){choice=null}
      if(installConfirmed||standalone()){installedUi();return}
      if(choice?.outcome==='accepted')pendingUi();
      else{
        const steps=document.querySelector('#installGuideModal .install-steps');
        if(steps)steps.innerHTML='<div class="install-step"><b>!</b><span><strong>Chrome nepotvrdil dokončenie inštalácie.</strong><br>Ak už vidíte ikonu Chvostíkova, skúste ju otvoriť. Ak nie, používajte zatiaľ aplikáciu v Chrome. Pri upozornení na nebezpečnú aplikáciu ochranu neobchádzajte a dajte nám vedieť.</span></div>';
        const b=document.getElementById('installGuideInstallBtn');
        if(b){b.classList.add('hidden');b.disabled=false;b.textContent='Nainštalovať aplikáciu'}
        const cb=document.getElementById('installGuideContinue');
        if(cb)cb.textContent='Zavrieť';
      }
    });
  }
  function openGuide(){ensureGuide();document.getElementById('installGuideModal')?.classList.remove('hidden')}
  // v431: do not add install help to the login form or auto-open it on start.
  // Preserve the optional iOS guide for a future EXPLICIT in-app help action.
  window.openCustomerInstallGuideV431=openGuide;
})();
/* v75: Supabase-backed customer onboarding state machine */
(function customerOnboardingV75Runtime(){
  const PRIVACY_VERSION='privacy-v1';let privacyMandatory=false,running=false,rerun=false;window.__customerOnboardingCompleteV75=false;
  // Vaccine postponement expires on app resume/restart; it never changes server vaccination status.
  const postponedVaccinationsV413=new Set();
  const vaccinePromptKeyV413=dogId=>String(state.session?.user?.id||'')+':'+Number(dogId);
  function postponeVaccinationsV413(dogId){postponedVaccinationsV413.add(vaccinePromptKeyV413(dogId))}
  window.customerPostponeVaccinationsV413=postponeVaccinationsV413;
  let wasBackgroundedV413=false;
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){wasBackgroundedV413=true;return}
    if(document.visibilityState==='visible'&&wasBackgroundedV413){
      wasBackgroundedV413=false;postponedVaccinationsV413.clear();
      setTimeout(runCustomerOnboardingV75,120);
    }
  });
  window.addEventListener('pageshow',event=>{
    if(event.persisted){postponedVaccinationsV413.clear();setTimeout(runCustomerOnboardingV75,120)}
  });
  function authHeaders(){return {apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'}}
  function flowIds(){return ['waitingDogAssignmentModalV75','pushOnboardingModalV75','shareOnboardingModalV75','dogDetailsOnboardingModalV75','personalPhotoOnboardingV162']}
  function hideFlow(except=''){for(const id of flowIds())if(id!==except)$(id)?.classList.add('hidden');if(except!=='schoolTermsModal')$('schoolTermsModal')?.classList.add('hidden');$('notificationPopup')?.classList.add('hidden')}
  function ensureWaiting(){if(!$('waitingDogAssignmentModalV75'))document.body.insertAdjacentHTML('beforeend',`<div id="waitingDogAssignmentModalV75" class="legal-modal onboarding-modal-v75 waiting-dog-modal-v75 auth-stage-v554 hidden" role="dialog" aria-modal="true" aria-labelledby="waitingDogAssignmentTitleV75"><div class="legal-card waiting-dog-card-v75"><div class="auth-aria-v554 "><img src="/customer-aria-welcome-v478.webp" width="1024" height="893" decoding="async" alt=""><p class="auth-bubble-v554"><svg viewBox="0 0 240 72" preserveAspectRatio="none" aria-hidden="true"><path d="M37 3H214Q237 3 237 24V48Q237 69 214 69H37Q14 69 14 52C14 47 7 44 2 40Q.5 39.5 2 39C9 39 14 36 14 31V24Q14 3 37 3Z" vector-effect="non-scaling-stroke"/></svg><strong>Účet je pripravený.</strong></p></div><h2 id="waitingDogAssignmentTitleV75">Čakáme na pridelenie psíka</h2><div class="legal-body"><p>Keď ho priradíme k vášmu profilu, v appke sa zobrazí jeho <strong>preukaz</strong> a budete môcť pokračovať s vyplnením <strong>údajov a očkovaní</strong>.</p></div></div></div>`);return $('waitingDogAssignmentModalV75')}
  function ensurePushModal(){if(!$('pushOnboardingModalV75'))document.body.insertAdjacentHTML('beforeend',`<div id="pushOnboardingModalV75" class="legal-modal onboarding-modal-v75 auth-stage-v554 hidden" role="dialog" aria-modal="true" aria-labelledby="pushOnboardingTitleV75"><div class="legal-card"><div class="auth-aria-v554 "><img src="/customer-aria-welcome-v478.webp" width="1024" height="893" decoding="async" alt=""><p class="auth-bubble-v554"><svg viewBox="0 0 240 72" preserveAspectRatio="none" aria-hidden="true"><path d="M37 3H214Q237 3 237 24V48Q237 69 214 69H37Q14 69 14 52C14 47 7 44 2 40Q.5 39.5 2 39C9 39 14 36 14 31V24Q14 3 37 3Z" vector-effect="non-scaling-stroke"/></svg><strong>Zapnite si upozornenia</strong><span>Aby vám nič dôležité neušlo.</span></p></div><h2 id="pushOnboardingTitleV75">Na čo vás aplikácia upozorní</h2><div class="legal-body"><ul><li>Rezervácie a ich zmeny</li><li>Správy a oznamy zo škôlky</li><li>Blížiaci sa koniec platnosti očkovania</li><li>Blížiaci sa koniec platnosti permanentky</li><li>Termín u veterinára a aktualizácia očkovania (ak je dostupná)</li></ul></div><button id="pushOnboardingEnableV75" class="btn full" type="button">Zapnúť upozornenia</button><button id="pushOnboardingSkipV75" class="btn secondary full onboarding-secondary-v75" type="button">Možno neskôr</button></div></div>`);return $('pushOnboardingModalV75')}
  function ensureShareModal(){if(!$('shareOnboardingModalV75'))document.body.insertAdjacentHTML('beforeend','<div id="shareOnboardingModalV75" class="legal-modal onboarding-modal-v75 centered-onboarding-v97 hidden" role="dialog" aria-modal="true" aria-labelledby="shareOnboardingTitleV75"><div class="legal-card"><div class="legal-kicker">Súkromie psíka</div><h2 id="shareOnboardingTitleV75">Zobraziť meno a fotku psíka?</h2><div class="legal-body"><p>Ak to povolíte, meno a fotku vášho psíka uvidia ostatní majitelia, ktorí majú psíka prihláseného v rovnaký deň. Toto nastavenie môžete kedykoľvek neskôr zmeniť.</p></div><button id="shareOnboardingYesV75" class="btn full" type="button">Áno, zobrazovať</button><button id="shareOnboardingNoV75" class="btn secondary full onboarding-secondary-v75" type="button">Nie, ponechať anonymne</button></div></div>');return $('shareOnboardingModalV75')}
  function ensureDetailsModal(){if(!$('dogDetailsOnboardingModalV75'))document.body.insertAdjacentHTML('beforeend','<div id="dogDetailsOnboardingModalV75" class="legal-modal onboarding-modal-v75 centered-onboarding-v97 hidden" role="dialog" aria-modal="true" aria-labelledby="dogDetailsOnboardingTitleV75"><div class="legal-card"><div class="legal-kicker">Môj psík</div><h2 id="dogDetailsOnboardingTitleV75">Doplňte údaje o psíkovi</h2><div class="legal-body"><p>Najprv doplňte pár základných údajov o psíkovi.</p><p>Potom doplníte povinné očkovania. Bez nich nie je možné využívať rezervačný systém ani vytvárať rezervácie do škôlky.</p></div><button id="dogDetailsOnboardingFillV75" class="btn full" type="button">Doplniť údaje</button><button id="dogDetailsOnboardingLaterV413" class="btn secondary full onboarding-secondary-v75 hidden" type="button">Zadám neskôr</button></div></div>');return $('dogDetailsOnboardingModalV75')}
  let privacyReturnFocus=null;
  function openPrivacyInfo(mandatory=false,fromSettings=false){
    const modal=$('privacyInfoModal');if(!modal||(!mandatory&&privacyMandatory&&!modal.classList.contains('hidden')))return;
    if(fromSettings&&!state.session)return;
    privacyMandatory=!!mandatory;hideFlow();
    const meta=$('privacyInfoAccepted'),date=fromSettings?customerLegalDateTime(state.data?.profile?.privacy_notice_acknowledged_at):'';
    $('privacyInfoAcceptedDate').textContent=date;
    meta.classList.toggle('hidden',!date);
    const readOnly=fromSettings&&!privacyMandatory&&window.customerBellinBookingPreview?.()===true;
    modal.querySelector('.legal-kicker').classList.toggle('hidden',readOnly);
    $('privacyInfoOk').classList.toggle('hidden',readOnly);
    $('privacyInfoClose')?.classList.toggle('hidden',privacyMandatory);
    $('privacyInfoOk').textContent=privacyMandatory?'Potvrdiť a pokračovať':fromSettings?'Zavrieť':'Rozumiem';
    privacyReturnFocus=fromSettings?($('bookingDockSettingsV485')||$('menuPrivacy')):mandatory?null:$('privacyInfoBtn');
    modal.classList.remove('hidden');
    if(fromSettings)$('privacyInfoClose').focus({preventScroll:true});
  }
  function closePrivacyInfo(){if(privacyMandatory)return;$('privacyInfoModal')?.classList.add('hidden');if(privacyReturnFocus?.isConnected)privacyReturnFocus.focus({preventScroll:true});privacyReturnFocus=null}
  $('menuPrivacy')?.addEventListener('click',()=>openPrivacyInfo(false,true));
  async function acknowledgePrivacy(){if(!privacyMandatory){closePrivacyInfo();return}const btn=$('privacyInfoOk');if(btn)btn.disabled=true;try{const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_acknowledge_privacy_notice',{method:'POST',headers:authHeaders(),body:JSON.stringify({p_version:PRIVACY_VERSION})});const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(_){data=txt}if(!r.ok)throw new Error(data?.message||data?.error||'Potvrdenie sa nepodarilo uložiť.');if(state.data?.profile){state.data.profile.privacy_notice_version=PRIVACY_VERSION;state.data.profile.privacy_notice_acknowledged_at=new Date().toISOString()}privacyMandatory=false;$('privacyInfoModal')?.classList.add('hidden');runCustomerOnboardingV75()}catch(e){toast(e.message||'Potvrdenie sa nepodarilo uložiť.')}finally{if(btn)btn.disabled=false}}
  // Dormant until a checked release supplies the approved document identity and
  // the separately approved, account-scoped nonlegal info receipt RPC contract.
  const releaseNoticeIdV1='customerReleaseNoticeV1',releasePreviewIdV635='customerReleasePreviewV635';let releaseSummaryV1='',releaseConfirmedV1='',releasePreviewShownV635='';let releaseTermsObservedV1=null;
  window.customerReleaseGuideConfirmedV1=(owner,version,hash)=>releaseConfirmedV1===owner+':'+version+':'+hash&&owner===state.session?.user?.id;
  function clearReleaseInfoV1(){releaseTermsObservedV1=null;releasePreviewShownV635='';$(releasePreviewIdV635)?.remove(); $(releaseNoticeIdV1)?.remove();releaseSummaryV1='';releaseConfirmedV1=''; }
  window.customerReleaseInfoAbortV1=clearReleaseInfoV1;
  const releaseAccountV1=()=>state.session?.user?.id||'';
  const releaseCurrentV1=(owner,doc)=>!!owner&&owner===releaseAccountV1()&&state.data?.profile?.status==='active'&&!!state.session?.access_token&&!appView?.classList.contains('hidden')&&doc?.version&&doc?.document_hash;
  async function releaseRpcV1(name,owner,doc){
    if(!['portal_release_guide_status_v634','portal_complete_release_guide_v634'].includes(name)||!releaseCurrentV1(owner,doc))throw Error('Release unavailable');
    const session=await ensureCustomerSessionV357();if(!releaseCurrentV1(owner,doc))throw Error('Account changed');
    const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(name==='portal_release_guide_status_v634'?{}:{p_terms_version:doc.version,p_document_hash:doc.document_hash})});
    if(!response.ok||!releaseCurrentV1(owner,doc))throw Error('Release receipt unavailable');
    const value=await response.json();if(!releaseCurrentV1(owner,doc))throw Error('Account changed');return value;
  }
  function releaseInfoDialogV1(owner,title,lines,label,action,preview=false){
    const modalId=preview?releasePreviewIdV635:releaseNoticeIdV1;$(modalId)?.remove();if(!preview)hideFlow();
    if(owner!==releaseAccountV1())return;
    const make=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
    const modal=make('div');modal.id=modalId;if(preview)modal.dataset.releasePreview='';modal.className='legal-modal onboarding-modal-v75 centered-onboarding-v97';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby',modalId+'Title');
    const card=make('div');card.className='legal-card';const en=document.documentElement.lang==='en';
    const aria=make('img');aria.src='/customer-aria-welcome-v478.webp';aria.alt='';aria.width=80;aria.height=70;aria.style.cssText='display:block;object-fit:contain;margin:0 auto 8px;';
    const heading=make('h2',title);heading.id=modalId+'Title';const body=make('div');body.className='legal-body';
    for(const text of lines)body.append(make('p',text));const yes=make('button',label);yes.type='button';yes.className='btn full';const logout=make('button',preview?(en?'Close preview':'Zavrieť náhľad'):(en?'Sign out':'Odhlásiť sa'));logout.type='button';logout.className='btn secondary full';
    yes.onclick=()=>{if(owner===releaseAccountV1()){modal.remove();action();}};logout.onclick=()=>{if(owner===releaseAccountV1()){modal.remove();if(!preview)$('logoutBtn')?.click();}};
    card.append(aria,heading,body,yes,logout);modal.append(card);document.body.append(modal);modal.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();if(preview)modal.remove();return;}if(event.key==='Tab'&&event.shiftKey&&document.activeElement===yes){event.preventDefault();logout.focus();}else if(event.key==='Tab'&&!event.shiftKey&&document.activeElement===logout){event.preventDefault();yes.focus();}});yes.focus({preventScroll:true});
  }
  async function releaseBeforeTermsV1(dog,doc){
    // The configuration is a build-time exact approved identity; do not infer
    // changes for any different document or earlier acceptance baseline.
    const config=window.customerReleaseOnboardingConfigV1,owner=releaseAccountV1();
    if(!config||config.version!==doc.version)return false;
    if(config.hash!==doc.document_hash){releaseInfoDialogV1(owner,document.documentElement.lang==='en'?'New app version':'Nová verzia appky',[document.documentElement.lang==='en'?'The terms version could not be verified. Try again.':'Znenie podmienok sa nepodarilo overiť. Skúste znova.'],document.documentElement.lang==='en'?'Try again':'Skúsiť znova',runCustomerOnboardingV75);return true;}
    if(!releaseCurrentV1(owner,doc))return true;
    const terms=$('schoolTermsModal'),termsAlreadyReading=!!terms&&!terms.classList.contains('hidden')&&terms.dataset.version===doc.version&&terms.dataset.documentHash===doc.document_hash&&Number(terms.dataset.dogId)===Number(dog.id);
    const en=document.documentElement.lang==='en',tr=(sk,english)=>en?english:sk;
    let status;
    try{
      status=await releaseRpcV1('portal_release_guide_status_v634',owner,doc);
      if(!status||status.version!==doc.version||status.hash!==doc.document_hash||!['new','existing'].includes(status.cohort)||typeof status.completed!=='boolean')throw Error('Invalid release status');
    }catch{if(releaseCurrentV1(owner,doc))releaseInfoDialogV1(owner,tr('Nová verzia appky','New app version'),[tr('Prehľad noviniek sa nepodarilo overiť. Skúste znova.','Could not verify the update guide. Try again.')],tr('Skúsiť znova','Try again'),runCustomerOnboardingV75);return true;}
    if(!releaseCurrentV1(owner,doc))return true;
    if(status.cohort==='new')return termsAlreadyReading;
    if(!status.completed){
      $(releaseNoticeIdV1)?.remove();hideFlow();
      if($('customerGuideV358')&&!$('customerGuideV358').classList.contains('hidden'))return true;
      const started=window.customerBeginReleaseGuideV1?.({owner,complete:async()=>{
        const receipt=await releaseRpcV1('portal_complete_release_guide_v634',owner,doc);
        const confirmed=receipt?.version===doc.version&&receipt?.hash===doc.document_hash&&receipt.completed===true;if(confirmed&&releaseCurrentV1(owner,doc))releaseConfirmedV1=owner+':'+doc.version+':'+doc.document_hash;return confirmed;
      },done:()=>{if(releaseCurrentV1(owner,doc))void runCustomerOnboardingV75();}});
      if(!started)releaseInfoDialogV1(owner,tr('Nová verzia appky','New app version'),[tr('Sprievodcu sa nepodarilo otvoriť. Skúste znova.','Could not open the guide. Try again.')],tr('Skúsiť znova','Try again'),runCustomerOnboardingV75);
      return true;
    }
    const key=owner+':'+doc.version+':'+doc.document_hash;releaseConfirmedV1=key;
    if(termsAlreadyReading)return true;
    if(releaseSummaryV1===key)return false;
    const baseline=Array.isArray(config.baselines)?config.baselines.find(b=>b.version===status.previous_version&&b.hash===status.previous_hash):null;
    const changed=baseline?.[en?'en':'sk'];const lines=Array.isArray(changed)&&changed.length&&changed.every(x=>typeof x==='string')?changed:[tr('Podmienky škôlky sme aktualizovali. Otvorte a prečítajte si celé nové znenie.','The daycare terms have changed. Open and review the full updated document.')];
    releaseInfoDialogV1(owner,tr('Zmenili sme podmienky škôlky','The daycare terms have changed'),lines,tr('Otvoriť podmienky','Open terms'),()=>{if(releaseCurrentV1(owner,doc)){releaseSummaryV1=key;showSchoolTerms(dog,doc);}});
    return true;
  }  async function activeTermsDocument(){try{return await readActiveCustomerTermsV146()}catch(_){return null}}
  async function acceptedTerms(version){return syncCustomerOwnerTermsV423(version)}
  function termParagraphsV106(body){
    const split=String(body||'').replace(/\. (?=(?:Majiteľ|Fenky|Ak|Chvostíkovo|Aj pri|Psia škôlka|Psík|Do kolektívu|Pri závažných|Pri úvodnej|V prípade|Náklady|Kapacita|Bez včasného|Pri závažných dôvodoch|Permanentka|10-vstupová|Platnosť permanentky|Nevyužité vstupy|Služba|Aktuálna cena|Podmienky sa)\b)/g,'.\n');
    return split.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  }
  function formatSchoolTermsV97(text){
    const chunks=String(text||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean);
    let html='';
    for(let i=0;i<chunks.length;i++){
      const headingText=chunks[i];
      if(/^\d+\.\s+/.test(headingText)){
        let body='';
        while(i+1<chunks.length&&!/^\d+\.\s+/.test(chunks[i+1]))body+=(body?'\n\n':'')+chunks[++i];
        const paragraphs=termParagraphsV106(body);
        html+='<section class="terms-point-v97"><strong>'+esc(headingText)+'</strong>'+paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'</section>';
      }else html+='<p class="terms-loose-v97">'+esc(headingText)+'</p>';
    }
    return html;
  }
  function renderApprovedReleaseTermsV1(host,doc,reading){
    const config=window.customerReleaseOnboardingConfigV1,paragraphs=config?.paragraphs;
    if(config?.version!==doc.version||config.hash!==doc.document_hash||reading.body!==doc.body||!Array.isArray(paragraphs)||paragraphs.map(p=>p.text).join('\n\n')!==doc.body)return false;
    const fragment=document.createDocumentFragment();let section=null;
    for(const entry of paragraphs){
      if(typeof entry.text!=='string'||!Array.isArray(entry.bold))return false;
      if(/^\d+\.\s/.test(entry.text)){
        section=document.createElement('section');section.className='terms-point-v97';const heading=document.createElement('strong');heading.textContent=entry.text;section.append(heading);fragment.append(section);continue;
      }
      if(!section)return false;
      const p=document.createElement('p');let at=0;
      for(const range of entry.bold){if(!Array.isArray(range)||range.length!==2||!Number.isSafeInteger(range[0])||!Number.isSafeInteger(range[1])||range[0]<at||range[1]<=range[0]||range[1]>entry.text.length)return false;p.append(document.createTextNode(entry.text.slice(at,range[0])));const strong=document.createElement('strong');strong.textContent=entry.text.slice(range[0],range[1]);p.append(strong);at=range[1];}
      p.append(document.createTextNode(entry.text.slice(at)));section.append(p);
    }
    host.replaceChildren(fragment);return true;
  }
  async function showReleasePreviewTermsV635(owner,config){
    if(owner!==releaseAccountV1()||await window.customerReleasePreviewAllowedV635?.()!==true)return;
    const doc={version:config.version,document_hash:config.hash,title:config.title,body:config.paragraphs.map(p=>p.text).join('\n\n')};
    const modal=document.createElement('div');modal.id=releasePreviewIdV635;modal.className='legal-modal';modal.dataset.releasePreview='';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','customerReleasePreviewTitleV635');
    const card=document.createElement('div');card.className='legal-card terms-card';const h=document.createElement('h2');h.id='customerReleasePreviewTitleV635';h.textContent='Náhľad: '+config.title;const meta=document.createElement('p');meta.className='legal-dog';meta.textContent='Verzia '+config.version+' • náhľad, potvrdenie sa NEUKLADÁ';const body=document.createElement('div');body.className='legal-body terms-body';body.id='schoolTermsPreviewBodyV635';body.tabIndex=0;if(!renderApprovedReleaseTermsV1(body,doc,doc))return;const close=document.createElement('button');close.type='button';close.className='btn full';close.textContent='Zavrieť náhľad';close.onclick=()=>modal.remove();card.append(h,meta,body,close);modal.append(card);document.body.append(modal);modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();modal.remove();}else if(e.key==='Tab'&&e.shiftKey&&document.activeElement===body){e.preventDefault();close.focus();}else if(e.key==='Tab'&&!e.shiftKey&&document.activeElement===close){e.preventDefault();body.focus();}});body.focus({preventScroll:true});
  }
  window.customerOpenReleasePreviewV635=async()=>{const owner=releaseAccountV1(),config=window.customerReleaseOnboardingConfigV1;
    if(!new URLSearchParams(location.search).has('preview_terms')||window.__customerOnboardingCompleteV75!==true||!owner||releasePreviewShownV635===owner||releaseTermsObservedV1===owner||$(releaseNoticeIdV1)||$(releasePreviewIdV635)||!config||await window.customerReleasePreviewAllowedV635?.()!==true)return false;
    if(owner!==releaseAccountV1()||releasePreviewShownV635===owner)return false;const baseline=config.baselines?.[0];if(!baseline?.sk?.length)return false;
    releasePreviewShownV635=owner;releaseInfoDialogV1(owner,'Náhľad aktualizácie 1.1',['Ukážka pre pilot. Nič sa nepotvrdzuje ani neukladá.','Porovnanie s podmienkami z 3. 10. 2026.',...baseline.sk],'Otvoriť podmienky',()=>void showReleasePreviewTermsV635(owner,config),true);return true;
  };
  document.addEventListener('customer-onboarding-ready-v358',()=>void window.customerOpenReleasePreviewV635?.());
  function showSchoolTerms(dog,doc){
    const modal=$('schoolTermsModal');if(!modal)return false;
    hideFlow('schoolTermsModal');
    modal.dataset.dogId=String(dog.id);
    modal.dataset.version=String(doc.version);
    modal.dataset.documentHash=String(doc.document_hash||'');
    const reading=window.ChvostikovoLegalENV411?.view(doc)||doc;
    $('schoolTermsTitle').textContent=reading.title||'Podmienky škôlky';
    $('schoolTermsDog').textContent=(state.data?.dogs||[]).filter(d=>Number(d.owner_id)===Number(dog.owner_id)).map(d=>d.name).join(' a ')+' · Verzia '+termsVersionLabel(doc.version);
    const body=$('schoolTermsBody'),ack=$('schoolTermsAck'),confirm=$('schoolTermsConfirm');
    if(!renderApprovedReleaseTermsV1(body,doc,reading))body.innerHTML=formatSchoolTermsV97(reading.body||'');
    if(reading.__englishReadingTranslation){
      const note=document.createElement('p');note.className='terms-translation-note-v411';
      note.textContent=window.ChvostikovoLegalENV411.notice;body.prepend(note);
    }
    ack.checked=false;
    ack.disabled=true;
    confirm.disabled=true;
    let hint=$('schoolTermsScrollHintV85');
    if(!hint){
      hint=document.createElement('div');
      hint.id='schoolTermsScrollHintV85';
      hint.className='terms-scroll-hint-v85';
      body.insertAdjacentElement('afterend',hint);
    }
    const checkBottom=()=>{
      const atBottom=body.scrollTop+body.clientHeight>=body.scrollHeight-6;
      if(atBottom){
        ack.disabled=false;
        hint.textContent='Teraz môžete potvrdiť, že ste si podmienky prečítali.';
        hint.classList.add('done');
        body.removeEventListener('scroll',checkBottom);
      }else{
        hint.textContent='Prečítajte si podmienky. Až potom sa sprístupní potvrdenie o prečítaní podmienok.';
        hint.classList.remove('done');
      }
    };
    body.scrollTop=0;
    body.removeEventListener('scroll',body.__termsScrollV85);
    body.__termsScrollV85=checkBottom;
    body.addEventListener('scroll',checkBottom,{passive:true});
    modal.classList.remove('hidden');
    requestAnimationFrame(checkBottom);
    return true
  }
  async function acceptSchoolTerms(){const modal=$('schoolTermsModal'),dogId=Number(modal?.dataset.dogId||0),version=String(modal?.dataset.version||'');if(!dogId||!version||!$('schoolTermsAck')?.checked||$('schoolTermsAck')?.disabled||$('schoolTermsConfirm')?.disabled)return;const btn=$('schoolTermsConfirm');if(btn)btn.disabled=true;try{const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_accept_owner_terms_v254',{method:'POST',headers:authHeaders(),body:JSON.stringify({p_dog_id:dogId,p_terms_version:version,p_document_hash:modal.dataset.documentHash,p_acceptance_text:TERMS_ACCEPTANCE_TEXT})});const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(_){data=txt}if(!r.ok)throw new Error(data?.message||data?.error||'Podmienky sa nepodarilo potvrdiť.');modal.classList.add('hidden');toast('Podmienky škôlky boli potvrdené.');window.renderCustomerLegalStatusV103?.(true);runCustomerOnboardingV75()}catch(e){toast(e.message||'Podmienky sa nepodarilo potvrdiť.')}finally{if(btn)btn.disabled=false}}
  function visibilityDecided(dogId){if((state.data?.dogs||[]).find(d=>Number(d.id)===Number(dogId))?.share_name_photo_at)return true;return (state.data?.visibility_consents||[]).some(x=>Number(x.dog_id)===Number(dogId))}
  function detailsPromptAnswered(dogId){return (state.data?.dog_onboarding||[]).some(x=>Number(x.dog_id)===Number(dogId))}
  function detailsAlreadyComplete(dog){
    // Honour existing persisted onboarding acknowledgements for legacy accounts,
    // even when older fixture/admin records omitted a core field.
    return detailsPromptAnswered(dog?.id)||!!(dog?.birth_date&&String(dog.birth_date)<=bratislavaToday()&&String(dog.breed||'').trim()&&['male','female'].includes(dog.sex));
  }
  window.customerDogDetailsCompleteV95=detailsAlreadyComplete;
  function showPushPrompt(){hideFlow('pushOnboardingModalV75');const modal=ensurePushModal();modal.classList.remove('hidden');$('pushOnboardingEnableV75').onclick=async()=>{const yes=$('pushOnboardingEnableV75'),no=$('pushOnboardingSkipV75');yes.disabled=true;no.disabled=true;try{await enablePushForCurrentUserV75();modal.classList.add('hidden');toast('Upozornenia sú zapnuté.');runCustomerOnboardingV75()}catch(e){toast(e.message||'Upozornenia sa nepodarilo zapnúť.')}finally{yes.disabled=false;no.disabled=false}};$('pushOnboardingSkipV75').onclick=async()=>{const yes=$('pushOnboardingEnableV75'),no=$('pushOnboardingSkipV75');yes.disabled=true;no.disabled=true;try{await completePushPromptV75();modal.classList.add('hidden');runCustomerOnboardingV75()}catch(e){toast(e.message||'Nastavenie sa nepodarilo uložiť.')}finally{yes.disabled=false;no.disabled=false}}}
  function showSharePrompt(dog){hideFlow('shareOnboardingModalV75');const modal=ensureShareModal();modal.dataset.dogId=String(dog.id);$('shareOnboardingTitleV75').textContent='Chcete, aby ostatní používatelia videli meno a fotku '+(dog.name||'vášho psíka')+'?';const finish=async granted=>{const yes=$('shareOnboardingYesV75'),no=$('shareOnboardingNoV75');yes.disabled=true;no.disabled=true;try{await api({action:'set_photo_visibility',dog_id:Number(dog.id),granted});dog.share_name_photo=granted;state.data.visibility_consents=state.data.visibility_consents||[];state.data.visibility_consents.unshift({dog_id:Number(dog.id),granted,consent_version:'2026-09-09',created_at:new Date().toISOString()});modal.classList.add('hidden');renderDog();runCustomerOnboardingV75()}catch(e){toast(e.message||'Nastavenie sa nepodarilo uložiť.')}finally{yes.disabled=false;no.disabled=false}};$('shareOnboardingYesV75').onclick=()=>finish(true);$('shareOnboardingNoV75').onclick=()=>finish(false);modal.classList.remove('hidden')}
  function showDetailsPrompt(dog,stage='details'){
  hideFlow('dogDetailsOnboardingModalV75');
  const modal=ensureDetailsModal(),id=Number(dog.id),vaccinesAlreadyComplete=customerVaccinationsCompleteV96(dog),vaccinationOnly=stage==='vaccinations';
  modal.dataset.dogId=String(id);
  const title=$('dogDetailsOnboardingTitleV75'),body=modal.querySelector('.legal-body'),btn=$('dogDetailsOnboardingFillV75'),later=$('dogDetailsOnboardingLaterV413');
  title.textContent=vaccinationOnly?'Doplňte očkovania psíka':'Doplňte údaje o psíkovi';
  if(body)body.innerHTML=vaccinationOnly
    ?'<p>Základné údaje psíka už máte uložené. Chýbajú len platné očkovania alebo fotografia očkovacieho preukazu. Bez nich zatiaľ nie je možné rezervovať miesto.</p>'
    :vaccinesAlreadyComplete
      ?'<p>Doplňte dátum narodenia, plemeno a pohlavie psíka. Váha je nepovinná. Platné očkovania a doklady už evidujeme.</p>'
      :'<p>Najprv doplňte dátum narodenia, plemeno a pohlavie psíka. Váha je nepovinná. Potom môžete doplniť očkovania a fotografie preukazu.</p>';
  btn.textContent=vaccinationOnly?'Doplniť očkovania':'Doplniť údaje';
  later?.classList.toggle('hidden',!vaccinationOnly);
  if(later)later.onclick=()=>{postponeVaccinationsV413(id);modal.classList.add('hidden');runCustomerOnboardingV75()};
  btn.onclick=()=>{
    modal.classList.add('hidden');state.selectedDogId=id;renderDogSelector();renderDog();
    if(window.openBellinAssignedGuide?.(id,stage,later=>{
      if(later)postponeVaccinationsV413(id);
      runCustomerOnboardingV75();
    }))return;
    switchTab('dog');setTimeout(()=>openDogDetails(vaccinationOnly?'vaccinations':'details',true),40);
  };
  modal.classList.remove('hidden');
}
  const photoPromptsAnsweredV162=new Set();
  function photoPromptKeyV162(dog){return 'customer-own-photo-'+state.session.user.id+'-'+dog.id}
  function readPhotoPromptV162(key){try{return localStorage.getItem(key)}catch(_){return null}}
  function needsOwnPhotoPromptV162(dog){const key=photoPromptKeyV162(dog);const hasAnyPhoto=!!(dog.photo_url||dog.photo_path);const anotherOwnerOnboarded=(state.data?.other_owner_onboarded_dog_ids||[]).some(id=>Number(id)===Number(dog.id));return (!hasAnyPhoto||(anotherOwnerOnboarded&&!dog.personal_photo))&&!photoPromptsAnsweredV162.has(key)&&readPhotoPromptV162(key)!=='done'}
  function showOwnPhotoPromptV162(dog){hideFlow('personalPhotoOnboardingV162');if(!$('personalPhotoOnboardingV162'))document.body.insertAdjacentHTML('beforeend','<div id="personalPhotoOnboardingV162" class="legal-modal onboarding-modal-v75 hidden" role="dialog" aria-modal="true" aria-labelledby="personalPhotoTitleV162"><div class="legal-card"><h2 id="personalPhotoTitleV162">Pridať fotku psíka?</h2><div class="legal-body"><p>Ak chcete, môžete si do svojho účtu pridať fotku psíka. Fotku môžete pridať alebo zmeniť aj neskôr v časti Môj psík.</p></div><button id="personalPhotoAddV162" class="btn full" type="button">Pridať fotku</button><button id="personalPhotoSkipV162" class="btn secondary full" type="button">Teraz nie</button></div></div>');const finish=add=>{const key=photoPromptKeyV162(dog);photoPromptsAnsweredV162.add(key);try{localStorage.setItem(key,'done')}catch(_){}$('personalPhotoOnboardingV162').classList.add('hidden');state.selectedDogId=Number(dog.id);runCustomerOnboardingV75();if(add)selectNewDogPhotoV89()};$('personalPhotoAddV162').onclick=()=>finish(true);$('personalPhotoSkipV162').onclick=()=>finish(false);$('personalPhotoOnboardingV162').classList.remove('hidden')}
async function evaluate(){if(!state.session||!state.data)return;window.__customerOnboardingCompleteV75=false;const dogs=state.data?.dogs||[];document.documentElement.classList.toggle('customer-awaiting-dog-v107',!dogs.length);try{await ensurePushState(true)}catch(_){}if(!state.data.profile?.privacy_notice_acknowledged_at){openPrivacyInfo(true);return}if(privacyMandatory){privacyMandatory=false;$('privacyInfoModal')?.classList.add('hidden')}if(!state.data.profile?.push_prompt_answered_at||window.ChvoNative?.needsPushPrompt?.()){showPushPrompt();return}if(!dogs.length){hideFlow('waitingDogAssignmentModalV75');ensureWaiting().classList.remove('hidden');return}ensureWaiting().classList.add('hidden');const doc=await activeTermsDocument();if(!doc&&releaseTermsObservedV1===releaseAccountV1()){const owner=releaseAccountV1(),en=document.documentElement.lang==='en';releaseInfoDialogV1(owner,en?'New app version':'Nová verzia appky',[en?'The current terms could not be loaded. Try again.':'Aktuálne podmienky sa nepodarilo načítať. Skúste znova.'],en?'Try again':'Skúsiť znova',runCustomerOnboardingV75);return}if(doc){if(doc.version===window.customerReleaseOnboardingConfigV1?.version)releaseTermsObservedV1=releaseAccountV1();const accepted=await acceptedTerms(doc.version),acceptedIds=new Set((accepted||[]).map(x=>Number(x.dog_id))),missing=dogs.find(d=>!acceptedIds.has(Number(d.id)));if(missing){if(await releaseBeforeTermsV1(missing,doc))return;showSchoolTerms(missing,doc);return}}$('schoolTermsModal')?.classList.add('hidden');const shareDog=dogs.find(d=>!visibilityDecided(d.id));if(shareDog){showSharePrompt(shareDog);return}if(dogSaveInFlightV145||!$('dogDetailsModal')?.classList.contains('hidden')||document.querySelector('#customerPassportPageV500[data-assigned-guide]'))return;const detailsDog=dogs.find(d=>!detailsAlreadyComplete(d));if(detailsDog){showDetailsPrompt(detailsDog);return}const vaccineDog=dogs.find(d=>!customerVaccinationsCompleteV96(d)&&!customerEstablishedDogV470(d)&&!postponedVaccinationsV413.has(vaccinePromptKeyV413(d.id)));if(vaccineDog){showDetailsPrompt(vaccineDog,'vaccinations');return}const photoDog=dogs.find(d=>customerVaccinationsCompleteV96(d)&&needsOwnPhotoPromptV162(d));if(photoDog){showOwnPhotoPromptV162(photoDog);return}hideFlow();window.__customerOnboardingCompleteV75=true;document.dispatchEvent(new Event('customer-onboarding-ready-v358'));if(typeof loadAnnouncements==='function')await loadAnnouncements();renderNotifications()}
  async function runCustomerOnboardingV75(){if(running){rerun=true;return}running=true;try{await evaluate()}catch(e){console.warn('Customer onboarding',e)}finally{running=false;if(rerun){rerun=false;setTimeout(runCustomerOnboardingV75,20)}}}
  window.runCustomerOnboardingV75=runCustomerOnboardingV75;
  document.addEventListener('click',e=>{if(e.target.closest('#privacyInfoBtn')){e.preventDefault();openPrivacyInfo(false)}if(e.target.closest('#privacyInfoClose'))closePrivacyInfo();if(e.target.closest('#privacyInfoOk'))acknowledgePrivacy();if(e.target.closest('#schoolTermsConfirm'))acceptSchoolTerms();if(e.target.closest('#schoolTermsLogout'))$('logoutBtn')?.click()});
  document.addEventListener('change',e=>{if(e.target?.id==='schoolTermsAck'&&$('schoolTermsConfirm'))$('schoolTermsConfirm').disabled=e.target.disabled||!e.target.checked});
  addCustomerHook('afterBootstrap',()=>{setTimeout(runCustomerOnboardingV75,60)});
  setTimeout(()=>{if(state.session&&state.data)runCustomerOnboardingV75()},800);
})();
/* v20b: mount legal UI into stable Vercel shell */
(function mountLegalUiV20(){
  if(window.__chvostikovoLegalUiV20)return;window.__chvostikovoLegalUiV20=true;
  const signup=document.getElementById('signupForm');
  if(signup&&!document.getElementById('signupPrivacyAck')){
    const submit=signup.querySelector('button[type="submit"]');
    submit?.insertAdjacentHTML('beforebegin','<label class="privacy-ack-row"><input id="signupPrivacyAck" type="checkbox" required><span>Oboznámil/a som sa so <button id="privacyInfoBtn" class="inline-link" type="button">zásadami ochrany osobných údajov</button>.</span></label>');
  }
  if(!document.getElementById('privacyInfoModal')){
    document.body.insertAdjacentHTML('beforeend','<div id="privacyInfoModal" class="legal-modal hidden" role="dialog" aria-modal="true" aria-labelledby="privacyInfoTitle"><div class="legal-card"><button id="privacyInfoClose" class="legal-close" type="button" aria-label="Zavrieť">×</button><div class="legal-kicker">Chvostíkovo</div><h2 id="privacyInfoTitle">Súkromie a osobné údaje</h2><div class="legal-body"><p>Tieto informácie platia pre zákaznícku aplikáciu Chvostíkovo.</p><h3>Čo spracúvame a prečo</h3><ul><li>Meno, e-mail, telefón a meno psíka používame na správu účtu, priradenie psíka a komunikáciu. E-mail slúži aj na overenie účtu a obnovu hesla.</li><li>Údaje o psíkovi, očkovania a nahraté doklady používame na overenie prijatia a bezpečnú starostlivosť v škôlke.</li><li>Rezervácie, dochádzku, permanentky, odvoz a správy evidujeme na poskytovanie služieb a vybavenie vašich požiadaviek.</li></ul><h3>Fotky a viditeľnosť</h3><p>Pred odoslaním profilovej fotky psíka alebo fotky očkovacieho preukazu appka odstráni pôvodné metadáta obrázka vrátane GPS. Očkovací preukaz nezdieľame s ostatnými zákazníkmi. Zdieľanie mena a fotky psíka nastavíte v údajoch psíka.</p><h3>Prihlásenie a technická prevádzka</h3><p>Appka si v zariadení pamätá prihlásenie. Ak povolíte upozornenia, na ich doručenie používame identifikátor zariadenia pre upozornenia. Technické záznamy o verzii appky, spustení a chybách používame na diagnostiku porúch.</p><h3>Kto nám pomáha údaje spracúvať</h3><p>Účet a databázu zabezpečuje Supabase. Databáza je v Írsku. Overovacie e-maily a odkazy na obnovu hesla doručuje Resend, ktorý údaje súvisiace s doručovaním e-mailov spracúva a uchováva v USA. Ochrana pri prenose sa riadi zárukami podľa GDPR.</p><h3>Ako dlho údaje uchovávame</h3><ul><li>Správy v zákazníckom chate sa automaticky čistia po 7 dňoch od poslednej správy v konverzácii.</li><li>Technické záznamy appky uchovávame 30 dní.</li><li>Pri aktívnej službe Resend uchováva odoslané e-maily a záznamy o doručovaní 30 dní.</li><li>Údaje o účte, vrátane nahratých súborov, uchovávame, kým ich potrebujeme na poskytovanie služby. Potom údaje ponechávame iba v rozsahu a po dobu potrebnú na splnenie zákonných povinností alebo ochranu právnych nárokov.</li></ul><h3>Vaše práva a kontakt</h3><p>Môžete požiadať o prístup k údajom, opravu, vymazanie alebo obmedzenie spracúvania. Podľa okolností máte aj právo na prenos údajov alebo námietku. Sťažnosť môžete podať na Úrad na ochranu osobných údajov Slovenskej republiky.</p><p>Potvrdením pri registrácii iba potvrdzujete oboznámenie s týmito informáciami. Neudeľujete marketingový súhlas.</p><p><strong>Prevádzkovateľ:</strong> Marek Leder – Bellaris, IČO: 56447001, miesto podnikania: Miškovecká 1023/2, 040 11 Košice-Juh. Prevádzkareň Chvostíkovo: Poľská 2207/6, 040 01 Košice-Juh. Zapísaný v Živnostenskom registri Okresného úradu Košice, č. 820-106266. Kontakt: chvostikovo.psiaskolka@gmail.com, +421 951 069 395.</p><p><a class="inline-link" href="https://chvostikovo.sk/ochrana-osobnych-udajov/#vymazanie-uctu" target="_blank" rel="noopener noreferrer">Požiadať o vymazanie účtu</a></p></div><footer id="privacyInfoAccepted" class="legal-confirmation-meta hidden"><span>Oboznámenie potvrdené dňa</span> <span id="privacyInfoAcceptedDate"></span></footer><button id="privacyInfoOk" class="btn full" type="button">Rozumiem</button></div></div>');
  }
  if(!document.getElementById('schoolTermsModal')){
    document.body.insertAdjacentHTML('beforeend','<div id="schoolTermsModal" class="legal-modal hidden" role="dialog" aria-modal="true" aria-labelledby="schoolTermsTitle"><div class="legal-card terms-card"><div class="legal-kicker">Chvostíkovo</div><h2 id="schoolTermsTitle">Podmienky škôlky</h2><div id="schoolTermsDog" class="legal-dog"></div><div id="schoolTermsBody" class="legal-body terms-body"></div><label class="terms-ack-row"><input id="schoolTermsAck" type="checkbox"><span>Potvrdzujem, že som si Podmienky psej škôlky Chvostíkovo prečítal/a, ich obsahu rozumiem a súhlasím s nimi.</span></label><button id="schoolTermsConfirm" class="btn full" type="button" disabled>Potvrdiť a prijať podmienky</button><button id="schoolTermsLogout" class="btn secondary full" type="button">Odhlásiť sa</button></div></div>');
  }
  document.getElementById('schoolTermsAck')?.addEventListener('change',e=>{const b=document.getElementById('schoolTermsConfirm');if(b)b.disabled=e.target.disabled||!e.target.checked});
})();

function customerLegalDateTime(value){
  if(!value)return '';
  const date=new Date(value);if(!Number.isFinite(date.getTime()))return '';
  return new Intl.DateTimeFormat('sk-SK',{timeZone:'Europe/Bratislava',day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(date);
}

/* Reuse the onboarding acceptance cache and existing read-only PDF history. */
(function customerLegalStatusV21(){
  if(window.__chvostikovoCustomerLegalStatusV21)return;
  window.__chvostikovoCustomerLegalStatusV21=true;
  const acceptanceCache=new Map(),acceptancePromises=new Map();
  // The font is public and needed only to create a PDF, not to open the app.
  // Share the single requested font load; failed loads can be retried.
  let termsPdfFontPromiseV625=null;
  function ensureTermsPdfFontV625(){
    if(window.CHV_TERMS_FONT)return Promise.resolve();
    if(termsPdfFontPromiseV625)return termsPdfFontPromiseV625;
    termsPdfFontPromiseV625=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='/terms-pdf-font.js?v='+encodeURIComponent(APP_BUILD);
      const done=()=>{clearTimeout(timer);script.onload=script.onerror=null;script.remove();if(window.CHV_TERMS_FONT)resolve();else reject(new Error('Písmo PDF sa nenačítalo. Skúste znova.'));};
      const timer=setTimeout(done,10000);
      script.onload=script.onerror=done;document.head.append(script);
    }).catch(error=>{termsPdfFontPromiseV625=null;throw error;});
    return termsPdfFontPromiseV625;
  }
  window.seedCustomerTermsAcceptancesV396=(account,version,rows)=>{if(account!==state.session?.user?.id||!Array.isArray(rows))return;for(const row of rows){if(row.accepted_at&&String(row.terms_version)===String(version))acceptanceCache.set(account+'|'+String(row.dog_id)+'|'+String(version),row)}};
  const headers=()=>({apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'});
  async function acceptance(dogId,version,force=false){
    if(!state?.session||!dogId||!version)return null;
    const account=state.session.user?.id;
    if(customerSessionNeedsRefreshV357()||sessionRefreshInFlight)await ensureCustomerSessionV357();
    if(state.session?.user?.id!==account)return null;
    const key=String(state.session.user?.id||'')+'|'+String(dogId)+'|'+String(version);
    if(acceptanceCache.has(key)&&!force)return acceptanceCache.get(key);
    if(acceptancePromises.has(key)&&!force)return acceptancePromises.get(key);
    const promise=(async()=>{
      const r=await fetch(SUPABASE_URL+'/rest/v1/portal_terms_acceptances?user_id=eq.'+encodeURIComponent(state.session.user.id)+'&dog_id=eq.'+dogId+'&terms_version=eq.'+encodeURIComponent(version)+'&select=dog_id,terms_version,accepted_at,acceptance_text,document_hash&order=accepted_at.desc&limit=1',{headers:headers(),cache:'no-store'});
      if(!r.ok)return null;const rows=await r.json();return rows?.[0]||null;
    })();
    acceptancePromises.set(key,promise);
    try{const row=await promise;if(row?.accepted_at)acceptanceCache.set(key,row);return row}finally{if(acceptancePromises.get(key)===promise)acceptancePromises.delete(key)}
  }
  function invalidateAcceptance(dogId,version){if(dogId&&version)acceptanceCache.delete(String(state.session?.user?.id||'')+'|'+String(dogId)+'|'+String(version))}
  window.readCustomerTermsAcceptance=acceptance;
  async function renderTermsHistory(root,dogId){
    if(!root||!state.session||!dogId)return;
    const account=state.session.user?.id,request=String(Number(root.dataset.request||0)+1);root.dataset.request=request;
    root.replaceChildren();
    try{
      const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_owner_terms_history_v256',{method:'POST',headers:headers(),body:JSON.stringify({p_dog_id:dogId}),cache:'no-store'});
      if(!response.ok)throw new Error('Potvrdené verzie sa nepodarilo načítať.');
      const rows=await response.json();if(root.dataset.request!==request||state.session?.user?.id!==account)return;
      root.innerHTML=rows.length?'<details class="terms-history"><summary><span>Moje potvrdené verzie ('+rows.length+')</span><small>Otvoriť alebo stiahnuť PDF</small></summary>'+rows.map((row,i)=>'<div class="terms-history-row"><strong>Verzia '+esc(termsVersionLabel(row.terms_version))+'</strong><small>✓ Potvrdené dňa '+esc(customerLegalDateTime(row.accepted_at))+'</small><div class="terms-history-actions"><button type="button" class="btn secondary small" data-terms-pdf="'+i+'" data-open="true"><span class="terms-pdf-open-label">Otvoriť PDF</span><span class="terms-pdf-item-v595"><svg viewBox="0 0 32 36" width="30" height="34" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M6 2h13l7 7v24H6z M19 2v8h7"/><rect x="2" y="17" width="28" height="12" rx="3" fill="currentColor"/><text x="16" y="26" fill="white" text-anchor="middle" font-size="8" font-weight="800">PDF</text></svg><span><strong>'+esc(row.title||'Podmienky škôlky')+'</strong><small>Verzia '+esc(termsVersionLabel(row.terms_version))+'</small><small>✓ Potvrdené dňa '+esc(customerLegalDateTime(row.accepted_at))+'</small></span></span></button><button type="button" class="btn small" data-terms-pdf="'+i+'">Stiahnuť PDF</button></div></div>').join('')+'</details>':'<small>Zatiaľ nemáte potvrdenú verziu podmienok.</small>';
      // Warm only when an authorized history contains a document, without waiting to show it.
      if(rows.length)void ensureTermsPdfFontV625().catch(()=>{});
      root.querySelectorAll('[data-terms-pdf]').forEach(btn=>btn.onclick=async()=>{
        if(root.dataset.request!==request||state.session?.user?.id!==account||Number(selectedDog()?.id||0)!==Number(dogId)||!btn.isConnected)return;
        const row=rows[Number(btn.dataset.termsPdf)],open=btn.dataset.open==='true';
        const preview=open?window.open('about:blank','_blank'):null;
        if(preview)preview.document.body.textContent='Pripravujem PDF potvrdenej verzie…';
        btn.disabled=true;
        try{
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(row.body)))).map(x=>x.toString(16).padStart(2,'0')).join('');
          if(root.dataset.request!==request||state.session?.user?.id!==account||Number(selectedDog()?.id||0)!==Number(dogId)){preview?.close();return;}
          if(hash!==row.document_hash)throw new Error('Kontrola historického dokumentu zlyhala.');
          await ensureTermsPdfFontV625();
          if(root.dataset.request!==request||state.session?.user?.id!==account||Number(selectedDog()?.id||0)!==Number(dogId)||!btn.isConnected){preview?.close();return;}
          const blob=window.createCustomerTermsPdf(row),filename='Chvostikovo-podmienky-'+termsVersionLabel(row.terms_version)+'.pdf';
          const file=new File([blob],filename,{type:'application/pdf'});
          if(!open&&navigator.canShare?.({files:[file]})){
            await navigator.share({files:[file]});
          }else{
            const url=URL.createObjectURL(blob);
            if(preview){preview.location.replace(url)}else{
              const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
            }
            setTimeout(()=>URL.revokeObjectURL(url),300000);
          }
        }catch(error){preview?.close();if(error.name!=='AbortError')toast(error.message||'PDF sa nepodarilo vytvoriť.')}finally{btn.disabled=false;if(btn.isConnected&&root.dataset.request===request&&state.session?.user?.id===account&&Number(selectedDog()?.id||0)===Number(dogId)&&btn.closest('#schoolRulesModalV55[data-confirmed-sheet]:not(.hidden)'))btn.focus({preventScroll:true})}
      });
      return rows;
    }catch(error){if(root.dataset.request===request)root.textContent=error.message}
  }
  window.renderCustomerTermsHistory=renderTermsHistory;
  document.addEventListener('click',e=>{
    if(e.target?.closest('#schoolTermsConfirm')){
      const modal=$('schoolTermsModal');
      invalidateAcceptance(Number(modal?.dataset.dogId||state.selectedDogId||0),modal?.dataset.version);
    }
  });
})();

/* v22: registration phone + legal modal sequencing */
(function legalPhoneV22(){
  if(window.__chvostikovoLegalPhoneV22)return;
  window.__chvostikovoLegalPhoneV22=true;

  function phonePrefixDigits(raw){
    return String(raw||'').replace(/\D/g,'').slice(0,4);
  }
  function phoneDigits(raw,prefixDigits='421'){
    let d=String(raw||'').replace(/\D/g,'');
    if(prefixDigits&&d.startsWith(prefixDigits))d=d.slice(prefixDigits.length);
    if(d.startsWith('0'))d=d.slice(1);
    return d.slice(0,14);
  }
  function phoneDisplay(d){
    d=String(d||'').slice(0,14);
    if(d.length<=9)return [d.slice(0,3),d.slice(3,6),d.slice(6,9)].filter(Boolean).join(' ');
    return d.replace(/(\d{3})(?=\d)/g,'$1 ').trim();
  }
  function mountSignupPhone(){
    const input=document.getElementById('signupPhone');
    const form=document.getElementById('signupForm');
    if(!input||!form)return;
    input.type='text';
    input.inputMode='tel';
    input.autocomplete='tel-national';
    input.placeholder='951 123 456';
    let prefix=document.getElementById('signupPhonePrefix');
    if(!input.closest('.signup-phone-field')){
      const wrap=document.createElement('div');wrap.className='signup-phone-field';
      prefix=document.createElement('input');
      prefix.id='signupPhonePrefix';
      prefix.className='signup-phone-prefix';
      prefix.type='text';
      prefix.inputMode='tel';
      prefix.autocomplete='tel-country-code';
      prefix.value='+421';
      prefix.setAttribute('aria-label','Medzinárodná telefónna predvoľba');
      prefix.setAttribute('maxlength','5');
      prefix.tabIndex=-1;
      input.parentNode.insertBefore(wrap,input);wrap.append(prefix,input);
    }
    const cleanPrefix=()=>{
      const d=phonePrefixDigits(prefix.value);
      prefix.value='+'+(d||'421');
      prefix.setCustomValidity(d.length>=1&&d.length<=4?'':'Zadajte platnú telefónnu predvoľbu.');
    };
    const clean=()=>{
      const p=phonePrefixDigits(prefix.value)||'421';
      const d=phoneDigits(input.value,p);
      input.value=phoneDisplay(d);
      const valid=p==='421'?d.length===9:(d.length>=6&&p.length+d.length<=15);
      input.setCustomValidity(valid?'':p==='421'?'Zadajte 9 číslic telefónneho čísla.':'Skontrolujte dĺžku telefónneho čísla.');
    };
    prefix.addEventListener('focus',()=>prefix.select());
    prefix.addEventListener('input',()=>{const caret=prefix.selectionStart;const d=phonePrefixDigits(prefix.value);prefix.value='+'+d;try{prefix.setSelectionRange(Math.max(1,caret||1),Math.max(1,caret||1))}catch(_){}});
    prefix.addEventListener('blur',()=>{cleanPrefix();clean()});
    prefix.addEventListener('paste',()=>setTimeout(()=>{cleanPrefix();clean()},0));
    input.addEventListener('input',clean);
    input.addEventListener('paste',()=>setTimeout(clean,0));
    input.addEventListener('blur',clean);
    form.addEventListener('submit',e=>{
      cleanPrefix();
      const p=phonePrefixDigits(prefix.value)||'421';
      const d=phoneDigits(input.value,p);
      const valid=p==='421'?d.length===9:(d.length>=6&&p.length+d.length<=15);
      if(!valid){
        input.setCustomValidity(p==='421'?'Zadajte 9 číslic telefónneho čísla.':'Skontrolujte dĺžku telefónneho čísla.');
        input.reportValidity();
        e.preventDefault();e.stopImmediatePropagation();return;
      }
      input.setCustomValidity('');
      input.value='+'+p+d;
      queueMicrotask(()=>{input.value=phoneDisplay(d)});
    },true);
    cleanPrefix();clean();
  }

  function enforceLegalOrder(){
    const privacy=document.getElementById('privacyInfoModal');
    const terms=document.getElementById('schoolTermsModal');
    if(!privacy||!terms)return;
    if(!privacy.classList.contains('hidden')&&!terms.classList.contains('hidden')){
      terms.classList.add('hidden');
    }
  }
  function watchLegalOrder(){
    const privacy=document.getElementById('privacyInfoModal');
    const terms=document.getElementById('schoolTermsModal');
    if(!privacy||!terms){setTimeout(watchLegalOrder,100);return}
    const obs=new MutationObserver(enforceLegalOrder);
    obs.observe(privacy,{attributes:true,attributeFilter:['class']});
    obs.observe(terms,{attributes:true,attributeFilter:['class']});
    document.addEventListener('click',e=>{
      if(e.target.closest('#privacyInfoBtn')||e.target.closest('#privacyInfoOk'))setTimeout(enforceLegalOrder,0);
    },true);
    enforceLegalOrder();
  }

  const start=()=>{mountSignupPhone();watchLegalOrder()};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

/* v101: all customer shell images are static assets; no Edge Function is used for branding. */
(function portalHomeIconV101(){
  const mount=()=>{
    document.querySelectorAll('img[src*="/chvostikovo-logo"],img[src*="/chvostikovo-brand-logo"]').forEach(img=>{img.src='/icon-192.png'});
    let apple=document.querySelector('link[rel="apple-touch-icon"]');
    if(!apple){apple=document.createElement('link');apple.rel='apple-touch-icon';document.head.appendChild(apple)}
    apple.href='/apple-touch-icon.png';apple.setAttribute('sizes','180x180');
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

/* v79: press-and-hold password eye on all auth password fields */
(function authPasswordVisibilityV79(){
  if(window.__chvostikovoAuthPasswordVisibilityV79)return;
  window.__chvostikovoAuthPasswordVisibilityV79=true;
  const eyeSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
  function mountOne(inputId){
    const input=document.getElementById(inputId);
    if(!input)return;
    const eyeId=inputId+'EyeV79';
    if(document.getElementById(eyeId))return;
    if(inputId==='loginPassword')document.getElementById('loginPasswordEye')?.remove();
    let wrap=input.closest('.password-input-shell-v80');
    if(!wrap){
      const shell=document.createElement('div');
      shell.className='password-input-shell-v80 password-field-wrap';
      input.parentNode?.insertBefore(shell,input);
      shell.appendChild(input);
      wrap=shell;
    }else wrap.classList.add('password-field-wrap');
    const eye=document.createElement('button');
    eye.id=eyeId;
    eye.type='button';
    eye.className='password-eye-btn';
    const isSignup=inputId==='signupPassword'||inputId==='signupPasswordAgain';
    eye.setAttribute('aria-label',isSignup?'Zobraziť heslo':'Podržte pre zobrazenie hesla');
    eye.setAttribute('title',isSignup?'Zobraziť heslo':'Podržte pre zobrazenie hesla');
    eye.innerHTML=eyeSvg;
    input.insertAdjacentElement('afterend',eye);
    if(isSignup){
      eye.setAttribute('aria-pressed','false');
      eye.addEventListener('click',()=>{
        const visible=input.type==='password';
        input.type=visible?'text':'password';
        eye.classList.toggle('pressed',visible);
        eye.setAttribute('aria-pressed',visible?'true':'false');
        eye.setAttribute('aria-label',visible?'Skryť heslo':'Zobraziť heslo');
        eye.setAttribute('title',visible?'Skryť heslo':'Zobraziť heslo');
      });
      return;
    }
    const show=()=>{input.type='text';eye.classList.add('pressed')};
    const hide=()=>{input.type='password';eye.classList.remove('pressed')};
    eye.addEventListener('pointerdown',e=>{e.preventDefault();show()});
    ['pointerup','pointercancel','pointerleave'].forEach(type=>eye.addEventListener(type,hide));
    eye.addEventListener('contextmenu',e=>e.preventDefault());
    eye.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();show()}});
    eye.addEventListener('keyup',hide);
    eye.addEventListener('blur',hide);
    window.addEventListener('blur',hide);
  }
  function mount(){['loginPassword','signupPassword','signupPasswordAgain','newPassword','newPasswordAgain'].forEach(mountOne)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

/* preview consolidated: dog profile layout + app chrome */
(function customerDogProfilePreview(){
  if(window.__chvostikovoDogProfilePreview)return;
  window.__chvostikovoDogProfilePreview=true;

  const monthLabel=value=>{try{return new Intl.DateTimeFormat('sk-SK',{month:'long',year:'numeric'}).format(new Date(String(value).slice(0,10)+'T12:00:00'))}catch(_){return String(value||'')}};

  function ensureVisitsModalV99(){
    let modal=$('dogVisitsModalV99');if(modal)return modal;
    document.body.insertAdjacentHTML('beforeend','<div id="dogVisitsModalV99" class="dog-visits-modal-v99 hidden" role="dialog" aria-modal="true" aria-labelledby="dogVisitsTitleV99"><div class="dog-visits-card-v99"><div class="dog-visits-head-v99"><div><small>Chvostíkovo</small><h2 id="dogVisitsTitleV99">Návštevy v škôlke</h2></div><button id="dogVisitsCloseV99" class="dog-visits-close-v99" type="button" aria-label="Zavrieť">×</button></div><div id="dogVisitsBodyV99"></div></div></div>');
    modal=$('dogVisitsModalV99');const close=()=>{modal.classList.add('hidden');document.documentElement.classList.remove('dog-visits-open-v99')};
    $('dogVisitsCloseV99')?.addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close()});return modal;
  }
  function renderVisitStats(){
    const dog=selectedDog();if(!dog)return null;const modal=ensureVisitsModalV99(),body=$('dogVisitsBodyV99'),grouped=new Map(),visitCount=totalVisits(dog);
    (state.data?.monthly_totals||[]).filter(m=>Number(m.dog_id)===Number(dog.id)).forEach(m=>{const key=String(m.month||'').slice(0,7);if(key)grouped.set(key,(grouped.get(key)||0)+Number(m.visits||0))});
    const months=[...grouped.entries()].sort((a,b)=>b[0].localeCompare(a[0]));
    body.innerHTML='<div class="dog-visits-total-v99"><span>Návštevy celkovo</span><strong>'+visitCount+'</strong></div><div class="dog-visits-month-title-v99">Mesačné návštevy</div><div class="dog-visits-months-v99">'+(months.length?months.map(([month,count])=>'<div class="v23-month-row"><span>'+esc(monthLabel(month+'-01'))+'</span><strong>'+count+' '+(count===1?'návšteva':count>1&&count<5?'návštevy':'návštev')+'</strong></div>').join(''):'<div class="hint v23-empty-months">Mesačné štatistiky zatiaľ nie sú k dispozícii.</div>')+'</div>';return modal;
  }
  window.openDogVisitsV99=()=>{const modal=renderVisitStats();if(!modal)return;modal.classList.remove('hidden');document.documentElement.classList.add('dog-visits-open-v99')};
  function apply(){
    const tab=$('dogTab'),dog=selectedDog();if(!tab||!dog)return;const head=tab.querySelector(':scope>.section-head');if(head)head.classList.add('dog-section-head-hidden-v99');
    $('dogProfileSettings')?.classList.add('v23-hidden-source');$('dogStats')?.classList.add('v23-hidden-source');
    const oldLayout=$('dogProfileLayoutV23');if(oldLayout)oldLayout.innerHTML='';
    renderVisitStats();
    // The contact form lives in its dedicated Menu modal.
  }

  const calendarSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"></rect><path d="M7 3v4M17 3v4M3 10h18"></path></svg>';
  const messageSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-5 3v-3H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"></path><path d="M7.5 10h9M7.5 13.5h6"></path></svg>';
  const gearSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>';

  function dogAvatarMarkup(dog,cls){
    const sex=dog?.sex==='male'?' dog-male-v100':dog?.sex==='female'?' dog-female-v100':' dog-neutral-v100';
    if(dog?.photo_url)return '<span class="'+cls+sex+'"><img src="'+esc(dog.photo_url)+'" alt=""></span>';
    return '<span class="'+cls+' fallback'+sex+'">🐾</span>';
  }

  function applyNav(){
    const booking=$('navBooking'),menu=$('navDog');
    if(!booking||!menu)return;
    booking.innerHTML='<span class="nav-icon-v36"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/></svg></span><span>Prehľad</span>';
    menu.innerHTML='<span class="nav-icon-v36">'+gearSvg+'</span><span>Menu</span>';
    booking.classList.add('nav-item-v36');menu.classList.add('nav-item-v36');
  }

  function applyHero(){
    const hero=$('bookingDogProfile'),dog=selectedDog();
    if(!hero||!dog)return;
    hero.classList.remove('dog-female-v100','dog-male-v100','dog-neutral-v100');
    hero.classList.add(dogSexClassV100(dog));
    const avatar=$('bookingDogAvatar');
    updateDogPhotoV260(avatar,dog,dog.name||'Fotka psíka');
    $('bookingDogName').textContent=dog.name||'Môj psík';
    const level=dogVaccineStatusV477(dog),complete=level!=='expired',nearExpiry=level==='warning';
    const vaccination=$('bookingVaccinationStatus');
    vaccination.className='dog-overview-status '+(!complete?'invalid':nearExpiry?'warning':'valid');
    const vaccinationLabel=!complete?'Očkovania nie sú platné':nearExpiry?'Končí platnosť očkovania':'Platné očkovania';
    vaccination.replaceChildren(vaccineStatusIconV477(!complete?'expired':nearExpiry?'warning':'valid'));
    const vaccinationText=document.createElement('span');vaccinationText.textContent=vaccinationLabel;vaccination.append(vaccinationText);
    $('bookingVisitCount').querySelector('.overview-label').textContent='Návštevy v škôlke: '+totalVisits(dog);
  }

  function ensureSettings(){
    const tab=$('dogTab');if(!tab)return;
    $('dogSettingsBtnV36')?.remove();
    if(!$('dogSettingsModalV36')){
      document.body.insertAdjacentHTML('beforeend','<div id="dogSettingsModalV36" class="settings-modal-v36 hidden" role="dialog" aria-modal="true" aria-labelledby="dogSettingsTitleV36"><div class="settings-card-v36"><div class="settings-head-v36"><div><small>Chvostíkovo</small><h2 id="dogSettingsTitleV36">Nastavenia</h2><p>Účet, upozornenia a súhlasy</p></div><button id="dogSettingsCloseV36" class="settings-close-v36" type="button" aria-label="Zavrieť">×</button></div><div id="dogSettingsContentV36" class="settings-content-v36"></div></div></div>');
      $('dogSettingsCloseV36').addEventListener('click',closeSettings);
      $('dogSettingsModalV36').addEventListener('click',e=>{if(e.target===$('dogSettingsModalV36'))closeSettings()});
    }
  }

  function relocateSettings(){
    ensureSettings();
    const content=$('dogSettingsContentV36'),tab=$('dogTab');if(!content||!tab)return;
    const logout=$('logoutBtn');
    // Contact details are presented separately from settings.
    if(logout){logout.classList.remove('hidden','icon-btn');logout.classList.add('btn','secondary','full');if(logout.textContent!=='Odhlásiť sa')logout.textContent='Odhlásiť sa';logout.style.marginTop='14px';if(content.lastElementChild!==logout)content.appendChild(logout)}
  }

  function openSettings(){
    relocateSettings();
    if(typeof window.prepareCustomerSettingsV102==='function')window.prepareCustomerSettingsV102();
    const modal=$('dogSettingsModalV36');
    modal.dataset.section='notifications';
    $('dogSettingsTitleV36').textContent='Upozornenia';
    const settingsIntro=modal.querySelector('.settings-head-v36 p');
    if(settingsIntro)settingsIntro.textContent='Rezervácie, správy a oznamy z Chvostíkova.';
    $('dogSettingsModalV36')?.classList.remove('hidden');
    document.documentElement.classList.add('settings-open-v36');
  }
  window.openCustomerSettingsV102=openSettings;
  function closeSettings(){$('dogSettingsModalV36')?.classList.add('hidden');document.documentElement.classList.remove('settings-open-v36')}

  function applyAll(){applyNav();applyHero();ensureSettings();setTimeout(relocateSettings,0)}
  addCustomerHook('afterRenderDog',applyHero);

  addCustomerHook('afterRenderPassSummary',()=>{setTimeout(()=>{applyHero();applyNav()},0)});
  addCustomerHook('afterRenderDog',()=>{requestAnimationFrame(()=>{apply();applyAll()})});

  const start=()=>{
    apply();
    applyAll();
    const tab=$('dogTab');
    if(tab)new MutationObserver(()=>{clearTimeout(window.__v36SettingsMoveTimer);window.__v36SettingsMoveTimer=setTimeout(relocateSettings,25)}).observe(tab,{childList:true,subtree:true});
    document.addEventListener('click',e=>{if(e.target?.closest('#navBooking')||e.target?.closest('#navDog')||e.target?.closest('#navMessages'))setTimeout(()=>{applyNav();applyHero()},0)});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,120),{once:true});else setTimeout(start,120);
})();

/* Booking tile: direct opening without an explanatory popover. */
(function customerBookingFabV222(){
  function openFromFab(){
    if(!state.session||!selectedDog()){toast('Najprv musí byť váš psík priradený k účtu.');return}
    if(state.activeTab!=='booking')switchTab('booking');
    if(typeof window.openBookingPickerV37==='function')window.openBookingPickerV37();
    else toast('Rezervácie ešte nie sú pripravené. Skúste to znova.');
  }
  function init(){
    const button=document.getElementById('navBookAddV220');if(!button||button.dataset.boundV222==='1')return;
    button.dataset.boundV222='1';button.addEventListener('click',openFromFab);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* v37: direct settings notification + compact multi-day booking flow */
(function customerBookingAndSettingsV37(){
  if(window.__chvostikovoCustomerBookingAndSettingsV37)return;
  window.__chvostikovoCustomerBookingAndSettingsV37=true;

  let selectedDatesV37=new Set();
  let bellinDraftRenewalDog=0;
  function removePickerDraftDay(date){
    selectedDatesV37.delete(date);
    selectedTaxiByDateV91.delete(date);
    if(bellinBookingPreview())for(const key of pairTaxiV254.keys())if(key.startsWith(date+'|'))pairTaxiV254.delete(key);
    if(expandedTaxiDateV201===date)expandedTaxiDateV201=null;
    if(!selectedDatesV37.size)bellinDraftRenewalDog=0;
  }
  let selectedTaxiByDateV91=new Map();
  let pairBookingV254=false;
  const pairTaxiV254=new Map();
  function pickerDogsV254(){return pairBookingV254?(state.data?.dogs||[]).slice(0,2):[selectedDog()].filter(Boolean)}
  function pickerTaxiV254(date,dogId){return pairBookingV254?pairTaxiV254.get(date+'|'+dogId)||'none':selectedTaxiByDateV91.get(date)||'none'}
  function taxiChoicesV254(date,previewDog=null){return (previewDog?[previewDog]:pickerDogsV254()).map(d=>'<div class="booking-taxi-dog-v254">'+(!previewDog&&pairBookingV254?'<strong>'+esc(d.name)+'</strong>':'')+'<div class="booking-taxi-inline-choices-v201">'+[['pickup','Vyzdvihnutie','5 €'],['pickup_dropoff','Vyzdvihnutie aj dovoz','10 €'],['dropoff','Dovoz domov','5 €']].map(([id,label,price])=>'<button type="button" class="'+(!previewDog&&pickerTaxiV254(date,d.id)===id?'active':'')+'" data-taxi-mode="'+id+'" data-taxi-date="'+date+'" data-taxi-dog="'+d.id+'">'+ (id==='pickup_dropoff'?'Tam aj späť':id==='pickup'?'Vyzdvihnutie':'Dovoz domov')+' · '+price+'</button>').join('')+'</div></div>').join('')}
  const compactPickerV459=()=>!!window.customerOverviewPilotEnabledV457?.()&&!window.customerBellaPilotEnabledV453?.();
  const bellinBookingPreview=()=>window.customerBellinBookingPreview?.()===true;
  function compactTaxiMarkupV459(date,expandedDate){
    return pickerDogsV254().map(d=>{
      const mode=pickerTaxiV254(date,d.id),open=expandedDate===date,active=mode!=='none';
      const attrs=' data-taxi-date="'+date+'" data-taxi-dog="'+Number(d.id)+'"';
      const choice=(id,label)=>'<button type="button" data-taxi-mode="'+id+'"'+attrs+' aria-pressed="'+(mode===id)+'">'+label+'</button>';

      return '<div class="taxi-dog-v459">'+(pairBookingV254?'<strong>'+esc(d.name)+'</strong>':'')+'<div class="taxi-grid-v459 taxi-switch-v479" role="group" aria-label="Odvoz"><button type="button" data-taxi-none="true" aria-label="Bez odvozu"'+attrs+' aria-pressed="'+(!active&&!open)+'"><span>Bez odvozu</span></button><button type="button" data-taxi-toggle="'+date+'" aria-label="S odvozom"'+attrs+' aria-expanded="'+open+'" aria-pressed="'+(active||open)+'"><span>S odvozom</span></button></div>'+(open?'<div class="taxi-grid-v459 taxi-directions-v459">'+choice('pickup','Do škôlky')+choice('pickup_dropoff','Do/zo škôlky')+choice('dropoff','Zo škôlky')+'</div>':'')+'</div>';
    }).join('');
  }
  // Read-only estimate, never a booking or a debit. Uncertain assignments omit the ordinal.
  function selectedPassBadgesV462(dates,bellin=false){
    const dogs=pickerDogsV254(),passes=state.data?.passes||[],reservations=state.data?.reservations||[],existing=futureItems(),result=new Map(),groups=new Map();
    const eligible=(dogId,date)=>passes.filter(p=>p.status==='active'&&passAllowsDogV244(p,dogId)&&Number.isSafeInteger(Number(p.total_entries))&&Number(p.total_entries)>Number(p.used_entries)&&(!p.valid_from||p.valid_from<=date)&&(!p.valid_until||p.valid_until>=date)&&(p.no_expiry||p.valid_until||Number(p.used_entries)===0));
    for(const date of dates)for(const dog of dogs){
      const matches=eligible(dog.id,date);if(matches.length!==1)continue;
      const p=matches[0],id=Number(p.id);if(!Number.isSafeInteger(id)||id<=0)continue;
      if(!groups.has(id))groups.set(id,{p,selected:[]});
      groups.get(id).selected.push({date,dogId:Number(dog.id),dog,selected:true});
    }
    for(const {p,selected} of groups.values()){
      const id=Number(p.id),total=Number(p.total_entries),used=Number(p.used_entries);
      if(!Number.isSafeInteger(used)||used<0)continue;
      const last=selected.at(-1)?.date,timeline=[...selected];
      for(const row of existing){
        const date=String(row.reservation_date),dogId=Number(row.dog_id);
        if(date>last||!passAllowsDogV244(p,dogId)||p.valid_until&&date>p.valid_until||p.valid_from&&date<p.valid_from)continue;
        const reservation=reservations.find(r=>Number(r.id)===Number(row.reservation_id));
        const pid=Number(row.projected_pass_id||row.pass_id||reservation?.pass_id)||0;
        const n=Number(reservation?.planned_entry_number||reservation?.actual_entry_number||row.projected_entry_number||row.planned_entry_number)||0,t=Number(reservation?.planned_pass_total||reservation?.actual_pass_total||row.projected_pass_total||row.planned_pass_total)||0;
        if(pid&&pid!==id||row.planned_pass_request_id&&!pid)continue;
        const matches=eligible(dogId,date);
        const known=pid===id||(!pid&&n>0&&t===total&&matches.length===1&&matches[0]===p&&!passes.some(other=>other!==p&&other.status==='queued'&&passAllowsDogV244(other,dogId)&&Number(other.total_entries)===total));
        if(!known&&(reservation?.entry_type==='free'||reservation?.entry_type==='single'||row.entry_type==='free'||row.entry_type==='single')&&!n)continue;
        timeline.push({date,dogId,n,known,selected:false});
      }
      timeline.sort((a,b)=>a.date.localeCompare(b.date)||a.dogId-b.dogId||Number(a.selected)-Number(b.selected));
      let number=used,uncertain=false;
      const first=timeline[0]?.date;
      let estimatedUntil='';
      if(!p.no_expiry&&!p.valid_until&&first)estimatedUntil=passProjectedExpiryV628(passFiveWeeksV628(p.total_entries,p.purchased_on)?p.valid_from||first:first,p.total_entries,p.purchased_on);
      for(const item of timeline){
        if(!item.selected){if(!item.known)uncertain=true;else number=Math.max(number+1,item.n);continue;}
        if(estimatedUntil&&item.date>estimatedUntil||number>=total){
          if(bellin&&bellinDraftPassForDay(item.dog,item.date,id).single){
            if(!result.has(item.date))result.set(item.date,[]);
            result.get(item.date).push({dogId:item.dogId,single:true});
          }
          continue;
        }
        const ordinal=uncertain?'':`${++number} z ${total}`;
        if(bellin){
          // Do not surface uncertain or expired coverage. Ordinals come from
          // this existing read-only allocation; they never consume an entry.
          if(!ordinal)continue;
          if(!result.has(item.date))result.set(item.date,[]);
          result.get(item.date).push({passId:id,shared:!!p.is_shared,number,total,name:item.dog.name});
          continue;
        }
        const label=ordinal?'Vstup '+ordinal:'Plánované čerpanie';
        const text=(dogs.length>1?esc(item.dog.name)+' · ':'')+esc(label);
        if(!result.has(item.date))result.set(item.date,[]);
        result.get(item.date).push('<span class="selected-pass-badge-v462'+(ordinal?'':' selected-pass-uncertain-v499')+'"'+(ordinal&&dogs.length===1?' aria-label="Vstup '+esc(ordinal)+'"':'')+' title="Predbežný plán. Skutočné čerpanie potvrdí škôlka.">'+text+'</span>');
      }
    }
    return result;
  }
  function selectedDayShortV499(date){
    const [,month,day]=date.split('-');
    const weekday=['Ne','Po','Ut','St','Št','Pi','So'][new Date(date+'T12:00:00Z').getUTCDay()];
    return weekday+'. '+Number(day)+'. '+Number(month)+'.';
  }
  function bellaSelectedDaysMarkup(dates,expandedDate){
    const tr=(sk,en)=>document.documentElement.lang==='en'?en:sk;
    const dogs=pickerDogsV254(),badges=selectedPassBadgesV462([...dates].sort(),true);
    const passLabel=tr('Vstup','Entry'),bookHint=tr('Predbežný plán. Skutočné čerpanie potvrdí škôlka.','Estimated entry. Final use is confirmed by daycare.');
    return dates.map(date=>{
      const positions=badges.get(date)||[],entries=positions.filter(entry=>!entry.single);
      const open=expandedDate===date,active=dogs.some(d=>pickerTaxiV254(date,d.id)!=='none');
      const [first,second]=entries,shared=first?.shared&&second?.shared&&first.passId===second.passId;
      const label=shared?passLabel+' '+first.number+tr(' a ',' & ')+second.number+tr(' z ',' of ')+first.total:'';
      const markup=shared?esc(label):entries.map(entry=>{
        const text=entry.number+tr(' z ',' of ')+entry.total;
        return '<span title="'+esc(dogs.length>1?entry.name+' · '+passLabel+' '+text:bookHint)+'">'+esc(dogs.length>1?text:passLabel+' '+text)+'</span>';
      }).join('');
      const uncovered=dogs.filter(dog=>positions.some(entry=>entry.single&&entry.dogId===Number(dog.id))||bellinDraftPassForDay(dog,date).single);
      const singleLabel=tr('Jednorazový vstup','Single visit');
      const single=uncovered.length===dogs.length?'<span>'+singleLabel+'</span>':uncovered.map(dog=>'<span>'+esc(dog.name+' · '+singleLabel)+'</span>').join('');
      const taxi=active?tr('Upraviť odvoz','Edit transport'):tr('Pridať odvoz','Add transport');
      const [,m,d]=date.split('-');
      const day=document.documentElement.lang==='en'?new Intl.DateTimeFormat('en-GB',{weekday:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))+' '+Number(d)+'/'+Number(m):selectedDayShortV499(date);
      const fullDate=new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':'sk-SK',{dateStyle:'full',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
      return '<div class="design-selected-day selected-day-v459 bella-selected-compact"><time datetime="'+date+'" title="'+esc(fullDate)+'">'+esc(day)+'</time>'
        +(markup||single?'<div class="bella-selected-pass" title="'+esc(bookHint)+'">'+markup+single+'</div>':'')
        +'<button type="button" class="bella-taxi-trigger" data-taxi-toggle="'+date+'" data-bella-date-taxi aria-expanded="'+open+'" aria-pressed="'+(active||open)+'" '+(submittingV37?'disabled':'')+'><span aria-hidden="true">+</span> '+taxi+'</button>'
        +'<button type="button" class="bellin-remove-day" data-bella-remove-day="'+date+'" aria-label="'+esc(tr('Odstrániť vybratý deň: ','Remove selected day: ')+fullDate)+'" '+(submittingV37?'disabled':'')+'>×</button>'
        +(open?'<div class="bella-selected-directions taxi-directions-v459" role="group" aria-label="'+tr('Smer odvozu','Transport direction')+'">'+dogs.map(dog=>{
          const mode=pickerTaxiV254(date,dog.id);
          const attrs=' data-taxi-date="'+date+'" data-taxi-dog="'+Number(dog.id)+'"';
          const option=(id,optionLabel)=>'<button type="button" data-taxi-mode="'+id+'"'+attrs+' aria-pressed="'+(mode===id)+'">'+optionLabel+'</button>';
          return '<div class="taxi-dog-v459">'+(dogs.length>1?'<strong>'+esc(dog.name)+'</strong>':'')+'<div class="taxi-grid-v459">'+option('pickup',tr('Do škôlky','To daycare'))+option('pickup_dropoff',tr('Do/zo škôlky','Round trip'))+option('dropoff',tr('Zo škôlky','From daycare'))+'</div></div>';
        }).join('')+'</div>':'')+'</div>';
    }).join('');
  }
  function selectedDaysMarkupV360(dates,expandedDate,previewDog=null){
    if(!previewDog&&bellinBookingPreview())return bellaSelectedDaysMarkup(dates,expandedDate);
    if(!previewDog&&compactPickerV459()){
    const badges=selectedPassBadgesV462(dates);
    return dates.map(date=>'<div class="design-selected-day selected-day-v459'+(pairBookingV254?'':' selected-day-single-v499')+'"><div class="selected-day-head-v462"><strong><time class="selected-day-date-v499" datetime="'+esc(date)+'" title="'+esc(skDay(date)+' '+skDate(date))+'">'+esc(selectedDayShortV499(date))+'</time></strong>'+(badges.has(date)?'<div class="selected-pass-labels-v462">'+badges.get(date).join('')+'</div>':'')+'</div>'+compactTaxiMarkupV459(date,expandedDate)+'</div>').join('');
  }return dates.map(date=>`<div class="design-selected-day"><strong>${esc(skDay(date))} ${esc(skDate(date))}</strong><button type="button" class="design-taxi-disclosure" data-taxi-toggle="${date}" aria-expanded="${expandedDate===date}"><span>Potrebujete odvoz? 🚕${(!previewDog&&pickerDogsV254().some(d=>pickerTaxiV254(date,d.id)!=='none'))?' · Vybrané':''}</span><span aria-hidden="true">${expandedDate===date?'⌃':'⌄'}</span></button>${expandedDate===date?`<div class="booking-taxi-inline-v201 calendar-taxi-popover-v438" role="group" aria-label="Taxi">${taxiChoicesV254(date,previewDog)}</div>`:''}</div>`).join('')}
  function sharedItemsV260(dates=[...selectedDatesV37].sort()){
    return dates.flatMap(date=>pickerDogsV254().map(d=>({dog_id:Number(d.id),date,taxi_mode:pickerTaxiV254(date,d.id),billing_choice:'auto'})));
  }
  /* v281: the server quote is an internal consistency guard, never a second confirmation step. */
  function postBookingChoicesV281(quote){
    const byDog=new Map(),pilot=window.customerBellinBookingPreview?.()===true;
    /* A shared pass may have one entry left for two dogs. The other dog is then
       quoted as single: offer a new pass only to that dog, not twice. */
    const dogs=pickerDogsV254();
    const lastSharedCoveredBySingle=new Set(),sharedRenewalBySingle=new Map();
    if(dogs.length===2){
      for(const q of quote||[]){
        if(q.mode!=='pass'||Number(q.total)<=0||Number(q.entry_number)!==Number(q.total)||!q.pass_id)continue;
        const shared=(state.data?.passes||[]).some(p=>Number(p.id)===Number(q.pass_id)&&p.is_shared&&dogs.every(d=>passAllowsDogV244(p,d.id)));
        const otherSingle=(quote||[]).find(x=>x.mode==='single'&&String(x.date)===String(q.date)&&Number(x.dog_id)!==Number(q.dog_id)&&dogs.some(d=>Number(d.id)===Number(x.dog_id)));
        if(shared&&otherSingle){
          lastSharedCoveredBySingle.add(Number(q.dog_id)+'|'+String(q.date));
          sharedRenewalBySingle.set(Number(otherSingle.dog_id)+'|'+String(q.date),{sharedDogIds:dogs.map(d=>Number(d.id)),lastDogId:Number(q.dog_id)});
        }
      }
    }
    for(const q of quote||[]){
      const id=Number(q.dog_id),total=Number(q.total)||0,number=Number(q.entry_number)||0;
      const reason=q.mode==='pass'&&total>0&&number===total?'last':q.mode==='single'?'single':null;
      if(!reason||!Number.isSafeInteger(id)||id<=0)continue;
      // A committed quote's final planned entry is an invitation to renew, not consumption.
      const final=pilot&&reason==='last'?bellinProjectedFinalV628(id,String(q.date),Number(q.pass_id)||0,total):null;
      if(pilot&&reason==='last'&&!final)continue;
      if(reason==='last'&&lastSharedCoveredBySingle.has(id+'|'+String(q.date)))continue;
      if(renewalAlreadyPreparedV299(id,reason==='last'?Number(q.pass_id)||0:0))continue;
      const shared=reason==='single'?sharedRenewalBySingle.get(id+'|'+String(q.date)):null;
      const ended=pilot&&reason==='single'&&!shared?bellinEndedPassRenewalV628(id):null;
      if(pilot&&reason==='single'&&!shared&&!ended)continue;
      if(shared&&(state.data?.pass_requests||[]).some(p=>p.status==='pending'&&shared.sharedDogIds.some(dogId=>passAllowsDogV244(p,dogId))))continue;
      const existing=byDog.get(id);
      if(!existing||pilot&&!existing.sharedDogIds&&String(q.date)<existing.date||reason==='last'&&existing.reason!=='last'||shared&&!existing.sharedDogIds)byDog.set(id,{dogId:id,date:String(q.date),reason,total:reason==='last'&&Number(q.total)===20?20:legacyPassRenewalTotalV299(id),passId:Number(q.pass_id)||0,...shared,...(ended?{passId:ended.passId,total:ended.total,endedKind:ended.kind}:{}),...(final?{...final,confirmedFinal:true}:{})});
    }
    return [...byDog.values()].sort((a,b)=>a.reason===b.reason?a.dogId-b.dogId:a.reason==='last'?-1:1);
  }
  async function submitSharedV260(dates){
    const items=sharedItemsV260(dates),payload=JSON.stringify(items),key='chvo-shared-submit-v260';let saved;
    for(const d of pickerDogsV254())if(dates.some(day=>!customerVaccinationsBookingEligibleV470(d,day))){pickerErrorV95('Pred rezerváciou doplňte povinné očkovania pre '+d.name+'.');return}
    try{saved=JSON.parse(sessionStorage.getItem(key)||'null')}catch(_){}
    if(!saved||saved.user!==state.session.user.id||saved.payload!==payload)saved={user:state.session.user.id,payload,operation:crypto.randomUUID(),quote:null};
    const persist=()=>{try{sessionStorage.setItem(key,JSON.stringify(saved))}catch(_){}};
    submittingV37=true;pickerErrorV95('');renderPickerV37();
    try{
      if(!saved.quote){
        const preview=await api({action:'shared_booking_v257',items});
        saved.quote=preview?.data?.quote;
        if(!Array.isArray(saved.quote)||saved.quote.length!==items.length)throw Error('Rozdelenie vstupov sa nepodarilo overiť.');
        persist();
      }
      /* Commit atomically on the FIRST click; preserve the same UUID across explicit retries. */
      const response=await api({action:'shared_booking_v257',items,operation_id:saved.operation,expected:saved.quote});
      const rows=response?.data?.bookings||[];
      if(!response?.data?.committed||rows.length!==items.length)throw Error('Výsledok rezervácie nie je úplný. Skúste znova.');
      for(const row of rows)applyLocalBooking({data:row},{...row,can_manage:true},true);
      renderUpcoming();renderDays();renderMessages();renderPassSummary();
      const intents=postBookingChoicesV281(response?.data?.quote||saved.quote).filter(item=>!bellinBookingPreview()||item.reason!=='single'||item.dogId!==bellinDraftRenewalDog);
      sessionStorage.removeItem(key);
      queueCustomerSync('bookings',80);if(!await finishBookingV474())return;
      if(intents.length)setTimeout(()=>window.showPostBookingPassChoicesV281?.(intents),170);
    }catch(error){
      if(/zmenili/.test(error.message)){sessionStorage.removeItem(key);saved.quote=null}
      pickerErrorV95(error.message||'Rezervácia sa nepodarila. Skúste znova.');queueCustomerSync('bookings',0);
    }finally{submittingV37=false;if(!$('bookingPickerV37')?.classList.contains('hidden'))renderPickerV37()}
  }
  async function submitPairV254(dates){
    const dogs=pickerDogsV254();
    for(const d of dogs)if(dates.some(day=>!customerVaccinationsBookingEligibleV470(d,day))){pickerErrorV95('Pred rezerváciou doplňte povinné očkovania pre '+d.name+'.');return}
    const payload={dog_ids:dogs.map(d=>Number(d.id)),bookings:dates.map(date=>({date,taxi_by_dog:Object.fromEntries(dogs.map(d=>[String(d.id),pickerTaxiV254(date,d.id)]))}))};
    const fingerprint=JSON.stringify(payload),storageKey='chvo-pair-submit-v254';let saved;
    try{saved=JSON.parse(sessionStorage.getItem(storageKey)||'null')}catch(_){}
    if(!saved||saved.user!==state.session.user.id||saved.payload!==fingerprint)saved={user:state.session.user.id,payload:fingerprint,key:crypto.randomUUID()};
    try{sessionStorage.setItem(storageKey,JSON.stringify(saved))}catch(_){}
    submittingV37=true;pickerErrorV95('');renderPickerV37();
    try{
      const response=await api({action:'request_dogs_bookings',...payload,request_key:saved.key});
      const rows=response?.data?.bookings||[];
      if(rows.length!==dates.length*dogs.length)throw Error('Výsledok rezervácie nie je úplný. Obnovte prehľad a skúste znova.');
      for(const row of rows)applyLocalBooking({data:row},row,true);
      renderUpcoming();renderDays();renderMessages();renderPassSummary();
      queueCustomerSync('bookings',80);await finishBookingV474();
    }catch(error){pickerErrorV95(error.message||'Rezervácia oboch psíkov sa nepodarila. Skúste znova.');queueCustomerSync('bookings',0)}
    finally{submittingV37=false;if(!$('bookingPickerV37')?.classList.contains('hidden'))renderPickerV37()}
  }

  let submittingV37=false,bookingSuccessShowingV474=false;
  let checkingRenewalV157=false;
  let renewalCheckedDogV157=null;
  let pickerEpochV157=0;
  let pendingPassRenewalV95=null;

  /* v199 – pattern from authenticated bootstrap records, without new requests. */
  let smartDaysDismissedV199=false;
  function smartShiftV199(iso,days){
    const d=new Date(String(iso||'')+'T12:00:00Z');
    if(!Number.isFinite(d.getTime()))return '';
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function smartMondayV199(iso){
    const d=new Date(String(iso||'')+'T12:00:00Z');
    if(!Number.isFinite(d.getTime()))return '';
    const weekday=d.getUTCDay();
    return smartShiftV199(iso,-(weekday===0?6:weekday-1));
  }
  function smartProposalV199(dog,days){
    if(!dog||!Array.isArray(days))return null;
    const history=[
      ...(state.data?.requests||[]).filter(r=>['approved','pending'].includes(r.status)),
      ...(state.data?.booking_history||[]).filter(r=>['booked','attended'].includes(r.status))
    ].filter(r=>Number(r.dog_id)===Number(dog.id)&&typeof r.reservation_date==='string'&&r.reservation_date.length===10);
    if(!history.length)return null;
    const today=bratislavaClockV95().date;
    const eligible=days.filter(d=>typeof d.date==='string'&&d.date.length===10&&d.date>today
      &&d.bookings_open!==false&&Number(d.available)>0
      &&!bookingFor(dog.id,d.date)&&!bookingDeadlineClosedV95(d.date,dog));
    // Previous calendar week first; current week only if the previous has no bookings.
    const currentMonday=smartMondayV199(today),previousMonday=smartShiftV199(currentMonday,-7);
    const previous=history.filter(r=>smartMondayV199(r.reservation_date)===previousMonday);
    const matching=previous.length?previous:history.filter(r=>smartMondayV199(r.reservation_date)===currentMonday);
    if(!matching.length)return null;
    const sourceWeek=previous.length?'previous':'current';
    const weekdays=new Set(matching.map(r=>new Date(r.reservation_date+'T12:00:00Z').getUTCDay()));
    const weeks=[...new Set(eligible.map(d=>smartMondayV199(d.date)).filter(Boolean))].sort();
    for(const monday of weeks){
      // If a week has existing bookings, let the customer add days manually.
      const hasActiveBooking=(state.data?.requests||[]).some(r=>Number(r.dog_id)===Number(dog.id)
        &&['pending','approved'].includes(r.status)&&smartMondayV199(r.reservation_date)===monday)
        ||(state.data?.reservations||[]).some(r=>Number(r.dog_id)===Number(dog.id)
        &&['booked','attended'].includes(r.status)&&smartMondayV199(r.reservation_date)===monday);
      if(hasActiveBooking)return null;
      const target=eligible.filter(d=>smartMondayV199(d.date)===monday);
      const dates=target.filter(d=>weekdays.has(new Date(d.date+'T12:00:00Z').getUTCDay())).map(d=>d.date);
      if(dates.length)return {dates,sourceWeek};
    }
    return null;
  }
  // Compact calendar prefill: only the immediate next week and only real availability.
  // For a pair, use the common historical days; never silently reserve the union.
  function compactBookingProposalV437(dogs,days){
    const from=smartShiftV199(smartMondayV199(bratislavaClockV95().date),7),to=smartShiftV199(from,6);
    const candidates=days.filter(d=>d.date>=from&&d.date<=to&&Number(d.available)>=dogs.length&&dogs.every(dog=>customerVaccinationsBookingEligibleV470(dog,d.date)));
    if(!dogs.length||dogs.length>2)return null;
    const proposals=dogs.map(dog=>smartProposalV199(dog,candidates));
    if(proposals.some(p=>!p)||proposals.some(p=>p.sourceWeek!==proposals[0].sourceWeek))return null;
    const dates=proposals[0].dates.filter(date=>proposals.every(p=>p.dates.includes(date)));
    return dates.length?{dates,sourceWeek:proposals[0].sourceWeek}:null;
  }
  let compactSeedV437=null;
  // Month unlock follows the second displayed calendar row, owned by its Wednesday.
  // Thursday 20:00 Bratislava time is a display boundary, never a server write rule.
  function calendarMonthEndV438(today,clock=bratislavaClockV95()){
    const [y,m]=today.split('-').map(Number);
    const first=new Date(Date.UTC(y,m-1,1,12));
    first.setUTCDate(first.getUTCDate()+(3-first.getUTCDay()+7)%7); // first Wednesday in month
    const unlock=smartShiftV199(smartMondayV199(first.toISOString().slice(0,10)),10);
    const open=today>unlock||(today===unlock&&clock.minutes>=1200);
    return new Date(Date.UTC(y,m+(open?1:0),0,12)).toISOString().slice(0,10);
  }
  function calendarRowsV438(days,today,splitMonths=false){
    const current=smartMondayV199(today),next=smartShiftV199(current,7),groups=new Map();
    for(const day of days){
      const monday=smartMondayV199(day.date),month=day.date.slice(0,7),key=splitMonths?month+'|'+monday:monday;
      if(!groups.has(key))groups.set(key,{month:day.date.slice(0,7),monday,weekEnd:smartShiftV199(monday,6),kind:monday===current?'current':monday===next?'next':'later',days:[]});
      const row=groups.get(key);row.days.push(day);
      // A crossing row belongs to the month of its majority weekday (Wednesday).
      // Thus 30.11.–4.12. is December, and 28.12.–1.1. stays December.
      const middle=smartShiftV199(monday,2).slice(0,7);
      if(!splitMonths)row.month=row.days.some(d=>d.date.slice(0,7)===middle)?middle:month;
    }
    const seen=new Set();return [...groups.values()].map(row=>{const first=!seen.has(row.kind);seen.add(row.kind);return {...row,firstForKind:first};});
  }
  function calendarMonthNameV438(month){
    const name=new Intl.DateTimeFormat('sk-SK',{month:'long'}).format(new Date(month+'-01T12:00:00Z'));
    return name.charAt(0).toUpperCase()+name.slice(1)+' '+month.slice(0,4);
  }
  function calendarWeekLettersV438(){
    return '<div class="calendar-weekletters-v438" aria-hidden="true">'+['Po','Ut','St','Št','Pi'].map((s,i)=>'<span data-weekday-index="'+i+'">'+s+'</span>').join('')+'</div>';
  }

  // Seasonal read-only opening schedule: never merge preview dates into bookable days.
  function calendarOpeningPreviewV445(today,clock,availability){
    if(today<'2026-11-27'||today>='2027-01-01'||calendarMonthEndV438(today,clock)!=='2026-12-31'||!Array.isArray(availability?.opening_preview))return [];
    const rows=new Map(availability.opening_preview.map(r=>[r.date,r.bookings_open]));
    const out=[];for(let d=new Date('2027-01-01T12:00:00Z');d.getUTCMonth()===0;d.setUTCDate(d.getUTCDate()+1)){
      if(d.getUTCDay()<1||d.getUTCDay()>5)continue;
      const date=d.toISOString().slice(0,10),value=rows.get(date);
      out.push({date,opening:value===false?'closed':value===true?'open':rows.has(date)&&value===null?'usual':'unknown'});
    }
    return out;
  }
  let calendarMonthSelectionV445='';
  function mountCalendarMonthsV445(root,groups,preview){
    root.innerHTML=groups.join('');
    const sections=[];
    let section=null;
    for(const node of [...root.children]){
      if(node.matches('.calendar-month-v438')){
        section=document.createElement('section');section.className='calendar-month-pane-v445';section.dataset.month=node.dataset.month||'';sections.push(section);
      }
      if(section)section.append(node);
    }
    const en=document.documentElement.lang==='en';
    if(preview.length&&(!root.closest('[data-bellin-inline]')||!bellinBookingPreview()||!sections.some(pane=>pane.dataset.month==='2027-01'))){
      const pane=document.createElement('section');pane.className='calendar-month-pane-v445 calendar-opening-preview-v445';pane.dataset.month='2027-01';
      const title=document.createElement('h3');title.className='calendar-month-v438';title.textContent=calendarMonthNameV438(pane.dataset.month);pane.append(title);
      const note=document.createElement('p');note.className='calendar-preview-note-v445';note.textContent=en?'Booking opens later.':'Rezervácie budú sprístupnené neskôr.';pane.append(note);
      // Reuse the same week structure and weekday alignment as December.
      // Preview dates deliberately have no data-date, booking button or selection handler.
      const weeks=calendarRowsV438(preview,'2027-01-01');
      for(const week of weeks){
        const row=document.createElement('div');row.className='booking-picker-week-v127 calendar-row-v438';
        const body=document.createElement('div');body.className='booking-picker-future-body-v235';body.innerHTML=calendarWeekLettersV438();
        const grid=document.createElement('div');grid.className='booking-picker-week-days-v127';
        const blank=()=>{const el=document.createElement('div');el.className='calendar-empty-v438';el.setAttribute('aria-hidden','true');grid.append(el)};
        const first=(new Date(week.days[0].date+'T12:00:00Z').getUTCDay()+6)%7;
        for(let i=0;i<first;i++)blank();
        for(const day of week.days){
          const tile=document.createElement('div');tile.className='calendar-opening-day-v445';tile.dataset.previewDate=day.date;tile.dataset.opening=day.opening;
          const date=document.createElement('strong');date.textContent=Number(day.date.slice(8))+'.'+Number(day.date.slice(5,7))+'.';tile.append(date);
          if(day.opening==='closed'&&bellinBookingPreview())tile.insertAdjacentHTML('afterbegin',bellinClosedLockV536);
          if(day.opening==='closed'||day.opening==='unknown'){const label=document.createElement('span');label.textContent=day.opening==='closed'?(en?'Closed':'Zatvorené'):(en?'Unconfirmed':'Nepotvrdené');tile.append(label)}
          grid.append(tile);
        }
        for(let i=first+week.days.length;i<5;i++)blank();
        body.append(grid);row.append(body);pane.append(row);
      }
      sections.push(pane);
    }
    if(!sections.length)return;
    if(sections.length===1){root.append(...sections[0].children);calendarMonthSelectionV445=sections[0].dataset.month;return}
    // All swipe panes reserve the same header height, even when one has a preview note.
    for(const pane of sections){
      const title=pane.querySelector(':scope > .calendar-month-v438');
      if(!title)continue;
      const header=document.createElement('div');header.className='calendar-month-header-v447';
      pane.insertBefore(header,title);header.append(title);
      const note=pane.querySelector(':scope > .calendar-preview-note-v445');
      if(note)header.append(note);
    }
    const controls=document.createElement('div');controls.className='calendar-month-controls-v445';
    const hint=document.createElement('span');hint.textContent=en?'Swipe for the next month':'Posuňte doľava pre ďalší mesiac';
    controls.append(hint);
    const rail=document.createElement('div');rail.className='calendar-month-rail-v445';rail.setAttribute('role','region');rail.setAttribute('aria-label',en?'Calendar months':'Mesiace kalendára');rail.tabIndex=0;
    rail.append(...sections);root.append(controls,rail);
    const offset=i=>sections[i].offsetLeft-sections[0].offsetLeft;
    const index=()=>sections.reduce((best,p,i)=>Math.abs(offset(i)-rail.scrollLeft)<Math.abs(offset(best)-rail.scrollLeft)?i:best,0);
    let prevV459,nextV459;
    const sync=()=>{const i=index();calendarMonthSelectionV445=sections[i].dataset.month;if(prevV459){prevV459.disabled=i===0;nextV459.disabled=i===sections.length-1;}};
    const go=i=>{const target=Math.max(0,Math.min(sections.length-1,i));rail.scrollLeft=offset(target);sync()};
    if(root.id==='bookingPickerDaysV37'&&compactPickerV459()){controls.classList.add('calendar-controls-v459');prevV459=document.createElement('button');nextV459=document.createElement('button');for(const [btn,delta,label] of [[prevV459,-1,en?'Previous month':'Predchádzajúci mesiac'],[nextV459,1,en?'Next month':'Nasledujúci mesiac']]){btn.type='button';btn.setAttribute('aria-label',label);btn.textContent=delta<0?'‹':'›';btn.addEventListener('click',()=>go(index()+delta));}controls.replaceChildren(prevV459,hint,nextV459);}
    rail.addEventListener('scroll',sync,{passive:true});
    const oldIndex=sections.findIndex(p=>p.dataset.month===calendarMonthSelectionV445);
    go(oldIndex<0?0:oldIndex);
  }

  function compactEligibleV437(date,dogs,days){
    const day=days.find(d=>d.date===date),today=bratislavaClockV95().date;
    return !!day&&date>today&&date<=calendarMonthEndV438(today)&&day.bookings_open!==false&&Number(day.available)>=dogs.length&&dogs.length>0&&dogs.every(d=>!bookingFor(d.id,date)&&!bookingDeadlineClosedV95(date,d)&&customerVaccinationsBookingEligibleV470(d,date));
  }
  function compactSeedPickerV437(days,extraDate=null){
    const dogs=pickerDogsV254();
    compactSeedV437=bellinBookingPreview()?null:compactBookingProposalV437(dogs,days);
    for(const date of [...(compactSeedV437?.dates||[]),...(extraDate?[extraDate]:[])]){
      if(compactEligibleV437(date,dogs,days)){selectedDatesV37.add(date);selectedTaxiByDateV91.set(date,'none');}
    }
  }
  window.customerCompactOverviewV437=()=>{
    const dogs=(state.data?.dogs||[]).slice(0,2),all=state.data?.availability?.days||[];
    const clock=bratislavaClockV95(),current=smartMondayV199(clock.date);
    const missed=!pickerWeekEndedV442(clock)&&!hasWeekBookingV337(current,smartShiftV199(current,6));
    const from=missed?current:smartShiftV199(current,7),to=smartShiftV199(from,6);
    const days=all.filter(d=>d.date>=from&&d.date<=to&&d.date<=calendarMonthEndV438(clock.date,clock));
    const proposal=dogs.every(d=>customerVaccinationsBookingEligibleV470(d))?compactBookingProposalV437(dogs,days):null;
    return {days:days.map(d=>{
      const own=dogs.map(dog=>({dog,booking:bookingFor(dog.id,d.date)})).filter(x=>x.booking);
      return {...d,selectable:compactEligibleV437(d.date,dogs,days),ownStatus:own.length?(own.some(x=>x.booking.status==='pending')?'pending':'approved'):'',ownCount:own.length,dogCount:dogs.length,ownNames:own.map(x=>x.dog.name||'Psík').join(' a ')};
    }),proposal};
  };
  function renderCompactSeedV437(){
    const root=$('bookingPickerSmartDaysV199');if(!root)return;
    const proposal=compactSeedV437;
    const visible=!!proposal&&proposal.dates.some(date=>selectedDatesV37.has(date));
    root.classList.toggle('hidden',!visible);
    root.innerHTML=visible?'<strong>'+(proposal.sourceWeek==='previous'?'Predvybraté podľa minulého týždňa.':'Predvybraté podľa tohto týždňa.')+'</strong><p>Výber môžete zmeniť. Rezerváciu odošlete sami.</p>':'';
  }
  function ensureSmartStyleV199(){
    if(document.getElementById('booking-smart-style-v199'))return;
    const style=document.createElement('style');
    style.id='booking-smart-style-v199';
    style.textContent="\n#bookingPickerSmartDaysV199.booking-smart-v199{margin:12px 0 14px;padding:13px;background:#fff9f3;border:1px solid #fed7aa;border-radius:15px;color:#254836}\n#bookingPickerSmartDaysV199 .smart-head-v199{display:flex;align-items:start;gap:8px}\n#bookingPickerSmartDaysV199 .smart-icon-v199{font-size:20px}\n#bookingPickerSmartDaysV199 strong{display:block;font-size:clamp(13px,3.35vw,15px);line-height:1.4;font-weight:800;white-space:normal;overflow-wrap:normal;letter-spacing:-.15px}\n#bookingPickerSmartDaysV199 p{margin:5px 0 0;color:#60766b;font-size:12px;line-height:1.45}\n#bookingPickerSmartDaysV199 .smart-chips-v199{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;justify-content:flex-start}#bookingPickerSmartDaysV199 .smart-chips-v199.smart-centered-v200{justify-content:center}\n#bookingPickerSmartDaysV199 .smart-chip-v199{padding:7px 11px;border:1px solid #cce3d4;background:#ecf8f0;color:#24553c;border-radius:9px;font-size:12px;font-weight:800}\n#bookingPickerSmartDaysV199 .smart-actions-v199{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}\n#bookingPickerSmartDaysV199 .smart-actions-v199 button{min-height:42px;padding:8px 6px;border-radius:10px;font-size:12px;font-weight:800;line-height:1.3;cursor:pointer}\n#bookingPickerSmartDaysV199 .smart-apply-v199{background:#ea743f;color:white;border:1px solid #de6434}\n#bookingPickerSmartDaysV199 .smart-manual-v199{background:#fff;color:#345044;border:1px solid #dcded6}\n#bookingPickerSmartDaysV199 .smart-actions-v199 button:focus-visible{outline:3px solid #24553c;outline-offset:2px}\n#bookingPickerSmartDaysV199 .smart-footer-v199{display:flex;align-items:center;gap:6px;font-size:10px;color:#64766a;margin-top:9px;white-space:nowrap}#bookingPickerSmartDaysV199 .smart-footer-v199:before{content:'';width:7px;height:7px;flex:none;background:#f97316;border-radius:50%}\n@media(max-width:360px){#bookingPickerSmartDaysV199 .smart-footer-v199{font-size:9px;white-space:normal}#bookingPickerSmartDaysV199.booking-smart-v199{padding:10px}#bookingPickerSmartDaysV199 .smart-actions-v199{gap:5px}#bookingPickerSmartDaysV199 .smart-actions-v199 button{font-size:11px}}\n";
    document.head.appendChild(style);
  }
  function renderSmartDaysV199(dog,days){
    const root=$('bookingPickerSmartDaysV199');
    if(!root)return;
    const suggestion=smartDaysDismissedV199?null:smartProposalV199(dog,days);
    root.classList.toggle('hidden',!suggestion);
    if(!suggestion){root.innerHTML='';return}
    const weekday=['Ne','Po','Ut','St','Št','Pia','So'];
    root.innerHTML='<div class="smart-head-v199"><div><strong>'+(suggestion.sourceWeek==='previous'?'Chcete rezervovať rovnaké dni ako minulý týždeň?':'Chcete rezervovať rovnaké dni ako tento týždeň?')+'</strong>'
      +'</div></div>'
      +'<div class="smart-chips-v199" aria-label="Navrhované dni">'
      +suggestion.dates.map(date=>'<span class="smart-chip-v199">'+weekday[new Date(date+'T12:00:00Z').getUTCDay()]+'</span>').join('')+'</div>'
      +'<div class="smart-actions-v199"><button type="button" class="smart-apply-v199" data-smart-action="apply">Vybrať dni</button>'
      +'<button type="button" class="smart-manual-v199" data-smart-action="manual">Vyberiem sám</button></div>'
      +'<p class="smart-footer-v199">Dni sa len označia, rezerváciu odošlete sami.</p>';
    root.querySelector('.smart-chips-v199')?.classList.toggle('smart-centered-v200',suggestion.dates.length<=2);
  }
  async function applySmartDaysV199(){
    if(submittingV37||checkingRenewalV157)return;
    const dog=selectedDog(),proposal=smartProposalV199(dog,state.data?.availability?.days||[]);
    if(!dog||!proposal)return;
    if(renewalCheckedDogV157!==Number(dog.id)){
      checkingRenewalV157=true;
      const epoch=pickerEpochV157;
      try{
        const isCurrent=()=>epoch===pickerEpochV157&&!$('bookingPickerV37')?.classList.contains('hidden');
        const accepted=sharedDogBillingV260(dog.id)?true:await offerRecentPassRenewalV157(Number(dog.id),isCurrent);
        if(!accepted||Number(state.selectedDogId)!==Number(dog.id)||!isCurrent())return;
        renewalCheckedDogV157=Number(dog.id);
      }catch(error){pickerErrorV95(error.message||'Nepodarilo sa overiť permanentku.');return}
      finally{checkingRenewalV157=false}
    }
    const fresh=smartProposalV199(dog,state.data?.availability?.days||[]);
    if(!fresh)return;
    for(const date of fresh.dates){
      selectedDatesV37.add(date);
      if(!selectedTaxiByDateV91.has(date))selectedTaxiByDateV91.set(date,'none');
    }
    smartDaysDismissedV199=true;
    renderPickerV37();
  }


  function bratislavaClockV95(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),m=Object.fromEntries(parts.map(x=>[x.type,x.value]));return{date:m.year+'-'+m.month+'-'+m.day,minutes:Number(m.hour)*60+Number(m.minute)}}
  function previousIsoDayV95(iso){const d=new Date(String(iso)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)}
  function bookingDeadlineClosedV95(date,dog){
    return customerManagementClosedV314(date);
  }
  function fitBookingDeadlineTitle(){
    const title=$('deadlineText')?.querySelector('strong');
    if(!title||!title.clientWidth)return;
    if(title.closest('.customer-bulletin-v229')){
      // v236: fit the exact reservation reminder to one line on mobile.
      title.style.setProperty('white-space','nowrap','important');
      title.style.setProperty('font-size','10px','important');
      const room=title.clientWidth,actual=title.scrollWidth;
      if(room>0&&actual>room)title.style.setProperty('font-size',Math.max(7,Math.floor((10*room/actual-0.1)*10)/10)+'px','important');
      return;
    }
    title.style.setProperty('font-size','13px','important');
    if(title.scrollWidth>title.clientWidth)title.style.setProperty('font-size',(13*title.clientWidth/title.scrollWidth).toFixed(2)+'px','important');
  }
  window.addEventListener('resize',()=>requestAnimationFrame(fitBookingDeadlineTitle));

  function updateBookingDeadlineNoticeV127(clock=bratislavaClockV95()){
    // Use the Overview's active-booking normalization (pending, approved, staff-created).
    // For two dogs, a booking for the other dog does not suppress this dog's reminder.
    const dogId=selectedDog()?.id;
    const hasFutureBooking=dogId!=null&&futureItems(clock.date).some(row=>Number(row.dog_id)===Number(dogId));
    // Local calendar dates keep the deadline correct across DST and year changes.
    const monday=new Date(clock.date+'T12:00:00Z');
    monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7)+7);
    const from=monday.toISOString().slice(0,10),to=new Date(monday);
    to.setUTCDate(to.getUTCDate()+6);
    const sunday=previousIsoDayV95(from),parts=sunday.split('-').map(Number);
    const reminder={from,to:to.toISOString().slice(0,10),deadline:sunday,
      text:`Prosíme o rezerváciu miesta na nasledujúci týždeň do nedele ${parts[2]}. ${parts[1]}. do 20:00.`};
    reminder.hasFutureBooking=hasFutureBooking;
    reminder.hidden=hasFutureBooking||hasWeekBookingV337(reminder.from,reminder.to,dogId);
    const box=$('deadlineText');if(!box)return reminder;
    box.classList.toggle('hidden',reminder.hidden);
    box.querySelector('strong').textContent=reminder.text;
    requestAnimationFrame(fitBookingDeadlineTitle);
    const detail=box.querySelector('span');
    if(detail){detail.textContent='';detail.classList.add('hidden')}
    return reminder;
  }
  function pickerErrorV95(message,deadline=false){const box=$('bookingPickerErrorV95');if(!box)return;box.classList.toggle('hidden',!message);if(!message){box.innerHTML='';return}box.innerHTML='<strong>'+esc(message)+'</strong>'+(deadline?'<div>Pre dodatočné prihlásenie kliknite na požadovaný deň a napíšte nám správu.</div>':'')}

  const shortDayV37=date=>{try{return new Intl.DateTimeFormat('sk-SK',{weekday:'short'}).format(new Date(date+'T12:00:00')).replace('.','')}catch(_){return''}};
  const compactDateV37=date=>{const p=String(date||'').split('-').map(Number);return p.length===3?`${p[2]}.${p[1]}.`:skDate(date)};

  function pushOnV37(){
    return state.pushChecked?!!state.pushEnabled:(typeof Notification!=='undefined'&&Notification.permission==='granted'&&localStorage.getItem('chvostikovo_push_enabled')==='1');
  }

  function prepareSettingsV37(){
    const modal=$('dogSettingsModalV36'),content=$('dogSettingsContentV36');
    if(!modal||!content)return;
    document.querySelector('.settings-head-v36>div>small')?.remove();

    let quick=$('settingsNotificationsV37');
    if(!quick){
      quick=document.createElement('div');
      quick.id='settingsNotificationsV37';
      quick.className='settings-quick-v37';
      quick.innerHTML='<div class="settings-paired-v99"><div class="settings-paired-row-v99"><div><strong>Upozornenia</strong><small>Rezervácie, správy a oznamy z Chvostíkova.</small></div><button id="settingsPushToggleV37" class="push-switch" type="button" role="switch" aria-label="Upozornenia"><span></span></button></div></div>';
      content.insertBefore(quick,content.firstChild||null);
      $('settingsPushToggleV37')?.addEventListener('click',()=>{
        const source=$('pushToggle');
        if(source&&!source.disabled)source.click();
        setTimeout(prepareSettingsV37,120);
        setTimeout(prepareSettingsV37,700);
      });
    }else if(content.firstElementChild!==quick){content.insertBefore(quick,content.firstChild||null)}

    const direct=$('settingsPushToggleV37'),on=pushOnV37();
    if(direct){direct.classList.toggle('active',on);direct.setAttribute('aria-checked',on?'true':'false')}

  }
  window.prepareCustomerSettingsV102=prepareSettingsV37;


  // v201: In-week optional taxi editor; existing booking RPC and pass accounting remain unchanged.
  let expandedTaxiDateV201=null;
  let taxiEditRequestV201=0,taxiEditReservationV327=0,taxiEditSelectionV201='',taxiEditBusyV201=false;
  function ensureTaxiStyleV201(){
    if(document.getElementById('booking-taxi-style-v201'))return;
    const style=document.createElement('style');
    style.id='booking-taxi-style-v201';
    style.textContent="\n#bookingPickerV37 .booking-day-wrap-v201{min-width:0;display:flex;flex-direction:column;gap:3px}\n#bookingPickerV37 .booking-day-wrap-v201>.booking-day-v37{width:100%;min-width:0}\n#bookingPickerV37 .booking-day-taxi-toggle-v201{width:100%;min-height:28px;display:flex;gap:3px;align-items:center;justify-content:center;border:1px solid #d9dee5;border-radius:9px;background:#fff;color:#64748b;font-size:13px;line-height:1;padding:4px 2px;cursor:pointer}\n#bookingPickerV37 .booking-day-taxi-toggle-v201[aria-expanded=\"true\"]{background:#fff;border-color:#d9dee5}\n#bookingPickerV37 .booking-day-taxi-toggle-v201 .taxi-indicator-v201{width:5px;height:5px;border-radius:50%;background:#ea580c}\n#bookingPickerV37 .booking-taxi-inline-v201{margin:8px 0 4px;padding:10px;background:#fff;border:1px solid #fbd2af;border-radius:12px}\n#bookingPickerV37 .booking-taxi-inline-title-v201{font-size:12px;font-weight:800;color:#9a3412;margin:0 0 7px}\n#bookingPickerV37 .booking-taxi-inline-choices-v201{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}\n#bookingPickerV37 .booking-taxi-inline-choices-v201 button{padding:10px 6px;min-height:40px;border:1px solid #e5e7eb;border-radius:10px;background:#f8fafc;color:#334155;font-size:11px;font-weight:700;white-space:nowrap}\n/* v203 two taxi choices */\n#bookingPickerV37 .booking-taxi-inline-choices-v201 button.active{border-color:#fdba74;background:#fff7ed;color:#9a3412}\n#bookingPickerV37 .booking-taxi-inline-choices-v201 button:focus-visible,\n.booking-taxi-pencil-v201:focus-visible{outline:2px solid #ea580c;outline-offset:2px}\n.booking-taxi-pencil-v201{position:relative;width:32px;height:32px;flex:0 0 32px;display:grid;place-items:center;border-radius:10px;border:1px solid #fbd2af;background:#fff7ed;color:#9a3412;padding:3px;font-size:17px}.booking-taxi-plus-v209{position:absolute;right:-3px;top:-4px;display:grid;place-items:center;width:14px;height:14px;border-radius:50%;border:1px solid #fff;background:#ea580c;color:#fff;font-size:11px;line-height:1;font-weight:900}\n#bookingTaxiEditV201 .booking-taxi-edit-card-v201{max-width:430px;margin:auto;width:min(100%,430px)}\n#bookingTaxiEditV201 .booking-taxi-edit-choices-v201{display:grid;gap:9px;margin:15px 0}\n#bookingTaxiEditV201 .booking-taxi-edit-choices-v201 button{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:49px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;padding:10px 13px;color:#334155;font-size:13px;font-weight:750;text-align:left}\n#bookingTaxiEditV201 .booking-taxi-edit-choices-v201 button.active{background:#fff7ed;border-color:#fb923c;color:#9a3412}\n#bookingTaxiEditV201 .booking-taxi-edit-actions-v201{display:grid;grid-template-columns:1fr 1fr;gap:9px}\n#bookingTaxiEditV201 .booking-taxi-edit-actions-v201 button{min-height:44px;border-radius:11px;border:1px solid #e2e8f0;font-weight:800;font-size:12px}\n#bookingTaxiEditV201 .booking-taxi-edit-actions-v201 .taxi-send-v201{background:#ea743f;color:#fff;border-color:#ea743f}\n#bookingTaxiEditV201 .booking-taxi-edit-heading-v209{border:1px solid #e2e8f0;border-radius:15px;background:#fff;padding:12px 14px;margin-bottom:14px}#bookingTaxiEditV201 .taxi-title-line-v209{display:flex;align-items:flex-start;flex-direction:column;gap:8px;min-width:0}#bookingTaxiEditV201 .taxi-title-line-v209 h2{margin:0}#bookingTaxiEditV201 #taxiEditDateV201{display:inline-flex;align-items:center;max-width:100%;box-sizing:border-box;width:max-content;padding:6px 10px;border:1px solid #fdba74;border-radius:10px;background:#fff7ed;font-size:12px;line-height:1.35;color:#9a3412;font-weight:750;white-space:normal}\n@media(max-width:350px){#bookingPickerV37 .booking-taxi-inline-choices-v201{grid-template-columns:1fr}#bookingPickerV37 .booking-taxi-inline-choices-v201 button:last-child{grid-column:auto}}\n";
    style.textContent += '\n#bookingPickerV37 .booking-day-taxi-toggle-v201{min-height:35px;font-size:17px;transition:background-color .15s,border-color .15s,color .15s}#bookingPickerV37 .booking-day-taxi-toggle-v201[aria-expanded="true"],#bookingPickerV37 .booking-day-taxi-toggle-v201[data-taxi-selected="true"]{background:#fff0e6;border-color:#f97316;color:#c2410c;box-shadow:0 0 0 1px rgba(249,115,22,.1)}';
    document.head.appendChild(style);
  }
  function allowedTaxiEditV201(row){
    if(!row||!['approved','pending'].includes(row.status)||(!row._legacy&&!Number(row.id)))return false;
    if(row.status==='approved'&&!Number(row.reservation_id))return false;
    if(row.status==='pending'&&!taxiLabel(row.taxi_mode))return false;
    if(!['none','pickup','dropoff','pickup_dropoff'].includes(String(row.taxi_mode||'none')))return false;
    return String(row.reservation_date||'')>bratislavaClockV95().date;
  }
  function ensureTaxiEditV201(){
    if($('bookingTaxiEditV201'))return;
    ensureTaxiStyleV201();
    document.body.insertAdjacentHTML('beforeend',
      '<div id="bookingTaxiEditV201" class="booking-picker-v37 hidden" role="dialog" aria-modal="true" aria-labelledby="taxiEditTitleV201">'
      +'<div class="booking-picker-card-v37 booking-taxi-edit-card-v201">'
      +'<div class="booking-picker-head-v37 booking-taxi-edit-heading-v209"><div class="taxi-title-line-v209"><h2 id="taxiEditTitleV201">Pridať taxi</h2><span id="taxiEditDateV201" aria-label="Dátum rezervácie"></span></div><button id="taxiEditCloseV201" class="booking-picker-close-v37" type="button" aria-label="Zavrieť">×</button></div>'
      +'<div class="booking-taxi-edit-choices-v201">'
      +'<button type="button" data-edit-taxi="pickup"><span>🚕 Vyzdvihnutie</span><b>5 €</b></button>'
      +'<button type="button" data-edit-taxi="pickup_dropoff"><span>🚕 Vyzdvihnutie aj dovoz domov</span><b>10 €</b></button>'
      +'<button type="button" data-edit-taxi="dropoff"><span>🚕 Dovoz domov</span><b>5 €</b></button></div>'
      +'<button type="button" class="design-taxi-cancel hidden" id="taxiEditCancelV329"><span aria-hidden="true">×</span> Zrušiť taxík</button>'
      +'<p class="booking-picker-error-v95 hidden" id="taxiEditErrorV201"></p>'
      +'<div class="booking-taxi-edit-actions-v201"><button type="button" id="taxiEditLaterV201">Zrušiť</button>'
      +'<button type="button" class="taxi-send-v201" id="taxiEditSendV201" disabled>Požiadať o taxi</button></div></div></div>');
    const modal=$('bookingTaxiEditV201');
    const close=()=>{if(taxiEditBusyV201)return;modal.classList.add('hidden');window.customerDesignTaxiClosed?.();taxiEditRequestV201=0;taxiEditReservationV327=0;taxiEditSelectionV201='';document.documentElement.classList.remove('booking-picker-open-v37')};
    $('taxiEditCloseV201').addEventListener('click',close);
    $('taxiEditLaterV201').addEventListener('click',close);
    modal.addEventListener('click',e=>{if(e.target===modal)close()});
    modal.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();close();return;}
      if(e.key!=='Tab')return;
      const nodes=[...modal.querySelectorAll('button')].filter(n=>!n.disabled&&!n.hidden&&!n.classList.contains('hidden'));
      if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}
      else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}
    });
    modal.querySelectorAll('[data-edit-taxi]').forEach(b=>b.addEventListener('click',()=>{
      taxiEditSelectionV201=b.dataset.editTaxi;
      modal.querySelectorAll('[data-edit-taxi]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});
      $('taxiEditSendV201').disabled=false;
    }));
    $('taxiEditCancelV329').addEventListener('click',async()=>{
      if(taxiEditBusyV201)return;taxiEditBusyV201=true;
      const cancelled=await cancelTaxiV326($('taxiEditCancelV329'));
      taxiEditBusyV201=false;if(cancelled)close();
    });
    $('taxiEditSendV201').addEventListener('click',async()=>{
      if(taxiEditBusyV201||(!taxiEditRequestV201&&!taxiEditReservationV327)||!['pickup','dropoff','pickup_dropoff'].includes(taxiEditSelectionV201))return;
      const row=taxiEditReservationV327?futureItems().find(r=>Number(r.reservation_id)===taxiEditReservationV327):(state.data?.requests||[]).find(r=>Number(r.id)===taxiEditRequestV201);
      if(!allowedTaxiEditV201(row)||row.status!=='approved'||row.taxi_change_status==='pending'){toast('Taxi sa už pri tejto rezervácii nedá zmeniť.');close();return}
      taxiEditBusyV201=true;$('taxiEditSendV201').disabled=true;if(document.documentElement.hasAttribute('data-bella-redesign'))$('taxiEditSendV201').setAttribute('aria-busy','true');
      try{
        const accountId=state.session?.user?.id;
        const answer=taxiEditReservationV327?{data:await authFetch('/rest/v1/rpc/portal_request_reservation_taxi_v327',{method:'POST',headers:{Authorization:'Bearer '+state.session.access_token},body:JSON.stringify({p_reservation_id:taxiEditReservationV327,p_taxi_mode:taxiEditSelectionV201})})}:await api({action:'request_taxi_change',request_id:taxiEditRequestV201,taxi_mode:taxiEditSelectionV201});
        if(accountId!==state.session?.user?.id){taxiEditBusyV201=false;close();return;}
        const updated=answer?.data||answer?.request;
        if(updated)applyLocalBooking({data:updated});
        taxiEditBusyV201=false;close();renderDays();renderUpcoming();
        toast('Žiadosť o taxi sme odoslali. Po schválení vás upozorníme.');
        queueCustomerSync('bookings',80);
      }catch(error){
        const msg=$('taxiEditErrorV201');msg.textContent=error.message||'Taxi sa nepodarilo objednať.';msg.classList.remove('hidden');
        taxiEditBusyV201=false;$('taxiEditSendV201').disabled=false;
      }finally{$('taxiEditSendV201')?.removeAttribute('aria-busy');}
    });
  }
  function openTaxiEditV201(requestId,reservationId){
    const row=Number(reservationId)>0
      ? futureItems().find(r=>Number(r.reservation_id)===Number(reservationId))
      : (state.data?.requests||[]).find(r=>Number(r.id)===Number(requestId));
    if(!allowedTaxiEditV201(row)){toast('Taxi sa pri tejto rezervácii nedá doplniť.');return}
    const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(row.dog_id))||selectedDog();
    const taxiTimeExpired=customerManagementClosedV314(row.reservation_date);
    if(taxiTimeExpired){
      const text='Dobrý deň, mám záujem o doplnenie taxi pre '+(dog?.name||'psíka')+' na '+skDay(row.reservation_date)+' '+skDate(row.reservation_date)+'. Prosím, dajte mi vedieť, či je to ešte možné.';
      if(typeof window.openCustomerLateBookingMessage==='function')window.openCustomerLateBookingMessage(Number(row.dog_id),row.reservation_date,text,true);
      else {openCustomerChat();toast('Požiadajte nás o doplnenie taxi v správe.');}
      return;
    }
    ensureTaxiEditV201();
    taxiEditReservationV327=row._legacy||row.can_manage===false?Number(row.reservation_id):0;taxiEditRequestV201=taxiEditReservationV327?0:Number(row.id);taxiEditSelectionV201='';
    $('taxiEditDateV201').textContent=skDay(row.reservation_date)+' '+skDate(row.reservation_date);
    $('taxiEditErrorV201').textContent='';$('taxiEditErrorV201').classList.add('hidden');
    $('taxiEditSendV201').textContent=taxiLabel(row.taxi_mode)?'Požiadať o zmenu':'Pridať taxík';
    $('taxiEditTitleV201').textContent=row.status==='pending'||row.taxi_change_status==='pending'?'Taxík čaká na schválenie':taxiLabel(row.taxi_mode)?'Prajete si zmeniť typ taxíka?':'Pridať taxík';
    $('taxiEditSendV201').disabled=true;$('taxiEditSendV201').hidden=row.status==='pending'||row.taxi_change_status==='pending';
    const cancel=$('taxiEditCancelV329');cancel.classList.toggle('hidden',!taxiLabel(row.taxi_mode)&&row.taxi_change_status!=='pending');
    cancel.dataset.taxiCancelRequest=row._legacy||row.can_manage===false?'':Number(row.id);
    cancel.dataset.taxiCancelReservation=row._legacy||row.can_manage===false?Number(row.reservation_id):'';
    $('bookingTaxiEditV201').querySelectorAll('[data-edit-taxi]').forEach(x=>{
      x.classList.remove('active');
      x.hidden=x.dataset.editTaxi===row.taxi_mode||row.status==='pending'||row.taxi_change_status==='pending';x.disabled=x.hidden;x.setAttribute('aria-pressed','false');
    });
    $('bookingTaxiEditV201').classList.remove('hidden');
    document.documentElement.classList.add('booking-picker-open-v37');
    window.customerDesignTaxiOpened?.();
  }

  function installBookingSwipeV474(button,confirm=null){
    const activate=()=>confirm?confirm():submitPickerV37();
    // Horizontal drag belongs to booking, not the global back gesture.
    button.setAttribute('data-swipe-ignore','');
    let gesture=null,suppressProofClick=false;
    const proof=button.hasAttribute('data-passport-proof-swipe');
    // One visual hint only on a real not-ready -> ready transition, never a submission.
    if(document.documentElement.hasAttribute('data-bella-redesign')){
      const ready=()=>button.isConnected&&!button.disabled&&!button.hidden&&button.getAttribute('aria-busy')!=='true'&&button.dataset.swipeState!=='success';
      let wasReady=ready(),hintTimer;
      const observer=new MutationObserver(()=>{const next=ready();if(next&&!wasReady){button.classList.add('bellin-swipe-hint-v621');clearTimeout(hintTimer);hintTimer=setTimeout(()=>button.classList.remove('bellin-swipe-hint-v621'),780)}else if(!next){button.classList.remove('bellin-swipe-hint-v621');clearTimeout(hintTimer)}wasReady=next;});
      observer.observe(button,{attributes:true,attributeFilter:['disabled','hidden','aria-busy','data-swipe-state']});
    }
    const reset=()=>{gesture=null;button.style.removeProperty('--booking-swipe-x-v474');button.style.removeProperty('--booking-swipe-fill-v476');button.classList.remove('booking-swipe-drag-v474');};
    button.addEventListener('pointerdown',e=>{
      if(button.matches(':disabled')||(!confirm&&(submittingV37||checkingRenewalV157))||e.isPrimary===false||e.button!==0)return;
      if(proof){suppressProofClick=true;e.preventDefault();}
      const rect=button.getBoundingClientRect(),handle=Number.parseFloat(getComputedStyle(button,'::before').width)||54;
      const travel=Math.max(0,rect.width-handle);
      if(!travel||e.clientX-rect.left>handle+14)return;
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY,travel,moved:0,armed:false};button.classList.add('booking-swipe-drag-v474');
      try{button.setPointerCapture(e.pointerId)}catch(_){}
    });
    button.addEventListener('pointermove',e=>{
      if(!gesture||gesture.id!==e.pointerId)return;
      if(Math.abs(e.clientY-gesture.y)>24&&Math.abs(e.clientX-gesture.x)<Math.abs(e.clientY-gesture.y)){reset();return;}
      gesture.moved=Math.min(gesture.travel,Math.max(0,e.clientX-gesture.x));
      button.style.setProperty('--booking-swipe-x-v474',gesture.moved+'px');
      button.style.setProperty('--booking-swipe-fill-v476',(gesture.moved/gesture.travel*100).toFixed(2)+'%');
      if(!gesture.armed&&gesture.moved>=gesture.travel*.82){gesture.armed=true;customerHapticV476(15);}
    });
    button.addEventListener('pointerup',e=>{
      if(!gesture||gesture.id!==e.pointerId)return;
      const done=gesture.moved>=gesture.travel*.82;reset();if(done&&!button.matches(':disabled'))void activate();
    });
    button.addEventListener('pointercancel',reset);button.addEventListener('lostpointercapture',reset);
    // Native keyboard / assistive-technology activation; older pointer-less browsers retain click.
    if(proof)button.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')suppressProofClick=false;});
    button.addEventListener('click',e=>{e.preventDefault();if(proof&&suppressProofClick){suppressProofClick=false;return;}if(e.detail===0||!window.PointerEvent)void activate();});
  }
  window.bindPassportSwipe=(button,confirm)=>installBookingSwipeV474(button,confirm||(()=>button.form?.requestSubmit(button)));
  function bookingSubmitPresentationV474(button,count){
    button.classList.add('booking-swipe-v474');
    if(bookingSuccessShowingV474){
      button.hidden=false;button.disabled=true;button.dataset.swipeState='success';button.setAttribute('aria-busy','false');
      button.innerHTML='<span class="booking-sent-v477"><span aria-hidden="true">✓</span><strong>Rezervácia odoslaná</strong></span>';
      button.setAttribute('aria-label','Rezervácia úspešne odoslaná na schválenie');return;
    }
    button.hidden=count===0;button.disabled=!count||submittingV37;button.setAttribute('aria-busy',String(submittingV37));
    button.dataset.swipeState=submittingV37?'pending':'ready';
    const days=count===1?'1 deň':count<5?count+' dni':count+' dní';
    if(submittingV37)button.innerHTML='<span class="customer-boot-dots-v474 booking-dots-v477" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>';
    else button.textContent=count?'Rezervujte potiahnutím':'Vyberte deň';
    button.setAttribute('aria-label',submittingV37?'Odosielam rezerváciu…':count?'Rezervovať '+days:'Vyberte deň');
    button.style.removeProperty('--booking-swipe-x-v474');button.style.removeProperty('--booking-swipe-fill-v476');
  }
  async function finishBookingV474(){
    // Bellin's overview is the persistent record. A single accessible toast confirms acceptance without leaving a second tray.
    const pilot=bellinBookingPreview();
    bookingSuccessShowingV474=!pilot;submittingV37=false;
    customerHapticV476(25);
    selectedDatesV37.clear();selectedTaxiByDateV91.clear();expandedTaxiDateV201=null;
    renderPickerV37();
    if(pilot){
      const message=document.documentElement.lang==='en'?'Booking request sent.':'Rezervácia úspešne odoslaná na schválenie.';
      let live=$('bellinBookingSuccessStatus');
      if(!live){live=document.createElement('span');live.id='bellinBookingSuccessStatus';live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');$('bookingTab')?.append(live);}
      live.textContent='';requestAnimationFrame(()=>{if(live.isConnected)live.textContent=message});
      toast(message,3300,'booking-success');
    }
    return true;
  }
  function ensurePickerV37(){
    if($('bookingPickerV37'))return;
    ensureSmartStyleV199();
    ensureTaxiStyleV201();
    document.body.insertAdjacentHTML('beforeend',`<div id="bookingPickerV37" class="booking-picker-v37 hidden" role="dialog" aria-modal="true" aria-labelledby="bookingPickerTitleV37"><div class="booking-picker-card-v37"><div class="booking-picker-head-v37"><div><small>Rezervácia škôlky</small><h2 id="bookingPickerTitleV37">Vyberte deň alebo dni</h2><p id="bookingPickerRangeV37"></p></div><button id="bookingPickerCloseV37" class="booking-picker-close-v37" type="button" aria-label="Zavrieť">×</button></div><div id="bookingPickerDogWrapV37" class="booking-picker-dog-v37 hidden"><label for="bookingPickerDogV37">Psík</label><select id="bookingPickerDogV37" class="input"></select></div><div id="bookingPickerSmartDaysV199" class="booking-smart-v199 hidden" role="group" aria-label="Opakované dni rezervácie"></div><div id="bookingPickerDaysV37" class="booking-picker-days-v37"></div><div id="bookingPickerTaxiSectionV91" class="booking-picker-taxi-section-v91 hidden"><div class="booking-picker-taxi-title-v37">Taxi podľa vybraného dňa</div><div id="bookingPickerTaxiByDayV91" class="booking-picker-taxi-by-day-v91"></div></div><div id="bookingPickerErrorV95" class="booking-picker-error-v95 hidden"></div><button id="bookingPickerSubmitV37" class="btn full booking-picker-submit-v37" type="button" disabled>Vyberte deň</button></div></div>`);
    $('bookingPickerCloseV37').addEventListener('click',closePickerV37);
    $('bookingPickerV37').addEventListener('click',e=>{if(e.target===$('bookingPickerV37')&&!e.target.hasAttribute('data-bellin-inline'))closePickerV37()});
    $('bookingPickerDogV37').addEventListener('change',e=>{
      if(submittingV37)return;pairBookingV254=e.target.value==='both';e.target.blur();pairTaxiV254.clear();
      if(!pairBookingV254)state.selectedDogId=Number(e.target.value);
      const oldDates=[...selectedDatesV37];selectedDatesV37.clear();
      selectedTaxiByDateV91.clear();
      expandedTaxiDateV201=null;
      smartDaysDismissedV199=false;compactSeedV437=null;
      for(const date of oldDates)if(compactEligibleV437(date,pickerDogsV254(),pickerDaysV393())){selectedDatesV37.add(date);selectedTaxiByDateV91.set(date,'none');}
      renderDogSelector();
      renderPassSummary();
      renderDog();
      renderUpcoming();
      renderDays();
      renderPickerV37();
    });
    $('bookingPickerSmartDaysV199').addEventListener('click',e=>{const button=e.target.closest('[data-smart-action]');if(!button)return;if(button.dataset.smartAction==='manual'){smartDaysDismissedV199=true;renderPickerV37()}else if(button.dataset.smartAction==='apply')void applySmartDaysV199()});
    installBookingSwipeV474($('bookingPickerSubmitV37'));
    document.addEventListener('click',event=>{
      if(!expandedTaxiDateV201||$('bookingPickerV37')?.classList.contains('hidden')||event.target.closest('.calendar-taxi-popover-v438,[data-taxi-toggle],.selected-day-v459'))return;
      // Close without replacing the clicked day, submit or close button before its handler runs.
      expandedTaxiDateV201=null;
      $('bookingPickerTaxiByDayV91')?.querySelectorAll('.calendar-taxi-popover-v438,.taxi-directions-v459').forEach(node=>node.remove());
      $('bookingPickerTaxiByDayV91')?.querySelectorAll('[data-taxi-toggle][aria-expanded="true"]').forEach(button=>{button.setAttribute('aria-expanded','false');const arrow=button.querySelector('[aria-hidden]');if(button.hasAttribute('data-bella-date-taxi'))button.setAttribute('aria-pressed',String(pickerDogsV254().some(d=>pickerTaxiV254(button.dataset.taxiToggle,d.id)!=='none')));else if(arrow)arrow.textContent='⌄';if(compactPickerV459()&&button.dataset.taxiDog){const active=pickerTaxiV254(button.dataset.taxiDate,Number(button.dataset.taxiDog))!=='none';button.setAttribute('aria-pressed',String(active));button.closest('.taxi-dog-v459')?.querySelector('[data-taxi-none]')?.setAttribute('aria-pressed',String(!active));}});
    },true);
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&expandedTaxiDateV201&&!$('bookingPickerV37')?.classList.contains('hidden')){event.preventDefault();const date=expandedTaxiDateV201;expandedTaxiDateV201=null;renderPickerV37();$('bookingPickerTaxiByDayV91')?.querySelector('[data-taxi-toggle="'+date+'"]')?.focus();}});
  }

  // Planning defaults to all assigned dogs; overview reminders pass the relevant dog.
  function hasWeekBookingV337(from,to,dogId=null){
    const dogIds=new Set((state.data?.dogs||[]).filter(d=>dogId==null||Number(d.id)===Number(dogId)).map(d=>Number(d.id)));
    const inWeek=r=>dogIds.has(Number(r.dog_id))&&r.reservation_date>=from&&r.reservation_date<=to;
    const reservations=state.data?.reservations||[];
    const inactiveRows=reservations.filter(r=>!['booked','attended'].includes(r.status));
    const inactive=new Set(inactiveRows.map(r=>Number(r.id)).filter(id=>id>0));
    const inactiveDates=new Set(inactiveRows.map(r=>r.dog_id+'|'+r.reservation_date));
    return [...reservations,...(state.data?.booking_history||[])].some(r=>inWeek(r)&&['booked','attended'].includes(r.status)&&!inactiveDates.has(r.dog_id+'|'+r.reservation_date))||
      (state.data?.visits||[]).some(r=>dogIds.has(Number(r.dog_id))&&r.visit_date>=from&&r.visit_date<=to)||
      (state.data?.requests||[]).some(r=>inWeek(r)&&['pending','approved'].includes(r.status)&&!inactive.has(Number(r.reservation_id)));
  }

  window.customerDesignHasWeekBooking=hasWeekBookingV337;
  let futureWeekExpandedV235=false;
  const bellinClosedLockV536='<svg class="bellin-closed-lock" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
  function bookingDayMarkupV360(d,{selected=false,existing=false,lateContact=false,full=false,disabled=false,ownStatus='',closed=false,stateText='',taxiToggle='',bellinTone=''}={}){return `<div class="booking-day-wrap-v201"><button type="button" class="booking-day-v37 ${selected?'selected':''} ${existing?'booked':''} ${lateContact?'week-closed-v127':''} ${disabled?'disabled':''}" data-date="${d.date}" data-contact="${lateContact?'true':'false'}" data-full="${full?'true':'false'}" data-own-status="${ownStatus}" ${bellinTone?'data-bellin-day-tone="'+bellinTone+'"':''} ${disabled?'disabled':''}><small>${closed?(bellinTone==='closed'?bellinClosedLockV536:'❌'):esc(shortDayV37(d.date))}</small><strong>${esc(compactDateV37(d.date))}</strong><span>${closed?(bellinTone==='closed'&&document.documentElement.lang==='en'?'Closed':'Zatvorené'):esc(stateText)}</span></button>${taxiToggle}</div>`;}
  function pickerWeekLabelV393(date){
    const today=bratislavaClockV95().date,monday=new Date(today+'T12:00:00Z');
    const weekday=monday.getUTCDay();monday.setUTCDate(monday.getUTCDate()-(weekday===0?6:weekday-1));
    const offset=Math.round((new Date(date+'T12:00:00Z')-monday)/86400000);
    return offset<7?'Tento týždeň':offset<14?'Budúci týždeň':offset<21?'O dva týždne':'O tri týždne';
  }
  // Thursday at 20:00 Bratislava time: the ending week no longer takes up booking space.
  // This is a presentation filter only; existing reservations and server cutoffs stay unchanged.
  function pickerWeekEndedV442(clock){
    const weekday=new Date(clock.date+'T12:00:00Z').getUTCDay();
    return weekday===0||weekday===6||weekday===5||(weekday===4&&clock.minutes>=1200);
  }
  function pickerDaysV393(){
    const clock=bratislavaClockV95(),today=clock.date,days=(state.data?.availability?.days||[]).filter(day=>day.date<=calendarMonthEndV438(today,clock));
    const monday=smartMondayV199(today),sunday=smartShiftV199(monday,6);
    const dogs=pickerDogsV254();
    const attended=dogs.length>0&&dogs.every(d=>(state.data?.visits||[]).some(v=>Number(v.dog_id)===Number(d.id)&&v.visit_date>=monday&&v.visit_date<=today));
    // Keep the existing visit-based rule, plus the same Thursday cutoff for all dogs.
    // Filter by real dates, not a five-element offset: sparse availability must not skip next week.
    const weekday=new Date(clock.date+'T12:00:00Z').getUTCDay();
    const hideWeek=bellinBookingPreview()?[0,5,6].includes(weekday):attended||pickerWeekEndedV442(clock);
    const start=hideWeek?smartShiftV199(sunday,1):monday;
    return days.filter(day=>day.date>=start);
  }
  function pickerDisplayedDays(days,clock){
    if(!bellinBookingPreview())return days;
    const listed=new Map(days.map(day=>[day.date,day]));
    const month=clock.date.slice(0,7),end=calendarMonthEndV438(clock.date,clock);
    for(let day=month+'-01';day&&day<=end;day=smartShiftV199(day,1)){
      const weekday=new Date(day+'T12:00:00Z').getUTCDay();
      if(weekday>=1&&weekday<=5&&!listed.has(day))listed.set(day,{date:day,bookings_open:false,available:0});
    }
    return [...listed.values()].sort((a,b)=>a.date.localeCompare(b.date));
  }
  function pickerVisibleCalendarRowsV545(days,clock,inline){
    const bellinInline=inline&&bellinBookingPreview();
    const rows=calendarRowsV438(pickerDisplayedDays(days,clock),clock.date,bellinInline);
    return {allRows:rows,rows:bellinInline?rows.filter(row=>row.days.some(day=>day.date>clock.date)):rows,bellinInline};
  }
  let pickerCutoffTimerV442=null;
  function schedulePickerCutoffV442(){
    clearTimeout(pickerCutoffTimerV442);pickerCutoffTimerV442=null;
    const picker=$('bookingPickerV37'),clock=bratislavaClockV95();
    if(!picker||picker.classList.contains('hidden')||document.visibilityState==='hidden'||!Number.isFinite(clock.minutes))return;
    const now=new Date(),weekday=new Date(clock.date+'T12:00:00Z').getUTCDay();
    const minutes=!bellinBookingPreview()&&weekday===4&&clock.minutes<1200?1200-clock.minutes:1440-clock.minutes;
    pickerCutoffTimerV442=setTimeout(refreshPickerCutoffV442,Math.max(1000,minutes*60000-now.getSeconds()*1000-now.getMilliseconds()));
  }
  function refreshPickerCutoffV442(){
    const picker=$('bookingPickerV37');
    if(picker&&!picker.classList.contains('hidden')&&document.visibilityState!=='hidden'&&!submittingV37){
      const clock=bratislavaClockV95(),days=pickerVisibleCalendarRowsV545(pickerDaysV393(),clock,picker.hasAttribute('data-bellin-inline')).rows.flatMap(row=>row.days),tiles=$('bookingPickerDaysV37')?.querySelectorAll('.booking-day-v37[data-date]')||[];
      if((days[0]?.date||'')!==(tiles[0]?.dataset.date||'')||(days[days.length-1]?.date||'')!==(tiles[tiles.length-1]?.dataset.date||''))renderPickerV37();
    }
    schedulePickerCutoffV442();
  }
  document.addEventListener('visibilitychange',refreshPickerCutoffV442);
  window.addEventListener('pageshow',refreshPickerCutoffV442);
  window.customerPickerDaysV393=pickerDaysV393;
  window.bellinDraftDates=()=>bellinBookingPreview()?[...selectedDatesV37].sort():[];
  window.customerPickerDisplayedDays=()=>pickerVisibleCalendarRowsV545(pickerDaysV393(),bratislavaClockV95(),$('bookingPickerV37')?.hasAttribute('data-bellin-inline')).rows.flatMap(row=>row.days);
  function renderPickerV37(showNewestSelection=false){
    ensurePickerV37();
    const dog=selectedDog(),dogs=state.data?.dogs||[],days=pickerDaysV393();
    if(!dog)return;
    const clock=bratislavaClockV95();
    if(!submittingV37&&(bellinBookingPreview()?[0,5,6].includes(new Date(clock.date+'T12:00:00Z').getUTCDay()):pickerWeekEndedV442(clock))){
      const nextMonday=smartShiftV199(smartMondayV199(clock.date),7);
      for(const date of selectedDatesV37)if(date<nextMonday){selectedDatesV37.delete(date);selectedTaxiByDateV91.delete(date);if(expandedTaxiDateV201===date)expandedTaxiDateV201=null;}
    }
    const dogWrap=$('bookingPickerDogWrapV37'),dogSelect=$('bookingPickerDogV37');
    dogWrap.classList.toggle('hidden',dogs.length<=1);
    dogSelect.disabled=submittingV37;dogSelect.innerHTML=(dogs.length===2?'<option value="both" '+(pairBookingV254?'selected':'')+'>Obaja psíkovia</option>':'')+dogs.map(d=>`<option value="${d.id}" ${!pairBookingV254&&Number(d.id)===Number(dog.id)?'selected':''}>${esc(d.name)}</option>`).join('');
    $('bookingPickerRangeV37').textContent=days.length?skDate(days[0].date)+' – '+skDate(days[days.length-1].date):'Najbližšie dva týždne';
    let choices=$('compactDogChoicesV437');
    if(!choices){choices=document.createElement('div');choices.id='compactDogChoicesV437';choices.setAttribute('role','group');choices.setAttribute('aria-label','Psík');dogWrap.append(choices);}
    choices.innerHTML=dogs.length===2?[['both','Obaja'],...dogs.map(d=>[String(d.id),d.name])].map(([id,label])=>'<button type="button" data-compact-dog="'+esc(id)+'" aria-pressed="'+String(dogSelect.value===id)+'" '+(submittingV37?'disabled':'')+'>'+esc(label)+'</button>').join(''):'';
    choices.querySelectorAll('button').forEach(button=>button.onclick=()=>{if(dogSelect.value===button.dataset.compactDog)return;dogSelect.value=button.dataset.compactDog;dogSelect.dispatchEvent(new Event('change'));});
    /* v281: renewal interest is offered only after a successful booking. */
    $('sharedPassChoiceV260')?.remove();

    updateBookingDeadlineNoticeV127();
    renderCompactSeedV437();
    const groups=[],today=clock.date;
    // Keep weekdays in place in the remaining partial row; remove only rows
    // whose tiles are all already hidden as elapsed in the Bellin overview.
    const {allRows,rows,bellinInline}=pickerVisibleCalendarRowsV545(days,clock,$('bookingPickerV37').hasAttribute('data-bellin-inline'));
    const thisMonth=today.slice(0,7);
    const expiredWeeks=allRows.filter(row=>row.month===thisMonth&&row.days.every(day=>day.date<=today)).length;
    const openingPreview=calendarOpeningPreviewV445(today,clock,state.data?.availability);
    const nextMonthHasDates=openingPreview.length>0||rows.some(row=>row.month>thisMonth&&row.days.some(day=>day.date>today));
    const showMonthHint=bellinInline&&expiredWeeks>=2&&nextMonthHasDates;
    const monthHint=()=>'<aside class="bellin-calendar-swipe-hint" data-bellin-month-hint><img src="customer-aria-welcome-v478.webp" alt="" width="64" height="64"><span>'+ (document.documentElement.lang==='en'?'Swipe left<br>to see the next month':'Potiahnite doľava<br>pre zobrazenie ďalšieho mesiaca')+'</span></aside>';

    let activeMonth='';
    for(const row of rows){
      const week=row.days,weekEnd=new Date(row.weekEnd+'T12:00:00Z'),currentWeek=row.kind==='current'&&row.firstForKind;
      if(activeMonth!==row.month){
        if(showMonthHint&&activeMonth===thisMonth)groups.push(monthHint());
        activeMonth=row.month;groups.push('<h3 class="calendar-month-v438" data-month="'+esc(row.month)+'">'+esc(calendarMonthNameV438(row.month))+'</h3>');
      }
      // All real available dates stay visible in one compact calendar.
      const monday=row.monday,friday=smartShiftV199(monday,4);
      const heading=''; // The month heading and the two existing reminders supply all context.
      groups.push(`<div class="booking-picker-week-v127 calendar-row-v438" data-calendar-kind="${row.kind}" data-week-from="${monday}" data-first-date="${week[0].date}" data-week-to="${row.weekEnd}"><div class="booking-picker-week-label-v127">${heading}</div><div class="booking-picker-future-body-v235">${calendarWeekLettersV438()}<div class="booking-picker-week-days-v127">${Array.from({length:(new Date(week[0].date+'T12:00:00Z').getUTCDay()+6)%7},()=>'<div class="calendar-empty-v438" aria-hidden="true"></div>').join('')}${week.map(d=>{
        const past=d.date<=today,showPast=bellinBookingPreview()&&past;
        const existing=!showPast&&pickerDogsV254().some(x=>bookingFor(x.id,d.date)),deadlineClosed=pickerDogsV254().some(x=>bookingDeadlineClosedV95(d.date,x)),closed=!showPast&&d.bookings_open===false,full=!showPast&&Number(d.available)<pickerDogsV254().length;
        const lateContact=(deadlineClosed||full)&&!existing&&!past&&!closed;
        const vaccineBlocked=pickerDogsV254().some(x=>!customerVaccinationsBookingEligibleV470(x,d.date));
        const disabled=!!existing||closed||past||vaccineBlocked;
        const selected=selectedDatesV37.has(d.date);
        const ownBookings=pickerDogsV254().map(x=>bookingFor(x.id,d.date)).filter(Boolean);
        const ownStatus=existing?(ownBookings.some(r=>r.status==='pending')?'pending':'approved'):'';
        const stateText=existing?(ownStatus==='pending'?'Čaká':'Schválené'):past?'Uplynulo':closed?'Zatvorené':vaccineBlocked?'Očkovanie':full?'Plno':deadlineClosed?'Napíšte nám':`${Math.max(0,Number(d.available)||0)} voľné`;
        const taxiToggle=selected?`<button type="button" class="booking-day-taxi-toggle-v201" data-taxi-toggle="${d.date}" aria-expanded="${expandedTaxiDateV201===d.date?'true':'false'}" data-taxi-selected="${(selectedTaxiByDateV91.get(d.date)||'none')!=='none'?'true':'false'}" aria-pressed="${(selectedTaxiByDateV91.get(d.date)||'none')!=='none'?'true':'false'}" aria-label="Taxi na ${esc(skDay(d.date))} ${esc(skDate(d.date))}">🚕${(selectedTaxiByDateV91.get(d.date)||'none')!=='none'?'<span class="taxi-indicator-v201"></span>':''}</button>`:'';
        const bellinTone=bellinBookingPreview()?(showPast?'past':closed?'closed':full&&!existing&&!vaccineBlocked?'full':''):'';
        return bookingDayMarkupV360(d,{selected,existing,lateContact,full,disabled,ownStatus,closed,stateText,taxiToggle,bellinTone});
      }).join('')}${Array.from({length:Math.max(0,5-(new Date(week[week.length-1].date+'T12:00:00Z').getUTCDay()))},()=>'<div class="calendar-empty-v438" aria-hidden="true"></div>').join('')}</div>${expandedTaxiDateV201&&week.some(d=>d.date===expandedTaxiDateV201)&&selectedDatesV37.has(expandedTaxiDateV201)?`<div class="booking-taxi-inline-v201" data-taxi-date="${expandedTaxiDateV201}"><p class="booking-taxi-inline-title-v201">🚕 Taxi · ${esc(skDay(expandedTaxiDateV201))} ${esc(skDate(expandedTaxiDateV201))}</p>${taxiChoicesV254(expandedTaxiDateV201)}</div>`:' '}</div></div>`);
    }
    mountCalendarMonthsV445($('bookingPickerDaysV37'),groups,openingPreview);
    $('bookingPickerDaysV37').querySelectorAll('[data-future-toggle]').forEach(b=>b.addEventListener('click',()=>{futureWeekExpandedV235=b.getAttribute('aria-expanded')!=='true';renderPickerV37()}));
    $('bookingPickerDaysV37').querySelectorAll('.booking-day-v37:not(:disabled)').forEach(btn=>btn.addEventListener('click',async()=>{
      if(checkingRenewalV157||submittingV37)return;
      bookingSuccessShowingV474=false;
      const date=btn.dataset.date;
      /* v281: selecting a date never opens a permanentka modal or makes an extra RPC. */
      if(btn.dataset.contact==='true'||(bellinBookingPreview()&&customerManagementClosedV314(date))){
        if(bellinBookingPreview()&&date<=bratislavaToday()){renderPickerV37();return;}
        if(!window.customerDesignKeepPickerForChat?.())closePickerV37();
        const requestedDogs=pickerDogsV254();
        const message=pairBookingV254
          ? `Dobrý deň, mám záujem o miesta na ${skDay(date)} ${skDate(date)} pre oboch psíkov (${requestedDogs.map(d=>d.name).join(' a ')}). Prosím o potvrdenie dostupnosti oboch miest.`
          : `Dobrý deň, prosím o dodatočnú rezerváciu pre ${dog.name} na ${skDay(date)} ${skDate(date)}.`;
        // Full days and D−1 19:00 contact never create a booking request.
        window.openCustomerLateBookingMessage?.(Number(dog.id),date,message,true);
        return;
      }
      const adding=!selectedDatesV37.has(date);
      if(!adding){
        removePickerDraftDay(date);
      }else{
        if(selectedDatesV37.size>=15){pickerErrorV95('Naraz môžete rezervovať najviac 15 dní. Ďalšie dni vyberte po odoslaní.');return;}
        selectedDatesV37.add(date);
        if(!selectedTaxiByDateV91.has(date))selectedTaxiByDateV91.set(date,'none');
      }
      renderPickerV37(adding);
    }));

    // Selected dates own the optional taxi disclosure; calendar tiles only select dates.
    $('bookingPickerTaxiSectionV91')?.classList.toggle('hidden',!selectedDatesV37.size);
    const selectedList=$('bookingPickerTaxiByDayV91'),selectedScroll=selectedList.scrollTop;
    const pilot=bellinBookingPreview(),revealNewest=pilot&&showNewestSelection;
    const taxiControl=document.activeElement;
    const taxiFocus=!revealNewest&&selectedList.contains(taxiControl) && taxiControl.matches('[data-taxi-toggle],[data-taxi-none],[data-taxi-mode]')
      ?[...taxiControl.attributes].filter(a=>a.name.startsWith('data-taxi-')).map(a=>[a.name,a.value]):null;
    selectedList.classList.add('design-selected-days');
    const selectedDates=[...selectedDatesV37];
    selectedList.innerHTML=selectedDaysMarkupV360(pilot?selectedDates.reverse():selectedDates.sort(),expandedTaxiDateV201);
    if(pilot){
      selectedList.querySelectorAll('[data-bella-remove-day]').forEach((button,index)=>button.onclick=()=>{
        if(submittingV37||!bellinBookingPreview()||!selectedDatesV37.has(button.dataset.bellaRemoveDay))return;
        const date=button.dataset.bellaRemoveDay;
        removePickerDraftDay(date);
        renderPickerV37();
        const remaining=selectedList.querySelectorAll('[data-bella-remove-day]');
        const focus=remaining[Math.min(index,remaining.length-1)]||$('bookingPickerDaysV37').querySelector('[data-date="'+date+'"]:not(:disabled)');
        focus?.focus({preventScroll:true});
      });
      // Offer renewal only on an explicit day selection, not on background
      // redraws. The existing modal handles consent and never purchases a pass.
      if(revealNewest&&!bellinDraftRenewalDog&&!submittingV37){
        const date=selectedDates[0];
        const dog=pickerDogsV254().find(d=>date&&bellinFutureExpiryV628(d,date));
        if(dog){
          const epoch=pickerEpochV157,account=state.session?.user?.id;
          requestAnimationFrame(async()=>{
            if(epoch!==pickerEpochV157||account!==state.session?.user?.id||!bellinBookingPreview()
              ||bellinDraftRenewalDog||submittingV37||!selectedDatesV37.has(date)
              ||!pickerDogsV254().some(d=>Number(d.id)===Number(dog.id))
              ||!bellinFutureExpiryV628(dog,date)||document.querySelector('#passRenewalModalV38:not(.hidden)'))return;
            bellinDraftRenewalDog=Number(dog.id);
            await window.showPostBookingPassChoicesV281?.([{dogId:dog.id,date,reason:'expiry',total:legacyPassRenewalTotalV299(dog.id)}]);
            if(pickerEpochV157===epoch&&state.session?.user?.id===account&&bellinBookingPreview()){
              renderPickerV37();
              if(selectedDatesV37.size)$('bookingPickerSubmitV37')?.focus({preventScroll:true});
            }
          });
        }
      }
    }
    $('bookingPickerDaysV37').querySelectorAll('[data-taxi-toggle],.booking-taxi-inline-v201').forEach(node=>node.remove());
    $('bookingPickerTaxiByDayV91').querySelectorAll('[data-taxi-toggle]').forEach(button=>button.addEventListener('click',()=>{
      const date=button.dataset.taxiToggle;
      expandedTaxiDateV201=expandedTaxiDateV201===date?null:date;
      renderPickerV37();
      const popup=$('bookingPickerTaxiByDayV91')?.querySelector('.calendar-taxi-popover-v438');
      if(popup){const box=popup.getBoundingClientRect(),nav=document.querySelector('.bottom-nav')?.getBoundingClientRect();if(nav&&box.bottom>nav.top-8)popup.classList.add('calendar-taxi-above-v438');}
    }));
    $('bookingPickerTaxiByDayV91').querySelectorAll('[data-taxi-none]').forEach(button=>button.addEventListener('click',()=>{const date=button.dataset.taxiDate,dogId=Number(button.dataset.taxiDog);if(!selectedDatesV37.has(date))return;if(pairBookingV254)pairTaxiV254.set(date+'|'+dogId,'none');else selectedTaxiByDateV91.set(date,'none');expandedTaxiDateV201=null;renderPickerV37();}));
    $('bookingPickerTaxiByDayV91').querySelectorAll('[data-taxi-mode]').forEach(button=>button.addEventListener('click',()=>{
      const date=button.dataset.taxiDate;
      if(!selectedDatesV37.has(date))return;
      const dogId=Number(button.dataset.taxiDog||dog.id),previously=pickerTaxiV254(date,dogId);
      const mode=compactPickerV459()&&!bellinBookingPreview()?button.dataset.taxiMode:previously===button.dataset.taxiMode?'none':button.dataset.taxiMode;
      if(pairBookingV254)pairTaxiV254.set(date+'|'+dogId,mode);
      else selectedTaxiByDateV91.set(date,mode);
      expandedTaxiDateV201=compactPickerV459()?date:null;
      renderPickerV37();
    }));
    const submit=$('bookingPickerSubmitV37'),count=selectedDatesV37.size;
    bookingSubmitPresentationV474(submit,count);
    $('sharedBookingReviewV257')?.remove();
    window.customerDesignPickerRender?.();
    window.ChvostikovoLocale?.refreshBooking?.($('bookingPickerV37'));
    selectedList.scrollTop=revealNewest?0:selectedScroll;
    if(taxiFocus?.length){
      const controls=[...selectedList.querySelectorAll('[data-taxi-toggle],[data-taxi-none],[data-taxi-mode]')];
      const date=taxiFocus.find(([key])=>['data-taxi-date','data-taxi-toggle'].includes(key))?.[1];
      const focus=controls.find(control=>taxiFocus.every(([key,value])=>control.getAttribute(key)===value))
        ||controls.find(control=>control.dataset.taxiToggle===date);
      focus?.focus({preventScroll:true});
      const row=focus?.closest('.design-selected-day');
      const directions=row?.querySelector('.taxi-directions-v459,.calendar-taxi-popover-v438');
      if(directions){
        const pane=selectedList.getBoundingClientRect(),area=row.getBoundingClientRect();
        if(area.top<pane.top||area.bottom>pane.bottom)selectedList.scrollTop+=area.top-pane.top;
      }
    }
  }

  function openPickerV37(preferredDogId=null,extraDate=null,inline=false){
    inline=inline&&bellinBookingPreview();
    if(submittingV37)return;
    const dogs=state.data?.dogs||[];
    const readySingle=(typeof preferredDogId==='number'&&Number.isInteger(preferredDogId))
      ?dogs.find(d=>Number(d.id)===preferredDogId&&customerVaccinationsBookingEligibleV470(d)):null;
    if(!inline&&!readySingle&&openBookingVaccineGateV307())return;
    $('sharedBookingReviewV257')?.remove();pairBookingV254=dogs.length===2&&!readySingle;pairTaxiV254.clear();pickerEpochV157++;
    if(readySingle){
      state.selectedDogId=Number(readySingle.id);
      renderDogSelector();renderPassSummary();renderDog();renderUpcoming();renderDays();
    }
    bookingSuccessShowingV474=false;
    bellinDraftRenewalDog=0;selectedDatesV37.clear();selectedTaxiByDateV91.clear();expandedTaxiDateV201=null;renewalCheckedDogV157=null;smartDaysDismissedV199=false;futureWeekExpandedV235=false;pickerErrorV95('');
    compactSeedPickerV437(pickerDaysV393(),extraDate);
    calendarMonthSelectionV445='';
    ensurePickerV37();
    const picker=$('bookingPickerV37');
    if(!inline&&picker.hasAttribute('data-bellin-inline')){
      // Extract the overview card first; the standalone picker must not live inside the inert overview.
      const nearest=$('designNearest');
      if(nearest&&picker.contains(nearest))picker.after(nearest);
      document.body.append(picker);
    }
    picker.toggleAttribute('data-bellin-inline',inline);
    renderPickerV37();
    $('bookingPickerV37').classList.remove('hidden');
    if(!inline)document.documentElement.classList.add('booking-picker-open-v37');
    $('bookingPickerV37').scrollTop=0;
    window.customerDesignPickerOpened?.();
    schedulePickerCutoffV442();
  }
  window.openBookingPickerV37=openPickerV37;
  window.closeBookingPickerV305=()=>{closePickerV37();window.customerDesignPickerClosed?.();};
  window.customerDesignOpenTaxi=(requestId,reservationId)=>openTaxiEditV201(requestId,reservationId);
  // Overview modal delegates to the same authenticated cancellation flow as the old booking card.
  window.customerDesignCancelBookingV428=(requestId,reservationId)=>{
    const button=document.createElement('button');
    button.dataset.request=String(requestId||'');button.dataset.reservation=String(reservationId||'');
    return cancelBooking(button);
  };
  window.customerDesignRefreshDeadline=()=>updateBookingDeadlineNoticeV127();
  window.customerOverviewBookingGuidanceV442=()=>{
    const clock=bratislavaClockV95(),from=smartMondayV199(clock.date),to=smartShiftV199(from,6);
    const next=updateBookingDeadlineNoticeV127(clock);
    const dogId=selectedDog()?.id;
    const missed=!next.hasFutureBooking&&!pickerWeekEndedV442(clock)&&!hasWeekBookingV337(from,to,dogId)&&!hasWeekBookingV337(next.from,next.to,dogId);
    const sundayAfterDeadline=new Date(clock.date+'T12:00:00Z').getUTCDay()===0&&clock.minutes>=1200;
    const remaining=Math.max(0,Math.round((Date.parse(next.deadline+'T12:00:00Z')-Date.parse(clock.date+'T12:00:00Z'))/86400000));
    const countdown=remaining===0?'Rezervujte dnes':remaining===1?'Na rezerváciu zostáva 1 deň':remaining<=4?`Na rezerváciu zostávajú ${remaining} dni`:`Na rezerváciu zostáva ${remaining} dní`;
    const deadlineText=remaining===0&&compactPickerV459()?'Rezervujte dnes do 20:00.':countdown+' · '+next.text.slice(next.text.indexOf('do nedele'));
    return {from,to,missed,dogId,dogName:(state.data?.dogs||[]).length>1?selectedDog()?.name||'':'',next:{...next,text:deadlineText,hidden:next.hidden||missed||sundayAfterDeadline}};
  };
  window.customerDesignRefreshCalendarV351=()=>renderPickerV37();
  window.customerDesignCanEditTaxi=row=>allowedTaxiEditV201(row);
  function closePickerV37(){if(submittingV37)return;clearTimeout(pickerCutoffTimerV442);pickerCutoffTimerV442=null;pickerEpochV157++;const picker=$('bookingPickerV37');picker?.classList.add('hidden');if(picker?.hasAttribute('data-bellin-inline')){picker.removeAttribute('data-bellin-inline');document.body.append(picker);}document.documentElement.classList.remove('booking-picker-open-v37');window.customerDesignPickerClosed?.();pickerErrorV95('');if(pendingPassRenewalV95){const renewal=pendingPassRenewalV95;pendingPassRenewalV95=null;setTimeout(()=>window.showPassRenewalAfterBookingV94?.(renewal.dogId,renewal.date),100)}}

  async function submitPickerV37(){
    const dog=selectedDog(),dates=[...selectedDatesV37].sort();
    if(!dog||!dates.length||submittingV37||checkingRenewalV157)return;
    if(dates.length>15){pickerErrorV95('Naraz môžete rezervovať najviac 15 dní. Ďalšie dni vyberte po odoslaní.');return;}
    const deadlineDates=dates.filter(date=>bookingDeadlineClosedV95(date,dog));
    if(deadlineDates.length){
      deadlineDates.forEach(date=>{selectedDatesV37.delete(date);selectedTaxiByDateV91.delete(date)});
      renderPickerV37();pickerErrorV95('Žiadosti na '+deadlineDates.map(skDate).join(', ')+' sa prijímajú najneskôr deň vopred do 19:00.',true);queueCustomerSync('bookings',0);return;
    }
    if(state.data?.shared_passes_enabled&&pickerDogsV254().some(d=>sharedDogBillingV260(d.id)))return submitSharedV260(dates);
    if(pairBookingV254)return submitPairV254(dates);
    if(!customerVaccinationsBookingEligibleV470(dog)){pickerErrorV95('Pred rezerváciou doplňte povinné očkovania.');return}
    const vaccineDates=dates.filter(day=>!customerVaccinationsBookingEligibleV470(dog,day));
    if(vaccineDates.length){vaccineDates.forEach(day=>{selectedDatesV37.delete(day);selectedTaxiByDateV91.delete(day)});renderPickerV37();pickerErrorV95('Pre vybrané dni aktualizujte očkovania.');return;}
    submittingV37=true;pickerErrorV95('');renderPickerV37();
    let ok=0,renewalDate=null;const failed=[],successDates=[];
    const acceptedBooking=(row,date)=>{
      const taxiMode=selectedTaxiByDateV91.get(date)||'none';
      if(window.customerBellinBookingPreview?.()===true){
        // A missing projection is not a quote. Only consume confirmed rows.
        if(!renewalDate&&row&&!row.planned_pass_request_id&&Number(row.projected_pass_total)>0&&Number(row.projected_entry_number)===Number(row.projected_pass_total))renewalDate=date;
        else if(!renewalDate&&row&&!row.planned_pass_request_id&&!row.pass_id&&!row.planned_entry_number&&
           (row.mode==='single'||row.entry_type==='single'||Object.hasOwn(row,'projected_entry_number')&&row.projected_entry_number===null)&&
           Number(dog.id)!==bellinDraftRenewalDog)renewalDate=date;
      }else if(row&&!row.planned_pass_request_id&&Number(row.projected_pass_total)>0&&Number(row.projected_entry_number)===Number(row.projected_pass_total))renewalDate=date;
      applyLocalBooking({data:row},{id:-(Date.now()+ok),dog_id:Number(dog.id),reservation_date:date,taxi_mode:taxiMode,status:'pending',can_manage:true},true);
      ok++;successDates.push(date);
    };
    if(dates.length>1){
      // One request; each day keeps the existing server validations and pass accounting.
      try{
        const response=await api({action:'request_bookings',dog_id:Number(dog.id),bookings:dates.map(date=>({date,taxi_mode:selectedTaxiByDateV91.get(date)||'none'}))});
        const data=response?.data||{},accepted=Array.isArray(data.bookings)?data.bookings:[],rejections=Array.isArray(data.failed)?data.failed:[];
        const acceptedByDate=new Map(accepted.filter(row=>row?.reservation_date).map(row=>[row.reservation_date,row]));
        const failedByDate=new Map(rejections.map(row=>[row?.date,String(row?.error||'Nepodarilo sa rezervovať.')]));
        for(const date of dates){
          if(acceptedByDate.has(date))acceptedBooking(acceptedByDate.get(date),date);
          else failed.push({date,error:failedByDate.get(date)||'Nepodarilo sa rezervovať.'});
        }
      }catch(e){for(const date of dates)failed.push({date,error:e.message||'Nepodarilo sa rezervovať.'})}
    }else{
      const date=dates[0];
      try{
        const response=await api({action:'request_booking',dog_id:Number(dog.id),reservation_date:date,taxi_mode:selectedTaxiByDateV91.get(date)||'none'});
        const row=response?.data||response?.booking||response?.request;if(!row||!Number(row.id)||String(row.reservation_date)!==date||Number(row.dog_id)!==Number(dog.id))throw Error('Výsledok rezervácie nie je úplný. Obnovte prehľad a skúste znova.');
        acceptedBooking(row,date);
      }catch(e){failed.push({date,error:e.message||'Nepodarilo sa rezervovať.'})}
    }
    try{if(ok){renderUpcoming();renderDays();renderMessages();renderPassSummary();queueCustomerSync('bookings',80)}}finally{submittingV37=false}
    if(failed.length){
      successDates.forEach(date=>{selectedDatesV37.delete(date);selectedTaxiByDateV91.delete(date)});
      if(renewalDate)pendingPassRenewalV95={dogId:Number(dog.id),date:renewalDate};
      renderPickerV37();
      const deadlineFailure=failed.some(x=>/20:00|uzavreli v nedeľu|zatvorené/i.test(x.error));
      const details=bookingFailureDetailsV392(failed);
      pickerErrorV95((ok?`Odoslané ${ok} z ${dates.length}. `:'')+'Nepodarilo sa: '+details,deadlineFailure);
      if(failed.some(x=>/očkov/i.test(x.error))){const box=$('bookingPickerErrorV95');if(box){const button=document.createElement('button');button.type='button';button.className='btn secondary';button.textContent='Upraviť očkovania';button.onclick=()=>{closePickerV37();openDogDetails('vaccinations',false,'photos')};box.append(button)}}
      queueCustomerSync('bookings',0);
      return;
    }
    if(!await finishBookingV474())return;
    if(renewalDate)setTimeout(()=>window.showPassRenewalAfterBookingV94?.(Number(dog.id),renewalDate),140);
  }

  function bookingRosterV37(day,ownDog,passState){
    const ownName=String(ownDog?.customer_name||ownDog?.name||'').trim();
    const ownPhoto=String(ownDog?.photo_url||'');
    const visible=day?.dogs||[];
    const ownIndex=visible.findIndex(x=>x.dog_id!=null?Number(x.dog_id)===Number(ownDog?.id):String(x.name||'').trim()===ownName);
    const own={name:ownName||'Váš psík',sex:ownDog?.sex,photo_url:ownPhoto};
    const otherVisible=visible.filter((_,index)=>index!==ownIndex);
    const anonymous=Math.max(0,Number(day?.anonymous_dogs||0)-(ownIndex<0?1:0));
    const row=(x,badge='')=>{const sex=x.sex==='male'?' dog-male-v100':x.sex==='female'?' dog-female-v100':' dog-neutral-v100';return `<span class="reserved-roster-row-v37">${x.photo_url?`<i class="reserved-roster-avatar-v37${sex}"><img src="${esc(x.photo_url)}" alt=""></i>`:`<i class="reserved-roster-avatar-v37${sex}">🐾</i>`}<b>${esc(x.name)}</b>${badge}</span>`};
    return `<details class="reserved-roster-v37"><summary>🐶 Pozrite si, s kým bude váš psík v škôlke...</summary><div>${row(own,passState)}${otherVisible.map(x=>row(x)).join('')}${Array.from({length:anonymous},()=>'<span class="reserved-roster-row-v37"><i class="reserved-roster-avatar-v37 dog-neutral-v100">🐾</i><b>Prihlásený škôlkar</b></span>').join('')}</div></details>`;
  }

  customerRenderers.upcoming=()=>{
    const root=$('upcomingBookings'),dog=selectedDog();if(!root)return;
    updateBookingDeadlineNoticeV127();
    if(!dog){root.innerHTML='';return}
    const ready=window.customerVaccinationsCompleteV96?window.customerVaccinationsCompleteV96(dog):true;
    // v307: the old disabled booking CTA is removed; the bottom + explains vaccination problems.
    root.innerHTML='';
    const h=document.querySelector('#bookingTab .booking-section-head h2');if(h)h.textContent='Moje rezervácie';
  };

  function reservationCardMarkupV360(r,byDate,multi){
      const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===Number(r.dog_id))||selectedDog();
      const day=byDate.get(r.reservation_date)||{},taxi=taxiLabel(r.taxi_mode),pending=r.status==='pending';
      const reservation=(state.data?.reservations||[]).find(x=>Number(x.id)===Number(r.reservation_id));
      const entrySummary=bookingEntrySummaryV326(r);
      const passState=entrySummary.label?`<span class="reserved-pass-v37${entrySummary.isPlanned?' reserved-pass-new-v134':''}"><svg class="design-entry-ticket" aria-hidden="true"><use href="#ci-ticket"/></svg> ${esc(entrySummary.label)}</span>`:'';
      const note=day.note&&!(day.bookings_open===false&&/^zatvorené$/i.test(String(day.note).trim()))?`<div class="reserved-note-v37">${esc(day.note)}</div>`:'';
      const sharedNote='';
      const linkedReservation=r.can_manage===false&&r.status==='approved'&&Number(r.reservation_id)>0;
      const cancel=(r.can_manage!==false||linkedReservation)?`<button class="cancel-booking-v37" type="button" aria-label="Zrušiť rezerváciu na ${esc(skDay(r.reservation_date))} ${esc(skDate(r.reservation_date))}" title="Zrušiť rezerváciu" data-request="${r._legacy||linkedReservation?'':r.id||''}" data-reservation="${r._legacy||linkedReservation?r.reservation_id||r.id:''}">× Zrušiť rezerváciu</button>`:'';
      const taxiText=taxiLabel(r.taxi_mode)||(r.taxi_change_status==='pending'?'🚕 Čaká na schválenie':'+ · 🚕 Pridať taxík');
      const taxiEdit=allowedTaxiEditV201(r)?`<button type="button" class="booking-taxi-pencil-v201${r.taxi_mode&&r.taxi_mode!=='none'?' design-has-taxi':''}" data-taxi-request="${r._legacy||r.can_manage===false?'':Number(r.id)}" data-taxi-reservation="${r._legacy||r.can_manage===false?Number(r.reservation_id):''}" aria-label="${r.taxi_mode&&r.taxi_mode!=='none'?'Upraviť taxi':'Pridať taxi'} na ${esc(skDay(r.reservation_date))} ${esc(skDate(r.reservation_date))}">${esc(taxiText)}${taxi||r.taxi_change_status==='pending'?'<span class="design-taxi-pencil" aria-hidden="true">✎</span>':''}</button>`:taxi?`<span class="design-existing-taxi">${esc(taxiText)}</span>`:'';
      const taxiPending=r.taxi_change_status==='pending'?'<span class="reserved-taxi-v37">🚕 Taxi čaká na schválenie</span>':'';
      const detail=taxiPending?`<div class="reserved-day-detail-v37">${taxiPending}</div>`:'';
      const approvedRoster=`<div class="reserved-day-meta-v37">${passState}${pending?'':bookingRosterV37(day,dog,'')}</div>`;
      return `<div class="card reserved-day-card-v37" data-date="${esc(r.reservation_date)}"><div class="reserved-day-top-v37"><div class="reserved-day-date-v37"><strong>${multi?esc(dog.name)+' · ':''}${esc(skDay(r.reservation_date))}</strong><span>${esc(skDate(r.reservation_date))}</span></div><div class="reserved-day-controls-v37"><span class="pill ${pending?'pending':'approved'}">${pending?'Čaká na schválenie':'Schválená'}</span></div></div><div class="design-reservation-actions">${taxiEdit}${cancel}</div>${approvedRoster}${detail}${sharedNote}${note}</div>`;

  }
  customerRenderers.days=()=>{
    const root=$('weekDays'),dog=selectedDog();if(!root)return;
    const days=state.data?.availability?.days||[],byDate=new Map(days.map(d=>[d.date,d]));
    const clock=overviewClock(),multi=(state.data?.dogs||[]).length===2,items=futureItems().filter(r=>dog&&(multi||Number(r.dog_id)===Number(dog.id))&&overviewDayVisible(r.reservation_date,clock));
    if(!items.length){root.innerHTML='<div class="card reserved-empty-v37"><svg class="reserved-empty-icon" aria-hidden="true"><use href="#ci-calendar"/></svg><span>Zatiaľ nemáte rezervovaný žiadny deň.</span><small>Kliknite na tlačidlo vyššie a vyberte si termín<br>pre vášho psíka.</small></div>';return}
    // Maintain the open roster while realtime updates replace the day cards.
    const openRosterDatesV209=new Set([...root.querySelectorAll('.reserved-day-card-v37[data-date]')].filter(card=>card.querySelector('.reserved-roster-v37[open]')).map(card=>card.dataset.date));
    root.innerHTML=items.map(r=>reservationCardMarkupV360(r,byDate,multi)).join('');
    root.querySelectorAll('.reserved-day-card-v37[data-date]').forEach(card=>{
      if(openRosterDatesV209.has(card.dataset.date))card.querySelector('.reserved-roster-v37')?.setAttribute('open','');
    });
    root.querySelectorAll('.cancel-booking-v37').forEach(btn=>btn.addEventListener('click',e=>{e.preventDefault();cancelBooking(btn)}));

    root.querySelectorAll('[data-taxi-request]').forEach(btn=>btn.addEventListener('click',e=>{e.preventDefault();openTaxiEditV201(btn.dataset.taxiRequest,btn.dataset.taxiReservation)}));
  };

  window.customerGuidePreviewV360=()=>{
    const dog=selectedDog();if(!dog)return null;
    const now=new Date(bratislavaToday()+'T12:00:00Z'),offset=(8-now.getUTCDay())%7||7;now.setUTCDate(now.getUTCDate()+offset);
    const dateAt=n=>{const d=new Date(now);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
    const dates=[dateAt(1),dateAt(9)],row={id:-360,reservation_id:-360,dog_id:dog.id,reservation_date:dateAt(2),status:'approved',taxi_mode:'none',can_manage:true,entry_type:'single'};
    // Two synthetic weeks use the actual calendar tile markup; no live data or handlers.
    const demoMonth=now.toISOString().slice(0,7);
    const weeks=[0,7].map(start=>'<div class="booking-picker-week-v127 calendar-row-v438"><div class="booking-picker-future-body-v235">'+calendarWeekLettersV438()+'<div class="booking-picker-week-days-v127">'+Array.from({length:5},(_,n)=>{
      const date=dateAt(start+n),closed=n===4&&start===7,full=n===3&&start===7,available=closed||full?0:n===2?2:9-n;
      return bookingDayMarkupV360({date},{selected:dates.includes(date),closed,full,disabled:closed,stateText:closed?'Zatvorené':full?'Plno':'Voľné: '+available}).replace('data-date="'+date+'"','data-guide-date="'+date+'" data-capacity-level="'+(closed?'closed':full?'full':available<=2?'limited':'free')+'"');
    }).join('')+'</div></div></div>').join('');
    const calendar='<div class="calendar-month-controls-v445"><span>Posuňte doľava pre ďalší mesiac</span></div><h3 class="calendar-month-v438">'+esc(calendarMonthNameV438(demoMonth))+'</h3>'+weeks;
    return {reservation:reservationCardMarkupV360(row,new Map(),(state.data?.dogs||[]).length===2),calendar,selected:selectedDaysMarkupV360(dates,dates[0],dog),dates};
  };

  function startV37(){
    ensurePickerV37();prepareSettingsV37();
    document.addEventListener('click',e=>{if(e.target?.closest('#dogSettingsBtnV36')){setTimeout(prepareSettingsV37,30);setTimeout(prepareSettingsV37,500)}});
    const settings=$('dogSettingsModalV36');if(settings)new MutationObserver(()=>{if(!settings.classList.contains('hidden'))setTimeout(prepareSettingsV37,20)}).observe(settings,{attributes:true,attributeFilter:['class']});
    renderUpcoming();renderDays();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(startV37,180));else setTimeout(startV37,180);
})();

/* preview consolidated: pass renewal + push lifecycle */
(function customerLifecyclePreview(){
  if(window.__chvostikovoCustomerLifecyclePreview)return;
  window.__chvostikovoCustomerLifecyclePreview=true;

  let bookingDogV38=0;

  function currentActivePassV38(dogId){
    const today=new Date().toISOString().slice(0,10);
    return (state.data?.passes||[]).find(p=>passAllowsDogV244(p,dogId)&&p.status==='active'&&Number(p.used_entries)<Number(p.total_entries)&&(!p.valid_until||p.valid_until>=today))||null;
  }
  function pendingPassV38(dogId){
    return (state.data?.pass_requests||[]).find(r=>passAllowsDogV244(r,dogId)&&r.status==='pending')||null;
  }
  function lastEntryReservedV38(dogId){
    const pass=currentActivePassV38(dogId);if(!pass)return false;
    const total=Number(pass.total_entries)||0;
    if(!total)return false;
    return futureItems().some(r=>{
      if(!passAllowsDogV244(pass,Number(r.dog_id)))return false;
      const projectedTotal=Number(r.projected_pass_total)||0,projectedEntry=Number(r.projected_entry_number)||0;
      const plannedTotal=Number(r.planned_pass_total)||0,plannedEntry=Number(r.planned_entry_number)||0;
      return (projectedTotal===total&&projectedEntry>=total)||(plannedTotal===total&&plannedEntry>=total);
    });
  }
  function ensureModalV38(){
    if(document.getElementById('passRenewalModalV38'))return;
    document.body.insertAdjacentHTML('beforeend','<div id="passRenewalModalV38" class="legal-modal hidden" role="dialog" aria-modal="true" aria-labelledby="passRenewalTitleV38"><div class="legal-card"><button id="passRenewalCloseV38" class="legal-close" type="button" aria-label="Zavrieť">×</button><div class="legal-kicker">Chvostíkovo</div><h2 id="passRenewalTitleV38">Posledný vstup z permanentky</h2><div class="legal-body"><p id="passRenewalDayV38"></p><p>Dajte nám vedieť tlačidlom nižšie.</p><p class="hint pass-renewal-validity-v38">Platnosť novej permanentky začne až jej prvým použitím.</p><p class="hint pass-interest-disclaimer-v44">Odoslaním záujmu nevzniká povinnosť platby ani automatický nákup permanentky. Ide iba o informáciu pre Chvostíkovo, že máte o novú permanentku záujem.</p></div><button id="passRenewalRequestV38" class="btn full" type="button">Mám záujem o novú permanentku</button><button id="passRenewalLaterV38" class="btn secondary full" type="button">Neskôr</button></div></div>');
    const close=()=>{
      const modal=$('passRenewalModalV38');
      if(modal&&!modal.hasAttribute('data-bellin-draft-renewal'))modal.classList.add('hidden');
    };
    document.getElementById('passRenewalCloseV38').addEventListener('click',close);
    document.getElementById('passRenewalLaterV38').addEventListener('click',close);
    document.getElementById('passRenewalModalV38').addEventListener('click',e=>{if(e.target===document.getElementById('passRenewalModalV38'))close()});
  }
  function showPromptV38(dogId,reservationDate){
    if(window.customerBellinBookingPreview?.()===true){
      if(!reservationDate||!dogId)return;
      const final=bellinProjectedFinalV628(dogId,reservationDate);
      if(final)return window.showPostBookingPassChoicesV281([{dogId,date:reservationDate,reason:'last',...final,confirmedFinal:true}]);
      const ended=bellinEndedPassRenewalV628(dogId),single=futureItems().find(r=>Number(r.dog_id)===dogId&&r.reservation_date===reservationDate);
      if(!ended||!single||single.planned_pass_request_id||single.pass_id||single.planned_entry_number||single.projected_entry_number||!(single.mode==='single'||single.entry_type==='single'||Object.hasOwn(single,'projected_entry_number')&&single.projected_entry_number===null))return;
      return window.showPostBookingPassChoicesV281([{dogId,date:reservationDate,reason:'single',total:ended.total,passId:ended.passId,endedKind:ended.kind}]);
    }
    if(!dogId||!lastEntryReservedV38(dogId)||renewalAlreadyPreparedV299(dogId,Number(currentActivePassV38(dogId)?.id)||0))return;
    const pass=currentActivePassV38(dogId),account=state.session?.user?.id;
    const lastDay=futureItems().find(r=>passAllowsDogV244(pass,Number(r.dog_id))&&r.reservation_date===reservationDate&&!r.planned_pass_request_id&&Number(r.projected_entry_number||r.planned_entry_number)===Number(r.projected_pass_total||r.planned_pass_total)&&Number(r.projected_pass_total||r.planned_pass_total)>0);
    if(!lastDay)return;
    state.selectedDogId=Number(dogId);ensureModalV38();
    const modal=document.getElementById('passRenewalModalV38'),button=document.getElementById('passRenewalRequestV38');
    const pilot=window.customerBellinBookingPreview?.()===true;
    modal.toggleAttribute('data-bellin-ordinary-aria',pilot);
    button.textContent=pilot?'Mám záujem':'Mám záujem o novú permanentku';
    $('passRenewalDayV38').textContent=`Rezervácia na ${skDay(reservationDate)} ${skDate(reservationDate)} využije posledný voľný vstup z aktuálnej permanentky. Máte záujem o novú?`;
    button.onclick=async()=>{if(button.disabled)return;if(state.session?.user?.id!==account){modal.classList.add('hidden');return}button.disabled=true;try{const row=await requestPass(legacyPassRenewalTotalV299(dogId),{dogId,renewal:true});if(row)modal.classList.add('hidden')}finally{button.disabled=false}};
    modal.classList.remove('hidden');
  }
  window.showPassRenewalAfterBookingV94=(dogId,date)=>{bookingDogV38=0;showPromptV38(Number(dogId)||0,date)};

  /* v281: reuse the existing one-dog renewal modal after confirmed booking. */
  async function requestPostBookingPassV293(dogIds,operationId,totalEntries=10){
    const account=state.session?.user?.id;
    if(!account)return null;
    if(totalEntries===20&&!dogIds.every(id=>legacyPassRenewalTotalV299(id)===20))throw new Error('20-vstupová permanentka nie je pre týchto psíkov dostupná.');
    const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/portal_request_pass_v244',{
      method:'POST',
      headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},
      body:JSON.stringify({p_dog_ids:dogIds,p_total_entries:totalEntries,p_operation_id:operationId})
    });
    const txt=await response.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(_){data=txt}
    if(!response.ok)throw new Error(data?.message||data?.error||'Záujem o permanentku sa nepodarilo odoslať.');
    if(state.session?.user?.id!==account)return null;
    const row=Array.isArray(data)?data[0]:data;
    if(!row||!Number(row.id))throw new Error('Záujem sa nepodarilo potvrdiť. Skúste znova.');
    state.data.pass_requests=state.data.pass_requests||[];
    if(!state.data.pass_requests.some(p=>Number(p.id)===Number(row.id)))state.data.pass_requests.unshift(row);
    renderPassSummary();renderDog();queueCustomerSync('bookings',0);
    return row;
  }
  window.showPostBookingPassChoicesV281=async function(choices){
    const account=state.session?.user?.id;
    if(!account||!Array.isArray(choices))return;
    for(const item of choices){
      if(state.session?.user?.id!==account)break;
      const dogId=Number(item.dogId);
      const dog=(state.data?.dogs||[]).find(d=>Number(d.id)===dogId);

      const wantsShared=Array.isArray(item.sharedDogIds)&&item.sharedDogIds.length===2&&item.reason==='single';
      const sharedDogs=wantsShared?item.sharedDogIds.map(id=>(state.data?.dogs||[]).find(d=>Number(d.id)===Number(id))).filter(Boolean):[];
      const expiry=item.reason==='expiry',pilotOffer=window.customerBellinBookingPreview?.()===true;
      const final=pilotOffer&&item.reason==='last'?bellinProjectedFinalV628(dogId,item.date,Number(item.passId)||0,item.confirmedFinal===true?Number(item.total):0):null;
      if(pilotOffer&&item.reason==='last'&&!final)continue;
      const ended=pilotOffer&&item.reason==='single'&&!wantsShared?bellinEndedPassRenewalV628(dogId):null;
      if(pilotOffer&&item.reason==='single'&&!wantsShared&&!ended)continue;
      const prepared=expiry?!pilotOffer||!dog||!bellinFutureExpiryV628(dog,item.date):
        renewalAlreadyPreparedV299(dogId,Number(item.passId)||0);
      if(!dog||!['last','single','expiry'].includes(item.reason)||wantsShared&&sharedDogs.length!==2||
         prepared||wantsShared&&sharedDogs.some(d=>renewalAlreadyPreparedV299(d.id,Number(item.passId)||0)))continue;
      const isShared=wantsShared&&sharedDogs.length===2;
      const renewalTotal=Number(final?.total??ended?.total??item.total)===20?20:10;
      const lastDog=isShared?sharedDogs.find(d=>Number(d.id)===Number(item.lastDogId)):null;
      if(isShared&&!lastDog)continue;
      const sharedNames=sharedDogs.map(d=>d.name).join(' a ');
      const stage=item.reason==='last'?'last-covered':'ended';
      const actualId=final?.passId||ended?.passId||(expiry?bellinFutureExpiryV628(dog,item.date)?.id:null)||(isShared?bellinProjectedFinalV628(Number(lastDog.id),item.date)?.passId:null);
      const actualPass=Number.isSafeInteger(Number(actualId))&&(state.data?.passes||[]).find(pass=>Number(pass.id)===Number(actualId));
      const dismissKey=pilotOffer?renewalOfferKeyV635(account,dogId,actualPass,stage):'';
      if(renewalOfferSeenV635(dismissKey))continue;
      await new Promise(resolve=>{
        ensureModalV38();
        const modal=$('passRenewalModalV38'),yes=$('passRenewalRequestV38'),
          later=$('passRenewalLaterV38'),close=$('passRenewalCloseV38');
        const title=$('passRenewalTitleV38'),day=$('passRenewalDayV38');
        const description=modal.querySelector('.legal-body>p:nth-child(2)');
        const hint=modal.querySelector('.pass-renewal-validity-v38');
        const disclaimer=modal.querySelector('.pass-interest-disclaimer-v44');
        let ariaMessage=null,ariaShell=null;
        const original={title:title.textContent,day:day.textContent,
          description:description?.textContent,hint:hint?.textContent,yes:yes.textContent,later:later.textContent,disclaimer:disclaimer?.textContent};
        const isLast=item.reason==='last';
        const pilot=window.customerBellinBookingPreview?.()===true;
        const postExpired=ended?.kind==='expired',postExhausted=ended?.kind==='exhausted';
        const afterLast=pilot&&!isShared&&item.reason==='single'&&lastEntryReservedV38(dogId);
        const ariaStyled=expiry||pilot&&(isLast||postExpired||postExhausted||afterLast||isShared);
        modal.toggleAttribute('data-bellin-ordinary-aria',pilot&&!ariaStyled);
        const opener=document.activeElement;
        const dogRecipient=pilot?(/^bella$/i.test(dog.name)?'Bellu':'psíka „'+dog.name+'“'):dog.name;
        title.textContent=isShared?'Nová spoločná permanentka: '+sharedNames+'?':isLast?'Posledný vstup z permanentky':expiry?'Termín mimo platnosti permanentky':'Nová permanentka pre '+dogRecipient+'?';
        day.textContent=isShared
          ?'Posledný vstup zo spoločnej permanentky na '+skDay(item.date)+' '+skDate(item.date)+' využije '+lastDog.name+'. '+dog.name+' má zatiaľ na tento deň jednorazový vstup.'
          :isLast?'Rezervácia pre '+dog.name+' na '+skDay(item.date)+' '+skDate(item.date)+' využije posledný voľný vstup z aktuálnej permanentky. Máte záujem o novú?'
          :expiry?'Na '+skDay(item.date)+' '+skDate(item.date)+ ' už permanentka nebude platiť, pretože jej skončila platnosť. '+((state.data?.dogs||[]).length>1?'Pre psíka „'+dog.name+'“ je to preto jednorazový vstup.':'Ide preto o jednorazový vstup.')
          :dog.name+' má na '+skDay(item.date)+' '+skDate(item.date)+' odoslanú jednorazovú rezerváciu.';
        if(description)description.textContent=isShared
          ?'Máte záujem o novú spoločnú '+renewalTotal+'-vstupovú permanentku pre oboch psíkov – '+sharedNames+'?'
          :isLast?(renewalTotal===20?'Máte záujem o novú 20-vstupovú permanentku?':'Dajte nám vedieť tlačidlom nižšie.')
          :'Máte záujem o novú '+renewalTotal+'-vstupovú permanentku pre '+dogRecipient+'?';
        if(expiry&&description)description.textContent='Máte záujem o novú permanentku?';
        if(hint)hint.textContent=isShared
          ?'Ak zvolíte Neskôr, '+lastDog.name+' využije posledný vstup z aktuálnej permanentky a '+dog.name+' zostane na jednorazovom vstupe.'
          :isLast?'Ak zvolíte Neskôr, rezervácia zostane na aktuálnej permanentke.':expiry?'Neskôr: ostane jednorazový vstup.':'Ak zvolíte Neskôr, rezervácia pre '+dogRecipient+' zostane jednorazová.';
        if(ariaStyled&&isLast){
          day.textContent='Touto rezerváciou využijete posledný vstup z permanentky.';
          if(description)description.textContent=renewalTotal===20?'Máte záujem o novú 20-vstupovú permanentku?':'Máte záujem o novú permanentku?';
          if(hint)hint.textContent='Ak zvolíte Neskôr, na túto návštevu sa použije posledný vstup z vašej permanentky.';
          if(document.documentElement.lang==='en'){
            title.textContent='Last visit on your pass';
            day.textContent='This reservation will use the last visit on your pass.';
            if(description)description.textContent=renewalTotal===20?'Are you interested in a new 20-visit pass?':'Are you interested in a new pass?';
            if(hint)hint.textContent='If you choose Later, this visit will use the last entry on your pass.';
          }
        }

        if(postExpired){
          title.textContent='Platnosť permanentky sa skončila';
          day.textContent='Platnosť predchádzajúcej permanentky sa skončila. Táto rezervácia je preto jednorazová.';
          if(description)description.textContent='Máte záujem o novú permanentku?';
          if(hint)hint.textContent='Neskôr: ostane jednorazový vstup.';
          if(document.documentElement.lang==='en'){title.textContent='Your previous pass expired';day.textContent='Your previous pass expired. This booking is a single visit.';if(description)description.textContent='Are you interested in a new pass?';if(hint)hint.textContent='Later: this remains a single visit.';}
        }
        // Use the existing authoritative reason/expiry check; an ordinary single visit does not prove a pass expired.
        if(pilot&&document.documentElement.lang!=='en'&&disclaimer)disclaimer.textContent='Záujem je nezáväzný, bez automatického nákupu či platby.';
        if(pilot&&!isShared&&document.documentElement.lang!=='en'){
          const date=skDay(item.date)+' '+skDate(item.date);
          const isBella=/^bella$/i.test(dog.name);
          if(isLast){
            day.textContent=dog.name+' využije posledný vstup z permanentky pri rezervácii na '+date+'.';
            if(hint)hint.textContent='Záujem je nezáväzný, bez automatického nákupu či platby. Ak zvolíte Neskôr, na túto návštevu sa použije posledný vstup z aktuálnej permanentky.';
          }else if(postExpired){
            day.textContent=(isBella?'Belle skončila platnosť permanentky.':'Platnosť permanentky pre '+dogRecipient+' sa skončila.')+' Rezervácia na '+date+' je jednorazová.';
            if(hint)hint.textContent='Záujem je nezáväzný, bez automatického nákupu či platby. Pri voľbe Neskôr zostane rezervácia jednorazová.';
          }else if(expiry){
            day.textContent='Na '+date+' už permanentka nebude platiť, pretože jej skončila platnosť. Ide preto o jednorazový vstup.';
            if(hint)hint.textContent='Záujem je nezáväzný, bez automatického nákupu či platby. Pri voľbe Neskôr zostane rezervácia jednorazová.';
          }else{
            day.textContent=dog.name+' má na '+date+' jednorazovú rezerváciu.';
            if(hint)hint.textContent=(afterLast?'Záujem je nezáväzný, bez automatického nákupu či platby. ':'')+'Pri voľbe Neskôr zostane rezervácia jednorazová.';
            if(disclaimer)disclaimer.textContent='Záujem je nezáväzný, bez automatického nákupu či platby.';
          }
          if(description)description.textContent='Máte záujem o permanentku na '+renewalTotal+' vstupov?';
        }
        yes.textContent=postExpired||expiry||pilot?'Mám záujem':'Mám záujem o permanentku';
        later.textContent='Neskôr';
        if(postExpired&&document.documentElement.lang==='en'){yes.textContent="I'm interested";later.textContent='Later';}
        if(ariaStyled&&isLast&&document.documentElement.lang==='en'){
          yes.textContent='I’m interested in a pass';later.textContent='Later';
        }

        if(expiry&&document.documentElement.lang==='en'){
          const date=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z'));
          title.textContent='Date outside your pass validity';
          day.textContent=dog.name+'’s pass will no longer be valid on '+date+'. It is currently a single visit.';
          if(description)description.textContent='Are you interested in a new pass?';
          if(hint)hint.textContent='Later: this remains a single visit.';
          if(disclaimer)disclaimer.textContent='Sending interest creates no payment obligation and does not buy a pass.';
          yes.textContent='I’m interested in a pass';
          later.textContent='Later';
        }
        if(pilot){
          const en=document.documentElement.lang==='en';
          title.textContent=en?'Pass renewal':'Obnova permanentky';
          if(final){
            const date=en?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z')):skDate(item.date);
            day.textContent=en?'Your booking on '+date+' will use the last visit on your pass.':'Rezerváciou na '+date+' využijete posledný vstup z permanentky.';
            if(description)description.textContent=en?'Are you interested in another '+renewalTotal+'-visit pass?':'Máte záujem o ďalšiu '+renewalTotal+'-vstupovú permanentku?';
            if(hint)hint.textContent=en?'This visit remains covered by the current pass.':'Táto návšteva zostáva pokrytá aktuálnou permanentkou.';
          }
          if(postExpired||postExhausted){
            day.textContent=postExpired?(en?'Your previous pass expired.':'Platnosť predchádzajúcej permanentky sa skončila.'):(en?'You used all visits on your previous pass.':'Využili ste všetky vstupy z predchádzajúcej permanentky.');
            if(description)description.textContent=en?'Would you like to renew your '+renewalTotal+'-visit pass?':'Máte záujem o obnovu '+renewalTotal+'-vstupovej permanentky?';
            if(hint)hint.textContent=en?'If you choose Later, the selected date remains a single visit.':'Ak vyberiete Neskôr, vybraný termín zostane jednorazovým vstupom.';
          }
          if(expiry&&!final&&!isShared){if(description)description.textContent=en?'Would you like to renew your '+renewalTotal+'-visit pass?':'Máte záujem o obnovu '+renewalTotal+'-vstupovej permanentky?';if(hint)hint.textContent=en?'If you choose Later, the selected date remains a single visit.':'Ak vyberiete Neskôr, vybraný termín zostane jednorazovým vstupom.';}
          if(disclaimer)disclaimer.textContent=en?'Interest is non-binding, without automatic purchase or payment.':'Záujem je nezáväzný, bez automatického nákupu či platby.';
          yes.textContent=en?'I’m interested':'Mám záujem';later.textContent=en?'Later':'Neskôr';
        }
        let done=false,busy=false;
        const operationId=crypto.randomUUID();
        const onBackdrop=e=>{if(e.target===modal)finish(true)};
        const onDraftKey=e=>{
          if(e.key==='Escape'){e.preventDefault();finish(true);return}
          if(e.key!=='Tab')return;
          if(busy){e.preventDefault();return}
          const first=close,last=yes;
          if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
          if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
        };
        const finish=(dismissed=false)=>{
          if(done||busy)return;
          if(dismissed===true&&state.session?.user?.id===account)renewalOfferDismissV635(dismissKey);
          done=true;modal.classList.add('hidden');
          modal.removeAttribute('data-bellin-draft-renewal');modal.removeAttribute('data-bellin-expiry-style');modal.removeAttribute('data-bellin-ordinary-aria');
          if(ariaMessage){
            disclaimer.before(...[day,description,hint].filter(Boolean));
            modal.querySelector('.legal-card').append(yes,later);
            ariaMessage.remove();if(ariaShell){const card=ariaShell.querySelector('.legal-card');if(card)ariaShell.before(card);ariaShell.remove();ariaShell=null;}
          }
          modal.removeEventListener('keydown',onDraftKey);
          modal.removeEventListener('click',onBackdrop);
          yes.onclick=later.onclick=close.onclick=null;
          title.textContent=original.title;day.textContent=original.day;
          if(description)description.textContent=original.description||'';
          if(hint)hint.textContent=original.hint||'';
          if(disclaimer)disclaimer.textContent=original.disclaimer||'';
          yes.textContent=original.yes;
          later.textContent=original.later;
          yes.disabled=later.disabled=close.disabled=false;
          if(ariaStyled){$('bookingSelectionTrayV498')?.fitBookingTrayV498?.();if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true});}
          resolve();
        };
        later.onclick=close.onclick=()=>finish(true);
        modal.addEventListener('click',onBackdrop);
        yes.onclick=async()=>{
          if(busy||state.session?.user?.id!==account||expiry&&(window.customerBellinBookingPreview?.()!==true||!bellinFutureExpiryV628(dog,item.date))||ended&&(!window.customerBellinBookingPreview?.()||bellinEndedPassRenewalV628(dogId)?.passId!==ended.passId)||final&&(!window.customerBellinBookingPreview?.()||bellinProjectedFinalV628(dogId,item.date,final.passId,item.confirmedFinal===true?final.total:0)?.passId!==final.passId)){finish();return}
          busy=true;yes.disabled=later.disabled=close.disabled=true;if(pilot)yes.setAttribute('aria-busy','true');
          try{
            const row=isLast
              ?await requestPass(renewalTotal,{dogId,showConfirmation:false,renewal:true})
              :await requestPostBookingPassV293(isShared?sharedDogs.map(d=>Number(d.id)):[dogId],operationId,renewalTotal);
            if(row){busy=false;finish();toast(isShared?'Záujem o novú spoločnú permanentku ('+sharedNames+') sme odoslali škôlke.':'Záujem o permanentku pre '+dog.name+' sme odoslali škôlke.')}
          }catch(e){toast(e.message||'Záujem sa nepodarilo odoslať.')}
          finally{yes.removeAttribute('aria-busy');busy=false;yes.disabled=later.disabled=close.disabled=false}
        };
        if(ariaStyled){
          ariaMessage=document.createElement('div');ariaMessage.className='bellin-renewal-message';
          const portrait=document.createElement('img');portrait.src='/customer-aria-welcome-v478.webp';
          portrait.alt='';portrait.width=52;portrait.height=52;
          const bubble=document.createElement('div');bubble.className='bellin-renewal-bubble';
          disclaimer.before(ariaMessage);
          ariaMessage.append(bubble);
          const renewalCard=modal.querySelector('.legal-card');ariaShell=document.createElement('div');ariaShell.className='bellin-renewal-shell';
          renewalCard.before(ariaShell);ariaShell.append(renewalCard,portrait);portrait.className='bellin-renewal-portrait';
          bubble.append(...[day,description,hint].filter(Boolean));
          const actions=document.createElement('div');actions.className='bellin-renewal-actions';
          actions.append(later,yes);bubble.append(actions);
          modal.setAttribute('data-bellin-draft-renewal','');if(expiry||postExpired)modal.setAttribute('data-bellin-expiry-style','');
          modal.addEventListener('keydown',onDraftKey);
        }
        modal.classList.remove('hidden');
        if(ariaStyled){$('bookingSelectionTrayV498')?.clearBellinLayerV604?.();later.focus({preventScroll:true});}
      });
    }
  };


  async function healPushV71(){
    if(window.ChvoNative?.active||customerWebPushMigratedV397())return false;
    if(document.visibilityState==='hidden'||!state?.session||!('serviceWorker' in navigator)||typeof Notification==='undefined'||Notification.permission!=='granted')return false;
    try{
      const reg=await navigator.serviceWorker.ready;
      let sub=await reg.pushManager.getSubscription();
      const remembered=localStorage.getItem('chvostikovo_push_enabled')==='1';
      if(!sub&&remembered)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(VAPID)});
      if(!sub)return false;
      await syncPushSubscriptionV75(sub);
      if(customerWebPushMigratedV397())return false;
      state.pushChecked=true;state.pushEnabled=true;
      localStorage.setItem('chvostikovo_push_enabled','1');
      applyPushToggle();
      return true;
    }catch(error){
      console.warn('Push subscription recovery failed',error?.message||error);
      return false;
    }
  }

  addCustomerHook('afterApi',(body)=>{
    if(body?.action==='request_booking')bookingDogV38=Number(body.dog_id)||0;
  });
  addCustomerHook('afterBootstrap',()=>{
    const dogId=bookingDogV38;bookingDogV38=0;
    if(dogId)setTimeout(()=>showPromptV38(dogId),120);
    setTimeout(healPushV71,80);
  });

  window.addEventListener('pageshow',()=>setTimeout(healPushV71,250));
  window.addEventListener('focus',()=>setTimeout(healPushV71,350));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(healPushV71,350)});

  const start=()=>{
    setTimeout(healPushV71,900);
    setTimeout(healPushV71,2600);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

/* v40: Android settings cleanup, reliable push toggle and scroll recovery */
(function customerAndroidSettingsV40(){
  if(window.__chvostikovoCustomerAndroidSettingsV40)return;
  window.__chvostikovoCustomerAndroidSettingsV40=true;
  let pushBusy=false;

  function removeDuplicateNotificationRow(){
    const controls=document.getElementById('customerLegalControlsV23');
    if(!controls)return;
    const rows=[...controls.querySelectorAll(':scope > .v23-consent-row')];
    rows.filter(row=>/upozornenia/i.test(row.textContent||'')).forEach(row=>row.remove());
  }

  function syncPushButtons(on){
    state.pushChecked=true;
    state.pushEnabled=!!on;
    localStorage.setItem('chvostikovo_push_enabled',on?'1':'0');
    for(const id of ['settingsPushToggleV37','pushToggle','pushToggleV23','bookingDockPushV485']){
      const b=document.getElementById(id);if(!b)continue;
      b.classList.toggle('active',!!on);
      b.classList.remove('syncing');
      b.setAttribute('aria-checked',on?'true':'false');
    }
  }

  async function actualPushState(){
    if(window.ChvoNative?.active)return !!await window.ChvoNative.ensurePush();
    if(customerWebPushMigratedV397())return false;
    if(!('serviceWorker' in navigator)||typeof Notification==='undefined')return false;
    if(Notification.permission!=='granted')return false;
    try{const reg=await navigator.serviceWorker.ready;return !!(await reg.pushManager.getSubscription())}catch(_){return false}
  }

  async function refreshPushState(){
    const on=await actualPushState();syncPushButtons(on);removeDuplicateNotificationRow();return on;
  }

async function togglePushDirect(btn){
  if(pushBusy)return;pushBusy=true;btn.disabled=true;
  try{
    if(window.ChvoNative?.active){await window.ChvoNative.togglePush(btn);syncPushButtons(state.pushEnabled);return;}
    if(!('serviceWorker'in navigator)||typeof Notification==='undefined')throw new Error('Tento telefón nepodporuje upozornenia v aplikácii.');
    const existing=await actualPushState();
    if(existing){
      const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
      if(sub){
        try{await fetch(PUSH_API,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+state.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({audience:'customer',action:'unsubscribe',endpoint:sub.endpoint})})}catch(_){}
        await sub.unsubscribe();
      }
      state.pushChecked=true;state.pushEnabled=false;if(state.data)state.data.push_subscription_active=false;
      localStorage.setItem('chvostikovo_push_enabled','0');syncPushButtons(false);toast('Upozornenia sú vypnuté.');return;
    }
    await enablePushForCurrentUserV75();syncPushButtons(true);toast('Upozornenia sú zapnuté.');
  }catch(e){const on=await actualPushState().catch(()=>false);state.pushChecked=true;state.pushEnabled=on;syncPushButtons(on);toast(e.message||'Upozornenia sa nepodarilo zmeniť.')}
  finally{pushBusy=false;btn.disabled=false;removeDuplicateNotificationRow()}
}
  function repairScrollLocks(){
    const settings=document.getElementById('dogSettingsModalV36');
    const picker=document.getElementById('bookingPickerV37');
    if(!settings||settings.classList.contains('hidden'))document.documentElement.classList.remove('settings-open-v36');
    if(!picker||picker.classList.contains('hidden'))document.documentElement.classList.remove('booking-picker-open-v37');
  }

  document.addEventListener('click',e=>{
    const pushBtn=e.target.closest?.('#settingsPushToggleV37,#bookingDockPushV485');
    if(pushBtn){
      e.preventDefault();e.stopImmediatePropagation();
      togglePushDirect(pushBtn);
      return;
    }
    if(e.target.closest?.('#privacyToggleV23')||e.target.closest?.('#privacyToggle')){
      setTimeout(removeDuplicateNotificationRow,0);setTimeout(removeDuplicateNotificationRow,250);setTimeout(removeDuplicateNotificationRow,900);
    }
    if(e.target.closest?.('#dogSettingsCloseV36')||e.target.closest?.('#bookingPickerCloseV37')||e.target.closest?.('#navBooking')||e.target.closest?.('#navDog')||e.target.closest?.('#navMessages')){
      setTimeout(repairScrollLocks,0);setTimeout(repairScrollLocks,250);
    }
  },true);

  function observeSettings(){
    const content=document.getElementById('dogSettingsContentV36');
    if(!content){setTimeout(observeSettings,120);return}
    new MutationObserver(()=>{removeDuplicateNotificationRow();repairScrollLocks()}).observe(content,{childList:true,subtree:true});
    const modal=document.getElementById('dogSettingsModalV36');
    if(modal)new MutationObserver(()=>{if(!modal.classList.contains('hidden')){removeDuplicateNotificationRow();refreshPushState()}else repairScrollLocks()}).observe(modal,{attributes:true,attributeFilter:['class']});
    removeDuplicateNotificationRow();refreshPushState();repairScrollLocks();
  }

  window.addEventListener('focus',()=>{repairScrollLocks();refreshPushState()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){repairScrollLocks();refreshPushState()}});
  window.addEventListener('pageshow',()=>{repairScrollLocks();setTimeout(refreshPushState,50)});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(observeSettings,180));else setTimeout(observeSettings,180);
})();

/* preview consolidated: profile support, hint and school rules */
(function customerProfileExperiencePreview(){
  if(window.__chvostikovoProfileExperiencePreview)return;
  window.__chvostikovoProfileExperiencePreview=true;

  let lateBookingContext=null;
  let supportReadInFlight=false;
  let supportLayout=null,supportSending=false;
  const chatSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7 18-4-7-7-4 18-7Z"/><path d="m10 14 11-11"/></svg>';

  function mount(){
    if(!$('supportChatBtnV52')){
      document.body.insertAdjacentHTML('beforeend',
        '<button id="supportChatBtnV52" class="support-chat-btn-v52 hidden" type="button" aria-label="Napíšte nám správu">'+chatSvg+'<span id="supportChatUnreadV52" class="support-chat-unread-v52 hidden"></span></button>'+
        '<div id="supportChatModalV52" class="legal-modal support-chat-modal-v52 hidden" role="dialog" aria-modal="true" aria-labelledby="supportChatTitleV52">'+
          '<div class="legal-card support-chat-card-v52">'+
            '<button id="supportChatCloseV52" class="legal-close" type="button" aria-label="Zavrieť">×</button>'+
            '<div class="support-chat-head-v180"><span id="supportChatStaffAvatarV180" class="support-chat-staff-avatar-v180" aria-hidden="true">🐾</span><div><h2 id="supportChatTitleV52">Chvostíkovo</h2><p id="bellinChatPresence" role="status" hidden></p></div><a id="supportChatCallV182" class="support-chat-call-v182 hidden" href="#" aria-label="Zavolať do Chvostíkova"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.3 3.8 8 3.2c.6-.1 1.1.2 1.4.7l1.2 2.8c.2.5.1 1-.3 1.4L8.8 9.5a15.7 15.7 0 0 0 5.7 5.7l1.4-1.5c.4-.4.9-.5 1.4-.3l2.8 1.2c.5.2.8.8.7 1.4l-.6 2.7c-.1.7-.7 1.2-1.4 1.2C10.7 19.9 4.1 13.3 4.1 5.2c0-.7.5-1.3 1.2-1.4Z"/></svg></a></div>'+
            '<div id="supportMessageThreadV52" class="message-thread support-message-thread-v52"></div>'+
            '<form id="supportMessageFormV52" class="form-stack support-message-form-v52">'+
              '<div><label for="supportMessageBodyV52">Správa</label><textarea id="supportMessageBodyV52" class="input" rows="1" maxlength="2000" placeholder="Napíšte správu pre Chvostíkovo…" required></textarea></div>'+
              '<button id="supportMessageSend" class="btn chat-send" type="submit" aria-label="Odoslať správu" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>'+
            '</form>'+
          '</div>'+
        '</div>');
      $('supportChatBtnV52').addEventListener('click',open);
      $('supportChatCloseV52').addEventListener('click',close);
      $('supportChatModalV52').addEventListener('click',e=>{if(e.target===$('supportChatModalV52'))close()});
      $('supportMessageFormV52').addEventListener('submit',send);
      supportLayout=createCompactChatLayout($('supportChatModalV52'),$('supportChatModalV52').firstElementChild,$('supportMessageThreadV52'),$('supportMessageBodyV52'));
      $('supportMessageBodyV52').addEventListener('input',()=>{$('supportMessageSend').disabled=supportSending||!$('supportMessageBodyV52').value.trim()});
      $('supportMessageBodyV52').addEventListener('focus',updateChatKeyboard);
      $('supportMessageBodyV52').addEventListener('blur',updateChatKeyboard);
      $('supportMessageSend').addEventListener('pointerdown',e=>e.preventDefault());
    }
    renderSupportThread();
    updateButton();
  }

  let bellinChatPresenceTimer=0;
  function bellinChatGreeting(daytime,en){
    return daytime?(en?'Hi! Need a hand? Tell me how I can help.':'Ahoj! Potrebuješ poradiť? Napíš mi správu, rada ti poradím.')
      :(en?'I’m away right now, but leave me a message. I’ll reply when I wake up in the morning.':'Momentálne tu nie som, ale kľudne mi napíš správu. Keď sa ráno zobudím, tak ti veľmi rada odpíšem.');
  }

  function refreshBellinChatPresence(){
    clearTimeout(bellinChatPresenceTimer);
    const minutes=overviewClock().minutes,daytime=minutes>=7*60&&minutes<21*60;
    if(window.customerBellinBookingPreview?.()===true){
      document.documentElement.dataset.bellinAvailable=String(daytime);
      if(!document.hidden)bellinChatPresenceTimer=setTimeout(refreshBellinChatPresence,60025-Date.now()%60000);
    }else delete document.documentElement.dataset.bellinAvailable;
    const modal=$('supportChatModalV52'),presence=$('bellinChatPresence');
    if(!presence)return;
    const enabled=modal?.hasAttribute('data-bellin-aria-chat');
    presence.hidden=!enabled;
    if(!enabled)return;
    const en=document.documentElement.lang==='en';
    const copy=daytime?(en?'Paws on the keyboard':'Labky na klávesnici')
      :(en?'I’m resting in my bed right now':'Momentálne oddychujem v peliešku');
    if(presence.textContent!==copy)presence.textContent=copy;
    presence.dataset.daytime=String(daytime);
    const welcome=$('supportMessageThreadV52')?.querySelector('[data-bellin-chat-welcome] p');
    if(welcome&&welcome.textContent!==bellinChatGreeting(daytime,en))welcome.textContent=bellinChatGreeting(daytime,en);

  }
  document.addEventListener('visibilitychange',refreshBellinChatPresence);
  window.refreshBellinChatPresence=refreshBellinChatPresence;

  function renderSupportStaffAvatarV180(){
    const avatar=$('supportChatStaffAvatarV180');if(!avatar)return;
    const aria=window.customerBellinBookingPreview?.()===true,modal=$('supportChatModalV52');
    modal?.toggleAttribute('data-bellin-aria-chat',aria);
    refreshBellinChatPresence();
    const title=$('supportChatTitleV52');
    if(title)title.textContent=aria?'Aria z Chvostíkova':'Chvostíkovo';
    const url=aria?'/customer-aria-welcome-v478.webp':String(state.data?.chat_staff_photo_url||'');
    const image=avatar.querySelector('img');
    const identity=value=>{try{const u=new URL(value,location.href);return u.origin+u.pathname}catch(_){return value}};
    if(url){if(!image||identity(image.src)!==identity(url))avatar.innerHTML='<img src="'+esc(url)+'" alt="Chvostíkovo">';}
    else if(image)avatar.textContent='🐾';
    avatar.classList.toggle('has-photo',!!url);
    const call=$('supportChatCallV182');
    if(call){
      const phone=String(state.data?.chat_staff_phone||'').trim();
      const tel=aria?'':phone.replace(/(?!^\+)\D/g,'');
      call.classList.toggle('hidden',!tel);
      if(tel)call.href='tel:'+tel;else call.removeAttribute('href');
    }
  }

  function renderSupportThread(){
    const root=$('supportMessageThreadV52');if(!root)return;
    renderSupportStaffAvatarV180();
    const rows=state.data?.messages||[];
    const previousTop=root.scrollTop,nearBottom=root.scrollHeight-root.scrollTop-root.clientHeight<90;
    root.classList.remove('hidden');
    const owner=String(state.session?.user?.id||'')+'|'+String(state.data?.conversation_id||'');
    if(root.dataset.owner!==owner){root.replaceChildren();root.dataset.owner=owner}
    const aria=$('supportChatModalV52')?.hasAttribute('data-bellin-aria-chat');
    let welcome=root.querySelector('[data-bellin-chat-welcome]');
    if(!aria&&welcome){welcome.remove();welcome=null;}
    if(!rows.length&&!aria){if(!root.querySelector('.message-empty'))root.innerHTML='<div class="message-empty">Zatiaľ tu nemáte žiadne správy.</div>';}
    else{
      root.querySelector('.message-empty')?.remove();
      const existing=new Map(Array.from(root.querySelectorAll(':scope > [data-message-id]'),e=>[e.dataset.messageId,e]));
      rows.forEach((m,i)=>{
        const key=String(m.id??('row-'+i));let bubble=existing.get(key);existing.delete(key);
        if(!bubble){bubble=document.createElement('div');bubble.dataset.messageId=key;bubble.innerHTML='<p></p><small></small>';}
        const cls='message-bubble '+(m.sender_role==='customer'?'mine':'');if(bubble.className!==cls)bubble.className=cls;
        const body=String(m.body||''),time=skTime(m.created_at);if(bubble.firstChild.textContent!==body)bubble.firstChild.textContent=body;if(bubble.lastChild.textContent!==time)bubble.lastChild.textContent=time;
        bubble.querySelector('.bellin-sender')?.remove();
        if(aria&&m.sender_role==='staff'){
          if(!bubble.querySelector('.bellin-chat-avatar-v591')){
            const avatar=document.createElement('img');avatar.className='bellin-chat-avatar-v591';avatar.src='/customer-aria-welcome-v478.webp';avatar.alt='';avatar.setAttribute('aria-hidden','true');avatar.width=32;avatar.height=32;bubble.firstChild.after(avatar);
          }
        }else bubble.querySelector('.bellin-chat-avatar-v591')?.remove();
        if(root.children[i]!==bubble)root.insertBefore(bubble,root.children[i]||null);
      });
      for(const bubble of existing.values())bubble.remove();
    }
    // Local introduction is not a staff message: it has no ID or API payload.
    if(aria){
      if(!welcome){
        welcome=document.createElement('div');welcome.className='bellin-chat-welcome';
        welcome.setAttribute('data-bellin-chat-welcome','');

        welcome.innerHTML='<img src="/customer-aria-welcome-v478.webp" alt="" width="32" height="32"><p></p>';
      }
      const en=document.documentElement.lang==='en',daytime=$('bellinChatPresence')?.dataset.daytime!=='false';
      if(welcome.lastElementChild.textContent!==bellinChatGreeting(daytime,en))welcome.lastElementChild.textContent=bellinChatGreeting(daytime,en);
      if(root.lastElementChild!==welcome)root.append(welcome);
    }
    requestAnimationFrame(()=>{root.scrollTop=nearBottom?root.scrollHeight:previousTop});
  }

  async function markRead(){
    if(supportReadInFlight||!state.data?.conversation_id)return;
    const unread=(state.data.messages||[]).some(m=>m.sender_role==='staff'&&!m.read_at);
    if(!unread)return;
    const ids=new Set((state.data.messages||[]).filter(m=>m.sender_role==='staff'&&!m.read_at).map(m=>m.id));
    supportReadInFlight=true;
    const account=state.session?.user?.id,conversation=state.data.conversation_id;
    try{
      await api({action:'mark_messages_read',conversation_id:Number(state.data.conversation_id)});
      if(state.session?.user?.id!==account||state.data?.conversation_id!==conversation)return;
      const stamp=new Date().toISOString();
      (state.data.messages||[]).forEach(m=>{if(ids.has(m.id))m.read_at=stamp});
      updateUnread();
    }catch(_){}finally{supportReadInFlight=false}
  }

  function updateChatKeyboard(){
    const modal=$('supportChatModalV52'),field=$('supportMessageBodyV52');
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    document.documentElement.toggleAttribute('data-bellin-keyboard',!!(ios&&modal?.hasAttribute('data-bellin-aria-chat')&&!modal.classList.contains('hidden')&&field===document.activeElement&&window.visualViewport&&visualViewport.height<window.innerHeight-110));
  }
  window.visualViewport?.addEventListener('resize',updateChatKeyboard);
  let supportPageScrollY=0;
  let supportOrigin=null;
  function open(){
    if(!$('supportChatModalV52').classList.contains('hidden'))return;
    supportOrigin={owner:state.session?.user?.id,inert:$('appView').inert,page:$('customerPassportPageV500'),focus:document.activeElement};
    if(!lateBookingContext)$('supportMessageBodyV52').value='';
    renderSupportThread();
    $('notificationPopup')?.classList.add('hidden');
    supportPageScrollY=window.scrollY||document.scrollingElement?.scrollTop||0;
    document.documentElement.style.setProperty('--support-chat-lock-top',(-supportPageScrollY)+'px');
    supportLayout.prepare();
    document.documentElement.classList.add('support-chat-open-v52');
    $('appView').inert=true;
    $('supportChatModalV52').classList.remove('hidden');
    refreshBellinChatPresence();
    window.customerDesignChatOpened?.({fromBookingPrompt:!!lateBookingContext});
    supportLayout.open();
    const greeting=$('supportMessageThreadV52').querySelector('[data-bellin-chat-welcome]');
    if(greeting){
      const key='bellin-greeting:'+state.session?.user?.id;
      try{
        if(!localStorage.getItem(key)){
          localStorage.setItem(key,'1');
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
            const copy=greeting.querySelector('p'),sentence=copy.textContent;
            const letters=Array.from(sentence,(letter,index)=>{
              const span=document.createElement('span');span.textContent=letter;
              span.style.animationDelay=index*19+'ms';return span;
            });
            copy.replaceChildren(...letters);
            letters.at(-1)?.addEventListener('animationend',()=>{
              if(copy.contains(letters[0]))copy.textContent=sentence;
            },{once:true});
          }
        }
      }catch{}
    }
    updateChatKeyboard();
    $('supportMessageSend').disabled=supportSending||!$('supportMessageBodyV52').value.trim();
    requestAnimationFrame(()=>{const root=$('supportMessageThreadV52');root.scrollTop=root.scrollHeight});
    updateButton();if(document.visibilityState==='visible')requestAnimationFrame(()=>{if(!$('supportChatModalV52').classList.contains('hidden'))void markRead();});
  }

  function close(discard=false){
    const origin=supportOrigin;
    if(!origin)return;
    supportOrigin=null;
    const restore=discard!==true&&!!origin.owner&&origin.owner===state.session?.user?.id&&
      (!origin.page||(origin.page.isConnected&&origin.page.passportCurrent?.()));
    $('supportChatModalV52').classList.add('hidden');updateChatKeyboard();const greeting=$('supportMessageThreadV52').querySelector('[data-bellin-chat-welcome] p');
    if(greeting?.childElementCount)greeting.textContent=greeting.textContent;
    clearTimeout(bellinChatPresenceTimer);
    document.documentElement.classList.remove('support-chat-open-v52');
    document.documentElement.style.removeProperty('--support-chat-lock-top');
    supportLayout?.close();
    $('appView').inert=!!(restore&&origin.inert);
    lateBookingContext=null;
    $('supportMessageBodyV52').value='';
    window.customerDesignChatClosed?.(restore);
    if(restore){
      if(origin.focus?.isConnected&&!origin.focus.closest('[inert]'))origin.focus.focus({preventScroll:true});
      const y=supportPageScrollY,tab=state.activeTab;
      requestAnimationFrame(()=>{if(!supportOrigin&&origin.owner===state.session?.user?.id&&state.activeTab===tab&&(!origin.page||origin.page.isConnected))window.scrollTo(0,y);});
    }
    updateButton();
  }
  window.discardSupportChatV632=()=>close(true);
  window.openCustomerSupportChatV176=open;
  window.openCustomerLateBookingMessage=(dogId,date,body,messageOnly=false)=>{
    mount();
    if(messageOnly&&window.customerBellinBookingPreview?.()){
      if(!state.session?.user?.id||customerSessionNeedsRefreshV357(state.session)||!state.data?.dogs?.some(d=>Number(d.id)===dogId))return;
    }
    lateBookingContext={dogId,date,messageOnly};
    $('supportMessageBodyV52').value=body;
    open();
  };

  async function send(e){
    e.preventDefault();
    const message=$('supportMessageBodyV52').value.trim();
    if(!message||supportSending)return;
    const btn=$('supportMessageSend');supportSending=true;
    try{
      if(btn)btn.disabled=true;
      const late=lateBookingContext?.messageOnly?null:lateBookingContext;
      const result=late
        ? await api({action:'request_late_booking',dog_id:late.dogId,reservation_date:late.date,message})
        : await api({action:'send_message',message,booking_request_id:null});
      const row=late?result?.data?.message:(result?.data?.message||result?.message||{id:-Date.now(),body:message,sender_role:'customer',created_at:new Date().toISOString()});
      if(!row)throw new Error('Správa sa nepodarila priradiť k rezervácii.');
      if(result?.data?.conversation_id)state.data.conversation_id=result.data.conversation_id;
      (state.data.messages||(state.data.messages=[])).push(row);
      $('supportMessageBodyV52').value='';
      supportLayout.resizeInput();
      renderMessages();
      renderSupportThread();
      supportLayout.latest();
      updateUnread();
      lateBookingContext=null;
      if(late){close();toast('Žiadosť o rezerváciu a správa boli odoslané na schválenie.');queueCustomerSync('bookings',80)}
      else{toast('Správa bola odoslaná.');queueCustomerSync('messages',80)}
    }catch(error){toast(error.message)}
    finally{supportSending=false;if(btn)btn.disabled=!$('supportMessageBodyV52').value.trim()}
  }

  function updateButton(){
    const btn=$('supportChatBtnV52');if(!btn)return;
    const appVisible=!!state.session&&!$('appView')?.classList.contains('hidden');
    const unread=(state.data?.messages||[]).some(m=>m.sender_role==='staff'&&!m.read_at);
    btn.classList.toggle('hidden',!appVisible||!unread||!$('supportChatModalV52')?.classList.contains('hidden'));
  }

  function refreshNav(){
    const nav=document.querySelector('.bottom-nav');
    if(!nav)return;
    $('navMessages')?.setAttribute('aria-hidden','true');
    $('navMessages')?.setAttribute('tabindex','-1');
  }

  async function activeTermsV55(force=false){
    return readActiveCustomerTermsV146(force);
  }

  function ensureRulesUiV55(){
    if(!$('schoolRulesModalV55')){
      document.body.insertAdjacentHTML('beforeend','<div id="schoolRulesModalV55" class="legal-modal hidden" role="dialog" aria-modal="true" aria-labelledby="schoolRulesTitleV55"><div class="legal-card terms-card"><button id="schoolRulesCloseV55" class="legal-close" type="button" aria-label="Zavrieť">×</button><div class="legal-kicker">Chvostíkovo</div><h2 id="schoolRulesTitleV55">Podmienky škôlky</h2><div class="legal-confirmation-meta school-rules-meta"><span id="schoolRulesVersionV55"></span><span id="schoolRulesAcceptedV55" class="hidden"></span></div><div class="school-rules-scroll-v595" tabindex="0"><div id="schoolRulesBodyV55" class="legal-body terms-body school-rules-body-v55"></div><div id="schoolRulesHistoryV141" class="terms-history-container"></div></div><button id="schoolRulesDoneV55" class="btn full" type="button">Zavrieť</button></div></div>');
      const modal=$('schoolRulesModalV55');
      const close=()=>{modal.classList.add('hidden');const focusTarget=($('bookingDockSettingsV485')||$('menuRules'));focusTarget?.focus({preventScroll:true})};
      document.addEventListener('keydown',e=>{if(!modal.hasAttribute('data-confirmed-sheet')||modal.classList.contains('hidden'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}if(e.key!=='Tab')return;const focusable=[...modal.querySelectorAll('button:not([disabled]),summary,[tabindex="0"]')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!modal.contains(document.activeElement)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();first?.focus()}},true);
      document.addEventListener('focusin',e=>{if(modal.hasAttribute('data-confirmed-sheet')&&!modal.classList.contains('hidden')&&!modal.contains(e.target))$('schoolRulesCloseV55')?.focus({preventScroll:true})});
      $('schoolRulesCloseV55').addEventListener('click',close);
      $('schoolRulesDoneV55').addEventListener('click',close);
      $('schoolRulesModalV55').addEventListener('click',e=>{if(e.target===$('schoolRulesModalV55'))close()});
    }
  }

  function formatSchoolTermsV102(text){
    const chunks=String(text||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean);
    let html='';
    for(let i=0;i<chunks.length;i++){
      const heading=chunks[i];
      if(/^\d+\.\s+/.test(heading)){
        let body='';
        while(i+1<chunks.length&&!/^\d+\.\s+/.test(chunks[i+1]))body+=(body?'\n\n':'')+chunks[++i];
        const paragraphs=(typeof termParagraphsV106==='function'?termParagraphsV106(body):[body]).filter(Boolean);
        html+='<section class="terms-point-v97"><strong>'+esc(heading)+'</strong>'+paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'</section>';
      }else{
        html+='<p class="terms-loose-v97">'+esc(heading)+'</p>';
      }
    }
    return html;
  }

  async function openRulesV55(){
    ensureRulesUiV55();
    const modal=$('schoolRulesModalV55'),body=$('schoolRulesBodyV55'),title=$('schoolRulesTitleV55'),accepted=$('schoolRulesAcceptedV55'),version=$('schoolRulesVersionV55'),history=$('schoolRulesHistoryV141');
    const dogId=Number(selectedDog()?.id||0),account=state.session?.user?.id;
    if(!account||modal.dataset.loading==='true')return;
    modal.dataset.loading='true';
    const trigger=$('menuRules');trigger?.setAttribute('aria-busy','true');
    modal.querySelector('.terms-current-pdf')?.remove();
    modal.removeAttribute('data-confirmed-sheet');body.replaceChildren();history.replaceChildren();version.textContent='';accepted.textContent='';accepted.classList.add('hidden');
    const request=String(Number(modal.dataset.request||0)+1);modal.dataset.request=request;
    const current=()=>modal.dataset.request===request&&state.session?.user?.id===account&&Number(selectedDog()?.id||0)===dogId;
    try{
      const doc=await activeTermsV55();
      if(!current())return;
      const reading=window.ChvostikovoLegalENV411?.view(doc)||doc;
      title.textContent=reading?.title||'Podmienky škôlky';
      body.innerHTML=formatSchoolTermsV102(reading?.body||'Pravidlá škôlky momentálne nie sú dostupné.');
      if(reading?.__englishReadingTranslation){
        const note=document.createElement('p');note.className='terms-translation-note-v411';
        note.textContent=window.ChvostikovoLegalENV411.notice;body.prepend(note);
      }
      if(doc?.version)version.textContent='Verzia '+termsVersionLabel(doc.version);
      const [row,versions]=await Promise.all([
        dogId&&doc?.version?window.readCustomerTermsAcceptance(dogId,doc.version).catch(()=>null):null,
        dogId?window.renderCustomerTermsHistory?.(history,dogId):null
      ]);
      if(!current())return;
      const date=customerLegalDateTime(row?.accepted_at);
      if(date){
        accepted.textContent='Potvrdené dňa '+date;accepted.classList.remove('hidden');modal.setAttribute('data-confirmed-sheet','');
        const list=history.querySelector('details');if(list){list.open=true;
          if(window.customerBellinBookingPreview?.()===true){
            const compact=document.createElement('div');compact.className='terms-history terms-history-compact';
            // Never assume history order. Move the original controls, including
            // their request, dog, account and PDF integrity checks, exactly once.
            const matches=versions?.filter(v=>v.terms_version===doc.version&&Date.parse(v.accepted_at)===Date.parse(row.accepted_at)&&
              (!doc.document_hash||v.document_hash===doc.document_hash));
            const currentIndex=matches?.length===1?versions.indexOf(matches[0]):-1;
            for(const [index,item] of list.querySelectorAll(':scope>.terms-history-row').entries()){
              const [heading,confirmation]=item.children;
              if(index===currentIndex){
                heading.remove();confirmation.remove();
                const currentPdf=document.createElement('div');currentPdf.className='terms-history-compact terms-current-pdf';
                currentPdf.append(item);modal.querySelector('.school-rules-scroll-v595').before(currentPdf);
                continue;
              }
              const meta=document.createElement('div');meta.className='terms-history-meta';
              meta.append(heading,confirmation);item.prepend(meta);compact.append(item);
            }
            if(compact.childElementCount)list.replaceWith(compact);else list.remove();
          }
        }
      }
      modal.classList.remove('hidden');
      body.scrollTop=0;modal.querySelector('.school-rules-scroll-v595').scrollTop=0;$('schoolRulesCloseV55')?.focus({preventScroll:true});
    }catch(_){
      if(current()){
        title.textContent='Podmienky škôlky';body.textContent='Pravidlá sa nepodarilo načítať.';
        modal.classList.remove('hidden');$('schoolRulesCloseV55')?.focus({preventScroll:true});
      }
    }finally{modal.dataset.loading='false';trigger?.removeAttribute('aria-busy')}
  }
  window.openCustomerRulesV55=openRulesV55;

  function polishMenuV55(){
    const btn=$('dogSettingsBtnV36');
    if(btn){btn.setAttribute('aria-label','Nastavenia');btn.title='Nastavenia'}
    const modal=$('dogSettingsModalV36'),title=$('dogSettingsTitleV36');
    if(title){
      const section=modal&&!modal.classList.contains('hidden')?modal.dataset.section:'';
      title.textContent=section==='notifications'?'Upozornenia':'Nastavenia';
    }
  }

  addCustomerHook('afterRenderMessages',()=>{renderSupportThread();if(!$('supportChatModalV52')?.classList.contains('hidden')&&document.visibilityState==='visible')markRead()});
  addCustomerHook('afterUpdateUnread',()=>{
    const count=(state.data?.messages||[]).filter(m=>m.sender_role==='staff'&&!m.read_at).length;
    const badge=$('supportChatUnreadV52');
    if(badge){badge.textContent=count>99?'99+':String(count);badge.classList.toggle('hidden',!count)}
    $('supportChatBtnV52')?.setAttribute('aria-label',count?'Správy, neprečítané: '+count:'Správy');
    updateButton();
  });

  addCustomerHook('afterSwitchTab',()=>{updateButton();refreshNav()});

  addCustomerHook('afterRenderStaff',()=>{refreshNav()});
  addCustomerHook('afterRenderDog',()=>{
    updateButton();

    refreshNav();
    setTimeout(()=>{ensureRulesUiV55();polishMenuV55()},0);
  });

  const start=()=>{
    mount();
    updateUnread();
    updateButton();

    refreshNav();
    ensureRulesUiV55();
    polishMenuV55();
    activeTermsV55().catch(()=>{});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

/* v470: no unsolicited vaccination renewal modal. Render the overview card instead. */
window.showVaccinationRenewalV104=()=>window.customerVaccineRenewalRefreshV470?.();

/* v105: iOS-safe vaccination proof selection and upload */
let vaccinationProofStageEpochV143=0;
let vaccinationProofUploadInFlightV143=null;
function clearVaccinationProofStageV104(){
  vaccinationProofStageEpochV143++;
  vaccinationProofFilesV104=[];
  vaccinationProofReplaceModeV104=false;
  window.__vaccinationProofProcessingV105=false;
}
function applyDogDetailsModeV96(mode='details',mandatory=false){
  if(mode==='vaccinations'&&mandatory&&dogDetailsModeV96!=='vaccinations')vaccineWizardViewV470='photos';
  dogDetailsModeV96=mode==='vaccinations'?'vaccinations':'details';
  dogDetailsMandatoryV96=!!mandatory;
  if(dogDetailsModeV96==='vaccinations'){
    window.__vaccinationFlowTouchedV105=true;
    try{sessionStorage.setItem('chvostikovo_vacc_flow_touched_v105','1')}catch(_){}
  }
  $('dogBasicFieldsV96')?.classList.toggle('hidden',dogDetailsModeV96!=='details');
  $('dogVaccinationFieldsV96')?.classList.toggle('hidden',dogDetailsModeV96!=='vaccinations');
  if($('dogDetailsTitle'))$('dogDetailsTitle').textContent=dogDetailsModeV96==='vaccinations'?'Očkovania':'Údaje psíka';
  $('dogDetailsClose')?.classList.toggle('hidden',dogDetailsMandatoryV96);
  $('dogVaccinationsLaterV413')?.classList.toggle('hidden',dogDetailsModeV96!=='vaccinations'||customerVaccinationsCompleteV96(selectedDog()));
  $('dogDetailsModal')?.setAttribute('data-mode',dogDetailsModeV96);
  syncVaccineWizardV470();
  const modal=$('dogDetailsModal');
  if(modal?.contains(document.activeElement))document.activeElement.blur();
  const resetScroll=()=>{if(!modal)return;modal.scrollTop=0;const card=modal.querySelector('.dog-details-card');if(card)card.scrollTop=0;const form=$('dogForm');if(form)form.scrollTop=0};
  resetScroll();requestAnimationFrame(resetScroll);
}
function v105BlobToDataUrl(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||''));
    reader.onerror=()=>reject(new Error('Fotografiu sa nepodarilo načítať.'));
    reader.readAsDataURL(blob);
  });
}
function v105CanvasBlob(canvas,quality){
  return new Promise((resolve,reject)=>canvas.toBlob(
    blob=>blob?resolve(blob):reject(new Error('Fotografiu sa nepodarilo skonvertovať.')),
    'image/jpeg',quality
  ));
}
async function v105DecodeImage(file){
  if(typeof createImageBitmap==='function'){
    try{
      const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
      if(bitmap?.width&&bitmap?.height)return {source:bitmap,width:bitmap.width,height:bitmap.height,close:()=>{try{bitmap.close()}catch(_){}}};
    }catch(_){}
    try{
      const bitmap=await createImageBitmap(file);
      if(bitmap?.width&&bitmap?.height)return {source:bitmap,width:bitmap.width,height:bitmap.height,close:()=>{try{bitmap.close()}catch(_){}}};
    }catch(_){}
  }
  const url=await v105BlobToDataUrl(file);
  const img=new Image();
  await new Promise((resolve,reject)=>{
    img.onload=resolve;
    img.onerror=()=>reject(new Error('Tento formát fotografie sa nepodarilo načítať. Skúste použiť Fotoaparát.'));
    img.src=url;
  });
  if(!img.naturalWidth||!img.naturalHeight)throw new Error('Fotografia nemá platné rozmery.');
  return {source:img,width:img.naturalWidth,height:img.naturalHeight,close:()=>{}};
}
// UI preflight only. Decode/re-encode and server validation still decide what can be stored.
function v105VaccinationPhotoCandidate(file){
  if(!file)return false;
  const type=String(file.type||'').trim().toLowerCase().split(';',1)[0].trim();
  const ext=String(file.name||'').trim().toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if(ext&&!/^(?:jpe?g|jfif|png|webp|heic|heif)$/.test(ext))return false;
  // Some iPhone pickers and camera captures do not supply a specific MIME type.
  return !type||type==='application/octet-stream'||/^image\/(?:jpeg|jpg|pjpeg|png|x-png|webp|heic(?:-sequence)?|heif(?:-sequence)?)$/.test(type);
}
function v105VaccinationPhotoTypeMessage(){
  return document.documentElement.lang==='en'
    ?'Choose a JPG, PNG, WebP or HEIC photo, or take a photo with the camera. PDFs and documents are not supported.'
    :'Vyberte fotku JPG, PNG, WebP alebo HEIC, prípadne použite fotoaparát. PDF ani dokumenty nie sú podporované.';
}
async function v105PrepareProof(file){
  if(!file)throw new Error('Fotografia sa nenašla.');
  if(!v105VaccinationPhotoCandidate(file))throw new Error(v105VaccinationPhotoTypeMessage());
  window.__customerPhotoDecodeV88=true;
  let decoded=null;
  try{
    decoded=await v105DecodeImage(file);
    const ratio=Math.min(1,1280/Math.max(decoded.width,decoded.height));
    const w=Math.max(1,Math.round(decoded.width*ratio)),h=Math.max(1,Math.round(decoded.height*ratio));
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw new Error('Fotografiu sa nepodarilo spracovať.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(decoded.source,0,0,w,h);
    let quality=.78,blob=await v105CanvasBlob(canvas,quality);
    while(blob.size>850000&&quality>.50){quality=Math.max(.50,quality-.08);blob=await v105CanvasBlob(canvas,quality)}
    if(blob.size>1150000)throw new Error('Fotografia je príliš veľká. Skúste ju odfotiť znova.');
    const dataUrl=await v105BlobToDataUrl(blob);
    if(!/^data:image\/jpeg;base64,/.test(dataUrl))throw new Error('Fotografiu sa nepodarilo pripraviť.');
    return {name:String(file.name||'fotografia.jpg'),dataUrl,size:blob.size};
  }finally{
    try{decoded?.close?.()}catch(_){}
    window.__customerPhotoDecodeV88=false;
  }
}
// Keep unchanged image nodes and signed-URL sources through upload/status renders.
function reconcileVaccProofNodesV259(root,dogId,entries,create){
  const scope=String(state.session?.user?.id||'')+'|'+String(dogId);
  if(root.dataset.proofScope!==scope){root.replaceChildren();root.dataset.proofScope=scope}
  const existing=new Map([...root.children].map(el=>[el.dataset.proofKey,el]));
  const wanted=entries.map(entry=>{
    const key=String(entry.key),el=existing.get(key)||create(entry);
    el.dataset.proofKey=key;entry.update(el);return el;
  });
  const keep=new Set(wanted);
  [...root.children].forEach(el=>{if(!keep.has(el))el.remove()});
  wanted.forEach((el,i)=>{if(root.children[i]!==el)root.insertBefore(el,root.children[i]||null)});
}
function updateVaccProofImageV259(img,proof){
  const url=String(proof?.image_url||''),identity=String(proof?.storage_path||url.split('?')[0]);
  if(img.dataset.proofImage!==identity){img.src=url;img.dataset.proofImage=identity}
}
function renderVaccinationProofsV104(dogId=Number(selectedDog()?.id||0)){
  const current=$('vaccProofCurrentV104'),staged=$('vaccProofStagedV104'),count=$('vaccProofCountV104'),msg=$('vaccProofMessageV104');
  if(!current||!staged||!count)return;
  const proofs=vaccinationProofsForDogV104(dogId);
  count.textContent=String(proofs.length);
  const editing=dogDetailsModeV96==='vaccinations'&&vaccineWizardViewV470==='photos';
  if(proofs.length){
    current.classList.remove('vacc-proof-empty-wrap-v105');
    reconcileVaccProofNodesV259(current,dogId,proofs.map((proof,i)=>({key:proof.id,update(tile){
      const button=tile.querySelector('.vacc-proof-thumb-v104'),remove=tile.querySelector('.vacc-proof-delete-v470');
      button.dataset.proofIndex=String(i);
      const img=button.querySelector('img');updateVaccProofImageV259(img,proof);img.alt='Očkovací preukaz '+(i+1);
      button.querySelector('span').textContent='Foto '+(i+1);
      button.onclick=()=>openVaccinationProofViewerV104(vaccinationProofsForDogV104(dogId).find(p=>Number(p.id)===Number(proof.id))?.image_url);
      remove.classList.toggle('hidden',!editing);remove.disabled=!!window.__vaccinationProofProcessingV105||!!vaccinationProofUploadInFlightV143||vaccProofEditBusyV244;
      remove.setAttribute('aria-label','Vymazať fotografiu '+(i+1));remove.onclick=()=>deleteVaccProofV392(Number(proof.id),dogId);
    }})),()=>{
      const tile=document.createElement('div');tile.className='vacc-proof-row-v470';tile.innerHTML='<button class="vacc-proof-thumb-v104" type="button"><img><span></span></button><button type="button" class="vacc-proof-delete-v470 hidden" aria-label="Vymazať fotografiu">×</button>';return tile;
    });
  }else{
    current.classList.add('vacc-proof-empty-wrap-v105');
    current.innerHTML='<p class="vacc-proof-empty-v470">Zatiaľ nemáte uloženú fotografiu.</p>';
  }
  const busy=window.__vaccinationProofProcessingV105===true||!!vaccinationProofUploadInFlightV143;
  const retry=vaccinationProofFilesV104.length>0&&!busy;
  const replace=$('vaccProofReplaceV104');if(replace){replace.classList.toggle('hidden',!editing||!retry);replace.disabled=busy;replace.textContent='Skúsiť nahratie znova'}
  staged.classList.toggle('hidden',!vaccinationProofFilesV104.length);
  staged.innerHTML=vaccinationProofFilesV104.length?'<div class="vacc-proof-stage-title-v104">Vybrané nové fotografie</div><div class="vacc-proof-grid-v104">'+vaccinationProofFilesV104.map((item,i)=>'<div class="vacc-proof-thumb-v104 staged"><img src="'+item.dataUrl+'" alt="Vybraná fotografia '+(i+1)+'"><button type="button" data-remove-proof="'+i+'" aria-label="Odstrániť">×</button></div>').join('')+'</div>':'';
  staged.querySelectorAll('[data-remove-proof]').forEach(button=>{button.disabled=busy;button.addEventListener('click',()=>{if(window.__vaccinationProofProcessingV105||vaccinationProofUploadInFlightV143)return;vaccinationProofFilesV104.splice(Number(button.dataset.removeProof),1);renderVaccinationProofsV104(dogId)})});
  if(msg&&!vaccinationProofFilesV104.length&&!busy)msg.textContent=editing&&!proofs.length?'Nahrajte aspoň jednu fotografiu očkovacieho preukazu.':'';
  syncVaccineWizardV470();
}
async function addVaccinationProofFilesV104(files){
  const incoming=[...(files||[])].filter(Boolean);
  if(!incoming.length||window.__vaccinationProofProcessingV105||vaccinationProofUploadInFlightV143)return;
  const epoch=vaccinationProofStageEpochV143,account=state.session?.user?.id,dogId=Number(selectedDog()?.id||0);
  const current=()=>epoch===vaccinationProofStageEpochV143&&account===state.session?.user?.id&&dogId===Number(selectedDog()?.id||0);
  const existing=vaccinationProofReplaceModeV104?0:vaccinationProofsForDogV104(Number(selectedDog()?.id||0)).length;
  const remaining=Math.max(0,5-existing-vaccinationProofFilesV104.length);
  if(!remaining){toast('Na jedného psíka možno uložiť najviac 5 fotografií.');return}
  window.__vaccinationProofProcessingV105=true;
  const msg=$('vaccProofMessageV104');if(msg)msg.textContent='Spracúvam vybrané fotografie…';
  renderVaccinationProofsV104();
  try{
    for(const file of incoming.slice(0,remaining)){
      try{const prepared=await v105PrepareProof(file);if(!current())return;vaccinationProofFilesV104.push(prepared)}
      catch(error){
        if(!current())return;
        const message=(String(file?.name||'Fotografia')+': '+String(error?.message||'Fotografiu sa nepodarilo spracovať.'));
        if(msg)msg.textContent=message;toast(message);
      }
    }
    if(current()&&incoming.length>remaining)toast('Na jedného psíka možno uložiť najviac 5 fotografií.');
  }finally{
    if(!current())return;
    window.__vaccinationProofProcessingV105=false;
    window.__customerPhotoPickerV88=false;
    renderVaccinationProofsV104();
  }
  if(current()&&vaccinationProofFilesV104.length)await uploadVaccinationProofsV104(false);
}
function v105PickerGuard(){
  window.__customerPhotoPickerV88=true;
  setTimeout(()=>{if(!window.__customerPhotoDecodeV88)window.__customerPhotoPickerV88=false},20000);
}
function bindVaccinationProofInputsV104(){
  const library=$('vaccProofLibraryV104'),replace=$('vaccProofReplaceV104');
  if(replace&&!replace.dataset.boundV104){replace.dataset.boundV104='1';replace.addEventListener('click',()=>{
    if(window.__vaccinationProofProcessingV105||vaccinationProofUploadInFlightV143)return;
    if(vaccinationProofFilesV104.length){uploadVaccinationProofsV104(false).catch(()=>{});return}
    // New wizard uses the native associated label and inline X buttons.
  })}
  if(library&&!library.dataset.boundV105){
    library.dataset.boundV105='1';library.addEventListener('click',v105PickerGuard);
    library.addEventListener('change',async()=>{try{await addVaccinationProofFilesV104(library.files)}catch(_){}finally{library.value='';setTimeout(()=>{window.__customerPhotoPickerV88=false},250)}});
  }
}
function uploadVaccinationProofsV104(silent=false){
  if(vaccinationProofUploadInFlightV143)return vaccinationProofUploadInFlightV143;
  const task=uploadVaccinationProofsCoreV143(silent);
  vaccinationProofUploadInFlightV143=task;
  renderVaccinationProofsV104();
  task.finally(()=>{if(vaccinationProofUploadInFlightV143===task){vaccinationProofUploadInFlightV143=null;renderVaccinationProofsV104()}}).catch(()=>{});
  return task;
}
async function uploadVaccinationProofsCoreV143(silent=false){
  const dog=selectedDog();if(!dog)throw new Error('Psík sa nenašiel.');
  if(!vaccinationProofFilesV104.length)return vaccinationProofsForDogV104(dog.id);
  const account=state.session?.user?.id,epoch=vaccinationProofStageEpochV143;
  const current=()=>account===state.session?.user?.id&&epoch===vaccinationProofStageEpochV143&&Number(dog.id)===Number(selectedDog()?.id||0);
  const msg=$('vaccProofMessageV104');
  if(msg)msg.textContent='Nahrávam fotografie…';
  try{
    const images=vaccinationProofFilesV104.map(item=>item.dataUrl);
    const oldIds=new Set(vaccinationProofsForDogV104(dog.id).map(p=>Number(p.id)));
    const result=await api({action:'upload_vaccination_proofs',dog_id:Number(dog.id),images,append:!vaccinationProofReplaceModeV104&&vaccinationProofsForDogV104(dog.id).length>0});
    const proofs=result?.data?.proofs||[];
    if(!Array.isArray(proofs)||proofs.filter(p=>!oldIds.has(Number(p.id))).length!==images.length)throw Error('Uloženie nových fotografií sa nepodarilo potvrdiť. Obnovte prehľad a skúste znova.');
    if(account!==state.session?.user?.id||!state.data)return proofs;
    if(proofs.length)vaccinationFreshUploadV234.add(vaccineKeyV287(dog.id));
    customerMutationRevisionV145++;
    state.data.vaccination_proofs=(state.data.vaccination_proofs||[]).filter(p=>Number(p.dog_id)!==Number(dog.id));
    state.data.vaccination_proofs.push(...proofs);
    if(current()){vaccineStagesV287.delete(vaccineKeyV287(dog.id));clearVaccinationProofStageV104();renderVaccinationProofsV104(dog.id);
    if(msg)msg.textContent='';}
    if(!silent)toast('Fotografie očkovacieho preukazu sú uložené.');
    return proofs;
  }catch(error){
    const message=String(error?.message||'Fotografie sa nepodarilo nahrať.');
    if(current()&&msg)msg.textContent=message;if(!silent)toast(message);throw error;
  }
}


/* v244: individual vaccination-photo editor; existing 1–5 proofs are preserved. */
let vaccProofEditOrderV244=[];
let vaccProofEditBusyV244=false;
function vaccinationPhotoNeededV244(dogId){
  if(Number($('dogId')?.value)!==Number(dogId))return false;
  if(!dogId||vaccinationFreshUploadV234.has(vaccineKeyV287(dogId))||dogDetailsModeV96!=='vaccinations')return false;
  const prior=(state.data?.vaccinations||[]).filter(v=>Number(v.dog_id)===Number(dogId));
  if(!prior.length)return false;
  return [['rabies','rabiesUntil'],['infectious','infectiousUntil'],['kennel_cough','kennelUntil'],['lepto_l4','leptoL4UntilV211']]
    .some(([type,id])=>{
      const old=String(prior.find(row=>row.vaccination_type===type)?.valid_until||'');
      const next=$(id)?.value||'';
      return (old||type==='lepto_l4'&&prior.length>0&&next)&&old!==next;
    });
}
function ensureVaccProofEditorV244(){
  let modal=$('vaccProofEditorV244');if(modal)return modal;
  document.body.insertAdjacentHTML('beforeend',
    '<div id="vaccProofEditorV244" class="vacc-proof-edit-modal-v244 hidden" role="dialog" aria-modal="true" aria-labelledby="vaccProofEditTitleV244">'+
      '<section class="vacc-proof-edit-card-v244">'+
        '<div class="vacc-proof-edit-head-v244"><div><h2 id="vaccProofEditTitleV244">Upraviť fotky očkovania</h2><p>Cez ceruzku nahraďte pôvodnú fotku aktuálnou alebo vymažte nepotrebnú fotku.</p></div><button type="button" id="vaccProofEditCloseV244" aria-label="Zavrieť úpravu fotografií">×</button></div>'+
        '<div id="vaccProofEditGridV244" class="vacc-proof-edit-grid-v244"></div>'+
        '<p id="vaccProofEditMessageV244" class="vacc-proof-edit-message-v244" role="status" aria-live="polite">Vyberte fotografiu na výmenu.</p>'+
        '<div id="vaccProofActionsV392" class="hidden"><label class="btn secondary" for="vaccProofEditFileV244">Nahradiť fotku</label><button type="button" class="btn secondary" id="vaccProofDeleteV392">Vymazať fotku</button><button type="button" class="btn secondary" id="vaccProofActionsCancelV392">Zrušiť</button></div>'+
        '<p id="vaccProofEditFormatsV244">Len fotografie: JPG, PNG, WebP alebo HEIC (podľa prehliadača), prípadne z fotoaparátu. Nie PDF ani dokumenty.</p><input type="file" accept="image/*" id="vaccProofEditFileV244" aria-describedby="vaccProofEditFormatsV244" style="position:absolute;width:1px;height:1px;opacity:0;clip-path:inset(50%)">'+
      '</section></div>');
  modal=$('vaccProofEditorV244');
  const close=()=>{if(vaccProofEditBusyV244)return;$('vaccProofActionsV392').classList.add('hidden');modal.classList.add('hidden')};
  $('vaccProofEditCloseV244').addEventListener('click',close);
  modal.addEventListener('click',e=>{if(e.target===modal)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.classList.contains('hidden')){e.stopPropagation();close()}},true);
  $('vaccProofActionsCancelV392').onclick=()=>$('vaccProofActionsV392').classList.add('hidden');
  $('vaccProofDeleteV392').onclick=()=>deleteVaccProofV392(Number($('vaccProofEditFileV244').dataset.replaceId||0));
  const input=$('vaccProofEditFileV244');
  input.addEventListener('click',()=>v105PickerGuard());
  input.addEventListener('change',async()=>{
    const file=input.files?.[0],replaceId=Number(input.dataset.replaceId||0);
    input.value='';
    $('vaccProofActionsV392').classList.add('hidden');
    try{if(file)await uploadSingleVaccProofV244(file,replaceId)}
    finally{window.__customerPhotoPickerV88=false}
  });
  return modal;
}
function openVaccProofEditorV244(){
  if(window.__vaccinationProofProcessingV105||vaccinationProofUploadInFlightV143)return;
  const dogId=Number(selectedDog()?.id||0);if(!dogId)return;
  const modal=ensureVaccProofEditorV244();
  modal.dataset.dogId=String(dogId);
  $('vaccProofActionsV392').classList.add('hidden');
  vaccProofEditOrderV244=vaccinationProofsForDogV104(dogId).map(p=>Number(p.id));
  $('vaccProofEditMessageV244').textContent='Pri obnove očkovania nahraďte pôvodnú fotku. Ďalšiu stranu preukazu môžete pridať (maximálne 5 fotiek).';
  renderVaccProofEditorV244();
  modal.classList.remove('hidden');
}
function renderVaccProofEditorV244(){
  const modal=$('vaccProofEditorV244'),grid=$('vaccProofEditGridV244');
  if(!modal||!grid||modal.classList.contains('hidden')&&Number(modal.dataset.dogId||0)!==Number(selectedDog()?.id||0))return;
  const dogId=Number(modal.dataset.dogId||0),proofs=vaccinationProofsForDogV104(dogId);
  const byId=new Map(proofs.map(p=>[Number(p.id),p]));
  vaccProofEditOrderV244=vaccProofEditOrderV244.filter(id=>byId.has(id));
  proofs.forEach(p=>{if(!vaccProofEditOrderV244.includes(Number(p.id)))vaccProofEditOrderV244.push(Number(p.id))});
  const entries=vaccProofEditOrderV244.map((id,i)=>({key:id,update(tile){
    const preview=tile.querySelector('[data-vacc-preview]'),p=byId.get(id),img=preview.querySelector('img');
    preview.dataset.vaccPreview=String(id);preview.setAttribute('aria-label','Zväčšiť fotografiu '+(i+1));
    updateVaccProofImageV259(img,p);img.alt='Fotografia očkovania '+(i+1);
    preview.onclick=()=>openVaccinationProofViewerV104(vaccinationProofsForDogV104(dogId).find(p=>Number(p.id)===id)?.image_url);
    const pencil=tile.querySelector('[data-vacc-replace]');pencil.dataset.vaccReplace=String(id);pencil.setAttribute('aria-label','Upraviť fotografiu '+(i+1));
    tile.querySelector('span').textContent='Foto '+(i+1);
  }}));
  if(proofs.length<5)entries.push({key:'add',update(){}});
  reconcileVaccProofNodesV259(grid,dogId,entries,entry=>{
    if(entry.key==='add'){
      const add=document.createElement('button');add.type='button';add.className='vacc-proof-edit-add-v244';add.dataset.vaccReplace='0';add.innerHTML='<span>+</span>Pridať fotku';return add;
    }
    const tile=document.createElement('div');tile.className='vacc-proof-edit-tile-v244';
    tile.innerHTML='<button type="button" class="vacc-proof-edit-preview-v244" data-vacc-preview=""><img></button><button type="button" class="vacc-proof-edit-pencil-v244" data-vacc-replace=""><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7.5 18.5 3 20l1.5-4.5Z"/></svg></button><span></span>';return tile;
  });
  $('vaccProofDeleteV392').disabled=vaccProofEditBusyV244;
  grid.querySelectorAll('[data-vacc-replace]').forEach(b=>{b.disabled=vaccProofEditBusyV244;b.onclick=()=>{
    if(vaccProofEditBusyV244)return;
    const input=$('vaccProofEditFileV244');input.dataset.replaceId=b.dataset.vaccReplace;b.blur();
    if(Number(b.dataset.vaccReplace)){$('vaccProofActionsV392').classList.remove('hidden');input.focus()}else{input.click()}
  }});
}
async function deleteVaccProofV392(proofId,wizardDogId=null){
  if(vaccProofEditBusyV244||vaccinationProofUploadInFlightV143||window.__vaccinationProofProcessingV105)return;
  const dogId=Number(wizardDogId||$('vaccProofEditorV244')?.dataset.dogId||0),userId=state.session?.user?.id,epoch=vaccinationProofStageEpochV143;
  if(!dogId||Number(selectedDog()?.id)!==dogId||!vaccinationProofsForDogV104(dogId).some(p=>Number(p.id)===proofId))return;
  if(!confirm('Vymazať túto fotku natrvalo? Ak vymažete poslednú, pred ďalšou rezerváciou treba nahrať novú.'))return;
  const current=()=>state.session?.user?.id===userId&&vaccinationProofStageEpochV143===epoch&&Number(selectedDog()?.id)===dogId;
  vaccProofEditBusyV244=true;window.__vaccinationProofProcessingV105=true;
  $('vaccProofActionsV392')?.classList.add('hidden');if(wizardDogId)renderVaccinationProofsV104(dogId);else renderVaccProofEditorV244();
  const msg=$(wizardDogId?'vaccProofMessageV104':'vaccProofEditMessageV244');msg.textContent='Vymazávam fotografiu…';
  try{
    const result=await api({action:'delete_vaccination_proof',dog_id:dogId,proof_id:proofId});
    const proofs=result?.data?.proofs;if(!Array.isArray(proofs))throw Error('Vymazanie sa nepodarilo overiť. Obnovte prehľad.');
    if(!current()||!state.data)return;
    state.data.vaccination_proofs=(state.data.vaccination_proofs||[]).filter(p=>Number(p.dog_id)!==dogId).concat(proofs);
    vaccinationFreshUploadV234.delete(vaccineKeyV287(dogId));
    vaccineRetriesV287.delete(vaccineKeyV287(dogId));$('vaccProofRetryV287')?.remove();
    customerMutationRevisionV145++;msg.textContent='Fotografia bola natrvalo vymazaná.';toast(msg.textContent);
  }catch(error){if(current()){msg.textContent=error.message||'Fotografiu sa nepodarilo vymazať. Skúste to znova.';toast(msg.textContent)}}
  finally{vaccProofEditBusyV244=false;window.__vaccinationProofProcessingV105=false;if(current()){renderVaccinationProofsV104(dogId);renderVaccProofEditorV244();renderDog();renderUpcoming();renderDays();}}
}

function bookingFailureDetailsV392(failed){
  const vaccine=/očkov|fotografiu očkovacieho preukazu/i;
  const groups=new Map();
  for(const item of failed){const error=String(item.error||'Nepodarilo sa rezervovať.');if(!groups.has(error))groups.set(error,[]);groups.get(error).push(item.date)}
  return [...groups].map(([error,dates])=>vaccine.test(error)?error:dates.map(skDate).join(', ')+' – '+error).join(' | ');
}
async function uploadSingleVaccProofV244(file,replaceId){
  if(vaccProofEditBusyV244||vaccinationProofUploadInFlightV143)return;
  const modal=$('vaccProofEditorV244'),dogId=Number(modal?.dataset.dogId||0),userId=state.session?.user?.id,epoch=vaccinationProofStageEpochV143;
  if(!dogId||Number(selectedDog()?.id)!==dogId||!file)return;
  const current=()=>userId===state.session?.user?.id&&epoch===vaccinationProofStageEpochV143&&Number(selectedDog()?.id)===dogId;
  const oldIds=vaccinationProofsForDogV104(dogId).map(p=>Number(p.id));
  if(replaceId&&!oldIds.includes(replaceId)){toast('Fotografia už nie je aktuálna. Obnovte aplikáciu.');return}
  if(!replaceId&&oldIds.length>=5){toast('Možno uložiť maximálne 5 fotografií.');return}
  vaccProofEditBusyV244=true;window.__vaccinationProofProcessingV105=true;
  const msg=$('vaccProofEditMessageV244');
  msg.textContent='Spracúvam a nahrávam fotografiu…';
  renderVaccProofEditorV244();
  try{
    const prepared=await v105PrepareProof(file);
    if(!current())return;
    const result=await api({action:'upload_vaccination_proofs',dog_id:dogId,images:[prepared.dataUrl],replace_proof_id:replaceId||undefined,append:!replaceId});
    const proofs=result?.data?.proofs||[];
    if(!proofs.length)throw new Error('Nahratie nevrátilo aktualizované fotografie.');
    if(!current()||!state.data)return;
    const added=proofs.find(p=>!oldIds.includes(Number(p.id)));
    state.data.vaccination_proofs=(state.data.vaccination_proofs||[]).filter(p=>Number(p.dog_id)!==dogId);
    const byId=new Map(proofs.map(p=>[Number(p.id),p]));
    const ordered=oldIds.map(id=>byId.get(id===replaceId&&added?Number(added.id):id)).filter(Boolean);
    const orderedIds=new Set(ordered.map(p=>Number(p.id)));
    state.data.vaccination_proofs.push(...ordered,...proofs.filter(p=>!orderedIds.has(Number(p.id))));
    if(replaceId&&added){
      const slot=vaccProofEditOrderV244.indexOf(replaceId);
      if(slot>=0)vaccProofEditOrderV244[slot]=Number(added.id);
    }
    $('vaccineErrorV287')?.remove();$('vaccProofReplaceV104')?.removeAttribute('aria-invalid');vaccineRetriesV287.delete(vaccineKeyV287(dogId));
    vaccinationFreshUploadV234.add(vaccineKeyV287(dogId));
    customerMutationRevisionV145++;
    msg.textContent=result?.data?.cleanup_warning||(replaceId?'Fotografia bola vymenená a pôvodná vymazaná.':'Fotografia bola pridaná.');
    toast(result?.data?.cleanup_warning||(replaceId?'Fotografia bola vymenená.':'Fotografia bola pridaná.'));
  }catch(error){
    const message=String(error?.message||'Fotografiu sa nepodarilo nahrať.');
    if(current())vaccineRetriesV287.set(vaccineKeyV287(dogId),{file,replaceId});
    msg.textContent=message;toast(message);
  }finally{
    vaccProofEditBusyV244=false;window.__vaccinationProofProcessingV105=false;
    if(current()){renderVaccinationProofsV104(dogId);renderVaccProofEditorV244();
      $('vaccProofRetryV287')?.remove();const retry=vaccineRetriesV287.get(vaccineKeyV287(dogId));
      if(retry){const b=document.createElement('button');b.id='vaccProofRetryV287';b.type='button';b.className='btn full';b.textContent='Skúsiť nahratie znova';b.onclick=()=>{b.remove();void uploadSingleVaccProofV244(retry.file,retry.replaceId)};msg.after(b)}
    }
  }
}
function installVaccinationViewerZoomV244(modal){
  if(modal.dataset.zoomV244==='1')return;
  modal.dataset.zoomV244='1';
  const img=$('vaccProofViewerImgV104');
  let scale=1,startDist=0,startScale=1;
  const setScale=n=>{scale=Math.max(1,Math.min(4,n));img.style.transform='scale('+scale+')'};
  window.resetVaccViewerZoomV244=()=>{startDist=0;setScale(1)};
  const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  img.addEventListener('touchstart',e=>{if(e.touches.length===2){startDist=distance(e.touches);startScale=scale;e.preventDefault()}},{passive:false});
  img.addEventListener('touchmove',e=>{if(e.touches.length===2&&startDist){setScale(startScale*distance(e.touches)/startDist);e.preventDefault()}},{passive:false});
  img.addEventListener('touchend',e=>{if(e.touches.length<2)startDist=0});
  img.addEventListener('dblclick',e=>{e.preventDefault();setScale(scale>1?1:2)});
  modal.insertAdjacentHTML('beforeend','<div class="vacc-proof-zoom-actions-v244"><button type="button" id="vaccProofZoomOutV244" aria-label="Oddialiť fotografiu">−</button><button type="button" id="vaccProofZoomInV244" aria-label="Priblížiť fotografiu">+</button></div>');
  $('vaccProofZoomOutV244').onclick=()=>setScale(scale-.5);
  $('vaccProofZoomInV244').onclick=()=>setScale(scale+.5);
}

/* v105 runtime-only styles consolidated into styles.css; upload test boundary. */



/* Customer bulletin v229: published-only notices; no automatic modal, no push. */
(function installCustomerBulletinV229(){
  if(window.__customerBulletinV229)return;
  window.__customerBulletinV229=true;
  const $=id=>document.getElementById(id);
  const rowsState={items:[],read:new Set(),at:0,loading:null,session:null,error:false};
  const select='id,active,title,body,valid_from,valid_until,created_at,paper_style,image_path,cta_enabled,cta_title,cta_body,cta_button_label,cta_url,show_in_overview';
  // Additive admin field; a pre-migration API must keep serving all notices.
  let overviewTextRetryAtV451=0;
  async function readPublishedNoticesV451(headers){
    const read=fields=>fetch(SUPABASE_URL+'/rest/v1/portal_announcements?active=eq.true&valid_from=lte.'+encodeURIComponent(new Date().toISOString())+'&select='+encodeURIComponent(fields)+'&order=created_at.desc&limit=1000',{headers,cache:'no-store'});
    if(Date.now()<overviewTextRetryAtV451)return read(select);
    const result=await read(select+',overview_text');
    if(result.status===400){
      const error=await result.json().catch(()=>null);
      if(['42703','PGRST204'].includes(error?.code)&&/overview_text/i.test(error?.message||'')){
        overviewTextRetryAtV451=Date.now()+5*60*1000;
        return read(select);
      }
    }
    return result;
  }
  const photoCacheV358=new Map();
  let articleEpochV358=0;
  function preparePhotoV358(url){
    if(photoCacheV358.has(url))return photoCacheV358.get(url);
    const img=new Image();img.loading='eager';img.decoding='async';
    const entry={img,promise:null};
    entry.promise=new Promise(resolve=>{
      let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;if(!ok)photoCacheV358.delete(url);resolve(ok);};
      const timer=setTimeout(()=>finish(false),7000);
      img.onload=()=>{Promise.resolve(typeof img.decode==='function'?img.decode():undefined).then(()=>finish(true),()=>finish(false));};
      img.onerror=()=>finish(false);img.src=url;
      if(img.complete&&img.naturalWidth>0)img.onload();
    });
    photoCacheV358.set(url,entry);
    if(photoCacheV358.size>8)photoCacheV358.delete(photoCacheV358.keys().next().value);
    return entry;
  }
  let historyReturn=false,lockY=0,locked=false,returnFocus=null;
  const layerKey='customerBulletinV363';
  function recordLayer(name){if(history.state?.[layerKey]!==name)history.pushState({...history.state,[layerKey]:name},'',location.href);}
  window.addEventListener('popstate',()=>{
    if(!modalsReady)return;
    const target=history.state?.[layerKey];
    articleEpochV358++;
    zoomModal.overlay.classList.add('hidden');
    if(target==='article'&&loggedIn()){articleModal.overlay.classList.remove('hidden');archiveModal.overlay.classList.add('hidden');}
    else if(target==='list'&&loggedIn()){articleModal.overlay.classList.add('hidden');openHistory(false);}
    else{historyReturn=false;[archiveModal,articleModal].forEach(m=>m.overlay.classList.add('hidden'));}
    syncScrollLock();
  });
  let modalsReady=false;
  function loggedIn(){return !!(state.session?.access_token&&state.data?.dogs?.length)}
  function validDate(v){return !v||!Number.isNaN(new Date(v).getTime())}
  function current(row){const now=Date.now();return (!row.valid_from||new Date(row.valid_from).getTime()<=now)&&(!row.valid_until||new Date(row.valid_until).getTime()>now)}
  function safePhoto(path){
    if(typeof path!=='string'||!path||path.length>280||path.includes('..')||! /^[A-Za-z0-9_\-./]+$/.test(path))return '';
    return SUPABASE_URL+'/storage/v1/object/public/chvostikovo-bulletin-public/'+path.split('/').map(encodeURIComponent).join('/');
  }
  const failedNoticePreviewsV423=new Set();
  // One pre-sidecar public bulletin has a verified, immutable 37 KB preview.
  // The original PNG remains unchanged and is still used in the full article.
  const legacyZbierkaOriginalV425='7d062ba9-eb65-4586-9623-9a67f33a2706/81b2588c-1f51-4e16-9d65-16c288c0b054.png';
  const legacyZbierkaPreviewV425='/notice-previews/zbierka-v425.webp';
  function noticePreviewPhotoV423(path){
    const preview=path===legacyZbierkaOriginalV425?legacyZbierkaPreviewV425
      :safePhoto(typeof path==='string'?path.replace(/\.with-preview-v423\.(?:jpg|jpeg|png|webp)$/i,'.preview-v423.webp'):path);
    return failedNoticePreviewsV423.has(preview)?safePhoto(path):preview;
  }
  function safeLink(s){try{const u=new URL(String(s||''));return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:''}catch(_){return ''}}
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
  function modal(title,id){
    const overlay=el('div','customer-bulletin-modal-v229 hidden');overlay.id=id;
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby',id+'Title');
    const dialog=el('div','customer-bulletin-dialog-v229');const header=el('div','customer-bulletin-head-v229');
    const h=el('h2','',title);h.id=id+'Title';const x=el('button','customer-bulletin-close-v229','×');x.type='button';x.setAttribute('aria-label','Zavrieť');
    const scroll=el('div','customer-bulletin-scroll-v229');
    header.append(h,x);dialog.append(header,scroll);overlay.append(dialog);document.body.append(overlay);
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    x.addEventListener('click',()=>close());
    function close(){overlay.classList.add('hidden');if(id==='customerBulletinArticleV229'){articleEpochV358++;if(historyReturn){historyReturn=false;openHistory(false)}}syncScrollLock();const name=id==='customerBulletinHistoryV229'?'list':id==='customerBulletinArticleV229'?'article':'zoom';if(history.state?.[layerKey]===name)history.back();}
    return{overlay,dialog,h,scroll,x,close};
  }
  let archiveModal,articleModal,zoomModal;
  window.customerBulletinAbortV358=()=>{articleEpochV358++;photoCacheV358.clear();historyReturn=false;rowsState.items=[];rowsState.read.clear();rowsState.at=0;rowsState.session=null;[archiveModal,articleModal,zoomModal].forEach(modal=>modal?.overlay.classList.add('hidden'));if(history.state?.[layerKey]){const next={...history.state};delete next[layerKey];history.replaceState(next,'',location.href);}drawBoard();syncScrollLock();};
  function ensureModals(){
    if(modalsReady)return;modalsReady=true;
    archiveModal=modal('Oznamy','customerBulletinHistoryV229');
    archiveModal.h.textContent='Oznamy';archiveModal.h.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M3 10v4h4l10 4V6L7 10H3Zm4 0v4m0 0 2 6h3l-2-5m10-5 2-1m-2 5 2 1"/></svg>');
    articleModal=modal('','customerBulletinArticleV229');
    zoomModal=modal('','customerBulletinZoomV229');
    zoomModal.overlay.setAttribute('aria-label','Zväčšená fotografia oznamu');
    zoomModal.overlay.classList.add('customer-bulletin-zoom-v229');
    zoomModal.dialog.style.background='#12151b';
    zoomModal.h.style.color='#fff';
    zoomModal.scroll.style.display='grid';zoomModal.scroll.style.placeItems='center';
    document.addEventListener('keydown',e=>{
      if(e.key==='Tab'){const top=[zoomModal,articleModal,archiveModal].find(m=>!m.overlay.classList.contains('hidden'));if(top){const nodes=[...top.dialog.querySelectorAll('button,a[href],[tabindex="0"]')].filter(n=>!n.disabled&&!n.closest('[inert]'));const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}return;}
      if(e.key!=='Escape')return;
      if(!zoomModal.overlay.classList.contains('hidden'))zoomModal.close();
      else if(!articleModal.overlay.classList.contains('hidden'))articleModal.close();
      else if(!archiveModal.overlay.classList.contains('hidden'))archiveModal.close();
    });
  }
  function syncScrollLock(){
    const top=[zoomModal,articleModal,archiveModal].find(x=>x&&!x.overlay.classList.contains('hidden'));
    const any=!!top;
    if(any&&!locked){lockY=window.scrollY||0;returnFocus=document.activeElement;document.documentElement.style.setProperty('--bulletin-lock-top-v363',(-lockY)+'px');}
    document.documentElement.classList.toggle('customer-bulletin-open-v229',any);
    if($('appView'))$('appView').inert=any;
    const nav=document.querySelector('.bottom-nav');if(nav)nav.inert=any;
    [archiveModal,articleModal,zoomModal].forEach(m=>{if(m)m.overlay.inert=any&&m!==top;});
    if(top&&!top.dialog.contains(document.activeElement))top.x.focus({preventScroll:true});
    if(!any&&locked){document.documentElement.style.removeProperty('--bulletin-lock-top-v363');window.scrollTo(0,lockY);if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
    locked=any;
  }
  function rows(){return rowsState.items.slice().sort((a,b)=>String(b.valid_from||b.created_at||'').localeCompare(String(a.valid_from||a.created_at||'')))}
  function drawBoard(){
    drawOverview();
    window.customerBellaRefreshV450?.();
    const count=rows().filter(row=>!rowsState.read.has(Number(row.id))).length;
    const badge=$('customerAnnouncementsCountV363');if(badge){badge.textContent=String(count);badge.classList.toggle('hidden',!count);}
    $('menuBulletinV229')?.setAttribute('aria-label',count?'Oznamy, neprečítané: '+count:'Oznamy');
  }
  function drawHistory(){
    if(!archiveModal)return;
    const host=archiveModal.scroll;host.replaceChildren();
    const saved=rows();
    if(!saved.length){host.append(el('p','customer-bulletin-history-empty-v229',rowsState.error?'Oznamy sa momentálne nepodarilo načítať.':!rowsState.at?'Načítavam oznamy…':'Zatiaľ nemáte žiadne oznamy.'));if(rowsState.error){const retry=el('button','btn secondary','Skúsiť znova');retry.type='button';retry.onclick=()=>refresh(true);host.append(retry);}return;}
    if(rowsState.error)host.append(el('p','','Oznamy sa nepodarilo obnoviť. Zobrazené sú naposledy načítané údaje.'));
    // Immediately fetch the first visible archive thumbnails on iOS Safari.
    // Keep later offscreen items lazy to avoid downloading the entire archive.
    saved.forEach((row,i)=>host.append(noticeCard(row,true,i<3)));
  }
  function overviewHeadlineV453(title){
    const value=String(title||'Oznam');
    const chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('sk',{granularity:'grapheme'}).segment(value),part=>part.segment):Array.from(value);
    const emoji=char=>/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(char);
    let at=chars.length;while(at>0&&emoji(chars[at-1]))at--;
    const suffix=chars.slice(at).join(''),count=chars.length-at;
    let label=chars.slice(0,at).join('');
    if(chars.length>30&&count>0&&count<29){
      label=label.trimEnd();const letters=chars.slice(0,at).filter((_,i)=>i<at);
      while(letters.length&&/\s/u.test(letters.at(-1)))letters.pop();
      if(letters.length+count>30)label=letters.slice(0,29-count).join('').trimEnd()+'…';
      return {text:label,suffix};
    }
    if(chars.length>30)return {text:chars.slice(0,29).join('')+'…',suffix:''};
    return {text:label,suffix};
  }
  function noticeCard(row,fromHistory,priority=false,pilot=false,bellin=false){
    const pilotOverview=!fromHistory&&pilot;
    const b=el('button','customer-bulletin-history-row-v229');b.type='button';b.dataset.announcementId=String(row.id);
    const photo=noticePreviewPhotoV423(row.image_path),thumb=el('span','customer-notice-thumb-v363');
    if(pilotOverview&&bellin&&row.image_path===legacyZbierkaOriginalV425)thumb.dataset.bellinNoticeCover='';
    if(photo){
      const img=el('img');img.alt='';img.decoding='async';
      // An archive is inside a dynamically opened scrollable modal. WebKit can
      // defer lazy images there indefinitely. Load first visible cards eagerly.
      img.loading=!fromHistory||priority?'eager':'lazy';
      if(!fromHistory||priority)img.fetchPriority='high';
      img.addEventListener('error',()=>{
        const original=safePhoto(row.image_path);
        if(original&&img.src!==original){
          failedNoticePreviewsV423.add(photo);
          img.src=original;return;
        }
        img.remove();thumb.classList.add('customer-notice-photo-failed-v406');
      });
      // Never hide the bitmap behind an extra decode() promise. The browser
      // paints it when available, including images already in its HTTP cache.
      thumb.append(img);img.src=photo;
    }else{
      // Keep the existing intentional icon only for notices with no photo.
      thumb.innerHTML='<svg aria-hidden="true"><use href="#ci-paw"/></svg>';
    }
    const content=el('span','customer-notice-content-v363');
    const head=el('span','customer-notice-head-v363'),headline=el('strong','',pilotOverview?'':row.title||'Oznam');head.append(headline);
    if(pilotOverview&&bellin){headline.classList.add('bellin-notice-title');headline.textContent=String(row.title||'Oznam');}
    else if(pilotOverview){const fitted=overviewHeadlineV453(row.title);headline.append(el('span','customer-notice-head-text-v454',fitted.text));if(fitted.suffix)headline.append(el('span','customer-notice-head-emoji-v454',fitted.suffix));}
    const unread=!row.preview&&!rowsState.read.has(Number(row.id));
    if(!pilotOverview&&unread)head.append(el('span','customer-bulletin-new-v229','Nové'));
    if(pilotOverview)headline.title=String(row.title||'Oznam');
    const body=String(row.body||'').trim(),teaser=String(row.overview_text||'').trim();
    const excerpt=fromHistory?(row.body||''):teaser||(!bellin?'':typeof Intl.Segmenter==='function'
      ?[...new Intl.Segmenter(document.documentElement.lang||'sk',{granularity:'sentence'}).segment(body)].slice(0,2).map(part=>part.segment).join('').trim()
      :body.split(/(?<=[.!?])\s+/).slice(0,2).join(' '));
    content.append(head);
    if(excerpt||bellin){const teaser=el('span','customer-notice-excerpt-v363',excerpt);if(!excerpt)teaser.setAttribute('aria-hidden','true');content.append(teaser);}
    const action=el('span','customer-notice-action-v363','Otvoriť oznam ›');
    if(!pilotOverview)content.append(action);else{const footer=el('span','customer-notice-footer-v453');if(!bellin)footer.append(action);if(unread)footer.append(el('span','customer-bulletin-new-v229',bellin?'Nový':'Nové'));else if(bellin)footer.setAttribute('aria-hidden','true');content.append(footer);}
    const panel=el('span','customer-notice-panel-v383');if(pilotOverview)panel.append(thumb,content);else panel.append(content,thumb);b.append(panel);b.addEventListener('click',()=>openArticle(row,fromHistory));return b;
  }
  function drawOverview(){
    const pilot=window.customerOverviewPilotEnabledV457?.()===true;
    const anchor=$('designNearest');let host=$('customerNoticeOverviewV376');
    const preview=new URLSearchParams(location.search).get('notice-carousel-preview')==='1';
    const selected=loggedIn()?rows().filter(row=>row.show_in_overview===true&&current(row)):[];
    if(preview&&loggedIn()){
      if(!selected.length)selected.push({id:'preview-first',preview:true,title:'Oznam zo škôlky',body:'Takto bude vyzerať vybraný oznam pod vašimi rezerváciami.',overview_text:'Pozrite si ukážku krátkej upútavky.'});
      selected.push({id:'preview-extra',preview:true,title:'Skúšobný oznam',body:'Druhý oznam na ukážku karuselu. Potiahnite karty do strán alebo použite šípky. Tento oznam sa zákazníkom nepublikuje.',overview_text:'Potiahnite karty do strán alebo použite šípky.'});
    }
    if(!$('designNearest')||!anchor||!selected.length){host?.remove();window.customerPlaceBellinSectionsV524?.();return;}
    if(!host){host=el('section','customer-notice-overview-v376');host.id='customerNoticeOverviewV376';host.setAttribute('aria-label','Oznamy škôlky');}
    // The Bellin overview owns published notices in its scroll region from
    // the first paint. Never use the reservation card as their mount there.
    const bellin=window.customerBellinBookingPreview?.()===true;
    if(bellin&&document.documentElement.dataset.bellaScreen==='reservations'){host.remove();return;}
    const bellinOverview=bellin?$('bellaOverviewScrollV454'):null;
    if(bellin){
      if(!bellinOverview)return;
      if(host.parentElement!==bellinOverview)bellinOverview.append(host);
      host.dataset.bellinUnread=String(selected.some(row=>!row.preview&&!rowsState.read.has(Number(row.id))));
      window.customerPlaceBellinSectionsV524?.();
    }
    else if(anchor.nextElementSibling!==host)anchor.after(host);
    const expectedMode=String(pilot),renderedMode=host.dataset.pilotV453;
    const key=JSON.stringify([pilot,bellin,selected.map(row=>[row.id,row.title,row.body,row.overview_text,row.image_path,rowsState.read.has(Number(row.id))])]);
    // Do not accept a cached/legacy layout as the approved preview just because its announcement data is unchanged.
    const panel=host.querySelector('.customer-notice-panel-v383');
    const correctLayout=!!panel&&!!host.querySelector('.customer-notice-megaphone-v454')===pilot&&!!host.querySelector('.customer-notice-footer-v453')===pilot&&(panel.querySelector('.customer-notice-thumb-v363')?.nextElementSibling?.classList.contains('customer-notice-content-v363')===true)===pilot;
    if(renderedMode===expectedMode&&host.dataset.contentKey===key&&correctLayout)return;
    host.dataset.pilotV453=expectedMode;
    const oldTrack=host.querySelector('.customer-notice-carousel-v376');
    const oldIndex=oldTrack?Math.round(oldTrack.scrollLeft/Math.max(1,(oldTrack.firstElementChild?.offsetWidth||0)+(parseFloat(getComputedStyle(oldTrack).columnGap)||12))):0;
    host.dataset.contentKey=key;
    const heading=el('h2','customer-notice-title-v381',preview?'Oznamy · ukážka':'Oznamy');
    if(pilot){const mark=el('span','customer-notice-megaphone-v454','📣');mark.setAttribute('aria-hidden','true');heading.prepend(mark);}
    const track=el('div','customer-notice-carousel-v376');track.dataset.multiple=String(selected.length>1);track.setAttribute('role','region');track.setAttribute('aria-label','Oznamy škôlky');track.tabIndex=0;
    selected.forEach((row,index)=>{const card=noticeCard(row,false,false,pilot,bellin&&pilot);const fresh=bellin&&pilot&&!row.preview&&!rowsState.read.has(Number(row.id));card.setAttribute('aria-label',(index+1)+' z '+selected.length+': '+(row.title||'Oznam')+(fresh?' · Nový oznam':''));track.append(card)});
    const header=el('div','customer-notice-header-v382'),stage=el('div','customer-notice-stage-v382');stage.dataset.multiple=String(selected.length>1);header.append(heading);stage.append(track);host.replaceChildren(header,stage);
    if(bellin)window.customerPlaceBellinSectionsV524?.();
    if(selected.length>1){
      const controls=el('div','customer-notice-controls-v381');
      const prev=el('button','','‹'),next=el('button','','›');
      prev.type=next.type='button';prev.setAttribute('aria-label','Predchádzajúci oznam');next.setAttribute('aria-label','Ďalší oznam');
      let index=Math.min(oldIndex,selected.length-1),pending=0;
      const step=()=>Math.max(1,track.firstElementChild.getBoundingClientRect().width+(parseFloat(getComputedStyle(track).columnGap)||12));
      const update=()=>{pending=0;index=Math.max(0,Math.min(selected.length-1,Math.round(track.scrollLeft/step())));prev.disabled=index===0;next.disabled=index===selected.length-1;track.dataset.currentIndex=String(index);};
      const move=direction=>track.scrollTo({left:(index+direction)*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      prev.onclick=()=>move(-1);next.onclick=()=>move(1);
      track.addEventListener('scroll',()=>{if(!pending)pending=requestAnimationFrame(update)},{passive:true});
      track.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowRight'?1:-1)}});
      if(!pilot){controls.append(next,prev);stage.append(controls);}track.scrollLeft=index*step();update();
      if(bellin)window.customerWatchBellinRail?.(track);
    }
  }
  async function markRead(row){
    if(row.preview||!loggedIn()||rowsState.read.has(Number(row.id)))return;
    try{await ensureCustomerSessionV357();}catch(_){return;}
    const currentToken=state.session?.access_token;
    try{
      const res=await fetch(SUPABASE_URL+'/rest/v1/portal_announcement_dismissals?on_conflict=announcement_id,user_id',{
        method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+currentToken,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},
        body:JSON.stringify({announcement_id:Number(row.id)})
      });
      if(!res.ok)throw Error('Nepodarilo sa označiť oznam ako prečítaný.');
      if(state.session?.access_token===currentToken){rowsState.read.add(Number(row.id));drawBoard();drawHistory()}
    }catch(err){console.warn('Customer bulletin: read receipt delayed',err)}
  }
  function showImage(url){
    ensureModals();zoomModal.scroll.replaceChildren();
    const img=el('img');img.src=url;img.alt='Zväčšená fotografia oznamu';
    // Zoom is centered on the image; one-finger panning is intentionally disabled.
    let scale=1,initialScale=1,initialDistance=0;
    img.style.touchAction='none';
    const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
    const render=()=>{img.style.transform='scale('+scale+')'};
    function resetZoom(){scale=1;initialScale=1;initialDistance=0;render()}
    img.addEventListener('touchstart',e=>{
      if(e.touches.length===2){initialDistance=distance(e.touches)||1;initialScale=scale;e.preventDefault()}
    },{passive:false});
    img.addEventListener('touchmove',e=>{
      if(e.touches.length===2&&initialDistance){
        scale=Math.max(1,Math.min(4,initialScale*distance(e.touches)/initialDistance));
        render();e.preventDefault();
      }else if(e.touches.length===1&&scale>1){e.preventDefault()}
    },{passive:false});
    img.addEventListener('touchend',e=>{
      if(e.touches.length<2)initialDistance=0;
      if(scale<=1)resetZoom();
    },{passive:true});
    img.addEventListener('touchcancel',resetZoom,{passive:true});
    img.addEventListener('dblclick',e=>{e.preventDefault();scale=scale>1?1:2;render()});
    zoomModal.scroll.append(img);recordLayer('zoom');zoomModal.overlay.classList.remove('hidden');syncScrollLock();
  }
  function resetPilotArticleV460(){
    if(!articleModal?.overlay.classList.contains('customer-bulletin-pilot-v460'))return;
    if(!articleModal.overlay.classList.contains('hidden'))articleModal.close();
    articleModal.dialog.querySelector('.customer-bulletin-head-v229').prepend(articleModal.h);
    articleModal.overlay.classList.remove('customer-bulletin-pilot-v460');
  }
  window.customerBulletinResetPilotV460=resetPilotArticleV460;
  function openArticle(row,fromHistory){
    if(!row||!loggedIn())return;
    ensureModals();
    historyReturn=!!fromHistory;recordLayer('article');$('notificationPopup')?.classList.add('hidden');
    archiveModal.overlay.classList.add('hidden');
    const bellinArticle=window.customerBellinBookingPreview?.()===true;
    articleModal.overlay.toggleAttribute('data-bellin-article',bellinArticle);
    const pilotArticle=!bellinArticle&&window.customerOverviewPilotEnabledV457?.()===true&&window.customerBellaPilotEnabledV453?.()!==true;
    articleModal.dialog.querySelector('.customer-bulletin-head-v229').prepend(articleModal.h);
    articleModal.overlay.classList.toggle('customer-bulletin-pilot-v460',pilotArticle);
    articleModal.h.textContent=row.title||'Oznam';
    articleModal.scroll.replaceChildren();
    const generation=++articleEpochV358,userId=state.session?.user?.id;
    const photo=safePhoto(row.image_path);
    // Text is available immediately, even while the original photo loads above it.
    const articleBody=el('div','customer-bulletin-article-v229',row.body||'');
    if(!pilotArticle&&!bellinArticle)articleModal.scroll.append(articleBody);
    let imageSlot=null;
    if(photo){
      imageSlot=el('div','customer-bulletin-photo-slot-v404');
      const wait=el('p','customer-bulletin-loading-v358','Načítavam fotografiu…');wait.setAttribute('role','status');
      imageSlot.append(wait);articleModal.scroll.append(imageSlot);
    }
    if(pilotArticle){
      const box=el('section','customer-bulletin-article-box-v460');
      box.append(articleModal.h,articleBody);articleModal.scroll.append(box);
    }
    if(bellinArticle)articleModal.scroll.append(articleBody);
    if(!bellinArticle&&row.cta_enabled&&(row.cta_title||row.cta_body||safeLink(row.cta_url))){
      const cta=el('section','customer-bulletin-cta-v229');cta.append(el('span','heart','♥'));
      const body=el('div','content');
      if(row.cta_title)body.append(el('strong','',row.cta_title));
      if(row.cta_body)body.append(el('p','',row.cta_body));
      const href=safeLink(row.cta_url);
      if(href){const a=el('a','',row.cta_button_label||'Zistiť viac');a.href=href;a.target='_blank';a.rel='noopener noreferrer';body.append(a)}
      cta.append(body);articleModal.scroll.append(cta);
    }
    if(pilotArticle){
      const confirm=el('button','customer-bulletin-understand-v460',window.ChvostikovoLocale?.getLanguage?.()==='en'?'Close announcement':'Zavrieť oznam');
      confirm.type='button';confirm.onclick=()=>articleModal.close();articleModal.scroll.append(confirm);
    }
    articleModal.scroll.scrollTop=0;
    articleModal.overlay.classList.remove('hidden');syncScrollLock();
    void markRead(row);
    if(photo&&imageSlot){
      const prepared=preparePhotoV358(photo);
      void prepared.promise.then(ok=>{
        // Ignore stale image resolutions after user/account change or modal close.
        if(generation!==articleEpochV358||userId!==state.session?.user?.id||!loggedIn()||articleModal.overlay.classList.contains('hidden')||!imageSlot.isConnected)return;
        imageSlot.replaceChildren();
        if(ok){
          const img=prepared.img;img.className='customer-bulletin-photo-v229';img.alt='Obrázok k oznamu';img.hidden=false;
          img.onclick=()=>showImage(photo);
          img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showImage(photo)}};
          img.setAttribute('role','button');img.tabIndex=0;img.setAttribute('aria-label','Zväčšiť fotografiu oznamu');
          imageSlot.append(img);
        }else imageSlot.append(el('p','customer-bulletin-photo-error-v358','Fotografiu sa nepodarilo načítať. Skúste oznam otvoriť znova.'));
      });
    }
  }
  function openHistory(refreshData=true){
    if(!loggedIn())return;
    ensureModals();historyReturn=false;
    if(refreshData)recordLayer('list');
    archiveModal.overlay.classList.remove('hidden');drawHistory();syncScrollLock();
    if(refreshData)void refresh(false);
  }
  async function refresh(force=false){
    if(!loggedIn()){
      rowsState.items=[];rowsState.read.clear();rowsState.at=0;rowsState.session=null;drawBoard();drawHistory();return;
    }
    try{if(customerSessionNeedsRefreshV357()||sessionRefreshInFlight)await ensureCustomerSessionV357()}catch(_){return;}
    const token=state.session.access_token;
    const account=state.session?.user?.id;
    if(rowsState.account!==account){rowsState.items=[];rowsState.read.clear();rowsState.at=0;rowsState.account=account;drawBoard();drawHistory();}
    if(rowsState.session!==token){rowsState.at=0;rowsState.session=token}
    if(rowsState.loading){const previousToken=rowsState.loadingToken;await rowsState.loading;if(state.session?.access_token===token&&previousToken!==token)return refresh(force);return;}
    if(!force&&rowsState.at&&Date.now()-rowsState.at<60000){drawBoard();drawHistory();return}
    rowsState.loadingToken=token;
    rowsState.loading=(async()=>{
      const headers={apikey:SUPABASE_KEY,Authorization:'Bearer '+token};
      const [pub,read]=await Promise.all([
        readPublishedNoticesV451(headers),
        fetch(SUPABASE_URL+'/rest/v1/portal_announcement_dismissals?user_id=eq.'+encodeURIComponent(account)+'&select=announcement_id',{headers,cache:'no-store'})
      ]);
      if(!pub.ok||!read.ok)throw Error('Oznamy sa nedajú načítať ('+(pub.ok?read.status:pub.status)+').');
      const json=await pub.json();
      if(state.session?.access_token!==token)return;
      rowsState.items=(Array.isArray(json)?json:[]).filter(r=>r.active!==false&&validDate(r.valid_from)&&validDate(r.valid_until)&&(!r.valid_from||new Date(r.valid_from).getTime()<=Date.now()));
      if(read.ok){
        const receipts=await read.json();
        if(state.session?.access_token===token)rowsState.read=new Set((Array.isArray(receipts)?receipts:[]).map(x=>Number(x.announcement_id)));
      }
      rowsState.at=Date.now();rowsState.error=false;drawBoard();drawHistory();window.customerRefreshBellinAria?.();
      rowsState.items.filter(current).slice(0,2).forEach(row=>{const photo=noticePreviewPhotoV423(row.image_path);if(photo)preparePhotoV358(photo);});
    })().catch(err=>{rowsState.error=true;console.warn('Customer bulletin load failed',err);drawBoard();drawHistory()})
       .finally(()=>{rowsState.loading=null});
    return rowsState.loading;
  }
  // Replace the historical auto-opening popup renderer: clicking a note is now required.
  customerRenderers.announcements=(force=false)=>refresh(force);
  window.openCustomerAnnouncementV363=async(id,beforeOpen)=>{const user=state.session?.user?.id;await refresh(false);if(rowsState.error||!user||state.session?.user?.id!==user)return false;const row=rows().find(r=>Number(r.id)===Number(id));if(!row){toast('Tento oznam už nie je dostupný.');return true;}beforeOpen?.();void openArticle(row,false);return true;};
  addCustomerHook('afterSwitchTab',tab=>{if(tab==='booking'||tab==='menu')void refresh(false)});
  window.customerPreloadOverviewNoticesV404=()=>Promise.allSettled(
    rowsState.items.filter(row=>row.show_in_overview===true&&current(row))
      .slice(0,2).map(row=>{const photo=noticePreviewPhotoV423(row.image_path);return photo?preparePhotoV358(photo).promise:Promise.resolve();})
  );
  window.customerRefreshNoticeOverviewV376=drawOverview;
  // Reuse the current account-scoped published rows and real read receipts; no new fetch or auto-ack.
  window.customerBellinUnreadSchoolNoticeV634=()=>{
    if(!loggedIn()||rowsState.account!==state.session?.user?.id||rowsState.error||!rowsState.at)return null;
    const row=rows().find(r=>current(r)&&!rowsState.read.has(Number(r.id)));
    return row?{id:Number(row.id),title:String(row.title||'Oznam')}:null;
  };
  // Reuse only already loaded, account-scoped, current promoted notices; no extra fetch or auto-ack.
  window.customerBellaPriorityNoticeV450=()=>{
    if(!loggedIn()||rowsState.account!==state.session?.user?.id||rowsState.error)return null;
    const row=rows().find(r=>r.show_in_overview===true&&current(r)&&!rowsState.read.has(Number(r.id)));
    return row?{id:Number(row.id),title:String(row.title||'Oznam')}:null;
  };
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&loggedIn())void refresh(true)});
  window.addEventListener('pageshow',event=>{if(event.persisted&&loggedIn())void refresh(false)});
  function init(){
    $('menuBulletinV229')?.addEventListener('click',()=>openHistory(true));
    $('customerMessagesV363')?.addEventListener('click',openCustomerChat);
    addCustomerHook('afterUpdateUnread',()=>{const count=(state.data?.messages||[]).filter(m=>m.sender_role==='staff'&&!m.read_at).length;const badge=$('customerMessagesCountV363');if(badge){badge.textContent=String(count);badge.classList.toggle('hidden',!count);}$('customerMessagesV363')?.setAttribute('aria-label',count?'Správy, neprečítané: '+count:'Správy');});
    drawBoard();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();




/* v363: only an explicit notification URL requests navigation; login retains it. */
(function customerNotificationTargetV363(){
  let running=false;
  function target(){
    const p=new URLSearchParams(location.search),kind=p.get('open');
    if(!['messages','announcement','vet-appointment','gradebook'].includes(kind))return null;
    const raw=p.get(kind==='messages'?'conversation':kind==='announcement'?'announcement':kind==='gradebook'?'visit':'dog'),id=Number(raw);
    if(!raw||!Number.isSafeInteger(id)||id<=0)return null;
    return {kind,id,notice:p.has('notice')?Number(p.get('notice')):null,recipient:p.get('recipient')||'',section:p.get('section')||''};
  }
  function consume(){const u=new URL(location.href);['open','conversation','announcement','recipient','dog','section','visit'].forEach(k=>u.searchParams.delete(k));history.replaceState(history.state,'',u.pathname+u.search+u.hash);}
  async function openPending(){
    const t=target();
    if(running||!t||!state.session?.user?.id||!state.data||state.data.profile?.status!=='active'||$('appView')?.classList.contains('hidden')||window.__customerOnboardingCompleteV75!==true||document.visibilityState==='hidden')return;
    if(t.recipient&&t.recipient!==state.session.user.id){consume();toast('Toto upozornenie patrí inému účtu.');return;}
    running=true;
    const account=state.session.user.id;
    try{
      window.customerGuideAbortV358?.();
      if(t.kind==='messages'){
        if(Number(state.data.conversation_id)!==t.id){consume();toast('Táto konverzácia nie je dostupná pre váš účet.');return;}
        consume();openCustomerChat();
      }else if(t.kind==='vet-appointment'){
        const access=passportScopeV623(state.data,t.id);
        if(t.recipient!==account||access.passport_vet_appointment_pilot!==true||access.passport_vaccine_pilot_dog_id!==t.id||
           !(state.data.dogs||[]).some(d=>d.active!==false&&Number(d.id)===t.id)){consume();return;}
        if(access.passport_vet_appointment_details_pilot===true&&!window.customerVetPresentationReady?.())return;
        const url=location.href;
        const opened=await openVetNotice(t.id,t.notice,t.section==='vaccines');
        if(location.href===url&&state.session?.user?.id===account&&(opened||t.notice!==null))consume();
      }else if(t.kind==='gradebook'){
        const dog=gradebookNoticeDogV623(state.data,t.id);
        if(t.recipient!==account||!dog||passportScopeV623(state.data,dog).gradebook_pilot!==true||
          !(state.data.notifications||[]).some(n=>n.notification_type==='gradebook_entry'&&Number(n.entity_id)===t.id)||
          !(state.data.dogs||[]).some(d=>d.active!==false&&Number(d.id)===dog)){consume();return;}
        state.selectedDogId=dog;renderDogSelector();renderDog();switchTab('booking');
        if(document.documentElement.hasAttribute('data-gradebook-pilot')&&window.openGradebookPilotV1){consume();void window.openGradebookPilotV1(t.id);}
      }else{
        const opened=await window.openCustomerAnnouncementV363?.(t.id,()=>{if(state.session?.user?.id===account)consume();});
        if(opened&&state.session?.user?.id===account)consume();
      }
    }finally{running=false;}
  }
  addCustomerHook('afterBootstrap',()=>{void openPending();});
  document.addEventListener('customer-onboarding-ready-v358',()=>{void openPending();});
  window.addEventListener('pageshow',()=>{void openPending();});
  window.addEventListener('chvo-native-notification-v426',()=>{void openPending();});
  window.addEventListener('customer-vet-ready-v1',()=>{if(target()?.kind==='vet-appointment')void openPending();});
  window.addEventListener('customer-gradebook-ready-v1',()=>{void openPending();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void openPending();});
})();
