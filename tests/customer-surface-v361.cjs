const fs=require('node:fs'),assert=require('node:assert/strict');
const css=fs.readFileSync('customer-design.css','utf8');
const js=fs.readFileSync('app.js','utf8'), design=fs.readFileSync('customer-design.js','utf8');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
const ver=JSON.parse(fs.readFileSync('version.json','utf8'));
const block=css.split('/* v361: lighter customer surfaces')[1];
assert(block);
for(const selector of ['#bookingGradebook','#designTicket.design-ticket','#designNearest.design-nearest','.design-visit-empty','.design-empty-reminder','#designReservationNotice:not([hidden])','#designMyBookings','#bookingPickerDaysV37','#bookingPickerSmartDaysV199'])
 assert(block.includes(selector),selector);
assert(block.includes('margin:2px 0 0 -27px!important'),'book icon aligns with visits gutter');
assert(block.includes('focus-visible')&&block.includes('prefers-reduced-motion'));
assert(js.includes('text:`Prosíme o rezerváciu miesta na nasledujúci týždeň do nedele ${parts[2]}. ${parts[1]}. do 20:00.`'));
// R4 approved: any active future booking for the selected dog suppresses the weekly prompt.
assert(js.includes('const dogId=selectedDog()?.id;'));
assert(js.includes('futureItems(clock.date).some(row=>Number(row.dog_id)===Number(dogId))'));
assert(js.includes('reminder.hidden=hasFutureBooking||hasWeekBookingV337(reminder.from,reminder.to,dogId)'));
assert(design.includes('overviewGuidanceV442(root)'));
assert(design.includes('next.hidden=!!model.next.hidden'));
assert(design.includes('missed.hidden=!model.missed'));
assert(design.includes("picker.querySelectorAll('#designReservationNotice,#designWeekDeadline').forEach(node=>{if(!node.closest('#designNearest'))node.remove();})"),'the picker removes its own guidance but not the relocated Overview card');
// Visual v361 invariants persist across later customer releases.
assert(/^v[0-9]+$/.test(ver.build)&&Number(ver.build.slice(1))>=361);
assert(js.includes("const APP_BUILD='"+ver.build+"'")&&js.includes("const APP_VERSION='"+ver.version+"'"));
assert(sw.includes('shell-'+ver.build));
assert(!html.includes('?v=v360')&&!sw.includes('?v=v360'));
assert(html.includes('customer-design.css?v='+ver.build));
assert(css.includes('#authView.auth-shell[data-auth-mode="signup"]:not(.hidden)')&&css.includes('overflow-y:auto!important'),'signup owns scroll area');
assert(css.includes('#customerLocaleInMenuV409{flex-direction:row'),'locale uses one settings row');
// CSS-only presentation contracts, independent of functional fixture state.
assert(fs.readFileSync('customer-design.css','utf8').includes('.booking-day-v37[data-capacity-level="limited"]:not(.disabled):not(.selected):not(.booked){'),'late-contact yellow CSS must not exclude week-closed');
assert(css.includes('html.customer-auth-glass-v386.customer-ios-auth-v410 body::before'));
assert(css.includes('position:fixed;inset:0;display:block;pointer-events:none;z-index:0;'));
assert(css.includes('html.customer-auth-glass-v386.customer-ios-auth-v410 body{background-color:#fff!important;background-image:none!important}'));
assert(css.includes('#authView[data-auth-mode="signup"] #customerLocaleSwitchV408{display:none!important}'));
assert(css.includes('#bookingDogAvatar.dog-photo-missing-v412'));
assert(css.includes('#menuBulletinV229 .customer-menu-notice-count-v414:not(.hidden)'));
assert(css.includes('.customer-design .bottom-nav #customerShopV414:focus-visible'),'shop anchor retains keyboard focus');
assert(css.includes('#menuBulletinV229 .customer-menu-notice-count-v414:not(.hidden)'),'unread badge moves out of dock');
assert.match(css,/\.design-friend-photo:has\(img\) img\{opacity:0/);
assert.doesNotMatch(css,/\.customer-notice-thumb-v363 img\{opacity:0/,'thumbnail must not be hidden waiting for decode');
assert.match(css,/\.customer-notice-thumb-v363 img\{display:block;opacity:1\}/);
{
const css=fs.readFileSync('customer-design.css','utf8').split('/* v364/v365: Liquid surfaces')[1];
assert(css&&css.includes('@supports')&&css.includes('prefers-reduced-transparency'));
assert(css.includes('-webkit-text-stroke:0 transparent!important'));
assert(css.includes('#customerBulletinArticleV229 .customer-bulletin-head-v229{align-items:center}'));
}
console.log('PASS surface v361: deadline logic, scoped depth, accessibility and asset/cache release');

// Shared stylesheet presentation contract; onboarding behavior stays separate.
{
const css=fs.readFileSync('styles.css','utf8');
assert(css.includes('#dogDetailsModal .dog-breed-weight-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}'),'mobile breed/weight columns share width');
assert(css.includes('label[for="dogWeight"] .dog-optional-v413')&&css.includes('white-space:nowrap;'),'optional note stays inline at narrow widths');
}
