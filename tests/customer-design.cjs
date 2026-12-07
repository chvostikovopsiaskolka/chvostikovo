const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {JSDOM,VirtualConsole}=require('./shared-v244/node_modules/jsdom');
const sw=fs.readFileSync('sw.js','utf8'),headers=JSON.parse(fs.readFileSync('vercel.json','utf8'));
const swCsp=JSON.parse(sw.match(/^const PORTAL_CSP=(.+);$/m)[1]);
assert.equal(swCsp,headers.headers.find(h=>h.source==='/').headers.find(h=>h.key==='Content-Security-Policy').value,'navigation responses from the service worker must allow the same backend as Vercel');
if(fs.existsSync('stage-config.js')){assert(swCsp.includes('jgzabminzgbfhsrgqedt.supabase.co'));assert(!swCsp.includes('tlhcqwsluyqpywymjoxn'));}
else {assert(swCsp.includes('tlhcqwsluyqpywymjoxn.supabase.co'));assert(!swCsp.includes('jgzabminzgbfhsrgqedt'));assert(!fs.readFileSync('index.html','utf8').includes('stage-config'));assert(!fs.readFileSync('app.js','utf8').includes('CUSTOMER_RUNTIME'));}
assert(sw.includes(JSON.parse(fs.readFileSync('version.json','utf8')).build));
console.log('PASS server/service-worker backend allowlist and release cache coherence');
async function scenario(count){
 const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Could not parse CSS|Not implemented:.*(scroll|canvas|navigation)/.test(e.message))errors.push(e.message)});
 const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://design.fixture',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc}),w=dom.window,c=dom.getInternalVMContext(),run=s=>vm.runInContext(s,c);
 Object.assign(w,{fetch:async()=>({ok:true,status:200,json:async()=>[],text:async()=>'[]',headers:{get:()=>''}}),matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),scrollTo(){},confirm:()=>true,ResizeObserver:class{observe(){}disconnect(){}},IntersectionObserver:class{observe(){}disconnect(){}}});
 w.HTMLElement.prototype.scrollIntoView=function(){};
 const NativeDate=w.Date;w.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[w.__fixtureNowIso||NativeDate.now()]))}static now(){return w.__fixtureNowIso?new NativeDate(w.__fixtureNowIso).getTime():NativeDate.now()}};
 Object.defineProperty(w.navigator,'userAgent',{value:count===1?'Mozilla/5.0 (Linux; Android 14) Chrome/130':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'});
 for(const file of ['terms-pdf.js','app.js','dual-dog-overview-v246.js','customer-design.js'])new vm.Script(fs.readFileSync(file,'utf8')).runInContext(c);
 await new Promise(r=>setTimeout(r,600));
 try{
  w.__fixtureNowIso='2099-01-01T10:00:00Z';
  assert.equal(w.document.documentElement.classList.contains('customer-android'),count===1,'compact day height is scoped to Android');
  run(`bratislavaClockV95=()=>({date:'2099-01-01'});bratislavaToday=()=> '2099-01-01';queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'design-fixture'},access_token:'fixture'};state.selectedDogId=1;state.data={profile:{status:'active'},dogs:Array.from({length:${count}},(_,i)=>({id:i+1,name:['Bella','Iris'][i],sex:i?'male':'female',default_entry_type:'pass',legacy_total_visits:12,photo_path:'fixture/'+i,photo_url:'https://fixture.invalid/'+i+'.jpg'})),vaccinations:Array.from({length:${count}},(_,i)=>['rabies','infectious','kennel_cough',...(i?['lepto_l4']:[])].map(type=>({dog_id:i+1,vaccination_type:type,valid_until:'2099-02-01'}))).flat(),vaccination_proofs:Array.from({length:${count}},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'proof'+i})),passes:[{id:1,dog_id:1,dog_ids:[1,2],total_entries:${count===2?20:10},used_entries:6,status:'active',valid_until:'2099-03-01'}],requests:[{id:70,reservation_id:700,projected_entry_number:7,projected_pass_total:10,dog_id:1,reservation_date:'2099-01-05',status:'approved',can_manage:true}],reservations:[],pass_requests:[],visits:[],monthly_totals:[],availability:{days:Array.from({length:15},(_,i)=>({date:'2099-01-'+String(5+i+Math.floor(i/5)*2).padStart(2,'0'),available:8,capacity:8,occupied:2,bookings_open:true,anonymous_dogs:2,dogs:[{dog_id:8,name:'Kala',sex:'male',photo_url:'https://fixture.invalid/kala.jpg'}]}))}};renderPassSummary();renderDog();renderUpcoming();renderDays();`);
  run("overviewClock=()=>({date:'2099-01-01',minutes:600});renderDog()");
  // Actual render order for a new account: days run before the pass/design anchor exists.
  run("globalThis.assignedFixture=state.data;state.data={...state.data,profile:{status:'pending'},dogs:[],passes:[],requests:[],notifications:[]};state.selectedDogId=null;document.getElementById('designNearest')?.remove();document.getElementById('designTicket')?.remove();renderAll()");
  assert.equal(w.document.getElementById('designNearest'),null,'waiting account has no invented visit card');
  run("globalThis.savedApi=api;api=async()=>assignedFixture;document.documentElement.classList.add('customer-awaiting-dog-v107');customerPendingScopes.add('all')");
  await run('flushCustomerSync()');
  assert(!w.document.documentElement.classList.contains('customer-awaiting-dog-v107'),'assignment resync clears waiting layout');
  assert(w.document.getElementById('designTicket'),'assignment renders original pass and design anchor');
  run('api=savedApi');
  assert.equal(w.document.querySelectorAll('.design-paws>span').length,count===2?20:10);
  assert.equal(w.document.querySelectorAll('.design-paws .used').length,6);
  assert.equal(w.document.querySelector('.design-visit-label').textContent,'Najbližšia návšteva · ');
  assert.equal(w.document.querySelector('#designDogName > span'),null,'no redundant pencil');
  assert.match(w.document.querySelector('.design-validity').textContent,/Využite do/);
  assert.match(w.document.querySelector('.design-validity').textContent,/2099/,'pass expiry retains full year');
  assert(w.document.querySelector('.design-ticket-usage p'),'pass usage above the paws');
  assert.equal(w.document.querySelector('.design-validity').parentElement.id,'designTicket');
  assert.equal(w.document.querySelector('.design-ticket-usage').nextElementSibling.className,'design-paws');
  assert.equal(w.document.querySelector('.design-visits-title h2').textContent,'📅 Moje rezervácie');
  assert.equal(w.document.getElementById('designBulletinTitle'),null,'board has no redundant visible title');
  assert.equal(w.document.getElementById('bookingDogProfile').nextElementSibling.id,'bellaOverviewScrollV454','public overview scroller follows profile');
  assert.equal(w.document.getElementById('bellaOverviewScrollV454').firstElementChild.id,'customerInboxV363');
  assert.equal(w.document.getElementById('customerInboxV363').nextElementSibling.id,'designTicket','inbox precedes pass');
  assert.equal(w.document.getElementById('customerBulletinV229'),null,'visual board removed');
  assert.match(w.document.querySelector('.design-friends-inline').textContent,/Zobraziť spolužiakov v škôlke/);
  let photo=w.document.querySelector('.design-friend-strip img');assert(photo);
  run("state.data.availability.days[0].dogs.push({dog_id:9,name:'Kamarát 2',sex:'male'},{dog_id:10,name:'Kamarát 3',sex:'female'},{dog_id:11,name:'Kamarát 4',sex:'male'});renderDog()");
  run("state.data.availability.days[0].dogs.push({dog_id:12,name:'Photo Friend',sex:'female',photo_url:'https://fixture.invalid/priority.jpg'});renderDog()");
  assert.equal(w.document.querySelectorAll('.design-friend-strip img')[1].src,'https://fixture.invalid/priority.jpg','allowed current photos precede classmates without photos');
  assert.equal(w.document.querySelectorAll('.design-friend-strip>.design-friend-photo').length,5,'five allowed classmates including anonymous, photos first');
  assert.equal(w.document.querySelector('.design-friend-strip img'),photo,'four-friend layout preserves decoded first photo');
  const edit=w.document.querySelector('.design-visit-edit');assert(edit);edit.click();
  assert(w.document.getElementById('bookingPickerV37').classList.contains('hidden'),'edit must not redirect to the booking calendar');
  assert.equal(w.document.getElementById('customerDesignModalTitle').textContent,'Upraviť rezerváciu');
  assert.match(w.document.getElementById('customerDesignModalSubtitle').textContent,/2099/);
  assert.equal(w.document.querySelectorAll('#customerDesignModal [data-edit-action]').length,2);
  assert.equal(w.document.querySelector('[data-edit-action="taxi"]').disabled,false);
  assert.equal(w.document.querySelector('[data-edit-action="cancel"]').disabled,false);
  assert.equal(w.document.getElementById('customerDesignModal').getAttribute('aria-modal'),'true');
  assert(w.document.documentElement.classList.contains('design-modal-open'),'editing dims and locks the underlying page');
  w.document.querySelector('#customerDesignModal .design-modal-close').click();
  assert(w.document.getElementById('customerDesignModal').classList.contains('hidden'));
  if(count===2){
    assert.equal(w.document.querySelectorAll('#bookingMultiDogsV241 .dual-dog-grades-v254').length,0,'dual-dog cards never show gradebook');
    assert(w.document.getElementById('menuGradebook'),'gradebook remains accessible under My dog');
    run("state.data.requests.push({id:71,reservation_id:701,projected_entry_number:2,projected_pass_total:10,dog_id:2,reservation_date:'2099-01-05',status:'approved',can_manage:true});renderDays();");
    edit.click();
    assert.equal(w.document.querySelectorAll('[data-edit-dog]').length,2,'one overview date allows independently editing either dog');
    w.document.querySelector('[data-edit-dog="2"]').click();
    assert.equal(w.document.querySelector('[data-edit-dog="2"]').getAttribute('aria-pressed'),'true');
    w.document.querySelector('#customerDesignModal .design-modal-close').click();
    run("state.data.requests.pop();renderDays();");
  }
  run("window.openBookingPickerV37()");
  assert.equal(w.document.getElementById('bookingPickerTitleV37').textContent,'Rezervácie');
  assert.equal(w.document.querySelector('#bookingPickerV37 .design-reservation-chat'),null);
  assert.equal(w.document.querySelector('#bookingPickerV37 #designMyBookings'),null,'no duplicate My reservations on booking page');
  assert.equal(w.document.getElementById('weekDays').closest('#bookingPickerV37'),null,'overview reservation source stays outside picker');
  assert.equal(w.document.querySelectorAll('#bookingPickerDaysV37 .booking-picker-week-v127').length,3,'show third real capacity-backed week');
  if(process.env.DESIGN_EXPORT_DIR){
    fs.mkdirSync(process.env.DESIGN_EXPORT_DIR,{recursive:true});
    fs.writeFileSync(process.env.DESIGN_EXPORT_DIR+'/booking-'+count+'.html',dom.serialize().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
  }
  assert.match(w.document.getElementById('weekDays').textContent,/Plánovaný vstup 7 z 10/);
  assert.match(w.document.querySelector('.design-visit-entries').textContent,/Plánovaný vstup 7 z 10/);
  assert.match(edit.textContent,/Upraviť/);
  assert.equal(w.document.getElementById('menuGradebook').textContent.includes('Žiacka knižka'),true);
  const originalBookingFixture=run('JSON.stringify(state.data)'),originalApi=run('api'),originalAuthFetch=run('authFetch');
  // Exercise real delegated cancellation flow, not isolated render helpers.
  for(const choice of ['none','illness','reschedule']){
    run(`state.data=JSON.parse(${JSON.stringify(originalBookingFixture)});state.data.reservations=[{id:700,dog_id:1,status:'booked',reservation_date:'2099-01-05',taxi_mode:'pickup',taxi_amount:5,planned_entry_number:7,planned_pass_total:10}];api=async body=>{globalThis.cancelPayload=body;return {data:{}}};renderDays();`);
    const task=run("cancelBooking({dataset:{request:'70',reservation:''}})");
    assert(!w.document.getElementById('customerDesignModal').classList.contains('hidden'));
    w.document.querySelector(`[data-cancel-reason="${choice}"]`).click();await task;
    assert.equal(run('state.data.requests[0].status'),'cancelled');
    assert.equal(run('state.data.reservations[0].status'),'cancelled','linked reservation is removed immediately too');
    assert.equal(run('futureItems().length'),0,'cancelled reservation cannot reappear as legacy');
    assert.equal(run('cancelPayload.reason'),choice==='none'?null:choice==='illness'?'Psík ochorel':'Chcem zmeniť termín');
    if(choice==='reschedule'){
      assert(!w.document.getElementById('bookingPickerV37').classList.contains('hidden'));
      assert.equal(w.document.activeElement.id,'bookingPickerTitleV37','focus goes to the calendar after cancellation succeeds');
      assert.equal(run('state.selectedDogId'),1,'replacement is for the cancelled reservation dog');
      if(count===2)assert.equal(w.document.querySelector('[data-compact-dog="1"]').getAttribute('aria-pressed'),'true','does not book both dogs by default');
      w.closeBookingPickerV305();
    }
  }
  run(`state.data=JSON.parse(${JSON.stringify(originalBookingFixture)});window.closeBookingPickerV305();api=async()=>{throw new Error('Cancel failed');};renderDays();`);
  const failedRebook=run("cancelBooking({dataset:{request:'70',reservation:''}})");
  w.document.querySelector('[data-cancel-reason="reschedule"]').click();await failedRebook;
  assert(w.document.getElementById('bookingPickerV37').classList.contains('hidden'),'a failed cancellation must not open a new booking');
  assert.equal(run('state.data.requests[0].status'),'approved','original booking remains intact when cancel fails');
  run(`state.data=JSON.parse(${JSON.stringify(originalBookingFixture)});state.data.requests[0].taxi_mode='pickup_dropoff';state.data.requests[0].taxi_amount=10;renderDays();`);
  w.document.querySelector('#weekDays [data-taxi-request]').click();let taxiCancel=w.document.getElementById('taxiEditCancelV329');assert(!taxiCancel.classList.contains('hidden'));assert.equal(w.document.querySelectorAll('#weekDays .design-taxi-cancel').length,0);assert.equal([...w.document.querySelectorAll('[data-edit-taxi]')].filter(b=>!b.hidden).length,2);
  run("authFetch=async(path,opts)=>{globalThis.taxiPayload=JSON.parse(opts.body);return {reservation_id:700,changed:true}};");
  await run("cancelTaxiV326(document.querySelector('[data-taxi-cancel-request]'))");
  assert.equal(run('state.data.requests[0].status'),'approved');assert.equal(run('state.data.requests[0].taxi_mode'),'none');assert.equal(run('taxiPayload.p_request_id'),70);w.document.getElementById('taxiEditCloseV201').click();
  run(`state.data=JSON.parse(${JSON.stringify(originalBookingFixture)});renderDays();`);w.api=originalApi;run('api=window.api');w.authFetch=originalAuthFetch;run('authFetch=window.authFetch');photo=w.document.querySelector('.design-friend-strip img');
  assert.equal(w.document.querySelector('.booking-day-v37[data-date="2099-01-05"]').dataset.ownStatus,'approved');
  run(`state.data.requests=[];state.data.reservations=[{id:700,dog_id:1,status:'booked',reservation_date:'2099-01-05',entry_type:'pass',taxi_mode:'none',planned_entry_number:7,planned_pass_total:10}];renderDays();window.openBookingPickerV37();`);
  w.document.querySelector('#weekDays [data-taxi-reservation="700"]').click();
  assert(!w.document.getElementById('bookingTaxiEditV201').classList.contains('hidden'),'legacy reservation opens real taxi form');
  run("authFetch=async(path,opts)=>{globalThis.legacyTaxiCall={path,body:JSON.parse(opts.body)};return {id:71,dog_id:1,reservation_id:700,reservation_date:'2099-01-05',status:'approved',taxi_mode:'none',taxi_change_status:'pending',requested_taxi_mode:'pickup'}}");
  w.document.querySelector('[data-edit-taxi="pickup"]').click();w.document.getElementById('taxiEditSendV201').click();await new Promise(r=>setTimeout(r,25));
  assert.match(run('legacyTaxiCall.path'),/portal_request_reservation_taxi_v327/);assert.equal(run('legacyTaxiCall.body.p_reservation_id'),700);
  assert.equal(run('state.data.requests[0].taxi_change_status'),'pending');assert.equal(run('futureItems().length'),1,'bridging request does not duplicate booking');
  run(`state.data=JSON.parse(${JSON.stringify(originalBookingFixture)});renderDays();`);w.authFetch=originalAuthFetch;run('authFetch=window.authFetch');
  assert.match(w.document.querySelector('.booking-day-v37[data-date="2099-01-05"]').textContent,/Schválené/);
  run(`state.data.requests[0].status='pending';state.data.requests[0].taxi_mode='dropoff';state.data.reservations=[];renderDays();`);
  const pendingTaxi=w.document.querySelector('#weekDays [data-taxi-request]');assert(pendingTaxi);pendingTaxi.click();
  assert(!w.document.getElementById('taxiEditCancelV329').classList.contains('hidden'),'pending booking retains taxi-only cancellation under pencil');assert(w.document.getElementById('taxiEditSendV201').hidden);assert.equal([...w.document.querySelectorAll('[data-edit-taxi]')].filter(x=>!x.hidden).length,0);
  w.document.getElementById('taxiEditCloseV201').click();run(`state.data=JSON.parse(${JSON.stringify(originalBookingFixture)});renderDays();`);photo=w.document.querySelector('.design-friend-strip img');
  const addTaxi=w.document.querySelector('#weekDays [data-taxi-request]');assert(addTaxi);addTaxi.click();
  assert(w.document.getElementById('bookingTaxiEditV201').classList.contains('design-taxi-modal'));assert.equal(w.document.getElementById('bookingTaxiEditV201').parentElement,w.document.body);assert.equal(w.document.getElementById('bookingPickerV37').inert,true);assert.equal(w.document.getElementById('bookingTaxiEditV201').getAttribute('aria-modal'),'true');
  w.document.getElementById('taxiEditCloseV201').click();assert.equal(w.document.getElementById('bookingPickerV37').inert,false);run('window.closeBookingPickerV305()');
  w.__fixtureNowIso='2099-01-04T17:59:00Z';run("window.openBookingPickerV37();window.customerDesignOpenTaxi(70,'')");
  assert(!w.document.getElementById('bookingTaxiEditV201').classList.contains('hidden'),'18:59 uses original taxi approval form');
  w.document.getElementById('taxiEditCloseV201').click();
  w.__fixtureNowIso='2099-01-04T18:00:00Z';run("window.customerDesignOpenTaxi(70,'')");
  assert(!w.document.getElementById('supportChatModalV52').classList.contains('hidden'),'19:00 uses original late taxi message');
  w.document.getElementById('supportChatCloseV52').click();
  const lateCancel=run("cancelBooking({dataset:{request:'70',reservation:''}})");
  assert.equal(w.document.querySelectorAll('[data-cancel-reason]').length,3);
  w.document.querySelector('[data-cancel-reason="illness"]').click();await lateCancel;
  assert(!w.document.getElementById('supportChatModalV52').classList.contains('hidden'),'19:00 cancellation opens message instead of cancel RPC');
  assert.match(w.document.getElementById('supportMessageBodyV52').value,/zrušenie rezervácie/);
  assert.match(w.document.getElementById('supportMessageBodyV52').value,/Psík ochorel/);
  assert.equal(run('state.data.requests[0].status'),'approved','late cancellation leaves booking intact');
  w.document.getElementById('supportChatCloseV52').click();
  w.__fixtureNowIso='2099-01-05T09:00:00Z';run("window.openBookingPickerV37();renderDays();window.customerDesignPickerRender()");
  assert.equal(w.document.getElementById('designWeekDeadline').hidden,true,'already registered this week does not see the missed-Sunday reminder');
  const registeredWeekFixture=run('JSON.stringify(state.data)');
  const noticeCase=(requests,reservations,visible,message,history=[],visits=[])=>{
    run(`state.data.requests=${JSON.stringify(requests)};state.data.reservations=${JSON.stringify(reservations)};state.data.booking_history=${JSON.stringify(history)};state.data.visits=${JSON.stringify(visits)};renderDays();window.customerDesignPickerRender()`);
    assert.equal(!!w.document.getElementById('designWeekDeadline')&&!w.document.getElementById('designWeekDeadline').hidden,visible,message);
  };
  const weekRequest={id:880,dog_id:1,reservation_date:'2099-01-07',status:'pending'};
  noticeCase([weekRequest],[],false,'pending request hides reminder before approval');
  noticeCase([{...weekRequest,status:'approved'}],[],false,'approved request hides reminder');
  noticeCase([],[{...weekRequest,id:881,status:'booked'}],false,'staff-created booking without customer request hides reminder');
  noticeCase([],[{...weekRequest,id:881,status:'attended',reservation_date:'2099-01-05'}],false,'completed visit this week still counts');
  noticeCase([],[],false,'past staff booking from real bootstrap history counts',[{dog_id:1,reservation_date:'2099-01-05',status:'attended'}]);
  noticeCase([],[],false,'recorded visit counts when upcoming reservations no longer contain it',[],[{dog_id:1,visit_date:'2099-01-05'}]);
  noticeCase([{...weekRequest,reservation_id:881,status:'approved'}],[{...weekRequest,id:881,status:'cancelled'}],true,'cancelled reservation cannot be revived by a stale approved request');
  noticeCase([{...weekRequest,status:'rejected'},{...weekRequest,id:882,status:'cancelled'}],[],true,'rejected and cancelled requests do not hide reminder');
  noticeCase([{...weekRequest,reservation_date:'2099-01-12'}],[],false,'valid next-week booking suppresses the generic missed-Sunday reminder');
  noticeCase([{...weekRequest,reservation_date:'2099-01-21'}],[],false,'future booking beyond next week also suppresses the generic missed-Sunday reminder');
  noticeCase([{...weekRequest,reservation_date:'2099-01-21',status:'cancelled'}],[],true,'a far cancelled booking does not suppress the generic reminder');
  noticeCase([{...weekRequest,reservation_date:'2098-12-31'}],[],true,'previous-week booking does not suppress this-week reminder');
  noticeCase([{...weekRequest,dog_id:999}],[],true,'unassigned dog does not suppress account reminder');
  if(count===2){
    noticeCase([{...weekRequest,dog_id:2}],[],true,'second dog booking must not hide guidance for the first dog');
    run('state.selectedDogId=2;renderDays()');assert.equal(w.document.getElementById('designWeekDeadline').hidden,true,'switching to the booked dog hides its reminder');
    run('state.selectedDogId=1');
  }
  noticeCase([],[],true,'no registration this week shows guidance');
  assert.equal(w.document.getElementById('designWeekDeadline').hidden,false,'Monday keeps closed-week guidance by calendar');
  assert.notEqual(w.getComputedStyle(w.document.getElementById('designWeekDeadline')).display,'none','legacy closed-week CSS cannot hide the Monday notice');
  assert(w.document.getElementById('designWeekDeadline').closest('#designNearest'),'closed notice belongs to Overview');
  assert.match(w.document.querySelector('#designWeekDeadline strong').textContent,/Nestihli ste rezervovať miesto do nedele/);
  assert.match(w.document.querySelector('#designWeekDeadline span').textContent,/odošlite žiadosť a počkajte na schválenie/);
  assert(w.document.querySelector('#bookingPickerCloseV37 svg'),'close glyph is geometrically centred vector');
  assert.equal(w.document.getElementById('designReservationNotice').hidden,true,'Monday missed-deadline notice replaces the next-week reminder');
  assert.match(w.document.getElementById('designReservationNotice').textContent,/do nedele 11\. 1\. do 20:00/);
  assert.equal(w.document.getElementById('designReservationNotice').dataset.weekFrom,'2099-01-12');
  assert.equal(w.document.querySelectorAll('#designNearest .compact-overview-grid-v437').length,0,'no duplicate overview calendar; booking remains in the picker');
  assert.match(w.document.getElementById('designReservationNotice').textContent,/Na rezerváciu zostáva[jú]* \d+ d/);
  assert(w.document.getElementById('designReservationNotice').closest('#designNearest'));
  // A past visit from this week silences only the missed-week branch; it must
  // not hide the forward-looking countdown when nothing active remains.
  w.__fixtureNowIso='2099-01-07T09:00:00Z';
  const nextWeekCase=(requests,reservations,hidden,message)=>{
    const earlierThisWeek={...weekRequest,id:879,reservation_date:'2099-01-05',status:'approved'};
    run(`state.data.requests=${JSON.stringify([...requests,earlierThisWeek])};state.data.reservations=${JSON.stringify(reservations)};state.data.booking_history=[];state.data.visits=[];renderDays();window.customerDesignPickerRender()`);
    assert.equal(w.document.getElementById('designReservationNotice').hidden,hidden,message);
    assert.equal(w.document.querySelectorAll('#designReservationNotice').length,1,'one next-week notice after rerenders');
  };
  const nextRequest={...weekRequest,reservation_date:'2099-01-12'};
  nextWeekCase([],[],false,'a past visit this week does not hide next-week reminder');
  nextWeekCase([weekRequest],[],true,'an active booking today does hide next-week reminder');
  nextWeekCase([{...weekRequest,reservation_date:'2099-01-09'}],[],true,'an active booking later this week also hides next-week reminder');
  nextWeekCase([nextRequest],[],true,'next-week pending registration hides its reminder');
  nextWeekCase([{...nextRequest,status:'approved'}],[],true,'next-week approval hides its reminder');
  nextWeekCase([],[{...nextRequest,id:881,status:'booked'}],true,'staff next-week booking hides reminder');
  const farRequest={...weekRequest,reservation_date:'2099-01-21'};
  nextWeekCase([farRequest],[],true,'pending beyond next week hides the countdown');
  nextWeekCase([{...farRequest,status:'approved'}],[],true,'approved beyond next week hides the countdown');
  nextWeekCase([],[{...farRequest,id:881,status:'booked'}],true,'staff booking beyond next week hides the countdown');
  nextWeekCase([{...farRequest,status:'cancelled'}],[],false,'far cancelled booking leaves the countdown');
  nextWeekCase([{...farRequest,status:'approved',reservation_id:881}],[{...farRequest,id:881,status:'cancelled'}],false,'a far cancelled reservation overrides stale approval');
  nextWeekCase([{...nextRequest,status:'cancelled'},{...nextRequest,status:'rejected'}],[],false,'cancelled/rejected do not count');
  nextWeekCase([{...nextRequest,status:'approved',reservation_id:881}],[{...nextRequest,id:881,status:'cancelled'}],false,'cancelled reservation overrides stale approved request');
  nextWeekCase([{...nextRequest,dog_id:999}],[],false,'foreign dog does not hide reminder');
  if(count===2)nextWeekCase([{...nextRequest,dog_id:2}],[],false,'sibling registration does not hide the selected dog next-week reminder');
  run(`state.data=JSON.parse(${JSON.stringify(registeredWeekFixture)});renderDays()`);
  w.__fixtureNowIso='2099-01-04T20:00:00Z';run('window.openBookingPickerV37()');
  assert.equal(w.document.getElementById('designWeekDeadline').hidden,true,'late-week notice does not appear on preceding Sunday');
  w.__fixtureNowIso='2099-01-05T09:00:00Z';run('window.openBookingPickerV37()');
  run("state.data.availability.days[1].available=2;state.data.availability.days[1].occupied=6;renderDays();window.customerDesignPickerRender()");
  // On both account types the next-week pattern is a draft; rerender never re-adds manually removed days.
  const priorSeedFixture=run('JSON.stringify(state.data)');
  run("state.data.requests=[];state.data.reservations=[];state.data.booking_history=state.data.dogs.map(d=>({dog_id:d.id,reservation_date:'2098-12-31',status:'attended'}));renderDays();window.openBookingPickerV37()");
  const suggested=w.document.querySelector('.booking-day-v37[data-date="2099-01-14"]');
  assert(suggested?.classList.contains('selected'),'shared weekday is preselected for one/two dogs');
  assert.match(w.document.getElementById('bookingPickerSmartDaysV199').textContent,/Predvybraté podľa minulého týždňa/);
  suggested.click();run('window.customerDesignRefreshCalendarV351()');
  assert(!w.document.querySelector('.booking-day-v37[data-date="2099-01-14"]').classList.contains('selected'),'manual deselection survives rerender');
  if(count===2){
    assert.equal(w.document.querySelector('[data-compact-dog="both"]').getAttribute('aria-pressed'),'true');
    w.document.querySelector('[data-compact-dog="1"]').click();
    assert.equal(w.document.querySelector('[data-compact-dog="1"]').getAttribute('aria-pressed'),'true');
    w.document.querySelector('[data-compact-dog="both"]').click();
  }
  run('state.data=JSON.parse('+JSON.stringify(priorSeedFixture)+');renderDays();window.openBookingPickerV37()');
  const lateDay=w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]');
  assert.equal(lateDay.dataset.contact,'false','Sunday planning reminder no longer blocks a normal request');
  assert.equal(lateDay.dataset.capacityLevel,'limited');
  assert.equal(lateDay.querySelector('span').textContent,'Voľné: 2','available places, not occupancy');
  assert(!lateDay.querySelector('.design-capacity-dot'),'capacity dot is removed');
  run("state.data.availability.days[1].capacity=11;state.data.availability.days[1].available=6;state.data.availability.days[1].occupied=5;window.customerDesignRefreshCalendarV351()");
  let threshold=w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]');
  assert.equal(threshold.dataset.capacityLevel,'free');assert.equal(threshold.querySelector('span').textContent,'Voľné: 6');assert(!threshold.querySelector('span').classList.contains('calendar-count-hidden-v439'));
  run("state.data.availability.days[1].available=5;state.data.availability.days[1].occupied=6;window.customerDesignRefreshCalendarV351()");
  threshold=w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]');
  assert.equal(threshold.dataset.capacityLevel,'limited');assert.equal(threshold.querySelector('span').textContent,'Voľné: 5');assert(!threshold.querySelector('span').classList.contains('calendar-count-hidden-v439'));
  run("state.data.availability.days[1].capacity=8;state.data.availability.days[1].available=2;state.data.availability.days[1].occupied=6;window.customerDesignRefreshCalendarV351()");
  run('globalThis.beforeDeadlineFixture=JSON.stringify(state.data)');w.__savedDeadlineApi=run('api');
  // An explicit manual single-date booking first clears the optional preselection.
  for(const date of [...w.document.querySelectorAll('.booking-day-v37.selected')].map(b=>b.dataset.date))w.document.querySelector('.booking-day-v37[data-date="'+date+'"]').click();
  w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]').click();
  assert(w.document.getElementById('supportChatModalV52').classList.contains('hidden'),'before D−1 19:00 selects the day without opening chat');
  assert.equal(w.document.getElementById('bookingPickerSubmitV37').hidden,false);
  run("api=async(payload)=>{globalThis.deadlinePayload=payload;const rows=(payload.dog_ids||[payload.dog_id]).map((dog_id,i)=>({id:800+i,dog_id,reservation_date:'2099-01-06',status:'pending',taxi_mode:'none',can_manage:true}));return payload.action==='request_dogs_bookings'?{data:{bookings:rows}}:{data:rows[0]}};");
  const tactile=[];Object.defineProperty(w.navigator,'vibrate',{configurable:true,value:ms=>{tactile.push(ms);return true;}});
  w.document.getElementById('bookingPickerSubmitV37').click();await new Promise(r=>setTimeout(r,40));assert(tactile.includes(25),'server-confirmed booking requests optional success haptic');
  assert.equal(w.document.getElementById('bookingPickerSubmitV37').dataset.swipeState,'success','show success only after fixture server acceptance');assert.match(w.document.getElementById('bookingPickerSubmitV37').textContent,/Rezervácia odoslaná/);assert(!w.document.getElementById('bookingPickerV37').classList.contains('hidden'),'accepted result remains visible without an artificial timer');assert.equal(w.document.getElementById('designWeekDeadline').hidden,true,'local acceptance hides the warning without restart');run('window.closeBookingPickerV305()');assert(w.document.getElementById('bookingPickerV37').classList.contains('hidden'));
  assert.equal(run('deadlinePayload.action'),count===2?'request_dogs_bookings':'request_booking');
  assert.equal(run("state.data.requests.filter(r=>r.reservation_date==='2099-01-06').length"),count,'normal request includes every selected dog');
  run('api=window.__savedDeadlineApi;state.data=JSON.parse(beforeDeadlineFixture);renderDays();window.openBookingPickerV37()');photo=w.document.querySelector('.design-friend-strip img');
  w.__fixtureNowIso='2099-01-05T17:59:00Z';run('window.openBookingPickerV37()');
  assert.equal(w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]').dataset.contact,'false','18:59 still accepts normal requests');
  run('state.data.availability.days[1].available=0;window.openBookingPickerV37()');
  const fullDay=w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]');
  assert(!fullDay.disabled,'full day can open an enquiry');assert.equal(fullDay.dataset.contact,'true');fullDay.click();
  if(count===2)assert.match(w.document.getElementById('supportMessageBodyV52').value,/Bella a Iris/);
  run("api=async(payload)=>{globalThis.fullCapacityPayload=payload;return {data:{message:{id:997,body:payload.message,sender_role:'customer',created_at:'2099-01-05T17:59:00Z'}}}};");
  w.document.getElementById('supportMessageSend').click();await new Promise(r=>setTimeout(r,30));
  assert.equal(run('fullCapacityPayload.action'),'send_message','full capacity sends only a message for one/two dogs');
  assert.equal(run("state.data.requests.filter(r=>r.reservation_date==='2099-01-06').length"),0,'full capacity creates no booking request');
  w.document.getElementById('supportChatCloseV52').click();run('api=window.__savedDeadlineApi');
  if(count===2){
    run('state.data.availability.days[1].available=1;window.openBookingPickerV37()');
    assert.equal(w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]').dataset.contact,'true','one remaining place cannot create a partial two-dog reservation');
    run('state.data.availability.days[1].available=0');
  }
  w.__fixtureNowIso='2099-01-05T18:00:00Z';
  run('state.data.availability.days[1].available=2;renderDays();window.openBookingPickerV37()');
  const contact=w.document.querySelector('.booking-day-v37[data-date="2099-01-06"]');
  assert.equal(contact.dataset.contact,'true','19:00 switches to message-only even with remaining capacity');
  assert.equal(contact.dataset.capacityLevel,'limited','remaining places retain yellow capacity independently of cutoff');
  assert(contact.classList.contains('week-closed-v127'),'deadline guard still active after yellow shading');

  contact.click();
  assert(!w.document.getElementById('supportChatModalV52').classList.contains('hidden'));
  if(count===2)assert.match(w.document.getElementById('supportMessageBodyV52').value,/Bella a Iris/);
  run("api=async(payload)=>{globalThis.afterCutoffPayload=payload;return {data:{message:{id:998,body:payload.message,sender_role:'customer',created_at:'2099-01-05T18:00:00Z'}}}};");
  w.document.getElementById('supportMessageSend').click();await new Promise(r=>setTimeout(r,30));
  assert.equal(run('afterCutoffPayload.action'),'send_message','after cutoff sending never creates a booking or interest');
  w.document.getElementById('supportChatCloseV52').click();run('api=window.__savedDeadlineApi;state.data=JSON.parse(beforeDeadlineFixture);renderDays()');photo=w.document.querySelector('.design-friend-strip img');
  w.__fixtureNowIso='2099-01-05T23:00:00Z';run("renderDays();window.customerDesignPickerRender()");
  assert.equal(w.document.getElementById('designWeekDeadline').hidden,true,'earlier registration this week still suppresses reminder on Tuesday');
  assert.equal(w.document.getElementById('designReservationNotice').hidden,false);
  const rolloverFixture=run('JSON.stringify(state.data)');
  const datedReminder=(now,monday,deadline,requests=[])=>{
    w.__fixtureNowIso=now;
    run(`state.data.requests=${JSON.stringify(requests)};state.data.reservations=[];state.data.booking_history=[];state.data.visits=[];state.data.availability.days=Array.from({length:10},(_,i)=>{const date=new Date(${JSON.stringify(monday)}+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+i+Math.floor(i/5)*2);return {date:date.toISOString().slice(0,10),available:8,capacity:8,occupied:0,bookings_open:true,dogs:[]}});renderDays();window.customerDesignPickerRender()`);
    const notice=w.document.getElementById('designReservationNotice');
    assert.equal(notice.dataset.deadline,deadline);
    assert(notice.closest('#designNearest'),'notice stays in Overview at date rollover');
    assert.equal(w.document.querySelectorAll('#bookingPickerV37 #designReservationNotice,#bookingPickerV37 #designWeekDeadline').length,0);
    return notice;
  };
  assert.equal(datedReminder('2026-10-22T10:00:00Z','2026-10-19','2026-10-25').hidden,true,'missed current-week guidance takes priority before Thursday cutoff');
  assert.match(w.document.getElementById('designReservationNotice').textContent,/25\. 10\. do 20:00/);
  if(process.env.DESIGN_EXPORT_DIR)fs.writeFileSync(process.env.DESIGN_EXPORT_DIR+'/reminder-'+count+'.html',dom.serialize().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
  assert.equal(datedReminder('2026-10-25T22:59:00Z','2026-10-19','2026-10-25',[{...weekRequest,reservation_date:'2026-10-26'}]).hidden,true,'booked next week stays hidden through Sunday');
  assert.equal(datedReminder('2026-10-25T23:00:00Z','2026-10-26','2026-11-01',[{...weekRequest,reservation_date:'2026-10-26'}]).hidden,true,'Bratislava Monday after DST retains the existing booking for today');
  assert.equal(w.document.getElementById('designWeekDeadline').hidden,true,'Monday current-week booking still suppresses the old missed-deadline notice');
  datedReminder('2026-10-26T09:00:00Z','2026-10-26','2026-11-01');
  assert.equal(w.document.getElementById('designWeekDeadline').hidden,false,'Monday with no current-week booking retains existing guidance');
  assert.match(w.document.getElementById('designReservationNotice').textContent,/1\. 11\. do 20:00/);
  assert.match(datedReminder('2026-11-27T11:00:00Z','2026-11-23','2026-11-29').textContent,/zostávajú 2 dni/);
  assert.match(datedReminder('2026-11-28T11:00:00Z','2026-11-23','2026-11-29').textContent,/zostáva 1 deň/);
  assert.match(datedReminder('2026-11-29T11:00:00Z','2026-11-23','2026-11-29').textContent,/Rezervujte dnes/);
  datedReminder('2026-12-31T11:00:00Z','2026-12-28','2027-01-03');
  datedReminder('2027-03-28T22:00:00Z','2027-03-29','2027-04-04');
  run(`state.data=JSON.parse(${JSON.stringify(rolloverFixture)})`);
  w.__fixtureNowIso='2099-01-01T10:00:00Z';run("window.closeBookingPickerV305();renderDays()");
  photo=w.document.querySelector('.design-friend-strip img');
  run('renderDog();renderPassSummary()');assert.equal(w.document.querySelector('.design-friend-strip img'),photo,'unrelated render preserves friend image');
  const vax=w.document.querySelector(count===1?'#bookingVaccinationStatus':'[data-dog-open-v254="2"].dual-dog-status-v254');vax.click();
  assert.equal(w.document.getElementById('dogDetailsModal').dataset.vaccineView,'summary');assert(w.document.getElementById('rabiesUntil').disabled);
  const vaccinationModal=w.document.getElementById('dogDetailsModal');
  assert(!vaccinationModal.classList.contains('hidden'),'read-only vaccination summary is visible');
  assert.doesNotMatch(w.document.getElementById('rabiesStatusV96').textContent,/Platnosť: ešte/);assert(w.document.getElementById('rabiesStatusV96').classList.contains('valid'),'31 days left is green');
  assert(w.document.querySelector('#rabiesStatusV96 .vacc-expiry-track-v471'));assert.match(w.document.querySelector('#rabiesStatusV96 .vacc-expiry-date-v471').textContent,/Platnosť do 1\. 2\. 2099/);
  assert.equal(w.document.getElementById('rabiesUntil').value,'2099-02-01');
  assert(w.document.getElementById('vaccWizardNextV470').classList.contains('hidden'),'summary is read-only, not a wizard step');
  w.document.getElementById('vaccWizardEditV470').click();assert(!vaccinationModal.classList.contains('hidden'));assert.equal(vaccinationModal.dataset.vaccineView,'photos');assert.equal(w.document.getElementById('dogId').value,String(count===1?1:2));assert(!w.document.getElementById('vaccWizardNextV470').disabled);
  run('closeDogDetails(true)');
  // Opening a photo roster now awaits thumbnail warmup. Simulate instant browser
  // cache completion so this fixture tests the actual async click flow, not LTE.
  const originalImageV404=w.Image;
  w.Image=class{set src(url){this._src=url;queueMicrotask(()=>this.onload?.())}get src(){return this._src}decode(){return Promise.resolve()}};
  w.document.querySelector('.design-friends-button').click();
  await new Promise(resolve=>setTimeout(resolve,25));
  assert.match(w.document.getElementById('customerDesignModalBody').textContent,/Kala/);
  assert.match(w.document.getElementById('customerDesignModalBody').textContent,/Prihlásený škôlkar/);
  const modalPhoto=w.document.querySelector('.design-roster-row img');run('renderDog()');assert.equal(w.document.querySelector('.design-roster-row img'),modalPhoto);
  w.document.querySelector('.design-modal-close').click();
  const calendarLinks=w.document.querySelectorAll('#weekDays .design-carousel-friends');assert.equal(calendarLinks.length,1);
  calendarLinks[0].click();await new Promise(resolve=>setTimeout(resolve,25));assert.equal(w.document.getElementById('customerDesignModalTitle').textContent,'Spolužiaci v škôlke');w.document.querySelector('.design-modal-close').click();
  run("state.data.requests.push({id:71,dog_id:1,reservation_date:'2099-01-06',status:'pending'},{id:72,dog_id:1,reservation_date:'2099-01-07',status:'approved'},{id:73,dog_id:2,reservation_date:'2099-01-07',status:'approved'},{id:74,dog_id:1,reservation_date:'2099-02-01',status:'approved'});renderDog()");
  assert.equal(w.document.querySelectorAll('.design-visit-card').length,3,'one carousel card per date in next two weeks');
  assert.equal(w.document.querySelectorAll('.design-visit-card[data-status=pending] img').length,0,'pending visit reveals no friends');
  assert.equal(w.document.querySelector('.design-friend-strip img'),photo,'adding another visit preserves existing decoded photo');
  w.document.querySelectorAll('.design-friends-button')[1].click();await new Promise(resolve=>setTimeout(resolve,25));assert.match(w.document.getElementById('customerDesignModalSubtitle').textContent,/7\. 1\./);w.document.querySelector('.design-modal-close').click();w.Image=originalImageV404;
  run("state.data.requests=state.data.requests.slice(0,1);state.data.requests[0].status='pending';renderDays();renderDog()");assert.equal(w.document.querySelectorAll('#weekDays .design-carousel-friends').length,0);assert.match(w.document.getElementById('designNearest').textContent,/Čaká na schválenie/);
  run('window.openBookingPickerV37()');assert.equal(w.document.querySelector('.booking-day-v37[data-date="2099-01-05"]').dataset.ownStatus,'pending');assert.match(w.document.querySelector('.booking-day-v37[data-date="2099-01-05"]').textContent,/Čaká$/);run('window.closeBookingPickerV305()');
  run("state.data.requests=[];state.data.passes=[];renderPassSummary();renderDays();renderDog()");assert.equal(w.document.getElementById('designTicket'),null,'single-entry card is not rendered');assert.match(w.document.getElementById('designNearest').textContent,/Zatiaľ nemáte vytvorenú rezerváciu/);
  run("state.data.availability.days[2].available=0");assert.equal(w.document.querySelector('#designNearest .design-empty-booking-cta'),null,'empty overview has no redundant booking CTA');run('window.openBookingPickerV37()');assert.equal(w.document.querySelectorAll('.booking-day-v37').length,15,'all three real availability weeks are rendered');
  const dateButton=w.document.querySelector('.booking-day-v37:not(:disabled)[data-contact="false"]');assert(dateButton);dateButton.click();
  assert.equal(w.document.querySelectorAll('#bookingPickerDaysV37 [data-taxi-toggle]').length,0);
  const taxi=w.document.querySelector('#bookingPickerTaxiByDayV91 [data-taxi-toggle]');assert(taxi);taxi.click();
  assert.equal(w.document.querySelectorAll('#bookingPickerTaxiByDayV91 [data-taxi-mode]').length,count===2?6:3);
  assert(w.document.querySelector('.taxi-directions-v459'),'compact taxi is below selected date');
  const outside=w.document.querySelector('.booking-day-v37:not(:disabled)[data-contact="false"]');assert(outside);outside.click();assert.equal(w.document.querySelectorAll('.taxi-directions-v459').length,0,'outside click closes transport options without replacing clicked target');
  if(!w.document.querySelector('#bookingPickerTaxiByDayV91 [data-taxi-toggle]'))w.document.querySelector('.booking-day-v37[data-date="'+outside.dataset.date+'"]').click();
  w.document.querySelector('#bookingPickerTaxiByDayV91 [data-taxi-toggle]').click();
  w.document.querySelector('#bookingPickerTaxiByDayV91 [data-taxi-mode="pickup"]').click();assert.equal(w.document.querySelector('#bookingPickerTaxiByDayV91 [data-taxi-mode="pickup"]').getAttribute('aria-pressed'),'true');
  assert.equal(w.document.getElementById('bookingPickerSubmitV37').disabled,false);
  assert.equal(w.document.getElementById('bookingPickerSubmitV37').hidden,false,'real reservation submit appears after selection');
  assert.equal(w.document.getElementById('designSelectedDaysTitle').textContent,'Vybraté dni');
  assert.equal(w.document.getElementById('bookingSelectionTrayV498').previousElementSibling.id,'bookingCalendarScrollV498','selected days remain below the calendar after selection');
  assert.equal(w.document.getElementById('designSelectedDaysTitle').nextElementSibling.id,'bookingPickerTaxiSectionV91','selected hint precedes selected dates');
  assert.equal(w.document.getElementById('designCapacityLegend'),null);
  assert.equal(w.document.getElementById('designMyBookings'),null,'booking page does not duplicate Overview');
  assert.equal(w.document.querySelector('.design-empty-booking-cta'),null,'no redundant empty reservation CTA');
  assert(w.document.getElementById('designReservationNotice').closest('#designNearest'),'deadline belongs only to Overview');
  assert.equal(w.document.querySelectorAll('#designReservationNotice').length,1,'calendar rerenders retain exactly one reminder');
  // A full-day enquiry preserves selected dates and scroll when returning.
  if(count===1){
   const picker=w.document.getElementById('bookingPickerV37');picker.scrollTop=120;
   w.document.querySelector('.booking-day-v37[data-full="true"]').click();
   assert(!picker.classList.contains('hidden'));
   assert(!w.document.querySelector('.booking-day-v37[data-full="true"]').disabled);
   assert(!w.document.getElementById('supportChatModalV52').classList.contains('hidden'));
   assert.equal(picker.inert,true);w.document.getElementById('supportChatCloseV52').click();
   assert.equal(picker.inert,false);assert.equal(picker.scrollTop,120);
   assert.equal(w.document.getElementById('bookingPickerSubmitV37').disabled,false,'selected days retained');
  }
  run("state.data.requests=[{id:90,dog_id:1,reservation_date:'2099-01-08',status:'rejected'}];renderDog()");
  assert.equal(w.document.querySelector('.design-visit-status.rejected'),null);assert.equal(w.document.querySelectorAll('.design-visit-card img').length,0);

  run("state.data.requests[0].status='approved';state.data.availability.days.forEach(d=>{d.dogs=[];d.anonymous_dogs=0});renderDog()");
  assert.match(w.document.querySelector('.design-no-friends').textContent,/Zatiaľ sa neprihlásil žiaden spolužiak/);
  assert.equal(w.document.querySelector('#designNearest h2').textContent,'📅 Moje rezervácie');
  assert.equal(w.document.getElementById('signupPhonePrefix').tabIndex,-1,'number is next in sequential phone input');
  run("state.data.notifications=[{id:123,notification_type:'dog_approved',read_at:null}]");
  assert.equal(run('customerUnreadBadgeCountV186()'),1,'unread dog approval counts toward badge');
  run("window.__customerOnboardingCompleteV75=true;globalThis.noticeReadCalls=[];globalThis.oldNoticeApi=api;api=async body=>{noticeReadCalls.push(body);return true};renderNotifications()");
  await run('acknowledgeAssignedDogNoticeV312()');
  assert.equal(w.document.getElementById('notificationPopup')?.classList.contains('hidden')??true,true,'dog approval never opens popup');
  assert.equal(run('noticeReadCalls.length'),1,'concurrent acknowledgement is coalesced');
  assert.equal(run('noticeReadCalls[0].notification_ids.join()'),'123','only the dog approval is marked read');
  assert.equal(run('customerUnreadBadgeCountV186()'),0,'badge clears after completed onboarding');
  run("state.data.notifications=[{id:124,notification_type:'dog_approved'},{id:125,notification_type:'day_closed',title:'Zatvorený deň'}];api=async()=>{throw Error('offline')};renderNotifications()");
  await run('acknowledgeAssignedDogNoticeV312()');
  assert(!run('state.data.notifications[0].read_at'),'failed acknowledgement remains unread for retry');
  assert.match(w.document.getElementById('notificationPopupList').textContent,/Zatvorený deň/,'other notifications stay visible');
  assert(!w.document.getElementById('notificationPopupList').textContent.includes('priradený'),'dog approval stays excluded with other notices');
  run('api=oldNoticeApi;window.__customerOnboardingCompleteV75=false');
  // Real gesture handler, interrupted pinch, next single-finger gesture and editor reuse.
  run('ensurePhotoEditor()');const canvas=w.document.getElementById('photoCropCanvas');
  canvas.getBoundingClientRect=()=>({left:0,top:0,width:640,height:640});
  canvas.getContext=()=>({clearRect(){},drawImage(){}});
  run('beginPhotoEditV89({width:1000,height:1000})');
  const pointer=(type,id,x,primary=false)=>{const e=new w.Event(type,{cancelable:true});Object.assign(e,{pointerId:id,clientX:x,clientY:200,pointerType:'touch',isPrimary:primary});canvas.dispatchEvent(e)};
  pointer('pointerdown',1,100,true);pointer('pointerdown',2,300);pointer('pointermove',2,400);
  assert.equal(run('state.photoEdit.zoom'),1.5,'two fingers zoom');
  pointer('lostpointercapture',2,400);pointer('pointermove',1,140);
  assert.equal(run('state.photoEdit.zoom'),1.5,'remaining finger only pans');
  pointer('pointerdown',3,200,true);pointer('pointermove',3,250);
  assert.equal(run('state.photoEdit.zoom'),1.5,'new primary touch discards interrupted gesture');
  run('closePhotoEditor();beginPhotoEditV89({width:1000,height:1000})');pointer('pointerdown',4,200,true);pointer('pointermove',4,260);
  assert.equal(run('state.photoEdit.zoom'),1,'editor reuse clears prior touches');
  run('closePhotoEditor()');

  run("window.closeBookingPickerV305();window.__customerOnboardingCompleteV75=true;state.data.notifications=[{id:999,notification_type:'booking_rejected',title:'Rezervácia nebola schválená',body:'Synthetic rejection',read_at:null}];renderNotifications()");
  assert.match(w.document.getElementById('notificationPopupList').textContent,/Synthetic rejection/);
  w.document.getElementById('notificationPopupClose').click();
  assert.equal(run('state.data.notifications[0].read_at!==null'),true);
  new vm.Script(fs.readFileSync('back-swipe.js','utf8')).runInContext(c);
  w.HTMLElement.prototype.getClientRects=function(){return this.closest('.hidden,[hidden]')||w.getComputedStyle(this).display==='none'?[]:[{left:0,right:390,top:0,bottom:800}];};
  function swipe(target=w.document.body,x=70){
    const event=(type,touches,changed=[])=>{const e=new w.Event(type,{bubbles:true,cancelable:true});Object.defineProperties(e,{touches:{value:touches},changedTouches:{value:changed}});target.dispatchEvent(e);};
    const start={clientX:x,clientY:120,identifier:1},end={clientX:x+140,clientY:120,identifier:1};event('touchstart',[start]);event('touchmove',[end]);event('touchend',[],[end]);
  }
  // Navigation fixture has completed onboarding; retain separate mandatory-form guard below.
  run("loading(false);document.getElementById('installGuideContinue')?.click();window.runCustomerOnboardingV75=()=>{};state.data.profile.privacy_notice_acknowledged_at='2099-01-01';state.data.profile.push_prompt_answered_at='2099-01-01';document.querySelectorAll('.onboarding-modal-v75,#privacyInfoModal,#schoolTermsModal').forEach(el=>el.classList.add('hidden'));showApp();switchTab('menu')");
  const ios=count===2,back=()=>swipe(w.document.body,ios?10:70);
  if(ios){swipe();assert.equal(run('state.activeTab'),'menu','iOS drag from the middle is not back');}
  back();assert.equal(run('state.activeTab'),'booking');
  run('window.openBookingPickerV37()');swipe(w.document.getElementById('bookingPickerV37'),10);assert(w.document.getElementById('bookingPickerV37').classList.contains('hidden'));
  const checkLayerBack=()=>{assert.equal(run('state.activeTab'),ios?'menu':'booking','iOS closes just the current layer; Android keeps its existing overview shortcut');if(ios){back();assert.equal(run('state.activeTab'),'booking');}};
  run("switchTab('menu');openDogDetails('details',false);document.getElementById('dogBreed').value='Synthetic unsaved change'");w.confirm=()=>false;back();assert(!w.document.getElementById('dogDetailsModal').classList.contains('hidden'),'swipe respects unsaved fields without name');w.confirm=()=>true;back();assert(w.document.getElementById('dogDetailsModal').classList.contains('hidden'));checkLayerBack();
  run("switchTab('menu');openDogDetails('vaccinations',false)");back();assert(w.document.getElementById('dogDetailsModal').classList.contains('hidden'));checkLayerBack();
  run("switchTab('menu');openDogDetails('details',true)");back();assert(!w.document.getElementById('dogDetailsModal').classList.contains('hidden'),'mandatory form stays open');run('closeDogDetails(true);switchTab("booking")');
  assert.deepEqual(errors,[]);
  console.log('PASS design '+count+' dog(s): 10/20 used paws, stable photos, optional L4, original editor, consent roster/shared entry, pending privacy, single ticket, empty CTA, 10 dates, optional per-dog taxi');
 }finally{w.close()}
}
(async()=>{await scenario(1);await scenario(2)})().catch(e=>{console.error(e);process.exitCode=1});


