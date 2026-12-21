const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const {expect}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright/test');
const fixture=require('./liquid-v3-fixture.cjs');
// Independent contexts keep new modal/clock/mutation scenarios out of the
// existing navigation and unread-state checks.
async function customerUpdateV477(browser,engine,dogs,width){
 const {page,context,errors}=await fixture(browser,dogs,width,engine.name());
 try{
  await page.clock.setFixedTime(new Date('2026-11-24T10:00:00Z'));
  await page.evaluate(()=>{
   state.data.requests=state.data.dogs.map((dog,i)=>({id:900+i,dog_id:dog.id,reservation_date:'2026-11-25',status:'approved',can_manage:true}));
   state.data.availability.days=[{date:'2026-11-25',available:8,capacity:10,occupied:2,bookings_open:true,anonymous_dogs:state.data.dogs.length+1,dogs:[{dog_id:80,name:'Synthetic classmate',photo_url:'https://inbox.fixture/storage/classmate.png'},{dog_id:81,name:'Synthetic longer classmate name'}]}];
   renderAll();
  });
  for(const lang of ['sk','en']){
   await page.evaluate(l=>window.ChvostikovoLocale.setLanguage(l),lang);
   await page.locator('.design-friends-inline').first().click();
   await expect(page.locator('#customerDesignModalTitle')).toHaveText(lang==='en'?'Daycare classmates':'Spolužiaci v škôlke');
   await expect(page.locator('.design-roster-row[data-anonymous="true"] strong')).toHaveText(lang==='en'?'Daycare classmate':'Prihlásený škôlkar');
   if(lang==='en')await expect(page.locator('#customerDesignModalSubtitle')).toContainText('Wednesday');
   await page.waitForFunction(()=>[...document.querySelectorAll('.design-classmates-v477 img')].every(i=>i.complete&&i.naturalWidth>0));
   const grid=await page.locator('#customerDesignModalBody').evaluate(el=>{
    const cards=[...el.querySelectorAll('.design-roster-row')],r=cards.map(c=>c.getBoundingClientRect());
    return {count:r.length,two:r[0].width>80&&Math.abs(r[0].width-r[1].width)<1&&Math.abs(r[0].top-r[1].top)<1&&r[1].left>=r[0].right,fit:r.every(b=>b.left>=0&&b.right<=innerWidth),photos:cards.every(c=>c.querySelector('.design-friend-photo').getBoundingClientRect().width>=64),named:cards.every(c=>c.querySelector('strong').textContent.trim())};
   });assert.deepEqual(grid,{count:3,two:true,fit:true,photos:true,named:true});
   assert.equal(await page.locator('.design-modal-close').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
   if(process.env.V477_EVIDENCE_DIR&&dogs===1&&width===320)await page.locator('.design-modal-card').screenshot({path:require('node:path').join(process.env.V477_EVIDENCE_DIR,engine.name()+'-classmates-'+lang+'.png')});
   await page.locator('.design-modal-close').click();
   await page.evaluate(()=>window.customerDesignEditReservation('2026-11-25'));
   const actions=await page.locator('.design-edit-actions').evaluate(el=>{const r=[...el.querySelectorAll('button')].map(b=>b.getBoundingClientRect());return {two:Math.abs(r[0].top-r[1].top)<1&&Math.abs(r[0].width-r[1].width)<1,height:r.every(b=>b.height>=44&&b.height<=52),fit:r.every(b=>b.left>=0&&b.right<=innerWidth)};});
   assert.deepEqual(actions,{two:true,height:true,fit:true});
   if(lang==='en'){await expect(page.locator('[data-edit-action="taxi"]>span').last()).toHaveText('Add transport');await expect(page.locator('[data-edit-action="cancel"]>span').last()).toHaveText('Cancel booking');}
   if(process.env.V477_EVIDENCE_DIR&&dogs===1&&width===320)await page.locator('.design-modal-card').screenshot({path:require('node:path').join(process.env.V477_EVIDENCE_DIR,engine.name()+'-edit-'+lang+'.png')});
   await page.locator('.design-modal-close').click();
  }
  for(const [until,level]of [['2026-12-24','valid'],['2026-12-18','warning'],['2026-11-23','expired']]){
   await page.evaluate(until=>{state.data.vaccinations=state.data.vaccinations.map(v=>Number(v.dog_id)===1?{...v,valid_until:until}:v);state.selectedDogId=1;renderDog();openDogDetails('vaccinations',false,'summary');},until);
   const icons=await page.evaluate(()=>{const main=document.querySelector('[data-dog-panel="1"] .vacc-status-icon-v477')||document.querySelector('#bookingVaccinationStatus .vacc-status-icon-v477'),detail=document.querySelector('#rabiesStatusV96 .vacc-status-icon-v477');return {level:main.dataset.level,same:main.querySelector('svg').outerHTML===detail.querySelector('svg').outerHTML,mark:getComputedStyle(detail.querySelector('.vacc-status-mark-v477')).stroke};});
   assert.deepEqual(icons,{level,same:true,mark:'rgb(255, 255, 255)'});
   if(level==='warning'){
    for(const lang of ['sk','en']){await page.evaluate(l=>window.ChvostikovoLocale.setLanguage(l),lang);await expect(page.locator('#rabiesStatusV96 .vacc-validity-label-v471')).toHaveText(lang==='sk'?'Zostáva 24 dní':'24 days remaining');}
   }
   await page.evaluate(()=>closeDogDetails(true));
  }
  await page.evaluate(()=>{openDogDetails('vaccinations',false,'summary');$('rabiesUntil').value='';updateVaccinationStatusesV96();});
  assert.equal(await page.locator('#rabiesStatusV96 .vacc-expiry-track-v471').count(),0);assert(!/NaN|undefined/.test(await page.locator('#rabiesStatusV96').textContent()));
  await page.evaluate(()=>{closeDogDetails(true);state.data.vaccinations=state.data.vaccinations.map(v=>({...v,valid_until:'2099-12-31'}));state.data.requests=[];state.data.reservations=[];state.data.availability.days=[{date:'2026-11-30',available:8,capacity:10,occupied:2,bookings_open:true}];renderAll();window.openBookingPickerV37();});
  for(const lang of ['sk','en']){
   await page.evaluate(l=>{window.ChvostikovoLocale.setLanguage(l);window.__submitCallsV477=0;api=payload=>new Promise(resolve=>{window.__submitCallsV477++;window.__releaseBookingV477=()=>{const dates=payload.bookings?.map(b=>b.date)||[payload.reservation_date],ids=payload.dog_ids||[payload.dog_id],rows=ids.flatMap(dog_id=>dates.map((reservation_date,i)=>({id:10000+dog_id*100+i,dog_id,reservation_date,status:'pending',can_manage:true})));resolve({data:payload.action==='request_booking'?rows[0]:{bookings:rows}});};});window.openBookingPickerV37();},lang);
   const day=page.locator('.booking-day-v37[data-date="2026-11-30"]');if(!await day.evaluate(el=>el.classList.contains('selected')))await day.click();
   await page.emulateMedia({reducedMotion:lang==='en'?'reduce':'no-preference'});
   if(lang==='sk'){
    await day.scrollIntoViewIfNeeded();
    const paint=()=>day.evaluate(b=>{const s=getComputedStyle(b);return {border:s.borderColor,bg:s.backgroundColor,opacity:Number(s.opacity),filter:s.filter,scale:!s.scale||s.scale==='none'?1:Number(s.scale),width:b.getBoundingClientRect().width};});
    let rest;
    await expect.poll(async()=>{rest=await paint();return rest.scale;},{timeout:2500}).toBe(1);
    const box=await day.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
    // Keep scale, size and paint from the same frame: the press animation
    // can advance between two separate browser evaluations.
    let pressed;
    await expect.poll(async()=>{pressed=await paint();return pressed.scale;},{timeout:2500}).toBeCloseTo(.975,3);
    assert(pressed.scale>=.972&&pressed.scale<=.978&&Math.abs(pressed.width/rest.width-.975)<.009,JSON.stringify({rest,pressed}));
    assert.equal(pressed.bg,rest.bg);assert.equal(pressed.border,rest.border);assert.equal(pressed.opacity,1);assert.equal(pressed.filter,'none');
    await page.mouse.up();if(!await day.evaluate(el=>el.classList.contains('selected')))await day.click();
    await expect.poll(async()=> (await paint()).scale,{timeout:2500}).toBe(1);
   }
   if(lang==='en'){
    await day.click();await day.click();
    await page.waitForFunction(()=>document.querySelector('.booking-day-v37[data-date="2026-11-30"]').classList.contains('tap-feedback-v477'));
    const feedback=await day.evaluate(el=>{const s=getComputedStyle(el);return {opacity:Number(s.opacity),scale:s.scale,outline:s.outlineStyle,focus:el.matches(':focus-visible')};});
    assert.equal(feedback.opacity,1);assert.equal(feedback.scale,'none');assert.equal(feedback.outline,'solid',JSON.stringify(feedback));
   }
   await expect(page.locator('#designSelectedDaysTitle')).toHaveText(lang==='en'?'Selected days':'Vybraté dni');
   const group=page.locator('#bookingPickerTaxiByDayV91 .taxi-switch-v479').first();
   assert.equal(await group.getAttribute('role'),'group');await expect(group).toHaveAttribute('aria-label',lang==='en'?'Transport':'Odvoz');
   assert.equal(await group.locator('button').count(),2);
   assert(await group.evaluate(el=>[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)));
   const noTransport=group.locator('[data-taxi-none][aria-pressed="true"]');
   await noTransport.focus();await noTransport.press('Tab');await page.keyboard.press('Shift+Tab');await expect(noTransport).toBeFocused();
   assert(await noTransport.evaluate(b=>b.matches(':focus-visible')&&getComputedStyle(b).outlineWidth==='2px'));
   await expect(noTransport).toBeVisible();
   const selectedTransportPaint=el=>{const s=getComputedStyle(el);const fill=getComputedStyle(el,'::before');return [fill.backgroundColor,s.color,s.textShadow,parseFloat(s.webkitTextStrokeWidth),parseFloat(fill.top),parseFloat(fill.bottom)];};
   const expectedTransportPaint=['rgb(204, 73, 5)','rgb(255, 255, 255)','none',0,10,10];
   const transport=await group.evaluate(el=>{
    const groups=[...el.closest('.design-selected-day').querySelectorAll('.taxi-switch-v479')];
    return groups.map(g=>({
     width:g.getBoundingClientRect().width,scroll:g.scrollWidth,client:g.clientWidth,
     withinRow:g.getBoundingClientRect().left>=g.closest('.design-selected-day').getBoundingClientRect().left&&g.getBoundingClientRect().right<=g.closest('.design-selected-day').getBoundingClientRect().right,
     labels:[...g.querySelectorAll('button > span')].map(c=>{
      const r=document.createRange();r.selectNodeContents(c);
      const b=c.parentElement.getBoundingClientRect(),t=r.getBoundingClientRect();
      return {text:c.textContent,nowrap:getComputedStyle(c).whiteSpace==='nowrap',left:t.left-b.left,right:b.right-t.right,height:b.height,width:b.width};
     })
    }));
   });
   assert.equal(transport.length,dogs);
   const maxSwitchWidth=dogs===2&&lang==='en'?172:150;
   assert(transport.every(g=>g.withinRow&&g.width<=maxSwitchWidth&&g.scroll<=g.client+1&&g.labels.length===2&&g.labels.every(label=>label.nowrap&&label.width>=44&&label.height>=44&&label.left>=0&&label.right>=0)),
    'compact transport labels fit their own tap targets: '+JSON.stringify({dogs,width,lang,transport}));
   const activeDockOrange=await page.locator('#navBooking').evaluate(el=>getComputedStyle(el).backgroundColor);
   assert.equal(activeDockOrange,'rgb(204, 73, 5)','dock and booking use the unified light selection');
   assert.deepEqual(await noTransport.evaluate(selectedTransportPaint),expectedTransportPaint);
   const withTransport=group.locator('[data-taxi-toggle]');
   await withTransport.click();
   await expect(withTransport).toHaveAttribute('aria-pressed','true');
   assert.deepEqual(await withTransport.evaluate(selectedTransportPaint),expectedTransportPaint);
   await group.locator('[data-taxi-none]').click();
   await expect(noTransport).toBeVisible();
   const submit=page.locator('#bookingPickerSubmitV37');
   if(lang==='sk'){
    await submit.scrollIntoViewIfNeeded();
    const box=await submit.boundingBox(),x=box.x+18,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await expect(submit).toHaveClass(/booking-swipe-drag-v474/);
    assert.equal(await submit.evaluate(el=>el.style.getPropertyValue('--booking-swipe-fill-v476')),'','initial press has no fill');
    await page.mouse.move(x+18,y);
    const paint=await submit.evaluate(el=>({fill:parseFloat(el.style.getPropertyValue('--booking-swipe-fill-v476')),position:parseFloat(el.style.getPropertyValue('--booking-swipe-x-v474')),travel:el.getBoundingClientRect().width-parseFloat(getComputedStyle(el,'::before').width),width:parseFloat(getComputedStyle(el,'::before').width),edge:parseFloat(getComputedStyle(el,'::before').left)+parseFloat(getComputedStyle(el).borderLeftWidth),opacity:Number(getComputedStyle(el).opacity),filter:getComputedStyle(el).filter}));
    assert(Math.abs(paint.fill-18/paint.travel*100)<1&&Math.abs(paint.position-18)<1,JSON.stringify(paint));assert(paint.width>=60&&Math.abs(paint.edge)<1,'wider handle must meet left edge');assert.equal(paint.opacity,1);assert.equal(paint.filter,'none');
    await page.mouse.up();
    assert.equal(await page.evaluate(()=>window.__submitCallsV477),0,'short drag does not submit');
    assert.equal(await submit.evaluate(el=>el.style.getPropertyValue('--booking-swipe-fill-v476')),'','cancel restores ready fill');
   }
   await submit.press('Enter');
   await expect(submit).toHaveAttribute('data-swipe-state','pending');assert.equal(await submit.locator('.customer-boot-dots-v474 i').count(),3);assert.equal(await submit.evaluate(el=>getComputedStyle(el,'::before').content),'none');
   const dots=await submit.evaluate(el=>[...el.querySelectorAll('i')].map(i=>{i.getAnimations().forEach(a=>{a.pause();a.currentTime=600});return Number(getComputedStyle(i).opacity)}));assert.deepEqual(dots,[1,1,0]);
   await page.evaluate(()=>window.__releaseBookingV477());await expect(submit).toHaveAttribute('data-swipe-state','success');await expect(submit.locator('strong')).toHaveText(lang==='en'?'Booking request sent':'Rezervácia odoslaná');assert.equal(await page.evaluate(()=>window.__submitCallsV477),1);assert(await submit.isDisabled());
   assert.equal(await page.locator('#designWeekDeadline').evaluate(el=>el.hidden),true,'server acceptance updates the local warning');
   await page.evaluate(()=>{window.closeBookingPickerV305();state.data.requests=[];renderAll();});
  }
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
}
(async()=>{
 const engine=process.env.V3_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
 try{
  for(const width of [320,390]){
   const {page,context,errors}=await fixture(browser,1,width,engine.name());
   await page.clock.setFixedTime(new Date('2026-11-24T10:00:00Z'));
   await page.evaluate(()=>{
    const today=new Date().toISOString().slice(0,10),monday=new Date(today+'T12:00:00Z'),weekday=monday.getUTCDay();
    monday.setUTCDate(monday.getUTCDate()-(weekday===0?6:weekday-1));
    state.data.availability.days=Array.from({length:10},(_,i)=>{
      const d=new Date(monday);d.setUTCDate(monday.getUTCDate()+Math.floor(i/5)*7+i%5);
      return {date:d.toISOString().slice(0,10),available:8,occupied:2,capacity:10,bookings_open:true};
    });
    state.data.requests=[];state.data.reservations=[];state.data.booking_history=[];
    renderAll();
    window.ChvostikovoLocale.setLanguage('en');
   });
   await page.waitForFunction(()=>document.querySelector('#navBooking')?.textContent?.includes('Overview'));
   await expect(page.locator('#navBooking')).toHaveText(/Overview/);
   await expect(page.locator('#bookingOverviewActionV485')).toHaveText(/Book for my dog/);
   await expect(page.locator('#customerMessagesV363')).toHaveText(/Messages/);
   await expect(page.locator('#customerShopV414')).toHaveText(/Shop/);
   await page.locator('#bookingOverviewActionV485').click();
   await page.waitForFunction(()=>document.querySelector('#bookingPickerV37')&&!document.querySelector('#bookingPickerV37').classList.contains('hidden'));
   await expect(page.locator('#bookingPickerTitleV37')).toHaveText(/Bookings|Choose a day/);
   assert.equal(await page.locator('#bookingPickerV37 #designReservationNotice,#bookingPickerV37 #designWeekDeadline').count(),0);
   assert.equal(await page.locator('.booking-picker-week-label-v127').first().textContent(),'');
   await expect(page.locator('#designNearest #designWeekDeadline')).toContainText(/Missed the Sunday booking deadline/);
   // Late-contact days remain clickable but open their own contact flow after
   // the 19:00 deadline. This test exercises the ordinary booking/taxi form.
   const available=page.locator('.booking-day-v37:not(:disabled):not([data-contact="true"])').first();
   assert.match(await available.getAttribute('title'),/Occupied:\s*2 of 10 places/);
   assert.match(await available.locator('small').textContent(),/Mon|Tue|Wed|Thu|Fri/);
   await available.click();await page.waitForTimeout(120);
   const selected=page.locator('#bookingPickerTaxiByDayV91 .design-selected-day');
   assert(await selected.count()>0,'selected date appears');
   await expect(selected.first().locator('.selected-day-head-v462 > strong')).toHaveText('Wed 25/11');
   assert.match(await selected.first().locator('[data-taxi-toggle]').first().innerText(),/With ride/);
   assert.match(await page.locator('#designSelectedDaysTitle').innerText(),/Selected days/);
   await selected.first().locator('[data-taxi-toggle]').first().click();
   await page.waitForTimeout(120);
   assert.match(await page.locator('#bookingPickerTaxiByDayV91').innerText(),/Round trip/);
   await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('sk'));
   await page.waitForFunction(()=>document.querySelector('#navBooking')?.textContent?.includes('Prehľad'));
   assert.match(await page.locator('#bookingPickerTaxiByDayV91').innerText(),/Do\/zo škôlky/);
   await page.locator('#bookingPickerCloseV37').click();
   // The customer rollout may precede the additive admin migration.
   await page.evaluate(()=>{
     const originalFetch=window.fetch;
     window.__noticeFetchOriginalV451=originalFetch;
     window.__noticeFixture=[{id:12347,active:true,title:'Legacy title',body:'Legacy full body',valid_from:'2026-01-01',show_in_overview:true}];
     window.__noticeReads=[];
     window.fetch=async(url,opts)=>{
       if(String(url).includes('portal_announcements?')&&String(url).includes('overview_text')){
         return {ok:false,status:400,json:async()=>({code:'42703',message:'column portal_announcements.overview_text does not exist'})};
       }
       return originalFetch(url,opts);
     };
     return loadAnnouncements(true);
   });
   const legacy=page.locator('#customerNoticeOverviewV376 [data-announcement-id="12347"]');
   await expect(legacy).toBeVisible();
   assert.equal(await legacy.locator('.customer-notice-excerpt-v363').count(),0);
   assert(!(await legacy.textContent()).includes('Legacy full body'));
   await page.evaluate(()=>{window.fetch=window.__noticeFetchOriginalV451;delete window.__noticeFetchOriginalV451});
   await page.clock.setFixedTime(new Date('2026-11-24T10:06:00Z'));
   await page.route('**/storage/v1/object/public/chvostikovo-bulletin-public/**',route=>route.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4AWP4DwQACfsD/c8LaHIAAAAASUVORK5CYII=','base64'),contentType:'image/png'}));
   await page.evaluate(()=>{
     window.__noticeFixture=[{id:12346,active:true,title:'Featured title',body:'Full article body, not the teaser.',overview_text:'Short teaser.',valid_from:'2026-01-01',valid_until:null,show_in_overview:true,image_path:'fixture/notice.png'}];
     window.__noticeReads=[];
     return loadAnnouncements(true);
   });
   const featured=page.locator('#customerNoticeOverviewV376 [data-announcement-id="12346"]');
   await expect(featured).toBeVisible();
   assert.equal(await featured.locator('.customer-notice-excerpt-v363').textContent(),'Short teaser.');
   assert(!(await featured.textContent()).includes('Full article body'));
   assert.equal(await featured.locator('.customer-notice-panel-v383').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
   const thumb=featured.locator('img');
   await expect(thumb).toHaveCSS('border-top-width','1px');
   await expect(thumb).toHaveCSS('border-top-color','rgba(0, 0, 0, 0.24)');
   assert.equal(await featured.locator('.customer-notice-panel-v383').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.equal(await page.evaluate(()=>window.__noticeReads.length),0,'preview does not mark read');
   await featured.click();
   await expect(page.locator('#customerBulletinArticleV229 .customer-bulletin-article-v229')).toHaveText('Full article body, not the teaser.');
   await page.waitForFunction(()=>window.__noticeReads.includes(12346));
   await page.locator('#customerBulletinArticleV229 .customer-bulletin-close-v229').click();
   await page.evaluate(()=>{
     window.__noticeFixture=[{id:12345,active:true,title:'Súkromný titul oznamu',body:'Zostáva v slovenčine',
       valid_from:'2026-01-01',valid_until:null,show_in_overview:false,created_at:'2026-01-01',image_path:null}];
     window.__noticeReads=[];
     return loadAnnouncements(true);
   });
   await page.waitForFunction(()=>document.querySelector('#customerAnnouncementsCountV363')?.textContent==='1');
   assert.equal(await page.locator('#customerNoticeOverviewV376').count(),0,
     'archive-only announcement must not appear in featured Overview');
   assert.equal(await page.locator('#menuDogGroup > summary .customer-dog-unread-v421').innerText(),'1',
     'My dog must show the unread badge for archive-only announcement');
   await require('./liquid-v3-fixture.cjs').openLegacySettings(page);
   assert(await page.locator('#menuDogGroup > summary .customer-dog-unread-v421').isVisible());
   await page.evaluate(()=>window.ChvostikovoLocale.setLanguage('en'));
   assert.match(await page.locator('#menuDogGroup > summary').getAttribute('aria-label'),/My dog, 1 unread announcement/);
   await page.locator('#menuDogGroup > summary').click();
   assert.equal(await page.locator('#menuBulletinV229 #customerAnnouncementsCountV363').innerText(),'1');
   await page.locator('#menuBulletinV229').click();
   await page.waitForFunction(()=>document.querySelectorAll('.customer-bulletin-history-row-v229').length>0);
   await page.locator('[data-announcement-id="12345"]').click();
   await page.waitForFunction(()=>document.querySelector('#customerAnnouncementsCountV363')?.classList.contains('hidden'));
   assert(await page.locator('#menuDogGroup > summary .customer-dog-unread-v421').evaluate(el=>el.classList.contains('hidden')),
    'My dog unread marker clears only when announcement is read');
   assert.equal(errors.length,0,'browser JS errors at '+width+': '+errors.join(' | '));
   await context.close();
  }
  for(const dogs of [1,2])for(const width of [320,390])await customerUpdateV477(browser,engine,dogs,width);
  console.log('PASS v422/v477 EN/SK navigation, classmates, edit geometry, shared vaccine status, days and real pending/success '+engine.name());
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
