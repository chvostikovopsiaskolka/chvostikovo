const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
const pilot='synthetic-bella-owner',preview='synthetic-overview-owner',ordinary='synthetic-browser';
const hash=createHash('sha256').update(pilot).digest('hex');
const design=fs.readFileSync(process.env.CALENDAR_SOURCE||'customer-design.js','utf8');
assert.match(design,/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/);
assert.match(design,/BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''/,'no assistant account assigned in production');
const syntheticDesign=design.replace(/BELLA_PILOT_ACCOUNT_SHA256_V450='[a-f0-9]{64}'/,"BELLA_PILOT_ACCOUNT_SHA256_V450='"+createHash('sha256').update(preview).digest('hex')+"'").replace("BELLA_ASSISTANT_ACCOUNT_SHA256_V457=''","BELLA_ASSISTANT_ACCOUNT_SHA256_V457='"+hash+"'");
(async()=>{
 let browser;try{
 browser=await engine.launch(engine===webkit?{headless:true,executablePath:process.env.WEBKIT_PATH||undefined}:{headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const dogs of [1])for(const scenario of ((process.env.ROSTER_ONLY||process.env.RENEWAL_NOTICE_ONLY)?[320,390]:[320,360,390,430,'contact'])){
 const width=scenario==='contact'?390:scenario;
 const context=await browser.newContext({viewport:{width,height:844},colorScheme:'light',reducedMotion:'no-preference',hasTouch:true,serviceWorkers:'block',...(engine===webkit?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}:{})}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
 if(url.pathname==='/bella-passport-jakarta.ttf')return route.fulfill({body:fs.readFileSync(f),contentType:'font/ttf'});
 if(url.pathname.endsWith('/storage/fixture-dog.png'))return route.fulfill({body:fs.readFileSync('bella-pilot-v450.webp'),contentType:'image/webp'});
 if(url.pathname.endsWith('/fixture/notice.png'))return route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="160"><rect width="100" height="160" fill="pink"/></svg>',contentType:'image/svg+xml'});
 if(url.hostname==='inbox.fixture'&&fs.existsSync(f))return route.fulfill({body:url.pathname==='/customer-design.js'?syntheticDesign:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':'text/html'});
 return route.fulfill({body:'[]',contentType:'application/json'});
 });
  await page.addInitScript(()=>{const NativeDate=Date;window.__calendarTestNowV442='2026-12-29T10:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__calendarTestNowV442||NativeDate.now()]));}static now(){return window.__calendarTestNowV442?new NativeDate(window.__calendarTestNowV442).getTime():NativeDate.now();}};sessionStorage.setItem('chvostikovo_install_guide_seen_v1','1');Object.defineProperty(navigator,'serviceWorker',{value:undefined});window.__noticeFixture=[];window.__noticeReads=[];window.__calls=[];window.fetch=async(url,opts={})=>{window.__calls.push(String(url));let data=[];if(String(url).includes('portal_announcements?'))data=window.__noticeFixture;if(String(url).includes('portal_announcement_dismissals?')){if(opts.method==='POST')window.__noticeReads.push(JSON.parse(opts.body).announcement_id);else data=window.__noticeReads.map(announcement_id=>({announcement_id}));}return {ok:true,status:200,json:async()=>data,text:async()=>JSON.stringify(data),headers:{get:()=>''}};};});
  await page.goto('https://inbox.fixture/');await page.waitForTimeout(400);
  await page.evaluate(dogs=>{queueCustomerSync=()=>{};window.runCustomerOnboardingV75=()=>{};state.session={user:{id:'synthetic-browser'},access_token:'fixture',expires_at:Date.parse('2100-01-01T00:00:00Z')/1000};state.selectedDogId=1;state.data={profile:{status:'active',intro_guide_eligible:false,privacy_notice_acknowledged_at:'2026-01-01',push_prompt_answered_at:'2026-01-01'},dogs:Array.from({length:dogs},(_,i)=>({id:i+1,name:i?'Iris':'Bella',sex:i?'male':'female',default_entry_type:'single',photo_path:'fixture/dog',photo_url:i?null:'https://inbox.fixture/storage/fixture-dog.png',share_name_photo_at:'2026-01-01'})),messages:[],conversation_id:7,vaccinations:Array.from({length:dogs},(_,i)=>['rabies','infectious','kennel_cough'].map(vaccination_type=>({dog_id:i+1,vaccination_type,valid_until:'2099-12-31'}))).flat(),vaccination_proofs:Array.from({length:dogs},(_,i)=>({id:i+1,dog_id:i+1,storage_path:'fixture'})),dog_onboarding:Array.from({length:dogs},(_,i)=>({dog_id:i+1,details_prompt_answered_at:'2026-01-01'})),passes:[],requests:[],reservations:[],visits:[],pass_requests:[],monthly_totals:[],notifications:[],availability:{days:[]}};showApp();renderAll();loading(false);window.__customerOnboardingCompleteV75=true;return loadAnnouncements(true);},dogs);

 await page.evaluate(()=>{
  window.__calendarTestNowV442='2026-12-26T17:50:00+01:00';
  state.session.user.id='synthetic-overview-owner';state.data.passport_vaccine_pilot_dog_id=1;
  state.data.vaccinations=state.data.vaccinations.map(v=>({...v,valid_until:v.vaccination_type==='kennel_cough'?'2026-12-31':'2027-01-31'}));
  state.data.availability.days=['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-04','2027-01-05'].map((date,i)=>({date,capacity:8,occupied:i===1||i===2?1:0,available:i===1||i===2?7:8,bookings_open:i!==3&&i!==4}));
  renderAll();
 });
 const day28=page.locator('.booking-day-v37[data-date="2026-12-28"]');const day29=page.locator('.booking-day-v37[data-date="2026-12-29"]'),day30=page.locator('.booking-day-v37[data-date="2026-12-30"]');
 await day29.waitFor({state:'visible'});
 const renewalAppearance=async modal=>{const output=await modal.evaluate(async e=>{const image=e.querySelector('.bellin-renewal-portrait'),card=e.querySelector('.legal-card'),x=e.querySelector('#passRenewalCloseV38'),yes=e.querySelector('#passRenewalRequestV38'),later=e.querySelector('#passRenewalLaterV38');await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const c=canvas.getContext('2d');c.drawImage(image,0,0);const data=c.getImageData(0,0,canvas.width,canvas.height).data;let minX=canvas.width,minY=canvas.height,maxX=0,maxY=0;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>16){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}const r=image.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height),ox=r.x+(r.width-canvas.width*scale)/2,oy=r.y+(r.height-canvas.height*scale)/2,alpha={left:ox+minX*scale,top:oy+minY*scale,right:ox+(maxX+1)*scale,bottom:oy+(maxY+1)*scale},cr=card.getBoundingClientRect(),xr=x.getBoundingClientRect();const html=document.documentElement,old=html.dataset.customerTheme;const snap=theme=>{html.dataset.customerTheme=theme;return [yes,later].map(n=>{const s=getComputedStyle(n),r=n.getBoundingClientRect();return {background:s.backgroundColor,color:s.color,border:s.borderTopWidth,width:r.width,height:r.height}})};const light=snap('light'),dark=snap('dark');if(old===undefined)delete html.dataset.customerTheme;else html.dataset.customerTheme=old;return {alpha,card:{top:cr.top,left:cr.left,right:cr.right},close:{left:xr.left,right:xr.right,top:xr.top,bottom:xr.bottom},outside:!card.contains(image),shellOverflow:getComputedStyle(image.parentElement).overflow,light,dark,viewport:[innerWidth,innerHeight]};});assert(output.outside&&output.shellOverflow==='visible'&&output.alpha.top>=0&&output.alpha.top<output.card.top&&output.alpha.right<=output.close.left+1&&output.alpha.left>=0&&output.alpha.bottom<=output.viewport[1],JSON.stringify(output));assert.equal(output.light[0].background,'rgb(118, 54, 84)');assert.equal(output.light[0].color,'rgb(255, 255, 255)');assert.equal(output.dark[0].background,'color(srgb 0.538039 0.323529 0.425294)');assert.equal(output.dark[0].color,'rgb(255, 255, 255)');for(const mode of [output.light,output.dark]){assert.equal(mode[1].border,'0px');assert.equal(mode[1].background,'rgba(0, 0, 0, 0)');assert(mode.every(x=>x.height>=44));assert(Math.abs(mode[0].width/mode[1].width-7/3)<.15);}return output;};
 if(process.env.RENEWAL_NOTICE_ONLY){for(const mode of ['expired','used_up','future','shared']){await page.evaluate(mode=>{state.data.passes=mode==='expired'?[{id:80,dog_id:1,status:'expired',used_entries:2,total_entries:10,valid_until:'2026-12-20'}]:mode==='used_up'?[{id:83,dog_id:1,status:'used_up',used_entries:10,total_entries:10}]:mode==='future'?[{id:82,dog_id:1,status:'active',used_entries:2,total_entries:10,valid_from:'2026-12-01',valid_until:'2026-12-29'}]:[];if(mode==='shared')state.data.dogs.push({...state.data.dogs[0],id:2,name:'Fixture second dog'});void window.showPostBookingPassChoicesV281([mode==='future'?{dogId:1,passId:82,date:'2026-12-30',reason:'expiry',total:10}:mode==='shared'?{dogId:1,date:'2026-12-30',reason:'single',total:20,sharedDogIds:[1,2],lastDogId:2}:{dogId:1,date:'2026-12-29',reason:'single',total:10}]);},mode);const m=page.locator('#passRenewalModalV38[data-bellin-draft-renewal]');await m.waitFor();const proof=await renewalAppearance(m);console.log('PASS actual renewal portrait/CTA',engine.name(),width,mode,JSON.stringify(proof.alpha));await m.locator('#passRenewalLaterV38').click();await m.waitFor({state:'hidden'});assert.equal(await page.locator('#passRenewalModalV38 .bellin-renewal-shell').count(),0);}for(const total of [10,20]){const passId=9000+total;await page.evaluate(({total,passId})=>{state.data.dogs=state.data.dogs.filter(d=>d.id===1);state.data.passes=[{id:passId,dog_id:1,status:'active',used_entries:total-1,total_entries:total,valid_from:'2026-12-01',valid_until:'2027-01-31'}];void window.showPostBookingPassChoicesV281([{dogId:1,passId,date:'2026-12-30',reason:'last',total,confirmedFinal:true}]);},{total,passId});const m=page.locator('#passRenewalModalV38[data-bellin-draft-renewal]');await m.waitFor();await m.locator('#passRenewalLaterV38').click();await m.waitFor({state:'hidden'});await page.evaluate(({total,passId})=>void window.showPostBookingPassChoicesV281([{dogId:1,passId,date:'2026-12-30',reason:'last',total,confirmedFinal:true}]),{total,passId});assert.equal(await m.count(),0);await page.evaluate(({total,passId})=>{state.data.passes[0].status='used_up';state.data.passes[0].used_entries=total;void window.showPostBookingPassChoicesV281([{dogId:1,passId,date:'2026-12-31',reason:'single',total}]);},{total,passId});await m.waitFor();assert.match(await m.locator('.bellin-renewal-bubble').innerText(),new RegExp('obnovu '+total+'-vstupovej'));await m.locator('#passRenewalLaterV38').click();await m.waitFor({state:'hidden'});await page.evaluate(({total,passId})=>void window.showPostBookingPassChoicesV281([{dogId:1,passId,date:'2027-01-04',reason:'single',total}]),{total,passId});assert.equal(await m.count(),0);console.log('PASS per-device last→ended→repeat suppression',engine.name(),width,total);}await context.close();continue;}

 if(scenario!=='contact'){
   const saved=await page.evaluate(()=>{const day=state.data.availability.days.find(x=>x.date==='2026-12-29');const original={requests:state.data.requests,roster:day.dogs,theme:document.documentElement.dataset.customerTheme};state.data.requests=[{id:901,dog_id:1,status:'approved',reservation_date:'2026-12-29',entry_type:'single',can_manage:true}];day.dogs=Array.from({length:6},(_,i)=>({dog_id:i+91,name:'Fixture '+(i+1),sex:i%3===0?'male':i%3===1?'female':null,photo_url:'https://inbox.fixture/storage/fixture-dog.png?friend='+i,has_photo:true}));renderAll();return original;});
   const row=page.locator('#designNearest .design-visit-card[data-status=approved]').first();await row.waitFor();await page.locator('#bellaOverviewVaccines .bellin-vaccine-carousel .bellin-state-icon[data-tone=valid]').first().waitFor();
   for(const theme of ['light','dark']){
     await page.evaluate(t=>{document.documentElement.dataset.customerTheme=t;},theme);
     const badges=await page.evaluate(()=>{const rail=document.querySelector('#bellaOverviewVaccines .bellin-vaccine-carousel'),cards=[...rail.querySelectorAll('.care-card')].slice(0,2),approved=document.querySelector('#designNearest [data-status=approved]>.bellin-state-icon'),r=rail.getBoundingClientRect();return {care:cards.map(c=>{const b=c.querySelector('.bellin-state-icon'),x=b.getBoundingClientRect(),a=c.getBoundingClientRect();return {full:x.top>=r.top+.5&&x.left>=r.left-.5&&x.bottom<=r.bottom+1,width:x.width,height:x.height,protrusion:a.top-x.top,color:getComputedStyle(b).backgroundColor,tone:b.dataset.tone,stroke:getComputedStyle(b.querySelector('svg')).stroke};}),booking:getComputedStyle(approved).backgroundColor,bookingStroke:getComputedStyle(approved.querySelector('svg')).stroke};});
     assert.equal(badges.booking,'rgb(33, 98, 66)');assert.equal(badges.bookingStroke,'rgb(255, 255, 255)');assert(badges.care.length===2&&badges.care.every(x=>x.full&&x.width===25&&x.height===25&&x.protrusion>=6),JSON.stringify({theme,badges}));assert(badges.care.filter(x=>x.tone==='valid').every(x=>x.color===badges.booking&&x.stroke===badges.bookingStroke),JSON.stringify(badges));
     await row.locator('.design-friends-inline').click();const modal=page.locator('#customerDesignModal[data-bella-modal=classmates]');await modal.locator('.design-photo-ready-v404').first().waitFor();await modal.locator('.design-photo-ready-v404').last().waitFor();await page.waitForFunction(()=>Math.abs(document.querySelector('#customerDesignModal .design-modal-card').getBoundingClientRect().bottom-innerHeight)<=1);
     const roster=await modal.evaluate(e=>{const rows=[...e.querySelectorAll('.design-roster-row')],rects=rows.map(x=>x.getBoundingClientRect()),first=rects[0],grid=rows[0].parentElement;return {count:rows.length,rails:e.querySelectorAll('.classmate-rail').length,top:rects.slice(0,4).every(r=>Math.abs(r.top-first.top)<=1),next:rects[4].top>=first.bottom-1&&Math.abs(rects[5].top-rects[4].top)<=1,gap:parseFloat(getComputedStyle(grid).columnGap),rotate:rows.every(r=>new DOMMatrix(getComputedStyle(r.querySelector('strong')).transform).b<0),labels:rows.map(r=>({sex:r.dataset.rosterSex,bg:getComputedStyle(r.querySelector('strong')).backgroundColor,ink:getComputedStyle(r.querySelector('strong')).color})),noFrame:rows.every(r=>{const s=getComputedStyle(r.querySelector('.design-friend-photo'));return s.outlineStyle==='none'&&s.borderTopWidth==='0px';}),fit:rects.every(r=>r.left>=0&&r.right<=innerWidth)};});
     assert(roster.count===6&&roster.rails===0&&roster.top&&roster.next&&roster.gap>=9&&roster.rotate&&roster.noFrame&&new Set(roster.labels.map(x=>x.bg)).size===3&&new Set(roster.labels.map(x=>x.ink)).size===3&&roster.labels.every((x,i)=>x.sex===['male','female','neutral'][i%3])&&roster.fit,JSON.stringify({width,theme,roster}));await modal.locator('.design-modal-close').click();await modal.waitFor({state:'hidden'});
   }
   if(process.env.ROSTER_ONLY){console.log('PASS actual roster sex labels/no frame',engine.name(),width);await context.close();continue;}
   await page.evaluate(s=>{state.data.requests=s.requests;const day=state.data.availability.days.find(x=>x.date==='2026-12-29');if(s.roster===undefined)delete day.dogs;else day.dogs=s.roster;if(s.theme===undefined)delete document.documentElement.dataset.customerTheme;else document.documentElement.dataset.customerTheme=s.theme;renderAll();},saved);
 }
 if(scenario==='contact'){
   const checkContact=async()=>{
     const chat=page.locator('#supportMessageBodyV52');
     assert.deepEqual(await page.evaluate(()=>['2026-03-29','2026-10-25'].flatMap(day=>['18:59','19:00'].map(time=>customerManagementClosedV314(day==='2026-03-29'?'2026-03-30':'2026-10-26',new Date(day+'T'+time+(day.endsWith('29')?'+02:00':'+01:00')))))),[false,true,false,true]);
     await page.evaluate(()=>{window.__calendarTestNowV442='2026-12-27T18:59:00+01:00';state.data.requests=[{id:901,dog_id:1,status:'pending',reservation_date:'2026-12-28',entry_type:'single',can_manage:true}];renderAll();});
     const cancel=page.locator('#designNearest [data-bella-action=cancel]').first();
     await cancel.click();await page.locator('[data-cancel-reason=none]').waitFor();await page.keyboard.press('Escape');
     await page.locator('[data-cancel-reason=none]').waitFor({state:'hidden'});
     const verify=async (keyword,name='Bella')=>{
       await chat.waitFor({timeout:5000});
       const body=await chat.inputValue();assert(body.includes(keyword)&&body.includes(name)&&/28\.\s*12/.test(body),body);
       await chat.fill(body+' test');assert.equal(await chat.inputValue(),body+' test');
       await page.locator('#supportChatCloseV52').click();await chat.waitFor({state:'hidden'});
       assert.equal(await page.evaluate(()=>state.data.messages.length),0);
     };
     await page.evaluate(()=>window.__calendarTestNowV442='2026-12-27T19:00:00+01:00');
     await cancel.click();await verify('zrušenie');
     await page.evaluate(()=>{state.data.requests[0].status='approved';renderAll();});
     await cancel.click();await verify('zrušenie');
     await page.evaluate(()=>{state.data.requests=[];renderAll();});
     await day28.click();await verify('rezerváciu');
     assert.equal(await page.evaluate(()=>state.data.requests.length),0);
     await page.evaluate(()=>{
       state.data.dogs.push({...state.data.dogs[0],id:2,name:'Iris',photo_url:null});
       state.data.requests=[1,2].map(dog_id=>({id:900+dog_id,dog_id,status:'approved',reservation_date:'2026-12-28',entry_type:'single',can_manage:true}));
       renderAll();
     });
     await page.locator('#designNearest [data-bella-action=cancel][data-bella-action-dog="2"]').click({timeout:5000});
     await verify('zrušenie','Iris');
     assert.equal(await page.evaluate(()=>state.data.requests.length),2);
     console.log('PASS winter/summer boundary, pending/approved and booking → editable chat, no send',engine.name(),width);
   };
   await checkContact();
 if(width===390){
   const set=async (two,statuses)=>{await page.evaluate(([two,statuses])=>{if(!window.__v621SavedBooking){window.__v621SavedBooking={dogs:state.data.dogs,requests:state.data.requests,reservations:state.data.reservations};}const first=window.__v621SavedBooking.dogs[0];state.data.dogs=two?[first,{...first,id:2,name:'Iris',photo_url:null}]:[first];state.data.requests=statuses.map((status,i)=>({id:900+i,dog_id:i+1,status,reservation_date:'2026-12-29',entry_type:'single',can_manage:true}));state.data.reservations=[];renderAll();},[two,statuses]);await page.waitForFunction(()=>document.querySelector('#bookingPickerV37[data-bellin-inline]'));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
   const collapsed=()=>page.locator('#bookingPickerV37').evaluate(e=>e.hasAttribute('data-calendar-collapsed-v621'));
   await set(false,['pending']);assert.equal(await collapsed(),false);assert.equal(await page.locator('#bellinOverviewBook').count(),0);
   // Measure the painted SVG face. The surrounding panel and CSS variable can be correct while the path is still dark.
   const painted=await page.locator('#designNearest .design-visit-card[data-status=pending]>.bellin-cutout-shape>path:first-child').first().evaluate(path=>{
     const root=document.documentElement,previous=root.getAttribute('data-customer-theme');
     try{root.dataset.customerTheme='dark';return getComputedStyle(path).fill;}
     finally{if(previous===null)root.removeAttribute('data-customer-theme');else root.dataset.customerTheme=previous;}
   });
   assert.equal(painted,'rgb(57, 54, 63)');
   await set(false,['approved']);await page.waitForFunction(()=>document.querySelector('#bookingPickerV37').hasAttribute('data-calendar-collapsed-v621'));assert.equal(await collapsed(),true);
   await page.locator('#bookingOverviewActionV485').click();await page.locator('#bookingPickerV37[data-bellin-inline]').waitFor();assert.equal(await collapsed(),false);
   await set(true,[]);await page.locator('#bellinOverviewBook button').waitFor();assert.match(await page.locator('#bellinOverviewBook button').innerText(),/Bellku a Iris/);
   await set(true,['approved']);assert.equal(await collapsed(),false);assert.equal(await page.locator('#bellinOverviewBook').count(),0);
   await set(true,['approved','pending']);assert.equal(await collapsed(),false);
   await set(true,['approved','approved']);await page.waitForFunction(()=>document.querySelector('#bookingPickerV37').hasAttribute('data-calendar-collapsed-v621'));assert.equal(await collapsed(),true);
   await set(true,[]);await page.locator('#bellinOverviewBook button').waitFor();assert.equal(await collapsed(),false);
   await page.evaluate(()=>{Object.assign(state.data,window.__v621SavedBooking);delete window.__v621SavedBooking;renderAll()});await page.waitForFunction(()=>document.querySelector('#bookingPickerV37').hasAttribute('data-calendar-collapsed-v621'));
   console.log('PASS conditional calendar: pending, all approved, explicit reveal, plural prompt, cancellation and reset');
 }
   assert.deepEqual(errors,[]);await context.close();continue;
 }
 // The floating identity card must never resize the shared calendar scrollport.
 const profileScroll=await page.evaluate(async()=>{
   const sc=document.getElementById('bellaOverviewScrollV454'),p=document.getElementById('bookingDogProfile');
   const photo=p.querySelector('#bookingDogAvatar'),image=photo.querySelector('img');
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   const snapshot=()=>({y:sc.scrollTop,height:sc.scrollHeight,pad:getComputedStyle(sc).paddingTop,
     width:photo.getBoundingClientRect().width,calendar:document.getElementById('bookingPickerDaysV37').getBoundingClientRect().top+sc.scrollTop});
   // WebKit can deliver a scroll event after two animation frames, even on the checked v620.
   // Wait for the real transition and exact geometry rather than assuming frame scheduling.
   const waitFor=async(predicate,name)=>{const end=performance.now()+1400;while(!predicate()){if(performance.now()>end)throw new Error(name+' '+JSON.stringify(snapshot()));await frame();}};
   sc.scrollTop=0;await frame();await frame();
   const before=snapshot();sc.scrollTop=64;sc.dispatchEvent(new Event('scroll'));
   const compactWidth=Math.min(72,Math.floor(before.width*.92));
   await waitFor(()=>p.hasAttribute('data-bellin-compact')&&photo.getBoundingClientRect().width===compactWidth,'compact scroll geometry');
   const during=snapshot();
   const banner=p.querySelector('#bellaOverviewSingleV589');
   const b=banner.getBoundingClientRect(),r=photo.getBoundingClientRect();
   if(getComputedStyle(banner).opacity!=='1'||b.left<r.right||Math.abs(b.top-r.top)>1||Math.abs(b.height-r.height)>1||b.right>p.getBoundingClientRect().right)throw Error('Compact offer must stay beside the portrait');
   // Pointer focus precedes click. Its target must stay put until activation.
   photo.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));
   const focused=snapshot();

   await waitFor(()=>!p.hasAttribute('data-bellin-compact')&&photo.getBoundingClientRect().width===before.width,'idle expansion');
   const after=snapshot();
   // Returning upward after an idle stop must compact too, including at the top.
   sc.scrollTop=32;sc.dispatchEvent(new Event('scroll'));await waitFor(()=>p.hasAttribute('data-bellin-compact')&&photo.getBoundingClientRect().width===compactWidth,'upward compact geometry');const upward=snapshot();
   sc.scrollTop=0;sc.dispatchEvent(new Event('scroll'));await waitFor(()=>p.hasAttribute('data-bellin-compact')&&photo.getBoundingClientRect().width===compactWidth,'return to top compact geometry');const topDuring=snapshot();
   await waitFor(()=>!p.hasAttribute('data-bellin-compact')&&photo.getBoundingClientRect().width===before.width,'top idle expansion');const topIdle=snapshot();
   return {before,during,after,upward,topDuring,topIdle,focused,same:photo===p.querySelector('#bookingDogAvatar')&&image===photo.querySelector('img')};
 });
 const {before,during,after,same}=profileScroll;
 assert.deepEqual(profileScroll.focused,during,'pointer focus does not move the compact photo');
 assert(same&&during.y===64&&after.y===64&&during.width>=44&&during.width<before.width&&after.width===before.width,JSON.stringify(profileScroll));
 assert(profileScroll.upward.y===32&&profileScroll.upward.width<before.width&&profileScroll.upward.width>=44&&profileScroll.topDuring.y===0&&profileScroll.topDuring.width===profileScroll.upward.width&&profileScroll.topIdle.y===0&&profileScroll.topIdle.width===before.width,JSON.stringify(profileScroll));
 for(const state of [during,after,profileScroll.upward,profileScroll.topDuring,profileScroll.topIdle]){
   assert.equal(state.height,before.height);
   assert.equal(state.pad,before.pad);
   assert(Math.abs(state.calendar-before.calendar)<1,'calendar follows the scroll offset exactly');
 }

 // Test the owner's larger compact profile in the actual active-pass variant.
 for(const total of [10,20]){
 await page.evaluate(total=>{document.documentElement.dataset.customerTheme=total===10?'light':'dark';state.data.passes=[{id:8801,dog_id:1,status:'active',used_entries:total-1,total_entries:total,valid_from:'2026-12-01',valid_until:'2099-12-31'}];renderAll();},total);
 await page.locator('#bookingDogProfile > #designTicket .design-paws').waitFor();
 const compactWithPass=await page.evaluate(async total=>{
   const s=document.getElementById('bellaOverviewScrollV454'),p=document.getElementById('bookingDogProfile'),im=p.querySelector('#bellaOverviewPortrait'),ticket=p.querySelector(':scope > #designTicket'),paws=ticket.querySelector('.design-paws');
   const frame=()=>new Promise(r=>requestAnimationFrame(r)); const rect=e=>e.getBoundingClientRect();
   const snap=()=>{const a=rect(im),b=rect(ticket),c=rect(paws),d=rect(p);
     const last=rect(paws.lastElementChild.querySelector('svg')),clip=getComputedStyle(p).clipPath;
     const glyphs=[...paws.querySelectorAll('svg')].map(rect);
     const centerX=(Math.min(...glyphs.map(r=>r.left))+Math.max(...glyphs.map(r=>r.right)))/2;
     const centerY=(Math.min(...glyphs.map(r=>r.top))+Math.max(...glyphs.map(r=>r.bottom)))/2;
     const right=parseFloat(clip.match(/^inset\([^ ]+ ([\d.]+)px/)?.[1]||0);
     if(paws.children.length!==total||paws.lastElementChild.classList.contains('used')||last.width<1||last.right>d.right-right+1||b.right>d.right-right+1)
       throw Error(JSON.stringify({total,clip,edge:d.right-right,card:b.right,last:last.right,count:paws.children.length}));
     const meter=ticket.querySelector('.design-pass-meter-v452');
     return {photo:a.width,passWidth:b.width,pawHeight:c.height,within:b.right<=d.right+1&&a.right<=b.left+1&&c.right<=d.right+1,height:s.scrollHeight,pad:getComputedStyle(s).paddingTop,
       centerX:centerX-(b.left+b.right)/2,centerY:centerY-(a.top+a.bottom)/2,background:getComputedStyle(ticket).backgroundColor,borderColor:getComputedStyle(ticket).borderColor,
       headingIcon:getComputedStyle(ticket.querySelector('h2>svg')).display,meterHeight:rect(meter).height,meterDistinct:getComputedStyle(meter).backgroundColor!==getComputedStyle(meter.firstElementChild).backgroundColor}};
   const waitFor=async(predicate,name)=>{const end=performance.now()+1400;while(!predicate()){if(performance.now()>end)throw Error(name);await frame();}};
   s.scrollTop=0;await frame();await frame();await waitFor(()=>!p.hasAttribute('data-bellin-compact'),'active-pass initial expansion');const full=snap();
   s.scrollTop=64;s.dispatchEvent(new Event('scroll'));const expected=Math.min(72,Math.floor(full.photo*.92));await waitFor(()=>p.hasAttribute('data-bellin-compact')&&rect(im).width===expected,'active-pass actual compact geometry');const compact=snap();
   await waitFor(()=>!p.hasAttribute('data-bellin-compact')&&rect(im).width===full.photo,'active-pass idle expansion');const idle=snap();return {full,compact,idle};
 },total);
 assert(compactWithPass.compact.within&&compactWithPass.compact.photo>=60&&compactWithPass.compact.photo<compactWithPass.full.photo&&compactWithPass.compact.pawHeight>=compactWithPass.full.pawHeight*.90&&compactWithPass.compact.height===compactWithPass.full.height&&compactWithPass.compact.pad===compactWithPass.full.pad&&compactWithPass.idle.photo===compactWithPass.full.photo,JSON.stringify(compactWithPass));
 assert(Math.abs(compactWithPass.compact.centerX)<3&&Math.abs(compactWithPass.compact.centerY)<3,'painted paw glyphs centered on both axes');
 assert.equal(compactWithPass.compact.background,'rgba(0, 0, 0, 0)');
 assert.equal(compactWithPass.compact.borderColor,'rgba(0, 0, 0, 0)');
 for(const state of [compactWithPass.full,compactWithPass.idle]){
   assert.equal(state.headingIcon,'none');assert(state.meterHeight>=4&&state.meterDistinct,'elapsed validity track separate from visit entries');
 }
 console.log('PASS compact active-pass measured geometry',engine.name(),width,total,JSON.stringify(compactWithPass));
 if(process.env.PASSPORT_SCREENSHOTS){
   await page.evaluate(()=>{document.getElementById('bellaOverviewScrollV454').scrollTop=12;});
   await page.waitForTimeout(210);await page.screenshot({path:path.join(process.env.PASSPORT_SCREENSHOTS,engine.name()+'-'+width+'-pass-'+total+'.png')});
 }
 }
 await page.evaluate(()=>{document.documentElement.dataset.customerTheme='light';});
 await page.evaluate(()=>{state.data.passes=[];renderAll();});
 await page.evaluate(()=>{const s=document.getElementById('bellaOverviewScrollV454'),c=document.getElementById('bookingPickerDaysV37');s.scrollTop=Math.max(0,c.offsetTop-200);});
 await day29.scrollIntoViewIfNeeded();
 const shot=async label=>{if(process.env.CALENDAR_SHOTS)await page.screenshot({path:process.env.CALENDAR_SHOTS+'/'+engine.name()+'-'+width+'-'+label+'.png'});};
 const tray=page.locator('#bookingSelectionTrayV498');
 const inspect=()=>page.evaluate(()=>{
   const t=document.getElementById('bookingSelectionTrayV498'),s=document.getElementById('bellaOverviewScrollV454'),action=document.getElementById('bookingPickerSubmitV37'),nav=document.querySelector('.bottom-nav'),r=t.getBoundingClientRect(),ar=action.getBoundingClientRect(),style=getComputedStyle(t);
   const hit=document.elementFromPoint(ar.left+ar.width/2,ar.top+ar.height/2);
   return {background:style.backgroundColor,taxiBackground:getComputedStyle(t.querySelector('#bookingPickerTaxiSectionV91')).backgroundColor,titleBackground:getComputedStyle(t.querySelector('#designSelectedDaysTitle')).backgroundColor,opacity:Number(style.opacity),hidden:t.hidden,inert:t.inert,top:r.top,bottom:r.bottom,viewport:innerHeight,reservedBottom:s.getBoundingClientRect().bottom,actionHeight:ar.height,actionBottom:ar.bottom,actionHit:!!hit&&action.contains(hit),nav:getComputedStyle(nav).visibility,topLayer:t.hasAttribute('popover')&&t.matches(':popover-open'),painted:t.hasAttribute('data-bellin-tray-painted'),retainedParent:t.closest('#bookingPickerV37')!==null,rows:t.querySelectorAll('[data-bella-remove-day]').length,selected:[...document.querySelectorAll('.booking-day-v37.selected')].map(e=>e.dataset.date).sort(),paused:window.__pausedTrayAnimation===true};
 });
 const assertVisible=async(label,dates)=>{
   const d=await inspect();assert.deepEqual(d.selected,dates,label+' date state');
   assert(d.opacity===1&&!d.hidden&&!d.inert&&d.top>=0&&Math.abs(d.bottom-d.viewport)<=1&&d.topLayer&&d.painted&&d.retainedParent&&d.rows===dates.length&&Math.abs(d.reservedBottom-d.top)<=1.5&&d.actionHeight>=44&&d.actionBottom<=d.viewport+1&&d.actionHit&&d.nav==='hidden',label+' selection action must be painted, in viewport and hittable while dock is hidden: '+JSON.stringify(d));
   assert.equal(d.background,'rgb(255, 255, 255)');assert.equal(d.taxiBackground,'rgba(0, 0, 0, 0)');assert.equal(d.titleBackground,'rgba(0, 0, 0, 0)');
   return d;
 };
 await shot('before');
 // Synthetic interruption of the actual light-mode WebKit animation at its first
 // frame. On v600 this exactly reproduces the reported blank paw-gradient area.
 // Do not simulate external styles or replace reservation controls.
 await page.evaluate(()=>{document.querySelector('[data-date="2026-12-29"]').addEventListener('click',()=>requestAnimationFrame(()=>{
    const t=document.getElementById('bookingSelectionTrayV498'),a=t?.getAnimations()[0];if(a){a.pause();a.currentTime=0;window.__pausedTrayAnimation=true;}
 }),{once:true});});
 /* Fault injection: a transformed/composited scroll owner forces a fixed-position containing block. The manual popover must escape it without moving controls. */
 await page.addStyleTag({content:'#bellaOverviewScrollV454 { transform:translateZ(0)!important; }'});
 await day29.tap();await day30.tap();await day28.tap();await page.waitForTimeout(100);
 await shot('selected');
 await assertVisible('interrupted opening',['2026-12-28','2026-12-29','2026-12-30']);for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.setAttribute('data-customer-theme',t),theme);const edges=await tray.locator('#bookingPickerTaxiByDayV91').evaluate(list=>{const box=list.getBoundingClientRect();return [...list.querySelectorAll('.bella-selected-compact')].map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {left:r.left-box.left,right:box.right-r.right,radius:parseFloat(s.borderRadius),shadow:s.boxShadow,border:[s.borderTopWidth,s.borderTopStyle,s.borderTopColor],overflow:e.scrollWidth>e.clientWidth+1}})});assert(edges.length===3&&edges.every(e=>e.left>=6&&e.right>=6&&e.radius>=12&&e.shadow!=='none'&&e.border[0]==='1px'&&e.border[1]==='solid'&&e.border[2]!=='rgba(0, 0, 0, 0)'&&!e.overflow),JSON.stringify({theme,edges}));await shot('selected-'+theme);}await page.evaluate(()=>document.documentElement.setAttribute('data-customer-theme','light'));const threeRows=await tray.locator('[data-bella-remove-day]').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {date:e.dataset.bellaRemoveDay,hit:!!hit&&e.contains(hit),inside:r.top>=0&&r.bottom<=innerHeight};}));assert(threeRows.length===3&&threeRows.every(r=>r.hit&&r.inside),'all three selected rows are painted and tappable: '+JSON.stringify(threeRows));
 // The held physical gesture must paint under its rounded thumb on every frame,
 // not merely expose a logical percentage or repaint after release.
 const heldSwipe=tray.locator('#bookingPickerSubmitV37');
 for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.setAttribute('data-customer-theme',t),theme);
   for(const fraction of [.25,.5,.75]){
     const sample=await heldSwipe.evaluate((button,f)=>{
       const r=button.getBoundingClientRect(),width=parseFloat(getComputedStyle(button,'::before').width),travel=r.width-width,start=r.left+10,y=r.top+r.height/2;
       const emit=(type,x)=>button.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:624,isPrimary:true,clientX:x,clientY:y}));
       emit('pointerdown',start);emit('pointermove',start+travel*f);
       const a=getComputedStyle(button),t=getComputedStyle(button,'::before');
       return {left:r.left,top:r.top,width:r.width,height:r.height,shift:parseFloat(button.style.getPropertyValue('--booking-swipe-x-v474')),fill:parseFloat(button.style.getPropertyValue('--booking-swipe-fill-v476')),thumb:parseFloat(t.left),handle:parseFloat(t.width),background:a.backgroundImage,transition:a.transitionDuration,thumbTransition:t.transitionDuration};
     },fraction);
     assert(Math.abs(sample.shift-(sample.width-sample.handle)*fraction)<1&&Math.abs(sample.fill-fraction*100)<1&&Math.abs(sample.shift-sample.thumb)<1&&sample.transition==='0s'&&sample.thumbTransition==='0s',JSON.stringify({theme,fraction,sample}));
     const png=await heldSwipe.screenshot({animations:'disabled'});
     const pixels=await page.evaluate(async({data,left,right})=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;const c=canvas.getContext('2d');c.drawImage(img,0,0);const read=x=>[...c.getImageData(Math.round(x),6,1,1).data].slice(0,3);return {filled:read(left),empty:read(right)};},{data:png.toString('base64'),left:sample.shift+4,right:Math.min(sample.width-13,sample.shift+sample.handle+9)});
     const expected=theme==='light'?[88,53,79]:[113,69,96],distance=(a,b)=>a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0);
     assert(distance(pixels.filled,expected)<=25&&distance(pixels.empty,expected)>30,'paint must extend underneath left curve of thumb and not ahead of thumb '+JSON.stringify({theme,fraction,sample,pixels}));
     await heldSwipe.evaluate(button=>button.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerType:'touch',pointerId:624,isPrimary:true})));
     assert.equal(await heldSwipe.evaluate(b=>b.style.getPropertyValue('--booking-swipe-fill-v476')),'');
   }
 }
 await page.evaluate(()=>document.documentElement.setAttribute('data-customer-theme','light'));
 assert.equal(await page.locator('.booking-day-v37.selected').count(),3,'held/cancelled swipe preserves selected dates');
 console.log('PASS held swipe physical track pixels and immediate thumb, both themes',engine.name(),width);
 // A viewport change can reach CSS before WebKit delivers either resize callback.
 // Force both layouts in one task, so an eventual JS refit cannot hide the gap.
 const immediate=await tray.evaluate(t=>{
   const sc=document.getElementById('bellaOverviewScrollV454');
   const measure=()=>[t.getBoundingClientRect().height,sc.getBoundingClientRect().bottom-t.getBoundingClientRect().top];
   const before=measure();
   sc.style.setProperty('--bellin-sheet-limit','286px');
   const capped=measure();
   t.fitBookingTrayV498(); // remeasure while short, then expand before the next resize event
   sc.style.removeProperty('--bellin-sheet-limit');
   return [before,capped,measure()];
 });
 assert(immediate[0][0]>286&&immediate[1][0]===286&&immediate[2][0]===immediate[0][0]&&immediate.every(([,delta])=>Math.abs(delta)<=1.5),'same-frame sheet clearance '+JSON.stringify(immediate));
 assert(await tray.locator('.bella-selected-compact').evaluateAll(rows=>rows.length===3&&rows.every(row=>{
   const badge=row.querySelector('.bella-selected-pass'),taxi=row.querySelector('.bella-taxi-trigger'),box=row.getBoundingClientRect();
   const b=badge.getBoundingClientRect(),t=taxi.getBoundingClientRect();
   return b.top>=box.top-1&&b.bottom<=box.bottom+1&&b.right<=t.left&&t.height>=44&&taxi.scrollWidth<=taxi.clientWidth+1;
 })),'pass labels and transport targets fit the selected rows');
 for(const height of [780,680,550,844]){
   await page.setViewportSize({width,height});await page.waitForTimeout(120);
   await assertVisible('viewport '+height,['2026-12-28','2026-12-29','2026-12-30']);
 }
 await page.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'));window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(200);
 await assertVisible('resume',['2026-12-28','2026-12-29','2026-12-30']);await shot('resume');
 await tray.locator('[data-bella-remove-day="2026-12-28"]').tap();await assertVisible('two dates remaining',['2026-12-29','2026-12-30']);await tray.locator('[data-bella-remove-day="2026-12-29"]').tap();await assertVisible('one date remaining',['2026-12-30']);
 await tray.locator('[data-bella-remove-day="2026-12-30"]').tap();
 assert.equal(await tray.evaluate(el=>el.hidden),true);assert.equal(await page.locator('.bottom-nav').evaluate(el=>getComputedStyle(el).visibility),'visible');
 assert.equal(await page.locator('.booking-day-v37.selected').count(),0);assert.equal(await tray.evaluate(el=>el.hasAttribute('popover')||el.hasAttribute('data-bellin-tray-painted')),false);
 // A browser lacking manual popover retains its actual inline selection controls and navigation.
 await page.evaluate(()=>{Object.defineProperty(document.getElementById('bookingSelectionTrayV498'),'showPopover',{value:undefined,configurable:true});});await day29.tap();await tray.locator('#bookingPickerSubmitV37').scrollIntoViewIfNeeded();const fallback=await tray.evaluate(t=>{const a=t.querySelector('#bookingPickerSubmitV37'),r=a.getBoundingClientRect();return {fallback:t.hasAttribute('data-bellin-inline-fallback'),painted:t.hasAttribute('data-bellin-tray-painted'),hit:a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),nav:getComputedStyle(document.querySelector('.bottom-nav')).visibility};});assert.deepEqual(fallback,{fallback:true,painted:false,hit:true,nav:'visible'});await tray.locator('[data-bella-remove-day="2026-12-29"]').tap();assert.equal(await tray.evaluate(el=>el.hidden),true);
 await page.evaluate(()=>{delete document.getElementById('bookingSelectionTrayV498').showPopover;});await day29.tap();await assertVisible('reopen after fallback',['2026-12-29']);
 // Actual accepted single booking: exactly one authorized fixture request and a one-shot confirmation.
 await page.evaluate(()=>{state.data.passes=[{id:81,dog_id:1,status:'active',used_entries:9,total_entries:10,valid_from:'2026-12-01',valid_until:'2027-01-23'}];const original=window.fetch;window.__fixtureBookingWrites=[];window.fetch=async(url,opts={})=>{let body;try{body=JSON.parse(opts.body)}catch{};if(body?.action!=='request_booking')return original(url,opts);window.__fixtureBookingWrites.push(body);return new Response(JSON.stringify({data:{id:700+window.__fixtureBookingWrites.length,dog_id:1,projected_entry_number:body.reservation_date==='2026-12-29'?10:null,projected_pass_total:body.reservation_date==='2026-12-29'?10:null,entry_type:body.reservation_date==='2026-12-29'?'pass':'single',reservation_date:body.reservation_date,status:'pending',can_manage:true,taxi_mode:'none'}}),{status:200});};});
 const submit=tray.locator('#bookingPickerSubmitV37');await submit.focus();await page.keyboard.press('Enter');await page.locator('#bellinBookingSuccessStatus').getByText('Rezervácia úspešne odoslaná na schválenie.',{exact:true}).waitFor({state:'attached'});
 const receipt=page.locator('#toast[data-booking-success]');await receipt.waitFor();assert.equal(await receipt.textContent(),'Rezervácia úspešne odoslaná na schválenie.');assert.equal(await receipt.locator('svg[aria-hidden=true]').count(),1);const receiptStyle=await receipt.evaluate(e=>{const a=e.getBoundingClientRect(),icon=e.querySelector('svg'),b=icon.getBoundingClientRect(),s=getComputedStyle(e);return {background:s.backgroundColor,iconColor:getComputedStyle(icon).color,iconLeft:b.left,center:a.left+a.width/2};});assert.equal(receiptStyle.background,'rgb(255, 255, 255)');assert.equal(receiptStyle.iconColor,'rgb(39, 129, 74)');assert(receiptStyle.iconLeft<receiptStyle.center);

 assert.equal(await tray.evaluate(t=>t.hidden&&!t.hasAttribute('popover')),true);assert.equal(await page.locator('.booking-day-v37.selected').count(),0);assert.equal(await page.locator('#bookingPickerSubmitV37').evaluate(e=>e.hidden&&e.dataset.swipeState!=='success'),true);
 assert.equal(await page.evaluate(()=>window.__fixtureBookingWrites.length),1);assert.equal(await page.locator('#bellinOverviewBook').count(),0);
 const finalOffer=page.locator('#passRenewalModalV38[data-bellin-draft-renewal]');await finalOffer.waitFor();assert.match(await finalOffer.locator('#passRenewalDayV38').innerText(),/Rezerváciou na .* využijete posledný vstup/);assert.match(await finalOffer.locator('.bellin-renewal-bubble').innerText(),/Máte záujem o ďalšiu 10-vstupovú permanentku/);await finalOffer.getByRole('button',{name:'Neskôr'}).click();await finalOffer.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>state.data.pass_requests.length),0);

 const add=page.locator('#designNearest .design-visits-title>#bookingOverviewActionV485');await add.waitFor();assert.match(await add.innerText(),/Pridať rezerváciu/);await add.click();await page.waitForFunction(()=>document.activeElement===document.getElementById('bookingPickerDaysV37'));assert.equal(await page.evaluate(()=>window.__fixtureBookingWrites.length),1);
 await day30.tap();await assertVisible('first uncovered date',['2026-12-30']);
 await submit.focus();await page.keyboard.press('Enter');
 await page.waitForFunction(()=>window.__fixtureBookingWrites.length===2);
 await page.waitForTimeout(350);assert.equal(await page.locator('#passRenewalModalV38:visible').count(),0,'a projected last visit is not a used-up pass');
 assert.deepEqual(await page.evaluate(()=>window.__fixtureBookingWrites.map(r=>r.reservation_date)),['2026-12-29','2026-12-30']);
 await add.click();await page.waitForFunction(()=>document.activeElement===document.getElementById('bookingPickerDaysV37'));
 await page.evaluate(()=>{state.data.passes=[{id:80,dog_id:1,status:'expired',used_entries:2,total_entries:10,valid_until:'2026-12-20'}];void window.showPostBookingPassChoicesV281([{dogId:1,date:'2026-12-29',reason:'single',total:10}]);});
 const expired=page.locator('#passRenewalModalV38[data-bellin-expiry-style]');await expired.waitFor();assert.match(await expired.locator('.bellin-renewal-bubble').innerText(),/Platnosť predchádzajúcej permanentky sa skončila/);assert.equal(await expired.locator('#passRenewalRequestV38').innerText(),'Mám záujem');assert.equal(await expired.locator('#passRenewalLaterV38').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');await expired.locator('#passRenewalLaterV38').click();await expired.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__fixtureBookingWrites.length),2);assert.equal(await page.evaluate(()=>state.data.pass_requests.length),0);
 await page.evaluate(()=>{state.data.passes=[];void window.showPostBookingPassChoicesV281([{dogId:1,date:'2026-12-30',reason:'single',total:10}]);});
 assert.equal(await page.locator('#passRenewalModalV38:visible').count(),0,'no automatic offer without earlier pass');
 await page.evaluate(()=>{state.data.passes=[{id:83,dog_id:1,status:'used_up',used_entries:10,total_entries:10}];void window.showPostBookingPassChoicesV281([{dogId:1,date:'2026-12-30',reason:'single',total:10}]);});
 const ordinary=page.locator('#passRenewalModalV38[data-bellin-draft-renewal]');await ordinary.waitFor();await renewalAppearance(ordinary);
 assert.match(await ordinary.locator('#passRenewalDayV38').innerText(),/Využili ste všetky vstupy z predchádzajúcej permanentky/);
 assert.equal(await ordinary.locator('h2').innerText(),'Obnova permanentky');
 assert.match(await ordinary.locator('.legal-body').innerText(),/bez automatického nákupu či platby/);
 for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.setAttribute('data-customer-theme',t),theme);const layout=await ordinary.evaluate(e=>{const c=e.querySelector('.legal-card'),a=e.querySelector('#passRenewalRequestV38'),b=e.querySelector('#passRenewalLaterV38'),h=e.querySelector('h2'),r=c.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect(),close=e.querySelector('#passRenewalCloseV38').getBoundingClientRect();return {fit:r.right<=innerWidth+1&&r.left>=0&&r.top>=0&&r.bottom<=innerHeight+1,rows:Math.abs(ar.top-br.top)<=1&&ar.left>br.right&&ar.height>=44&&br.height>=44,ratio:ar.width/br.width,title:h.scrollWidth<=h.clientWidth+1,close:close.width>=44&&close.height>=44&&close.right<=r.right&&close.top>=r.top,fill:getComputedStyle(c).backgroundColor,tail:getComputedStyle(e.querySelector('.bellin-renewal-bubble'),'::before').content};});assert(layout.fit&&layout.rows&&Math.abs(layout.ratio-7/3)<.15&&layout.title&&layout.close&&layout.fill!=='rgba(0, 0, 0, 0)'&&layout.tail==='none',JSON.stringify({theme,layout}));}
 await page.evaluate(()=>document.documentElement.setAttribute('data-customer-theme','light'));await ordinary.locator('#passRenewalLaterV38').click();await ordinary.waitFor({state:'hidden'});
 await page.evaluate(()=>window.showPostBookingPassChoicesV281([{dogId:1,passId:81,date:'2026-12-29',reason:'last',total:10}]));assert.equal(await page.locator('#passRenewalModalV38:visible').count(),0);
 await page.evaluate(()=>{state.data.passes=[{id:82,dog_id:1,status:'active',used_entries:2,total_entries:10,valid_from:'2026-12-01',valid_until:'2026-12-29'}];void window.showPostBookingPassChoicesV281([{dogId:1,passId:82,date:'2026-12-30',reason:'expiry',total:10}]);});const future=page.locator('#passRenewalModalV38[data-bellin-draft-renewal]');await future.waitFor();await renewalAppearance(future);assert.match(await future.locator('.bellin-renewal-bubble').innerText(),/už permanentka nebude platiť/);assert.doesNotMatch(await future.locator('.bellin-renewal-bubble').innerText(),/Belle skončila/);await future.locator('#passRenewalLaterV38').click();await future.waitFor({state:'hidden'});
 await page.evaluate(()=>{state.data.passes=[];state.data.dogs.push({...state.data.dogs[0],id:2,name:'Iris'});void window.showPostBookingPassChoicesV281([{dogId:1,date:'2026-12-30',reason:'single',total:20,sharedDogIds:[1,2],lastDogId:2}]);});await ordinary.waitFor();assert.match(await ordinary.locator('#passRenewalDayV38').innerText(),/využije Iris.*Bella má.*jednorazový vstup/);assert.match(await ordinary.locator('.legal-body').innerText(),/20-vstupovú/);await ordinary.locator('#passRenewalLaterV38').click();await ordinary.waitFor({state:'hidden'});await page.evaluate(()=>{state.data.dogs=state.data.dogs.filter(d=>d.id===1);state.data.passes=[];renderAll()});assert.equal(await page.evaluate(()=>state.data.pass_requests.length),0);assert.equal(await page.evaluate(()=>window.__fixtureBookingWrites.length),2);await shot('accepted');
 await page.evaluate(()=>window.closeBookingPickerV305?.());await page.waitForTimeout(100);assert.equal(await tray.evaluate(el=>el.hasAttribute('popover')||el.hasAttribute('data-bellin-tray-painted')),false,'closing picker removes top-layer ownership');
 assert.deepEqual(errors,[]);
 await context.close();console.log('PASS actual Bellin selection tray, interrupted opening, three dates, containing-block/viewport/foreground, fallback, remove dates restores nav',engine.name(),width); }}finally{await browser?.close()}})().catch(e=>{console.error(e);process.exitCode=1;});