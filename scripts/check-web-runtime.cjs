const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

// Run in CI, without submitting forms or emitting analytics traffic.
const bellaris = process.env.WEB_SITE === 'bellaris';
const { ARIA_ROUTES } = require('./public-web-impact.cjs');
const {readPublicContent}=require('./public-content-impact.cjs');
const runtimeScope = process.env.WEB_RUNTIME_SCOPE || 'full';
if(!['full','aria','aria-visual','navigation','home-sidebar','content','reviews','lead-acceptance','lead-interest-modal','contact-preflight','conversion-preflight','paw-motion','mini-care-preview','jan1-structural-preflight'].includes(runtimeScope)||bellaris&&runtimeScope!=='full')throw new Error('Invalid public web runtime scope');
const base = process.env.WEB_BASE_URL || (bellaris ? 'https://bellaris.sk' : 'https://chvostikovo.sk');
const fullRoutes = bellaris ? ['/', '/cennik/', '/postup/'] : ['/', '/psia-skolka-kosice/', '/psia-skolka-pre-steniatka/', '/strazenie-psov-kosice/', '/en/dog-daycare-kosice/', '/test-aria/'];
const urls = (runtimeScope === 'aria-visual' ? ['/psia-skolka-kosice/'] : runtimeScope === 'aria' ? ARIA_ROUTES : fullRoutes).map(route => new URL(route, base));
const brandPreviewCandidate = new URL(base).hostname === '127.0.0.1';
if(['aria-visual','navigation','home-sidebar','content','reviews','lead-acceptance','lead-interest-modal','contact-preflight','conversion-preflight','paw-motion','mini-care-preview','jan1-structural-preflight'].includes(runtimeScope)&&!brandPreviewCandidate)throw new Error('Visual assertions require a freshly built local candidate');
const out = process.env.RUNTIME_REPORT_DIR || 'runtime-report';
fs.mkdirSync(out, { recursive: true });
const results = [];
const failures = [];

// Optional independent engine runs. Default preserves the complete sequential
// suite for manual callers; invalid engine selection must fail closed.
const engineSelection = process.env.RUNTIME_ENGINE || "all";
const engines = [["chromium", chromium], ["webkit", webkit]];
if (!["all", "chromium", "webkit"].includes(engineSelection)) {
  throw new Error("Invalid RUNTIME_ENGINE: " + engineSelection);
}
const selectedEngines = engines.filter(([name]) => engineSelection === "all" || name === engineSelection);
// Browser partitioning is allowed only for a locally served full PR candidate.
// Unset (or whole) leaves focused checks and live monitoring unchanged.
const browserPart = process.env.WEB_RUNTIME_PART || process.env.WEB_CHROMIUM_PART || 'whole';
const phaseMarker = engineSelection === 'webkit' ? 'QA_WEBKIT_PHASE' : 'QA_CHROMIUM_PHASE';
if (!['whole', 'prefix', 'body'].includes(browserPart) ||
    browserPart !== 'whole' && (engineSelection === 'all' || runtimeScope !== 'full' ||
      bellaris || !brandPreviewCandidate || !process.env.RUNTIME_REPORT_DIR)) {
  throw new Error('Invalid full browser partition configuration');
}


async function assertDirectHomeInquiry(browser,engine) {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
    try {
      await context.route('**/*', request => {
        const req=request.request();
        return new URL(req.url()).origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?request.continue():request.abort();
      });
      const page = await context.newPage();
      await page.goto(new URL('/?formular=uvodna-navsteva&utm_source=instagram',base).href);
      const dialog=page.locator('[data-form-dialog="simple-v300"]');
      await dialog.getByRole('heading',{name:'Bezplatná úvodná návšteva',exact:true}).waitFor();
      const inline=page.locator('#prva-navsteva-form [data-lead-step-form]');
      const form=dialog.locator('[data-lead-step-form]');
      if(await inline.count()!==0 || await form.locator('[data-lead-dog-step]').count()!==1 || await form.locator('[data-lead-contact-step]').count())
        throw Error('Retained direct URL must begin with dog details in its single legacy enquiry modal');
      if(await page.evaluate(()=>window.scrollY)!==0) throw Error('Direct enquiry must not scroll the background');
      await advanceLeadContact(form);
      await form.locator('[name=telefon]').waitFor();
      await dialog.getByRole('button',{name:'Close',exact:true}).click();
      await dialog.waitFor({state:'hidden'});
      const destination=new URL(page.url());
      if(destination.searchParams.has('formular') || destination.searchParams.get('utm_source')!=='instagram')
        throw Error('Closing must remove only the modal flag, not campaign attribution');
      await page.reload();
      await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
      if(await dialog.count()) throw Error('Normal HOME navigation must not open the form');
      if(await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies'))!==null)
        throw Error('Direct enquiry must not save a cookie preference');
      console.log('PASS direct HOME enquiry '+engine+' '+width);
    } finally { await context.close(); }
  }
}

// Fixed docks can cover WebKit's default nearest scroll target. Center only
// fixture interactions; keep actual pointer input and native validation.
function isPaidLeadFixture(page) { return new URL(page.url()).pathname==='/psia-skolka-kosice/'; }
function isHomeCookieFixture(page) { return ['/', '/en/dog-daycare-kosice/','/en/dog-daycare-kosice'].includes(new URL(page.url()).pathname); }
function isSlimCookieFixture(page) { return !bellaris&&new URL(page.url()).pathname.replace(/\/$/,'')!=='/test-aria'; }

async function readPuppyWarmFill(control) {
  return control.evaluate(el => {
    const paint = document.createElement('canvas').getContext('2d');
    paint.fillStyle = getComputedStyle(el).backgroundColor;
    paint.fillRect(0, 0, 1, 1);
    return [...paint.getImageData(0, 0, 1, 1).data];
  });
}

async function assertCompactPuppyContact(dialog) {
  const disclosure = dialog.locator('[data-puppy-check-disclosure]');
  if (await disclosure.count() !== 1 || !await disclosure.isVisible() ||
      !(await disclosure.innerText()).includes('až po potvrdení formulára') ||
      await dialog.locator('[data-puppy-check-summary]').count() ||
      await dialog.getByText(/K záujmu pripojíme|Očkovania – besnota:/).count())
    throw new Error('Puppy contact must keep one concise disclosure without repeating the check answers');
  const step = dialog.getByText('Krok 2 z 2', { exact: true });
  const close = dialog.getByRole('button', { name: 'Close' });
  await step.waitFor({ state: 'visible' });
  const [a, b] = await Promise.all([step.boundingBox(), close.boundingBox()]);
  if (!a || !b || !(a.y >= b.y + b.height + 2 || a.x + a.width + 2 <= b.x))
    throw new Error('Puppy contact progress overlaps the close control: ' + JSON.stringify({step:a,close:b}));
}

async function centerFixtureControl(control) {
  await control.evaluate(async el=>{
    const result=el.scrollIntoView({block:'center',behavior:'instant'});
    if(result&&typeof result.then==='function')await result;
    await new Promise((resolve,reject)=>{
      const started=performance.now();let stableSince=started,last=null;
      const settle=now=>{
        if(!el.isConnected){reject(new Error('Fixture control detached while centering'));return;}
        const r=el.getBoundingClientRect(),current=[r.left,r.top,r.width,r.height];
        if(last&&current.some((value,index)=>Math.abs(value-last[index])>0.5))stableSince=now;
        last=current;
        // Scroll anchoring can adjust document scroll while keeping this
        // target stable. Later native hit-testing still checks the exact target.
        if(now-stableSince>=150){resolve();return;}
        if(now-started>5000){reject(new Error('Fixture control did not settle before interaction: '+JSON.stringify({rect:current,scrollY,tag:el.tagName,role:el.getAttribute('role'),action:el.getAttribute('data-cookie-action')})));return;}
        requestAnimationFrame(settle);
      };
      requestAnimationFrame(settle);
    });
  });
}

async function activateFixtureControl(control) {
  const page=control.page();
  // Native scroll triggered by Playwright's actionability check must not
  // race the site's smooth anchor scrolling. Scope the override to fixture
  // interaction only; keep real pointer input and native hit testing.
  const prior=await page.evaluate(()=>{
    const root=document.documentElement;
    const prior=[root.style.getPropertyValue('scroll-behavior'),root.style.getPropertyPriority('scroll-behavior')];
    root.style.setProperty('scroll-behavior','auto','important');
    return prior;
  });
  try {
    await centerFixtureControl(control);
    // Chromium can settle a deferred long-page layout with the first
    // scrollIntoView still outside the viewport. Retry native scrolling once;
    // never force-click or bypass the subsequent real hit test.
    if(await control.evaluate(el=>{const r=el.getBoundingClientRect();return r.top+r.height/2<0||r.top+r.height/2>=innerHeight;})){
      await control.scrollIntoViewIfNeeded({timeout:5000});
      await centerFixtureControl(control);
    }
    const readTarget=()=>control.evaluate(el=>{
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const hit=document.elementFromPoint(x,y);
      return {ready:x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&!!hit&&el.contains(hit),
        closing:!!hit?.closest('div[data-state="closed"].fixed.inset-0'),
        dock:!!hit?.closest('.mobile-dock[data-home-dock]'),rect:r.toJSON(),hit:hit?.outerHTML?.slice(0,180)};
    });
    let target=await readTarget();
    if(!target.ready&&target.dock&&await control.getAttribute('id')==='home-friendship-application'){
      // Filling preview fields may leave the nearby toggle geometrically
      // visible under the fixed dock. Scroll the document as a user would,
      // then require the original native hit test and pointer action.
      await control.evaluate(el=>{
        const r=el.getBoundingClientRect();
        window.scrollBy({top:r.top+r.height/2-innerHeight/2,behavior:'instant'});
      });
      await centerFixtureControl(control);
      target=await readTarget();
    }
    if(!target.ready&&target.closing){
      // Check the actual control's interception. A retained exit overlay on
      // an unrelated stacking layer must not block other form checks.
      const deadline=Date.now()+5000;
      do{
        await new Promise(resolve=>setTimeout(resolve,80));
        target=await readTarget();
      }while(!target.ready&&target.closing&&Date.now()<deadline);
    }
    if(!target.ready)throw new Error('Fixture touch target is outside the viewport or occluded: '+JSON.stringify(target));
    // Let Playwright dispatch an actual touch action to the locator, not
    // stale viewport coordinates. Its actionability check must pass.
    if(await page.evaluate(()=>navigator.maxTouchPoints>0))await control.tap({timeout:5000});
    else await control.click({timeout:5000});
  }finally{
    await page.evaluate(([value,priority])=>{
      if(value)document.documentElement.style.setProperty('scroll-behavior',value,priority);
      else document.documentElement.style.removeProperty('scroll-behavior');
    },prior);
  }
}

// The daycare gallery deliberately scrolls whenever it is visible. An
// element-stability click can wait forever on the moving button in WebKit.
// Hit-test the live viewport, then tap the moving photo like a visitor.
async function activateMovingDaycarePhoto(track) {
  const page=track.page();
  const target=await track.evaluate(async el=>{
    el.scrollIntoView({block:'center',behavior:'instant'});
    let lastY=null,stable=0;
    return await new Promise((resolve,reject)=>{
      const started=performance.now();
      const frame=()=>{
        const r=el.getBoundingClientRect(), y=Math.round(r.top+Math.min(r.height/2,120));
        stable=y===lastY?stable+1:0;lastY=y;
        if(stable>=2&&y>20&&y<innerHeight-30){
          for(const fraction of [.5,.32,.68,.18,.82]){
            const x=Math.round(r.left+r.width*fraction),hit=document.elementFromPoint(x,y);
            const button=hit?.closest('button[aria-label^="Otvoriť fotografiu"]');
            if(!button||!el.contains(button)||button.hasAttribute('data-aria-lead-highlight'))continue;
            const b=button.getBoundingClientRect(),src=button.querySelector('img')?.getAttribute('src');
            if(src&&x-b.left>=24&&b.right-x>=24){resolve({x,y,src});return;}
          }
        }
        if(performance.now()-started>5000){reject(new Error('No visible moving daycare photo was reachable by touch'));return;}
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  });
  await page.touchscreen.tap(target.x,target.y);
  await page.waitForFunction(src=>document.querySelector('[data-photo-lightbox-image]')?.getAttribute('src')===src,target.src,{timeout:5000});
}

// Exercise the actual visible radio and next button; settle scrolling before
// clicking so a moving viewport or fixed mobile dock cannot intercept it.
async function assertHomeHeroDesktop(page,en=false) {
  const layout=await page.locator('#top').evaluate((hero,en)=>{
    const visible=(selector)=>[...hero.querySelectorAll(selector)].find(el=>el.getClientRects().length&&el.getBoundingClientRect().height>0);
    const box=el=>el?.getBoundingClientRect(),h=box(visible('h1')),proof=visible('[data-schoolmates-proof]'),p=box(proof),rating=visible('[data-hero-review-summary]'),r=box(rating),sidebar=document.querySelector('[data-home-sidebar]'),visit=sidebar?.querySelector('[data-sidebar-visit]'),form=visible('[data-application-form]'),f=box(form);
    return {heading:!!h,proof:!!p&&h.bottom<=p.top&&p.left>=box(sidebar).right&&proof.querySelectorAll('img').length===3&&proof.textContent.trim()===(en?'100+ happy dogs':'100+ spokojných psíkov'),rating:!!r&&r.top>=p.bottom&&rating.textContent.trim()===(en?'52 reviews rated 5 out of 5 ★ on Google and Facebook':'52 recenzií s hodnotením 5 z 5 ★ na Google a Facebooku')&&rating.querySelector('[data-review-summary-star]').textContent.trim()==='★'&&getComputedStyle(rating).color==='rgb(38, 50, 43)',reviewOutside:!hero.querySelector('[data-review-card]')&&hero.nextElementSibling?.hasAttribute('data-home-short-reviews'),centered:getComputedStyle(visible('[data-home-hero-desktop-copy]')).textAlign==='center'&&getComputedStyle(visible('h1')).textAlign==='center'&&Number(getComputedStyle(rating).fontWeight)>=700,entry:visit?.getAttribute('href')===(en?'/en/daycare-application/':'/prihlaska-do-skolky/')&&!hero.querySelector('#home-hero-inline-form,[data-lead-step-form]')&&!!f&&f.left>h.right&&!!form.querySelector('input[name="pes"]')&&!Array.from(form.querySelectorAll('input[name="meno"]')).some(el=>el.getBoundingClientRect().height>0)};
  },en);
  if(Object.values(layout).some(value=>!value))throw Error('Desktop '+(en?'EN':'SK')+' HOME hero, trusted proof and approved enrollment entry '+JSON.stringify(layout));
}
// The former SK hero/sidebar primary action intentionally navigates to the
// standalone application. Keep full short-enquiry coverage on the real,
// still offered contextual and contact surfaces, not on simulated source IDs.
async function assertSkHomeApplicationNavigation(page, selector, verifyLayout=false) {
  const en=await page.evaluate(()=>document.documentElement.lang==='en'),applicationPath=en?'/en/daycare-application/':'/prihlaska-do-skolky/';
  const previousUrl=page.url(), campaign=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('chvostikovo_traffic_attribution')||'{}').campaign||'');
  const link=page.locator(selector);
  if(await link.getAttribute('href')!==applicationPath||await link.getAttribute('aria-haspopup')==='dialog')throw Error('Localized Home application must be a real page link: '+selector);
  // This is a real cross-document link. Do not use the same-document
  // helper, whose finally block restores a CSS property by evaluating in
  // the old document after the click has already navigated away.
  await centerFixtureControl(link);
  const touch=await page.evaluate(()=>navigator.maxTouchPoints>0);
  await Promise.all([
    page.waitForURL(url=>url.pathname.replace(/\/$/,'')===applicationPath.replace(/\/$/,'')),
    touch?link.tap({timeout:5000}):link.click({timeout:5000}),
  ]);
  await page.locator('#application-heading').waitFor({state:'visible'});
  if(campaign&&await page.evaluate(()=>JSON.parse(sessionStorage.getItem('chvostikovo_traffic_attribution')||'{}').campaign)!==campaign)throw Error('Standalone application lost prior landing attribution');
  const surface=page.locator('[data-application-form]');
  if(await surface.count()!==1||!await surface.locator('input[name="pes"]').isVisible()||await surface.locator('input[name="meno"]').isVisible())throw Error('Standalone application opens dog step first');
  if(verifyLayout&&brandPreviewCandidate){if(await page.evaluate(()=>innerWidth>=1024))await assertStandaloneNavGroups(page.locator('[data-home-sidebar]'),en);else{const navMenu=await openCompactMenu(page,en);await page.keyboard.press('Escape');await navMenu.waitFor({state:'hidden'});}const fields=surface.locator('[data-application-expanded-fields]');if(!await fields.isVisible()||await surface.getByRole('button',{name:en?'Show full application':'Zobraziť celú prihlášku',exact:true}).isVisible())throw Error('Standalone application must be expanded without an extra CTA');await assertApplicationDogLayout(page.locator('section[aria-labelledby="application-heading"]'),engineSelection,'standalone application');}
  await page.goBack({waitUntil:'domcontentloaded'});
  await page.waitForURL(previousUrl);
  await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
}
// The new desktop preview must hand off exactly three local draft values,
// never send a lead or disclose the dog name in the destination URL.
async function assertSkDesktopApplicationHandoff(page){
  const en=await page.evaluate(()=>document.documentElement.lang==='en'),applicationPath=en?'/en/daycare-application/':'/prihlaska-do-skolky/';
  const previous=page.url(),form=page.locator('#top [data-home-hero-application-layout] [data-application-form]'),cta=form.locator('[data-hero-application-handoff]');
  if(await form.count()!==1||await cta.getAttribute('href')!==applicationPath||await form.locator('[data-application-expanded-fields]').isVisible())throw Error('Desktop preview is the original collapsed dog step');
  await activateFixtureControl(cta);if(page.url()!==previous||!await form.locator('[role="alert"]').isVisible())throw Error('Empty first-step preview must not navigate or submit');
  await form.locator('input[name=pocet_psikov][value="2"]').check();await form.locator('input[name=pes]').fill('Fixture Dog');await form.locator('input[name=plemeno]').fill('Fixture Breed');
  await Promise.all([page.waitForURL(url=>url.pathname===applicationPath),cta.click()]);
  const full=page.locator('[data-application-form]');await full.locator('[data-application-expanded-fields]').waitFor({state:'visible'});
  // The expanded step is now visible in static HTML. Wait for the actual
  // locale-specific handoff effect to consume and render its one-time draft.
  const handoffKey=en?'chvostikovo_application_handoff_en':'chvostikovo_application_handoff';
  await page.waitForFunction(key=>{const form=document.querySelector('[data-application-form]');return !!form&&form.querySelector('input[name=pes]')?.value==='Fixture Dog'&&form.querySelector('input[name=plemeno]')?.value==='Fixture Breed'&&form.querySelector('input[name=pocet_psikov][value="2"]')?.checked&&sessionStorage.getItem(key)===null;},handoffKey);
  if(await full.count()!==1||await full.locator('input[name=pes]').inputValue()!=='Fixture Dog'||await full.locator('input[name=plemeno]').inputValue()!=='Fixture Breed'||!await full.locator('input[name=pocet_psikov][value="2"]').isChecked()||await full.locator('input[name=meno]').isVisible()||new URL(page.url()).search||await page.evaluate(key=>sessionStorage.getItem(key),handoffKey)!==null)throw Error('Standalone must consume exactly the one-time local dog draft and remain on dog step');
  await assertApplicationDogLayout(page.locator('section[aria-labelledby="application-heading"]'),engineSelection,'standalone handoff');
  await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(previous);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
}
async function openHomeDesktopVisit(page) {
  await openDockContact(page);const contact=page.locator('[data-dock-contact]');await contact.waitFor({state:'visible'});await contact.locator('[data-contact-enquiry]').click();
  const dialog=page.locator('[data-form-dialog="simple-v300"]:visible');await dialog.waitFor({state:'visible'});
  if(await dialog.getByRole('heading',{name:'Bezplatná úvodná návšteva',exact:true}).count()!==1||!(await dialog.innerText()).includes('Chcete nás s vaším psíkom spoznať?')||await dialog.locator('[data-lead-step-form]').count()!==1)throw Error('Retained Contact must open one existing, correctly labeled enquiry');
  return dialog;
}
async function closeHomeDesktopVisit(page,dialog) {
  await dialog.getByRole('button',{name:'Close',exact:true}).click();await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.activeElement?.matches('[data-sidebar-contact],[data-dock-contact-trigger]')||document.activeElement?.textContent?.trim()==='Menu');
}

function modalDialogsOutsideNotice(page) {
  // A nonmodal consent banner must not be mistaken for an overlay.
  return page.locator('[role="dialog"]:visible:not([data-cookie-consent][aria-modal="false"])');
}

async function openHomeHeroMobile(page) {
  const entry=page.locator('#top [data-home-hero-interest-cta]');
  if(await entry.getAttribute('href')!=='/prihlaska-do-skolky/'||(await entry.innerText()).trim()!=='Chcem prihlásiť psíka'||await page.locator('#top [data-lead-step-form]').count())throw Error('Mobile HOME primary must navigate to standalone admission, with no hidden Hero enquiry');
  return openHomeDesktopVisit(page);
}

async function assertFreshCompactHomeLead(form, label) {
  const shape=await form.evaluate(el=>{
    const panel=el.closest('[data-lead-form-shell],[data-form-dialog]');
    const input=el.querySelector('[data-lead-dog-step] input[name="pes"]');
    const r=panel?.getBoundingClientRect(), b=input?.getBoundingClientRect();
    return {compact:panel?.hasAttribute('data-compact-hero-form')||panel?.hasAttribute('data-form-dialog')&&el.classList.contains('space-y-3'), step:el.dataset.leadStep,
      fit:!!r&&!!b&&b.width>0&&b.left>=r.left&&b.right<=r.right,
      contactMounted:!!el.querySelector('[data-lead-contact-step]')};
  });
  if(!shape.compact||shape.step!=='1'||!shape.fit||shape.contactMounted)
    throw Error('Fresh HOME enquiry must show only dog details in its compact card '+label+' '+JSON.stringify(shape));
}

async function waitForLeadHeadingFocus(form,step){
  const heading=await form.locator(step===1?'[data-lead-dog-step] h3':'[data-lead-contact-step] h3').elementHandle({timeout:5000});
  await form.page().waitForFunction(el=>document.activeElement===el,heading,{timeout:5000});
}

async function advanceLeadContact(form, breed = 'Labrador') {
  const dogs=form.locator('[data-lead-dog-step]');
  await dogs.waitFor({state:'visible',timeout:5000});
  const initial=await form.evaluate(el=>{
    const contact=el.querySelector('[data-lead-contact-step]');
    return el.dataset.leadStep==='1'&&!el.querySelector('input[name="zaujem"],input[name="interest"]')&&
      (!contact || (contact.hidden && contact.disabled));
  });
  if(!initial)throw new Error('Lead must start with dog details and no available contact inputs');
  const dogName=dogs.locator('input[name="pes"]');
  await dogName.fill(breed);
  if(await dogName.inputValue()!==breed)throw Error('Dog-name fixture lost its typed value before Continue');
  await activateFixtureControl(form.getByRole('button',{name:/^(Pokračovať|Continue)$/}));
  await form.locator('[role="progressbar"][aria-valuenow="2"]').waitFor({state:'visible',timeout:5000});
  await form.locator('[data-lead-contact-step]').waitFor({state:'visible',timeout:5000});
  if(await dogs.isVisible())throw new Error('The contact step must not expose the dog step');
  await waitForLeadHeadingFocus(form,2);
  await assertPublicCtaPairs(form);
  const design=await form.evaluate(el=>{
    const prefix=el.querySelector('[data-phone-prefix]'),phone=el.querySelector('[data-visit-phone]');
    const consent=el.querySelector('[name=visit_consent]'),cta=el.querySelector('[data-lead-contact-step] button[type=submit]');
    const css=getComputedStyle(cta),panel=el.closest('[data-form-dialog]');
    const closer=panel?.querySelector(':scope > [data-site-dialog-close]');
    const bar=el.querySelector('[data-lead-step-progress]');
    return {prefix:prefix?.value,example:phone?.placeholder,
      above:!!(consent.compareDocumentPosition(cta)&Node.DOCUMENT_POSITION_FOLLOWING),
      fill:css.backgroundColor,ink:css.color,legacy:!!el.closest('.aria-brand-experiment:not(.lead-brand-live)'),
      fits:!closer||closer.getBoundingClientRect().bottom<=bar.getBoundingClientRect().top+1};
  });
  if(design.prefix!=='+421'||design.example!=='912 345 675'||!design.above||!design.fits||
    (!design.legacy&&(!['rgb(255, 164, 20)','rgb(244, 154, 19)'].includes(design.fill)||design.ink!=='rgb(51, 30, 43)')))
    throw Error('Lead contact controls must stay reachable and ordered: '+JSON.stringify(design));
}

async function assertLeadContactIntro(form) {
  // Wait for the real React/CSS transition, especially on Safari WebKit.
  await form.getByRole('heading',{name:'Ako vás môžeme kontaktovať?',exact:true}).waitFor({state:'visible',timeout:5000});
  if (await form.getAttribute('data-lead-step') !== '2' ||
      !await form.getByRole('heading', {name:'Ako vás môžeme kontaktovať?', exact:true}).isVisible())
    throw new Error('Shared contact step must have its concise heading');
  const state=await form.evaluate(el=>{
    const shell=el.closest('[data-lead-form-shell]');
    const intro=shell?[...shell.querySelectorAll(':scope > [data-lead-form-intro]')]:[];
    const modalIntro=shell?.querySelector(':scope > [data-lead-dialog-intro]');
    const title=shell?.getAttribute('aria-labelledby');
    return {shell:!!shell, hidden:intro.every(node=>getComputedStyle(node).display==='none'),
      modal:!modalIntro||(modalIntro.getBoundingClientRect().height<=1&&!!document.getElementById(title)?.textContent)};
  });
  if(!state.shell||!state.hidden||!state.modal)throw new Error('Shared form introduction remains in contact layout: '+JSON.stringify(state));
  const rows=await form.evaluate(el=>{
    const step=el.querySelector('[data-lead-contact-step]');
    const breed=step?.querySelector('input[name="pes"]');
    const phone=step?.querySelector('input[type="tel"]');
    const owner=step?.querySelector('input[name="meno"]:not([required])');
    const ownerRect=owner?.getBoundingClientRect(),phoneRect=phone?.getBoundingClientRect();
    const row=ownerRect&&phoneRect&&ownerRect.right<=phoneRect.left;
    return phone?.required && phoneRect.width >= 60 && ownerRect?.height>=44 && phoneRect.height>=44 &&
      (row ? Math.abs(ownerRect.top-phoneRect.top)<=1 : ownerRect.bottom<=phoneRect.top) &&
      !!owner && !el.querySelector('input[name="name"],input[type="email"],input[name="pohlavie"]') &&
      (el.hasAttribute('data-lead-contact-only') ? breed?.required && breed.getBoundingClientRect().bottom <= phone.getBoundingClientRect().top : !breed) &&
      step.scrollWidth <= step.clientWidth + 1;
  });
  if(!rows)throw new Error('Contact must contain a usable phone field and breed only for a completed puppy check');
}


// Shared public cookie styling and actual choice callbacks; no external writes.
async function assertLegacyCookieBrandSurface(page) {
  const dialog=page.locator('[data-cookie-consent][role="dialog"]');
  const home=isHomeCookieFixture(page);
  if(!home)await dialog.locator('[data-aria-cookie-head]').evaluate(image=>image.decode());
  await dialog.locator('[data-cookie-action="accept"]').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
  const state=await dialog.evaluate((el,home)=>{
    const panel=el.querySelector('[data-cookie-panel]'),actions=el.querySelector('[data-cookie-actions]');
    const accept=actions.querySelector('[data-cookie-action="accept"]'),necessary=actions.querySelector('[data-cookie-action="necessary"]'),customize=actions.querySelector('[data-cookie-action="customize"]');
    const a=accept.getBoundingClientRect(),n=necessary.getBoundingClientRect(),c=customize.getBoundingClientRect(),p=panel.getBoundingClientRect(),image=el.querySelector('[data-aria-cookie-head]');
    return {inside:p.left>=0&&p.right<=innerWidth+1&&p.top>=0&&p.bottom<=innerHeight+1,
      layout:Math.abs(a.left-n.left)<2&&Math.abs(a.right-c.right)<2&&Math.abs(n.top-c.top)<2&&n.top>=a.bottom+5&&n.right<c.left&&Math.abs(n.width-c.width)<2,
      targets:[a.height,n.height,c.height].every(h=>h>=44),overflow:panel.scrollWidth>panel.clientWidth+1,
      orange:getComputedStyle(accept).backgroundColor,dark:getComputedStyle(accept).color,pink:getComputedStyle(customize).backgroundColor,
      portrait:home ? !image&&el.getAttribute('aria-modal')==='false'&&(innerWidth>=640||p.height<=245) : !!image&&image.naturalWidth>=400&&image.naturalHeight>=400&&image.src.includes('aria-assistant-head-lead-')};
  },home);
  if(!state.inside||!state.layout||!state.targets||state.overflow||!state.portrait||!(state.orange==='rgb(255, 164, 20)'&&state.dark==='rgb(38, 50, 43)'||state.orange==='rgb(184, 46, 127)'&&state.dark==='rgb(255, 255, 255)')||state.pink!=='rgb(248, 221, 235)')throw new Error('Shared cookie brand/layout: '+JSON.stringify(state));
}

async function assertCookieBrandSurface(page) {
  const dialog=page.locator('[data-cookie-consent][role="dialog"]');
  if(!isSlimCookieFixture(page)){
    if(await dialog.locator('[data-cookie-settings-trigger], [data-cookie-notice-close]').count()||await dialog.getAttribute('data-cookie-slim')!==null)throw new Error('Public cookie layout leaked to legacy route');
    return assertLegacyCookieBrandSurface(page);
  }
  await dialog.locator('[data-cookie-action="accept"]').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
  const state=await dialog.evaluate(el=>{
    const panel=el.querySelector('[data-cookie-panel]'),actions=el.querySelector('[data-cookie-actions]');
    const accept=actions.querySelector('[data-cookie-action="accept"]'),necessary=actions.querySelector('[data-cookie-action="necessary"]');
    const settings=actions.querySelector('[data-cookie-settings-trigger]'),dismiss=panel.querySelector('[data-cookie-notice-close]');
    if(!accept||!necessary||!settings||!dismiss)return {missing:true};
    const a=accept.getBoundingClientRect(),n=necessary.getBoundingClientRect(),g=settings.getBoundingClientRect(),x=dismiss.getBoundingClientRect(),p=panel.getBoundingClientRect();
    const hit=control=>{const r=control.getBoundingClientRect();return control.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
    const panelStyle=getComputedStyle(panel), copy=panel.querySelector('#cookie-consent-title + p');
    const spacing=copy&&parseFloat(getComputedStyle(copy).marginTop)===4&&parseFloat(getComputedStyle(actions).marginTop)===6;
    return {spacing,height:p.height,inside:p.left>=0&&p.right<=innerWidth+1&&p.top>=0&&p.bottom<=innerHeight+1,
      compact:el.hasAttribute('data-cookie-slim')&&el.getAttribute('aria-modal')==='false'&&el.hasAttribute('data-cookie-compact')&&p.height<=180,
      layout:actions.children.length===3&&actions.firstElementChild===settings&&Math.abs(a.top-n.top)<2&&Math.abs(a.top-g.top)<2&&g.right<n.left&&n.right<a.left&&Math.abs(a.width-n.width)<2,
      dismiss:x.top>=p.top&&x.top<=p.top+12&&x.right>=p.right-16&&x.right<=p.right&&x.bottom<=a.top&&getComputedStyle(dismiss).color==='rgb(0, 0, 0)'&&!!dismiss.getAttribute('aria-label')&&!!dismiss.querySelector('svg[aria-hidden="true"]'),
      gear:settings.getAttribute('aria-haspopup')==='dialog'&&!!settings.getAttribute('aria-label')&&!!settings.querySelector('svg[aria-hidden="true"]'),
      linksHidden:!panel.querySelector('[data-cookie-policy-link], [data-cookie-links], [data-cookie-action="customize"]'),
      targets:[a,n,g,x].every(r=>r.height>=44&&r.width>=44)&&[accept,necessary,settings,dismiss].every(hit),
      overflow:panel.scrollWidth>panel.clientWidth+1||panel.scrollHeight>panel.clientHeight+1,
      orange:getComputedStyle(accept).backgroundColor,dark:getComputedStyle(accept).color,
      surface:parseFloat(panelStyle.borderTopLeftRadius)>0&&panelStyle.backgroundImage.includes('gradient'),
      portrait:!el.querySelector('[data-aria-cookie-head]')};
  });
  if(!state.inside||!state.compact||!state.spacing||!state.layout||!state.gear||!state.dismiss||!state.linksHidden||!state.targets||state.overflow||!state.portrait||!state.surface||!(state.orange==='rgb(255, 164, 20)'&&state.dark==='rgb(38, 50, 43)'||state.orange==='rgb(184, 46, 127)'&&state.dark==='rgb(255, 255, 255)'))throw new Error('Slim public cookie brand/layout: '+JSON.stringify(state));
}

// Independent first-visit fixtures: no new viewport, scroll or consent state
// is carried into the established HOME/LEAD/puppy interaction sequences.
async function assertPuppyFirstVisitStack(page, width) {
  const snapshot=()=>page.evaluate(()=>{
    const notice=document.querySelector('[data-cookie-puppy][data-cookie-initial]');
    const dock=document.querySelector('.mobile-dock[data-variant="puppy"][data-one-row-dock]');
    const aria=document.querySelector('[data-puppy-landing] [data-home-public-aria]');
    const title=document.querySelector('[data-puppy-title]');
    const accent=title?.querySelector('[data-puppy-title-second]');
    if(!notice||!dock||!title||!accent)return null;
    const c=notice.querySelector('[data-cookie-panel]').getBoundingClientRect();
    const d=dock.querySelector('.mobile-dock-bar').getBoundingClientRect();
    return {notice:c.bottom,dock:d.top,ariaAbsent:!aria,
      fixed:getComputedStyle(notice).position==='fixed'&&getComputedStyle(dock).position==='fixed',
      visible:getComputedStyle(dock).visibility==='visible',title:getComputedStyle(title).color,accent:getComputedStyle(accent).color};
  });
  const first=await snapshot();
  if(!first||!first.visible||!first.fixed||!first.ariaAbsent||first.dock-first.notice<4||first.dock-first.notice>35||
    first.title!=='rgb(216, 121, 28)'||first.accent!=='rgb(184, 46, 127)')
    throw Error('Puppy dock, cookie and title first-visit contract '+width+' '+JSON.stringify(first));
  for(const y of [320,0]){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
    await page.waitForFunction(y=>Math.abs(scrollY-y)<3,y,{timeout:5000});
    const next=await snapshot();
    if(!next?.visible||!next.fixed||!next.ariaAbsent||Math.abs(next.notice-first.notice)>2||Math.abs(next.dock-first.dock)>2)
      throw Error('Puppy bottom stack moved or disappeared on scroll '+width+' '+JSON.stringify(next));
  }
}

async function assertSlimCookieFirstVisit(browser,engine) {
  for(const [route,reviewId] of [['/','recenzie'],['/en/dog-daycare-kosice/','reviews'],['/psia-skolka-kosice/',null],['/psia-skolka-pre-steniatka/',null],['/en/puppy-daycare-kosice/',null],['/cookies/',null],['/en/cookies/',null]]){
    const context=await browser.newContext({viewport:{width:320,height:844},isMobile:true,hasTouch:true});
    try{
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const page=await context.newPage();
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const notice=page.locator('[data-cookie-consent][role="dialog"]');
      await notice.waitFor({state:'visible'});
      for(const width of [320,360,390,430,1440]){
        await page.setViewportSize({width,height:width>=1024?900:844});
        await waitForFixtureFonts(notice,'h2, p, button, a');
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await assertCookieBrandSurface(page);
        if(!route.startsWith('/en/')){
          const continuity=await notice.evaluate(el=>{
            const copy=el.querySelector('#cookie-consent-title + p');
            if(!copy||copy.querySelector('br'))return null;
            const text=copy.textContent||'', tail=text.lastIndexOf('rozhoduješ\u00a0ty.');
            if(tail<0)return null;
            const positions=[];
            const walk=document.createTreeWalker(copy,NodeFilter.SHOW_TEXT);
            for(let node=walk.nextNode(),offset=0; node; node=walk.nextNode()){
              if(offset+node.length>tail) {
                const r=document.createRange(); r.setStart(node,Math.max(0,tail-offset));r.setEnd(node,node.length);
                positions.push(...[...r.getClientRects()].filter(rect=>rect.width>0).map(rect=>Math.round(rect.top)));
              }
              offset+=node.length;
            }
            const lines=Math.round(copy.getBoundingClientRect().height/parseFloat(getComputedStyle(copy).lineHeight));
            return {tailLines:new Set(positions).size,lines};
          });
          if(!continuity||continuity.tailLines!==1||(route==='/psia-skolka-kosice/'&&width===390&&continuity.lines!==2))
            throw Error('Slovak cookie copy does not flow or its last phrase wraps: '+route+' '+width+' '+JSON.stringify(continuity));
        }
        if(route==='/psia-skolka-kosice/'&&width<640){
          await assertPaidHeroSwap(page,width);
          await page.waitForFunction(()=>{const notice=document.querySelector('[data-cookie-paid-lead] [data-cookie-panel]'),guide=document.querySelector('.lead-brand-live [data-aria-guide]');if(!notice||!guide)return false;const p=notice.getBoundingClientRect(),g=guide.getBoundingClientRect();return g.height>0&&p.bottom<=g.top-8&&p.top>=0;},null,{timeout:5000});
        }
        if(route.includes('steniatka')||route.includes('puppy-daycare')){
          if(width===320||width===390)await assertPuppyFirstVisitStack(page,width);
        }
        if(width<640&&reviewId){
          const fold=await page.evaluate(reviewId=>{
            const panel=document.querySelector('[data-cookie-panel]').getBoundingClientRect();
            const selector='#top [data-home-mobile-rating] [data-hero-review-summary]';
            const element=document.querySelector(selector);
            const r=element?.getBoundingClientRect();
            return {panelTop:panel.top,content:r?.toJSON(),visible:!!r&&r.width>0&&r.top>=0&&r.bottom<=panel.top+1};
          },reviewId);
          if(!fold.visible)throw new Error('First-visit Hero content obscured '+route+' '+width+' '+JSON.stringify(fold));
          if(route==='/'){
            const testPage=await context.newPage();
            try{
              await testPage.setViewportSize({width,height:844});
              await testPage.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
              await testPage.locator('[data-cookie-panel]').waitFor({state:'visible'});
              const entry=testPage.locator('#top [data-home-hero-interest-cta]');await centerFixtureControl(entry);await entry.click();await testPage.waitForURL(/\/prihlaska-do-skolky\/$/);const application=testPage.locator('[data-application-form]'),action=application.getByRole('button',{name:'Pokračovať',exact:true});
              // The standalone route has its own new document and cookie/dock
              // measurement. Wait for its actual hydrated notice and fonts, not the
              // outgoing Home notice or an intermediate position during hydration.
              const destinationNotice=testPage.locator('[data-cookie-panel]');
              await testPage.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
              await destinationNotice.waitFor({state:'visible'});
              await waitForFixtureFonts(destinationNotice,'h2, p, button, a');
              await waitForFixtureFonts(testPage.locator('[data-application-form]'),'button, input, label');
              await testPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
              if(!await application.locator('[data-application-expanded-fields]').isVisible()||await application.locator('[name=meno]').isVisible())throw Error('First-visit application must start visibly expanded even before consent');
              await centerFixtureControl(action);
              const reach=await action.evaluate(el=>{
                const r=el.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2),cookie=document.querySelector('[data-cookie-panel]').getBoundingClientRect();
                return {ready:r.height>=44&&el.contains(hit)&&r.bottom<=cookie.top+1,button:r.toJSON(),cookie:cookie.toJSON(),hit:hit?.outerHTML?.slice(0,180)};
              });
              if(!reach.ready)throw new Error('First-visit Hero form cannot be reached with visible consent notice '+width+' '+JSON.stringify(reach));
              await activateFixtureControl(action);
              await testPage.locator('[data-application-expanded-fields]').waitFor({state:'visible'});
              if(await application.getAttribute('data-application-step')!=='1'||await application.locator('[name=meno]').isVisible())throw Error('Incomplete application must not advance before consent');
              if(!await destinationNotice.isVisible()||await testPage.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null))throw Error('First-visit application cannot require or create consent');
            }finally{await testPage.close();}
          }
        }
      }
      await page.setViewportSize({width:390,height:844});
      if(route==='/psia-skolka-pre-steniatka/'||route==='/en/puppy-daycare-kosice/'){
        await assertPuppyHasNoFloatingAria(page);
      }
      if(route==='/psia-skolka-kosice/'){
        const head=page.locator('[data-aria-lead-chat] [data-aria-chat-trigger] > img');
        const appearance=await head.evaluate(el=>({filter:getComputedStyle(el).filter, size:el.getBoundingClientRect().width, src:el.currentSrc}));
        const expectedSize=74;
        if(!appearance.filter.includes('0px 5px 8px')||!appearance.filter.includes('brightness(0.96)')||Math.abs(appearance.size-expectedSize)>0.5||!appearance.src.includes('aria-fluffy-head-'))
          throw new Error('Public Aria portrait or contour shadow changed unexpectedly '+JSON.stringify(appearance));
      }
      if(route==='/'||route==='/psia-skolka-kosice/'||route==='/en/cookies/'){
        await activateFixtureControl(notice.locator('[data-cookie-notice-close]'));
        await notice.waitFor({state:'hidden'});
        if(await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null))throw new Error('Dismissing the cookie notice wrote consent '+route);
        if(route==='/psia-skolka-kosice/'){
          for(const [width,height] of [[320,740],[390,844]]){
            await page.setViewportSize({width,height});
            await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
            await assertPaidHeroSwap(page,width);
            const aria=page.locator('.lead-brand-live [data-public-aria-open]');
            await aria.waitFor({state:'visible'});
            await page.waitForFunction(()=>{
              const a=document.querySelector('.lead-brand-live [data-public-aria-open]');
              if(!a||scrollY>3)return false;
              const r=a.getBoundingClientRect();
              return r.height>=44&&r.top>=0&&r.bottom<=innerHeight+1&&a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            });
            await openPaidHeroEnquiry(page);
            const control=page.locator('#aria-hero-form [data-lead-step-form]').getByRole('button',{name:'Pokračovať',exact:true});
            await centerFixtureControl(control);
            const reachable=await control.evaluate(el=>{const r=el.getBoundingClientRect();return r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
            if(!reachable)throw Error('Paid Hero Continue is unreachable on scroll '+width);
          }
        }
        await page.reload({waitUntil:'domcontentloaded'});
        await notice.waitFor({state:'visible'});
        if(await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null))throw new Error('Dismissing the cookie notice persisted a choice '+route);
      }
      const gear=notice.locator('[data-cookie-settings-trigger]');
      await gear.press('Enter');
      await notice.getByRole('switch').first().waitFor({state:'visible'});
      const english=route.startsWith('/en/');
      const policy=notice.getByRole('link',{name:english?'Cookie policy':'Pravidlá používania cookies',exact:true});
      const policyPath=english?'/en/cookies':'/cookies';
      if(!await notice.getByRole('heading',{name:english?'Customize':'Prispôsobiť',exact:true}).isVisible())throw new Error('Cookie preference controls lack a heading '+route);
      if(await policy.getAttribute('href')!==policyPath||!await policy.isVisible())throw new Error('Cookie policy unavailable from settings '+route);
      const close=notice.getByRole('button',{name:english?'Close cookie settings':'Zavrieť nastavenia cookies',exact:true});
      if(!await close.evaluate(el=>document.activeElement===el))throw new Error('Cookie settings did not receive focus '+route);
      if(route==='/cookies/'){
        const save=notice.locator('[data-cookie-action="customize"]');
        await close.press('Shift+Tab');
        if(!await save.evaluate(el=>document.activeElement===el))throw new Error('Cookie settings allowed reverse Tab to escape');
        await save.press('Tab');
        if(!await close.evaluate(el=>document.activeElement===el))throw new Error('Cookie settings allowed forward Tab to escape');
      }
      const functional=notice.getByRole('switch').nth(1);
      // Exercise the real touch target in a stable first-visit context.
      await activateFixtureControl(functional);
      if(await functional.getAttribute('aria-checked')!=='true')throw Error('Functional cookie preference did not toggle '+route);
      if(route.startsWith('/en/'))await activateFixtureControl(close);
      else await close.press('Escape');
      await gear.waitFor({state:'visible'});
      if(await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null)||!await gear.evaluate(el=>document.activeElement===el))throw new Error('Closing cookie settings did not restore the no-consent notice '+route);
      await gear.press('Enter');
      await notice.getByRole('switch').first().waitFor({state:'visible'});
      const choices=await notice.getByRole('switch').evaluateAll(nodes=>nodes.map(el=>[el.getAttribute('aria-checked'),el.disabled]));
      if(JSON.stringify(choices)!==JSON.stringify([['true',true],['false',false],['false',false],['false',false]])||await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null))throw new Error('Opening first-visit settings grants consent '+route);
      // The settings panel was reopened with Enter. Complete that keyboard
      // path with the focused CTA; touch controls are verified above and
      // necessary-only is exercised by native viewport input in the fresh journey.
      const necessary=notice.locator('[data-cookie-action="necessary"]');
      await necessary.press('Enter',{timeout:5000});
      await notice.waitFor({state:'hidden',timeout:10000}).catch(async error=>{
        throw Error('Necessary-only setting did not close the hydrated dialog '+route+' '+String(error));
      });
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo-cookies')));
      if(!saved?.necessary||saved.functional||saved.analytics||saved.marketing)throw new Error('Necessary-only choice changed '+route);
      if (['/psia-skolka-pre-steniatka/','/en/puppy-daycare-kosice/'].includes(route)) {
        await assertPuppyHasNoFloatingAria(page);
        await page.setViewportSize({width:1440,height:900});
        await assertSidebarHeadingType(page);
      }
      console.log('PASS '+engine+' slim first-visit notice '+route+' 320/360/390/430/1440');
    }finally{await context.close();}
    if(route==='/'||route==='/en/dog-daycare-kosice/'){
      // CI WebKit repeatedly lost the original page when resuming native
      // touch input after closing the policy tab. Verify the real popup in a
      // sibling first-visit context instead of returning to its parent page.
      const policyContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      try{
        await policyContext.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
        const source=await policyContext.newPage();
        await source.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
        const notice=source.locator('[data-cookie-consent][role="dialog"]');
        await notice.locator('[data-cookie-settings-trigger]').press('Enter');
        const english=route.startsWith('/en/');
        const policy=notice.getByRole('link',{name:english?'Cookie policy':'Pravidlá používania cookies',exact:true});
        const policyPath=english?'/en/cookies':'/cookies';
        const [policyPage]=await Promise.all([policyContext.waitForEvent('page'),policy.click()]);
        await policyPage.waitForURL(u=>u.pathname.replace(/\/$/,'')===policyPath);
        const heading=policyPage.getByRole('heading',{level:1});
        await heading.waitFor({state:'visible'});
        if(!/cookies|cookie policy/i.test(await heading.textContent()))throw new Error('Cookie policy popup missing '+route);
        await assertCookieBrandSurface(policyPage);
        console.log('PASS '+engine+' separate first-visit policy popup '+route);
      }finally{await policyContext.close();}
    }
  }
}

// Check immediate first-visit HOME navigation and its fixed position through scrolling
// independently of the old HOME fixtures and without saving cookie consent.
async function assertStableHomeCookie(browser,engine) {
  for(const route of ['/','/en/dog-daycare-kosice/']){
    const wantsInitialDesktopDock=true;
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    try{
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const page=await context.newPage();
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      await page.locator('[data-cookie-home]').waitFor({state:'visible'});
      await page.locator('[data-desktop-home-dock][data-hydrated="true"]').waitFor({state:'attached'});
      await page.evaluate(()=>document.fonts.ready);
      for(const [width,height] of [[1024,768],[1440,900],[1920,950],[390,844]]){
        await page.setViewportSize({width,height});
        const desktop=width>=1024, pinned=wantsInitialDesktopDock&&desktop, sidebar=desktop;
        const settle=async y=>{
          await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
          await waitForFixtureSample(
            ()=>page.evaluate(target=>Math.abs(scrollY-target)<3,y),
            5000,`HOME cookie scroll did not settle: ${route} ${width}px, y=${y}`,
          );
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        };
        const sample=()=>page.evaluate(sidebar=>{
          const panel=document.querySelector('[data-cookie-panel]'),notice=document.querySelector('[data-cookie-home]'),dock=document.querySelector(sidebar?'[data-home-sidebar]':'[data-desktop-home-dock]'),bar=sidebar?dock:dock.querySelector('.mobile-dock-bar');
          const p=panel.getBoundingClientRect(),d=bar.getBoundingClientRect(),s=dock.getBoundingClientRect();
          const links=[...bar.querySelectorAll(sidebar?'[data-sidebar-visit],.chv-sidebar-phone,[data-language-switch]>a':'.mobile-dock-item')].filter(el=>el.getClientRects().length);
          const dockVisible=getComputedStyle(dock).visibility==='visible';
          const dockHits=links.length>0&&links.every(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
          return {dockVisible,dockHits,dockInView:d.top>=0&&d.bottom<=innerHeight+1&&d.left>=0&&d.right<=innerWidth+1,top:p.top,bottom:p.bottom,height:p.height,clearance:innerHeight-p.bottom,dockTop:d.top,dockBottom:d.bottom,overlap:sidebar?p.left<d.right+4:p.bottom>d.top-4,slot:s.top,slotHeight:s.height,
            fixed:getComputedStyle(notice).position==='fixed',floating:getComputedStyle(bar).position==='fixed'||getComputedStyle(dock).position==='fixed',
            overflow:panel.scrollHeight>panel.clientHeight+1||panel.scrollWidth>panel.clientWidth+1,visible:getComputedStyle(notice).visibility==='visible',
            hits:[...panel.querySelectorAll('[data-cookie-action]')].every(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})};
        },sidebar);
        await settle(0);
        const first=await sample();
        if(pinned&&(!first.floating||!first.dockInView||!first.dockHits||first.overlap))
          throw Error('HOME first-visit dock must already be visible, clickable and separate from the notice '+width+' '+JSON.stringify(first));
        for(const y of [70,480,980,70,0]){
          await settle(y);
          const next=await sample();
          if(!next.fixed||!next.visible||next.overflow||!next.hits||Math.abs(next.top-first.top)>2||Math.abs(next.bottom-first.bottom)>2||Math.abs(next.height-first.height)>2||
            (desktop&&(Math.abs(next.slot-first.slot)>2||Math.abs(next.slotHeight-first.slotHeight)>2||!next.floating||Math.abs(next.dockBottom-first.dockBottom)>2))||
            (desktop&&next.dockVisible&&next.floating&&next.overlap)||(!desktop&&(next.dockVisible||next.dockHits))||(pinned&&(!next.dockInView||!next.dockHits)))
            throw Error('HOME cookie jumps or overlaps dock '+route+' '+width+' scroll='+y+' '+JSON.stringify({first,next}));
        }
        await assertCookieBrandSurface(page);
        console.log('PASS '+engine+' stable HOME cookie '+route+' '+width+'x'+height);
      }
      await page.locator('[data-cookie-notice-close]').click();
      await page.locator('[data-one-row-dock]').waitFor({state:'visible'});
      if(await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null))throw Error('Using the close control must not grant consent '+route);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('[data-cookie-home]').waitFor({state:'visible'});
      if(wantsInitialDesktopDock){
        await page.setViewportSize({width:1440,height:900});
        await page.getByRole('button',{name:route==='/'?'Len nevyhnutné':'Necessary only',exact:true}).click();
        await page.locator('[data-cookie-home]').waitFor({state:'hidden'});
        const assertDockOnArrival=async()=>{
          await page.locator('[data-desktop-home-dock][data-hydrated="true"]').waitFor({state:'attached'});
          await page.waitForFunction(()=>{
            const n=document.querySelector('[data-home-sidebar]');
            const bar=n,link=bar?.querySelector('a[href$="#cennik"],a[href$="#pricing"]');
            if(!bar||!link||scrollY>2||document.querySelector('[data-cookie-home]'))return false;
            const r=bar.getBoundingClientRect(), l=link.getBoundingClientRect();
            const hit=document.elementFromPoint(l.x+l.width/2,l.y+l.height/2);
            return getComputedStyle(n).position==='fixed'&&r.top>=0&&(r.left===0&&Math.abs(r.bottom-innerHeight)<2)&&link.contains(hit);
          },null,{timeout:5000});
        };
        await assertDockOnArrival();
        await page.reload({waitUntil:'domcontentloaded'});
        await assertDockOnArrival();
        console.log('PASS '+engine+' localized HOME dock before scroll with stored consent '+route);
      }
    }finally{await context.close();}
  }
}

async function assertCookieChoices(page) {
  const dialog=page.locator('[data-cookie-consent][role="dialog"]');
  const open=async()=>{await page.evaluate(()=>window.dispatchEvent(new Event('chvostikovo-open-cookie-settings')));await dialog.waitFor({state:'visible'});};
  const assertChoices=async expected=>{
    const state=await dialog.getByRole('switch').evaluateAll(es=>es.map(e=>({checked:e.getAttribute('aria-checked')==='true',disabled:e.disabled})));
    if(state.length!==4||!state[0].checked||!state[0].disabled||state.slice(1).some((s,i)=>s.disabled||s.checked!==expected[i]))throw new Error('Cookie choices changed: '+JSON.stringify(state));
  };
  await open();await assertChoices([false,false,false]);
  await activateFixtureControl(dialog.getByRole('switch',{name:'Funkčné',exact:true}));
  await activateFixtureControl(dialog.locator('[data-cookie-action="customize"]'));
  await dialog.waitFor({state:'hidden'});
  await open();await assertChoices([true,false,false]);
  await activateFixtureControl(dialog.locator('[data-cookie-action="accept"]'));
  await dialog.waitFor({state:'hidden'});
  await open();await assertChoices([true,true,true]);
  await activateFixtureControl(dialog.locator('[data-cookie-action="necessary"]'));
  await dialog.waitFor({state:'hidden'});
  await open();await assertChoices([false,false,false]);
  await activateFixtureControl(dialog.locator('[data-cookie-action="necessary"]'));
  await dialog.waitFor({state:'hidden'});
}

// Campaign content-flow contract: preserve the shared cookie/funnel/widget checks,
// replace only the superseded section-order and hidden-form assertions below.
// Reuse the TEST chat on paid LEAD; verify only the new route wiring with isolated transports.
// The same paid review and form nodes retain their initial order at every viewport.
function campaignSectionIds(elements){
  return elements.map(el=>el.intro?'co-je-psia-skolka':el.review?'recenzie':el.id);
}
async function openPaidHeroEnquiry(page) {
  const panel=page.locator('#aria-hero-form');
  const cta=page.locator('[data-paid-hero-form-jump]');
  if(await page.locator('[data-lead-hero-action]').evaluate(el=>el.children.length!==1||el.textContent.trim()!=='Dohodnite si úvodnú návštevu'))
    throw Error('Paid hero must contain only the original CTA, no note underneath it');
  if(await cta.getAttribute('href')!=='#aria-hero-form')throw Error('Missing native jump to the only Monty form');
  // The earlier synthetic submission is intentionally retained in the long
  // journey: a sent receipt replaces the edit form, but remains the same
  // single mounted surface when the visitor opens the Hero shortcut again.
  const surface=panel.locator('[data-lead-step-form], [data-lead-step-success]');
  if(await surface.count()!==1)throw Error('Paid Hero requires exactly one existing form or submitted receipt');
  const mounted=await surface.elementHandle();
  await activateFixtureControl(cta);
  await panel.waitFor({state:'visible'});
  await page.waitForFunction(node=>{const form=document.querySelector('[data-paid-hero-relocated]'), hero=document.querySelector('[data-paid-intro-hero]');return location.hash==='#aria-hero-form'&&document.activeElement?.id==='aria-hero-form'&&form===hero?.nextElementSibling&&form.contains(document.activeElement)&&form.contains(node)&&document.querySelectorAll('main [data-lead-step-form], main [data-lead-step-success]').length===1&&hero.querySelector('[data-paid-hero-form-jump]')?.getAttribute('aria-expanded')==='true';},mounted);
}
async function assertPaidHeroSwap(page,width){
  await page.waitForFunction(w=>innerWidth===w&&!!document.querySelector('.lead-brand-live [data-paid-hero-reviews] > #recenzie'),width);
  const state=await page.evaluate(()=>{
    const reviews=document.getElementById('recenzie'),form=document.getElementById('aria-hero-form');
    const hero=document.querySelector('section.hero-safe-top'),guide=document.querySelector('.lead-brand-live [data-aria-guide]');
    const pricing=document.getElementById('lead-pricing'), lower=document.getElementById('recenzie-dalsie');
    const follows=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
    const cards=[...reviews.querySelectorAll('[data-review-pair="0"] > figure')];
    const pictures=document.querySelector('[data-lead-hero-photos]'),intro=document.querySelector('[data-daycare-intro-in-hero]'),reviewBlock=reviews.parentElement;
    const [first,second]=cards.map(e=>e.getBoundingClientRect());
    return {
      single:document.querySelectorAll('#recenzie').length===1&&document.querySelectorAll('#aria-hero-form').length===1&&document.querySelectorAll('#aria-first-visit-form').length===1&&form.querySelectorAll('[data-lead-step-form]').length===1,
      lower:pricing.nextElementSibling===lower&&pricing.previousElementSibling===reviewBlock&&lower.nextElementSibling?.id==='lead-first-visit',
      deck:cards.map(c=>c.querySelector('figcaption')?.textContent.trim()).join('|')==='Danka & Kevin|Daniel & Teo',
      stableOrder:hero.contains(intro)&&!hero.contains(form)&&follows(pictures,intro)&&second?.top>=first?.bottom-1&&reviewBlock.nextElementSibling===pricing&&
        (form.closest('[data-paid-single-visit]').hasAttribute('data-paid-hero-relocated')?hero.nextElementSibling===form.closest('[data-paid-single-visit]')&&hero.nextElementSibling.nextElementSibling===reviewBlock&&lower.nextElementSibling?.nextElementSibling?.id==='aria-caretakers':follows(reviews,form)&&lower.nextElementSibling?.nextElementSibling===form.closest('[data-paid-single-visit]')&&hero.nextElementSibling===reviewBlock),
      launcher:!!guide&&!hero.contains(guide)&&!document.querySelector('[data-paid-aria-slot]')&&getComputedStyle(guide).position==='fixed',
    };
  });
  if(Object.values(state).some(value=>!value))throw Error('Paid Hero order, controls, or restored independent launcher '+width+': '+JSON.stringify(state));
}
async function assertHeroAriaEntry(page) {
  if(await page.locator('[data-aria-lead-hero-cta]').count())throw new Error('Removed paid Hero CTA must not exist');
  if(await page.locator('#aria-hero-form [data-lead-step-form]').count()!==1)throw new Error('Paid Hero inline enquiry must remain');
  if(await page.locator('[data-aria-chat]').isVisible())throw new Error('Unexpected chat opening before explicit action');
  await resetPaidHeroViewport(page);
}

// A form jump can schedule smooth scroll over multiple animation frames.
// Settle it before geometry is sampled at a different viewport or storage mode.
async function resetPaidHeroViewport(page){
  await page.evaluate(async ()=>{
    const root=document.documentElement;
    const value=root.style.getPropertyValue('scroll-behavior'),priority=root.style.getPropertyPriority('scroll-behavior');
    root.style.setProperty('scroll-behavior','auto','important');
    try {
      const start=performance.now();let stable=0;
      await new Promise((resolve,reject)=>{
        const reset=now=>{
          window.scrollTo({top:0,behavior:'instant'});
          stable=window.scrollY<5?stable+1:0;
          if(stable>=3){resolve();return;}
          if(now-start>3000){reject(new Error('Fixture reset failed: '+window.scrollY));return;}
          requestAnimationFrame(reset);
        };
        requestAnimationFrame(reset);
      });
    } finally {
      if(value)root.style.setProperty('scroll-behavior',value,priority);
      else root.style.removeProperty('scroll-behavior');
    }
  });
  await page.waitForFunction(()=>scrollY<5,null,{timeout:5000});
}
async function assertPaidAriaAdEntry(page, freshConsent=false) {
  const url=new URL('/psia-skolka-kosice/?aria=open&utm_source=fixture&utm_campaign=aria&utm_content=aria_visual',base);
  if(freshConsent)url.searchParams.set('fixture_fresh','1');
  const viewport=page.viewportSize();
  if(freshConsent&&viewport)await page.setViewportSize({...viewport,width:320});
  try {
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    const chat=page.locator('[data-aria-chat]');
    const cookies=page.locator('[data-cookie-consent][role="dialog"]');
    await chat.waitFor({state:'visible',timeout:8000});
    if(!await page.evaluate(search=>location.search===search,url.search))throw new Error('Aria ad entry lost attribution query');
    if(freshConsent){
      await chat.locator('[data-cookie-chat-overlay]').waitFor({state:'visible'});
      for(const width of [320,360,390,430]){
        if(viewport)await page.setViewportSize({...viewport,width});
        const geometry=await cookies.evaluate(el=>{
          const p=el.querySelector('[data-cookie-panel]'),r=p.getBoundingClientRect(),c=el.closest('[data-aria-chat]').getBoundingClientRect(),intro=el.closest('[data-aria-chat]').querySelector('[id$="-intro"]').getBoundingClientRect();
          const buttons=[...el.querySelectorAll('[data-cookie-action]')];
          return {inside:r.left>=c.left&&r.right<=c.right&&r.top>=intro.bottom-1&&r.bottom<=c.bottom,compact:r.height<=245,wide:r.width>=c.width-22,overflow:p.scrollWidth>p.clientWidth+1,targets:buttons.every(b=>{const a=b.getBoundingClientRect();return a.height>=44&&b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2));})};
        });
        if(!geometry.inside||!geometry.compact||!geometry.wide||geometry.overflow||!geometry.targets)throw Error('Direct Aria cookie overlay '+width+' '+JSON.stringify(geometry));
      }
      await assertCookieBrandSurface(page);
      const state=await page.evaluate(()=>({consent:localStorage.getItem('chvostikovo-cookies'),pixel:typeof window.fbq!=='undefined'}));
      if(state.consent!==null||state.pixel)throw new Error('Functional Aria chat must not grant consent or initialize Meta Pixel');
    }
    if(freshConsent){
      await activateFixtureControl(cookies.locator('[data-cookie-settings-trigger]'));
      const nestedMarketing=chat.locator('[data-cookie-chat-overlay]').getByRole('switch',{name:'Marketingové',exact:true});
      await nestedMarketing.waitFor({state:'visible'});
      await cookies.getByRole('button',{name:'Zavrieť nastavenia cookies',exact:true}).press('Escape');
      await cookies.locator('[data-cookie-settings-trigger]').waitFor({state:'visible'});
      if(!await chat.isVisible()||await page.evaluate(()=>localStorage.getItem('chvostikovo-cookies')!==null))throw Error('Escaping nested cookie settings affected Aria or consent');
      await activateFixtureControl(cookies.locator('[data-cookie-settings-trigger]'));
      await nestedMarketing.waitFor({state:'visible'});
      await activateFixtureControl(cookies.locator('[data-cookie-action="necessary"]'));
      await cookies.waitFor({state:'hidden'});
      if(!await chat.isVisible())throw Error('Saving cookie choice must not close Aria');
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo-cookies')));
      if(saved.marketing||saved.analytics||saved.functional)throw Error('Necessary-only choice granted optional consent');
      if(await page.locator('[data-cookie-consent][role="status"]').count())throw new Error('Cookie save must not show a confirmation toast');
    }
    await chat.getByRole('button',{name:'Close',exact:true}).click();
    await chat.waitFor({state:'hidden'});
    await page.evaluate(()=>window.dispatchEvent(new Event('chvostikovo-consent-changed')));
    await page.waitForTimeout(250);
    if(await chat.isVisible())throw new Error('Closed ad chat must not reopen on repeated consent event');
  } finally {
    if(freshConsent&&viewport)await page.setViewportSize(viewport);
  }
}
async function assertAriaPlainPhone(form, language='sk') {
  const number = "+421 951 069 395";
  const link = form.getByRole('link', {name:number, exact:true});
  if (!await link.isVisible() || await link.getAttribute('href') !== 'tel:+421951069395') throw Error('Aria fallback must only link the canonical phone number');
  const contract = await link.evaluate(el => {
    const css = getComputedStyle(el);
    return {text: el.parentElement.textContent.trim().replace(/\s+/g,' '), border: css.borderTopWidth, background: css.backgroundColor};
  });
  const expected = language === 'en' ? 'Or call: ' : 'Alebo zavolaj: ';
  if (contract.text !== expected + number || contract.border !== '0px' || contract.background !== 'rgba(0, 0, 0, 0)')
    throw Error('Aria fallback must be plain text with a clickable number: '+JSON.stringify(contract));
}

async function assertAriaCompactBadge(launcher,visible){
  const badge=launcher.locator('[data-aria-chat-badge]');
  await badge.waitFor({state:visible?'visible':'hidden'});
  if(!visible)return;
  // The dialog content can unmount before the overlay's visual exit finishes.
  // Wait for the real tap target, not for an arbitrary animation delay.
  await launcher.page().waitForFunction(el=>{
    const rect=el.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return Boolean(hit)&&el.closest('button').contains(hit);
  },await badge.elementHandle(),{timeout:5000});
  const state=await badge.evaluate(el=>{
    const rect=el.getBoundingClientRect(),button=el.closest('button');
    const head=button.querySelector('img').getBoundingClientRect(),ink=getComputedStyle(el,'::before');
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return rect.width>=44&&rect.height>=44&&rect.right<=innerWidth&&Math.abs(rect.left-(head.right-13))<=2&&ink.insetInlineStart==='8px'&&getComputedStyle(el.querySelector('svg')).width==='16px'&&
      ink.backgroundColor==='rgb(118, 54, 84)'&&getComputedStyle(el.querySelector('svg path')).fill==='rgb(255, 255, 255)'&&
      Boolean(hit)&&button.contains(hit)&&button.getAttribute('aria-haspopup')==='dialog';
  });
  if(!state)throw Error('Compact Aria badge must be a tappable white chat glyph in a plum circle');
}

async function assertPublicMobileAria(chat,surface,expanded=false){
  const g=await chat.evaluate((el,{surface,expanded})=>{
    const rect=el.getBoundingClientRect(),closeControl=el.querySelector('[data-site-dialog-close]'),close=closeControl.getBoundingClientRect();
    const ink=getComputedStyle(closeControl);
    const dock=surface==='home'?document.querySelector('[data-home-dock]').getBoundingClientRect():null;
    const history=el.querySelector('[data-aria-chat-history]');
    return {modal:el.getAttribute('aria-modal')==='true'&&document.body.hasAttribute('data-scroll-locked'),
      sheet:rect.left>=13&&rect.right<=innerWidth-13&&rect.top>=10&&rect.bottom<=innerHeight-12&&
        rect.height<=innerHeight*(expanded?.86:.75)+1&&rect.height>Math.min(220,innerHeight*.5),
      size:el.hasAttribute('data-aria-public-expanded')===expanded&&(expanded?rect.height>innerHeight*.745:true),
      dock:!dock||rect.bottom<=dock.top+1,
      center:surface!=='campaign'||Math.abs((rect.top+rect.bottom)/2-innerHeight/2)<=15,
      close:close.width>=44&&close.height>=44&&close.top>=rect.top&&close.right<=rect.right&&
        ink.backgroundColor==='rgba(0, 0, 0, 0)'&&ink.borderTopWidth==='0px'&&ink.boxShadow==='none',
      history:history.clientHeight>0&&getComputedStyle(history).overflowY==='auto'};
  },{surface,expanded});
  if(Object.values(g).some(ok=>!ok))throw Error('Inset mobile Aria must remain a usable scrollable modal '+surface+' '+JSON.stringify(g));
}

async function assertCompactPublicAria(page,chat,surface) {
  await chat.locator('[data-aria-chat-header]').waitFor({state:'visible'});
  await page.waitForFunction(surface=>document.querySelector('[data-aria-chat]')?.getAttribute('data-aria-compact-window')===surface,surface);
  const geometries=await chat.evaluate((el,surface)=>{
    const point=el.getBoundingClientRect(), main=document.querySelector('main');
    const launcher=document.querySelector(surface==='home'?'[data-home-aria] .home-aria-head':'[data-aria-chat-trigger]');
    const anchor=launcher.getBoundingClientRect();
    const outside=document.elementFromPoint(innerWidth-40,Math.floor(innerHeight/2));
    return {shape:point.width===390&&point.height<=500&&point.height>=350&&Math.abs(point.left-anchor.left)<=12&&point.bottom<=anchor.top+14,
      unlocked: !document.body.hasAttribute('data-scroll-locked')&&!main.closest('[aria-hidden="true"]')&&!el.contains(outside)&&el.getAttribute('aria-modal')==='false',
      title:getComputedStyle(el.querySelector('[data-aria-chat-header]')).backgroundColor,
      launcherHidden:getComputedStyle(launcher).visibility==='hidden'&&
        getComputedStyle(document.querySelector(surface==='home'?'[data-home-public-aria] .home-aria-prompt':'[data-public-aria-launcher]')).visibility==='hidden',
      intro:(()=>{const bubble=el.querySelector('[data-aria-public-intro]'),css=getComputedStyle(bubble),tip=getComputedStyle(bubble,'::after');return {
        surface:bubble?.dataset.ariaPublicIntro,color:css.color,background:css.backgroundColor,radius:css.borderTopLeftRadius,
        padding:css.paddingInlineStart,tail:tip.left,tailHeight:tip.height
      }})(),
      focus:el.contains(document.activeElement)};
  },surface);
  if(!geometries.shape||!geometries.unlocked||!geometries.focus||!geometries.launcherHidden||geometries.title!=='rgb(118, 54, 84)'||
     JSON.stringify(geometries.intro)!==JSON.stringify({surface,color:'rgb(255, 255, 255)',background:'rgb(118, 54, 84)',radius:'16px',padding:'18px',tail:'-4px',tailHeight:'12px'}))
    throw Error('Compact public Aria nonmodal layout '+surface+' '+JSON.stringify(geometries));
  const before=await page.evaluate(()=>scrollY);
  await page.mouse.move(page.viewportSize().width-40,Math.floor(page.viewportSize().height/2));
  await page.mouse.wheel(0,200);
  await page.waitForFunction(y=>scrollY>y+35,before);
  if(!await chat.isVisible())throw Error('Desktop Aria closed while reading the page');
  await chat.getByRole('button',{name:'Close',exact:true}).focus();
  await page.keyboard.press('Tab');
  await page.waitForFunction(()=>!document.querySelector('[data-aria-chat]')?.contains(document.activeElement));
  if(!await chat.isVisible())throw Error('Leaving desktop Aria by keyboard dismissed the chat');
  await chat.getByRole('button',{name:'Close',exact:true}).focus();
}
async function assertCompactCampaignAria(source) {
  // Resizing an emulated phone does not create a desktop input device:
  // Mobile WebKit cannot emit a mouse wheel event at any viewport width.
  const context=await source.context().browser().newContext({viewport:{width:1280,height:844}});
  try {
    await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
    await context.route('**/*',route=>{
      const req=route.request();
      return new URL(req.url()).origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
    });
    const page=await context.newPage();
    const response=await page.goto(new URL('/psia-skolka-kosice/',base).href,{waitUntil:'domcontentloaded'});
    if(response?.status()!==200)throw Error('Desktop campaign HTTP '+response?.status());
    const trigger=page.locator('[data-aria-chat-trigger]');
    const welcome=page.locator('[data-public-aria-open]');
    const serverHtml=await response.text();
    // A cold render may be visible before the component is interactive. The
    // real control is disabled on the server; a single native click then
    // auto-waits for its enabled state. Never retry a dropped click.
    if(!/data-public-aria-ready="false"/.test(serverHtml)||
      !/<button\b(?=[^>]*\bdata-public-aria-open\b)(?=[^>]*\bdisabled(?:=|[\s>]))[^>]*>/.test(serverHtml)||
      !/<button\b(?=[^>]*\bdata-aria-chat-trigger\b)(?=[^>]*\bdisabled(?:=|[\s>]))[^>]*>/.test(serverHtml))
      throw Error('Campaign Aria must not expose an active control before hydration');
    await welcome.click();
    const chat=page.locator('[data-aria-chat]');
    await assertCompactPublicAria(page,chat,'campaign');
    await page.keyboard.press('Escape');
    await chat.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.matches('[data-aria-chat-trigger]'));
    if(!await trigger.isVisible()||!await welcome.isVisible())throw Error('Campaign head and welcome must both restore after closing');
  } finally { await context.close(); }
}
async function assertPaidAriaChat(page, {visualOnly=false}={}) {
  const posted=[];
  let failNext=false;
  const handler=async route=>{
    const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
    if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers});return;}
    const data=route.request().postDataJSON();
    if(data.cta_source)posted.push(data);
    if(failNext && data.cta_source){failNext=false;await route.fulfill({status:500,contentType:'application/json',headers,body:'{"ok":false}'});return;}
    await route.fulfill({status:200,contentType:'application/json',headers,body:data.cta_source==='lead_landing_aria_chat_interest'?JSON.stringify({ok:true,submission_id:71,phone_edit_token:'synthetic-aria-edit',details_edit_token:'synthetic-aria-details'}):'{"ok":true}'});
  };
  if(!visualOnly)await page.route('**/functions/v1/web-form-submit',handler);
  try {
    const marketingAllowed=!visualOnly && await page.evaluate(()=>{
      let consent=null,storageAvailable=false;
      try { consent=localStorage.getItem('chvostikovo-cookies');storageAvailable=true; } catch { /* Preserve the blocked-storage scenario. */ }
      window.__ariaMetaAudit={consent,storageAvailable,fbq:window.fbq,calls:[]};
      window.fbq=(...args)=>window.__ariaMetaAudit.calls.push(args);
      if(storageAvailable){
        localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:true}));
        window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed'));
      }
      return storageAvailable;
    });
    await assertHeroAriaEntry(page);
    if(!visualOnly){
      const audit=await page.evaluate(()=>window.__ariaMetaAudit.calls);
      const hero=audit.filter(call=>call[0]==='trackCustom'&&call[1]==='HeroLearnMore'&&call[2]?.source==='lead_landing_hero_aria_cta');
      if(hero.length!==0||audit.some(call=>call[0]==='track'&&call[1]==='Lead'))throw new Error('Removed Hero CTA must not emit a custom event or Meta Lead');
      if(posted.length)throw new Error('Opening chat must not submit a form');
    }
    const trigger=page.locator('[data-aria-lead-chat] [data-aria-chat-trigger]');
    const launcher=page.locator('[data-aria-lead-chat] [data-public-aria-open]');
    // Use the same settled native touch/mouse fixture as the Hero entry.
    await activateFixtureControl(launcher);
    const chat=page.locator('[data-aria-chat]');
    await chat.waitFor({state:'visible',timeout:1500});
    await assertPublicMobileAria(chat,'campaign');
    const offered=chat.locator('[data-aria-chat-question]');
    await offered.first().waitFor({state:'visible'});
    if(await offered.first().getAttribute('data-aria-chat-question')!=='pricing' || await offered.first().textContent()!=='Koľko stojí deň v škôlke?')
      throw Error('Pricing must be the first guided question inside the chat');
    await offered.first().click();
    await assertPublicMobileAria(chat,'campaign',true);
    const typing=chat.locator('[data-aria-typing="true"]');
    await typing.locator('[data-aria-composing]').waitFor({state:'visible',timeout:2500});
    if(!await typing.locator('.aria-composing-dot').first().evaluate(el=>el.getAnimations().some(a=>a.playState==='running')))throw new Error('Paid composing dots are static');
    if(await typing.locator('.aria-composing-dot').evaluateAll(es=>new Set(es.map(e=>getComputedStyle(e).animationDelay)).size)!==3)throw new Error('Paid composing dots must animate in sequence');
    await page.waitForFunction(()=>{const t=document.querySelector('[data-aria-typing="true"]');return (t?.querySelector('[aria-hidden="true"]')?.textContent?.length||0)>12;},null,{timeout:5000});
    if(await chat.locator('[data-aria-chat-questions]').count())throw new Error('Paid FAQ exposed while typing');
    const surface=await chat.evaluate(el=>({background:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).getPropertyValue('backdrop-filter')||getComputedStyle(el).getPropertyValue('-webkit-backdrop-filter')}));
    if(surface.background!=='rgba(255, 255, 255, 0.82)'||!surface.blur.includes('blur'))throw new Error('Paid chat must retain its lighter frosted surface');
    if(!await chat.locator('[data-aria-chat-status]').getByText('Labky na klávesnici').count())throw new Error('Paid chat presence label missing');
    if(await trigger.evaluate(el=>getComputedStyle(el).backgroundColor)!=='rgba(0, 0, 0, 0)')throw new Error('Expanded portrait inherited a colored navigation background');
    await chat.locator('[data-aria-chat-turn="person"]').getByText('Koľko stojí deň v škôlke?',{exact:true}).waitFor({state:'visible'});
    const refined=await chat.evaluate(el=>{
      const history=el.querySelector('[data-aria-chat-history]'),intro=el.querySelector('[data-aria-intro-bubble]'),question=el.querySelector('[data-aria-chat-turn="person"] [data-aria-turn-bubble]');
      return history&&intro&&question&&getComputedStyle(history).backgroundColor==='rgb(250, 244, 239)'&&
        getComputedStyle(intro).backgroundColor==='rgb(118, 54, 84)'&&getComputedStyle(intro).color==='rgb(255, 255, 255)'&&
        getComputedStyle(question).backgroundColor==='rgb(245, 216, 233)'&&getComputedStyle(question).color==='rgb(65, 37, 58)'&&getComputedStyle(question,'::after').right==='-7px'&&getComputedStyle(intro,'::after').left==='-4px'&&getComputedStyle(question).borderBottomRightRadius==='3px'&&getComputedStyle(intro).borderBottomLeftRadius==='16px'&&
        [...el.querySelectorAll('[data-aria-chat-turn="aria"] [data-aria-turn-bubble]')].every(b=>getComputedStyle(b).backgroundColor==='rgb(118, 54, 84)'&&getComputedStyle(b).color==='rgb(255, 255, 255)')&&
        [intro,question].every(b=>getComputedStyle(b).borderTopLeftRadius==='16px'&&getComputedStyle(b).borderTopRightRadius==='16px'&&getComputedStyle(b,'::after').clipPath.startsWith('path(')&&getComputedStyle(b,'::after').height==='12px');
    });
    if(!refined)throw new Error('Paid chat should render separate rounded incoming and outgoing bubbles with small tails');
    const greeting=(await chat.locator('[id$="-intro"] > [aria-hidden="true"]').innerText()).replace(/\s+/g,' ').trim();
    if(greeting!=='Ahoj, som Aria. Máš otázku o škôlke?'||!await chat.getByRole('heading',{name:'Aria z Chvostíkova',exact:true}).isVisible())throw new Error('Paid chat must use the current greeting and retain its Aria title');
    await chat.locator('[data-aria-chat-question="pricing"]').waitFor({state:'detached'});
    await chat.locator('[data-aria-chat-questions]').waitFor({state:'visible',timeout:20000});
    if(await chat.locator('[data-aria-chat-question]').count()!==4||!(await chat.innerText()).includes('20 €/deň'))throw new Error('Paid chat must reuse pricing answer and refill four FAQ');
    if(!await chat.locator('[data-aria-chat-turn="aria"] [data-aria-turn-bubble] strong').filter({hasText:/^20 €\/deň$/}).isVisible())throw new Error('Paid price emphasis missing');
    const choices=await chat.locator('[data-aria-chat-question]').evaluateAll(nodes=>nodes.map(el=>[el.dataset.ariaChatQuestion,getComputedStyle(el).backgroundColor]));
    if(!choices.some(([id,bg])=>id==='puppy'&&bg==='rgb(249, 229, 238)')||choices.some(([id,bg])=>id!=='puppy'&&bg!=='rgb(255, 255, 255)'))throw new Error('Paid choices preserve white with only puppy in pink');

    if(/od prvého vstupu|permanentka platí|platnosť permanentky/i.test(await chat.innerText()))throw new Error('Paid chat must not publish internal pass expiry');
    if(visualOnly){
      await chat.locator('[data-aria-chat-interest-cta]').click();
      const widget=chat.locator('[data-aria-chat-inline="interest"]');
      await widget.waitFor({state:'visible',timeout:20000});
      const viewport=page.viewportSize();
      for(const width of [320,390,1280]){
        await page.setViewportSize({width,height:844});
        await widget.evaluate(el=>el.getBoundingClientRect());
        const geometry=await widget.evaluate(el=>{
          const history=el.closest('[data-aria-chat-history]'),r=el.getBoundingClientRect(),h=history.getBoundingClientRect(),s=getComputedStyle(history);
          const left=h.left+history.clientLeft+parseFloat(s.paddingLeft),right=h.left+history.clientLeft+history.clientWidth-parseFloat(s.paddingRight);
          return {leftGap:r.left-left,rightGap:right-r.right,overflow:history.scrollWidth-history.clientWidth,widgetOverflow:el.scrollWidth-el.clientWidth,width:r.width};
        });
        if(Math.abs(geometry.leftGap)>2||Math.abs(geometry.rightGap)>2||geometry.overflow>2||geometry.widgetOverflow>2)throw new Error('Paid Aria inline card must fill chat at '+width+': '+JSON.stringify(geometry));
      }
      await page.setViewportSize(viewport);
      await chat.getByRole('button',{name:'Close',exact:true}).click();
      await chat.waitFor({state:'hidden'});
      await activateFixtureControl(trigger);
      await chat.locator('[data-aria-chat-question="requirements"]').click();
      await chat.locator('[data-aria-chat-requirements] article').first().waitFor({state:'visible',timeout:20000});
      const cards=chat.locator('[data-aria-chat-requirements] article');
      if(await cards.count()!==5 || await cards.first().locator('[data-admission-vaccination-list] li').count()!==3 ||
        !/Úvodná návšteva.*až po dohode termínu/s.test(await cards.last().innerText()) ||
        await chat.locator('[data-aria-chat-question]').count()!==4)throw new Error('Aria requires five canonical cards, three vaccine bullets and a prebooked visit');
      await chat.getByRole('button',{name:'Close',exact:true}).click();
      await chat.waitFor({state:'hidden'});return;
    }
    await chat.locator('[data-aria-chat-other-cta]').click();
    const other=chat.locator('[data-aria-chat-other]');
    const question=other.locator('textarea[name="otazka"]');
    await question.waitFor({state:'visible'});
    await assertAriaPlainPhone(other);
    await question.fill('Aké sú možnosti pre dvoch psíkov?');
    await other.getByRole('button',{name:'Pokračovať',exact:true}).click();
    await other.locator('input[name="meno"]').fill('Test Otázka');
    await other.locator('input[name="telefon"]').fill('+421901234567');
    await other.locator('input[name="email"]').fill('test@example.invalid');
    await other.locator('input[type="checkbox"]').check();
    await other.getByRole('button',{name:'Poslať',exact:true}).click();
    await other.locator('[data-home-faq-contact-success]').waitFor({state:'visible'});
    if(posted.length!==1||posted[0].cta_source!=='lead_landing_aria_chat_other'||posted[0].raw_payload?.['Otázka návštevníka']!=='Aké sú možnosti pre dvoch psíkov?')throw new Error('Paid question must retain the existing CRM contact source and text');
    if(await page.evaluate(()=>window.__ariaMetaAudit.calls.some(call=>call[0]==='track'&&call[1]==='Lead')))throw new Error('A plain chat question emitted a paid Lead');
    await chat.locator('[data-aria-chat-interest-cta]').click();
    const interest=chat.locator('[data-aria-chat-interest]');
    const form=interest.locator('[data-lead-step-form]');
    // Aria mounts the widget only when its preceding typed answer completes.
    await form.waitFor({state:'visible',timeout:15000});
    await form.getByRole('progressbar').waitFor({state:'visible',timeout:5000});
    if(await form.getByRole('heading',{name:'Ako sa volá váš psík?',exact:true}).count()!==1||
      await form.getByText('Čo hľadáte pre svojho psíka?',{exact:true}).count()||
      await form.locator('[data-lead-contact-step]').count())
      throw new Error('Chat enquiry must show one accessible dog-details heading without the former intent step or early contact fields');
    await advanceLeadContact(form,'Írsky vlkodav');

    await form.locator('input[name="telefon"]').fill('+421901234567');
    // Let Aria process the focus event and distinguish the portaled dialog
    // from a regular form. A locator being fillable alone does not prove it.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const chatFocus=await chat.evaluate(el=>el.contains(document.activeElement));
    if(!chatFocus||!await chat.isVisible()||await page.locator('[data-aria-launcher-suppressed]').count())
      throw new Error('Aria hid its own active chat form or lost dialog focus');
    await form.locator('input[type="checkbox"]').check();
    failNext=true;
    await form.getByRole('button',{name:'Odoslať',exact:true}).click();
    await form.locator('[role="alert"]').waitFor({state:'visible'});
    if(await page.evaluate(()=>window.__ariaMetaAudit.calls.some(call=>call[0]==='track'&&call[1]==='Lead')))throw new Error('Failed chat interest emitted a Meta Lead');
    await form.getByRole('button',{name:'Odoslať',exact:true}).click();
    await interest.locator('[data-lead-step-success]').waitFor({state:'visible'});
    if(await interest.locator('[data-lead-success-links]').count()||
       await interest.getByRole('status').filter({hasText:'Ďakujeme! Ozveme sa čo najskôr na +421901234567.'}).count()!==1||
       await interest.getByText('Nie je to správne číslo?',{exact:true}).count()!==1||
       await interest.getByRole('button',{name:'Upraviť',exact:true}).count()!==1||
       await chat.locator('[data-aria-chat-followup-prompt]').count())
      throw new Error('Chat receipt must show submitted phone and SMS-free correction without cross-page navigation or repeating the prompt');
    if(posted.length!==3||posted[2].cta_source!=='lead_landing_aria_chat_interest'||posted[2].marketing_consent!==marketingAllowed)throw new Error('Paid chat source/consent: '+JSON.stringify(posted.map(p=>({source:p.cta_source,marketing:p.marketing_consent}))));
    const meta=await page.evaluate(()=>window.__ariaMetaAudit.calls.filter(call=>call[0]==='track'&&call[1]==='Lead'));
    if(marketingAllowed ? meta.length!==1||meta[0][3]?.eventID!==posted[2].meta_event_id : meta.length!==0)throw new Error('Chat Meta success must preserve consent and the server deduplication ID');
    await chat.getByRole('button',{name:'Close',exact:true}).click();
    await chat.waitFor({state:'hidden'});
    await trigger.click();
    await chat.waitFor({state:'visible'});
    if(page.viewportSize().width<1024)await assertPublicMobileAria(chat,'campaign',true);
    if(await chat.locator('[data-aria-chat-inline]').count()!==2||!(await chat.innerText()).includes('20 €/deň'))throw new Error('Paid chat must preserve conversation history on reopen');
    const originalReduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
    await page.emulateMedia({reducedMotion:'reduce'});
    const calmerQuestion=chat.locator('[data-aria-chat-question="caretakers"]');
    await calmerQuestion.waitFor({state:'visible',timeout:10000});await calmerQuestion.click();
    // The compact public launcher deliberately skips incremental typing for reduced motion.
    // The normal-motion composing, typing and FAQ-order checks above still apply.
    await page.waitForFunction(()=>{
      const replies=document.querySelectorAll('[data-aria-chat-lead] [data-aria-chat-turn="aria"]');
      const reply=replies[replies.length-1];
      return reply&&!reply.querySelector('[data-aria-typing="true"]')&&
        /Adriana a Marek/.test(reply.textContent)&&/príjemne a bez zbytočného stresu/.test(reply.textContent);
    },null,{timeout:3500});
    await chat.locator('[data-aria-chat-questions]').waitFor({state:'visible',timeout:3500});
    await page.emulateMedia({reducedMotion:originalReduced?'reduce':'no-preference'});
    await chat.getByRole('button',{name:'Close',exact:true}).click();
    await chat.waitFor({state:'hidden'});
  } finally {
    if(!visualOnly)await page.unroute('**/functions/v1/web-form-submit',handler);
    await page.evaluate(()=>{
      const audit=window.__ariaMetaAudit;if(!audit)return;
      if(audit.storageAvailable){
        if(audit.consent===null)localStorage.removeItem('chvostikovo-cookies');else localStorage.setItem('chvostikovo-cookies',audit.consent);
        window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed'));
      }
      window.fbq=audit.fbq;delete window.__ariaMetaAudit;
    });
  }
}

async function assertPaidReturnArrow(page) {
  // Paid-only scroll shortcut: same-document scroll, no chat open or CTA conversion.
  await page.setViewportSize({width:390,height:844});
  const back=page.locator('[data-aria-back-top]');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await back.waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.scrollY<5);
  await page.evaluate(()=>window.scrollTo({top:650,behavior:'instant'}));
  await page.waitForFunction(()=>Math.abs(window.scrollY-650)<=2);
  // Moving upward reveals the original shortcut; verify a real trusted hit.
  await page.evaluate(()=>window.scrollTo({top:450,behavior:'instant'}));
  await page.waitForFunction(top=>{
    const el=document.querySelector('[data-aria-back-top]'),trigger=document.querySelector('[data-aria-chat-trigger]');
    if(Math.abs(window.scrollY-top)>2||!el||!trigger||el.disabled||getComputedStyle(el).visibility!=='visible')return false;
    const a=el.getBoundingClientRect(),p=trigger.getBoundingClientRect();
    const hit=el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2));
    return hit&&a.height>=44&&a.width>=44&&a.bottom<=p.top-4&&Math.abs(a.left-p.left)<=2&&a.top>=0;
  },450,{timeout:4000}).catch(async error=>{throw new Error('Return arrow must sit above Aria without covering her: '+JSON.stringify(await back.evaluate(el=>({scrollY,arrow:el.getBoundingClientRect().toJSON(),portrait:document.querySelector('[data-aria-chat-trigger]')?.getBoundingClientRect().toJSON(),transform:getComputedStyle(el).transform}))),{cause:error});});
  // Fixed shortcut must be hit directly without centering/scrolling the document.
  const hit=await back.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(el.disabled||!el.contains(document.elementFromPoint(x,y)))throw new Error('Aria return arrow is occluded or disabled');return {x,y};});
  const prior=await page.evaluate(()=>{
    const button=document.querySelector('[data-aria-back-top]');
    button.removeAttribute('data-fixture-trusted-return');
    button.addEventListener('click',event=>button.toggleAttribute('data-fixture-trusted-return',event.isTrusted),{once:true});
    return {search:location.search,path:location.pathname};
  });
  if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(hit.x,hit.y);else await page.mouse.click(hit.x,hit.y);
  await page.waitForFunction(()=>window.scrollY<5&&document.querySelector('[data-aria-back-top]')?.hasAttribute('data-fixture-trusted-return'),null,{timeout:5000}).catch(async error=>{throw new Error('Paid return click did not reach top: '+JSON.stringify(await page.evaluate(()=>({scrollY,hash:location.hash,visible:document.querySelector('[data-aria-back-top]')?.dataset.visible,trusted:document.querySelector('[data-aria-back-top]')?.hasAttribute('data-fixture-trusted-return')}))),{cause:error});});
  await back.evaluate(el=>el.removeAttribute('data-fixture-trusted-return'));
  if(!await page.evaluate(p=>location.search===p.search&&location.pathname===p.path&&!location.hash,prior))throw new Error('Arrow must preserve attribution and route');
  await back.waitFor({state:'hidden'});
  await page.setViewportSize({width:1280,height:900});
  await page.evaluate(()=>window.scrollTo({top:650,behavior:'instant'}));
  await page.waitForFunction(()=>scrollY>160);
  if(await back.isVisible())throw new Error('Paid arrow must stay hidden on desktop');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(()=>scrollY<5);
  if(await page.locator('[data-aria-chat-trigger]').getAttribute('aria-expanded')!=='false')throw new Error('Return arrow must not open chat');

}
async function assertPaidReturnNavigation(browser,engine) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    await context.addInitScript(()=>{if(new URLSearchParams(location.search).has('fixture_fresh'))localStorage.removeItem('chvostikovo-cookies');else localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false}));});
    await context.route('**/*',route=>{const req=route.request(),u=new URL(req.url());return u.origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const response=await page.goto(new URL('/psia-skolka-kosice/?utm_source=fixture&utm_campaign=arrow',base).href,{waitUntil:'domcontentloaded'});
    if(response?.status()!==200)throw new Error('Paid LEAD HTTP '+response?.status());
    await page.locator('[data-aria-speech] [data-aria-tail]').waitFor({state:'attached'});
    const cookie=page.getByRole('button',{name:/Len nevyhnutné|Odmietnuť/}).first();
    if(await cookie.isVisible())await cookie.click();
    await page.evaluate(()=>history.replaceState(history.state,'',location.pathname+location.search+'#lead-pricing'));
    await assertPaidReturnArrow(page);
    const welcome=page.locator('[data-public-aria-open]');
    const expectOne=async()=>{
      await welcome.waitFor({state:'visible'});
      if((await welcome.innerText()).trim()!=='Ahoj, som Aria. Máš otázku o škôlke?'||
          await page.locator('[data-aria-bubble-question],[data-aria-bubble-interest-cta]').count())
        throw Error('Public Aria must keep one greeting and no exterior shortcuts');
    };
    await expectOne();
    await page.evaluate(()=>{const h=document.querySelector('main > section.hero-safe-top');scrollTo({top:scrollY+h.getBoundingClientRect().bottom+60,behavior:'instant'});});
    await page.waitForFunction(()=>document.querySelector('main > section.hero-safe-top').getBoundingClientRect().bottom<=0);
    await page.locator('[data-aria-mobile-minimized] [data-aria-chat-trigger]').waitFor({state:'visible'});
    if(await welcome.count())throw Error('Greeting bubble still covers content outside the Hero');
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await expectOne();
    await assertPaidAriaAdEntry(page);
    await assertPaidAriaAdEntry(page,true);
    // Explicit UA fixtures: standalone Safari changes only the photo focal points; Meta in-app retains them.
    for (const [ua, safari] of [['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',true],['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 [FBAN/FBIOS;FBAV/500.0]',false],['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 Instagram 350.0',false]]) {
      const fixture=await context.newPage();
      try {
        fixture.on('pageerror',e=>errors.push(e.message));
        await fixture.addInitScript(value=>Object.defineProperty(navigator,'userAgent',{get:()=>value,configurable:true}),ua);
        await fixture.goto(new URL('/psia-skolka-kosice/',base).href,{waitUntil:'domcontentloaded'});
        await fixture.locator('[data-aria-speech] [data-aria-tail]').waitFor({state:'attached'});
        await fixture.waitForFunction(value=>Boolean(document.querySelector('[data-lead-ios-safari]'))===value,safari);
        const positions=await fixture.locator('[data-lead-hero-photo] img').evaluateAll(imgs=>imgs.map(img=>getComputedStyle(img).objectPosition));
        if(JSON.stringify(positions)!==JSON.stringify(safari?['50% 30%','50% 18%']:['50% 58%','50% 58%']))throw new Error('Safari-only crop regression '+JSON.stringify(positions));
      } finally { await fixture.close(); }
    }
    if(errors.length)throw new Error('Paid navigation runtime errors: '+errors.join('; '));
    console.log('PASS paid LEAD mobile return arrow and desktop absence '+engine);
  }finally{await context.close();}
}

// Exercise a real lazy-loaded image only after the existing first-fold checks.
async function assertArrivalImage(map, expectedLabel='Otvoriť v Google Maps') {
  if((await map.innerText()).trim()!==expectedLabel)throw new Error('Arrival map action label: expected '+expectedLabel);
  const img=map.locator('img');
  // No pointer action is performed here. Scroll the real link in one browser
  // turn; actionability's stability loop can stall during first-page layout.
  // Keep the lazy-load proof: the actual image must intersect the viewport,
  // have decoded pixels and retain its original dimensions. A layout shift
  // during hydration may displace the first scroll; re-center only when that
  // happens, within the same bounded wait, never retry a broken in-view image.
  await map.page().waitForFunction(el=>{
      if(!el.isConnected)return false;
      const r=el.getBoundingClientRect();
      const inView=r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;
      if(!inView&&r.width>0&&r.height>0)el.closest('a')?.scrollIntoView({block:'center',behavior:'instant'});
      return inView&&el.complete&&el.naturalWidth>0;
    },
    await img.elementHandle({timeout:5000}),{timeout:10000,polling:150}).catch(async error=>{
      const state=await img.evaluate(el=>({src:el.getAttribute('src'),currentSrc:el.currentSrc,complete:el.complete,width:el.naturalWidth,height:el.naturalHeight,rect:el.getBoundingClientRect().toJSON()}));
      throw new Error('Arrival image did not load: '+JSON.stringify(state),{cause:error});
    });
  return img.evaluate(el=>el.naturalWidth===1536&&el.naturalHeight===1024);
}

// The first footer check can span hydration. Query the current DOM on each
// poll so a replaced source or link cannot leave a stale Playwright handle.
async function assertLocalFooterArrivalImage(page, expectedLabel, expectedHref) {
  const selector='footer [data-footer-map]';
  // Begin loading the offscreen asset with the same stable native centering
  // as the other footer checks, before the timed readiness check starts.
  const link=page.locator(selector+' a[data-daycare-arrival-map]');
  await link.waitFor({state:'visible',timeout:15000});
  await centerFixtureControl(link);
  const statePage=await page.waitForFunction(({selector,expectedLabel,expectedHref})=>{
    const slots=document.querySelectorAll(selector);
    if(slots.length!==1)return false;
    const slot=slots[0], links=slot.querySelectorAll('a[data-daycare-arrival-map]');
    if(links.length!==1||slot.querySelector('iframe'))return false;
    const link=links[0], images=link.querySelectorAll('img');
    if(images.length!==1||link.getAttribute('href')!==expectedHref||
      link.target!=='_blank'||link.innerText.trim()!==expectedLabel)return false;
    const img=images[0],r=img.getBoundingClientRect();
    const inView=r.width>0&&r.height>0&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight;
    // A long section can reflow after hydration and move the target offscreen.
    if(!inView&&r.width>0&&r.height>0)link.scrollIntoView({block:'center',behavior:'instant'});
    return inView&&img.complete&&img.naturalWidth===1536&&img.naturalHeight===1024;
  },{selector,expectedLabel,expectedHref},{timeout:15000,polling:150}).catch(async cause=>{
    const state=await page.evaluate(selector=>[...document.querySelectorAll(selector)].map(slot=>{
      const link=slot.querySelector('a[data-daycare-arrival-map]'), img=link?.querySelector('img');
      return {ready:document.readyState,iframes:slot.querySelectorAll('iframe').length,
        label:link?.innerText.trim(), href:link?.getAttribute('href'),target:link?.target,
        src:img?.currentSrc, complete:img?.complete, size:img&&[img.naturalWidth,img.naturalHeight],
        viewport:[innerWidth,innerHeight], z:img?.getBoundingClientRect().toJSON()};
    }),selector);
    throw new Error('Current local footer image/link did not meet the contract: '+JSON.stringify(state),{cause});
  });
  await statePage.dispose();
}

async function assertDaycarePricingBenefits(dante,route) {
  const pricing=dante.locator('xpath=ancestor::section[1]');
  const pricingCopy=await dante.locator('[data-pricing-dante-copy]').evaluate(el=>({color:getComputedStyle(el).color, minimum:!!el.querySelector('[data-pass-attendance]')}));
  const singleBenefits=pricing.locator('.daycare-price-card[data-plan="single"] [data-daycare-included] li');
  const passBenefits=pricing.locator('.daycare-price-card[data-plan="pass"] [data-daycare-included] li');
  const appBenefit=pricing.locator('.daycare-price-card[data-plan="pass"] [data-pass-app-benefit][data-price-app-booking]');
  if(pricingCopy.color!=='rgb(23, 23, 23)'||pricingCopy.minimum||await singleBenefits.count()!==(route==='/'?7:6)||await passBenefits.count()!==7||
    await pricing.locator('.daycare-price-card[data-plan="single"] [data-pass-app-benefit]').count()!==0||await pricing.locator('.daycare-price-card[data-plan="single"] [data-price-app-booking]').count()!==(route==='/'?1:0)||
    await appBenefit.count()!==1||!/Rezervácia miesta a prehľad zostávajúcich vstupov v zákazníckej appke/.test(await appBenefit.textContent()))throw Error('Pricing prompt color and plan benefits '+route+': '+JSON.stringify(pricingCopy));
}

async function assertPublicPricingDesign(page,route,width) {
  // EN HOME now uses the same approved art/card finish with its longer localized title.
  const englishHome=route==='/en/dog-daycare-kosice/';
  const applies=route==='/'||route==='/psia-skolka-kosice/'||englishHome;
  const compactHeading=applies;
  const section=page.locator(route==='/'?'#cennik':route==='/psia-skolka-kosice/'?'#lead-pricing':'#pricing');
  const markers=await section.evaluate(el=>{
    const inclusions=[...el.querySelectorAll('[data-daycare-included] li')];
    const intro=document.querySelector('[data-daycare-intro]');
    const introRows=[...(intro?.querySelectorAll('li')??[])];
    const valid=(row,{care=false}={})=>{
      const selector=care?':scope > div > h3 > .daycare-check[aria-hidden="true"]':':scope > .daycare-check[aria-hidden="true"]';
      const [mark, ...duplicates]=row.querySelectorAll(selector);
      if(!mark||duplicates.length||!mark.querySelector('svg'))return false;
      const style=getComputedStyle(mark),bounds=mark.getBoundingClientRect();
      return style.borderRadius==='50%'&&style.backgroundColor==='rgb(255, 234, 217)'&&
        style.color==='rgb(167, 65, 8)'&&bounds.width>=15&&Math.abs(bounds.width-bounds.height)<1&&
        row.scrollWidth<=row.clientWidth+1;
    };
    return {
      pricing:inclusions.length===(intro?.matches('[data-daycare-intro="campaign"]')?13:14)&&inclusions.every(row=>valid(row)),
      campaignIntro:intro?.matches('[data-daycare-intro="campaign"]')===true&&introRows.length===3&&!intro.querySelector('.daycare-check'),
      conciseIntro:!!intro?.querySelector('[data-home-daycare-explanation]')&&introRows.length===0,
      careTeaser:document.querySelectorAll('[data-home-care-teaser] article img').length===4&&document.querySelectorAll('[data-home-care-teaser] article h3').length===4&&!document.querySelector('[data-home-care-teaser] .daycare-check'),
      care:[...document.querySelectorAll('[data-home-care-points] li')].length===4&&[...document.querySelectorAll('[data-home-care-points] li')].every(row=>valid(row,{care:true})),
      outside:[...document.querySelectorAll('.daycare-check')].some(mark=>!mark.closest('[data-daycare-included], [data-daycare-intro], [data-home-care-points], [data-puppy-hero-conditions]')),
    };
  });
  const home=route==='/'||route.startsWith('/en/');
  if(!markers.pricing||(route==='/psia-skolka-kosice/')!==markers.campaignIntro||markers.conciseIntro!==home||markers.care!==false||markers.careTeaser!==home||markers.outside)throw Error('Round checks and concise introduction must match the route '+route+' @'+width+': '+JSON.stringify(markers));
  const actual=await section.evaluate(el=>{
    const pass=el.querySelector('.daycare-price-card[data-plan="pass"]'),single=el.querySelector('.daycare-price-card[data-plan="single"]');
    const card=getComputedStyle(pass),amount=getComputedStyle(pass.querySelector('.daycare-price-amount')),ribbon=pass.querySelector('.daycare-price-total > span');
    const heading=el.querySelector('[data-pricing-dante-heading] h2'),speech=heading?.closest('[data-dog-speech]');
    const head=heading&&speech?(()=>{
      const range=document.createRange(),bounds=heading.getBoundingClientRect();range.selectNodeContents(heading);
      const lines=[...range.getClientRects()].filter(r=>r.width>0),style=getComputedStyle(speech);
      return {
        label:el.getAttribute('aria-labelledby')===heading.id&&el.querySelectorAll('h2').length===1,
        text:heading.textContent.trim(),lines:lines.length,size:parseFloat(getComputedStyle(heading).fontSize),
        fits:lines.every(r=>r.left>=bounds.left-1&&r.right<=bounds.right+1),
        usableWidth:bounds.width,longestLine:Math.max(...lines.map(r=>r.width)),shortestLine:Math.min(...lines.map(r=>r.width)),
        desktopEdge:speech.getBoundingClientRect().right-Math.max(...lines.map(r=>r.right))-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth),
      };
    })():null;
    return {
      approved:el.hasAttribute('data-price-pass-apricot'),fill:card.backgroundColor,frame:card.boxShadow.includes('rgb(255, 164, 20) 0px 0px 0px 3px inset'),
      amount:amount.color,single:getComputedStyle(single).backgroundColor,ribbon:getComputedStyle(ribbon).backgroundColor,
      aligned:Math.abs(single.getBoundingClientRect().height-pass.getBoundingClientRect().height)<2,head,
      pawOverlap:heading ? el.querySelector('.pricing-dante__dog').getBoundingClientRect().bottom-single.getBoundingClientRect().top : null,
    };
  });
  const head=actual.head;
  if((compactHeading && (actual.pawOverlap < 12 || actual.pawOverlap > 30)) || actual.approved!==applies||actual.fill!==(applies?'rgb(255, 225, 190)':'rgb(255, 164, 20)')||actual.frame!==applies||
     actual.amount!==(applies?'rgb(112, 48, 84)':'rgb(255, 255, 255)')||actual.single!=='rgb(255, 250, 241)'||
     actual.ribbon!=='rgb(184, 46, 127)'||!actual.aligned||
     (compactHeading?(!head||!head.label||head.text!==(englishHome?'How much does a day at dog daycare cost?':route==='/'?'Koľko stojí deň v psej škôlke?':'Koľko stojí deň v škôlke?')||!head.fits||head.size<15||
       head.lines<1||head.lines>(englishHome?2:width>=(route==="/"?640:375)?1:2)||
       (englishHome?(head.longestLine/head.usableWidth<0.6||head.lines===2&&head.shortestLine/head.longestLine<0.4):width>=640&&Math.abs(head.desktopEdge)>3)):!!head))
    throw Error('Pricing art or approved card finish '+route+' '+width+': '+JSON.stringify(actual));
}

// A fresh context per route keeps this contact journey out of the existing
// auth, pricing, review, consent and synthetic-submit sequences.
async function assertPuppyProductLinks(page){
  const productList=page.locator('[data-puppy-landing] [data-home-sidebar] ul[aria-label="Produkty"], [data-puppy-landing] [data-home-sidebar] details:has(>summary:text-is("Produkty")) > ul');
  if(await productList.count()!==1)throw Error('Puppy desktop Products must identify only their actual link group');
  const productLinks=productList.locator('a');
  if((await productLinks.evaluateAll(links=>links.map(a=>a.getAttribute('href')))).join('|')!=='/stojan-na-misky-pre-psa|/target-na-cvicenie-pre-psov')throw new Error('Puppy desktop Products must retain stands and targets without a catalog row');
}

async function assertPublicMobileRhythm(page,url){
  const afterHero={
    '/':['#recenzie-dalsie','#co-je-psia-skolka','#ako-prihlasit-psika','#prva-navsteva','#vyhody-skolky'],
    '/en/dog-daycare-kosice/':['#more-reviews','#en-what-is-daycare','#en-benefits','#en-first-visit','#en-first-visit-teaser','#en-regular-benefits'],
    '/psia-skolka-kosice/':['#lead-pricing','#recenzie-dalsie','[data-paid-single-visit]'],
    '/psia-skolka-pre-steniatka/':['#puppy-perspective','#puppy-benefits','#puppy-gallery','#puppy-faq','#puppy-bottom-contact'],
    '/strazenie-psov-kosice/':['#recenzie','#dog-sitting-why','#dog-sitting-pricing'],
  }[url.pathname];
  if(afterHero){
    const rhythm=await page.evaluate(selectors=>{
      const main=document.querySelector('[data-marketing-section-rhythm]');
      const edge=el=>el?parseFloat(getComputedStyle(el).borderBlockStartWidth):-1;
      return {hero:edge(main?.querySelector(':scope > .hero-safe-top')),
        dock:Math.max(...[...document.querySelectorAll('main > nav.mobile-dock')].map(edge),0),
        blocks:selectors.map(sel=>edge(main?.querySelector(':scope > '+sel)))};
    },afterHero);
    const edge = url.pathname === '/strazenie-psov-kosice/' ? 8 : 12;
    if(rhythm.hero!==0||rhythm.dock>=8||rhythm.blocks.some(width=>width!==edge))
      throw Error('Mobile spacing applies only below Hero '+url.pathname+' '+JSON.stringify(rhythm));
  }
}

async function assertHomeTabletRows(page){
  const tablet=await page.evaluate(async () => {
    await document.fonts.ready;
    const box=el=>el.getBoundingClientRect();
    const align=values=>Math.max(...values)-Math.min(...values)<2;
    const steps=[...document.querySelectorAll('#ako-prihlasit-psika [data-home-signup-step]')];
    const rows=selector=>steps.flatMap(step=>[...step.querySelectorAll(selector)].map(el=>box(el).top));
    const cta=document.querySelector('#top [data-home-hero-interest-cta]');
    const range=document.createRange(); range.selectNodeContents(cta);
    const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
    const ctaBounds=box(cta);
    const requirement=document.querySelector('#podmienky [data-requirements-first-visit]');
    const taxi=document.querySelector('#cennik [data-home-taxi]');
    const car=box(taxi.querySelector('img')),card=box(taxi);
    const intro=document.querySelector('[data-daycare-intro="home"]');
    const dog=box(intro.querySelector('img')),heading=box(intro.querySelector('h2')),copy=box(intro.querySelector('[data-home-daycare-explanation]')),section=box(intro);
    return {intro:innerWidth>=1024?dog.right<=heading.left+2&&dog.right<=copy.left+2:heading.bottom<=copy.top+1&&copy.bottom<=dog.top+1&&Math.abs((dog.left+dog.right-section.left-section.right)/2)<2,
      hero:rects.length>0&&align(rects.map(r=>r.top))&&rects.every(r=>r.left>=ctaBounds.left&&r.right<=ctaBounds.right-20),
      rows:steps.length===3&&rows('[data-first-visit-number]').length===0&&rows('h3').length===3&&align(rows('h3'))&&
        align(rows('h3 + p'))&&rows('h3 + p').length===2&&
        steps[0].querySelectorAll('p').length===0&&steps[0].querySelector('h3')?.textContent==='Zavolajte nám alebo vyplňte prihlášku.'&&
        steps.slice(1).every(step=>step.querySelectorAll('h3 + p').length===1),
      requirement:Math.abs(box(requirement).width-box(requirement.parentElement).width)<2,
      taxi:card.width>=440&&car.width>=card.width*.47&&car.right<=card.right,
      viewport:document.documentElement.scrollWidth<=innerWidth+2};
  });
  if(Object.values(tablet).some(value=>!value))throw new Error('Home tablet layout at 820px: '+JSON.stringify(tablet));
}

async function assertHomeEnrollmentDetails(page){
  const en=new URL(page.url()).pathname.startsWith('/en/');
  const enrollment=page.locator('[data-home-signup-step]');
  const teaser=page.locator(en?'#en-first-visit-teaser':'#prva-navsteva');
  const content=await enrollment.evaluateAll(items=>items.map(el=>{const img=el.querySelector('[data-first-visit-cutout]'),h=el.querySelector('h3'),r=img?.getBoundingClientRect(),hr=h?.getBoundingClientRect();return {heading:h?.textContent.trim(),body:el.querySelector('p')?.textContent||'',image:!!img?.alt&&getComputedStyle(img).objectFit==='contain'&&parseFloat(getComputedStyle(img).borderTopLeftRadius)===0&&r.height>0&&r.bottom<=hr.top+1,emphasis:[...el.querySelectorAll('strong')].map(e=>e.textContent),centered:getComputedStyle(h).textAlign==='center',bottom:hr.top>=r.bottom-2};}));
  if(content.length!==3||content.some(x=>!x.image||!x.centered||!x.bottom)||content[0].heading!==(en?'Call us or fill in the application.':'Zavolajte nám alebo vyplňte prihlášku.')||content[0].body||!content[1].emphasis.includes(en?'The introductory visit is free.':'Úvodná návšteva je bezplatná.')||!(en?content[1].body.includes('less pleasant situations'):/[„"]nepekné[“"] situácie/.test(content[1].body))||content[2].heading!==(en?'Come and meet us with your dog':'Prídete k nám aj so psíkom'))throw Error('Approved introductory enrollment copy and cutouts '+JSON.stringify(content));
  const signup=enrollment.first().locator('[data-home-signup-actions]'),call=signup.locator('[data-signup-call]'),apply=signup.locator('[data-signup-apply]'),loc=enrollment.last().locator('[data-signup-location]');
  if(await call.getAttribute('href')!=='tel:+421951069395'||await apply.getAttribute('href')!==(en?'/en/daycare-application/':'/prihlaska-do-skolky/')||await loc.count()!==0||!(await page.locator('#footer-map [data-daycare-arrival-map]').count()))throw Error('Signup must expose canonical phone, localized application, no redundant third CTA, and real footer-map anchor');
  if(!await signup.evaluate(el=>{const [phone,apply]=[...el.querySelectorAll('a')],a=phone.getBoundingClientRect(),b=apply.getBoundingClientRect(),css=getComputedStyle(apply),arrow=getComputedStyle(apply,'::after');return phone.textContent.trim()==='+421 951 069 395'&&a.width>=44&&a.height>=44&&b.width>=44&&b.height>=44&&a.right<=b.left+1&&Math.abs((a.top+a.bottom-b.top-b.bottom)/2)<=2&&a.width>b.width&&(()=>{const span=phone.querySelector('span'),range=document.createRange();range.selectNodeContents(span);return range.getClientRects().length===1&&span.getBoundingClientRect().right<=a.right+1&&apply.textContent.trim()===(document.documentElement.lang==='en'?'Application':'Prihl\u00e1\u0161ka');})()&&b.left>=0&&b.right<=innerWidth+1&&css.backgroundColor==='rgb(118, 54, 84)'&&css.color==='rgb(255, 255, 255)'&&arrow.display==='none'&&getComputedStyle(phone).backgroundColor==='rgba(0, 0, 0, 0)';}))throw Error('Signup plain phone and plum no-arrow application targets must fit approved layout');
  const mapAnchor=page.locator('footer #footer-map');
  if(await mapAnchor.count()!==1)throw Error('Footer-map anchor lost');
  await mapAnchor.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{const r=document.querySelector('#footer-map')?.getBoundingClientRect();return r&&r.top<innerHeight&&r.bottom>0;});
  await assertSkHomeApplicationNavigation(page,'[data-signup-apply]');
  const link=teaser.locator('a');if(await link.count()!==1||await link.getAttribute('href')!==(en?'/en/what-makes-chvostikovo-different/#en-introductory-visit':'/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy')||await link.evaluate(el=>{const r=el.getBoundingClientRect();return r.height<44||el.scrollWidth>el.clientWidth+1||r.left<0||r.right>innerWidth+1;}))throw Error('First visit teaser must reach detailed visit, not an enquiry');
  const previous=page.url();await centerFixtureControl(link);await link.click();await page.waitForURL(/#(?:en-introductory-visit|priebeh-uvodnej-navstevy)$/);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await page.evaluate(()=>document.fonts.ready);
  const details=page.locator('[data-home-visit-details]'),stages=details.locator('[data-home-visit-stage]'),safety=details.locator('[data-home-visit-safety]');
  const expected=en?'If your dog shows signs of aggression during the introductory visit, we cannot admit them to the daycare group, for the safety of the dogs and our carers.':'Ak psík počas úvodnej návštevy prejaví známky agresie, pre bezpečnosť psíkov a opatrovateľov ho nemôžeme prijať medzi škôlkarov.';
  if(await stages.count()!==3||await safety.locator('p').textContent()!==expected||await stages.nth(2).locator('h3').textContent()!==(en?'The first days at daycare':'Prvé dni v škôlke')||!(await stages.nth(0).textContent()).includes(en?'an hour':'hodinu až hodinu a pol')||!(await stages.nth(1).textContent()).includes(en?'with or without you':'s vami alebo bez vás')||!(await stages.nth(2).textContent()).includes(en?'customer app':'zákaznícku aplikáciu'))throw Error('Detailed actual visit stages and safety copy');
  const layout=await details.evaluate((el,en)=>{const rows=[...el.querySelectorAll('[data-home-visit-stage]')],note=el.querySelector('[data-home-visit-safety]'),para=note.querySelector('p'),icon=note.querySelector('[data-home-visit-warning-icon]'),a=icon.getBoundingClientRect(),b=para.getBoundingClientRect(),n=note.getBoundingClientRect(),r=rows.map(x=>x.getBoundingClientRect());return {sequence:rows[2].nextElementSibling===note,styles:rows.every(x=>!!x.querySelector('p strong')&&getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(x.querySelector('h3')).borderBottomWidth==='1px'),alignment:r[0].bottom<=r[1].top+1&&r[1].bottom<=r[2].top+1&&r.every(x=>Math.abs(x.left-r[0].left)<=2&&Math.abs(x.right-r[0].right)<=2),safety:icon.getAttribute('aria-hidden')==='true'&&getComputedStyle(icon).color==='rgb(255, 255, 255)'&&a.right<b.left&&getComputedStyle(para).textAlign==='center'&&Math.abs((b.left+b.right-n.left-n.right)/2)<2&&!para.querySelector('strong'),heading:en||getComputedStyle(el.querySelector('[data-home-visit-accent]')).color==='rgb(255, 198, 108)',overflow:document.documentElement.scrollWidth<=innerWidth+2};},en);
  if(Object.values(layout).some(value=>!value))throw Error('Detailed visit safety geometry '+JSON.stringify(layout));
  {const care=page.locator('[data-home-care-points]'),rest=care.locator('[data-home-care-rest]'),photo=care.locator('[data-home-care-rest-photo]');if(await care.locator('[data-home-care-photo]').count()!==4||await care.locator('li[data-hub-rest-row] h3[data-rest-heading]').textContent()!==(en?'Learning to settle is just as important as learning to play.':'Naučiť sa oddychovať je rovnako dôležité ako naučiť sa hrať.')||!await rest.isVisible()||!(await rest.textContent()).includes(en?'finish your coffee':'v pokoji dopiť kávu')||await care.locator('li h3 .daycare-check').count()!==0)throw Error('Full care and fifth rest row retained on hub without checkmarks');await photo.scrollIntoViewIfNeeded();await photo.locator('img').evaluate(img=>img.decode());const restShape=await photo.evaluate(el=>{const img=el.querySelector('img'),r=el.getBoundingClientRect(),p=el.nextElementSibling?.getBoundingClientRect();return el.parentElement?.hasAttribute('data-hub-rest-row')&&!!el.nextElementSibling?.querySelector('h3[data-rest-heading]+p[data-home-care-rest]')&&r.width>100&&r.height>50&&r.left>=0&&r.right<=innerWidth+1&&(innerWidth>=768?r.right<=p.left+1:r.bottom<=p.top+1)&&img.naturalWidth===1000&&img.naturalHeight===500&&img.currentSrc.includes('home-care-rest-derived-')&&img.loading==='lazy'&&getComputedStyle(img).objectFit==='contain';});if(!restShape)throw Error('Authentic hub rest photo and bounded geometry');const hub=details.locator('[data-hub-introductory-enquiry]');if(await hub.locator('[data-monty-contact]').count()!==1||await hub.locator('[data-lead-step-form]').count()!==1||await details.locator('.home-section-cta').count())throw Error('Hub must expose one real Monty enquiry instead of duplicated main CTA');const form=hub.locator('[data-lead-step-form]');await form.waitFor({state:'visible'});await form.locator('[name=pes]').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('[data-hub-introductory-enquiry] [data-lead-step-form][data-lead-ready="true"]'));await form.locator('[name=pes]').fill('Fixture dog');const formUrl=page.url();await advanceLeadContact(form,'Fixture dog');if(page.url()!==formUrl)throw Error('Hub form must advance without a native navigation');await form.locator('[name=telefon]').waitFor({state:'visible'});await form.getByRole('button',{name:en?'Back':'Späť',exact:true}).click();if(await form.locator('[name=pes]').inputValue()!=='Fixture dog')throw Error('Hub real short enquiry lost dog step on back');await page.goto(previous,{waitUntil:'domcontentloaded'});}
  if(en){const prior=new URL(previous);await page.waitForURL(u=>u.origin===prior.origin&&u.pathname.replace(/\/$/,'')===prior.pathname.replace(/\/$/,'')&&u.search===prior.search&&u.hash===prior.hash);await page.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});await page.waitForFunction(()=>document.documentElement.lang==='en');await page.evaluate(()=>document.fonts.ready);}
}
async function assertVisitVisualGeometry(page,{paid=false,home=false,en=false}={}) {
  const result=await page.evaluate(({paid,home,en})=>{
    const q=s=>document.querySelector(s),cta=q('[data-home-visit-interest-cta],[data-paid-visit-inline-trigger]');
    const r=cta.getBoundingClientRect(),icon=cta.querySelector('svg').getBoundingClientRect(),range=document.createRange();
    range.selectNode([...cta.childNodes].find(n=>n.nodeType===3));
    const lines=[...range.getClientRects()].filter(x=>x.width>0), heading=q('[data-home-visit-details] > h2,[data-paid-visit-process] > h3'),style=getComputedStyle(heading),accent=heading.querySelector('[data-home-visit-accent]');
    const intro=q('[data-home-visit-details],[data-paid-visit-process]').getBoundingClientRect(),steps=q('.home-enrollment-intake,[data-paid-enrollment-steps]').getBoundingClientRect();
    const card=q('[data-home-friendship-cta]'),col=card?.closest('[data-aria-friendship-card] > div'),cr=card?.getBoundingClientRect(),tr=col?.getBoundingClientRect();
    const matched=(paid||home)&&style.fontFamily.includes('Plus Jakarta Sans')&&Number(style.fontWeight)===700&&Math.abs(parseFloat(style.fontSize)-Math.max(26,Math.min(innerWidth*.035,36)))<.5&&(!en&&accent?getComputedStyle(accent).color==='rgb(255, 198, 108)':en);
    const titleCorrect=en||heading.textContent.trim()==='Ako prebieha úvodná návšteva v psej škôlke?';
    const ctaStyle=getComputedStyle(cta);
    return {font:ctaStyle.font,letterSpacing:ctaStyle.letterSpacing,padding:[ctaStyle.paddingLeft,ctaStyle.paddingRight],fontReady:document.fonts.check(`${ctaStyle.fontWeight} ${ctaStyle.fontSize} ${ctaStyle.fontFamily}`,cta.textContent),lines:lines.length,fit:lines.length===1&&lines[0].left>=r.left+5&&lines[0].right<=icon.left-4&&lines[0].top>=r.top&&lines[0].bottom<=r.bottom&&r.height>=44&&r.right<=innerWidth+1,matched,titleCorrect,gap:intro.top-steps.bottom,center:!card||!!tr&&Math.abs((cr.left+cr.right-tr.left-tr.right)/2)<2,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,rect:r.toJSON(),icon:icon.toJSON(),textRect:lines[0]?.toJSON()};
  },{paid,home,en});
  if(!result.fit||!result.matched||!result.titleCorrect||result.gap<(paid?32:en?40:40)||!result.center||result.overflow)throw Error('Intro visit single-line CTA / shared heading / column-center '+JSON.stringify(result));
}
async function assertFirstVisitJourney(browser, engine) {
  const cases=[
    ['/',320,'prva-navsteva','prva-navsteva-form','podmienky'],
    ['/',390,'prva-navsteva','prva-navsteva-form','podmienky'],
    ['/',1440,'prva-navsteva','prva-navsteva-form','podmienky'],
    ['/psia-skolka-kosice/',390,'lead-first-visit','aria-first-visit-form','lead-requirements'],
    ['/en/dog-daycare-kosice/',320,'en-first-visit','prva-navsteva-form','requirements'],
    ['/en/dog-daycare-kosice/',390,'en-first-visit','prva-navsteva-form','requirements'],
    ['/en/dog-daycare-kosice/',1440,'en-first-visit','prva-navsteva-form','requirements'],
    ['/psia-skolka-kosice/',1440,'lead-first-visit','aria-first-visit-form','lead-requirements'],
    ['/test-aria/',390,'lead-first-visit','aria-first-visit-form',null],
  ];
  for(const [route,width,sectionId,targetId,requirementsId] of cases){
    const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768,reducedMotion:'reduce'});
    try{
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin&&r.request().resourceType()!=='media'?r.continue():r.abort());
      const page=await context.newPage();await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const cookies=page.locator('[data-cookie-consent]');
      const necessary=cookies.locator('[data-cookie-action="necessary"]');
      await necessary.waitFor({state:'visible',timeout:10000}).catch(async cause=>{
        const state=await page.evaluate(()=>({ready:document.readyState,hydrated:!!document.querySelector('.mobile-dock[data-hydrated="true"]'),notice:!!document.querySelector('[data-cookie-consent]'),necessary:!!document.querySelector('[data-cookie-action="necessary"]'),storedConsent:!!localStorage.getItem('chvostikovo-cookies')})).catch(()=>null);
        throw new Error('First-visit necessary-only notice not visible '+route+' '+width+' '+JSON.stringify(state),{cause});
      });
      await activateFixtureControl(necessary);
      await cookies.waitFor({state:'hidden',timeout:6000}).catch(cause=>{
        throw new Error('First-visit necessary-only did not close the notice '+route+' '+width,{cause});
      });
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo-cookies')||'null'));
      if(!saved?.necessary||saved.functional||saved.analytics||saved.marketing)
        throw new Error('First-visit consent not limited to necessary '+route+' '+width);
      const section=page.locator('#'+sectionId), target=page.locator('#'+targetId);
      const paid=route==='/psia-skolka-kosice/';
      const intro=paid?section:section.locator('[data-first-visit-intro]');
      const en=route.startsWith('/en/'), home=en||route==='/';
      if(home){await page.evaluate(()=>document.fonts.ready);await assertHomeEnrollmentDetails(page);await assertPublicPricingDesign(page,route,width);}
      else{
      if(home||paid){
        await page.evaluate(()=>document.fonts.ready);
        await assertVisitVisualGeometry(page,{paid,home,en});
        if((route==='/'&&(width===320||width===390))||(en&&width===320)){
          // Linux Chromium has wrapped this complete label at narrow widths
          // despite loaded-font readiness. Preserve the natural checks and
          // add controlled width pressure to both 320px language fixtures
          // as well as the existing 390px Slovak fixture.
          const cta=page.locator('[data-home-visit-interest-cta]');
          const previous=await cta.evaluate(el=>{const before=el.getAttribute('style');el.style.letterSpacing='.65px';return before;});
          try{await assertVisitVisualGeometry(page,{paid,home,en});}
          finally{await cta.evaluate((el,before)=>{if(before===null)el.removeAttribute('style');else el.setAttribute('style',before);},previous);}
        }
      }
      const heading=await intro.locator('h2').textContent();
      if(paid){
        const enrollment=section.locator('[data-paid-enrollment-steps]');
        const process=section.locator('[data-paid-visit-process]');
        if(heading!=='Ako prihlásiť psíka do škôlky?'||
           await enrollment.locator(':scope > li > h3').count()!==3||
           await enrollment.locator(':scope > li [data-first-visit-cutout]').count()!==3||
           await process.locator(':scope > h3').textContent()!=='Ako prebieha úvodná návšteva v psej škôlke?'||
           await process.locator('[data-paid-visit-stages] h4').count()!==3)
          throw Error('Compact paid enrollment and introductory visit structure');
        const copy=await section.textContent();
        if(!['Úvodná návšteva je bezplatná.','„nepekné“ situácie','S kolektívom ho zoznámime postupne.','rezervovať prvý deň'].every(term=>copy.includes(term))||
           !(await process.locator('[data-paid-visit-safety]').textContent()).includes('známky agresie')||!await process.locator('[data-paid-visit-safety]').evaluate(el=>el.previousElementSibling?.lastElementChild?.querySelector('h4')?.textContent==='Prvé dni v škôlke'))throw Error('Paid first visit safety or enrollment guidance absent');
      }else if(heading!==(home?(en?'How do I enrol my dog in daycare?':'Ako prihlásiť psíka do škôlky?'):'Prvá návšteva v 3 krokoch')||await intro.locator('p br').count()!==(home?0:1)||
        /Ako to funguje|How it works/.test(await intro.textContent())||await section.locator('[data-home-first-visit-notice], [data-home-free-visit]').count()||
        await section.locator('[data-first-visit-step]').count()!==3||await section.locator('[data-first-visit-inline-cta]').count())throw Error('Shared first visit structure '+route);
      if(await target.count()!==1)throw Error('Exactly one inline short enquiry '+route);
      const placement=await section.evaluate((el,{targetId,previousId,pricingId,nextId})=>{
        const target=document.getElementById(targetId);
        if(!previousId) return el.nextElementSibling?.id===targetId||!!el.nextElementSibling?.contains(target);
        const wrapper=target?.closest('[data-first-visit-inline-form]');
        if(el.id==='lead-first-visit'){
          const prices=document.getElementById(pricingId),care=document.getElementById('lead-benefits'),single=target?.closest('[data-paid-single-visit]');
          return !!prices&&!!care&&!!single&&prices.nextElementSibling?.id==='recenzie-dalsie'&&
            prices.nextElementSibling?.nextElementSibling===el&&el.nextElementSibling===single&&
            single.nextElementSibling?.id===nextId&&single.nextElementSibling?.nextElementSibling===care;
        }
        return !!wrapper&&el.nextElementSibling?.id===pricingId&&wrapper.previousElementSibling?.id===previousId&&wrapper.nextElementSibling?.id===nextId;
      },{targetId, previousId:en?'en-benefits':route==='/'?'recenzie-dalsie':route==='/test-aria/'?null:'lead-photo-carousel',
        pricingId:en?'pricing':route==='/'?'cennik':'lead-pricing',nextId:en?'about':route==='/'?'o-nas':'aria-caretakers'});
      if(!placement)throw Error('Route-specific visit/pricing order and dedicated short enquiry placement '+route);
      if(home){
        if(!en)await assertHomeEnrollmentDetails(page);
        const homeRest=page.locator('[data-home-care-points] [data-home-care-rest]');
        const restCopy=en?'Learning to settle is just as important as learning to play.':'Naučiť sa oddychovať je rovnako dôležité ako naučiť sa hrať.';
        if(await homeRest.locator('strong').textContent()!==restCopy||!await homeRest.isVisible()||await homeRest.locator('[data-rest-heading] .daycare-check[aria-hidden=true]').count()!==1)
          throw Error('HOME care must emphasize rest in the active language');
        const restPhoto=page.locator('[data-home-care-rest-photo]');
        const beforeRestScroll=await page.evaluate(()=>window.scrollY);
        await restPhoto.scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>{const img=document.querySelector('[data-home-care-rest-photo] img');return img?.complete&&img.naturalWidth>0;});
        await restPhoto.locator('img').evaluate(img=>img.decode());
        const restShape=await restPhoto.evaluate(el=>{
          const img=el.querySelector('img'),r=el.getBoundingClientRect(),p=el.nextElementSibling?.getBoundingClientRect();
          return el.nextElementSibling?.hasAttribute('data-home-care-rest')&&r.width>100&&r.height>50&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=p.top&&
            Math.abs(r.width/r.height-2)<.03&&img.naturalWidth===1000&&img.naturalHeight===500&&img.currentSrc.includes('home-care-rest-derived-')&&img.loading==='lazy'&&getComputedStyle(img).objectFit==='contain'&&Math.abs(img.getBoundingClientRect().width-r.width)<1;
        });
        await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),beforeRestScroll);
        await page.waitForFunction(y=>Math.abs(window.scrollY-y)<2,beforeRestScroll);
        if(!restShape)throw Error('HOME care must use the authentic lazy daycare rest photo with a stable cutout above the existing copy');

        const content=await page.evaluate(({en})=>{
          const enrollment=document.querySelector('[data-home-enrollment]');
          const details=enrollment.querySelector('[data-home-visit-details]');
          const rounds=[...details.querySelectorAll('[data-home-visit-stage]')];
          const day=document.querySelector('[data-home-daycare-day]');
          const care=document.querySelector('[data-home-care-points]');
          const intro=document.querySelector('[data-daycare-intro="home"]');
          const boxes=[...details.querySelectorAll('h3')].map(e=>e.getBoundingClientRect());
          const price=document.getElementById(en?'pricing':'cennik'), priceHead=price.querySelector('h2');
          const align=innerWidth<768?boxes[0].top<boxes[1].top&&boxes[1].top<boxes[2].top:Math.max(...boxes.map(b=>b.top))-Math.min(...boxes.map(b=>b.top))<2;
          const images=[...day.querySelectorAll('li figure img')].filter(img=>getComputedStyle(img).display!=='none');
          const photoCards=[...care.querySelectorAll('[data-home-care-photo]')];
          const headlineText=document.createRange();headlineText.selectNodeContents(priceHead);
          const cutouts=[...enrollment.querySelectorAll('.home-enrollment-intake [data-first-visit-cutout]')];
          const mobileFull=innerWidth>=768||images.every(img=>{
            const li=img.closest('li'), text=li.querySelector('.daycare-day-copy');
            return img.getBoundingClientRect().bottom<=text.getBoundingClientRect().top+1&&Math.abs(img.getBoundingClientRect().width-text.getBoundingClientRect().width)<2;
          });
          return {intro:(en?intro.nextElementSibling===enrollment:intro.nextElementSibling?.hasAttribute('data-home-approach-preview')&&intro.nextElementSibling.nextElementSibling===enrollment)&&intro.querySelector('img').getBoundingClientRect().bottom<=intro.querySelector('h2').getBoundingClientRect().top+1&&
              intro.querySelector('[data-home-daycare-explanation]')&&!/4 mesiacov|four months|Kde nechať/.test(intro.textContent)&&
              intro.querySelector('h2').textContent===(en?'What is dog daycare?':'Čo je psia škôlka?')&&
              intro.querySelectorAll('[data-home-daycare-explanation] > p').length===2 &&
              intro.querySelector('[data-home-daycare-explanation] > p:nth-of-type(2)').textContent.startsWith(en?'Drop your dog off in the morning':'Ráno psíka privediete') &&
              [...intro.querySelectorAll('[data-home-daycare-explanation] strong')].every(e=>Number(getComputedStyle(e).fontWeight)>=700) &&
              (en || (
                [...intro.querySelectorAll('[data-home-daycare-explanation] > p')].map(e=>e.textContent.trim()).join(' ')==='Je to denné stráženie psíkov v kolektíve pod celodenným dohľadom. V Chvostíkove vítame stredné a veľké psy vrátane šteniatok, ktoré si chcú užiť deň s kamošmi bez rodičov. Ráno psíka privediete, popoludní si ho vyzdvihnete. Na rozdiel od psieho hotela u nás psíkovia neprespávajú. Škôlka môže pomôcť, keď psík potrebuje počas vašej neprítomnosti spoločnosť.' &&
                [...intro.querySelectorAll('[data-home-daycare-explanation] strong')].map(e=>e.textContent).join('|')==='denné stráženie psíkov v kolektíve pod celodenným dohľadom|stredné a veľké psy vrátane šteniatok|u nás psíkovia neprespávajú')),
            steps:rounds.length===3&&rounds.every(r=>!!r.querySelector('p strong'))&&rounds[1].nextElementSibling===rounds[2]&&rounds[2].nextElementSibling?.matches('[data-home-visit-safety]')&&/agres|aggress/.test(rounds[2].nextElementSibling.textContent)&&rounds.every(r=>{const style=getComputedStyle(r);return style.borderTopWidth==='0px'&&style.backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(r.querySelector('h3')).borderBottomWidth==='1px'})&&details.querySelectorAll('[data-home-visit-interest-cta]').length===1&&details.querySelector('[data-home-visit-interest-cta]').getBoundingClientRect().top>=rounds[2].nextElementSibling.getBoundingClientRect().bottom&&
              (en?enrollment.querySelector('[data-home-visit-paw-trail]').querySelectorAll('svg').length===8:
              !enrollment.querySelector('[data-home-visit-paw-trail], [data-first-visit-number], .home-enrollment-visit h3 [aria-hidden]')&&
              getComputedStyle(details.querySelector('[data-home-visit-accent]')).color==='rgb(255, 198, 108)')&&
              /nepekné“ situácie|less pleasant situations/.test(enrollment.querySelector('[data-first-visit-step="2"] p').textContent)&&!enrollment.querySelector('[data-first-visit-step="1"] p'),
            safetyCopyAndSpacing:(()=>{
              const para=details.querySelector('[data-home-visit-safety] p');
              const expected=en?'If your dog shows signs of aggression during the introductory visit, we cannot admit them to the daycare group, for the safety of the dogs and our carers.':'Ak psík počas úvodnej návštevy prejaví známky agresie, pre bezpečnosť psíkov a opatrovateľov ho nemôžeme prijať medzi škôlkarov.';
              const intake=enrollment.querySelector('.home-enrollment-intake');
              const gap=details.getBoundingClientRect().top-intake.getBoundingClientRect().bottom;
              const icon=details.querySelector('[data-home-visit-warning-icon]'), note=para.closest('[data-home-visit-safety]');
              const a=icon?.getBoundingClientRect(),b=para.getBoundingClientRect(),n=note.getBoundingClientRect();
              return !!para&&para.textContent.trim()===expected&&!para.querySelector('strong')&&(en||gap>=(innerWidth>=640?71:63))&&!!icon&&icon.getAttribute('aria-hidden')==='true'&&getComputedStyle(icon).color==='rgb(255, 255, 255)'&&a.right<b.left&&getComputedStyle(para).textAlign==='center'&&Math.abs((b.left+b.right-n.left-n.right)/2)<2;
            })(),
            desktopSafety:(()=>{
              if(innerWidth<1024)return true;
              const note=details.querySelector('[data-home-visit-safety]'), para=note.querySelector('p');
              const s=note.getBoundingClientRect(), p=para.getBoundingClientRect(), cards=rounds.map(row=>row.getBoundingClientRect());
              const text=document.createRange();text.selectNodeContents(para);
              const lines=new Set([...text.getClientRects()].filter(r=>r.height>0).map(r=>Math.round(r.top)));
              const below=s.top>=Math.max(...cards.map(r=>r.bottom));
              if(para.querySelector("strong") || /^(Bezpečnost|Safety at daycare)/i.test(para.textContent.trim()))return false;
              if(en)return below&&Math.abs(s.left-cards[0].left)<2&&Math.abs(s.right-cards[2].right)<2&&lines.size<=3;
              return below&&s.left>cards[0].left+10&&s.right<cards[2].right-10&&
                Math.abs(s.left-cards[0].left-(cards[2].right-s.right))<2&&
                Math.abs(p.top-s.top-(s.bottom-p.bottom))<2&&lines.size>=1&&lines.size<=2;
            })(),
            title:details.querySelector('h2').textContent===(en?'What happens at the introductory dog daycare visit?':'Ako prebieha úvodná návšteva v psej škôlke?'),
            pricing:enrollment.nextElementSibling===price&&price.querySelectorAll('h2').length===1&&price.getAttribute('aria-labelledby')===priceHead.id&&
              priceHead.textContent===(en?'How much does a day at dog daycare cost?':'Koľko stojí deň v psej škôlke?')&&(en||!!priceHead.closest('[data-dog-speech]')),
            timeline:care.previousElementSibling.id===(en?'about':'o-nas')&&(en?care.nextElementSibling===day:care.nextElementSibling?.hasAttribute('data-home-regular-benefits')&&care.nextElementSibling.nextElementSibling===day)&&images.length===(en?3:0)&&day.querySelectorAll('li h3').length===3&&
              new Set(images.map(el=>el.getAttribute('src'))).size===images.length&&images.every(img=>img.getAttribute('alt')&&img.loading==='lazy'&&img.width>0),
            carePhotos:photoCards.length===4&&photoCards.every((img,index)=>{
              const r=img.getBoundingClientRect(),h=img.closest('li').querySelector('h3').getBoundingClientRect();
              const li=img.closest('li'), paragraph=li.querySelector('p'), style=getComputedStyle(img);
              return img.loading==='lazy'&&img.getAttribute('alt')&&img.width>0&&style.objectFit==='contain'&&
                /^(?:50%|center) (?:100%|bottom)$/.test(style.objectPosition)&&Math.abs((r.left+r.right-h.left-h.right)/2)<2&&
                h.top>=r.bottom-1&&h.top-r.bottom<=6&&getComputedStyle(paragraph).textAlign===(en||innerWidth<768?'center':'start')&&
                (en||innerWidth<768||Math.abs(li.querySelector('.daycare-check').getBoundingClientRect().left-h.left)<2)&&
                !!paragraph.querySelector('strong')&&(index===0?style.filter==='saturate(0.88) brightness(1.03)':index===2?style.filter==='brightness(1.14)':style.filter==='none');
            })&&(()=>{
              const rows=[...care.querySelectorAll('li h3')].map(h=>h.getBoundingClientRect());
              if(innerWidth<768)return rows.every((r,i)=>!i||r.top>rows[i-1].bottom&&Math.abs(r.left-rows[0].left)<2);
              if(en&&innerWidth>=1024)return Math.max(...rows.map(r=>r.top))-Math.min(...rows.map(r=>r.top))<2;
              return Math.abs(rows[0].top-rows[1].top)<2&&Math.abs(rows[2].top-rows[3].top)<2&&rows[2].top>rows[0].top&&
                Math.abs(rows[0].left-rows[2].left)<2&&Math.abs(rows[1].left-rows[3].left)<2&&rows[1].left>rows[0].right&&
                rows.every(r=>Math.abs(r.width-rows[0].width)<2);
            })(),
            healthCare:(()=>{const row=care.querySelector('[data-home-care-health]');return !!row&&row===care.querySelector('li:last-child')&&row.querySelector('h3')?.textContent.trim()===(en?'We look after your dog’s health':'Dbáme aj na zdravie')&&row.querySelector('img')?.getAttribute('src').includes('daycare-intro-campaign')&&(en?/allergies.*chronic.*treats/.test(row.textContent):/alergiu.*chronické.*maškrty/.test(row.textContent)&&['Zapíšeme to do jeho preukazu','ktoré maškrty mu môžeme ponúknuť','na čo si počas dňa dať pozor'].every(phrase=>[...row.querySelectorAll('p strong')].some(s=>s.textContent===phrase)));})(),
            timelineEmphasis:en||[...day.querySelectorAll('.daycare-day-copy')].every(box=>!!box.querySelector('strong')),
            mobileFinish:en||(
              (innerWidth>=640||headlineText.getClientRects().length===1)&&
              (innerWidth>=768||cutouts.every(img=>img.getBoundingClientRect().height>=125&&img.getBoundingClientRect().bottom<=img.closest('li').querySelector('h3').getBoundingClientRect().top+1))&&
              !day.querySelector('.daycare-day-time')&&
              /prechádzky v okolí škôlky/.test(day.textContent)&&/nakrájanú zeleninu/.test(day.textContent)&&
              photoCards.slice(0,3).every(img=>/home-care-.*-cutout/.test(img.getAttribute('src')))&&
              /aby neprerástla do konfliktu/.test(care.querySelector('li').textContent)&&
              care.querySelector('li:nth-child(3) p').textContent==='Počas dňa na vášho psíka dávame pozor. Ak sa niečo stane alebo si všimneme niečo nezvyčajné, hneď vám zavoláme.'&&
              document.querySelectorAll('#o-nas [data-home-owner-trust]').length===1)&&
              !document.querySelector((en?'#about':'#o-nas')+' [data-hero-benefits]'),
            homeTrustSurfaces:(()=>{
              const trust=document.querySelector('[data-home-owner-trust]'), mark=trust.querySelector('[data-home-trust-mark]');
              const quote=trust.querySelector('[data-owner-quote]'),signature=trust.querySelector('[data-owner-signature]');
              const cards=[...document.querySelectorAll((en?'#requirements':'#podmienky')+' [role="region"] > article')];
              const inquiry=[...document.querySelectorAll('[data-home-inquiry-card]')];
              return mark?.getAttribute('aria-hidden')==='true'&&mark.tagName.toLowerCase()==='svg'&&mark.querySelectorAll('g ellipse').length===4&&
                quote?.textContent===(en?'“We know it isn’t easy to leave your dog with someone else. We want you to leave us with peace of mind, knowing your dog is in good hands.”':'„Vieme, že zveriť svojho psíka niekomu inému nie je len tak. Chceme, aby ste od nás odchádzali s pokojom a vedeli, že váš psík je v dobrých rukách.“')&&signature?.textContent===(en?'Adriana, Marek and our four-legged companions':'Adriana, Marek a naši štvornohí parťáci')&&getComputedStyle(signature).color==='rgb(147, 67, 105)'&&getComputedStyle(trust).textAlign==='center'&&
                cards.length===5&&cards.every(card=>getComputedStyle(card).backgroundColor==='rgb(255, 253, 250)'&&getComputedStyle(card.querySelector('h3')).color==='rgb(147, 69, 0)')&&
                inquiry.length===2&&inquiry.every(card=>getComputedStyle(card).backgroundColor==='rgba(255, 252, 248, 0.94)'&&getComputedStyle(card,'::after').backgroundImage.includes('rgb(186, 100, 142)')&&getComputedStyle(card,'::after').pointerEvents==='none'&&getComputedStyle(card).borderTopColor==='rgba(0, 0, 0, 0)');
            })(),
            centeredAbout:(()=>{const el=document.querySelector(en?'#about':'#o-nas'), intro=el.querySelector('[data-about-intro]'), text=el.querySelector('[data-about-expanded]'), trust=el.querySelector('[data-home-owner-trust]'), photo=el.querySelector('img');return !!intro&&!!trust&&getComputedStyle(intro).textAlign==='center'&&getComputedStyle(text).textAlign==='center'&&!!(intro.compareDocumentPosition(photo)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(photo.compareDocumentPosition(text)&Node.DOCUMENT_POSITION_FOLLOWING)&&(!en||['four dogs','Chvostíkovo dog daycare','our second year'].every(t=>intro.textContent.includes(t)));})(),
            mobileFull,align,noOverflow:document.documentElement.scrollWidth<=innerWidth+2};
        },{en});
        if(Object.values(content).some(v=>!v))throw Error('Localized enrollment, semantic pricing H2 and daycare timeline '+route+' '+width+': '+JSON.stringify(content));
        const first=section.locator('[data-first-visit-step="1"]');
        const contactHeading=first.locator('h3');
        const contactText=await contactHeading.evaluate(el=>[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim());
        if(await contactHeading.count()!==1||await first.locator('p').count()!==0||contactText!==(en?'Call us or fill in the form.':'Zavolajte nám alebo vyplňte formulár.'))throw Error('Retain single, non-duplicated first contact heading '+route);
        const noFee=section.locator('[data-first-visit-step="2"] strong').last();
        if(await noFee.textContent()!==(en?'The introductory visit is free.':'Úvodná návšteva je bezplatná.'))throw Error('Retain emphasized no-fee visit '+route);
      }else if(!paid){
      const copy=await section.locator('[data-first-visit-step="1"] p').allTextContents();
      if(copy.length!==2||copy[0]!== (en?'Call us or fill in the form.':'Zavolajte nám alebo vyplňte formulár.')||!/difficult situations|náročné situácie/.test(copy[1]))throw Error('First contact paragraphs '+route);
      const visitPrice=section.locator('[data-first-visit-step="2"] p');
      if(await visitPrice.count()!==2 || await visitPrice.first().locator('strong').textContent()!==(en?'The introductory visit is free.':'Úvodná návšteva je bezplatná.'))throw Error('Introductory visit pricing must use a separate emphasized sentence '+route);
      if(!en&&await section.locator('[data-first-visit-step="3"] h3').getByText('Zo psíka sa stane škôlkár',{exact:true}).count()!==1)throw Error('Use Zo psíka on every Slovak first-visit step');
      const nextStep=await section.locator('[data-first-visit-step="3"] p').textContent();
      if(!(en?/book their first day/.test(nextStep):/rezervovať prvý deň/.test(nextStep)))throw Error('Admission follows through to first day '+route);
      }
      const visuals=await section.locator('[data-first-visit-step]').evaluateAll(steps=>steps.map(step=>{const img=step.querySelector('[data-first-visit-cutout]'),n=step.querySelector('h3 [data-first-visit-number]');return [img?.getAttribute('alt')||'',img?getComputedStyle(img).objectFit:'',img?parseFloat(getComputedStyle(img).borderTopLeftRadius):-1,n?.textContent];}));
      if(!paid&&(visuals.length!==3||!visuals.every(([alt,fit,radius,n],i)=>alt&&fit==='contain'&&radius===0&&
        n===(route==='/'?undefined:String(i+1).padStart(2,'0')))))throw Error('First visit cutout and route-specific step-badge contract '+route);
      const phone=section.locator('[data-first-visit-step="1"] [data-first-visit-phone]');
      if(await phone.count())throw Error('First-visit instructions must not duplicate the number from Monty/Contact '+route);
      }
      if(route!=='/test-aria/'){
        const hours=page.locator('[data-daycare-visit-hours]');
        const retiredHours=await page.locator('[data-single-visit-age],[data-home-opening-hours]').count();
        if(retiredHours)throw Error('Retired age or opening hours inside a price card '+route);
        // EN HOME follows the approved shared price section: hours stay in Contact, not prices.
        if(await hours.count())throw Error('Daycare hours belong in Contact, without duplication in prices '+route);
        const footer=page.locator('footer');
        const footerHours=footer.getByText(en?'Daycare by reservation':'Škôlka na rezerváciu',{exact:true});
        if(await footerHours.count()!==1||!await footer.getByText('7:00 – 17:00',{exact:true}).isVisible())throw Error('Bilingual daycare-by-reservation and opening hours in footer '+route);
      }
      const dante=page.locator('[data-pricing-dante]');
      if(route==='/'){
        if(await dante.count()!==1)throw Error('One Dante portrait at Slovak HOME prices');
        const image=dante.getByAltText('Dante',{exact:true});
        await image.scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>document.querySelector('[data-pricing-dante] img')?.naturalWidth===660&&!!document.querySelector('[data-pricing-dante] [data-dog-speech-outline]'),null,{timeout:10000});
        const scene=await dante.evaluate(async el=>{
          const img=el.querySelector('img'), bubble=el.querySelector('.pricing-dante__bubble'), copy=el.querySelector('[data-pricing-dante-copy]');
          await img.decode();
          await document.fonts.ready;
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          const a=img.getBoundingClientRect(), b=bubble.getBoundingClientRect(), s=getComputedStyle(bubble);
          const marker=bubble.querySelector('.dog-speech__marker'), outline=bubble.querySelector('[data-dog-speech-outline]');
          const path=outline.getAttribute('d');
          const junction=/Q [0-9.]+ [0-9.]+ [0-9.]+ ([0-9.]+) V ([0-9.]+) C .*? V ([0-9.]+) Q/.exec(path);
          const slimJoin=/V ([0-9.]+) C .*? C [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ ([0-9.]+) V [0-9.]+ Q/.exec(path);
          const seamFree=!!junction&&+junction[1]>=+junction[2]&&+junction[2]>=+junction[3]&&!!slimJoin&&+slimJoin[1]-+slimJoin[2]<=11.1;
          const tipY=b.top+marker.offsetTop-4, mouthY=a.top+.322*a.height;
          const tipX=b.left-marker.offsetWidth;
          const canvas=document.createElement('canvas');
          canvas.width=img.naturalWidth; canvas.height=img.naturalHeight;
          const ctx=canvas.getContext('2d',{willReadFrequently:true}); ctx.drawImage(img,0,0);
          const scanY=Math.round((tipY-a.top)*img.naturalHeight/a.height);
          let silhouetteX=a.left;
          for(let y=Math.max(0,scanY-12);y<=Math.min(img.naturalHeight-1,scanY+12);y++){
            const row=ctx.getImageData(0,y,img.naturalWidth,1).data;
            for(let x=img.naturalWidth-1;x>=0;x--)if(row[x*4+3]>110){
              silhouetteX=Math.max(silhouetteX,a.left+x*a.width/img.naturalWidth); break;
            }
          }
          const glass=getComputedStyle(bubble.querySelector('.dog-speech__glass'));
          const speechLabel=()=>copy.tagName==='H2'&&el.closest('section').getAttribute('aria-labelledby')===copy.id;

          return {full:img.naturalWidth===660&&Math.abs(a.width/a.height-img.naturalWidth/img.naturalHeight)<.015,
            contained:a.left>=0&&b.right<=innerWidth+1&&copy.scrollWidth<=copy.clientWidth+1,
            layer:Number(s.zIndex)>Number(getComputedStyle(img).zIndex),
            overlap:innerWidth<640?a.right-b.left>2&&a.right-b.left<40:a.right<=b.left,
            glass:(glass.backdropFilter||glass.webkitBackdropFilter||'').includes('blur(12px)'),
            compact:speechLabel()&&b.height-copy.getBoundingClientRect().height<=32,
            rounded:parseFloat(s.borderRadius)>=20&&outline.getAttribute('fill').startsWith('url(')&&getComputedStyle(img).filter.includes('drop-shadow'),
            tail:(innerWidth>=640?Math.abs(tipY-mouthY)<16:marker.offsetWidth>=10&&Math.abs(tipY-mouthY)<5&&tipX>=silhouetteX-1&&tipX-silhouetteX<8&&parseFloat(s.fontSize)<=13)&&seamFree&&path.endsWith('Z')&&outline.parentElement.querySelectorAll(':scope > path').length===1,
            originalPricing:el.nextElementSibling?.querySelectorAll('[data-home-price-card]').length===2&&!el.querySelector('[data-daycare-visit-hours],[data-pass-attendance]'),
            ownerCopy:copy.innerText.replace(/\s+/gu,' ').trim()==='Koľko stojí deň v psej škôlke?'&&Number(getComputedStyle(copy).fontWeight)>=750&&a.width<=(innerWidth>=640?167:150)};
        });
        if(Object.values(scene).some(ok=>!ok))throw Error('Dante pricing portrait or bubble '+JSON.stringify(scene));
        const falco=page.locator('#steniatka');
        if(await falco.getByRole('heading',{name:'Máte šteniatko?',exact:true}).count()!==1 || await falco.locator('[data-home-puppy-lead] strong').count()!==2)throw Error('Falco before admission with visible heading and emphasized copy');
      }else if(route==='/psia-skolka-kosice/'){
        if(await dante.count()!==1||(await dante.locator('[data-pricing-dante-copy]').innerText()).replace(/\s+/gu,' ').trim()!=='Koľko stojí deň v škôlke?')throw Error('One shared Dante pricing prompt on '+route);
      }else if(en){
        if(await dante.count()!==1)throw Error('One shared Dante portrait at English HOME prices');
        const image=dante.getByAltText('Dante',{exact:true});
        await image.scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>document.querySelector('[data-pricing-dante] img')?.naturalWidth===660&&!!document.querySelector('[data-pricing-dante] [data-dog-speech-outline]'),null,{timeout:10000});
        const scene=await dante.evaluate(async el=>{
          const img=el.querySelector('img'),bubble=el.querySelector('.pricing-dante__bubble'),copy=el.querySelector('[data-pricing-dante-copy]');
          await img.decode();await document.fonts.ready;
          const a=img.getBoundingClientRect(),b=bubble.getBoundingClientRect();
          return {asset:img.naturalWidth===660&&img.naturalHeight===880&&Math.abs(a.width/a.height-img.naturalWidth/img.naturalHeight)<.015,
            contained:a.left>=0&&b.right<=innerWidth+1&&copy.scrollWidth<=copy.clientWidth+1,
            layer:Number(getComputedStyle(bubble).zIndex)>Number(getComputedStyle(img).zIndex),
            label:copy.tagName==='H2'&&el.closest('section').getAttribute('aria-labelledby')===copy.id,
            copy:copy.innerText.trim()==='How much does a day at dog daycare cost?'&&Number(getComputedStyle(copy).fontWeight)>=750,
            pricing:el.nextElementSibling?.querySelectorAll('[data-home-price-card]').length===2&&!el.querySelector('[data-daycare-visit-hours],[data-pass-attendance]')};
        });
        if(!Object.values(scene).every(Boolean))throw Error('English HOME Dante pricing portrait or bubble '+JSON.stringify(scene));
      }else if(await dante.count())throw Error('Dante art must not change TEST prices');
      if(route==='/'||route==='/psia-skolka-kosice/'){
        await assertDaycarePricingBenefits(dante,route);
      }


      if(brandPreviewCandidate&&route!=='/test-aria/'){
        // Earlier clicks leave a real desktop pointer position. After layout
        // changes or scrolling it can hover a pricing CTA without a new move.
        // Compare resting styles before testing the deliberate hover and press.
        await page.mouse.move(0,0);
        const pricing= await page.locator('.daycare-price-grid').evaluate(grid=>{
          const cards=[...grid.querySelectorAll('.daycare-price-card')];
          const taxi=grid.nextElementSibling,image=taxi?.querySelector('img');
          const boxes=cards.map(card=>card.getBoundingClientRect());
          const ctas=cards.map(card=>card.querySelector('[data-daycare-price-cta]'));
          const singleApplication=grid.hasAttribute('data-home-single-application'), application=grid.parentElement.querySelector('[data-home-pricing-application-cta]');
          const style=el=>getComputedStyle(el);
          const isEn=document.documentElement.lang==='en';
          return {equal:boxes.length===2&&Math.abs(boxes[0].bottom-boxes[1].bottom)<2&&boxes[0].right<=boxes[1].left,
            benefits:cards.every(card=>card.querySelector('li:nth-child(2) strong')?.textContent===(isEn?'A family environment':'Rodinné prostredie')&&card.querySelectorAll('[data-price-app-booking]').length===((card.dataset.plan==='pass'||singleApplication)?1:0)&&card.querySelectorAll('[data-pass-app-benefit]').length===(card.dataset.plan==='pass'?1:0)&&[...card.querySelectorAll('li')].every(li=>li.querySelector('strong'))),
            neutralCta:singleApplication?!!application&&!application.matches(':hover,:active'):ctas.every(c=>c&&!c.matches(':hover,:active')),
            sameCta:singleApplication?ctas.every(c=>!c)&&!!application&&application.getBoundingClientRect().height>=44&&application.scrollWidth<=application.clientWidth+1&&application.getBoundingClientRect().top>=taxi.getBoundingClientRect().bottom&&Math.abs((application.getBoundingClientRect().left+application.getBoundingClientRect().right-grid.getBoundingClientRect().left-grid.getBoundingClientRect().right)/2)<3:ctas.length===2&&ctas.every(c=>c.clientHeight>=42&&style(c).backgroundColor===style(ctas[0]).backgroundColor&&c.scrollWidth<=c.clientWidth+1&&(()=>{const arrow=c.querySelector('.daycare-price-cta-arrow'),r=arrow.getBoundingClientRect();return style(arrow).backgroundColor==='rgb(184, 46, 127)'&&style(arrow).borderRadius==='50%'&&Math.abs(r.width-r.height)<2;})()),
            passTotal:(()=>{
              const pass=cards.find(card=>card.dataset.plan==='pass'), badge=pass?.querySelector('.daycare-price-total'),
                title=pass?.querySelector('h3'),amount=pass?.querySelector('.daycare-price-amount'),
                panel=pass?.querySelector('[data-pass-app-benefit]'),included=pass?.querySelector('[data-daycare-included]');
              if(!pass||!badge||!title||!amount||!panel||!included)return false;
              const box=pass.getBoundingClientRect(),r=badge.getBoundingClientRect(),ribbon=badge.firstElementChild,
                heading=title.getBoundingClientRect(),label=included.querySelector('h4')?.textContent;
              return style(badge).position==='absolute'&&ribbon&&new DOMMatrix(style(ribbon).transform).b>0&&
                style(ribbon).backgroundColor==='rgb(184, 46, 127)'&&style(badge).color==='rgb(255, 255, 255)'&&
                style(title).color==='rgb(255, 255, 255)'&&style(amount).color===(grid.closest('[data-price-pass-apricot]')?'rgb(112, 48, 84)':'rgb(255, 255, 255)')&&
                style(amount).backgroundColor==='rgba(0, 0, 0, 0)'&&Math.abs(r.right-box.right)<1&&Math.abs(r.top-box.top)<1&&
                heading.top>=r.top+r.height*.54&&panel.matches('li')&&panel.parentElement.parentElement===included&&
                panel===panel.parentElement.lastElementChild&&style(panel).backgroundColor==='rgba(0, 0, 0, 0)'&&
                style(panel).boxShadow==='none'&&panel.scrollWidth<=panel.clientWidth+1&&
                label===(isEn?'Included with every visit':'Čo je v cene zahrnuté:')&&
                (isEn?/200\s*€\s*·\s*10 visits/:/200\s*€\s*·\s*10 vstupov/).test(badge.textContent)&&
                !pass.querySelector('[data-home-best-value],[data-lead-best-value]');
            })(),
            decor:grid.querySelectorAll('.daycare-price-paws svg').length===4&&cards.every(card=>style(card).boxShadow!=='none'),
            taxi:!!image&&style(taxi).backgroundColor==='rgb(255, 205, 140)'&&image.getBoundingClientRect().top>=Math.max(...boxes.map(b=>b.bottom)),
            taxiTextFits:!image||[...taxi.querySelectorAll('h3,p')].every(el=>el.getBoundingClientRect().right<=image.getBoundingClientRect().left-8)};
        });
        if(!Object.values(pricing).every(Boolean))throw Error('Polished pricing at '+route+' '+width+' '+JSON.stringify(pricing));
        if((route==='/'||route==='/en/dog-daycare-kosice/')&&width<1024){
          await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          await page.waitForFunction(()=>{
            const bar=document.querySelector('[data-one-row-dock] .mobile-dock-bar'),chip=bar?.querySelector('[aria-current="location"]');
            if(!chip||chip!==bar.querySelector('.mobile-dock-item'))return false;
            const a=bar.getBoundingClientRect(),b=chip.getBoundingClientRect();
            return Math.abs((b.left-a.left)-(b.top-a.top))<=1 &&
              Math.abs((a.bottom-b.bottom)-(b.top-a.top))<=1 &&
              (bar.closest('[data-seven-item-dock]')?b.height>=44&&b.height<=60&&[...bar.querySelectorAll('.mobile-dock-item')].filter(el=>el.getBoundingClientRect().width>0).every(el=>Math.abs(el.getBoundingClientRect().height-b.height)<=1):Math.abs(b.height-(document.documentElement.lang==='en'?44:46))<=1);
          },null,{timeout:3500}).catch(async cause=>{
            const geometry=await page.locator('[data-one-row-dock] .mobile-dock-bar').evaluate(bar=>{
              const a=bar.getBoundingClientRect(),b=bar.querySelector('[aria-current="location"]')?.getBoundingClientRect();
              return b&&{left:b.left-a.left,top:b.top-a.top,bottom:a.bottom-b.bottom,height:b.height};
            });
            throw new Error('Mobile HOME dock active-chip height or inset '+route+' '+width+' '+JSON.stringify(geometry),{cause});
          });
        }
        if(width===390&&route==='/'){
          const primary=page.locator('#top .hero-cta-primary:visible').first();
          const gesture={pointerType:'touch',pointerId:721,isPrimary:true};
          await primary.dispatchEvent('pointerdown',gesture);
          try{
            if(await primary.getAttribute('data-cta-touch-pressed')!==''||
               await primary.evaluate(el=>getComputedStyle(el).transform!=='none'||!getComputedStyle(el).boxShadow.includes('inset')))
              throw Error('A touch must show stationary press feedback under reduced motion');
          }finally{await primary.dispatchEvent('pointercancel',gesture);}
          if(await primary.getAttribute('data-cta-touch-pressed')!==null)throw Error('Cancelled touch left a permanent CTA press state');
          if(await page.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine)').matches))
            throw Error('The mobile CTA fixture must use a coarse pointer without hover');
          await page.emulateMedia({reducedMotion:'no-preference'});
          try{
            await primary.dispatchEvent('pointerdown',gesture);
            await waitForFixtureSample(
              ()=>primary.evaluate(el=>el.hasAttribute('data-cta-touch-pressed')&&
                new DOMMatrixReadOnly(getComputedStyle(el).transform).a<.985),
              3000,'Mobile HOME CTA did not show animated touch press feedback',
            );
          }finally{
            await primary.dispatchEvent('pointercancel',gesture);
            await page.emulateMedia({reducedMotion:'reduce'});
          }
          if(await primary.getAttribute('data-cta-touch-pressed')!==null)throw Error('Mobile CTA did not reset after cancelling the animated press');
        }
        if(width===1440){
          const priceCta=paid?'.daycare-price-grid [data-daycare-price-cta="single"]':'[data-home-pricing-application-cta]';
          const controls=[priceCta];
          for (const selector of controls) {
            const cta=page.locator(selector).first();
            // Test real pointer feedback in both user motion preferences. Changing
            // the preference after hover can retain a stale WebKit transform or
            // move the long page underneath the native pointer. Keep the existing
            // journey in reduced-motion and navigate a fresh page for animation.
            const centerAndHover=async (target)=>{
              await centerFixtureControl(target);
              const point=await target.evaluate(el=>{
                const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                const hit=document.elementFromPoint(x,y);
                return {x,y,ready:x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&!!hit&&el.contains(hit)};
              });
              if(!point.ready)throw Error('Desktop pricing CTA is not a native hit target: '+route+' '+selector+' '+JSON.stringify(point));
              await target.page().mouse.move(point.x,point.y);
            };
            const priorScroll=await page.evaluate(()=>{
              const root=document.documentElement;
              const prior=[root.style.getPropertyValue('scroll-behavior'),root.style.getPropertyPriority('scroll-behavior')];
              root.style.setProperty('scroll-behavior','auto','important');
              return prior;
            });
            try{
              await centerAndHover(cta);
              if(await cta.evaluate(el=>!el.matches(':hover')||getComputedStyle(el).transform!=='none'))throw Error('Reduced motion must keep the actual hovered CTA still '+route+' '+selector);
            }finally{
              await page.mouse.move(0,0);
              await page.evaluate(prior=>{
                const root=document.documentElement;
                if(prior[0])root.style.setProperty('scroll-behavior',prior[0],prior[1]);
                else root.style.removeProperty('scroll-behavior');
              },priorScroll);
            }
            const motionPage=await context.newPage();
            try{
              await motionPage.emulateMedia({reducedMotion:'no-preference'});
              await motionPage.goto(new URL(route,base).href,{waitUntil:'load'});
              // Wait for the real route hydration marker before scrolling; otherwise
              // the router can restore initial scroll to 0 during the hover/press.
              await motionPage.locator(paid?'[data-public-aria-ready=true]':'[data-hydrated=true]').first().waitFor({state:'attached'});
              const motionCta=motionPage.locator(selector).first();
              await motionCta.waitFor({state:'visible'});
              await motionPage.evaluate(()=>document.fonts.ready);
              await motionPage.evaluate(()=>document.documentElement.style.setProperty('scroll-behavior','auto','important'));
              await centerAndHover(motionCta);
              await waitForFixtureSample(()=>motionCta.evaluate(el=>{
                const t=getComputedStyle(el).transform;
                return el.matches(':hover')&&t!=='none'&&new DOMMatrixReadOnly(t).a>1.009;
              }),3000,`Desktop pricing CTA did not animate on hover: ${route} ${selector}`);
              await motionPage.mouse.down();
              try{
                await waitForFixtureSample(()=>motionCta.evaluate(el=>{
                  const t=getComputedStyle(el).transform;
                  return el.matches(':active')&&t!=='none'&&new DOMMatrixReadOnly(t).a<.985;
                }),3000,`Desktop pricing CTA did not animate on press: ${route} ${selector}`);
              }finally{await motionPage.mouse.move(0,0);await motionPage.mouse.up();}
              if(await motionPage.locator('[data-form-dialog]').count())throw Error('Testing CTA press must not leave the enquiry open '+route);
            }finally{await motionPage.close();}
          }
          if(await page.locator('[data-form-dialog]').count())throw Error('Testing CTA press must not leave the enquiry open '+route);
        }
      }
      if(width===390&&brandPreviewCandidate&&route!=='/test-aria/'){
        const cards=page.locator('.daycare-price-grid');
        const hero=page.locator('main h1[data-marketing-hero-title]:visible').first();
        if(!(await hero.evaluate(el=>getComputedStyle(el).fontFamily.includes('Plus Jakarta Sans'))))
          throw Error('Preserve the current Hero font '+route);
        const heroTracking=await hero.evaluate(el=>{const style=getComputedStyle(el);return parseFloat(style.letterSpacing)/parseFloat(style.fontSize);});
        if(Math.abs(heroTracking+.04)>.002)throw Error('Large heading tracking '+route+' '+heroTracking);
        const typography=await page.locator('main[data-marketing-section-rhythm="refined"]').evaluate(main=>{
          const excluded='[data-lead-form-intro], [data-monty-visit-title], [data-lead-form-shell] *, [data-puppy-checker-callout] *, [role="dialog"] *';
          const headings=[...main.querySelectorAll('h1,h2,h3,h4,h5,h6')]
            .filter(el=>el.getClientRects().length&&el.textContent.trim());
          const jakarta=el=>getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g,'')==='Plus Jakarta Sans';
          return {
            editorial:headings.filter(el=>!el.matches(excluded)).length,
            wrong:headings.filter(el=>jakarta(el)===el.matches(excluded)).map(el=>el.textContent.trim()),
            smallTracking:headings.filter(el=>el.matches('h2.section-title,h3.section-title')&&!el.matches(excluded+', [data-aria-review-proof], [data-pricing-dante-heading] h2')).map(el=>{const style=getComputedStyle(el);return [el.textContent.trim(),parseFloat(style.letterSpacing)/parseFloat(style.fontSize)]}),
          };
        });
        if(typography.editorial<3||typography.wrong.length)
          throw Error('Display font only on editorial headings '+route+' '+JSON.stringify(typography));
        if(!typography.smallTracking.length||!typography.smallTracking.some(([,tracking])=>Math.abs(tracking+.03)<.002))throw Error('Missing agreed section-heading tracking '+route+' '+JSON.stringify(typography.smallTracking));
        if(paid){
          for(const plan of ['single','pass']){
            const control=cards.locator('[data-daycare-price-cta="'+plan+'"]');
            await activateFixtureControl(control);
            await page.waitForFunction(()=>location.hash==='#aria-hero-form'&&document.activeElement?.id==='aria-hero-form');
            if(await page.getByRole('dialog').count()||await page.locator('main [data-lead-step-form]').count()!==1)throw Error('Paid pricing must use the single inline form '+plan);
          }
        } else if(home){await assertSkHomeApplicationNavigation(page,'[data-home-pricing-application-cta]');}
        else {
          const enquiry=page.locator('[data-form-dialog="simple-v300"]');
          for(const [selector,application] of [['[data-home-visit-interest-cta]',false],['[data-home-pricing-application-cta]',true]]){
            const control=page.locator(selector);
            if(route==='/'&&application){await assertSkHomeApplicationNavigation(page,selector);continue;}
            await activateFixtureControl(control);
            await enquiry.waitFor({state:'visible'});
            if(await enquiry.locator('form').count()!==1 || (await enquiry.locator('[data-application-form]').count()===1)!==application)
              throw Error('HOME contextual action must open its intended native form '+route+' '+selector);
            await enquiry.getByRole('button',{name:'Close',exact:true}).click();
            await enquiry.waitFor({state:'hidden'});
            if(!await control.evaluate(el=>document.activeElement===el))throw Error('HOME contextual action must restore focus '+route+' '+selector);
          }
        }
      }
      if(home){
        if(!en){const contact=page.locator('#kontakt');if(await contact.locator('[data-monty-contact]').count()||await contact.locator('a[href="tel:+421951069395"]').count()!==1||await page.locator('main [data-lead-step-form]').count())throw Error('SK main retains native Contact phone but no duplicate Monty or enrolment lead form');}
        else if(await page.locator('#contact a[href="tel:+421951069395"]').count()!==1||await page.locator('main [data-lead-step-form], [data-first-visit-inline-form], [data-home-friendship-form]').count())throw Error('EN retains native footer Contact phone and existing contact modal, no duplicated bottom lead');
        await assertSkHomeApplicationNavigation(page,'[data-home-final-application] a');
        await assertSkHomeApplicationNavigation(page,'[data-home-friendship-cta]');
        if(width>=1024)await assertSkDesktopApplicationHandoff(page);
      }else{
      await page.goto(new URL(route+'#'+targetId,base).href,{waitUntil:'domcontentloaded'});
      const inFirstVisitViewport=el=>{
        const b=el.getBoundingClientRect();return b.height>0&&b.top>=-2&&b.top<innerHeight*0.55;
      };
      await waitForFixtureSample(
        ()=>page.locator('#'+targetId).evaluate(inFirstVisitViewport),
        6500,'First-visit form target not in viewport',
      ).catch(async cause=>{
        const position=await page.locator('#'+targetId).evaluate(el=>({top:el.getBoundingClientRect().top,scrollY,hash:location.hash})).catch(()=>null);
        throw Error('First-visit fragment does not reach the form: '+route+' '+width+' '+JSON.stringify(position),{cause});
      });
      if(route==='/psia-skolka-kosice/'){
        await page.goto(new URL(route+'#lead-friendship-form',base).href,{waitUntil:'domcontentloaded'});
        await waitForFixtureSample(
          ()=>page.locator('#aria-first-visit-form').evaluate(inFirstVisitViewport),
          6500,'Paid friendship form target not in viewport',
        );
      }
      if(route==='/'&&width>=1024){
        const desktopDialog=await openHomeDesktopVisit(page);
        const desktop=await page.evaluate(()=>{
          const hero=document.querySelector('[data-form-dialog="simple-v300"]');
          const caps=['#prva-navsteva-form [data-lead-form-shell]','#informujte-sa [data-lead-form-shell]','[data-home-friendship-form]'].map(q=>document.querySelector(q).getBoundingClientRect().width);
          const eyebrow=document.querySelector('[data-aria-friendship-card] p');
          return !hero.querySelector('img')&&hero.getBoundingClientRect().width<innerWidth*.58&&caps.every(w=>w>=700&&w<=768)&&getComputedStyle(eyebrow).textAlign==='center';
        });
        if(!desktop)throw Error('Desktop HOME form width or application label alignment');
        await closeHomeDesktopVisit(page,desktopDialog);
      }
      const form=target.locator('form').first();
      await form.waitFor({state:'visible',timeout:6000});
      const headingText=en?'Free introductory visit':route==='/test-aria/'?'Máte záujem o návštevu?':'Bezplatná úvodná návšteva';
      if(await target.getByRole('heading',{name:headingText}).count()!==1 || route!=='/test-aria/'&&await target.getByRole('heading',{name:headingText}).isHidden())throw Error('Wrong visit enquiry heading '+route);
      const montySelectors=route==='/'?['#prva-navsteva-form [data-monty-contact="home-first-visit"]','#informujte-sa [data-monty-contact="home-contact"]']
        :paid?['#aria-hero-form [data-monty-contact="paid-hero"]']
        :[];
      if(await page.locator('[data-monty-contact]').count()!==montySelectors.length)throw Error('Monty must be isolated to approved SK contact forms '+route);
      if(route==='/psia-skolka-kosice/')await openPaidHeroEnquiry(page);
      for(const selector of montySelectors){
        const monty=page.locator(selector);
        const withPhone=!selector.includes('paid-first-visit');
        const montyPhone=monty.getByRole('link',{name:'+421 951 069 395'});
        if(await monty.count()!==1||await montyPhone.count()!==(withPhone?1:0)||
          withPhone&&await montyPhone.getAttribute('href')!=='tel:+421951069395')throw Error('Monty telephone placement '+route);
        if(await monty.getByRole('heading',{name:'Bezplatná úvodná návšteva',exact:true}).count()!==1)
          throw Error('Monty owns the visit title '+route);
        await monty.locator('[data-dog-speech-outline]').waitFor({state:'attached'});
        const shape=await monty.evaluate(el=>{
          const p=el.querySelector('[data-dog-speech-outline]'), question=el.querySelector('.monty-contact__question'), call=el.querySelector('.monty-contact__call'), label=call?.querySelector('span'), phone=call?.querySelector('a');
          const next=call?.nextElementSibling;
          if(!p||!question)return false;
          if(!call)return p.getAttribute('d').endsWith('Z')&&
            question.textContent==='Chcete nás s vaším psíkom spoznať?'&&
            question.nextElementSibling?.textContent==='Vyplňte krátky nezáväzný formulár nižšie.'&&
            el.querySelector('.monty-contact__dog').getBoundingClientRect().height>=(innerWidth>=640?170:102);
          if(!label||!phone||!next)return false;
          const a=label.getBoundingClientRect(),b=phone.getBoundingClientRect(),row=call.getBoundingClientRect();
          return p.getAttribute('d').endsWith('Z')&&p.parentElement.querySelectorAll(':scope > path').length===1
            &&question.textContent==='Chcete nás s vaším psíkom spoznať?'&&getComputedStyle(question).color==='rgb(23, 23, 23)'
            &&[a,b].every(box=>box.left>=row.left-1&&box.right<=row.right+1)
            &&((a.right<=b.left&&Math.abs((a.top+a.bottom)-(b.top+b.bottom))<3)||(a.width+b.width+parseFloat(getComputedStyle(call).columnGap)>row.width-1&&a.bottom<=b.top+1))
            &&b.height>=44&&phone.firstElementChild.getBoundingClientRect().height<=30
            &&parseFloat(getComputedStyle(phone.firstElementChild).borderTopLeftRadius)<=9
            &&label.textContent==='Môžete nám zavolať na'&&next.textContent==='alebo vyplniť nezáväzný formulár nižšie.'&&next.getBoundingClientRect().top>=row.bottom-1
            &&el.querySelector('.monty-contact__dog').getBoundingClientRect().height>=(innerWidth>=640?170:102);
        });
        if(!shape)throw Error('Monty requires one outline, dark title and compact inline phone '+route+' '+width);
        const formLayout=await monty.evaluate(el=>{
          const card=el.parentElement.querySelector('[data-lead-form-shell]');
          const dog=el.querySelector('img')?.getBoundingClientRect(), shell=card?.getBoundingClientRect();
          return Boolean(card && dog && shell && dog.bottom>=shell.top+3 &&
            !card.querySelector('[data-lead-form-intro],[data-visit-form-call]') &&
            card.querySelector('[data-lead-step-progress]')?.getBoundingClientRect().height>8);
        });
        if(!formLayout)throw Error('Monty paws must overlap the form and not repeat its intro '+route+' '+width);
        if(width===390&&brandPreviewCandidate&&withPhone){
          const phone=monty.locator('a[href^="tel:"]');
          const source='monty_'+(await monty.getAttribute('data-monty-contact')).replace(/-/g,'_')+'_phone';
          const requests=[];
          const pattern='**/functions/v1/website-landing-event';
          const intercept=async requestRoute=>{
            const request=requestRoute.request();
            if(request.method()==='POST'){
              const payload=request.postDataJSON();
              if(payload.event_name)requests.push(payload);
            }
            return requestRoute.fulfill({status:200,json:{},
              headers:{'Access-Control-Allow-Origin':new URL(base).origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'}});
          };
          // Test only against the candidate and a mocked collector. Observe
          // defaultPrevented before the fixture prevents launching a dialer.
          await page.route(pattern,intercept);
          try{
            const [,dialerUnblocked]=await Promise.all([
              page.waitForResponse(response=>response.url().endsWith('/website-landing-event')&&
                response.request().method()==='POST'&&response.request().postDataJSON()?.event_source===source,{timeout:5000}),
              phone.evaluate(el=>{
                const observed=[];
                const interceptDial=e=>{observed.push(!e.defaultPrevented);e.preventDefault();};
                window.addEventListener('click',interceptDial);
                try{el.click();el.click();}finally{window.removeEventListener('click',interceptDial);}
                return observed.length===2&&observed.every(Boolean);
              }),
            ]);
            if(!dialerUnblocked)throw Error('Tracking must not block Monty telephone activation '+source);
            if(requests.length!==1)throw Error('Expected exactly one deduplicated Monty phone_click '+source);
            const [event]=requests;
            if(event.event_name!=='phone_click'||event.event_source!==source||event.language!=='sk'||'phone' in event||'attempt_id' in event||JSON.stringify(event).includes('951069395')){
              throw Error('Monty contact telemetry must be a single phone_click without number '+source);
            }
          }finally{await page.unroute(pattern,intercept);}
        }
      }
      const dog=form.locator('[data-lead-dog-step]');
      if(await dog.count()!==1 || await form.locator('[data-lead-contact-step]').count())throw Error('First visit starts with dog fields, not personal data '+route);
      const breedInput=dog.locator('input[name="pes"]');
      await breedInput.fill('Labrador');
      const next=form.getByRole('button',{name:en?'Continue':'Pokračovať',exact:true});
      await next.waitFor({state:'visible',timeout:6000});
      await next.press('Enter',{timeout:6000});
      await form.locator('[name="telefon"]').waitFor({state:'visible',timeout:6000});
      if(await page.getByRole('dialog').count())throw Error('First-visit form opened a modal '+route);
      if(en){
        await activateFixtureControl(form.getByRole('button',{name:'Back',exact:true}));
        const forms=await page.locator('[data-compact-hero-form]:visible').evaluateAll(panels=>panels.map(panel=>{
          const dog=panel.querySelector('[data-lead-dog-step]'),breed=dog?.querySelector('input[name="pes"]');
          const a=panel.getBoundingClientRect(),b=breed?.getBoundingClientRect();
          return {fit:!!b&&b.left>=a.left&&b.right<=a.right,cta:dog?.querySelector('button').getBoundingClientRect().height};
        }));
        if(forms.length!==2||forms.some(f=>!f.fit||f.cta<44))throw Error('EN Home enquiry uses the shared compact visual preset '+JSON.stringify(forms));
      }
      if(route==='/'){
        const jump=page.getByRole('link',{name:'Prihláška do škôlky',exact:true}).and(page.locator('[data-home-friendship-cta]'));
        await centerFixtureControl(jump);
        await jump.click();
        await page.waitForFunction(()=>location.hash==='#prihlaska-do-skolky'&&document.activeElement?.id==='prihlaska-do-skolky');
        if(!await page.locator('#prihlaska-do-skolky #home-friendship-application').isVisible())throw Error('Homepage friendship link must reach the existing application');
      }
      }
      if(home){await assertSkHomeApplicationNavigation(page,en?'#requirements a[href="/en/daycare-application/"]':'#podmienky a[href="/prihlaska-do-skolky/"]');}
      else if(requirementsId){
        const actions=page.locator('#'+requirementsId+' [data-admission-actions]');
        const firstVisitRule=page.locator('#'+requirementsId+' [data-requirements-first-visit]');
        if(await firstVisitRule.count()!==1||!await firstVisitRule.evaluate(e=>{const card=e.getBoundingClientRect(),grid=e.parentElement.getBoundingClientRect();return innerWidth>=1024?Math.abs(card.width-grid.width)<2:card.width<grid.width;}))throw Error('First visit admission card width '+route);
        const [tel,interest]=[actions.locator('a'),actions.locator('button')];
        await centerFixtureControl(interest);
        const paint=await actions.evaluate(el=>{const [a,b]=[...el.children].map(c=>c.getBoundingClientRect()),p=el.parentElement.getBoundingClientRect(),primary=el.querySelector('button'),secondary=el.querySelector('a'),pr=primary.getBoundingClientRect(),sr=secondary.getBoundingClientRect(),cs=getComputedStyle(primary),ss=getComputedStyle(secondary);
          return !!b&&Math.abs(pr.width/(pr.width+sr.width)-.6)<.04&&a.height>=44&&Math.abs(a.height-b.height)<1&&a.right<b.left&&b.right<=p.right+1&&ss.backgroundColor==='rgba(0, 0, 0, 0)'&&ss.borderTopWidth==='0px'&&cs.paddingTop==='12px'&&cs.paddingBottom==='12px'&&cs.paddingLeft===cs.paddingRight&&primary.scrollWidth<=primary.clientWidth+1&&secondary.scrollWidth<=secondary.clientWidth+1;
        });
        if(route==='/'&&(!await actions.locator(':scope > a:first-child [data-home-admission-phone-icon] svg').count()||
          !await actions.locator(':scope > button:last-child').count()||
          !await tel.locator('[data-home-admission-phone-icon]').evaluate(el=>getComputedStyle(el).color==='rgb(255, 255, 255)'&&getComputedStyle(el).backgroundColor==='rgb(173, 80, 0)')))
          throw Error('Homepage requirements must show the orange telephone icon left of the interest button');
        if(!paint||await tel.getAttribute('href')!=='tel:+421951069395'||(en
          ? !(await tel.textContent()).includes('+421 951 069 395')
          : (await interest.textContent()).trim()!==(route==='/'?'Mám záujem':'Dohodnite si návštevu')||(await tel.textContent()).trim()!=='Zavolať'))
          throw Error('Requirements must show a native telephone link beside the short enquiry '+route);
        await interest.click();
        if(paid){
          await page.waitForFunction(()=>location.hash==='#aria-hero-form'&&document.activeElement?.id==='aria-hero-form');
          if(await page.getByRole('dialog').count()||await page.locator('main [data-lead-step-form]').count()!==1)
            throw Error('Paid admission control must reach the same inline enquiry');
        }else{
          const dialog=page.getByRole('dialog');await dialog.waitFor({state:'visible',timeout:7000});
          await dialog.locator('form').first().waitFor({state:'visible'});
          await dialog.getByRole('button',{name:'Close'}).click();await dialog.waitFor({state:'hidden'});
        }
      }
      if(en){
        const priceFaq=page.locator('#faq').getByRole('button',{name:'How much does a day at dog daycare cost?',exact:true});
        await centerFixtureControl(priceFaq);await priceFaq.click();
        const value=await priceFaq.locator('../..').textContent();
        if(!['25 €','200 €','10-visit pass'].every(text=>value.includes(text))||/from the first visit|pass is valid|pass expiry|pass validity/i.test(value))throw Error('English pricing FAQ must show prices without publishing internal pass expiry');
      }
      console.log('PASS first-visit inline and admission modal '+engine+' '+route+' '+width);
    }finally{await context.close();}
  }
}

// Shared by the fast conversion preflight and the full campaign journey so
// a stale placement contract fails before the long browser matrix.
async function assertPaidEnquiryPresentation(page) {
  const valid=await page.evaluate(()=>{
    const section=document.getElementById('aria-hero-form'),monty=section?.querySelector('[data-monty-contact]');
    const form=section?.querySelector('[data-lead-form-shell]');
    const numbers=section?.querySelectorAll('a[href^="tel:"]');
    return document.querySelectorAll('main [data-lead-step-form]').length===1&&(section.closest('[data-paid-hero-relocated]')?document.querySelector('[data-paid-intro-hero]')?.nextElementSibling?.contains(section):document.querySelector('[data-paid-enrollment]')?.nextElementSibling?.contains(section))&&
      monty?.querySelector('[data-monty-visit-title]')?.textContent.trim()==='Bezplatná úvodná návšteva'&&
      monty.querySelector('.monty-contact__question')?.textContent.trim()==='Chcete nás s vaším psíkom spoznať?'&&
      !!form?.querySelector('[data-lead-step-form]')&&!form.querySelector('[data-lead-form-intro],a[href^="tel:"]')&&
      numbers?.length===1&&monty.contains(numbers[0])&&numbers[0].getAttribute('href')==='tel:+421951069395';
  });
  if(!valid)throw Error('Single Monty below introductory visit must retain its title, enquiry and telephone link');
}

async function assertLocalizedMontyForm(container, placement, english, allowSuccessReceipt=false) {
  const block=container.locator(`[data-monty-contact="${placement}"]`);
  const live=await container.locator('[data-lead-step-form]').count(),receipt=container.locator('[data-lead-step-success]'),sent=await receipt.count();
  if(await block.count()!==1 || (allowSuccessReceipt?(live+sent!==1||sent===1&&!await receipt.isVisible()):(live!==1||sent!==0)))
    throw Error('Monty must accompany exactly one existing inline form: '+placement);
  const title=block.getByRole('heading',{name:english?'Free introductory visit':'Bezplatná úvodná návšteva',exact:true});
  const twoTone=placement==='dog-sitting-visit';
  if(await title.count()!==1 || await title.locator('[data-monty-visit-accent]').count()!==(twoTone?1:0) ||
    await block.locator('a[href="tel:+421951069395"]').count()!==1)
    throw Error('Monty needs its approved localized title and original telephone link: '+placement);
  await block.scrollIntoViewIfNeeded();
  for(let i=0;i<30 && !await block.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0);i++)
    await new Promise(resolve=>setTimeout(resolve,100));
  const shape=await block.evaluate((el,twoTone)=>{
    const title=el.querySelector('[data-monty-visit-title]'), accent=title.querySelector('[data-monty-visit-accent]');
    const bubble=el.querySelector('.monty-contact__bubble'), dog=el.querySelector('img');
    const colors=twoTone?!!accent&&getComputedStyle(title).color!==getComputedStyle(accent).color:!accent&&getComputedStyle(title).color==='rgb(168, 36, 111)';
    return colors && dog.complete && dog.naturalWidth>0 && bubble.scrollWidth<=bubble.clientWidth+1 &&
      Boolean(el.nextElementSibling?.matches('[data-lead-form-shell]'));
  },twoTone);
  if(!shape)throw Error('Monty art, colors or form placement invalid: '+placement);
}
async function assertPaidInlineVisit(page) {
  const block=page.locator('[data-paid-enrollment]');
  const trigger=block.locator('[data-paid-visit-inline-trigger]');
  const portraits=await block.locator('[data-paid-enrollment-steps] li').evaluateAll(cards=>cards.map(card=>{
    const img=card.querySelector('img'),h=card.querySelector('h3'),a=img.getBoundingClientRect(),b=h.getBoundingClientRect();
    return a.height>=95&&a.bottom<=b.top+1&&Math.abs((a.left+a.right-b.left-b.right)/2)<2;
  }));
  const cta=await trigger.evaluate(el=>{
    const r=el.getBoundingClientRect(), parent=el.parentElement.getBoundingClientRect(), icon=el.querySelector('svg');
    const css=getComputedStyle(el),padding=[css.paddingTop,css.paddingBottom,css.paddingLeft,css.paddingRight].map(parseFloat),range=document.createRange();
    range.selectNode([...el.childNodes].find(n=>n.nodeType===3));
    const text=range.getBoundingClientRect(),ar=icon?.getBoundingClientRect();
    const natural=text.width+(ar?.width||0)+parseFloat(css.gap)+padding[2]+padding[3]+parseFloat(css.borderLeftWidth)+parseFloat(css.borderRightWidth);
    return {height:r.height,width:r.width,expectedWidth:Math.min(natural,parent.width),padding,padOK:padding[0]===12&&padding[1]===12&&padding[2]===(innerWidth<=359?16:24)&&padding[3]===padding[2],fits:el.scrollWidth<=el.clientWidth+1,label:el.textContent.trim(),arrow:!!ar&&ar.right<=r.right&&ar.left>=text.right+4&&ar.width>0&&el.classList.contains('home-section-cta')};
  });
  const links=await block.locator('[data-paid-visit-actions] a').count();
  if(portraits.length!==3||!portraits.every(Boolean)||cta.height<44||!cta.fits||!cta.padOK||Math.abs(cta.width-cta.expectedWidth)>2||cta.label!=='Dohodnite si úvodnú návštevu'||!cta.arrow||links!==1)throw Error('Paid enrollment portraits or contact action differs: '+JSON.stringify({portraits,cta,links}));
  await centerFixtureControl(trigger);await trigger.click();
  await page.waitForFunction(()=>location.hash==='#aria-hero-form'&&document.activeElement?.id==='aria-hero-form');
  const section=page.locator('#aria-hero-form');
  const montyTitle=section.locator('[data-monty-visit-title]');
  if(await montyTitle.count()!==1||await montyTitle.locator('[data-monty-visit-accent]').count()!==0||await montyTitle.textContent()!=='Bezplatná úvodná návšteva'||!await montyTitle.evaluate(el=>getComputedStyle(el).color==='rgb(168, 36, 111)')||await section.locator('xpath=ancestor::*[@data-paid-hero-relocated]').count())
    throw Error('Contextual paid visit must reach the one pink Monty heading below the introductory visit');
  const form=section.locator('[data-lead-step-form]');
  const fields=await form.locator('input').evaluateAll(inputs=>inputs.map(input=>({name:input.name,x:input.getBoundingClientRect().left,y:input.getBoundingClientRect().top})));
  if(fields.map(v=>v.name).join('|')!=='pes|plemeno'||fields[0].x>=fields[1].x||Math.abs(fields[0].y-fields[1].y)>1||
    await section.locator('[data-monty-contact] a[href="tel:+421951069395"]').count()!==1||
    await page.locator('main [data-lead-step-form]').count()!==1)throw Error('Inline visit must keep original first step and a single Monty telephone link');
  // Do not change the form steps here: subsequent checks use the same mounted form.
}

async function assertCampaignContentFlow(page, {visualOnly=false,trackedEvents=null}={}) {
  await assertApprovedPaidAriaPortrait(page, page.locator('[data-aria-lead-chat] img[alt^="Aria"]'));
  const expected=readPublicContent();
  await assertPaidEnquiryPresentation(page);
  const places=page.locator('[data-paid-home-places-link]');
  if(await places.count()!==1||await places.getAttribute('href')!=='/#priestory'||await places.getAttribute('target'))
    throw Error('Invalid contextual HOME facilities link');
  if(await page.locator('[data-paid-home-visit-link], [data-paid-visit-process] a[href="/#priebeh-uvodnej-navstevy"]').count())
    throw Error('Campaign intro visit should keep its own free-visit CTA without the competing HOME link');
  const careRest=page.locator('#lead-benefits [data-lead-care-rest]');
  if(await careRest.count()||!await page.locator('[data-lead-benefits] article').nth(1).getByText('priestor na oddych',{exact:true}).isVisible())
    throw Error('Campaign keeps individual rest within the original care item without duplicate rest paragraph');
  const structure=await page.evaluate(expected=>({
    order:[...document.querySelector('main').children].map(el=>el.matches('[data-paid-intro-hero]')?'co-je-psia-skolka':el.matches('[data-paid-hero-reviews]')?'recenzie':el.id),
    faq:[...document.querySelectorAll('[data-lead-faq]')].map(el=>el.dataset.leadFaq),
    forms:document.querySelectorAll('main [data-lead-step-form]').length,
    benefits:document.querySelectorAll('[data-lead-benefits] h3').length,
    careHealth:(()=>{const rows=[...document.querySelectorAll('[data-lead-benefits] > article')],row=rows[2],img=row?.querySelector('img');if(!row?.hasAttribute('data-lead-care-health')||!img||rows[3]?.querySelector('h3')?.textContent!=='Sme s vami v kontakte')return false;const size=img.getBoundingClientRect();return rows.every(el=>{const rect=el.querySelector('img').getBoundingClientRect();return Math.abs(rect.width-size.width)<=1&&Math.abs(rect.height-size.height)<=1;})&&img.getAttribute('src').includes('care-health-original')&&img.getAttribute('alt')&&img.loading==='lazy'&&getComputedStyle(img).objectFit==='cover'&&getComputedStyle(img).objectPosition==='50% 55%'&&row.querySelector('h3')?.textContent==='Dbáme aj na zdravie'&&/Alergie.*chronické.*maškrty/.test(row.textContent);})(),
    requirements:document.querySelectorAll('#lead-requirements article').length,
    carousel:document.querySelectorAll('#lead-photo-carousel [data-gesture-track="photos"]').length,
    compactJourney:!document.querySelector('main #aria-puppy-check')&&
      document.querySelectorAll('[data-paid-enrollment-steps] li').length===3&&
      document.querySelectorAll('[data-paid-enrollment-steps] [data-first-visit-cutout]').length===3&&
      document.querySelectorAll('ol[data-paid-visit-stages] > li > h4').length===3&&
      [...document.querySelectorAll('[data-paid-visit-stages] > li')].every((li,i)=>li.querySelector('h4')?.textContent===['Necháme psíka spoznať škôlku','Ak potrebuje viac času','Prvé dni v škôlke'][i]&&getComputedStyle(li).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(li.querySelector('h4')).borderBottomWidth==='1px'&&!!li.querySelector('p strong'))&&
      !!document.querySelector('[data-paid-visit-process] [data-paid-visit-inline-trigger]')&&
      document.querySelector('#aria-hero-form [data-monty-contact] a[href^="tel:"]')?.getAttribute('href')==='tel:+421951069395'&&
      document.querySelector('[data-paid-visit-safety]')?.textContent.includes('počas úvodnej návštevy prejaví známky agresie')&&parseFloat(getComputedStyle(document.querySelector('[data-paid-visit-safety]')).marginTop)>=16&&
      ['Ahojte, sme Adriana a Marek.','roky s nimi pracujeme','dvoch írskych vlkodavov, jedného weimarského stavača a jedného ruského barzoja','s pokojom zverili vlastných psíkov','už druhý rok'].every(copy=>document.querySelector('#aria-about [data-paid-about-intro]')?.textContent.includes(copy))&&
      !!document.querySelector('[data-paid-enrollment] h3')&&
      document.getElementById('aria-caretakers')?.nextElementSibling?.id==='lead-benefits'&&
      !document.querySelector('#aria-caretakers [data-hero-benefits]'),
    singleBelowVisit:document.querySelector('[data-paid-enrollment]')?.nextElementSibling?.id==='lead-friendship-form',
    health:document.querySelector('#lead-requirements')?.textContent.includes(expected.health),
    mapLinks:[...document.querySelectorAll('#aria-mosaic a[href*="maps"], footer a[href*="maps"]')].map(a=>a.getAttribute('href')),
    separated:!document.querySelector('[data-lead-faq-cta]') && !!document.querySelector('#lead-requirements [data-admission-actions] button') && !document.querySelector('#lead-knowledge #lead-faq'),
    robots:document.querySelector('meta[name="robots"]')?.content,
    daily:document.querySelector('[data-lead-price-per-day]')?.textContent.replace(/\s+/g,' ').trim(),
    single:document.querySelector('#lead-pricing article')?.textContent,
    pricingHoursAbsent:!document.querySelector('#lead-pricing [data-daycare-visit-hours]'),
    contactHours:document.querySelector('footer')?.innerText.replace(/\s+/gu,' ').trim()||'',
  }),expected);
  if(structure.order.filter(id=>expected.order.includes(id)).join('|')!==expected.order.join('|')||
    await page.locator('section.hero-safe-top [data-lead-step-form]').count()||
    structure.faq.join('|')!=='eligibility|supervision|first-visit|pricing|taxi|puppies|play-rest'||structure.forms!==1||structure.benefits!==4||!structure.careHealth||structure.requirements!==5||
    structure.carousel!==1||!structure.compactJourney||!structure.singleBelowVisit||!structure.health||structure.mapLinks.length<2||structure.mapLinks.some(link=>link!==expected.MAP_LINK)||structure.robots!=='noindex, follow'||!structure.separated||structure.daily!=='20 € / deň'||
    structure.single.includes('10 vstupov')||/pondelok|7:00|4 mesiacov/i.test(structure.single)||!structure.pricingHoursAbsent||!/Škôlka na rezerváciu\s+Pondelok\s*[–-]\s*piatok\s+7:00\s*[–-]\s*17:00/i.test(structure.contactHours))throw new Error('Campaign content structure: '+JSON.stringify(structure));
  const arrival=page.locator('footer [data-daycare-arrival-map]');
  if(await page.locator('#aria-mosaic [data-daycare-arrival-map]').count()!==0 || await arrival.count()!==1 || await arrival.getAttribute('href')!==expected.MAP_LINK)throw new Error('Campaign arrival map belongs to the footer only');
  const locationBlock=page.locator('#aria-mosaic [data-daycare-location-copy]');
  const locationCopy=await locationBlock.innerText();
  const boldLocations=await locationBlock.locator('strong').allTextContents();
  if(await locationBlock.locator('p').count()!==3||JSON.stringify(boldLocations)!==JSON.stringify(['Poľskej 6','Starou nemocnicou a Verejným cintorínom','ulice Rastislavova pri autoumyvárke','zastávka Poľská','autobusy 12 a 54']))throw new Error('Location emphasis or paragraph structure');
  if(!['Poľskej 6','Rastislavova','autoumyvárke','12 a 54'].every(value=>locationCopy.includes(value))||locationCopy.includes('bezplatné parkovisko')||!(await page.locator('[data-aria-location-chips]').textContent()).includes('Bezplatné parkovanie'))throw new Error('Campaign location copy or parking chip');
  const trust=page.locator('#aria-caretakers [data-lead-owner-trust]');
  if(await trust.count()!==1 || !await trust.locator('[data-home-trust-mark]').isVisible() ||
    await trust.locator('[data-owner-quote]').textContent()!=='„Vieme, že zveriť svojho psíka niekomu inému nie je len tak. Chceme, aby ste od nás odchádzali s pokojom a vedeli, že váš psík je v dobrých rukách.“'||
    await trust.locator('[data-owner-signature]').textContent()!=='Adriana, Marek a naši štvornohí parťáci')
    throw Error('Lead caretakers must reuse the visible HOME trust note');
  if(await page.locator('#lead-benefits > div > h2').textContent()!=='Ako sa postaráme o psíka')throw Error('Paid care must replace the existing benefits heading');
  // Inspect the Hero from the top, not during a jump to the revealed form.
  await resetPaidHeroViewport(page);
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[320,720],[360,780],[375,667],[390,740],[430,667],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1864,891]]) {
    await page.setViewportSize({width,height});
    await resetPaidHeroViewport(page);
    await page.waitForTimeout(160);
    await assertPaidHeroSwap(page,width);
    // The launcher shares the actual HOME outline; the geometry below
    // measures the painted tail rather than legacy viewport-dependent SVG data.
    await page.waitForFunction(()=>scrollY<5&&document.querySelector('[data-public-aria-launcher] [data-aria-welcome-shape] path')?.getScreenCTM(),null,{timeout:3500});
    const fold=await page.evaluate(()=>{
      const box=s=>{
        const node=document.querySelector(s);if(!node)return;
        if(getComputedStyle(node).display!=='contents')return node.getBoundingClientRect();
        const children=[...node.children].map(e=>e.getBoundingClientRect());
        const left=Math.min(...children.map(r=>r.left)),right=Math.max(...children.map(r=>r.right)),top=Math.min(...children.map(r=>r.top)),bottom=Math.max(...children.map(r=>r.bottom));
        return {left,right,top,bottom,width:right-left,height:bottom-top};
      };
      const title=box('main h1'),pills=box('[data-lead-hero-pills]'),photos=box('[data-lead-hero-photos]'),proof=box('#aria-hero-form [data-lead-step-form]');
      const aria=box('[data-aria-message]'),dock=box('[data-aria-dock]'),face=box('[data-aria-dock] img[alt^="Aria"]');
      const visiblePills=[...document.querySelectorAll('[data-lead-hero-pill]')].filter(el=>getComputedStyle(el).display!=='none');
      const action=box('[data-paid-hero-form-jump]'),explainer=box('[data-daycare-intro-in-hero]');
      const elements=[title,pills,photos];
      return {overflow:document.documentElement.scrollWidth>innerWidth+1,
        visible:elements.every(r=>r&&r.width>0&&r.top>=0&&r.bottom<=Math.min(aria.top,face.top,dock.top)+1),
        passPriceQualified:visiblePills.length===3&&
          visiblePills[0].querySelector('strong')?.textContent==='2'&&visiblePills[2].innerText.replace(/\s+/gu,' ').trim()==='20 € / deň s permanentkou'&&
          visiblePills.every(el=>el.scrollWidth<=el.clientWidth+1),
        passPriceGeometry:visiblePills.map(el=>({
          text:el.innerText.replace(/\s+/gu,' ').trim(),width:el.clientWidth,scrollWidth:el.scrollWidth,
          font:getComputedStyle(el).fontFamily,whiteSpace:getComputedStyle(el).whiteSpace,
        })),
        desktop:(()=>{if(innerWidth<1024)return true;
          const images=[...document.querySelectorAll('[data-lead-hero-photo]')].map(e=>e.getBoundingClientRect());
          const [a,b]=images;
          return images.length===2&&title.bottom<=photos.top&&
            Math.abs(a.top-b.top)<2&&Math.abs(a.bottom-b.bottom)<2&&Math.abs(a.width-b.width)<2&&a.right<b.left&&
            photos.bottom<=pills.top&&pills.bottom<=explainer.top&&
            Math.abs(photos.left-pills.left)<2&&Math.abs(photos.right-pills.right)<2&&
            images.every(r=>r.height>=216&&r.width/r.height<=1.2)&&parseFloat(getComputedStyle(document.querySelector('[data-lead-hero-pill]')).fontSize)>=14;
        })(),
        mobileOrder:title.bottom<=photos.top&&photos.bottom<=pills.top&&
          Math.abs(photos.left-visiblePills[0]?.getBoundingClientRect().left)<2&&Math.abs(photos.right-visiblePills.at(-1)?.getBoundingClientRect().right)<2&&
          parseFloat(getComputedStyle(document.querySelector('[data-lead-hero-pill]')).fontSize)>=10,
        admissionClear:(()=>{const h=box('#lead-requirements h2');return [...document.querySelectorAll('#lead-requirements > [aria-hidden="true"] svg')].every(e=>{const p=e.getBoundingClientRect();return p.right<=h.left||p.left>=h.right||p.bottom<=h.top||p.top>=h.bottom;});})(),
        galleryEdge:(()=>{const r=box('#lead-photo-carousel [data-gesture-track="photos"]');return Math.abs(r.left)<2&&Math.abs(r.right-document.documentElement.offsetWidth)<2;})(),
        locationBold:[...document.querySelectorAll('[data-aria-location-chips] > *')].every(e=>Number(getComputedStyle(e).fontWeight)>=700&&(innerWidth<1024||e.getBoundingClientRect().width>0&&getComputedStyle(e).backgroundColor==='rgb(255, 231, 184)')),
        arrivalLayout:(()=>{const map=document.querySelector('footer [data-daycare-arrival-map]'), slot=map.closest('[data-footer-map]'), gallery=document.querySelector('#aria-mosaic');const m=map.getBoundingClientRect(),g=gallery.getBoundingClientRect(),r=slot.getBoundingClientRect();return Math.abs(m.left-r.left)<2&&Math.abs(m.right-r.right)<2&&g.bottom<=m.top&&m.width>0&&map.scrollWidth<=map.clientWidth+1;})(),
        locationLayout:(()=>{const e=document.querySelector('#aria-mosaic [data-daycare-location-copy]');const p=e.querySelectorAll('p')[1];return p.textContent.trim().endsWith('autoumyvárke.')&&!e.textContent.includes('bezplatné parkovisko')&&getComputedStyle(p).whiteSpace==='pre-line'&&(innerWidth<1024||Math.abs(e.getBoundingClientRect().width-(e.parentElement.clientWidth-32))<2);})(),
        headingThreeLines:(()=>{
          const h=document.querySelector('[data-paid-intro-hero] h1'), lines=[...h.querySelectorAll('[data-paid-title-line]')];
          const bounds=h.getBoundingClientRect();
          const rectangles=lines.map(line=>{const r=document.createRange();r.selectNodeContents(line);return [...r.getClientRects()].filter(x=>x.width>0);});
          return lines.map(l=>l.textContent).join('|')==='Vy do práce,|váš psík za kamošmi|do škôlky'&&
            Number(getComputedStyle(h).fontWeight)>=850&&lines.every((line,i)=>getComputedStyle(line).color===(i===0?'rgb(184, 46, 127)':'rgb(245, 131, 0)'))&&
            rectangles.every((rs,i)=>rs.length===1&&rs[0].left>=bounds.left-1&&rs[0].right<=bounds.right+1&&(!i||rs[0].top>rectangles[i-1][0].top));
        })(),
        headingGeometry:[...document.querySelectorAll('[data-paid-title-line]')].map(e=>e.getBoundingClientRect().toJSON()),
        introSection:(()=>{const intro=document.querySelector('[data-daycare-intro="campaign"]'), h=intro?.querySelector('h2'), ul=intro?.querySelector('ul');return intro?.closest('[data-paid-intro-hero]')?.nextElementSibling?.matches('[data-paid-hero-reviews]')&&!intro.querySelector('img')&&intro.querySelectorAll('li').length===3&&intro.querySelectorAll('h2,h3').length===3&&intro.querySelectorAll('.daycare-intro__emphasis').length===6&&!intro.querySelector('.daycare-check')&&getComputedStyle(ul).textAlign==='center'&&[h,...intro.querySelectorAll('h3')].every(e=>getComputedStyle(e).textAlign==='center')&&intro.textContent.includes('máte dlhú smenu')&&intro.textContent.includes('v kolektíve psov')&&Number(getComputedStyle(ul).fontWeight)<Number(getComputedStyle(h).fontWeight)&&h.textContent.trim()==='Čo je psia škôlka?'&&h.scrollWidth<=h.clientWidth+1&&getComputedStyle(intro).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(ul).backgroundColor==='rgba(255, 255, 255, 0.5)';})(),
        hoursRemoved:!document.querySelector('[data-lead-hero-hours]'),
        pairedBenefits:(()=>{const rows=[...document.querySelectorAll('[data-lead-benefits] > article')];return rows.length===4&&rows.every((e,i)=>{const image=e.querySelector('img').getBoundingClientRect(),text=e.querySelector('div').getBoundingClientRect();return image.right<text.left&&(!i||e.getBoundingClientRect().top>rows[i-1].getBoundingClientRect().bottom);});})(),
        cards:(()=>{const els=[...document.querySelectorAll('#lead-pricing [data-lead-price-card]')];const [a,b]=els.map(el=>el.getBoundingClientRect());const taxi=box('#lead-pricing [data-aria-taxi]');return els.length===2&&Math.abs(a.top-b.top)<2&&Math.abs(a.bottom-b.bottom)<2&&taxi.top>a.bottom&&Math.abs((taxi.left+taxi.right-a.left-b.right)/2)<3&&(innerWidth<640 || (innerWidth<1024 ? taxi.width<=Math.max(a.width,b.width)+6 : taxi.width>a.width+15 && taxi.width< b.right-a.left))&&els.every(e=>e.querySelector('[data-daycare-price-cta]')?.getBoundingClientRect().height>=44);})(),
        cleanSections:!document.querySelector('main #aria-puppy-check')&&document.querySelector('#lead-faq').parentElement.tagName==='MAIN',
        certificateWidth:(()=>{const e=document.querySelector('[data-safety-certificates]'), r=e.getBoundingClientRect();return getComputedStyle(e.firstElementChild).backgroundColor==='rgb(255, 231, 189)'&&(innerWidth<1024||r.width<=761&&Math.abs((r.left+r.right)/2-innerWidth/2)<20);})(),
        pillCount:visiblePills.length,pillBg:visiblePills.every(el=>{const s=getComputedStyle(el);const linear=s.color.match(/\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);const contrast=1.05/(.05+.2126*linear[0]+.7152*linear[1]+.0722*linear[2]);return s.backgroundColor==='rgb(255, 255, 255)'&&s.color==='rgb(84, 33, 62)'&&contrast>=4.5&&parseFloat(s.borderRadius)===12&&s.boxShadow==='none'&&parseFloat(s.borderTopWidth)>=1;}),
        pillRows:new Set(visiblePills.map(el=>Math.round(el.getBoundingClientRect().top))).size,
        actionCorrect:!document.querySelector('[data-aria-lead-hero-cta],[data-aria-service-badge]')&&action?.height>=44&&action.top>=Math.max(photos.bottom,pills.bottom)-1&&action.bottom<=explainer.top+1&&document.querySelector('[data-paid-hero-form-jump]')?.getAttribute('href')==='#aria-hero-form',
        heroBreathing:photos.top-title.bottom>=10&&pills.top-photos.bottom>=10&&action.top-box('[data-lead-hero-proof]').bottom>=14&&box('[data-lead-hero-proof]').top>=pills.bottom&&document.querySelectorAll('[data-lead-hero-proof] img').length===3,
        danteHeading:(()=>{
          const section=document.querySelector('#lead-pricing'),head=section.querySelector('[data-pricing-dante-heading] h2'),speech=head?.closest('[data-dog-speech]');
          if(!head||!speech)return false;
          const range=document.createRange(),bounds=head.getBoundingClientRect();range.selectNodeContents(head);
          const lines=[...range.getClientRects()].filter(r=>r.width>0);
          return section.querySelectorAll('h2').length===1&&section.getAttribute('aria-labelledby')===head.id&&
            parseFloat(getComputedStyle(head).fontSize)>=(innerWidth>=640?17:15)&&speech.getBoundingClientRect().height-bounds.height<=32&&
            lines.length>=1&&lines.length<=(innerWidth>=375?1:2)&&lines.every(r=>r.left>=bounds.left-1&&r.right<=bounds.right+1)&&head.scrollWidth<=head.clientWidth+1;
        })(),
        pillBold:visiblePills.every(el=>Number(getComputedStyle(el).fontWeight)>=700),
        pillGap:parseFloat(getComputedStyle(document.querySelector('[data-lead-hero-pills]')).columnGap),
        photoCrop:(()=>{const imgs=[...document.querySelectorAll('[data-lead-hero-photo] img')],short=innerWidth<640&&innerHeight<=740;return imgs.length===2&&imgs.every(el=>getComputedStyle(el).objectFit==='cover'&&getComputedStyle(el).objectPosition===(innerWidth>=1024?'50% 0%':short?'50% 35%':innerWidth<640?'50% 58%':'50% 50%'))&&(!short||innerWidth<390||(imgs.every(el=>el.getBoundingClientRect().height>=108)&&pills.top-photos.bottom>=0&&action.top-photos.bottom>=14));})(),
        galleryBelow:box('#lead-photo-carousel').top>=innerHeight-2,
        greetingFit:(()=>{const speech=document.querySelector('[data-public-aria-launcher] [data-aria-speech]'),g=speech?.querySelector('[data-public-aria-open]'),path=speech?.querySelector('svg path');return !!g&&g.textContent.trim()==='Ahoj, som Aria. Máš otázku o škôlke?'&&g.scrollWidth<=g.clientWidth+1&&getComputedStyle(path).fill==='rgb(118, 54, 84)'&&getComputedStyle(path).stroke==='rgb(73, 33, 58)'&&getComputedStyle(path).visibility==='visible';})(),
        compactLauncher:(()=>{
          const guide=document.querySelector('[data-public-aria-launcher]'),button=guide.querySelector('[data-public-aria-open]'),r=button.getBoundingClientRect();
          return r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&getComputedStyle(button).color==='rgb(255, 255, 255)'&&
            getComputedStyle(guide.querySelector('[data-aria-chat-trigger] img')).filter.includes('drop-shadow')&&
            !guide.querySelector('[data-aria-bubble-interest-cta],[data-aria-bubble-question]');
        })(),
        // Retain original mobile dock bounds plus independent form geometry.
        mobileLauncherLayout:(()=>{if(innerWidth>=640)return true;const speech=box('[data-aria-speech]');const form=document.querySelector('#aria-hero-form [data-lead-step-form]');const rect=form.getBoundingClientRect(),choices=[...form.querySelectorAll('[data-lead-dog-step] input, [data-lead-dog-step] button')];const guide=getComputedStyle(document.querySelector('[data-aria-guide]'));return choices.length===3&&!form.querySelector('[data-lead-contact-step]')&&rect.height>0&&rect.top>innerHeight&&title.top<=64&&guide.position==='fixed'&&parseFloat(guide.bottom)>=16&&speech.bottom<=innerHeight-16;})(),
        dockInside:innerWidth<640?dock.top>=photos.bottom:dock.top>=0&&dock.bottom<=innerHeight+1,
        formLayout:proof.width>0&&proof.height>0&&proof.top>innerHeight,proofBottom:proof.bottom,ariaTop:aria.top,faceWidth:face?.width,
        widgetGeometry:(()=>{const speech=box('[data-aria-speech]'),svg=document.querySelector('[data-aria-speech] [data-aria-welcome-shape]'),b=svg.getBoundingClientRect();
          return {dockHeight:dock.height,headWidth:face.width,offset:speech.left-face.right,clearance:dock.top-speech.bottom,tailLeft:b.left,width:speech.width,right:speech.right};})(),
        widget:(()=>{const speech=box('[data-aria-speech]'),svg=document.querySelector('[data-aria-speech] [data-aria-welcome-shape]'),path=svg.querySelector('path');
          const narrow=innerWidth<360,portraitWidth=innerWidth>=640?104:narrow?56:Math.min(84,Math.max(60,innerWidth*.2-4));
          const tip=new DOMPoint(1,38).matrixTransform(svg.getScreenCTM());
          const body=new DOMPoint(22,20).matrixTransform(svg.getScreenCTM());
          return dock.height<=1&&Math.abs(face.width-portraitWidth)<2&&
          speech.left-face.right>=(narrow?0:2)&&speech.left-face.right<=5&&dock.top-speech.bottom>=8&&speech.left>=0&&speech.right<=innerWidth&&
          (innerWidth<1024||speech.width>=240&&speech.width<=257)&&
          svg.getAttribute('viewBox')==='0 0 230 42'&&path.getAttribute('vector-effect')==='non-scaling-stroke'&&
          tip.x<face.right&&tip.x>face.left+face.width/2&&tip.y>face.top&&tip.y<=face.bottom&&body.x>=face.right-1&&
          speech.top<face.top+face.height*.65&&document.querySelectorAll('[data-aria-section-navigation]').length===0&&
          document.querySelectorAll('[data-aria-chat-trigger]').length===1&&document.querySelectorAll('[data-aria-panel], [data-aria-chat]').length===0;})()};

    });
    const browserName=page.context().browser()?.browserType().name()||'browser';
    if([320,390,430,1280,1440].includes(width)){
      const sample=await page.locator('[data-public-aria-launcher]').boundingBox();
      if(sample&&sample.width>0&&sample.height>0)
        await page.screenshot({path:path.join(out,'paid-launcher-'+browserName+'-'+width+'x'+height+'.png'),animations:'disabled'});
    }
    if(!fold.formLayout||!fold.galleryEdge||!fold.mobileOrder||!fold.admissionClear||!fold.locationBold||!fold.arrivalLayout||!fold.locationLayout||!fold.headingThreeLines||!fold.introSection||!fold.hoursRemoved||!fold.desktop||!fold.pairedBenefits||!fold.cards||!fold.cleanSections||!fold.certificateWidth||fold.pillCount!==3||!fold.pillBg||fold.overflow||!fold.dockInside||!fold.widget||!fold.actionCorrect||!fold.heroBreathing||!fold.danteHeading||!fold.pillBold||fold.pillGap<5||!fold.photoCrop||!fold.greetingFit||!fold.compactLauncher||!fold.mobileLauncherLayout||width<640&&(!fold.galleryBelow)||
      !fold.passPriceQualified||(width<640&&(!fold.visible||fold.pillRows>2)))throw new Error('Campaign first fold '+width+'x'+height+': '+JSON.stringify(fold));
  }
  // The public launcher now has a single plum surface, not a separate
  // pink price bubble. Check its actual paint with and without a pointer.
  const invite=page.locator('[data-public-aria-launcher] [data-public-aria-open]');
  const checkInvitePaint=async hovered=>{
    const actual=await invite.evaluate(button=>{
      const path=button.closest('[data-aria-speech]').querySelector('svg path');
      return {hovered:button.matches(':hover'),color:getComputedStyle(button).color,
        fill:getComputedStyle(path).fill,stroke:getComputedStyle(path).stroke};
    });
    if(actual.hovered!==hovered||actual.color!=='rgb(255, 255, 255)'||
       actual.fill!=='rgb(118, 54, 84)'||actual.stroke!=='rgb(73, 33, 58)')
      throw new Error('Public Aria launcher paint differs: '+JSON.stringify(actual));
  };
  await page.mouse.move(0,0);
  await checkInvitePaint(false);
  await invite.hover();
  await checkInvitePaint(true);
  await page.mouse.move(0,0);
  await assertPaidReturnArrow(page);
  await page.setViewportSize({width:390,height:844});
  await assertPaidInlineVisit(page);
  if(await page.locator('#lead-requirements h2').innerText()!=='Podmienky prijatia psíka')throw new Error('Campaign conditions heading differs');
  if(visualOnly){
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await assertPaidAriaChat(page,{visualOnly:true});
    await assertCompactCampaignAria(page);
    if(!await assertArrivalImage(arrival,'Otvoriť v Google Mapách'))throw new Error('Campaign footer arrival map dimensions');
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    return;
  }
  if(await page.locator('[data-lead-faq-cta]').count()||!await page.locator('#lead-requirements [data-admission-actions] button').count())throw Error('Only the redundant information action may be removed');
  await page.setViewportSize({width:390,height:844});
  await centerFixtureControl(page.locator('[data-lead-faq="first-visit"] > h3 > button'));
  await page.locator('[data-lead-faq="first-visit"] > h3 > button').click();
  if(await page.locator('[data-lead-faq="first-visit"] a').getAttribute('href')!=='#lead-first-visit'||!await page.locator('[data-lead-faq="first-visit"] p strong').count())throw new Error('Missing first visit detail anchor');
  await centerFixtureControl(page.locator('[data-lead-faq="puppies"] > h3 > button'));
  await page.locator('[data-lead-faq="puppies"] > h3 > button').click();
  const puppyLink=page.locator('[data-lead-faq="puppies"] a');
  if(await puppyLink.getAttribute('href')!=='/psia-skolka-pre-steniatka/#aria-puppy-check'||
     !await puppyLink.evaluate(el=>el.getBoundingClientRect().width>=el.parentElement.getBoundingClientRect().width-50))
    throw Error('Paid FAQ must link to the real checker on the puppy page');
  const beforeHeroSubmits=trackedEvents?.filter(e=>e.name==='form_submit').length;
  await assertHeroAriaEntry(page);
  if(trackedEvents){
    if(trackedEvents.some(e=>e.name==='explore_daycare'&&e.source==='lead_landing_hero_aria_cta')||trackedEvents.filter(e=>e.name==='form_submit').length!==beforeHeroSubmits)throw new Error('Removed Hero CTA must not emit tracking or conversion');
  }
  await openPaidHeroEnquiry(page);
  await page.evaluate(()=>document.getElementById('aria-hero-form').scrollIntoView({block:'start',behavior:'instant'}));
  await page.waitForFunction(()=>{const r=document.getElementById('aria-hero-form').getBoundingClientRect();return r.top>=0&&r.top<130;},null,{timeout:5000});
  if(await page.getByRole('dialog').count())throw new Error('Campaign hero in-page enquiry must not open a modal');
  const form=page.locator('#aria-hero-form [data-lead-step-form]');
  await assertSolidVisitContinue(form);
  const marker='Bodka';
  await advanceLeadContact(form,marker);
  await assertLeadContactIntro(form);
  const breed=form.locator('input[name="pes"]');
  for(const [width,height] of [[1280,900],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>innerWidth===w&&!!document.querySelector('.lead-brand-live [data-paid-hero-reviews] > #recenzie'),width);
    if(await breed.count()||await form.getAttribute('data-lead-step')!=='2')throw Error('Changing paid Hero breakpoint reset the single form or its data');
  }
  await form.getByRole('button',{name:'Späť',exact:true}).click();
  const dogStepHeading=form.getByRole('heading',{name:'Ako sa volá váš psík?',exact:true});
  await page.waitForFunction(()=>document.activeElement?.matches('#aria-hero-form [data-lead-dog-step] h3'),null,{timeout:5000});
  if(!await dogStepHeading.isVisible()||await breed.inputValue()!==marker)throw new Error('Returning to dog details must focus the step heading');
  const mountedForm=await form.elementHandle();
  await activateFixtureControl(page.locator('[data-paid-hero-form-close]'));
  await page.waitForFunction(()=>document.activeElement?.matches('[data-paid-hero-form-jump]')&&document.querySelector('[data-paid-enrollment]')?.nextElementSibling?.matches('[data-paid-single-visit]')&&!document.querySelector('[data-paid-hero-relocated]')&&document.querySelector('[data-paid-hero-form-jump]')?.getAttribute('aria-expanded')==='false');
  if(await breed.inputValue()!==marker||!await mountedForm.evaluate(el=>el===document.querySelector('#aria-hero-form [data-lead-step-form]')))throw Error('Closing Hero enquiry must retain the exact form and draft below introductory visit');
  await openPaidHeroEnquiry(page);
  if(await breed.inputValue()!==marker||!await mountedForm.evaluate(el=>el===document.querySelector('#aria-hero-form [data-lead-step-form]')))throw Error('Reopening Hero enquiry must retain the exact form and draft');
  await activateFixtureControl(page.locator('[data-paid-hero-form-close]'));
  await page.waitForFunction(()=>document.activeElement?.matches('[data-paid-hero-form-jump]')&&!document.querySelector('[data-paid-hero-relocated]'));
  await breed.fill('');
  await form.getByRole('button',{name:'Pokračovať',exact:true}).waitFor({state:'visible'});
  // The FAQ/form journey leaves the page below Hero (and may leave focus
  // inside the form). Exercise the collapsed state before returning to the
  // actual Hero shortcut, just as a visitor would. Keep native hit testing.
  await page.evaluate(()=>{
    document.activeElement?.blur();
    const hero=document.querySelector('main > section.hero-safe-top');
    scrollTo({top:scrollY+hero.getBoundingClientRect().bottom+60,behavior:'instant'});
  });
  const guide=page.locator('[data-aria-lead-chat]');
  await page.waitForFunction(()=>document.querySelector('main > section.hero-safe-top').getBoundingClientRect().bottom<=0);
  await page.locator('[data-aria-lead-chat][data-aria-mobile-minimized]:not([data-aria-launcher-suppressed]) [data-aria-chat-trigger]').waitFor({state:'visible',timeout:5000});
  if(await guide.locator('[data-public-aria-open]').count()||await guide.locator('[data-aria-chat]').count())
    throw new Error('Below Hero Aria must remain collapsed until explicitly opened');
  await assertHeroAriaEntry(page);
  await guide.locator('[data-public-aria-open]').waitFor({state:'visible',timeout:5000});
  await assertPaidAriaChat(page);
  await assertCompactCampaignAria(page);
  if(!await assertArrivalImage(arrival,'Otvoriť v Google Mapách'))throw new Error('Campaign footer arrival map dimensions');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(()=>scrollY<5,null,{timeout:5000});
}

// APP-01 static regression for the slider fill direction in both engines.
// Pseudo-element background images are not exposed consistently by getComputedStyle.
if (!bellaris && brandPreviewCandidate) {
  const styles = fs.readFileSync(path.join(__dirname, '../src/styles.css'), 'utf8');
  const correctGradient = 'background: linear-gradient(to right, var(--color-coral) 0 var(--aria-puppy-progress, 0%), #e0e5e0 var(--aria-puppy-progress, 0%) 100%);';
  if (styles.split(correctGradient).length !== 3) {
    failures.push('Puppy age range must fill orange from left to thumb, gray from thumb to right in Chromium and Firefox');
  }
}

// Sample the rendered state without running the poll inside the page frame scheduler.
async function waitForFixtureSample(sample, timeout, failure) {
  const deadline=Date.now()+timeout;
  do {
    if(await sample())return;
    if(Date.now()>=deadline)break;
    await new Promise(resolve=>setTimeout(resolve,50));
  }while(Date.now()<deadline);
  throw Error(failure);
}

// Static font-backed geometry depends on the active surface, not on fonts
// another responsive widget might begin loading after the viewport changes.
async function waitForFixtureFonts(surface, selectors) {
  await surface.evaluate(async (root, selector) => {
    const samples = new Map();
    for (const el of root.querySelectorAll(selector)) {
      if (!el.getClientRects().length) continue;
      const {fontStyle, fontWeight, fontSize, fontFamily} = getComputedStyle(el);
      const font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
      const sample = el.textContent + (el.getAttribute('placeholder') || '');
      samples.set(font, (samples.get(font)||'') + sample);
    }
    await Promise.race([
      Promise.all([...samples].map(([font, sample]) => document.fonts.load(font, [...new Set(sample)].join('')))),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Fixture fonts did not resolve: '+selector)), 5000)),
    ]);
  }, selectors);
}

// Shared footer: test the real responsive wrapper and an isolated interactive
// iframe fixture. Never contact Google or send real consent/analytics requests.
// The shared application responds to the available form width, not the
// viewport alone (modal insets and the second-dog card reduce that width).
async function assertApplicationDogLayout(surface, engine, label) {
  const page=surface.page(), original=page.viewportSize(),en=await page.evaluate(()=>document.documentElement.lang==='en');
  const form=surface.locator('form').filter({has:page.locator('input[name="pes"]')});
  await form.locator('input[name="pes"]').waitFor({state:'visible'});
  const two=form.getByRole('radio',{name:en?'Register two dogs':'Chcem prihlásiť dvoch psíkov'});
  const one=form.getByRole('radio',{name:en?'Register one dog':'Chcem prihlásiť jedného psíka'});
  try {
    await activateFixtureControl(form.locator('label:has(input[name="pocet_psikov"][value="2"])'));
    if(!await two.isChecked())throw new Error('Two-dog choice did not select');
    await form.locator('input[name="pes2"]').waitFor({state:'visible'});
    for(const width of [320,375,390,430,1440]) {
      await page.setViewportSize({width,height:width>=1024?900:844});
      await waitForFixtureFonts(form,'label, legend, input, select, button');
      const sample=await form.evaluate(el=>{
        const expected=['identity','age-weight','sex-neuter'];
        const pairs=[['pes','plemeno'],['vek','vaha'],['pohlavie','kastrovana']];
        const rows=[...el.querySelectorAll('[data-application-dog-row]')];
        const checks=rows.map((row,i)=>{
          const [left,right]=row.children, a=left.getBoundingClientRect(),b=right.getBoundingClientRect(),r=row.getBoundingClientRect();
          const container=row.closest('.\\@container');
          const cs=getComputedStyle(container);
          const available=container.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
          const side=available>=350;
          const suffix=i>=3?'2':'';
          const names=[left,right].map(group=>group.querySelector('input')?.name);
          const correct=names.every((name,j)=>name===pairs[i%3][j]+suffix);
          const controls=[...row.querySelectorAll('.form-binary-choice-v292 > span')].map(node=>node.getBoundingClientRect());
          return {row:row.dataset.applicationDogRow,available,side,correct,
            geometry:side?Math.abs(a.bottom-b.bottom)<2&&a.right<=b.left+1:a.bottom<=b.top+1&&Math.abs(a.left-b.left)<2,
            fits:a.left>=r.left-1&&b.right<=r.right+1&&row.scrollWidth<=row.clientWidth+1,
            binary:controls.every(c=>c.height>=44&&c.width>=44)};
        });
        return {checks,order:rows.map(row=>row.dataset.applicationDogRow).join(',')===expected.concat(expected).join(','),
          noFrequency:!el.querySelector('[name="duvod"],[name="duvod2"]'),
          overflow:el.scrollWidth>el.clientWidth+2};
      });
      if(!sample.order||sample.checks.length!==6||sample.checks.some(c=>!c.correct||!c.geometry||!c.fits||!c.binary)||
          !sample.noFrequency||sample.overflow)
        throw new Error('Application layout '+label+' '+width+': '+JSON.stringify(sample));
      console.log('PASS application '+engine+' '+label+' '+width+' '+JSON.stringify(sample));
    }
    await page.setViewportSize(original);
    const next=form.getByRole('button',{name:en?'Continue':'Pokračovať',exact:true});
    const owner=form.locator('input[name="meno"]');
    const stepHeading=form.locator('h3[tabindex="-1"]');
    // React can expose the next fieldset before LongForm's next-frame
    // accessible focus handoff. Do not send input during that handoff.
    const waitForStepFocus=()=>stepHeading.evaluate(async heading=>{
      const started=performance.now();
      await new Promise((resolve,reject)=>{
        const check=()=>{
          if(!heading.isConnected)return reject(new Error('Application step heading detached before focus'));
          if(document.activeElement===heading)return resolve();
          if(performance.now()-started>3000)return reject(new Error('Application step focus did not reach its heading'));
          requestAnimationFrame(check);
        };
        check();
      });
    });
    if(await owner.isVisible())throw new Error('Owner step visible before dog details');
    await activateFixtureControl(next);
    if(await form.getAttribute('data-application-step')!=='1')throw new Error('Incomplete dogs passed step validation');
    for(const suffix of ['', '2']){
      const dogName = suffix ? 'Fixture dog 2' : 'Fixture dog 1';
      for(const [name,value] of [['pes',dogName],['plemeno','Labrador'],['vek','2 roky'],['vaha','25 kg'],['povaha','Fixture only']])await form.locator('[name="'+name+suffix+'"]').fill(value);
      for(const name of ['pohlavie','kastrovana'])await form.locator('label:has(input[name="'+name+suffix+'"])').first().click();
    }
    if(await form.locator('[name="duvod"],[name="duvod2"]').count())throw new Error('Unasked frequency still present');
    await activateFixtureControl(next);
    await owner.waitFor({state:'visible'});
    await waitForStepFocus();
    if(await form.locator('input[name="pes"]').isVisible())throw new Error('Both application steps visible');
    await owner.fill('Fixture owner');
    if(await owner.inputValue()!=='Fixture owner')throw new Error('Owner field did not receive the fixture value before phone entry');
    await form.locator('input[name="telefon"]').fill('912345678');
    const consent=form.locator('[data-application-owner-step] input[type="checkbox"][required]');
    if(await consent.count()!==1||await consent.isChecked())throw new Error('Application consent must exist, be required and start unchecked');
    const invalidConsent=await consent.evaluate(el=>el.validity.valueMissing);
    if(!invalidConsent)throw new Error('Unchecked application privacy consent did not fail validity');
    const payload=await form.evaluate(el=>Object.fromEntries(new FormData(el)));
    const retainedFields={dog1:payload.pes==='Fixture dog 1',dog2:payload.pes2==='Fixture dog 2',
      owner:payload.meno==='Fixture owner',noFrequency:!Object.hasOwn(payload,'duvod')&&!Object.hasOwn(payload,'duvod2')};
    if(Object.values(retainedFields).some(ok=>!ok))throw new Error('Hidden step fields missing from application payload '+JSON.stringify(retainedFields));
    await activateFixtureControl(form.getByRole('button',{name:en?'Back':'Späť',exact:true}));
    await form.locator('input[name="pes"]').waitFor({state:'visible'});
    await waitForStepFocus();
    if(await form.locator('input[name="pes2"]').inputValue()!=='Fixture dog 2'||await owner.inputValue()!=='Fixture owner')throw new Error('Step navigation lost application values');
    await activateFixtureControl(next);
    await owner.waitFor({state:'visible'});
    await waitForStepFocus();
    if(await owner.inputValue()!=='Fixture owner')throw new Error('Owner values lost on return');
    await activateFixtureControl(form.getByRole('button',{name:en?'Back':'Späť',exact:true}));
    await form.locator('input[name="pes"]').waitFor({state:'visible'});
    await waitForStepFocus();
    await activateFixtureControl(form.locator('label:has(input[name="pocet_psikov"][value="1"])'));
    if(!await one.isChecked())throw new Error('One-dog choice did not select');
    await form.locator('input[name="pes2"]').waitFor({state:'hidden',timeout:5000});
    console.log('PASS application step navigation and full FormData '+engine+' '+label);
  } catch(error) {
    // Do not mask the original failure by attempting to click a hidden dog
    // selector during cleanup (e.g. when step two remains active in WebKit).
    const state=await form.evaluate(el=>({step:el.dataset.applicationStep,selected:el.querySelector('input[name="pocet_psikov"]:checked')?.value,modal:!!el.closest('[role="dialog"]')})).catch(()=>null);
    throw new Error('Application interaction '+engine+' '+label+' '+JSON.stringify(state)+'; cause: '+(error?.stack||String(error)),{cause:error});
  } finally {
    await page.setViewportSize(original);
  }
}

async function assertDirectLegalRoute(browser,engine,target,origin) {
  for(let attempt=0;attempt<2;attempt++){
    const isolated=await browser.newContext({viewport:{width:320,height:844},isMobile:true,hasTouch:true});
    try{
      await isolated.route('**/*',route=>{
        const request=route.request(), url=new URL(request.url());
        return ['GET','HEAD'].includes(request.method())&&url.origin===origin?route.continue():route.abort();
      });
      const legal=await isolated.newPage();
      let response;
      try{
        response=await legal.goto(new URL(target+'/',base).href,{waitUntil:'domcontentloaded',timeout:40000});
      }catch(error){
        // Known sporadic WebKit transport crash during read-only local CI navigation.
        // Retry only once, on a fresh context. Never retry a bad HTTP response or assertion.
        if(attempt!==0||engine!=='webkit'||!brandPreviewCandidate||
           !String(error?.message||'').includes('page.goto: WebKit encountered an internal error'))throw error;
        console.warn('Transient WebKit navigation in direct legal fixture; rechecking '+target+' in a fresh context.');
        continue;
      }
      if(!response?.ok()||await legal.locator('main.site-brand h1').count()!==1)throw new Error('Legal route/brand missing '+target);
      return;
    }finally{await isolated.close();}
  }
}

async function assertBilingualLegalFooter(browser, engine) {
  const origin = new URL(base).origin;
  for (const language of ['sk','en']) {
    const english = language === 'en';
    const route = english ? '/en/dog-daycare-kosice/' : '/';
    const context = await browser.newContext({viewport:{width:320,height:844},isMobile:true,hasTouch:true});
    try {
      await context.route('**/*', route => {
        const request=route.request(), url=new URL(request.url());
        if (!['GET','HEAD'].includes(request.method()) || url.origin!==origin) return route.abort();
        return route.continue();
      });
      const page=await context.newPage();
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:40000});
      const reject=page.getByRole('button',{name:english?'Necessary only':'Len nevyhnutné',exact:true});
      await reject.waitFor({state:'visible',timeout:15000});
      const greeting=english?"My name is Aria and welcome to our website!":"Volám sa Aria a vítam ťa na našom webe!";
      const necessary=english?"Necessary cookies help the website work.":"Nevyhnutné cookies pomáhajú webu fungovať.";
      const optional=english?"You decide whether to allow functional, analytics and marketing cookies.":"O funkčných, analytických a marketingových cookies rozhoduješ ty.";
      const copy=page.locator('[data-cookie-panel] p').filter({hasText:necessary});
      if(await copy.count()!==1 || await copy.getByText(greeting,{exact:false}).count() || (await copy.innerText()).includes(greeting) || await copy.locator('br').count()!==(english?1:0) ||
          Number(await copy.evaluate(el=>getComputedStyle(el).fontWeight))<500 ||
          !await copy.evaluate((el,expected)=>{
            const parts=[''];for(const node of el.childNodes){if(node.nodeName==='BR')parts.push('');else if(node.nodeType===3)parts[parts.length-1]+=node.textContent;}
            const normalize=part=>part.replace(/\s+/g,' ').trim();
            return expected.english?parts.length===2&&parts.every((part,i)=>normalize(part)===expected.sentences[i]):
              parts.length===1&&normalize(parts[0])===expected.sentences.join(' ');
          },{english,sentences:[necessary,optional]}))
        throw new Error('Bilingual HOME cookie compact two-sentence copy/weight missing: '+language);
      for(const width of [320,390,1440]){
        await page.setViewportSize({width,height:844});
        if(await page.locator('[data-aria-cookie-head]').count())throw new Error('HOME cookie portrait must be absent: '+language+' '+width);
        await assertCookieBrandSurface(page);
      }
      await page.setViewportSize({width:320,height:844});
      await activateFixtureControl(reject);
      const nav=page.locator('footer [data-footer-legal]');
      await nav.waitFor({state:'visible'});
      const privacy=nav.getByRole('link',{name:english?'Privacy policy – GDPR':'Ochrana osobných údajov – GDPR'});
      const privacyPath=english?'/en/privacy':'/ochrana-osobnych-udajov';
      if(await privacy.getAttribute('href')!==privacyPath)throw new Error('Privacy link changed: '+language);
      const complaint=nav.getByRole('button',{name:english?'Complaints policy – goods':'Reklamačný poriadok – tovar',exact:true});
      for(const width of [320,1440]) {
        await page.setViewportSize({width,height:844});
        if(!await nav.evaluate(el=>{const children=[...el.children].map(x=>x.getBoundingClientRect());return children.length===2&&(el.closest('[data-footer-editorial]')?children[0].bottom<=children[1].top&&[...el.querySelectorAll('a,button')].every(a=>getComputedStyle(a).textDecorationLine==='none'&&a.getBoundingClientRect().height>=44):children[0].left<children[1].left)&&children.every(r=>r.left>=0&&r.right<=innerWidth+1)&&document.documentElement.scrollWidth<=innerWidth+1;}))
          throw new Error('Legal footer approved layout overflow: '+language+' '+width);
        await activateFixtureControl(complaint);
        const dialog=page.locator('[role="dialog"]').filter({has:page.locator('[data-goods-complaints]')});
        await dialog.waitFor({state:'visible'});
        const content=dialog.locator('[data-goods-complaints]');
        if(await content.locator('section').count()!==7)throw new Error('Incomplete goods policy '+language);
        const adr=content.locator('a[href^="https://www.soi.sk/"]');
        if(await adr.count()!==1||await adr.getAttribute('target')!=='_blank')throw new Error('ADR link missing '+language);
        const pdf=content.locator('a[download]');
        const expected=english?'/documents/complaints-policy-goods-en.pdf':'/documents/reklamacny-poriadok-tovar.pdf';
        if(await pdf.getAttribute('href')!==expected)throw new Error('PDF language/path mismatch '+language);
        const response=await page.request.get(new URL(expected,base).href);
        if(!response.ok()||(await response.body()).subarray(0,5).toString()!=='%PDF-')throw new Error('PDF response invalid '+language);
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
      }
      const operator=nav.getByRole('button',{name:english?'Operator details':'Údaje prevádzkovateľa',exact:true});
      await activateFixtureControl(operator);
      const verification=page.locator('[role="dialog"] [data-review-verification-policy]');
      await verification.waitFor({state:'visible'});
      const expectedReview=english?'We display a selection of reviews from Google and Facebook. Before publishing, we check that the reviewer has used our daycare services.':'Na webe zobrazujeme výber recenzií z Google a Facebooku. Pred zverejnením overujeme, či autor patrí medzi ľudí, ktorí využili služby škôlky.';
      if(await verification.locator('p').textContent()!==expectedReview)throw Error('Missing accessible review verification disclosure '+language);
      await page.keyboard.press('Escape');
      await verification.waitFor({state:'hidden'});
      // Separate the footer's modal/PDF context from each direct legal visit.
      // The public route still has to load successfully and satisfy its DOM check.
      for(const target of [privacyPath,english?'/en/cookies':'/cookies'])
        await assertDirectLegalRoute(browser,engine,target,origin);
      results.push({engine,scope:'legal-footer',language,status:'PASS'});
    } finally {await context.close();}
  }
}

// Editorial footer deliberately uses equal columns and a map capped at 480px.
// Keep the full visible map clickable and separate from contact details; at the
// wide design breakpoint its bottom aligns with the contact block. At smaller
// desktop widths the aspect ratio can make the map shorter, not overlapping.
function editorialFooterMapFits(g,width) {
  return !!g && Object.values(g).every(Number.isFinite) && g.width>=240 && g.height>=160 &&
    g.linkWidth>=g.width-2 && g.linkHeight>=g.height-2 && g.horizontalGap>=12 &&
    Math.abs(g.topDelta)<=2 && g.width+g.detailsWidth+g.horizontalGap<=g.gridWidth+2 &&
    (width>=1280 ? Math.abs(g.bottomDelta)<=8 : g.bottomDelta<=8);
}
function assertEditorialFooterMapGeometryGuard() {
  const actualShape={width:480,height:320,top:0,bottom:320,left:606,right:1086,detailsWidth:548,detailsHeight:321.4,topDelta:0,bottomDelta:-1.4,horizontalGap:58,gridWidth:1120,gridHeight:321.4,linkWidth:480,linkHeight:320};
  if(!editorialFooterMapFits(actualShape,1440))throw Error('Editorial map valid aligned geometry rejected');
  for(const bad of [{width:100,linkWidth:100},{height:70,linkHeight:70},{linkWidth:44},{horizontalGap:-5},{topDelta:20},{bottomDelta:80},{gridWidth:900}])
    if(editorialFooterMapFits({...actualShape,...bad},1440))throw Error('Editorial map geometry guard did not reject '+JSON.stringify(bad));
}

// Shared with the required full route: the short gate does not replace it.
async function assertDesktopFooterContact(footer) {
  const card = footer.locator('[data-footer-contact-card]');
  const sample = await card.evaluate((el) => {
    const email = el.querySelector('a[href^="mailto:"]'), phone = el.querySelector('a[href^="tel:"]');
    const map = el.querySelector('[data-footer-map]');
    if (!email || !phone || !map) return null;
    const field = link => link.closest('p')?.parentElement?.parentElement;
    const emailField = field(email), phoneField = field(phone), hoursField = emailField?.nextElementSibling;
    if (!emailField || !phoneField || !hoursField) return null;
    const textRects = link => {
      const range = document.createRange();
      range.selectNodeContents(link);
      return [...range.getClientRects()].filter(rect => rect.width > 0);
    };
    const emailLines = textRects(email), phoneLines = textRects(phone);
    const emailBox = emailField.getBoundingClientRect(), phoneBox = phoneField.getBoundingClientRect();
    const hoursBox = hoursField.getBoundingClientRect(), cardBox = el.getBoundingClientRect();
    // Measuring width against the whole card misses an email crossing into Hours.
    const inside = (rects, box) => rects.length > 0 && rects.every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1);
    return {
      emailLines: emailLines.length, phoneLines: phoneLines.length,
      emailInside: inside(emailLines, emailBox), phoneInside: inside(phoneLines, phoneBox),
      emailGap: hoursBox.top-emailBox.bottom,
      largerMap:map.getBoundingClientRect().width>el.querySelector('[data-footer-contact-details]').getBoundingClientRect().width,
      editorial:!!el.closest('[data-footer-editorial]'),
      mapGeometry:(()=>{const r=map.getBoundingClientRect(),d=el.querySelector('[data-footer-contact-details]').getBoundingClientRect(),g=el.querySelector('[data-footer-contact-grid]').getBoundingClientRect(),link=map.querySelector('a')?.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right,detailsWidth:d.width,detailsHeight:d.height,topDelta:r.top-d.top,bottomDelta:r.bottom-d.bottom,horizontalGap:r.left-d.right,gridWidth:g.width,gridHeight:g.height,linkWidth:link?.width,linkHeight:link?.height};})(),
      rowIcons:[...el.querySelectorAll('[data-footer-contact-row] > span')].length===4&&[...el.querySelectorAll('[data-footer-contact-row] > span')].every(icon=>getComputedStyle(icon).backgroundColor==='rgba(0, 0, 0, 0)'&&!!icon.querySelector('svg')),
      socialColors:(()=>{const links=[...el.querySelectorAll('[data-social-links="footer"] a')].filter(a=>a.getBoundingClientRect().width>0),rgb=a=>getComputedStyle(a.querySelector('svg')).color.match(/\d+(?:\.\d+)?/g)?.slice(0,3).map(Number);if(links.length!==2)return false;const [instagram,facebook]=links.map(rgb);return instagram?.length===3&&facebook?.length===3&&instagram[0]>instagram[1]&&instagram[0]>instagram[2]&&instagram[2]>instagram[1]&&facebook[2]>facebook[0]&&facebook[2]>facebook[1];})(),
      copyright:(()=>{const p=el.closest('footer').querySelector('[data-footer-copyright]'),parts=p?.querySelectorAll('span'),credit=el.closest('footer').querySelector('.footer-bellaris-liquid');return parts?.length===2&&Math.abs(parts[0].getBoundingClientRect().top-parts[1].getBoundingClientRect().top)<2&&credit.getBoundingClientRect().top>=p.getBoundingClientRect().bottom;})(),
      mapInside: map.getBoundingClientRect().right <= cardBox.right,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
  const width = await footer.page().evaluate(() => innerWidth);
  if(sample?.editorial)console.log('Editorial footer map '+width+' '+JSON.stringify(sample.mapGeometry));
  if (!sample || !sample.emailInside || !sample.phoneInside || !sample.mapInside ||
      sample.emailGap < 0 || !(sample.editorial ? editorialFooterMapFits(sample.mapGeometry,width) : sample.largerMap) || !sample.rowIcons || !sample.socialColors || !sample.copyright || sample.horizontalOverflow || sample.phoneLines !== 1 ||
      width >= 1280 && sample.emailLines !== 1) {
    throw new Error('Desktop footer contact rows overlap or wrap incorrectly at ' + width + ': ' + JSON.stringify(sample));
  }
}

async function assertContactPreflight(browser,engine) {
  assertEditorialFooterMapGeometryGuard();
  const origin=new URL(base).origin;
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const expectedHref=readPublicContent().MAP_LINK;
  try {
    await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({
      version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false
    })));
    await context.route('**/*',route=>{
      const request=route.request();
      return ['GET','HEAD'].includes(request.method())&&new URL(request.url()).origin===origin
        &&request.resourceType()!=='media'
        ?route.continue():route.abort();
    });
    const page=await context.newPage();
    const open=async target=>{
      const response=await page.goto(new URL(target,origin).href,{waitUntil:'domcontentloaded',timeout:12000});
      if(response?.status()!==200)throw Error('Contact preflight '+target+' returned '+response?.status());
    };
    for (const [target, mapLabel] of [
      ['/', 'Otvoriť v Google Mapách'],
      ['/en/dog-daycare-kosice/', 'Open in Google Maps'],
      ['/psia-skolka-kosice/', 'Otvoriť v Google Mapách'],
    ]) {
      await page.setViewportSize({width:1440,height:900});
      await open(target);
      const footer = page.locator('footer');
      await footer.locator('a[href^="mailto:"]').waitFor({state:'visible',timeout:8000});
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      for (const width of [1440,1280,1024]) {
        await page.setViewportSize({width,height:900});
        await assertDesktopFooterContact(footer);
      }
      for (const width of target === '/' ? [320,390] : [320]) {
        await page.setViewportSize({width,height:844});
        await assertLocalFooterArrivalImage(page,mapLabel,expectedHref);
      }
    }
    results.push({engine,scope:'contact-preflight',status:'PASS'});
    console.log('PASS '+engine+' contact preflight: desktop contact rows and SK/EN/LEAD footer maps');
  } catch(error) {
    results.push({engine,scope:'contact-preflight',status:'FAIL',error:error.message});
    failures.push(error);
    console.error('FAIL '+engine+' contact preflight: '+(error.stack||error.message));
  } finally { await context.close(); }
}

async function assertFooterMapGeometry(browser, engine) {
  const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const origin = new URL(base).origin;
  const routes = [...fullRoutes, '/produkty/', '/stojan-na-misky-pre-psa/', '/target-na-cvicenie-pre-psov/', '/blog/', '/blog/je-psia-skolka-vhodna-pre-kazdeho-psa/'];
  try {
    await context.addInitScript(() => {
      localStorage.setItem('chvostikovo-cookies', JSON.stringify({
        version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,
        functional:false,analytics:false,marketing:false
      }));
      const native=window.addEventListener;
      const ready=window.__footerConsentListeners=new Set();
      window.addEventListener=function(type,...args){
        const result=Reflect.apply(native,this,[type,...args]);
        if(type==='chvostikovo-open-cookie-settings'||type==='chvostikovo-consent-changed')ready.add(type);
        return result;
      };
    });
    await context.route('**/*', route => {
      const request = route.request(), url = new URL(request.url());
      if (request.method()==='GET' && url.origin==='https://www.google.com' &&
          url.pathname==='/maps' && url.searchParams.get('output')==='embed') {
        return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><body style="margin:0;background:#dcebd5"><div style="position:fixed;inset:0;background:repeating-linear-gradient(40deg,transparent 0 35px,#fff 36px 43px)"></div><button style="position:fixed;bottom:16px;right:16px;min-height:44px" aria-pressed="false" onclick="this.setAttribute(\'aria-pressed\',this.getAttribute(\'aria-pressed\')===\'false\'?\'true\':\'false\')">Map fixture control</button></body></html>'});
      }
      if (!['GET','HEAD'].includes(request.method()) || url.origin!==origin) return route.abort();
      return route.continue();
    });
    for (const route of routes) {
      const page = await context.newPage();
      const label = route.replaceAll('/','_');
      try {
        await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:40000});
        const map = page.locator('footer [data-footer-map]');
        await page.evaluate(()=>document.fonts.ready);
        await map.waitFor({state:'visible'});
        if (['/','/en/dog-daycare-kosice/','/psia-skolka-kosice/'].includes(route)) {
          const local=map.locator('a[data-daycare-arrival-map]');
          await assertLocalFooterArrivalImage(page,route.startsWith('/en/')?'Open in Google Maps':'Otvoriť v Google Mapách',readPublicContent().MAP_LINK);
          for(const width of [320,375,390,430,1440]){
            await page.setViewportSize({width,height:width>=1024?900:844});
            await centerFixtureControl(local);
            const layout=await local.evaluate(el=>{
              const r=el.getBoundingClientRect(),box=el.closest('[data-footer-map]').getBoundingClientRect();
              const badge=el.querySelector('span').getBoundingClientRect();
              return r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1&&
                Math.abs(r.width-box.width)<2&&badge.left>=r.left&&badge.right<=r.right&&badge.top>=r.top&&badge.bottom<=r.bottom;
            });
            if(!layout)throw Error('Local footer map badge fits at '+route+' '+width);
          }
          results.push({engine,route:'local footer map '+route,status:'PASS'});
          continue;
        }
        if (await map.count()!==1 || await map.locator('iframe').count()!==0 ||
            await map.getByRole('button',{name:/Otvoriť nastavenia cookies|Open cookie settings/}).count()!==1)
          throw new Error('Footer map must preserve the functional-consent placeholder: '+route);
        const fallbackRadius=await map.evaluate(el=>{
          const card=el.closest('[data-footer-contact-card]'),style=getComputedStyle(card);
          return Math.abs(parseFloat(getComputedStyle(el).borderTopLeftRadius)-
            Math.max(0,parseFloat(style.borderTopLeftRadius)-parseFloat(style.paddingRight)))<1;
        });
        if(!fallbackRadius)throw new Error('Consent placeholder corners must match the card inset: '+route);
        // Save through the real settings UI after it is hydrated. The
        // server-rendered placeholder is visible before consent effects attach.
        const cookieDialog=page.locator('[data-cookie-consent][role="dialog"]');
        const settings=map.getByRole('button',{name:/Otvoriť nastavenia cookies|Open cookie settings/});
        await page.waitForFunction(()=>window.__footerConsentListeners?.size===2,null,{timeout:10000});
        await activateFixtureControl(settings);
        await cookieDialog.waitFor({state:'visible',timeout:10000});
        const functional=cookieDialog.getByRole('switch',{name:/^(Funkčné|Functional)$/});
        if(await functional.getAttribute('aria-checked')!=='false')throw Error('Functional consent must start off: '+route);
        await activateFixtureControl(functional);
        if(await functional.getAttribute('aria-checked')!=='true')throw Error('Functional consent toggle did not take: '+route);
        await activateFixtureControl(cookieDialog.locator('[data-cookie-action="customize"]'));
        await cookieDialog.waitFor({state:'hidden',timeout:10000});
        await page.waitForFunction(()=>{
          const consent=JSON.parse(localStorage.getItem('chvostikovo-cookies')||'null');
          return consent?.functional===true&&consent.analytics===false&&consent.marketing===false;
        });
        await centerFixtureControl(map);
        const iframe=map.locator('iframe');
        await iframe.waitFor({state:'visible',timeout:10000});
        const src=await iframe.getAttribute('src');
        if(!src?.startsWith('https://www.google.com/maps?') || !src.includes('output=embed') ||
            !await iframe.getAttribute('title') || await iframe.getAttribute('loading')!=='lazy')
          throw new Error('Footer map URL, accessible title or lazy loading changed: '+route);
        const address=page.locator('footer [data-footer-contact-card] a').filter({hasText:'Poľská 6, 040 01 Košice'});
        if(await address.count()!==1 || await address.getAttribute('target')!=='_blank' ||
            !/^https:\/\//.test(await address.getAttribute('href')||''))
          throw new Error('External map address link missing: '+route);
        // Main, paid landing and EN get the entire width matrix. Other shared
        // footer consumers get mobile and desktop geometry/readback.
        const widths=['/','/psia-skolka-kosice/','/en/dog-daycare-kosice/'].includes(route)
          ? [320,375,390,430,1440] : [390,1440];
        for(const width of widths) {
          await page.setViewportSize({width,height:width>=1024?900:844});
          await centerFixtureControl(map);
          const sample=await map.evaluate(el=>{
            const card=el.closest('[data-footer-contact-card]'),frame=el.querySelector('iframe');
            const c=card.getBoundingClientRect(),m=el.getBoundingClientRect(),f=frame.getBoundingClientRect();
            const cs=getComputedStyle(card),ms=getComputedStyle(el),fs=getComputedStyle(frame);
            const root=parseFloat(getComputedStyle(document.documentElement).fontSize);
            const pad=parseFloat(cs.paddingRight),outer=parseFloat(cs.borderTopRightRadius);
            const radius=Math.max(0,outer-pad);
            const corners=['borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius'];
            const near=(a,b)=>Math.abs(a-b)<1.5;
            return {
              outer,pad,radius,inner:parseFloat(ms.borderTopRightRadius),
              preserved:near(outer,root*1.25+12)&&near(pad,root*(innerWidth>=640?1.75:1.25)),
              concentric:corners.every(key=>near(parseFloat(ms[key]),radius)),
              insets:near(c.right-m.right,pad)&&(innerWidth>=1024||
                near(m.left-c.left,pad)&&near(c.bottom-m.bottom,parseFloat(cs.paddingBottom))),
              frameFits:near(f.width,m.width)&&near(f.height,m.height)&&near(f.height,root*15)&&
                near(f.left,m.left)&&near(f.top,m.top),
              clipped:ms.overflowX==='hidden'&&ms.overflowY==='hidden',
              noOverflow:m.left>=0&&m.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1,
              interactive:fs.pointerEvents!=='none'&&document.elementFromPoint(m.left+m.width/2,m.top+m.height/2)===frame,
              cornerClipped:radius<8||document.elementFromPoint(m.left+1,m.top+1)!==frame
            };
          });
          if(!sample.preserved||!sample.concentric||!sample.insets||!sample.frameFits||
              !sample.clipped||!sample.noOverflow||!sample.interactive||!sample.cornerClipped)
            throw new Error('Footer map geometry '+route+' '+width+': '+JSON.stringify(sample));
          const control=page.frameLocator('footer [data-footer-map] iframe').getByRole('button',{name:'Map fixture control'});
          await control.waitFor({state:'visible',timeout:10000});
          const before=await control.getAttribute('aria-pressed');
          await control.click({timeout:5000});
          if(await control.getAttribute('aria-pressed')===before)
            throw new Error('Footer map iframe is not interactive: '+route+' '+width);
          await page.screenshot({path:path.join(out,'footer-map-'+engine+'-'+label+'-'+width+'.png')});
          console.log('PASS footer-map '+engine+' '+route+' '+width+' '+JSON.stringify(sample));
        }
        await page.evaluate(()=>{
          const consent=JSON.parse(localStorage.getItem('chvostikovo-cookies'));
          consent.functional=false;
          localStorage.setItem('chvostikovo-cookies',JSON.stringify(consent));
          window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed',{detail:consent}));
        });
        await iframe.waitFor({state:'detached',timeout:5000});
        await map.getByRole('button',{name:/Otvoriť nastavenia cookies|Open cookie settings/}).waitFor({state:'visible'});
        results.push({engine,route:'footer-map '+route,status:'PASS',widths});
      } catch(error) {
        const failure={engine,route:'footer-map '+route,status:'FAIL',error:error.message};
        failures.push(failure);results.push(failure);
        console.error('FAIL '+JSON.stringify(failure));
        await page.screenshot({path:path.join(out,'footer-map-'+engine+'-'+label+'-failure.png')}).catch(()=>{});
      } finally {await page.close();}
    }
  } finally {await context.close();}
}



// Keep the single-row navigation compact, legible and usable at the actual entry point.
async function assertHomeDockSurface(page) {
  const state=await page.locator('.mobile-dock[data-home-dock] .mobile-dock-bar').evaluate(bar=>{
    const css=getComputedStyle(bar),mobile=innerWidth<1024;
    return {paint:mobile?css.backgroundColor==='rgb(255, 255, 255)'&&css.backgroundImage==='none':css.backgroundColor==='rgb(255, 202, 128)'&&css.backgroundImage.includes('gradient'),
      languageHidden:!bar.parentElement.querySelector('[data-language-switch]'),
      barHeight:bar.getBoundingClientRect().height};
  });
  if(!state.paint||!state.languageHidden||state.barHeight>62)throw new Error('Compact single-row dock '+JSON.stringify(state));
}

async function assertCompactDockRow(page, expected, desktop=false) {
  const nav=page.locator('.mobile-dock[data-one-row-dock]');
  await nav.waitFor({state:'visible'});
  const state=await nav.locator('.mobile-dock-bar').evaluate(el=>{
    const r=el.getBoundingClientRect(), shown=[...el.querySelectorAll('a,button')].filter(a=>a.getClientRects().length);
    const boxes=shown.map(a=>a.getBoundingClientRect());
    return {labels:shown.map(a=>a.innerText.replace(/\s+/g,' ').trim()),visitWidth:el.querySelector('[data-dock-visit-trigger]')?.getBoundingClientRect().width??0,maxSibling:Math.max(...shown.filter(a=>!a.hasAttribute('data-dock-visit-trigger')).map(a=>a.getBoundingClientRect().width)),inside:r.left>=0&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1,
      ownRow:boxes.every(b=>Math.abs((b.top+b.bottom-boxes[0].top-boxes[0].bottom)/2)<3&&b.width>=44&&b.height>=44),
      separated:boxes.every((b,i)=>!i||boxes[i-1].right<=b.left+1),height:r.height,contact:el.querySelector('[data-dock-contact-trigger], [data-dock-visit-trigger]')?.getAttribute('aria-haspopup'),
      reserve:Math.max(parseFloat(getComputedStyle(document.body).paddingBottom),parseFloat(getComputedStyle(document.querySelector('[data-footer-editorial]')||document.body).paddingBottom))};
  });
  if(state.labels.join('|')!==expected.join('|')||!state.inside||!state.ownRow||!state.separated||state.height>62||state.contact!=='dialog'||!desktop&&(state.reserve<state.height||(state.visitWidth>0&&state.visitWidth<state.maxSibling+12)))throw new Error('Navigation row '+JSON.stringify(state));
}

async function assertCompactHomeMenu(page,en) {
  const wide=await page.evaluate(()=>innerWidth>=360);
  await assertCompactDockRow(page,en?['Home','How to enrol','Prices','Why us?','Facilities','Contact','Menu']:['Domov','Ako prihlásiť','Cenník','V čom sme iní','Priestory','Kontakt','Menu']);
  if(await page.locator('[data-true-home-dock] [data-dock-visit-trigger]').count())throw Error('Homepage still has a fixed visit CTA');
  const crop=await page.locator('[data-home-hero-photo] img').evaluateAll(imgs=>imgs.filter(img=>img.getClientRects().length).map(img=>getComputedStyle(img).objectPosition));
  if(crop.join('|')!=='50% 0%|50% 50%')throw new Error('Only the collies photo should use the top-biased crop: '+crop.join('|'));
  if(await page.locator('[data-home-hero-phone]').count())throw new Error('Duplicate mobile Hero phone');
  const puppy=page.locator('#steniatka a[href="'+(en?'/en/puppy-daycare-kosice/':'/psia-skolka-pre-steniatka/')+'"]');
  if(await puppy.count()!==1||await page.locator('#aria-puppy-check').count())throw new Error('Both localized homes link to the dedicated Puppy route');
}

async function restoreFixtureHomeNavigation(page) {
  await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
  const notice=page.locator('[data-cookie-consent][role="dialog"]');
  // Fresh fixtures intentionally clear consent on each document. The mobile dock
  // must remain hidden before the choice; restore necessary-only through its UI.
  if(!await page.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo-cookies')||'null')?.necessary===true)) {
    await notice.waitFor({state:'visible',timeout:5000});
    await activateFixtureControl(notice.locator('[data-cookie-action="necessary"]'));
    await notice.waitFor({state:'hidden',timeout:10000});
  }
  if(await page.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo-cookies')||'null')?.necessary)!==true)
    throw Error('Fixture HOME navigation must retain or restore necessary-only consent');
  const desktop=await page.evaluate(()=>innerWidth>=1024);
  await page.locator(desktop?'[data-home-sidebar]':'[data-one-row-dock]').waitFor({state:'visible',timeout:5000});
}

async function assertStandaloneNavGroups(root,en,mobile=false) {
  const home=en?'/en/dog-daycare-kosice/':'/',hub='/v-com-je-chvostikovo-ine/';
  const expected=en?[
    [home+'#en-what-is-daycare',home+'#en-first-visit'],
    ['en-benefits','en-review-archive','about','care','en-introductory-visit','en-regular-benefits','en-day-at-daycare'].map(id=>'/en/what-makes-chvostikovo-different/#'+id),
    [home+'#pricing',home+'#requirements','/en/daycare-facilities/',home+'#faq']
  ]:[
    ['/#co-je-psia-skolka','/#ako-prihlasit-psika'],
    [hub+'#nas-pristup',hub+'#recenzie',hub+'#o-nas',hub+'#starostlivost',hub+'#priebeh-uvodnej-navstevy',hub+'#vyhody-skolky',hub+'#den-v-psej-skolke'],
    ['/#cennik','/#podmienky','/priestory-skolky/','/#faq']
  ];
  const actual=await root.evaluate((el,mobile)=>{
    const groups=mobile?['[data-home-menu-group="daycare"]','[data-home-menu-group="about"]','[data-home-menu-top-level]']:['[data-sidebar-topics]','[data-sidebar-about]','[data-sidebar-top-level]'];
    const normalize=a=>{const url=new URL(a.getAttribute('href'),location.href);return url.pathname+url.hash;};
    const nodes=groups.map(s=>el.querySelector(s)),contactSelector=mobile?'[data-home-menu-contact]':'[data-sidebar-contact]',contact=nodes[2]?.querySelector(contactSelector+'[aria-haspopup="dialog"]');
    const followingLinks=h=>{const links=[];for(let n=h?.nextElementSibling;n?.matches('a[href]');n=n.nextElementSibling)links.push(n);return links;};
    const rows=mobile?[followingLinks(nodes[0]),followingLinks(nodes[1]),[...nodes[2]?.querySelectorAll('a[href]:not([data-home-menu-products],[data-home-menu-small])')||[]]]:nodes.map(n=>[...n?.querySelectorAll('a[href]')||[]]);
    const headings=mobile?nodes.slice(0,2):nodes.slice(0,2).map(n=>n?.previousElementSibling);
    const logo=el.querySelector('.chv-sidebar-logo'),cta=el.querySelector('[data-sidebar-visit]'),footer=el.querySelector('.chv-sidebar-footer');
    const brand=mobile||!!logo&&!!cta&&!!footer&&el.firstElementChild===logo&&cta.nextElementSibling===footer&&footer.nextElementSibling?.hasAttribute('data-sidebar-paws')&&logo.getBoundingClientRect().height>=44&&cta.getBoundingClientRect().height>=44&&logo.getBoundingClientRect().bottom<=el.querySelector('.chv-sidebar-scroll').getBoundingClientRect().top+1&&cta.getBoundingClientRect().bottom<=footer.getBoundingClientRect().top+1&&footer.getBoundingClientRect().bottom<=innerHeight;
    return {headings:headings.map(h=>h?.textContent.trim()),hrefs:rows.map(links=>links.map(normalize)),labels:rows[1].map(a=>a.textContent.trim()),brand,brandHrefs:mobile?null:[logo?.getAttribute('href'),cta?.getAttribute('href')],ordered:nodes.every(Boolean)&&nodes.slice(1).every((n,i)=>!!(nodes[i].compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)),
      contact:!!contact&&el.querySelectorAll(contactSelector).length===1&&!nodes[0]?.querySelector(contactSelector)&&!nodes[1]?.querySelector(contactSelector),
      contactLast:mobile?contact?.previousElementSibling===rows[2].at(-1)&&contact?.nextElementSibling?.matches('[data-home-menu-products]')&&contact.nextElementSibling.nextElementSibling?.matches('[data-home-menu-small]')&&!!nodes[2]?.querySelector('[data-home-menu-products][href="/produkty"]'):contact===nodes[2]?.lastElementChild,
      retained:mobile?!!el.querySelector('.one-row-menu-puppy[href]')&&!!nodes[2]?.querySelector('[data-home-menu-small] summary'):!!el.querySelector('[data-sidebar-puppy][href]')&&!!el.querySelector('[data-sidebar-mini]')&&el.querySelectorAll('ul[aria-label="Produkty"] a').length===2,
      safe:rows.flat().every(a=>new URL(a.getAttribute('href'),location.href).origin===location.origin)};
  },mobile);
  if(actual.headings.join('|')!==(en?'Dog daycare|What makes us different':'Psia škôlka|V čom sme iní')||JSON.stringify(actual.hrefs)!==JSON.stringify(expected)||actual.labels.join('|')!==(en?'Our approach|Reviews|Who will look after the dogs|How we care for your dog|Introductory visit|Daycare benefits|A day at daycare':'V čom sme iní|Recenzie|Kto sa postará o psíkov|Ako sa postaráme|Úvodná návšteva|Výhody škôlky|Deň v škôlke')||!actual.brand||(!mobile&&actual.brandHrefs.join('|')!==(en?home+'|/en/daycare-application/':'/|/prihlaska-do-skolky/'))||!actual.ordered||!actual.contact||!actual.contactLast||!actual.retained||!actual.safe)throw Error('Standalone exact localized nav groups '+(en?'EN':'SK')+' '+(mobile?'mobile':'desktop')+' '+JSON.stringify(actual));
}
async function openCompactMenu(page,en=false) {
  // Cross-document fixture navigation may clear consent on Home; always
  // restore via the real consent choice before using its gated mobile dock.
  if(isHomeCookieFixture(page)&&await page.evaluate(()=>innerWidth<1024))await restoreFixtureHomeNavigation(page);
  const trigger=page.locator('[data-one-row-dock]').getByRole('button',{name:'Menu',exact:true});
  await trigger.click();
  const panel=page.locator('.one-row-menu');
  await panel.waitFor({state:'visible'});
  const detail=await panel.evaluate(menu=>{
    const rect=node=>node?.getBoundingClientRect();
    const featured=menu.querySelector('.one-row-menu-featured');
    const [apply,puppy]=[...featured.children].map(rect);
    const applyStyle=getComputedStyle(featured.children[0]),puppyStyle=getComputedStyle(featured.children[1]);
    const links=menu.querySelector('.mobile-dock-menu-links');
    const duplicateLanguage=!!links.querySelector('[data-language-switch]');
    const dock=document.querySelector('[data-one-row-dock]');
    const visit=links.querySelector('[data-home-menu-visit]');
    const standalone=!!featured.querySelector('a.one-row-menu-application[href*="application/"],a.one-row-menu-application[href="/prihlaska-do-skolky/"]'),en=dock.getAttribute('data-variant')==='en';
    const logo=menu.querySelector('[data-home-menu-brand] img');
    const product=links.querySelector('[data-home-menu-products]');
    const columns=links.querySelector('[data-home-menu-columns]');
    const left=columns?.querySelector('[data-home-menu-column="primary"]');
    const right=columns?.querySelector('[data-home-menu-column="secondary"]');
    const center=node=>(rect(node).left+rect(node).right)/2;
    const mobileMore=Boolean(dock.hasAttribute('data-true-home-dock')&&innerWidth<1024);
    const columnStyle=right&&getComputedStyle(right,'::before');
    const alignedColumn=(col,align)=>[...col.querySelectorAll('a,button')].filter(e=>e.getClientRects().length).every(e=>getComputedStyle(e).textAlign===align&&rect(e).height>=44);
    const layoutOk=standalone?Boolean(columns&&[...columns.querySelectorAll('a,button')].filter(e=>e.getClientRects().length).every(e=>rect(e).height>=44)&&!visit&&logo&&Math.abs(center(logo)-center(links))<2):!mobileMore || Boolean(left&&right&&(standalone?!visit:!!visit)&&logo&&
      (standalone&&!en?right.firstElementChild?.getAttribute('href')==='/priestory-skolky/':/^#(?:priestory|spaces)$/.test(right.firstElementChild?.hash||''))&&
      Math.abs(rect(left).top-rect(right).top)<1&&rect(left).right<=rect(right).left&&
      columnStyle.borderInlineStartWidth==='1px'&&columnStyle.borderInlineStartColor==='rgba(56, 30, 49, 0.2)'&&
      alignedColumn(left,'start')&&alignedColumn(right,'end')&&
      (standalone?rect(logo).top>=rect(links).bottom-1:rect(visit).top-(rect(right).bottom-parseFloat(columnStyle.bottom))>=8&&rect(logo).top>=rect(links).bottom-1&&Math.abs(center(visit)-center(links))<2)&&Math.abs(center(logo)-center(links))<2);

    const visible=node=>node.getClientRects().length>0;
    const hrefs=new Set([...dock.querySelectorAll('a[href]')].filter(visible).map(a=>a.getAttribute('href')));
    const duplicates=[...links.querySelectorAll('a[href]')].filter(a=>visible(a)&&hrefs.has(a.getAttribute('href'))).map(a=>a.getAttribute('href'));
    return {
      fits:links.scrollWidth<=links.clientWidth+1&&rect(logo)?.bottom<=rect(menu).bottom+1&&rect(logo)?.top>=rect(menu).top&&apply.height>=44&&puppy.height>=44&&Math.abs(apply.top-puppy.top)<2&&apply.right<=puppy.left,
      colors:[applyStyle.backgroundColor,puppyStyle.backgroundColor],
      contactDuplicate:!!menu.querySelector('[data-dock-contact-trigger]'),faqInside:!!menu.querySelector('a[href$="#faq"]'),visit:!!menu.querySelector('[data-home-menu-visit]'), homepage:dock.hasAttribute('data-true-home-dock'),
      duplicates,
      textOnly:!links.querySelector(':scope > a > svg, :scope > button > svg, .one-row-menu-featured svg, [data-home-menu-columns] svg'),
      standalone,
      brand:!!logo && logo.alt==='Chvostíkovo' && rect(logo).width>0 && (standalone?!!(columns?.compareDocumentPosition(logo)&Node.DOCUMENT_POSITION_FOLLOWING):logo.parentElement?.parentElement===menu) && (standalone?true:dock.getAttribute('data-variant')==='en' ? !product : product===right?.lastElementChild && columns?.nextElementSibling===visit),
      standaloneLinks:!standalone||!!featured.querySelector('a.one-row-menu-application[href="'+(en?'/en/daycare-application/':'/prihlaska-do-skolky/')+'"]')&&(en?!!links.querySelector('a[href$="#en-introductory-visit"]'):links.querySelectorAll('a[href="/v-com-je-chvostikovo-ine/#nas-pristup"]').length===1&&!!links.querySelector('a[href="/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy"]')),
      layoutOk,
      duplicateLanguage,
      skContents:standalone?true:(['/#co-je-psia-skolka','/#prva-navsteva','/#priebeh-uvodnej-navstevy','/#starostlivost','/#den-v-psej-skolke','/#priestory']).every(href=>!!links.querySelector('a[href="'+href+'"]')),
    };
  });
  if(!detail.fits||!detail.layoutOk||detail.colors.join('|')!=='rgb(255, 228, 160)|rgb(249, 213, 232)'||detail.contactDuplicate||detail.visit!==(detail.homepage&&!detail.standalone)||!detail.standaloneLinks||(detail.homepage&&(!detail.faqInside||!detail.textOnly||!detail.brand))||
    (!detail.standalone&&detail.duplicates.length)||(!en&&!detail.skContents)||detail.duplicateLanguage)
    throw new Error('More dialog layout/locales/duplicate links '+JSON.stringify(detail));
  if(detail.standalone)await assertStandaloneNavGroups(panel,en,true);
  return panel;
}

async function openLanguageDropdown(page, current, mobile, verifyKeyboard=false) {
  const selector=mobile?'[data-mobile-language]':'[data-home-sidebar] .chv-sidebar-footer';
  const switcher=page.locator(selector+' details[data-language-switch="'+current+'"]');
  const summary=switcher.locator('summary');
  const other=current==='sk'?'en':'sk';
  const link=switcher.locator('a[lang="'+other+'"][hreflang="'+other+'"]');
  await summary.waitFor({state:'visible'});
  if(await link.isVisible() || await link.getAttribute('aria-label')!==(other==='en'?'English':'Slovenčina') ||
     await summary.getAttribute('aria-label')!==(current==='sk'?'Jazyk webu: Slovenčina':'Website language: English'))
    throw new Error('Language dropdown must start collapsed with full localized accessible names');
  if(mobile){
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    const placement=await summary.evaluate(summary=>{
      const r=summary.getBoundingClientRect(),pill=summary.firstElementChild.getBoundingClientRect();
      const title=document.querySelector('main h1')?.getBoundingClientRect();
      return r.width>=44&&r.width<=80&&r.height>=44&&pill.height<=32&&r.top>=0&&r.top<=50&&
        innerWidth-r.right>=8&&innerWidth-r.right<40&&(!title||title.top>=r.bottom);
    });
    if(!placement) throw new Error('Mobile language control must be compact, top-right and not overlap title when closed');
  }
  if(verifyKeyboard){
    await summary.focus();
    await page.keyboard.press('Enter');
    await link.waitFor({state:'visible'});
    await page.keyboard.press('Tab');
    if(!await link.evaluate(el=>document.activeElement===el)) throw Error('Language option is not next in keyboard order');
    await page.keyboard.press('Escape');
    await link.waitFor({state:'hidden'});
    if(!await summary.evaluate(el=>document.activeElement===el)) throw Error('Closing language choice must restore trigger focus');
    await summary.click();
    await page.mouse.click(3,3);
    await link.waitFor({state:'hidden'});
  }
  await summary.click();
  await link.waitFor({state:'visible'});
  const geometry=await link.evaluate((a,mobile)=>{
    const r=a.getBoundingClientRect(),s=a.parentElement.querySelector('summary').getBoundingClientRect();
    const pill=a.parentElement.querySelector('.site-language-pill');
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=44&&
      getComputedStyle(a).borderTopLeftRadius===getComputedStyle(pill).borderTopLeftRadius&&
      parseFloat(getComputedStyle(a).borderTopLeftRadius)>=r.height/2&&
      (mobile?r.top>=s.bottom:r.bottom<=s.top);
  },mobile);
  if(!geometry)throw Error('Language option must fit inside the viewport '+selector);
  return link;
}

async function assertCampaignNavigation(browser,engine) {
  for(const route of ['/psia-skolka-kosice/','/psia-skolka-pre-steniatka/']){
    const context=await browser.newContext({viewport:{width:320,height:844},reducedMotion:'reduce'});
    try{
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const page=await context.newPage();
      await page.goto(new URL(route,base).href);
      const nav=page.locator('.mobile-dock');
      await page.getByRole('button',{name:'Len nevyhnutné',exact:true}).click();
      const launcher=page.locator('[data-aria-chat-trigger]');
      const check=async width=>{
        await page.setViewportSize({width,height:844});
        if(route==='/psia-skolka-kosice/'){
          await launcher.waitFor({state:'visible'});
          await launcher.click({trial:true});
          if(await nav.count())throw new Error('Paid Aria landing must not mount a separate navigation bar '+route);
        }else{
          await assertPuppyHasNoFloatingAria(page);
          const sidebar=page.locator('[data-home-sidebar]');
          const mobile=width<1024;
          if(await nav.count()!==1 || await nav.isVisible()!==mobile ||
             await sidebar.count()!==1 || await sidebar.isVisible()===mobile ||
             await nav.locator('[data-subpage-main][href="/"]').count()!==1 ||
             await sidebar.locator('[data-subpage-sections] a[href$="#puppy-benefits"]').count()!==1 ||
             await nav.locator('a[href$="#puppy-benefits"]').count()!==1 ||
             await page.locator('[data-puppy-landing] > header').count())
            throw new Error('Puppy keeps exactly one shared navigation at each width, with local links '+width);
        }
      };
      await check(320);
      await check(1280);
      if(route==='/psia-skolka-pre-steniatka/'){
        await page.setViewportSize({width:320,height:844});
        const translation=await openLanguageDropdown(page,'sk',true);
        if(new URL(await translation.getAttribute('href'),base).pathname.replace(/\/$/,'')!=='/en/puppy-daycare-kosice')
          throw new Error('The mobile language option must lead to the paired puppy translation');
      }
      if(route==='/psia-skolka-kosice/'){
        await page.setViewportSize({width:390,height:844});
        for(const [selector,id] of [['[data-paid-home-places-link]','priestory']]){
          await page.goto(new URL(route+'?utm_source=fixture&utm_campaign=paid_guide',base).href);
          await activateFixtureControl(page.locator(selector));
          await page.waitForFunction(id=>location.pathname==='/'&&location.hash==='#'+id&&document.getElementById(id)?.getBoundingClientRect().top<240,id);
          const retained=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('chvostikovo_traffic_attribution')||'{}'));
          if(retained.campaign!=='paid_guide'||!retained.landing_page?.includes('/psia-skolka-kosice/'))
            throw Error('Same-origin HOME link must retain paid first-touch attribution');
        }
      }
      console.log('PASS '+engine+' scoped Aria and navigation for '+route);
    }finally{await context.close();}
  }
}

// Stage 1 is a separate editorial URL. Use the existing navigation lane,
// fresh read-only contexts and the same built artifact (no new browser workflow).
async function assertHubOpening(page){
  const desktop=await page.evaluate(()=>innerWidth>=1024),root=page.locator('[data-hub-opening]');
  const image=root.locator(desktop?':scope > div > img':':scope img:visible').first();
  await image.evaluate(img=>img.decode());
  const shape=await root.evaluate((el,desktop)=>{
    const grid=el.firstElementChild,photo=desktop?grid.querySelector(':scope > img'):grid.querySelector(':scope > div img'),r=photo.getBoundingClientRect(),g=grid.getBoundingClientRect(),style=getComputedStyle(photo);
    const headings=[...el.querySelectorAll('article h2')],copy=grid.lastElementChild.getBoundingClientRect();
    const lines=h=>{const range=document.createRange();range.selectNodeContents(h);return new Set([...range.getClientRects()].filter(a=>a.width>0).map(a=>Math.round(a.top))).size;};
    const visibleSource=desktop?photo.naturalWidth*r.height/r.width:0,top=(photo.naturalHeight-visibleSource)*parseFloat(style.objectPosition.split(' ')[1])/100;
    return {headings:headings.map(h=>h.textContent.trim()),lineCounts:headings.map(lines),legible:headings.every(h=>parseFloat(getComputedStyle(h).fontSize)>=17&&h.scrollWidth<=h.clientWidth+1),photo:photo.currentSrc.includes('approach-dogs-2665')&&photo.naturalWidth===1080&&photo.naturalHeight===1440&&style.objectFit==='cover',responsive:desktop?r.right<=copy.left&&r.width/g.width<.43&&Math.abs(r.width/r.height-1080/1180)<.025&&top>=180&&top<=250&&top+visibleSource>=1320&&style.filter.includes('brightness(1.035)')&&style.filter.includes('saturate(1.07)'):grid.querySelectorAll(':scope > div img').length===2&&r.bottom<=copy.top+1,sourceTop:desktop?top:null,sourceBottom:desktop?top+visibleSource:null,rect:[r.width,r.height],gap:copy.left-r.right};
  },desktop);
  if(shape.headings.join('|')!=='Miesto, kam sa psíkovia tešia|Každého škôlkara poznáme|Bezpečie a pohoda sú na prvom mieste'||!shape.legible||!shape.photo||!shape.responsive||desktop&&shape.lineCounts.some(n=>n!==1))throw Error('Hub opening crop must preserve both dogs, retain mobile photo pair and fit readable headings '+(await page.viewportSize()).width+' '+JSON.stringify(shape));
  console.log('PASS hub opening crop/headings '+(await page.viewportSize()).width+' '+JSON.stringify(shape));
}
async function assertApproachHub(browser,engine) {
  const route='/v-com-je-chvostikovo-ine/';
  for(const width of [320,390,1280]) {
    const mobile=width<500;
    const context=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
    try {
      await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const page=await context.newPage();
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      const response=await page.goto(new URL(route,base).href);
      if(!response?.ok())throw new Error('Approach hub failed direct navigation '+width);
      await page.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});
      await page.evaluate(()=>document.fonts.ready);
      const layout=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect(),h=rect('h1'),section=rect('#nas-pristup'),sidebar=rect('[data-home-sidebar]'),language=rect('[data-mobile-language]'),deck=[...document.querySelectorAll('#recenzie [data-review-manual]')].find(e=>e.getBoundingClientRect().width>0),names=[...deck.querySelectorAll('[data-review-pair] figcaption')].map(e=>e.textContent.trim());
        const textRange=document.createRange();textRange.selectNodeContents(document.querySelector('h1'));
        return {headingTextTop:textRange.getBoundingClientRect().top,headingSize:parseFloat(getComputedStyle(document.querySelector('h1')).fontSize),heading:document.querySelector('h1')?.textContent,headingFont:getComputedStyle(document.querySelector('h1')).fontFamily,fontLoaded:document.fonts.check('700 16px "Plus Jakarta Sans"'),h1s:document.querySelectorAll('h1').length,eyebrow:!!document.querySelector('#nas-pristup>div>div>span'),top:h.top,topPadding:parseFloat(getComputedStyle(document.querySelector('#nas-pristup')).paddingTop),sectionLeft:section.left,languageBottom:language.bottom,sidebarWidth:sidebar.width,oldHeader:document.querySelectorAll('header.fixed').length,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,reviewTracks:document.querySelectorAll('#recenzie [data-review-manual]').length,reviews:new Set(names).size,sections:[...document.querySelectorAll('main>section,main>[data-approach-safety]')].map(e=>e.id||(e.hasAttribute('data-hub-application-cta')?'application-cta':e.querySelector('h2')?.textContent)),stages:document.querySelectorAll('#priebeh-uvodnej-navstevy [data-home-visit-stage]').length,safety:!!document.querySelector('#priebeh-uvodnej-navstevy [data-home-visit-safety]'),facilities:document.querySelector('[data-sidebar-top-level] a[href="/priestory-skolky/"]')?.getAttribute('href'),bottomApp:document.querySelectorAll('[data-hub-application-cta] a[href="/prihlaska-do-skolky/"]').length,ctaHeading:document.querySelector('[data-hub-application-cta] h2')?.textContent,ctaDogs:document.querySelectorAll('[data-hub-cta-dogs] img').length,ctaMini:document.querySelectorAll('[data-hub-cta-dogs] img[src*="mini-two-pugs" ]').length,oldTeasers:!!document.querySelector('main > #priestory, #hub-visit-title'),oneMonty:document.querySelectorAll('[data-hub-introductory-enquiry] [data-monty-contact]').length===1&&document.querySelectorAll('main [data-lead-step-form]').length===1};
      });
      await assertHubOpening(page);
      if(!mobile){
        // Each added desktop width proves the actual initial responsive crop
        // without resizing a live hydrated journey (Chromium may destroy its
        // execution context during resize). Preserve the original 1280 page.
        for(const size of [1024,1440]){
          const sized=await context.newPage();
          try{
            await sized.setViewportSize({width:size,height:844});
            const response=await sized.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
            if(!response?.ok())throw Error('Hub responsive opening HTTP '+size);
            await sized.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});
            await sized.evaluate(()=>document.fonts.ready);
            if(new URL(sized.url()).pathname!==route)throw Error('Hub responsive opening escaped actual route '+size+' '+sized.url());
            await assertHubOpening(sized);
          }finally{await sized.close();}
        }
      }
      const sections=['nas-pristup','recenzie','o-nas','Bezpečie a zdravie','prva-navsteva','vyhody-skolky','den-v-psej-skolke','application-cta'];
      if(layout.h1s!==1||layout.heading!=='V čom je Chvostíkovo iné?'||!layout.headingFont.includes('Plus Jakarta Sans')||!layout.fontLoaded||layout.eyebrow||layout.oldHeader||layout.scroll>layout.client+1||layout.reviewTracks!==2||layout.reviews!==20||layout.sections.join('|')!==sections.join('|')||layout.stages!==3||!layout.safety||layout.facilities!=='/priestory-skolky/'||layout.bottomApp!==1||layout.ctaHeading!=='Pridá sa aj váš psík?'||layout.ctaDogs!==3||layout.ctaMini!==1||layout.oldTeasers||!layout.oneMonty||(mobile?(layout.topPadding<40||layout.top<layout.languageBottom||layout.top-layout.languageBottom>100):(layout.top<40||layout.top>120||layout.sidebarWidth<190||layout.sectionLeft<layout.sidebarWidth-1)))throw new Error('Approach hub layout '+width+' '+JSON.stringify(layout));
      const preserved=await page.evaluate(()=>{const about=document.querySelector('#o-nas'),intro=about.querySelector('[data-about-intro]'),long=about.querySelector('[data-about-expanded]'),trust=about.querySelector('[data-home-owner-trust]'),quote=trust.querySelector('[data-owner-quote]'),signature=trust.querySelector('[data-owner-signature]'),care=document.querySelector('[data-home-care-points]'),health=care.querySelector('[data-home-care-health]'),cert=document.querySelector('[data-safety-certificates]'),label=cert.querySelector('[data-safety-heading-copy]'),icon=cert.querySelector('[data-safety-heading] svg'),explanation=cert.querySelector('[data-safety-copy]'),diplomas=cert.querySelector('[data-safety-diplomas]');const bounds=e=>e.getBoundingClientRect();return {story:!!intro&&!!long&&['Adriana a Marek','írskych vlkodavov','weimarského stavača','ruského barzoja','už druhý rok'].every(x=>intro.textContent.includes(x))&&['útulku','dočasnej opatere','druhom domove','zodpovednosť a pozornosť'].every(x=>long.textContent.includes(x))&&getComputedStyle(intro).textAlign==='center'&&getComputedStyle(long).textAlign==='center',trust:trust.querySelectorAll('[data-home-trust-mark] g ellipse').length===4&&quote.textContent==='„Vieme, že zveriť svojho psíka niekomu inému nie je len tak. Aj pre neho sú prvé dni v novom prostredí veľkou zmenou. Preto mu dávame dostatok času, aby si na nás, škôlku a svojich psích kamošov zvykol vlastným tempom. Chceme, aby ste od nás ráno odchádzali s pokojom a vedeli, že váš psík je v dobrých rukách. A aby sa k nám aj on vždy rád vracal.“'&&signature.textContent==='Adriana, Marek a naši štvornohí parťáci 🐾'&&getComputedStyle(signature).color==='rgb(147, 67, 105)',care:care.querySelectorAll('[data-home-care-photo]').length===4&&care.querySelectorAll('.home-care-points > li').length===5&&[...care.querySelectorAll('li:not([data-hub-rest-row])')].every(x=>!!x.querySelector('p strong')&&x.querySelector('img')?.alt&&getComputedStyle(x.querySelector('img')).objectFit==='contain')&&care.querySelectorAll('li h3 .daycare-check').length===0&&care.querySelector('li[data-hub-rest-row] h3[data-rest-heading]')?.textContent==='Naučiť sa oddychovať je rovnako dôležité ako naučiť sa hrať.'&&!!care.querySelector('li[data-hub-rest-row] p[data-home-care-rest]')&&health.querySelector('h3')?.textContent.trim()==='Dbáme aj na zdravie'&&/alergiu.*chronické.*maškrty/.test(health.textContent),certs:cert.querySelectorAll('img').length===2&&[...cert.querySelectorAll('img')].every(img=>/Certifikát – workshop prvej pomoci pre psov/.test(img.alt))&&label.textContent==='Zdravie vášho psíka je pre nás prvoradé'&&label.parentElement.matches('h3[data-safety-heading]')&&!icon&&!!explanation.querySelector('strong')&&[...diplomas.querySelectorAll('img')].every(img=>{const maximum=parseFloat(getComputedStyle(img).maxWidth),gap=parseFloat(getComputedStyle(diplomas).columnGap),cell=(diplomas.clientWidth-gap)/2;return maximum>=(innerWidth>=640?224:192)&&Math.abs(img.getBoundingClientRect().width-Math.min(maximum,cell))<2;})&&getComputedStyle(cert.firstElementChild).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(cert.closest('[data-approach-safety]')).backgroundColor==='rgb(255, 232, 207)'&&bounds(explanation).top>=bounds(label).bottom&&bounds(diplomas).top>=bounds(explanation).bottom&&/workshop prvej pomoci pre psov/.test(explanation.textContent),day:document.querySelectorAll('#den-v-psej-skolke li h3').length===3};});if(Object.values(preserved).some(v=>!v))throw Error('Full approved story, care, certificate and day content moved to hub '+JSON.stringify(preserved));
      const editorial=await page.evaluate(()=>{const intro=document.querySelector('#o-nas [data-about-intro]'),photo=document.querySelector('#o-nas .order-1:has(>img)'),care=[...document.querySelectorAll('[data-home-care-points] .home-care-points>li')],benefits=[...document.querySelectorAll('[data-hub-benefits-copy] article')],copy=document.querySelector('[data-hub-benefits-copy]'),section=document.querySelector('[data-hub-benefits]'),quotation=document.querySelector('[data-hub-benefits-quote]'),bounds=e=>e.getBoundingClientRect(),desktop=innerWidth>=768,wide=innerWidth>=1280,grid=benefits.map(bounds);return {team:bounds(photo).bottom<=bounds(intro).top+1,care:care.length===5&&care.every(row=>{const a=bounds(row.querySelector(':scope > img,:scope > figure')),b=bounds(row.querySelector(':scope > div'));return desktop?a.right<=b.left+1:a.bottom<=b.top+1;})&&care[4].hasAttribute('data-hub-rest-row'),benefits:benefits.map(article=>article.querySelector('h3')?.textContent).join('|')==='Psia komunita|Pohyb a kondícia|Socializácia a pokoj|Pravidelnosť a známy rytmus'&&benefits[0].querySelector('strong')?.textContent==='známych kamošov'&&benefits[0].textContent.includes('Psy sú spoločenské tvory.')&&benefits[0].textContent.includes('vždy s rešpektom k ich povahe.')&&benefits.every(article=>!!article.querySelector('strong')&&article.querySelectorAll('[data-hub-benefit-icon]').length===1&&getComputedStyle(article.querySelector('h3')).color==='rgb(72, 32, 57)')&&getComputedStyle(section).backgroundColor==='rgb(255, 240, 213)'&&!section.querySelector('img,[data-hub-benefits-photo]')&&getComputedStyle(copy).display==='grid'&&(wide?grid.every((r,i)=>!i||r.left>=grid[i-1].right-1&&Math.abs(r.top-grid[0].top)<2):desktop?grid[0].right<=grid[1].left+1&&grid[2].right<=grid[3].left+1&&Math.abs(grid[0].top-grid[1].top)<2&&Math.abs(grid[2].top-grid[3].top)<2&&grid[2].top>=Math.max(grid[0].bottom,grid[1].bottom):grid.every((r,i)=>!i||r.top>=grid[i-1].bottom&&Math.abs(r.left-grid[0].left)<2)),quote:quotation.querySelector('blockquote')?.textContent.includes('Každý psík má trochu iné predstavy o peknom dni')&&quotation.querySelector('figcaption')?.textContent==='Adriana a Marek'&&getComputedStyle(quotation).backgroundColor==='rgb(245, 215, 229)'&&!quotation.querySelector('svg')&&benefits[2].querySelector('[data-hub-benefit-icon] path')?.getAttribute('d')==='M7.1 5.3C8.5 4.3 10.1 4 12 4s3.5.3 4.9 1.3M7 5.4 4.8 4.5c-1.6-.6-2.8 1.4-3.1 4.3-.3 2.4.4 4.4 2.2 4.3 1.7-.1 2.5-2.6 3.1-7.7ZM17 5.4l2.2-.9c1.6-.6 2.8 1.4 3.1 4.3.3 2.4-.4 4.4-2.2 4.3-1.7-.1-2.5-2.6-3.1-7.7ZM5.2 12.5c.3 4.8 3.1 7.5 6.8 7.5s6.5-2.7 6.8-7.5'};});if(Object.values(editorial).some(v=>!v))throw Error('Hub annotated photo, benefit and quotation layout '+JSON.stringify(editorial));
      const nav=page.locator(mobile?'[data-one-row-dock][data-subpage-dock]':'[data-home-sidebar]');
      const routeNav=async()=>mobile?await openCompactMenu(page):nav;
      await (await routeNav()).locator('a[href="/v-com-je-chvostikovo-ine/#recenzie"]').click();
      await page.waitForURL(/#recenzie$/);
      await page.waitForFunction(()=>Math.abs(document.querySelector('#recenzie').getBoundingClientRect().top-8)<5);
      await (await routeNav()).locator('a[href="/v-com-je-chvostikovo-ine/#nas-pristup"]').click();
      await page.waitForURL(u=>u.pathname==='/v-com-je-chvostikovo-ine/'&&u.hash==='#nas-pristup');
      await page.waitForFunction(()=>{const section=document.querySelector('#nas-pristup'),top=section.getBoundingClientRect().top;return Math.abs(top-8)<5||scrollY<5&&top>=0&&top<innerHeight/4;});
      if(mobile){const menu=await openCompactMenu(page);await menu.locator('[data-home-menu-top-level] a[href="/priestory-skolky/"]').click();}else{await assertStandaloneNavGroups(nav,false);await nav.locator('[data-sidebar-top-level] a[href="/priestory-skolky/"]').click();}
      await page.waitForURL(/\/priestory-skolky\/$/);await page.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});
      if(await page.locator('h1').textContent()!=='Priestory škôlky')throw Error('Facilities must be a standalone article with original navigation');
      const cards=await page.locator('[data-approach-space-hygiene] article').evaluateAll(rows=>rows.map(e=>{const style=getComputedStyle(e);return {icon:e.querySelector('[aria-hidden="true"]')?.textContent,title:e.querySelector('h4')?.textContent,radius:parseFloat(style.borderRadius),shadow:style.boxShadow,strong:e.querySelector('p strong')?.textContent};}));
      if(cards.length!==3||cards.map(c=>c.title).join('|')!=='Pravidelná dezinfekcia|Germicídna lampa s ozónom|Každodenná čistota'||cards.some(c=>!c.icon||!c.radius||c.shadow==='none')||cards.map(c=>c.strong).join('|')!=='pravidelne dezinfikujeme|germicídnu lampu s ozónom|dôkladne upratujeme')throw Error('Original hygiene panels and three key phrases retained on facilities route');
      const arrival=page.locator('[data-spaces-arrival]'),arrivalText=await arrival.textContent();
      const directionStrong=await arrival.locator('p strong').allTextContents();
      if(await arrival.count()!==1||!['Starej nemocnice','Rastislavovej','autoumyvárni','doľava do areálu','za Telekomom','12 a 54','Starou nemocnicou a Verejným cintorínom'].every(x=>arrivalText.includes(x))||
        !['Poľskej 6 v Košiciach','bezplatné parkovisko','Poľská','Starou nemocnicou a Verejným cintorínom','Starej nemocnice','Rastislavovej ulici','Pri autoumyvárni odbočte na Poľskú ulicu','doľava do areálu','za Telekomom','MHD','autobusy č. 12 a 54'].every(x=>directionStrong.includes(x))||
        await arrival.locator('[data-spaces-public-transport]').count()!==1||await arrival.locator('a').count()!==0||await page.locator('footer [data-daycare-arrival-map]').getAttribute('href')!==readPublicContent().MAP_LINK||await page.locator('footer [data-daycare-arrival-map]').getAttribute('target')!=='_blank')throw Error('Facilities arrival details and universal Google Maps link');
      await page.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready;});
      const place=await page.evaluate(()=>{const h=document.querySelector('[data-spaces-page-heading]'),r=document.createRange();r.selectNodeContents(h);const arrival=document.querySelector('[data-spaces-arrival]'),indoor=document.querySelector('[data-approach-space-group]');return {top:r.getBoundingClientRect().top,size:parseFloat(getComputedStyle(h).fontSize),arrivalBefore:!!(h.compareDocumentPosition(arrival)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(arrival.compareDocumentPosition(indoor)&Node.DOCUMENT_POSITION_FOLLOWING)};});
      if(!place.arrivalBefore||mobile&&(Math.abs(place.top-layout.headingTextTop)>2||Math.abs(place.size-layout.headingSize)>0.25))throw Error('Facilities heading/arrival placement '+JSON.stringify({place,hubTop:layout.headingTextTop,hubSize:layout.headingSize}));
      const translated=await context.newPage();
      try{
        await translated.goto(new URL('/en/what-makes-chvostikovo-different/',base).href);await translated.locator('#approach-title').waitFor({state:'visible'});await translated.evaluate(()=>document.fonts.ready);
        const enHubTitle=await translated.locator('#approach-title').evaluate(h=>{const r=document.createRange();r.selectNodeContents(h);return {top:r.getBoundingClientRect().top,size:parseFloat(getComputedStyle(h).fontSize)}});
        await translated.goto(new URL('/en/daycare-facilities/',base).href);
        const enArrival=translated.locator('[data-spaces-arrival]');await enArrival.waitFor({state:'visible'});await translated.evaluate(()=>document.fonts.ready);
        const enText=await enArrival.textContent();for(const part of ['Old Hospital','Public Cemetery','Rastislavova Street','car wash','turn left','behind Telekom','Free parking','buses 12 and 54'])if(!enText.includes(part))throw Error('EN directions missing '+part);
        if(await enArrival.locator('[data-spaces-public-transport]').count()!==1||await enArrival.locator('a').count()!==0||await translated.locator('footer [data-daycare-arrival-map]').getAttribute('href')!==readPublicContent().MAP_LINK)throw Error('EN transport/map parity');
        const enPlace=await translated.evaluate(()=>{const h=document.querySelector('[data-spaces-page-heading]'),r=document.createRange();r.selectNodeContents(h);const a=document.querySelector('[data-spaces-arrival]'),i=document.querySelector('[data-approach-space-group]');return {top:r.getBoundingClientRect().top,size:parseFloat(getComputedStyle(h).fontSize),arrivalBefore:!!(a.compareDocumentPosition(i)&Node.DOCUMENT_POSITION_FOLLOWING)};});
        if(!enPlace.arrivalBefore||mobile&&(Math.abs(enPlace.top-enHubTitle.top)>2||Math.abs(enPlace.size-enHubTitle.size)>0.25))throw Error('EN facilities heading parity '+JSON.stringify({enPlace,enHubTitle}));
      }finally{await translated.close();}
      if(mobile){const menu=await openCompactMenu(page);await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});}else await assertStandaloneNavGroups(page.locator('[data-home-sidebar]'),false);
      const groups=page.locator('[data-approach-space-group]');
      if(await groups.first().locator('p strong').allTextContents().then(v=>v.join('|'))!=='vykurované vnútorné miestnosti|bezpečný vonkajší výbeh|približne 80 m²')throw Error('Facilities three distinct emphasized editorial phrases');
      if(await groups.count()!==2)throw new Error('Facilities needs two photo groups');
      for(let i=0;i<2;i++){
        const group=groups.nth(i),heading=['Vnútorné priestory','Výbeh'][i];
        await group.scrollIntoViewIfNeeded();
        const geometry=await group.evaluate(e=>{const outer=e.getBoundingClientRect();return {heading:e.querySelector('h3')?.textContent,outer:{left:outer.left,right:outer.right,width:outer.width},pictures:[...e.querySelectorAll('img')].map(x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,width:r.width,source:x.getAttribute('srcset'),src:x.getAttribute('src')};}),dots:getComputedStyle(e.querySelector('[data-approach-space-dots]')).display};});
        if(geometry.heading!==heading||geometry.pictures.length!==(i===0?5:3)||geometry.pictures.some((p,index)=>p.width<=0||(i===0&&index>=3?!(p.src?.includes(index===3?'facilities-interior-1288':'facilities-interior-0964')&&!p.source):!p.source))||
          (mobile?(geometry.dots==='none'||Math.abs(geometry.pictures[0].width-geometry.outer.width)>2):(i===0?geometry.dots==='none':geometry.dots!=='none'||geometry.pictures.some(p=>p.left<geometry.outer.left-2||p.right>geometry.outer.right+2||Math.abs(p.top-geometry.pictures[0].top)>1))))throw new Error('Approach photo layout '+width+' '+JSON.stringify(geometry));
        if(mobile){
          const dots=group.locator('[data-approach-space-dots] button[aria-label^="Fotografia "]');
          if(await dots.count()!==(i===0?5:3))throw new Error('Facilities mobile dots must cover every original photo');
          await dots.nth(1).click();
          await page.waitForFunction(i=>{const g=document.querySelectorAll('[data-approach-space-group]')[i];return g.querySelectorAll('[data-approach-space-dots] button[aria-label^="Fotografia "]')[1].getAttribute('aria-current')==='true'&&Math.abs(g.querySelectorAll('img')[1].getBoundingClientRect().left-g.getBoundingClientRect().left)<3;},i);
          await dots.nth(0).click();
          await page.waitForFunction(i=>document.querySelectorAll('[data-approach-space-group]')[i].querySelectorAll('[data-approach-space-dots] button[aria-label^="Fotografia "]')[0].getAttribute('aria-current')==='true',i);
        }
      }
      if(!mobile){await page.locator('[data-home-sidebar] .chv-sidebar-logo').click();await page.waitForURL(u=>u.pathname==='/'&&!u.hash);await page.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});}
      if(width===390){await page.goto(new URL(route,base).href);const reviewUrl=new URL(route,base);await assertReviewExcerpts(page,reviewUrl);await assertPublicReviews(page,reviewUrl);}
      if(errors.length)throw new Error('Approach hub page errors '+width+' '+errors.join('; '));
      console.log('PASS '+engine+' standalone approach hub '+width+' (heading, sidebar/dock, anchors, 20 reviews, photo groups, hygiene)');
    }finally{await context.close();}
  }
}

async function assertSharedContentNavigation(browser,engine) {
  await assertApproachHub(browser,engine);
  const routes=['/produkty/','/stojan-na-misky-pre-psa/','/target-na-cvicenie-pre-psov/','/blog/',
    '/blog/je-psia-skolka-vhodna-pre-kazdeho-psa/','/blog/kam-so-psom-pocas-pracovneho-dna/',
    '/blog/stojan-na-misky-pre-psa-vyhody-a-vyber/','/blog/target-na-cvicenie-psov-prve-cviky/',
    '/blog/target-pri-rehabilitacii-psa/'];
  const context=await browser.newContext({viewport:{width:320,height:844},reducedMotion:'reduce'});
  try {
    await context.route("**/*",route=>["GET","HEAD"].includes(route.request().method())&&new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
    const page=await context.newPage();
    for(const route of routes) {
      await page.setViewportSize({width:320,height:844});
      await page.goto(new URL(route,base).href);
      const dock=page.locator('.mobile-dock[data-true-home-dock]');
      const sidebar=page.locator('[data-home-sidebar-grouped]');
      await dock.waitFor({state:'visible'});
      if(await dock.locator('[data-dock-visit-trigger]').count()||
         await dock.getByRole('link',{name:'Domov',exact:true}).getAttribute('href')!=='/'||
         await dock.getByRole('link',{name:'Cenník',exact:true}).getAttribute('href')!=='/#cennik'||
         await sidebar.isVisible())throw new Error('Public content route still has a different mobile dock '+route);
      await assertCompactDockRow(page,['Domov','Ako prihlásiť','Cenník','V čom sme iní','Priestory','Kontakt','Menu']);
      await page.setViewportSize({width:1280,height:900});
      await sidebar.waitFor({state:'visible'});
      if(await dock.isVisible()||await sidebar.locator('h2.chv-sidebar-group').count()!==3||
         await sidebar.locator('[data-sidebar-puppy]').getAttribute('href')!=='/psia-skolka-pre-steniatka/'||
         await sidebar.locator('a[href="/produkty"]').count()!==0||
         (await sidebar.locator('ul[aria-label="Produkty"] a').evaluateAll(links=>links.map(a=>a.getAttribute('href')))).join('|')!=='/stojan-na-misky-pre-psa|/target-na-cvicenie-pre-psov')
        throw new Error('Public content route still has different desktop groups '+route);
    }
    console.log('PASS '+engine+' shared mobile dock and desktop sidebar on all product/article pages');
  } finally {await context.close();}
}

async function assertMobileDockPolish(browser,engine) {
  const context=await browser.newContext({viewport:{width:320,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try {
    await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies', JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
    const page=await context.newPage();
    for(const route of ['/','/psia-skolka-pre-steniatka/','/en/puppy-daycare-kosice/','/strazenie-psov-kosice/']){
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const dock=page.locator('.mobile-dock[data-hydrated="true"]');
      await dock.waitFor({state:'visible'});
      await page.evaluate(()=>{
        document.documentElement.style.scrollBehavior='auto';
        document.body.style.scrollBehavior='auto';
      });
      for(const width of [320,360,390,430]){
        await page.setViewportSize({width,height:844});
        await waitForFixtureFonts(dock,'.mobile-dock-item > span');
        const item=route==='/' ? dock.locator('a[href="/#cennik"]') : dock.locator('a[href*="#"]:not([data-subpage-main])').last();
        const other=route==='/' ? dock.getByRole('link',{name:'Domov',exact:true}) : dock.locator('a[href*="#"]:not([data-subpage-main])').first();
        await other.click();
        await page.waitForFunction(a=>a.getAttribute('aria-current')==='location',await other.elementHandle(), {timeout: 6000});
        const bar=dock.locator('.mobile-dock-bar'), before=(await bar.boundingBox()).height;
        const hash=new URL(await item.getAttribute('href'),base).hash;
        await item.click();
        await page.waitForFunction(value=>location.hash===value&&document.getElementById(value.slice(1))?.getBoundingClientRect().top<240,hash,{timeout:6000});
        // HOME chooses its current section by viewport centre; a short
        // section may need a small upward adjustment to be the one being read.
        if(route==='/')await page.evaluate(value=>{
          const el=document.getElementById(value.slice(1)), r=el.getBoundingClientRect();
          window.scrollBy({top:r.top+Math.min(r.height/2,120)-innerHeight/2,behavior:'instant'});
        },hash);
        try {
          await page.waitForFunction(a=>a.getAttribute('aria-current')==='location',await item.elementHandle(), {timeout:6000});
        } catch(e) { throw Error('Dock selected-section state did not settle on '+route+' '+width+' '+hash,{cause:e}); }
        const stat=await item.evaluate(a=>{
          const s=a.querySelector('span'),r=document.createRange(),b=a.getBoundingClientRect();
          r.selectNodeContents(s);const boxes=[...r.getClientRects()];
          const style=getComputedStyle(a);
          return {height:b.height,lines:boxes.length,inkFits:boxes.every(x=>x.left>=b.left-1&&x.right<=b.right+1), bg:style.backgroundColor, ring:style.boxShadow};
        });
        if(Math.abs((await bar.boundingBox()).height-before)>1||stat.height<44||!stat.inkFits||stat.bg!=='rgb(184, 46, 127)'||
           (route==='/'?stat.lines!==1:stat.ring!=='none')) throw Error('Mobile dock label/state shifted or clipped '+route+' '+width+' '+JSON.stringify(stat));
      }
    }
    await page.setViewportSize({width:1280,height:900});
    await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
    const side=page.locator('[data-home-sidebar]');
    const state=await side.evaluate(nav=>{
      const s=e=>getComputedStyle(e);
      const h=nav.querySelector('[data-sidebar-home]'), a=nav.querySelector('[data-sidebar-topics] a');
      const paws=[...nav.querySelectorAll('[data-sidebar-paws] svg')];
      return {heading:parseFloat(s(h).fontSize)>parseFloat(s(a).fontSize)&&Number(s(h).fontWeight)>Number(s(a).fontWeight),
        paws:paws.length===7&&paws.every(p=>p.querySelectorAll('ellipse').length===4&&p.querySelectorAll('path').length===1&&s(p).fill==='none'&&s(p).color.endsWith(', 0.1)'))};
    });
    if(!state.heading||!state.paws)throw Error('Missing sidebar hierarchy or four-toe outline art '+JSON.stringify(state));
    console.log('PASS '+engine+' steady mobile dock and four-toe desktop sidebar');
  } finally { await context.close(); }
}

async function assertDogSittingNavigation(browser,engine) {
  const route='/strazenie-psov-kosice/';
  const context=await browser.newContext({viewport:{width:320,height:844},reducedMotion:'reduce'});
  try {
    await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    const page=await context.newPage();
    await page.goto(new URL(route,base).href);
    await page.getByRole('button',{name:'Len nevyhnutné',exact:true}).click();
    const nav=page.locator('.mobile-dock[data-subpage-dock]');
    const side=page.locator('[data-home-sidebar]');
    const aria=page.locator('[data-home-aria] .home-aria-head');
    for (const width of [320,1280]) {
      await page.setViewportSize({width,height:844});
      await nav.locator('[data-subpage-main][href="/"]').waitFor({state:'attached'});
      const mobile=width<1024, active=mobile?nav:side, inactive=mobile?side:nav;
      await active.waitFor({state:'visible'});
      if(await active.count()!==1 || await inactive.isVisible() ||
          await active.locator('a[href$="#dog-sitting-pricing"]').count()!==1 ||
          await page.locator('#informacie form').count()!==1)
        throw new Error('Dog-sitting needs one responsive navigation, local pricing and the inline form '+width);
      const surface=await page.locator('[data-dog-sitting-visual]').evaluate(root=>{
        const pick=s=>root.querySelector(s), style=s=>getComputedStyle(pick(s));
        return {hero:style('h1').color,
          titleFace:style('h1').fontFamily,
          photos:[...root.querySelectorAll('[data-dog-sitting-hero-photos] img')].map(img=>img.getBoundingClientRect().width),
          cta:style('#top .hero-cta-primary').backgroundColor,
          arrow:getComputedStyle(pick('#top .hero-cta-primary'),'::after').backgroundColor,
          visit:style('#dog-sitting-first-visit').backgroundColor,
          card:style('#dog-sitting-pricing article').borderBottomColor,
          count:root.querySelectorAll('#dog-sitting-pricing article').length };
      });
      if(surface.hero!=='rgb(184, 46, 127)'||!surface.titleFace.includes('Plus Jakarta Sans')||
         surface.photos.length!==2||surface.photos.some(w=>w<115)||surface.cta!=='rgb(255, 164, 20)'||surface.arrow!=='rgba(0, 0, 0, 0)'||
         surface.visit!=='rgb(249, 229, 238)'||surface.card!=='rgb(224, 145, 73)'||surface.count!==2)
        throw Error('Dog-sitting is missing its shared public styling at '+width+' '+JSON.stringify(surface));
      await aria.click();
      const chat=page.locator('[data-aria-chat]');
      await chat.waitFor({state:'visible'});
      await chat.locator('[data-aria-chat-question="pricing"]').waitFor({state:'visible'});
      await page.keyboard.press('Escape');
      await chat.waitFor({state:'hidden'});
      await active.locator('a[href$="#dog-sitting-pricing"]').click();
      await page.waitForFunction(()=>location.hash==='#dog-sitting-pricing'&&document.getElementById('dog-sitting-pricing')?.getBoundingClientRect().top<240);
      await page.goto(new URL(route,base).href);
    }
    await page.setViewportSize({width:320,height:844});
    await nav.locator('[data-subpage-main]').click();
    await page.waitForURL(new URL('/',base).href);
    if(await page.locator('[data-home-sidebar], .mobile-dock').locator('a[href^="/strazenie-psov-kosice"]').count())
      throw new Error('Dog-sitting must not become a homepage navigation item');
    console.log('PASS '+engine+' Dog-sitting responsive navigation and Aria');
  } finally { await context.close(); }
}

// Both HOME locales share the white current-section state.
async function assertHomeDockActiveColor(page,en,section='top') {
  const expectedColor='rgb(184, 46, 127)';
  const expectedPath=en?'/en/dog-daycare-kosice':'/';
  const selector='.mobile-dock[data-home-dock] .mobile-dock-item[aria-current="location"]';
  try {
    await page.waitForFunction(({expectedColor,expectedPath,selector,section})=>{
      const active=document.querySelector(selector);
      if(!active)return false;
      const href=new URL(active.href,location.href);
      return href.pathname.replace(/\/$/,'')===expectedPath.replace(/\/$/,'')
        &&href.hash===(section==='top'?'':'#'+section)
        &&getComputedStyle(active).backgroundColor===expectedColor&&getComputedStyle(active).color==='rgb(255, 255, 255)';
    },{expectedColor,expectedPath,selector,section},{timeout:10000});
  } catch (error) {
    const actual=await page.evaluate(({selector,section})=>{
      const active=document.querySelector(selector);
      return {path:location.pathname,hash:location.hash,scrollY:Math.round(scrollY),targetTop:document.getElementById(section)?.getBoundingClientRect().top,
        viewport:innerHeight,active:active?.getAttribute('href'),paint:active&&getComputedStyle(active).backgroundColor};
    },{selector,section});
    throw new Error('HOME active navigation '+(en?'EN':'SK')+' '+section+' '+JSON.stringify(actual),{cause:error});
  }
}
async function assertApplicationPreview(page,en) {
  const previous=page.url(),applicationPath=en?'/en/daycare-application/':'/prihlaska-do-skolky/';const link=page.locator('[data-home-friendship-cta]');await centerFixtureControl(link);await link.click();await page.waitForURL(url=>url.pathname===applicationPath);
  const form=page.locator('[data-application-form]');
  const toggle=form.getByRole('button',{name:en?'Show full application':'Zobraziť celú prihlášku',exact:true});
  const name=form.locator('[name="pes"]'),breed=form.locator('[name="plemeno"]');
  // The actual dedicated route now renders the complete first dog step by default.
  // The previous collapsed hero preview remains independently covered by
  // assertSkDesktopApplicationHandoff; this route must not add another toggle.
  await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
  await name.waitFor({state:'visible'});
  const age=form.locator('[name="vek"]'),weight=form.locator('[name="vaha"]'),owner=form.locator('[name="meno"]');
  const next=form.getByRole('button',{name:en?'Continue':'Pokračovať',exact:true});
  const heading=form.locator('h3[tabindex="-1"]');
  if(await form.count()!==1||await toggle.isVisible()||!await form.locator('[data-application-expanded-fields]').isVisible()||!await age.isVisible()||!await weight.isVisible()||!await name.isVisible()||!await breed.isVisible()||await owner.isVisible()||await form.locator('[name="duvod"],[name="duvod2"]').count()||await form.getAttribute('data-application-step')!=='1')throw Error('Dedicated application must open the fully expanded dog-only step without a second toggle or frequency question');
  await name.fill('Fixture');await breed.fill('Labrador');
  await next.press('Enter');
  if(await form.getAttribute('data-application-step')!=='1'||await owner.isVisible()||await name.inputValue()!=='Fixture'||await breed.inputValue()!=='Labrador')throw Error('Incomplete dedicated application advanced or lost entered dog data');
  await age.fill('2 roky');await weight.fill('25 kg');await form.locator('[name="povaha"]').fill('Fixture only');
  for(const field of ['pohlavie','kastrovana'])await form.locator('label:has(input[name="'+field+'"])').first().click();
  await next.press('Enter');await owner.waitFor({state:'visible'});await heading.evaluate(el=>new Promise((resolve,reject)=>{const start=performance.now();const tick=()=>document.activeElement===el?resolve():performance.now()-start>3000?reject(Error('Application owner step did not receive keyboard focus')):requestAnimationFrame(tick);tick();}));
  const retained=await form.evaluate(el=>Object.fromEntries(new FormData(el)));
  if(retained.pes!=='Fixture'||retained.plemeno!=='Labrador'||retained.vek!=='2 roky'||retained.vaha!=='25 kg'||Object.hasOwn(retained,'duvod')||await name.isVisible()||await form.getAttribute('data-application-step')!=='2')throw Error('Dedicated application lost dog FormData or exposed both steps');
  const consent=form.locator('[data-application-owner-step] input[type="checkbox"][required]');if(await consent.count()!==1||await consent.isChecked())throw Error('Dedicated application consent must remain required and unchecked');
  await form.getByRole('button',{name:en?'Back':'Späť',exact:true}).press('Enter');await name.waitFor({state:'visible'});await heading.evaluate(el=>new Promise((resolve,reject)=>{const start=performance.now();const tick=()=>document.activeElement===el?resolve():performance.now()-start>3000?reject(Error('Application dog step did not receive keyboard focus')):requestAnimationFrame(tick);tick();}));
  if(await toggle.isVisible()||await owner.isVisible()||await name.inputValue()!=='Fixture'||await breed.inputValue()!=='Labrador'||await form.locator('[name="pes"]').count()!==1)throw Error('Dedicated application back must preserve entered dog data and expanded dog-only step');
  await page.goBack({waitUntil:'domcontentloaded'});const prior=new URL(previous);await page.waitForURL(url=>url.origin===prior.origin&&url.pathname.replace(/\/$/,'')===prior.pathname.replace(/\/$/,'')&&url.search===prior.search&&url.hash===prior.hash);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await page.waitForFunction(locale=>document.documentElement.lang===locale,en?'en':'sk');
  console.log('PASS application preview '+(en?'EN':'SK'));
}

async function openDockContact(page) {
  if(isHomeCookieFixture(page)&&await page.evaluate(()=>innerWidth<1024))await restoreFixtureHomeNavigation(page);
  const directContact=page.locator('[data-sidebar-top-level] [data-sidebar-contact]:visible,[data-home-sidebar]:not(:has([data-sidebar-top-level])) [data-sidebar-contact]:visible,[data-one-row-dock] [data-dock-contact-trigger]:visible');
  if(await directContact.count()) await activateFixtureControl(directContact);
  else {
    await openCompactMenu(page,await page.evaluate(()=>document.documentElement.lang==='en'));
    await activateFixtureControl(page.locator('[data-home-menu-contact]:visible'));
  }
}

async function assertContactLayout(contact) {
  const map=contact.locator('[data-daycare-arrival-map]');
  const image=await map.locator('img').elementHandle({timeout:5000});
  await map.page().waitForFunction(img=>img.complete&&img.naturalWidth===1536,image,{timeout:5000});
  const layout=await contact.evaluate(dialog=>{
    const social=dialog.querySelector('[data-social-links="dock-contact"]');
    const map=dialog.querySelector('[data-daycare-arrival-map]');
    const phone=dialog.querySelector('[data-home-dock-phone]');
    const cta=dialog.querySelector('[data-contact-enquiry]');
    const email=dialog.querySelector('a[href^="mailto:"]');
    const details=[...dialog.querySelectorAll('.home-dock-contact-details p')];
    const rect=el=>el.getBoundingClientRect();
    const nodes=[social,map,...details,email,phone];
    const phoneStyle=getComputedStyle(phone);
    const contrast=phoneStyle.backgroundColor==='rgb(183, 78, 20)'&&phoneStyle.color==='rgb(255, 255, 255)';
    const socials=[...social.querySelectorAll('a')];
    return {
      order:nodes.every((node,i)=>!i||rect(node).top>=rect(nodes[i-1]).bottom-1),
      actions:Math.abs(rect(phone).width-rect(cta).width)<2&&Math.abs(rect(phone).top-rect(cta).top)<2&&Math.abs(rect(phone).bottom-rect(cta).bottom)<2&&rect(phone).right<=rect(cta).left&&phone.scrollWidth<=phone.clientWidth+1&&cta.scrollWidth<=cta.clientWidth+1,
      targets:rect(phone).height>=44&&rect(cta).height>=44,
      contrast,
      map:map.querySelector('img').naturalWidth===1536&&getComputedStyle(map.querySelector('img')).objectFit==='contain',
      socials:socials.length===2&&Math.abs(rect(socials[0]).top-rect(socials[1]).top)<2&&
        socials[0].href.includes('instagram.com')&&socials[1].href.includes('facebook.com')&&
        getComputedStyle(socials[0]).backgroundColor!==getComputedStyle(socials[1]).backgroundColor,
    };
  });
  if(Object.values(layout).some(value=>!value)) throw Error('Contact control order, geometry or style '+JSON.stringify(layout));
}

async function assertPublicCtaPairs(container) {
  const pairs=container.locator('[data-public-cta-pair]:visible');
  for(const pair of await pairs.all()) {
    const shape=await pair.evaluate(el=>{const secondary=el.querySelector('[data-public-cta-secondary]'),primary=[...el.querySelectorAll(':scope > button,:scope > a')].find(x=>x!==secondary);if(!secondary||!primary)return null;
      const a=primary.getBoundingClientRect(),b=secondary.getBoundingClientRect(),ps=getComputedStyle(primary),ss=getComputedStyle(secondary);
      return {ratio:a.width/(a.width+b.width),height:Math.min(a.height,b.height),sameRow:Math.abs(a.top-b.top)<2,transparent:ss.backgroundColor==='rgba(0, 0, 0, 0)'&&ss.borderTopWidth==='0px',padding:ps.paddingTop==='12px'&&ps.paddingBottom==='12px'&&ps.paddingLeft===ps.paddingRight,fit:primary.scrollWidth<=primary.clientWidth+1&&secondary.scrollWidth<=secondary.clientWidth+1};});
    if(!shape||Math.abs(shape.ratio-.6)>.04||shape.height<44||!shape.sameRow||!shape.transparent||!shape.padding||!shape.fit)throw Error('Shared primary / text-secondary CTA contract: '+JSON.stringify(shape));
  }
}
async function assertSolidVisitContinue(container) {
  const button=container.locator('[data-visit-continue]');
  if(await button.count()!==1)throw Error('Expected exactly one short-form Continue button');
  // A native touch on the jump link can leave Safari hover state active
  // after the anchor scroll. Both authored fills must be solid and readable.
  await centerFixtureControl(button);
  const style=await button.evaluate(el=>{
    const css=getComputedStyle(el),arrow=el.querySelector('svg');
    const box=el.getBoundingClientRect(),icon=arrow?.getBoundingClientRect(),range=document.createRange();
    range.selectNode([...el.childNodes].find(n=>n.nodeType===3));const label=range.getBoundingClientRect();
    const lum=color=>color.match(/\d+/g).slice(0,3).map(n=>Number(n)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
    return {
      fill:css.backgroundColor,text:css.color,stroke:arrow&&getComputedStyle(arrow).stroke,
      contrast:(lum(css.backgroundColor)+.05)/(lum(css.color)+.05),
      rightArrow:!!icon&&icon.width>=16&&icon.left>=label.right+4&&icon.right<=box.right,
      padding:[css.paddingTop,css.paddingBottom,css.paddingLeft,css.paddingRight].map(parseFloat),natural:box.width<el.parentElement.getBoundingClientRect().width||Math.abs(box.width-label.width-icon.width-56)<2,
      height:box.height,hover:el.matches(':hover'),
    };
  });
  if(!['rgb(255, 164, 20)','rgb(244, 154, 19)'].includes(style.fill)||
    style.text!=='rgb(51, 30, 43)'||style.stroke!==style.text||
    style.contrast<4.5||!style.rightArrow||style.height<44||style.padding.join(',')!=='12,12,24,24'||!style.natural)
    throw Error('Continue requires a solid light-orange fill and readable arrow/text: '+JSON.stringify(style));
}

async function assertAriaPreviewShortFormPalette(browser,engine) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  try {
    await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
    const page=await context.newPage();
    await page.goto(new URL('/test-aria/',base).href,{waitUntil:'domcontentloaded'});
    for(const id of ['aria-hero-form','aria-first-visit-form']){
      const button=page.locator('#'+id+' [data-visit-continue]');
      await button.waitFor({state:'attached'});
      const colors=await button.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).color]);
      if(colors[0]!=='rgb(183, 78, 20)'||colors[1]!=='rgb(255, 255, 255)')
        throw Error('Approved noindex Aria preview keeps its solid dark CTA '+id+': '+JSON.stringify(colors));
    }
    console.log('PASS '+engine+' existing noindex Aria preview CTA palette');
  } finally { await context.close(); }
}

async function assertConversionPreflight(browser,engine) {
  await assertAriaPreviewShortFormPalette(browser,engine);
  const routes=['/','/en/dog-daycare-kosice/','/psia-skolka-kosice/','/psia-skolka-pre-steniatka/'];
  for(const route of [routes[2],routes[3],routes[0],routes[1]]) for(const width of (route===routes[3]?[390]:route===routes[2]?[320,375,390,430]:[320,375,390,430,...(route===routes[0]?[1024,1280]:[]),1440])){
    const context=await browser.newContext({viewport:{width,height:844},hasTouch:width<640,reducedMotion:'reduce'});
    const posts=[],ariaEvents=[],ctaEvents=[];
    try{
      await context.addInitScript(()=>{window.__visitFormFixtureEvents=[];window.gtag=(...args)=>window.__visitFormFixtureEvents.push(args);});
      await context.route('**/*',async interception=>{
        const req=interception.request(),url=new URL(req.url());
        if(url.origin===new URL(base).origin&&['GET','HEAD'].includes(req.method()))return interception.continue();
        if(url.pathname.endsWith('/website-landing-event')){
          if(req.method()==='POST'){
            const data=req.postDataJSON();
            if(data?.aria)ariaEvents.push(data.aria);
            if(data?.event_name==='inquiry_cta')ctaEvents.push(data);
          }
          return interception.fulfill({status:200,headers:{
            'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type',
          },json:{ok:true}});
        }
        if(url.pathname.endsWith('/web-form-submit')){
          const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
          if(req.method()==='OPTIONS')return interception.fulfill({status:204,headers});
          const payload=req.postDataJSON();posts.push(payload);
          return interception.fulfill({status:payload.action?200:201,headers,json:payload.action?
            {ok:true,sms_queued:true}:{ok:true,submission_id:73,phone_edit_token:'fixture-token',details_edit_token:'fixture-details'}});
        }
        return interception.abort();
      });
      const page=await context.newPage();
      await page.goto(new URL(route+'?utm_source=fixture&utm_campaign=intro_visit',base).href,{waitUntil:'domcontentloaded'});
      const consent=page.locator('[data-cookie-consent][role="dialog"]');
      await consent.locator('[data-cookie-action="necessary"]').click();
      await consent.waitFor({state:'hidden'});
      await page.evaluate(()=>document.fonts.ready);
      if (route!==routes[3]) await assertPublicPricingDesign(page,route,width);
      if(route===routes[3]){
        const checker=page.locator('#aria-puppy-check');
        const age=checker.getByRole('slider');
        await age.press('Home');
        if(await checker.getByRole('button',{name:'Pokračovať na očkovania'}).count()||
          !(await checker.locator('[data-aria-puppy-step="age"] p[role="status"]').innerText()).includes('4 mesiacov'))throw Error('Puppy age gate did not hold');
        for(let i=0;i<3;i++)await age.press('ArrowRight');
        await activateFixtureControl(checker.getByRole('button',{name:'Pokračovať na očkovania'}));
        const vaccines=checker.locator('[data-aria-puppy-step="vaccines"]');
        const go=vaccines.getByRole('button',{name:'Pokračovať na kontakt'});
        await go.waitFor();
        if(!await go.isDisabled()||!(await vaccines.getByRole('status').innerText()).includes('všetkých troch očkovaní'))throw Error('Puppy vaccine gate did not hold');
        for(const option of await vaccines.locator('label').filter({hasText:/^Áno$/}).all())await activateFixtureControl(option);
        await activateFixtureControl(go);
        const dialog=page.locator('[data-form-dialog]');
        await dialog.waitFor();
        await assertCompactPuppyContact(dialog);
        const form=dialog.locator('[data-lead-contact-only]');
        if(await form.locator('[data-lead-dog-step], [type="email"], [name="pohlavie"]').count())throw Error('Puppy form contains an extra step or retired fields');
        await form.locator('input[name="pes"]').fill('Bodka');
        await form.locator('input[type="tel"]').fill('912 345 678');
        await form.locator('input[type="checkbox"][required]').check();
        await activateFixtureControl(form.getByRole('button',{name:'Odoslať',exact:true}));
        await dialog.locator('[data-lead-step-success]').waitFor();
        const recorded=posts[0]?.puppy_check;
        if(posts.length!==1||recorded?.age_months!==4||recorded?.dog_name!=='Bodka'||
          Object.values(recorded.vaccines).join()!=='yes,yes,yes'||posts[0].marketing_consent!==false)throw Error('Puppy context did not reach the synthetic receiver');
        console.log('PASS '+engine+' conversion '+route+' '+width);
        continue;
      }
      const paid=route===routes[2], en=route===routes[1];
      let form, source;
      if(paid){
        await assertPaidEnquiryPresentation(page);
        await assertDaycarePricingBenefits(page.locator('#lead-pricing [data-pricing-dante]'),route);
        const welcome=page.locator('[data-public-aria-open]');
        await welcome.waitFor({state:'visible'});
        if(await page.locator('[data-aria-bubble-question]').count()!==0||
          (await welcome.innerText()).trim()!=='Ahoj, som Aria. Máš otázku o škôlke?'||(await welcome.boundingBox()).height<44)
          throw Error('Compact single-greeting Aria launcher at '+width);
        const expandedHead=await page.locator('[data-aria-lead-chat] [data-aria-chat-trigger]').boundingBox();
        if(await page.locator('main > section.hero-safe-top [data-lead-step-form]').count())throw Error('Fresh paid Hero must not contain a duplicate enquiry');
        await openPaidHeroEnquiry(page);
        const minimized=page.locator('[data-aria-mobile-minimized] [data-aria-chat-trigger]');
        await minimized.waitFor({state:'visible'});
        await page.waitForFunction(()=>{
          const form=document.querySelector('[data-paid-hero-inline]');
          if(!form||document.activeElement!==form)return false;
          const before=form.getBoundingClientRect().top;
          return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
            const top=form.getBoundingClientRect().top;
            const margin=(parseFloat(getComputedStyle(form).scrollMarginTop)||0)+(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0);
            resolve(Math.abs(top-before)<.5&&top>=-1&&top<=margin+2);
          })));
        },null,{timeout:5000});
        const head=await minimized.boundingBox();
        const placement=await page.locator('[data-paid-hero-inline]').evaluate(form=>{
          const hero=document.querySelector('main > section.hero-safe-top'), rect=form.getBoundingClientRect();
          return {inside:hero?.contains(form),heroBottom:hero?.getBoundingClientRect().bottom,formTop:rect.top,
            anchorGap:(parseFloat(getComputedStyle(form).scrollMarginTop)||0)+(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0)};
        });
        if(await welcome.count()||Math.abs(head.width-expandedHead.width)>1||Math.abs(head.height-expandedHead.height)>1||head.x>16||
          !await page.locator('[data-paid-hero-inline] [data-lead-step="1"]').isVisible()||placement.inside||
          placement.heroBottom>placement.formTop+1||placement.formTop< -1||placement.formTop>placement.anchorGap+1)
          throw Error('Aria did not collapse on the jump to Monty without shrinking the portrait at '+width+': '+JSON.stringify({head,expandedHead,placement}));
        const monty=await page.locator('[data-paid-hero-inline] [data-monty-contact]').evaluate(el=>{
          const bubble=el.querySelector('.monty-contact__bubble'),heading=el.querySelector('.monty-contact__question');
          const range=document.createRange();range.selectNodeContents(heading);
          const rects=[...range.getClientRects()].filter(r=>r.width>0);
          const bb=bubble.getBoundingClientRect(),offer=heading.nextElementSibling;
          range.selectNodeContents(offer);
          const offerInsets=[...range.getClientRects()].filter(r=>r.width>0).map(r=>[r.left-bb.left,bb.right-r.right]);
          return {
            equalFont:getComputedStyle(el.querySelector('.monty-contact__call')).fontSize===getComputedStyle(bubble).fontSize,
            lines:new Set(rects.map(r=>Math.round(r.top))).size,
            headingOverflow:heading.scrollWidth-heading.clientWidth,
            offerInsets,
            font:getComputedStyle(heading).font,
            headingWidth:heading.clientWidth,
          };
        });
        if(!monty.equalFont||monty.lines!==1||monty.headingOverflow>1||
          !monty.offerInsets.every(([left,right])=>left>=5&&right>=5))
          throw Error('Monty heading must fit one line and offer must retain breathing room at '+width+': '+JSON.stringify(monty));
        await page.locator('#lead-pricing').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        if(width===390){
          if(ariaEvents.some(event=>event.action==='close')) throw Error('Automatic minimization emitted a manual close');
          await minimized.click();
          const chat=page.locator('[data-aria-chat]');
          await chat.waitFor();
          await chat.getByRole('button',{name:'Close',exact:true}).click();
          await chat.waitFor({state:'hidden'});
          await page.evaluate(()=>scrollTo(0,0));
          await minimized.waitFor({state:'visible'});
          if(await welcome.count())throw Error('Aria re-expanded after a manual dismissal');
          await page.waitForFunction(()=>document.activeElement?.matches('[data-aria-mobile-minimized] [data-aria-chat-trigger]'));
          for(let i=0;i<20&&!ariaEvents.some(event=>event.action==='close');i++) await page.waitForTimeout(25);
          if(ariaEvents.filter(event=>event.action==='close').length!==1)throw Error('Manual close lost its tracking');
          await page.evaluate(()=>{
            Object.defineProperty(visualViewport,'height',{configurable:true,value:innerHeight-200});
            visualViewport.dispatchEvent(new Event('resize'));
          });
          await minimized.waitFor({state:'hidden'});
          await page.evaluate(()=>{
            delete visualViewport.height;
            visualViewport.dispatchEvent(new Event('resize'));
          });
          await minimized.waitFor({state:'visible'});
        }
        form=page.locator('#aria-hero-form [data-lead-step-form]');
        source='lead_landing_aria_hero_inline';
        if(width===390){
          await page.waitForFunction(()=>location.hash==='#aria-hero-form');
          if(!new URL(page.url()).searchParams.has('utm_campaign')||posts.length||await page.getByRole('dialog').count())
            throw Error('Paid Hero CTA must only jump to the existing form and retain attribution');
          for(let i=0;i<20&&!ctaEvents.some(e=>e.event_source==='lead_landing_hero_form_jump');i++)await page.waitForTimeout(25);
          const jumpClicks=ctaEvents.filter(e=>e.event_source==='lead_landing_hero_form_jump');
          if(jumpClicks.length!==1||jumpClicks[0].utm_campaign!=='intro_visit')
            throw Error('Paid Hero jump must record one scoped inquiry click, not a lead');
        }
      } else {
        const desktop=width>=1024;
        const target='[data-form-dialog="simple-v300"]:visible';
        if(desktop)await assertHomeHeroDesktop(page,en);
        if(await page.locator('#top [data-lead-step-form]').count())throw Error('HOME old main lead must not be duplicated');
        await openDockContact(page);
        const contact=page.locator('[data-dock-contact]');await contact.waitFor({state:'visible'});
        await contact.locator('[data-contact-enquiry]').click();await page.locator(target).waitFor({state:'visible'});
        form=page.locator(target+' [data-lead-step-form]');
        source=en?'en_dock_contact_form':'home_dock_contact_form';
      }
      const breed=form.locator('[name="pes"]');
      await breed.waitFor();
      const breedField=form.locator('[name="plemeno"]');
      const fields=await form.locator('[data-visit-dog-fields]').evaluate(el=>{
        const i=[...el.querySelectorAll('input')], r=i.map(x=>x.getBoundingClientRect()), host=el.getBoundingClientRect();
        return i.length===2&&i[0].name==='pes'&&i[1].name==='plemeno'&&i.every(x=>x.labels.length===1)&&
          i[0].required&&!i[1].required&&i[0].labels[0].innerText.trim().endsWith('*')&&/\((nepovinné|optional)\)$/.test(i[1].labels[0].innerText.trim())&&
          r.every(x=>x.width>0&&x.left>=host.left-1&&x.right<=host.right+1)&&Math.abs(r[0].top-r[1].top)<2&&r[0].right<r[1].left;
      });
      if(!fields||!await form.getByRole('progressbar').isVisible())throw Error('Two adjacent labelled dog fields and visible progress required');
      await assertSolidVisitContinue(form);
      if(await form.locator('[type="tel"],[type="email"],[name="meno"],[name="pohlavie"]').count())throw Error('Unexpected first-step fields');
      await activateFixtureControl(form.getByRole('button',{name:en?'Continue':'Pokračovať',exact:true}));
      if(await form.getAttribute('data-lead-step')!=='1'||posts.length)throw Error('Empty dog name advanced');
      await breed.fill('   ');
      await activateFixtureControl(form.getByRole('button',{name:en?'Continue':'Pokračovať',exact:true}));
      if(await form.getAttribute('data-lead-step')!=='1'||posts.length)throw Error('Whitespace-only dog name advanced');
      await form.getByRole('alert').filter({hasText:en?'Enter your dog’s name.':'Vyplňte meno psíka.'}).waitFor();
      const desktopColumn=page.locator('#top [data-home-hero-application-layout]');
      const desktopPosition=()=>desktopColumn.evaluate(el=>{const r=el.getBoundingClientRect();return [r.left,r.top+scrollY,r.width,r.height];});
      const before=width>=1024?await desktopPosition():null;
      const dogFields=form.locator('[data-visit-dog-fields]');
      const waitForWiderDogField=async (name)=>{
        const id=await dogFields.locator('input[name="'+name+'"]').getAttribute('id');
        await page.waitForFunction(({id,name})=>{
          const input=document.getElementById(id);
          const host=input?.closest('[data-visit-dog-fields]')?.getBoundingClientRect();
          const fields=input?.closest('[data-visit-dog-fields]')?.querySelectorAll('input');
          if(!host||fields?.length!==2)return false;
          const [dog,breed]=Array.from(fields,x=>x.getBoundingClientRect());
          return dog.left>=host.left-1&&breed.right<=host.right+1&&Math.abs(dog.top-breed.top)<2&&
            dog.width>=64&&breed.width>=64&&(name==='pes'?dog.width>breed.width+10:breed.width>dog.width+10);
        },{id,name},{timeout:2500});
      };
      await waitForWiderDogField('pes');
      await breed.fill('Bodka');
      await breed.press('Tab');
      if(!await breedField.evaluate(el=>document.activeElement===el))throw Error('Optional breed not next in keyboard order');
      await waitForWiderDogField('plemeno');
      await breedField.fill('Írsky vlkodav');
      await breedField.press('Shift+Tab');
      await waitForWiderDogField('pes');
      const dogFocus=await breed.evaluate(el=>{const s=getComputedStyle(el);return document.activeElement===el&&s.backgroundColor==='rgb(255, 255, 255)'&&s.boxShadow==='none'&&s.outlineStyle==='solid'&&s.outlineColor==='rgb(156, 84, 47)';});
      if(!dogFocus)throw Error('Dog name needs visible neutral keyboard focus without a purple glow');
      if(await breed.inputValue()!=='Bodka'||await breedField.inputValue()!=='Írsky vlkodav')
        throw Error('Dog field resizing lost entered values');
      await advanceLeadContact(form,'Bodka');
      if(before){
        const after=await desktopPosition();
        if(before.some((value,i)=>Math.abs(value-after[i])>2))throw Error('Opening the phone step moved the desktop Hero');
      }
      const phone=form.locator('input[type="tel"]');
      await phone.fill('123');
      if(paid){
        await page.locator('[data-aria-guide][data-aria-launcher-suppressed]').waitFor({state:'attached'});
        if(await page.locator('[data-aria-chat-trigger]').isVisible())throw Error('Aria still visible while phone is active');
      }
      const submit=form.getByRole('button',{name:en?'Send':'Odoslať',exact:true});
      const privacy=form.locator('input[type="checkbox"][required]');
      await privacy.check();
      const validationFixture={checked:await privacy.isChecked(),phone:await phone.inputValue()};
      if(!validationFixture.checked||validationFixture.phone!=='123')
        throw Error('Phone validation fixture lost its input or acknowledgement: '+JSON.stringify(validationFixture));
      await activateFixtureControl(submit);
      await form.getByRole('alert').filter({hasText:en?'Enter a complete phone number':'Zadajte celé telefónne číslo'}).waitFor();
      if(posts.length)throw Error('Invalid phone reached transport');
      await phone.fill('912 345 678');
      await form.locator('[name="meno"]').fill('Fixture Owner');
      await activateFixtureControl(form.getByRole('button',{name:en?'Back':'Späť',exact:true}));
      if(await breed.inputValue()!=='Bodka'||await breedField.inputValue()!=='Írsky vlkodav')throw Error('Dog details lost on Back');
      await advanceLeadContact(form,'Bodka');
      if(await phone.inputValue()!=='912 345 678')throw Error('Phone lost on Back');
      if(!await form.locator('[name="meno"]').isVisible()||await form.locator('[type="email"],[name="pohlavie"]').count())throw Error('Unexpected personal fields');
      if(await form.locator('[name="meno"]').inputValue()!=='Fixture Owner')throw Error('Owner name lost on Back');
      await activateFixtureControl(submit);
      const receipt=!paid&&!en&&width>=1024 ? page.locator('[data-form-dialog="simple-v300"] [data-lead-step-success]:visible') : page.locator('[data-lead-step-success]:visible');
      await receipt.waitFor();
      if(!en&&await receipt.locator('a[href^="tel:"]').count())throw Error('Slovak receipt must not duplicate Monty or Contact');
      const lead=posts[0];
      if(posts.length!==1||lead.phone!=='+421912345678'||lead.dog_name!=='Bodka'||lead.dog_breed!=='Írsky vlkodav'||lead.lead_variant!=='intro_visit'||
        lead.cta_source!==source||lead.utm_campaign!=='intro_visit'||lead.marketing_consent!==false||
        lead.owner_name!=='Fixture Owner'||'email' in lead||'dog_sex' in lead)throw Error('Lead payload/source/consent mismatch');
      await receipt.getByRole('button',{name:en?'Edit':'Upraviť',exact:true}).click();
      await receipt.locator('input[type="tel"]').fill('+421912345679');
      await receipt.getByRole('button',{name:en?'Save number':'Uložiť opravu',exact:true}).click();
      await receipt.getByRole('status').filter({hasText:'+421912345679'}).waitFor();
      if(posts.length!==2||posts[1].action!=='correct_lead_phone'||posts[1].submission_id!==73||posts[1].phone!=='+421912345679')
        throw Error('Correction did not use the existing lead');
      if(!paid&&!en&&width===390){
        const modal=page.locator('[data-form-dialog="simple-v300"]:visible');
        const telemetryBefore=await page.evaluate(()=>window.__visitFormFixtureEvents.filter(e=>e[0]==='event'&&['form_view','form_step1_complete','form_submit','form_phone_edit','call_click'].includes(e[1])));
        if(telemetryBefore.length)throw Error('Short-form analytics fired without cookie consent');
        await modal.getByRole('button',{name:'Close',exact:true}).click();await modal.waitFor({state:'hidden'});
        if(await page.locator('main [data-lead-step-form]').count())throw Error('Approved SK layout must not mount an old duplicate inline lead form');
        await page.evaluate(()=>{const consent=JSON.parse(localStorage.getItem('chvostikovo-cookies'));consent.analytics=true;localStorage.setItem('chvostikovo-cookies',JSON.stringify(consent));window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed',{detail:consent}));});
        await openDockContact(page);await page.locator('[data-dock-contact] [data-contact-enquiry]').click();
        const visitHeading=modal.getByRole('heading',{name:'Bezplatná úvodná návšteva',exact:true});await visitHeading.waitFor({state:'visible'});
        if(await visitHeading.count()!==1||await modal.locator('[name=pes]').inputValue()!=='')throw Error('Independent contact draft must not leak a previous submitted enquiry');
        await assertSolidVisitContinue(modal);if(await modal.locator('a[href^="tel:"]').count())throw Error('Contact phone must not duplicate inside enquiry');
        await page.keyboard.press('Shift+Tab');if(!await modal.evaluate(el=>el.contains(document.activeElement)))throw Error('Focus escaped the visit dialog');
        await modal.locator('[name=pes]').fill('Bodka');await activateFixtureControl(modal.getByRole('button',{name:'Pokračovať',exact:true}));
        if(await modal.locator('a[href^="tel:"]').count())throw Error('Contact phone leaked into visit step two');
        await modal.locator('[name=telefon]').fill('0912 345 678');await modal.locator('[name=meno]').fill('Fixture Owner');await modal.locator('[name=visit_consent]').check();await modal.getByRole('button',{name:'Odoslať',exact:true}).click();
        await modal.getByRole('status').filter({hasText:'+421912345678'}).waitFor();await modal.getByText('Pomôžte nám pripraviť sa (nepovinné)').click();await modal.locator('[name=breed]').fill('Labrador');await modal.locator('[name=age]').fill('2 roky');await modal.getByRole('button',{name:'Odoslať doplnenie'}).click();await modal.getByText('Ďakujeme, údaje sme doplnili.').waitFor();
        if(posts.length!==4||posts[2].cta_source!=='home_dock_contact_form'||posts[2].dog_name!=='Bodka'||'dog_breed' in posts[2]||posts[3].action!=='supplement_intro_visit'||posts[3].submission_id!==73||posts[3].dog_breed!=='Labrador'||posts[3].dog_age_text!=='2 roky')throw Error('Optional dog details must update original lead only');
        const event=await page.evaluate(()=>window.__visitFormFixtureEvents.filter(e=>e[0]==='event'&&e[1]==='form_submit'&&e[2]?.source==='inline'));
        if(event.length!==1||JSON.stringify(event).includes('912345678')||JSON.stringify(event).includes('Bodka'))throw Error('Actual contact modal lacks a single private, consented acquisition event');
        await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
      }
      if(!paid&&width===1440){
        {
          const heroDialog=page.locator('[data-form-dialog="simple-v300"]:visible');
          // The approved desktop enquiry stays open at receipt. Dismiss it
          // as a visitor would before checking the independent Contact flow.
          await heroDialog.getByRole('button',{name:'Close',exact:true}).click();await heroDialog.waitFor({state:'hidden'});
        }
        await openDockContact(page);
        const contact=page.locator('[data-dock-contact]');
        await contact.waitFor();
        await assertContactLayout(contact);
        if(await contact.locator('[data-home-dock-phone]').getAttribute('href')!=='tel:+421951069395'||
           await contact.locator('[data-daycare-arrival-map]').getAttribute('href')!==readPublicContent().MAP_LINK) throw Error('Contact link destinations changed');
        await contact.locator('[data-contact-enquiry]').click();
        await page.locator('[data-form-dialog] [data-lead-step-form][data-lead-step="1"]').waitFor();
      }
      console.log('PASS '+engine+' conversion '+route+' '+width);
    }finally{await context.close();}
  }
}

async function assertHomeApproachVideo(browser,engine){
  for(const route of ['/','/en/dog-daycare-kosice/']){
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    try{
      await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const page=await context.newPage(),mediaRequests=[];page.on('request',req=>{if(/\.(?:mp4|webm)(?:$|\?)/.test(req.url()))mediaRequests.push(req.url());});await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const video=page.locator('video[data-autoplay-visible]');await video.waitFor({state:'visible'});
      // The prerendered video can exist before React hydration and font/layout settlement.
      // Establish the real viewport intersection before toggling the user's motion preference.
      await page.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});
      await page.evaluate(()=>document.fonts.ready);
      await page.bringToFront();
      await page.waitForFunction(()=>!document.hidden);
      if(await video.count()!==1||!await video.evaluate(v=>v.muted&&v.playsInline&&v.controls&&v.preload==='none'&&v.paused&&!v.hasAttribute('src')&&v.querySelectorAll('source').length===0)||mediaRequests.length)throw Error('Approach video must initially be muted/inline/controlled/lazy with no eager media source or fetch, and respect reduced motion');
      await video.evaluate(v=>{window.__approachVideoEvents=[];for(const name of ['loadstart','loadedmetadata','loadeddata','play','playing','pause','waiting','stalled','error','timeupdate'])v.addEventListener(name,()=>{if(window.__approachVideoEvents.length<24)window.__approachVideoEvents.push({name,time:v.currentTime,paused:v.paused,readyState:v.readyState});});v.scrollIntoView({block:'center',behavior:'instant'});});
      await page.waitForFunction(()=>{const v=document.querySelector('video[data-autoplay-visible]'),r=v.getBoundingClientRect();return v.paused&&Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/r.height>=0.25&&Array.from(v.querySelectorAll('source')).map(s=>s.type).join('|')==='video/mp4; codecs="avc1.640020, mp4a.40.2"|video/webm; codecs="vp9, opus"';});
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>{const v=document.querySelector('video[data-autoplay-visible]');return !v.paused&&v.currentTime>0&&v.readyState>=2;},null,{timeout:15000}).catch(async cause=>{const state=await video.evaluate(v=>{const r=v.getBoundingClientRect();return {error:v.error?{code:v.error.code,message:v.error.message}:null,readyState:v.readyState,networkState:v.networkState,paused:v.paused,currentTime:v.currentTime,currentSrc:v.currentSrc,canPlayMp4:v.canPlayType('video/mp4; codecs="avc1.640020, mp4a.40.2"'),canPlayWebm:v.canPlayType('video/webm; codecs="vp9, opus"'),visibleRatio:Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/r.height,documentHidden:document.hidden,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,saveData:navigator.connection?.saveData,events:window.__approachVideoEvents};}).catch(()=>null);throw Error('Actual approach video playback failed '+route+' '+JSON.stringify(state),{cause});});
      const approvedIcons=await page.locator('[data-home-approach-editorial]').evaluate(el=>({head:el.querySelectorAll('[data-home-approach-icon]')[1]?.querySelector('path')?.getAttribute('d')?.startsWith('M7.1 5.3'),runner:(()=>{const svg=document.querySelector('[data-home-benefits-teaser] svg[viewBox="485 675 650 330"]');return svg&&[...svg.querySelectorAll('path')].map(p=>p.getAttribute('d')).join('\n');})(),benefits:getComputedStyle(document.querySelector('[data-home-benefits-teaser]')).backgroundColor}));
      if(!approvedIcons.head||!approvedIcons.runner||createHash('sha256').update(approvedIcons.runner).digest('hex')!=='0cd913b7da9b630d0660717c49d6952d3fa491c4e98c844afbe4f9a90eebe3fc'||approvedIcons.benefits!=='rgb(255, 255, 255)')throw Error('Approved home dog-head/exact derived walking dog without motion strokes and white benefit section '+JSON.stringify(approvedIcons));
      const selection=await video.evaluate(v=>({selected:v.currentSrc,mp4:v.canPlayType('video/mp4; codecs="avc1.640020, mp4a.40.2"'),webm:v.canPlayType('video/webm; codecs="vp9, opus"'),sources:Array.from(v.querySelectorAll('source')).map(s=>s.src)}));
      if(!selection.sources.includes(selection.selected)||(!selection.mp4&&selection.webm&&!selection.selected.endsWith('.webm'))||new Set(mediaRequests).size!==1||mediaRequests.some(url=>url!==selection.selected))throw Error('Approach video must request only its one supported selected source '+JSON.stringify({selection,mediaRequests}));
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>document.querySelector('video[data-autoplay-visible]').paused);
      console.log('PASS '+engine+' approach video '+route+' actual playback and reduced motion '+JSON.stringify(selection));
    }finally{await context.close();}
  }
}
async function assertHomeAria(browser,engine){
  for(const [language,route] of [['sk','/'],['en','/en/dog-daycare-kosice/']]){
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),events=[];
    try{
      await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
      await context.route('**/*',async r=>{
        const req=r.request(),u=new URL(req.url());
        if(u.pathname.endsWith('/website-landing-event')){
          if(req.method()==='POST') events.push(req.postDataJSON());
          return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'*'},contentType:'application/json',body:'{"ok":true}'});
        }
        return u.origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?r.continue():r.abort();
      });
      const p=await context.newPage();await p.goto(new URL(route,base).href);
      const root=p.locator('[data-home-aria][data-home-aria-ready]'),prompt=root.locator('.home-aria-prompt');
      await prompt.waitFor({state:'visible'});
      const head=root.locator('.home-aria-head');
      await assertAriaCompactBadge(head,false);
      await p.evaluate(()=>scrollTo({top:95,behavior:'instant'}));
      await prompt.waitFor({state:'hidden'});
      await assertAriaCompactBadge(head,true);
      await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await prompt.waitFor({state:'visible'});
      const dock=p.locator('[data-home-dock]:visible').first();
      for(const width of [320,360,375,390,430]){
        await p.setViewportSize({width,height:844});
        const concentric=await dock.locator('.mobile-dock-bar').evaluate(el=>{
          const active=el.querySelector('.mobile-dock-item.is-active');
          if(!active)return false;
          const shell=el.getBoundingClientRect(),chip=active.getBoundingClientRect(),outer=getComputedStyle(el),inner=getComputedStyle(active);
          const inset=chip.left-shell.left;
          return inset>0&&Math.abs(chip.top-shell.top-inset)<.6&&Math.abs(shell.bottom-chip.bottom-inset)<.6&&
            Math.abs(parseFloat(outer.borderTopLeftRadius)-parseFloat(inner.borderTopLeftRadius)-inset)<.6&&chip.height>=44&&
            inner.backgroundColor==='rgb(184, 46, 127)'&&inner.color==='rgb(255, 255, 255)';
        });
        if(!concentric)throw Error('HOME active dock end does not match the bar corners '+language+' '+width);
        const box=await prompt.boundingBox();
        if(!box||box.x+box.width>width)throw Error('Aria greeting exceeds viewport '+language+' '+width);
      }
      await p.setViewportSize({width:390,height:844});
      const bounds=await prompt.boundingBox(),bar=await dock.boundingBox();
      if(!bounds||bounds.height<44||bounds.x+bounds.width>390||!bar||bounds.y+bounds.height>bar.y)throw Error('Home Aria overlaps dock '+language);
      const greeting=language==='en'?'Hi, ask me about the dog daycare.':'Ahoj, som Aria. Máš otázku o škôlke?';
      if((await prompt.innerText()).trim()!==greeting)throw Error('Incorrect HOME launcher greeting');
      const chatGreeting=language==='en'?'Hi, what would you like to know?':'Ahoj, som Aria. Máš otázku o škôlke?';
      const launcherPaint=await prompt.evaluate(el=>{
        const head=el.previousElementSibling.getBoundingClientRect(), box=el.getBoundingClientRect(), tip=el.querySelector('svg').getBoundingClientRect();
        const path=getComputedStyle(el.querySelector('path')),text=getComputedStyle(el.querySelector('.home-aria-greeting'));
        return path.fill==='rgb(118, 54, 84)'&&path.stroke===(el.closest('[data-home-public-aria]')?'rgb(73, 33, 58)':'none')&&text.color==='rgb(255, 255, 255)'&&text.backgroundColor==='rgba(0, 0, 0, 0)'&&
          tip.left<head.right&&tip.left>head.left+head.width/2&&box.top+box.height/2<head.top+head.height/2&&
          head.width>=68&&box.left>head.right&&[el.querySelector('svg'),el.previousElementSibling.querySelector('img')].every(node=>getComputedStyle(node).filter.includes('drop-shadow'));
      });
      if(!launcherPaint)throw Error('HOME Aria must have a single plum speech shape by her muzzle');
      await prompt.click();const d=p.locator('[data-aria-chat-home="'+language+'"]');
      await d.waitFor({state:'visible'});
      if(language==='sk')await assertPublicMobileAria(d,'home');
      await d.locator('[data-aria-chat-questions]').waitFor({state:'visible'});
      const statusText=language==='en'?'Paws on the keyboard':'Labky na klávesnici';
      if(!await d.locator('header [data-aria-chat-status]').getByText(statusText,{exact:true}).isVisible())throw Error('Missing localized HOME Aria keyboard status');
      if(await d.locator('[data-aria-chat-question]').count()!==6||
        !(await d.locator('[data-aria-intro-bubble]').innerText()).includes(chatGreeting)||
        !await d.locator('[data-aria-chat-action-panel] [data-aria-chat-interest-cta]').isVisible()||
        !await d.locator('[data-aria-chat-action-panel] [data-aria-chat-other-cta]').isVisible())throw Error('HOME Aria must open the guided chat with greeting, six choices and CTAs');
      if(!await d.locator('[data-aria-chat-question]').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)')))throw Error('HOME question choices must remain white');
      await d.getByRole('button',{name:language==='en'?'How much does a day at daycare cost?':'Koľko stojí deň v škôlke?'}).click();
      await d.locator('[data-aria-chat-turn="aria"] [data-aria-turn-bubble]:not([data-aria-typing])').waitFor({state:'visible'});
      const chatPalette=await d.evaluate(el=>{
        const outgoing=el.querySelector('[data-aria-chat-turn="person"] [data-aria-turn-bubble]'), incoming=el.querySelector('[data-aria-chat-turn="aria"] [data-aria-turn-bubble]');
        return outgoing&&incoming&&getComputedStyle(outgoing).backgroundColor==='rgb(245, 216, 233)'&&getComputedStyle(outgoing).color==='rgb(65, 37, 58)'&&
          getComputedStyle(incoming).backgroundColor==='rgb(118, 54, 84)'&&getComputedStyle(incoming).color==='rgb(255, 255, 255)'&&
          getComputedStyle(outgoing,'::after').right==='-4px'&&getComputedStyle(incoming,'::after').left==='-4px'&&getComputedStyle(incoming,'::after').height==='12px'&&!!incoming.querySelector('strong');
      });
      if(!chatPalette)throw Error('HOME Aria and visitor must have distinct conversation bubbles');
      await d.locator('[data-aria-chat-other-cta]').click();
      await d.locator('[data-aria-chat-other] textarea').waitFor({state:'visible'});
      await assertAriaPlainPhone(d.locator('[data-aria-chat-other]'),language);
      if(language==='sk')await assertPublicMobileAria(d,'home',true);
      await p.keyboard.press('Escape');await d.waitFor({state:'hidden'});
      await assertAriaCompactBadge(head,true);
      await p.evaluate(()=>scrollTo({top:340,behavior:'instant'}));await prompt.waitFor({state:'hidden'});
      if(!await root.locator('.home-aria-head').isVisible())throw Error('HOME Aria head disappears at scroll');
      for(const source of ['launcher_open','question_pricing']){
        if(!events.some(e=>e.event_name==='explore_daycare'&&e.event_source==='home_'+language+'_aria_'+source&&e.language===language))
          throw Error('HOME Aria analytics missing '+language+' '+source);
      }
      await p.setViewportSize({width:1440,height:940});
      await prompt.waitFor({state:'visible'});
      await assertAriaCompactBadge(head,false);
      const desktopGreeting=language==='en'?'Hi, I’m Aria. Click to ask me about dog daycare.':'Ahoj, som Aria. Máš otázku o škôlke?';
      if((await prompt.innerText()).trim()!==desktopGreeting)throw Error('Desktop launcher must show its separate HOME greeting');
      if(!await root.evaluate(el=>{
        const bar=document.querySelector('[data-home-sidebar]')?.getBoundingClientRect();
        const box=el.getBoundingClientRect();
        const stroke=getComputedStyle(el.querySelector('.home-aria-bubble path')).stroke;
        return !!bar&&box.left>=bar.right&&box.left-bar.right<=18&&box.right<=innerWidth&&stroke==='rgb(73, 33, 58)';
      }))throw Error('Desktop HOME Aria needs to sit next to the sidebar with a dark outline');
      await prompt.click();
      await d.locator('[data-aria-intro-bubble]').waitFor({state:'visible'});
      if(!(await d.locator('[data-aria-intro-bubble] > [aria-hidden="true"]').innerText()).includes(chatGreeting)||
        await d.locator('[data-aria-intro-composing]').count()||
        !await d.locator('[data-aria-chat-other] textarea').isVisible())
        throw Error('HOME reopen must show the completed intro and preserve conversation');
      if(!await d.evaluate(el=>{
        const bubble=el.querySelector('[data-aria-intro-bubble]'), rect=el.getBoundingClientRect();
        const widthOk=el.dataset.ariaChatHome==='sk' ? Math.abs(rect.width-390)<=1&&el.dataset.ariaCompactWindow==='home' : rect.width>=670;
        const form=el.querySelector('[data-aria-chat-inline="other"]'),button=form.querySelector('[data-aria-contact-continue]');
        return widthOk&&rect.right<=innerWidth&&parseFloat(getComputedStyle(bubble).paddingInlineStart)>=18&&
          getComputedStyle(form).boxShadow.includes('186, 100, 142')&&getComputedStyle(button).backgroundColor==='rgb(255, 164, 20)';
      }))throw Error('HOME desktop chat width, greeting inset or shared contact styling');
      if(language==='sk')await assertCompactPublicAria(p,d,'home');
      await p.keyboard.press('Escape');await d.waitFor({state:'hidden'});
      if(language==='sk'){
        await p.waitForFunction(()=>document.activeElement?.matches('.home-aria-prompt'));
        if(!await prompt.isVisible()||!await root.locator('.home-aria-head').isVisible())
          throw Error('HOME head and welcome must both restore after closing');
      }
      await prompt.click();await d.waitFor({state:'visible'});const apply=d.locator('[data-aria-chat-interest-cta]'),appPath=language==='en'?'/en/daycare-application/':'/prihlaska-do-skolky/';if(await apply.getAttribute('href')!==appPath||await d.locator('[data-aria-chat-interest]').count())throw Error('HOME Aria must link the localized application, not mount a duplicate lead');await apply.click();await p.waitForURL(u=>u.pathname===appPath);await p.locator('[data-application-form] input[name=pes]').waitFor({state:'visible'});if(await p.locator('[data-application-form] input[name=meno]').isVisible())throw Error('Aria application must open dog step first');
      console.log('PASS '+engine+' HOME Aria '+language);
    }finally{await context.close()}
  }
}

async function assertBilingualNavigation(browser,engine,{navigationOnly=false}={}) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const captured=[];
  try {
    await context.addInitScript(()=>{
      window.__bilingualDocument=String(Math.random());
      window.__bilingualPixel=[];window.fbq=(...args)=>window.__bilingualPixel.push(args);
      window.__bilingualGa=[];window.gtag=(...args)=>window.__bilingualGa.push(args);
      if(!localStorage.getItem('chvostikovo-cookies'))localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false}));
    });
    await context.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url());
      if(u.origin===new URL(base).origin&&['GET','HEAD'].includes(req.method()))return route.continue();
      if(u.pathname.includes('/functions/v1/')) {
        if(req.method()==='POST')captured.push({path:u.pathname,body:req.postDataJSON()});
        return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'*','content-type':'application/json'},body:'{"ok":true}'});
      }
      return route.abort();
    });
    const page=await context.newPage();
    await page.goto(new URL('/?utm_source=fixture&utm_campaign=bilingual',base).href);
    await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
    let doc=await page.evaluate(()=>window.__bilingualDocument);
    for(const width of [320,375,390,430]){
      await page.setViewportSize({width,height:844});
      await assertCompactHomeMenu(page,false);
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await assertHomeDockActiveColor(page,false);
      await assertHomeDockSurface(page);
      const panel=await openCompactMenu(page);
      await page.screenshot({path:path.join(out,'compact-sk-menu-'+engine+'-'+width+'.png')});
      await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
    }
    {const previous=page.url();await (await openCompactMenu(page)).locator('[href="/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy"]').click();await page.waitForURL(/\/v-com-je-chvostikovo-ine\/#priebeh-uvodnej-navstevy$/);await page.locator('#priebeh-uvodnej-navstevy').waitFor({state:'visible'});await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(previous);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});doc=await page.evaluate(()=>window.__bilingualDocument);}
    const previousHome=page.url();await (await openCompactMenu(page)).getByRole('link',{name:'Priestory',exact:true}).click();await page.waitForURL(/\/priestory-skolky\/$/);const facilitiesHeading=page.locator('h1');await facilitiesHeading.waitFor({state:'visible'});if(await facilitiesHeading.textContent()!=='Priestory škôlky')throw Error('Facilities menu destination heading');await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(previousHome);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});doc=await page.evaluate(()=>window.__bilingualDocument);
    await page.locator('.mobile-dock').getByRole('link',{name:'Domov',exact:true}).click();await page.waitForFunction(()=>scrollY<5);
    if(!navigationOnly){await assertApplicationPreview(page,false);doc=await page.evaluate(()=>window.__bilingualDocument);}
    const menu=await openCompactMenu(page);
    const puppyLink=menu.locator('a[href="/psia-skolka-pre-steniatka/"]');
    if(!await puppyLink.isVisible())throw new Error('SK dock does not expose its direct localized Puppy destination');
    await menu.locator('a[href="/#faq"]').click();
    await page.waitForFunction(()=>location.hash==='#faq');
    await page.locator('.mobile-dock').getByRole('link',{name:'Domov',exact:true}).click();
    await page.waitForFunction(()=>scrollY<5&&!location.hash&&location.search.includes('utm_campaign=bilingual'));
    if(await page.evaluate(()=>window.__bilingualDocument)!==doc)throw new Error('Home must scroll without reload or attribution loss');
    await page.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest?.('[data-home-dock-phone]'))e.preventDefault();},true));
    await openDockContact(page);
    const contact=page.locator('[data-dock-contact]');
    await contact.waitFor({state:'visible'});
    if(await contact.locator('[data-home-dock-phone]').getAttribute('href')!=='tel:+421951069395'||
      !await contact.locator('a[href^="mailto:"]').count()||
      await contact.locator('[data-daycare-arrival-map]').getAttribute('href')!==readPublicContent().MAP_LINK||
      await contact.locator('iframe').count()||!(await contact.innerText()).includes('Poľská 6'))
      throw Error('Contact keeps actual call, email, address and local map without third-party embed');
    await assertContactLayout(contact);
    await activateFixtureControl(contact.locator('[data-home-dock-phone]'));
    await page.keyboard.press('Escape');
    await contact.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.matches('[data-one-row-dock] [data-dock-contact-trigger]'));
    if(await page.evaluate(()=>window.__bilingualPixel.some(a=>a[0]==='track'&&a[1]==='Contact')))throw new Error('Unconsented phone Pixel');
    await openDockContact(page);
    await activateFixtureControl(contact.locator('[data-contact-enquiry]'));
    const enquiry=page.locator('[data-form-dialog="simple-v300"] [data-lead-step-form]');
    await enquiry.waitFor({state:'visible'});
    if(await enquiry.getAttribute('data-lead-step')!=='1'||await enquiry.locator('[data-lead-contact-step]').count())
      throw Error('Kontakt opens the short dog-first enquiry, not the application or early contact');
    await page.keyboard.press('Escape');
    await enquiry.waitFor({state:'hidden'});

    await page.setViewportSize({width:320,height:844});
    const visitMenu=await openCompactMenu(page);
    await assertSkHomeApplicationNavigation(page,'.one-row-menu a.one-row-menu-application');
    // The standalone route intentionally navigates away; establish a fresh
    // same-document baseline for the subsequent locale-switch check.
    doc=await page.evaluate(()=>window.__bilingualDocument);
    await page.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest?.('[data-home-dock-phone]'))e.preventDefault();},true));
    const contextual=await openHomeDesktopVisit(page);
    const visitEnquiry=contextual.locator('[data-lead-step-form]');
    await visitEnquiry.waitFor({state:'visible'});
    if(await visitEnquiry.getAttribute('data-lead-step')!=='1'||await visitEnquiry.locator('[name=pes]').count()!==1)
      throw Error('Contextual short enquiry opens dog first, separate from the application route');
    await page.keyboard.press('Escape');
    await visitEnquiry.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.matches('[data-sidebar-contact],[data-dock-contact-trigger]')||document.activeElement?.textContent?.trim()==='Menu');
    await openDockContact(page);
    await contact.waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await contact.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.matches('[data-dock-contact-trigger]'));

    await (await openLanguageDropdown(page,'sk',true,true)).click();
    await page.waitForURL(/\/en\/dog-daycare-kosice\/?$/);
    await page.waitForFunction(()=>document.documentElement.lang==='en');
    if(await page.evaluate(()=>window.__bilingualDocument)!==doc)throw new Error('Language switch reloaded document');
    if(!navigationOnly){await assertApplicationPreview(page,true);doc=await page.evaluate(()=>window.__bilingualDocument);await page.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest?.('[data-home-dock-phone]'))e.preventDefault();},true));}
    if(captured.some(r=>r.path.endsWith('/web-form-submit')))throw new Error('Unsubmitted application posted to receiver');
    if(await page.evaluate(()=>window.__bilingualPixel.some(a=>a[0]==='track')))throw new Error('Pixel fired without consent');
    for(const width of [320,375,390,430,1440]){
      await page.setViewportSize({width,height:width===1440?900:844});
      await page.locator('#top h1:visible').waitFor({state:'visible'});
      const ok=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
      if(!ok)throw new Error('EN overflow at '+width);
      if(width<1024){
        await assertCompactHomeMenu(page,true);
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await assertHomeDockActiveColor(page,true);
        await assertHomeDockSurface(page);
        const menu=await openCompactMenu(page,true);
        await page.screenshot({path:path.join(out,'bilingual-menu-'+engine+'-'+width+'.png')});
        await page.keyboard.press('Escape');
        await menu.waitFor({state:'hidden'});
      }else{
        if(await page.locator('[data-home-hero-desktop-phone]').count()||
          !await page.locator('[data-sidebar-contact]').isVisible()||
          !await page.locator('[data-home-sidebar] [data-sidebar-visit]').isVisible())
          throw Error('The desktop sidebar keeps the visit CTA without duplicating phone contact');
        await openDockContact(page);
        await contact.waitFor({state:'visible'});
        await assertContactLayout(contact);
        await page.keyboard.press('Escape');
        await contact.waitFor({state:'hidden'});
        await page.screenshot({path:path.join(out,'bilingual-desktop-'+engine+'.png')});
      }
    }
    await page.evaluate(()=>{const c=JSON.parse(localStorage.getItem('chvostikovo-cookies'));c.marketing=true;c.analytics=true;localStorage.setItem('chvostikovo-cookies',JSON.stringify(c));window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed',{detail:c}));});
    await page.waitForFunction(()=>window.__bilingualPixel.some(a=>a[0]==='track'&&a[1]==='PageView'));
    await page.setViewportSize({width:390,height:844});
    await openDockContact(page);
    await contact.waitFor({state:'visible'});
    await activateFixtureControl(contact.locator('[data-home-dock-phone]'));
    await page.keyboard.press('Escape');
    await contact.waitFor({state:'hidden'});
    await page.waitForFunction(()=>window.__bilingualPixel.filter(a=>a[0]==='track'&&a[1]==='Contact'&&a[2]?.source==='en_mobile_dock_phone').length===1);
    if(await page.evaluate(()=>window.__bilingualGa.filter(a=>a[0]==='event'&&a[1]==='phone_click'&&a[2]?.cta_source==='en_mobile_dock_phone').length)!==1)throw new Error('EN phone GA4 must emit once');
    if(!captured.some(r=>r.body?.event_name==='phone_click'&&r.body?.event_source==='home_mobile_dock_phone')||!captured.some(r=>r.body?.event_name==='phone_click'&&r.body?.event_source==='en_mobile_dock_phone'))throw new Error('Cookieless phone sources missing');
    const enHomeBeforeHub=page.url();
    const whyLink=page.locator('[data-seven-item-dock] a[href="/en/what-makes-chvostikovo-different/#en-benefits"]:visible');
    await whyLink.click();await page.waitForURL(u=>u.pathname==='/en/what-makes-chvostikovo-different/'&&u.hash==='#en-benefits');
    await page.locator('#en-benefits').waitFor({state:'visible'});await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
    await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(enHomeBeforeHub);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
    await (await openCompactMenu(page,true)).getByRole('link',{name:'Facilities',exact:true}).click();
    await page.waitForURL(u=>u.pathname==='/en/daycare-facilities/');await page.locator('[data-spaces-page-heading]').waitFor({state:'visible'});
    await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(enHomeBeforeHub);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});doc=await page.evaluate(()=>window.__bilingualDocument);
    await page.setViewportSize({width:1440,height:900});
    if(!await page.evaluate(()=>{const consent=JSON.parse(localStorage.getItem('chvostikovo-cookies')||'{}');return consent.marketing===true&&consent.analytics===true;}))throw Error('Granted consent must survive the actual English hub/facilities navigation');
    // A real restored document may initialize its consent-dependent Pixel after route hydration.
    await page.waitForFunction(()=>window.__bilingualPixel.some(a=>a[0]==='track'&&a[1]==='PageView'));
    const pv=await page.evaluate(()=>window.__bilingualPixel.filter(a=>a[0]==='track'&&a[1]==='PageView').length);
    await (await openLanguageDropdown(page,'en',false)).click();
    await page.waitForURL(u=>u.pathname==='/');
    await page.waitForFunction(n=>window.__bilingualPixel.filter(a=>a[0]==='track'&&a[1]==='PageView').length===n+1,pv);
    if(await page.evaluate(()=>window.__bilingualDocument)!==doc)throw new Error('Desktop language switch reloaded document');
    if(!captured.some(r=>r.body?.event_name==='nav_click'&&r.body?.event_source==='mobile_dock_main_language_en')||!captured.some(r=>r.body?.event_name==='nav_click'&&r.body?.event_source==='mobile_dock_en_language_sk'))throw new Error('Language navigation did not preserve its analytics attribution');
    if(await page.evaluate(()=>window.__bilingualPixel.some(a=>a[0]==='track'&&['Lead','CompleteRegistration'].includes(a[1]))))throw new Error('Language navigation emitted conversion');
    const sidebar=page.locator('[data-home-sidebar="sk"]');
    await page.waitForFunction(()=>document.documentElement.lang==='sk');
    const expectPinnedSidebar=async (sidebar,pinned,reason)=>{
      await sidebar.waitFor({state:'visible'});
      // This fixture resizes and switches locales in the same SPA document.
      // Let the imported CSS, webfonts and scroll restoration settle, but
      // retain the actual geometry and hit-test assertions.
      await page.evaluate(()=>document.fonts.ready);
      for(let attempt=0;attempt<24;attempt++){
        if(await pinned())return;
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
      }
      const state=await sidebar.evaluate(nav=>{
        const buttons=nav.querySelector('.chv-sidebar-scroll'),visit=nav.querySelector('[data-sidebar-visit]');
        const topic=nav.querySelector('[data-sidebar-topics] a'),r=visit.getBoundingClientRect(),style=getComputedStyle;
        return {width:innerWidth,height:innerHeight,scrollY,layout:[buttons.scrollHeight,buttons.clientHeight],
          visit:[style(visit).backgroundColor,style(visit).color,r.height,visit.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))],
          topic:[style(topic).color,style(topic).fontSize],palette:style(nav).backgroundColor};
      });
      throw Error(reason+': '+JSON.stringify(state));
    };
    const assertSidebarLift=async (touchVisit,language)=>{
      // Resizing the bilingual SPA's touch context does not create hover
      // capability. Keep its flow intact and assert motion in a mouse context.
      if(await touchVisit.evaluate(button=>!matchMedia('(hover: hover)').matches&&getComputedStyle(button).transform!=='none'))
        throw Error('A touch-only viewport must not lift the desktop CTA');
      const desktop=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
      try{
        await desktop.route('**/*',route=>{
          const req=route.request();
          return new URL(req.url()).origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
        });
        await desktop.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
        const mousePage=await desktop.newPage();
        await mousePage.goto(new URL(language==='sk'?'/':'/en/dog-daycare-kosice/',base).href,{waitUntil:'domcontentloaded'});
        const visitSelector=`[data-home-sidebar="${language}"] [data-sidebar-visit]`;
        const visit=mousePage.locator(visitSelector);
        // The prerendered rail can be visible before the live dock commits. Use
        // the hydrated node and finish loading layout-affecting fonts before moving the pointer.
        await mousePage.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
        await mousePage.evaluate(()=>document.fonts.ready);
        await visit.waitFor({state:'visible'});
        if(!await mousePage.evaluate(()=>matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches))
          throw Error('The desktop CTA fixture requires a real mouse hover media state');
        const weight=await visit.evaluate(button=>getComputedStyle(button).fontWeight);
        if(weight!=='700')throw Error('Desktop introductory-visit weight must be the approved 700');
        await visit.hover();
        await mousePage.waitForFunction(selector=>{
          const button=document.querySelector(selector);
          if(!button?.matches(':hover'))return false;
          const transform=getComputedStyle(button).transform;
          if(transform==='none')return false;
          const m=new DOMMatrixReadOnly(transform);
          return Math.abs(m.a-1.02)<.002&&Math.abs(m.f+1)<.06;
        },visitSelector,{timeout:2500});
        await mousePage.mouse.move(900,40);
        await mousePage.emulateMedia({reducedMotion:'reduce'});
        await visit.hover();
        if(await visit.evaluate(button=>getComputedStyle(button).transform)!=='none')throw Error('Reduced motion must disable the CTA lift');
      }finally{await desktop.close();}
    };
    // Mini follows the actual two product rows, not their heading. At the
    // narrow desktop EN width the longer labels create a scrollable rail;
    // verify the real reachable target while the application CTA stays pinned.
    const assertSidebarMiniAfterProducts=async nav=>{
      const rail=nav.locator('.chv-sidebar-scroll'),mini=nav.locator('[data-sidebar-mini]');
      const initial=await rail.evaluate(el=>el.scrollTop);
      try {
        await mini.scrollIntoViewIfNeeded();
        const sample=await nav.evaluate(el=>{const rail=el.querySelector('.chv-sidebar-scroll'),products=el.querySelector('ul[aria-label="Produkty"]'),mini=el.querySelector('[data-sidebar-mini]'),cta=el.querySelector('[data-sidebar-visit]');const m=mini.getBoundingClientRect(),p=products.getBoundingClientRect(),r=rail.getBoundingClientRect(),c=cta.getBoundingClientRect(),hit=(node,rect)=>node.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));return {after:!!(products.compareDocumentPosition(mini)&Node.DOCUMENT_POSITION_FOLLOWING),gap:m.top-p.bottom,miniInside:m.top>=r.top-1&&m.bottom<=r.bottom+1,miniTarget:m.height>=32&&hit(mini,m),ctaTarget:c.height>=44&&hit(cta,c),clear:m.bottom<=c.top,minScroll:rail.scrollTop,canScroll:rail.scrollHeight<=rail.clientHeight+1||getComputedStyle(rail).overflowY==='auto'};});
        if(!sample.after||sample.gap<5||!sample.miniInside||!sample.miniTarget||!sample.ctaTarget||!sample.clear||!sample.canScroll)throw Error('Small-breed option below products must remain reachable without covering pinned application CTA '+JSON.stringify(sample));
      }finally{await rail.evaluate((el,top)=>el.scrollTop=top,initial);}
    };
    const assertSidebarPaws=async (sidebar)=>{
      const state=await sidebar.locator('[data-sidebar-paws]').evaluate(layer=>{
        const shapes=[...layer.querySelectorAll('svg')];
        return {decorative:layer.getAttribute('aria-hidden')==='true'&&getComputedStyle(layer).pointerEvents==='none',
          outlines:shapes.length>2&&shapes.every(svg=>getComputedStyle(svg).fill==='none'&&getComputedStyle(svg).stroke!=='none'&&svg.getBoundingClientRect().width>0)};
      });
      if(!state.decorative||!state.outlines)throw Error('Desktop navigation paw decoration must be outline-only, hidden from assistive technology and noninteractive');
    };
    for(const width of [1024,1280,1440,1920]){
      await page.setViewportSize({width,height:900});
      await sidebar.waitFor({state:'visible'});
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      const pinned=()=>sidebar.evaluate((nav,mapHref)=>{
        const r=nav.getBoundingClientRect(),button=nav.querySelector('[data-sidebar-visit]'),b=button.getBoundingClientRect();
        const topics=nav.querySelectorAll('.chv-sidebar-scroll>ul:first-of-type a');
        const lang=nav.querySelector('[data-language-switch]').getBoundingClientRect();
        const phone=nav.querySelector('a[href^="tel:"]');
        const map=nav.querySelector('.chv-sidebar-address');
        const logo=nav.querySelector('.chv-sidebar-logo'),l=logo.getBoundingClientRect();
        const mini=nav.querySelector('[data-sidebar-mini]').getBoundingClientRect();
        const puppy=nav.querySelector('[data-sidebar-puppy]');
        const list=nav.querySelector('[data-sidebar-topics]').getBoundingClientRect();
        const products=nav.querySelector('ul[aria-label="Produkty"]');
        const headers=[...nav.querySelectorAll('h2.chv-sidebar-group')];
        const backgrounds=headers.length===3&&headers.map(h=>h.textContent).join('|')==='Psia škôlka|V čom sme iní|Produkty'&&
          [...headers,puppy,nav.querySelector('[data-sidebar-mini]')].every(el=>getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'&&Number(getComputedStyle(el).fontWeight)>=800)&&
          headers[1].getBoundingClientRect().top-list.bottom>=9&&
          headers.every(h=>!h.matches('a,button,[tabindex],[aria-current]')&&!h.querySelector('a,button'));
        return getComputedStyle(nav).position==='fixed'&&r.left===0&&r.top===0&&r.bottom===innerHeight&&
          nav.matches('[aria-label="Hlavná navigácia"]')&&nav.firstElementChild===logo&&logo.getAttribute('href')==='/'&&l.height>=44&&l.top>=27&&l.top<=30&&logo.contains(document.elementFromPoint(l.x+l.width/2,l.y+l.height/2))&&b.height>=44&&b.bottom<=lang.top+1&&nav.querySelector('.chv-sidebar-footer').getBoundingClientRect().bottom<=innerHeight&&
          button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))&&
          nav.querySelectorAll('[data-sidebar-puppy]').length===1&&puppy?.getAttribute('href')==='/psia-skolka-pre-steniatka/'&&puppy.parentElement===nav.querySelector('.chv-sidebar-scroll')&&
          topics[0]?.textContent==='Čo je psia škôlka?'&&topics[1]?.textContent==='Ako prihlásiť psíka'&&
          [...nav.querySelectorAll('ul[aria-label="Produkty"] a')].map(e=>e.getAttribute('href')).join('|')==='/stojan-na-misky-pre-psa|/target-na-cvicenie-pre-psov'&&
          lang.height<=36&&phone?.getAttribute('href')==='tel:+421951069395'&&
          getComputedStyle(button).backgroundColor==='rgb(255, 164, 20)'&&getComputedStyle(button).color==='rgb(38, 50, 43)'&&getComputedStyle(nav).backgroundColor==='rgb(255, 243, 229)'&&getComputedStyle(topics[0]).color==='rgb(85, 32, 63)'&&parseFloat(getComputedStyle(topics[0]).fontSize)===15&&topics[0].getBoundingClientRect().height>=25&&backgrounds&&nav.querySelectorAll('[data-sidebar-top-level] a').length===4&&nav.querySelector('.chv-sidebar-scroll').scrollHeight<=nav.querySelector('.chv-sidebar-scroll').clientHeight+1&&
          getComputedStyle(nav).backgroundImage.startsWith('linear-gradient(')&&mini.top-nav.querySelector('[data-sidebar-top-level]').getBoundingClientRect().bottom>=0&&mini.top-products.getBoundingClientRect().bottom>=5&&
          map?.textContent.trim()==='Poľská 6, Košice'&&map.getAttribute('href')===mapHref&&
          phone.getBoundingClientRect().bottom<=map.getBoundingClientRect().top+1&&b.bottom<=lang.top+1&&button.nextElementSibling===nav.querySelector('.chv-sidebar-footer')&&map.getBoundingClientRect().bottom<=innerHeight;
      },readPublicContent().MAP_LINK);
      await expectPinnedSidebar(sidebar,pinned,'One fixed SK desktop sidebar with reachable visit, bilingual switch, phone and products '+width);
      await assertSidebarMiniAfterProducts(sidebar);
      await assertSidebarPaws(sidebar);
      if(await page.locator('[data-one-row-dock]:visible').count()||await page.locator('header.fixed').count())throw Error('Unexpected duplicate SK navigation '+width);
      await assertHomeHeroDesktop(page);
      await assertStandaloneNavGroups(sidebar,false);
      if(await sidebar.locator('a[href="/v-com-je-chvostikovo-ine/#recenzie"]').count()!==1)throw Error('SK sidebar must directly reach full review archive');
      await sidebar.locator('a[data-sidebar-pricing][href$="#cennik"]').click();
      await page.waitForFunction(()=>location.hash==='#cennik'&&document.getElementById('cennik').getBoundingClientRect().top<240);
      await page.evaluate(()=>window.scrollTo({top:900,behavior:'instant'}));
      await expectPinnedSidebar(sidebar,pinned,'Slovak desktop sidebar moved after navigation '+width);
      await page.screenshot({path:path.join(out,'desktop-home-sidebar-'+engine+'-'+width+'.png')});
    }
    for(const id of ['co-je-psia-skolka','ako-prihlasit-psika','cennik','podmienky']){
      const link=sidebar.locator('a[href="/#'+id+'"]');await link.click();await page.waitForFunction(id=>location.hash==='#'+id&&document.getElementById(id).getBoundingClientRect().top<240,id);
    }
    for(const [href,heading] of [['/v-com-je-chvostikovo-ine/#nas-pristup','#nas-pristup'],['/v-com-je-chvostikovo-ine/#recenzie','#recenzie'],['/v-com-je-chvostikovo-ine/#o-nas','#o-nas'],['/v-com-je-chvostikovo-ine/#starostlivost','#starostlivost'],['/v-com-je-chvostikovo-ine/#vyhody-skolky','#vyhody-skolky'],['/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy','#priebeh-uvodnej-navstevy'],['/v-com-je-chvostikovo-ine/#den-v-psej-skolke','#den-v-psej-skolke'],['/priestory-skolky/','#priestory']]){
      const previous=page.url(),link=sidebar.locator('a[href="'+href+'"]');await link.click();await page.waitForURL(url=>url.pathname===new URL(href,base).pathname&&url.hash===new URL(href,base).hash);await page.locator(heading).waitFor({state:'visible'});
      // Native history traversal may reuse the document without a new DOMContentLoaded event.
      // Assert the actual restored URL and hydrated sidebar rather than an unrelated load event.
      await page.evaluate(()=>history.back());await page.waitForURL(previous,{waitUntil:'commit'});await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await sidebar.waitFor({state:'visible'});
    }
    if(!captured.some(r=>r.body?.event_name==='nav_click'&&r.body?.event_source==='desktop_nav_main_v-com-je-chvostikovo-ine'))throw Error('Explicit hub opening fragment must retain the existing navigation event identity');
    const checkSidebarHighlight=async nav=>{
      // Back from a cross-document link may restore a section which has no sidebar item.
      // Exercise passive scroll on a known linked section, not any arbitrary restored location.
      const sectionId=(await nav.getAttribute('data-home-sidebar'))==='en'?'pricing':'cennik';
      // Stabilize the real section after deferred layout changes before observing passive scroll state.
      // Capture the active row and its geometry in the same browser observation.
      await centerFixtureControl(page.locator('#'+sectionId));
      await page.mouse.move(900,90);
      const activeHandle=await page.waitForFunction(({language,id})=>{
        const a=document.querySelector('[data-home-sidebar="'+language+'"] [data-sidebar-top-level] a[aria-current=location][href$="#'+id+'"]');
        if(!a)return false;
        const r=a.getBoundingClientRect();
        if(r.width<=0||r.height<=0||r.top<0||r.bottom>innerHeight)return false;
        return {color:getComputedStyle(a).backgroundColor,width:r.width,container:a.parentElement.getBoundingClientRect().width};
      },{language:await nav.getAttribute('data-home-sidebar'),id:sectionId});
      const active=await activeHandle.jsonValue();
      const sibling=nav.locator('[data-sidebar-top-level] a:not([aria-current])').first();
      await sibling.hover();
      if(active.color!=='rgba(244, 137, 47, 0.22)'||Math.abs(active.width-active.container)>1||active.color!==await sibling.evaluate(a=>getComputedStyle(a).backgroundColor))throw Error('Desktop scroll-active and mouse hover must use the same full-row top-level highlight');
    };
    await checkSidebarHighlight(sidebar);
    const mini=sidebar.locator('[data-sidebar-mini]');
    const miniNote=page.getByRole('dialog',{name:'Stav Chvostíkovo mini'});
    if(await miniNote.count())throw Error('Mini status starts closed');
    await mini.click();
    await miniNote.getByText('Pripravujeme',{exact:true}).waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await miniNote.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.matches('[data-sidebar-mini]'));
    const sidebarVisit=sidebar.locator('[data-sidebar-visit]');
    await assertSidebarLift(sidebarVisit,'sk');
    await assertSkHomeApplicationNavigation(page,'[data-home-sidebar] [data-sidebar-visit]');
    doc=await page.evaluate(()=>window.__bilingualDocument);
    const visitModal=await openHomeDesktopVisit(page);
    await visitModal.locator('[data-lead-step-form]').waitFor({state:'visible'});
    const style=await visitModal.locator('[data-visit-dialog-brand]').evaluate(el=>({title:getComputedStyle(el.querySelector('h2')).color, question:Number(getComputedStyle(el.querySelector('p')).fontWeight)}));
    if(style.title!=='rgb(168, 36, 111)'||style.question<700)throw Error('Visit dialog needs the branded title and bold question');
    await page.keyboard.press('Escape');
    await visitModal.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.matches('[data-sidebar-contact],[data-dock-contact-trigger]')||document.activeElement?.textContent?.trim()==='Menu');
    await openDockContact(page);
    const sidebarContact=modalDialogsOutsideNotice(page);
    await sidebarContact.getByRole('heading',{name:'Kontakt',exact:true}).waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement?.matches('[data-sidebar-contact]'));
    await (await openLanguageDropdown(page,'sk',false,true)).click();
    await page.waitForFunction(()=>document.documentElement.lang==='en');
    if(await page.evaluate(()=>window.__bilingualDocument)!==doc)throw Error('Sidebar language switch reloaded document');
    for(const width of [1024,1280,1440,1920]){
      await page.setViewportSize({width,height:900});
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      const enSidebar=page.locator('[data-home-sidebar="en"]');
      await enSidebar.waitFor({state:'visible'});
      const pinned=()=>enSidebar.evaluate(nav=>{
        const r=nav.getBoundingClientRect(), visit=nav.querySelector('[data-sidebar-visit]');
        const brand=nav.querySelector('.chv-sidebar-logo'),logo=brand.getBoundingClientRect(),v=visit.getBoundingClientRect();
        const hrefs=[...nav.querySelectorAll(':is([data-sidebar-topics],[data-sidebar-about]) a')].map(e=>e.getAttribute('href'));
        const puppy=nav.querySelector('[data-sidebar-puppy]');
        return nav.getAttribute('aria-label')==='Main navigation'&&getComputedStyle(nav).position==='fixed'&&
          r.left===0&&r.top===0&&r.bottom===innerHeight&&nav.firstElementChild===brand&&brand.getAttribute('href')==='/en/dog-daycare-kosice/'&&logo.height>=44&&v.height>=44&&v.bottom<=nav.querySelector('[data-language-switch]').getBoundingClientRect().top+1&&nav.querySelector('.chv-sidebar-footer').getBoundingClientRect().bottom<=innerHeight&&visit.nextElementSibling===nav.querySelector('.chv-sidebar-footer')&&
          getComputedStyle(nav).backgroundRepeat==='no-repeat'&&getComputedStyle(nav).backgroundColor==='rgb(255, 243, 229)'&&getComputedStyle(nav).color==='rgb(85, 32, 63)'&&getComputedStyle(visit).backgroundColor==='rgb(255, 164, 20)'&&getComputedStyle(visit).color==='rgb(38, 50, 43)'&&[...nav.querySelectorAll('h2.chv-sidebar-group')].map(h=>h.textContent).join('|')==='Dog daycare|What makes us different|Products'&&nav.querySelectorAll('[data-sidebar-top-level] a').length===4&&logo.right<=r.right&&Math.abs(logo.left+logo.width/2-r.left-r.width/2)<=2&&
          hrefs.join('|')==='/en/dog-daycare-kosice/#en-what-is-daycare|/en/dog-daycare-kosice/#en-first-visit|'+['en-benefits','en-review-archive','about','care','en-introductory-visit','en-regular-benefits','en-day-at-daycare'].map(id=>'/en/what-makes-chvostikovo-different/#'+id).join('|')&&
          hrefs.slice(0,2).every(h=>document.getElementById(new URL(h,location.href).hash.slice(1)))&&nav.querySelectorAll('[data-sidebar-puppy]').length===1&&
          puppy?.getAttribute('href')==='/en/puppy-daycare-kosice/'&&puppy.parentElement===nav.querySelector('.chv-sidebar-scroll')&&
          nav.querySelectorAll('details[data-language-switch="en"] summary').length===1&&nav.querySelectorAll('[data-language-switch] a[lang="sk"][hreflang="sk"]').length===1&&!!nav.querySelector('a[href="tel:+421951069395"]')&&
          [...nav.querySelectorAll('ul[aria-label="Produkty"] a')].map(a=>a.getAttribute('href')).join('|')==='/stojan-na-misky-pre-psa|/target-na-cvicenie-pre-psov';
      });
      await expectPinnedSidebar(enSidebar,pinned,'Only one fixed English desktop navigation '+width);
      await assertSidebarMiniAfterProducts(enSidebar);
      await assertHomeHeroDesktop(page,true);
      await assertStandaloneNavGroups(enSidebar,true);
      await assertSidebarPaws(enSidebar);
      if(await page.locator('[data-one-row-dock]:visible,header.fixed').count())throw Error('Unexpected duplicate EN navigation '+width);
      const review=enSidebar.getByRole('link',{name:'Reviews',exact:true}),previous=page.url();
      const reviewHref='/en/what-makes-chvostikovo-different/#en-review-archive';
      if(await review.getAttribute('href')!==reviewHref)throw Error('English review destination must reach the complete archive');
      await review.click();await page.waitForURL(url=>url.pathname==='/en/what-makes-chvostikovo-different/'&&url.hash==='#en-review-archive');
      await page.locator('#en-review-archive').waitFor({state:'visible'});await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
      await page.evaluate(()=>history.back());await page.waitForURL(url=>{const before=new URL(previous);return url.origin===before.origin&&url.pathname.replace(/\/$/,'')===before.pathname.replace(/\/$/,'')&&url.search===before.search&&url.hash===before.hash;},{waitUntil:'commit'});await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await enSidebar.waitFor({state:'visible'});
      await page.evaluate(()=>window.scrollTo({top:900,behavior:'instant'}));
      await expectPinnedSidebar(enSidebar,pinned,'English sidebar moved after navigation '+width);
      await page.screenshot({path:path.join(out,'desktop-home-sidebar-'+engine+'-en-'+width+'.png')});
    }
    const enSidebar=page.locator('[data-home-sidebar="en"]');
    for(const id of ['pricing','en-first-visit','en-what-is-daycare']){
      const link=enSidebar.locator('a[href="/en/dog-daycare-kosice/#'+id+'"]');
      await link.click();
      await page.waitForFunction(id=>location.hash==='#'+id&&Math.abs(document.getElementById(id).getBoundingClientRect().top-8)<16,id);
      await link.hover();
      await page.waitForFunction(id=>[...document.querySelectorAll('[data-home-sidebar="en"] a[aria-current="location"]')].some(a=>a.hash==='#'+id),id);
    }
    for(const id of ['en-benefits','en-review-archive','about','care','en-introductory-visit','en-regular-benefits','en-day-at-daycare','spaces']){
      const href=id==='spaces'?'/en/daycare-facilities/':'/en/what-makes-chvostikovo-different/#'+id;
      const destination=new URL(href,base),previous=page.url(),link=enSidebar.locator('a[href="'+href+'"]');
      await link.click();await page.waitForURL(url=>url.pathname===destination.pathname&&url.hash===destination.hash);
      await page.locator(id==='spaces'?'[data-spaces-page-heading]':'#'+id).waitFor({state:'visible'});
      await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
      const active=enSidebar.locator('a[href="'+href+'"]');await active.hover();
      await page.waitForFunction(href=>[...document.querySelectorAll('[data-home-sidebar="en"] a[aria-current="location"]')].some(a=>a.getAttribute('href')===href),href);
      await page.evaluate(()=>history.back());await page.waitForURL(url=>{const before=new URL(previous);return url.origin===before.origin&&url.pathname.replace(/\/$/,'')===before.pathname.replace(/\/$/,'')&&url.search===before.search&&url.hash===before.hash;},{waitUntil:'commit'});await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await enSidebar.waitFor({state:'visible'});
    }
    await checkSidebarHighlight(enSidebar);
    const enVisit=enSidebar.locator('[data-sidebar-visit]');
    await assertSidebarLift(enVisit,'en');
    await assertSkHomeApplicationNavigation(page,'[data-home-sidebar] [data-sidebar-visit]');
    await assertSkDesktopApplicationHandoff(page);
    console.log('PASS bilingual navigation, responsive menu and consented PageView '+engine);
  } finally {await context.close();}
}


// The shared public-content scope verifies actual affected DOM and enquiry
// interaction in both engines, with external network and submissions blocked.
async function assertPublicContent(browser,engine){
  const expected=readPublicContent();
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try{
    await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
    await context.route('**/*',route=>{const req=route.request(),u=new URL(req.url());return u.origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();});
    for(const route of [...fullRoutes,'/produkty/','/stojan-na-misky-pre-psa/','/target-na-cvicenie-pre-psov/','/blog/','/blog/je-psia-skolka-vhodna-pre-kazdeho-psa/']){
      const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      try{
        const res=await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});if(res?.status()!==200)throw new Error('Content route HTTP '+route);
        const checkMap=async selector=>{const links=page.locator(selector+' a[href*="maps"]');if(await links.count()<1||!(await links.evaluateAll(es=>es.map(e=>e.getAttribute('href')))).every(h=>h===expected.MAP_LINK))throw new Error('Map differs '+route+' '+selector);};
        const checkCopy=async(selector,heading)=>{
          const box=page.locator(selector);await box.waitFor({state:'attached'});
          const monty=box.locator('[data-monty-contact]');
          if(await monty.count()){
            const panel=box.locator('[data-lead-form-shell]').last();
            if(await monty.getByRole('heading',{name:'Bezplatná úvodná návšteva',exact:true}).count()!==1||
              !await monty.getByText('Chcete nás s vaším psíkom spoznať?',{exact:true}).isVisible()||
              !await monty.getByText(/(?:alebo vyplniť|Vyplňte krátky) nezáväzný formulár nižšie\./).isVisible()||
              await panel.locator('[data-lead-form-intro],[data-visit-form-call]').count())
              throw new Error('Monty intro and plain inline form '+route+' '+selector);
            return;
          }
          const actual=await box.locator('[data-lead-form-intro]').evaluateAll(es=>es.flatMap(e=>e.matches('h2,h3,p')?[e.textContent.trim()]:[...e.querySelectorAll('h2,h3,p')].map(n=>n.textContent.trim())));
          const approvedIntro=heading==='Bezplatná úvodná návšteva'
            ? actual.includes('Chcete nás s vaším psíkom spoznať?')
            : actual.includes(expected.INQUIRY_SUBTITLE) ||
              await box.locator('[data-monty-contact]').filter({hasText:'alebo vyplniť nezáväzný formulár nižšie.'}).count()===1;
          if(!actual.includes(heading)||!approvedIntro)throw new Error('Enquiry copy '+route+' '+selector+' '+actual);
        };
        const checkHealth=async(selector,value)=>{if(!(await page.locator(selector).textContent()).includes(value))throw new Error('Admission content '+route);};
        const rejectCookie=async()=>{const button=page.getByRole('button',{name:/Len nevyhnutné|Odmietnuť|Necessary only|Reject/}).first();if(await button.isVisible())await activateFixtureControl(button);};
        const fit=async(selector)=>{const box=page.locator(selector);await box.waitFor({state:'visible'});const ok=await box.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+2;});if(!ok)throw Error('Content overflow '+route+' '+selector);};
        await checkMap('footer');
        if(route==='/'){
          await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await rejectCookie();
          await checkHealth('#podmienky',expected.health);await page.locator('#priestory a[href="/priestory-skolky/"]').click();await page.waitForURL(/\/priestory-skolky\/$/);await checkMap('footer');await page.goBack({waitUntil:'domcontentloaded'});
          await page.setViewportSize({width:320,height:844});const contact=await openHomeHeroMobile(page);if(await contact.getByRole('heading',{name:'Bezplatná úvodná návšteva',exact:true}).count()!==1||!(await contact.innerText()).includes('Chcete nás s vaším psíkom spoznať?'))throw Error('Retained Contact dialog copy');await fit('[data-form-dialog="simple-v300"] [data-lead-step-form]');const form=contact.locator('[data-lead-step-form]');await advanceLeadContact(form);await assertLeadContactIntro(form);await closeHomeDesktopVisit(page,contact);
          await page.setViewportSize({width:1440,height:900});const visit=await openHomeDesktopVisit(page);await fit('[data-form-dialog="simple-v300"]');await closeHomeDesktopVisit(page,visit);
        }else if(route==='/psia-skolka-kosice/'){
          await page.locator('[data-aria-speech][data-aria-outline-ready="true"]').waitFor({state:'attached'});await rejectCookie();
          await checkMap('#aria-mosaic');await checkHealth('#lead-requirements',expected.health);await checkCopy('#aria-hero-form',expected.INQUIRY_TITLE);await checkCopy('#aria-first-visit-form','Bezplatná úvodná návšteva');
          if(!await page.locator('#aria-hero-form').isVisible())throw Error('Monty enquiry must be available below the introductory visit');
          await openPaidHeroEnquiry(page);
          const relocated=await page.locator('[data-paid-hero-relocated]').count()===1;const expectedOrder=expected.order.filter(id=>!relocated||id!=='lead-friendship-form');const order=campaignSectionIds(await page.locator('main').evaluate(el=>[...el.children].map(node=>({id:node.id,intro:node.matches('[data-paid-intro-hero]'),review:node.matches('[data-paid-hero-reviews]')})))).filter(id=>expectedOrder.includes(id));if(order.join('|')!==expectedOrder.join('|')||(relocated&&await page.locator('[data-paid-hero-relocated] [data-lead-step-form]').count()!==1))throw Error('Paid section order and single relocation');
          if(await page.locator('main [data-lead-step-form]').count()!==1)throw Error('Paid enquiry missing or duplicated');
          for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});await fit('#aria-hero-form [data-lead-form-shell]');if(await page.locator('[data-paid-hero-relocated]').count()){if(await page.locator('#lead-friendship-form[data-paid-hero-relocated] [data-lead-form-shell]').count()!==1||await page.locator('main [data-lead-step-form]').count()!==1)throw Error('Paid relocation must preserve exactly one existing form node at its new position');}else await fit('#lead-friendship-form [data-lead-form-shell]');}
          await page.setViewportSize({width:390,height:844});
          await assertHeroAriaEntry(page);await openPaidHeroEnquiry(page);await page.evaluate(()=>document.getElementById('aria-hero-form').scrollIntoView({block:'start',behavior:'instant'}));await page.waitForFunction(()=>{const r=document.getElementById('aria-hero-form').getBoundingClientRect();return r.top>=0&&r.top<130;},null,{timeout:5000});
          const form=page.locator('#aria-hero-form [data-lead-step-form]');await advanceLeadContact(form);await assertLeadContactIntro(form);
          await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
          await page.waitForFunction(()=>scrollY<5);
          const launcher=page.locator('[data-aria-lead-chat] [data-aria-chat-trigger]:visible');await centerFixtureControl(launcher);const hit=await launcher.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return{x,y,inside:el.contains(document.elementFromPoint(x,y)),width:r.width,height:r.height};});if(!hit.inside||hit.width<44||hit.height<44)throw Error('Paid unified Aria launcher is not a real reachable target');if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(hit.x,hit.y);else await page.mouse.click(hit.x,hit.y);
          const chat=page.locator('[data-aria-chat]');await chat.waitFor({state:'visible'});
          await chat.locator('[data-aria-chat-question="requirements"]').click();
          await chat.locator('[data-aria-chat-requirements]').waitFor({state:'visible',timeout:20000});
          if(!(await chat.locator('[data-aria-chat-requirements]').textContent()).includes(expected.health))throw Error('Aria admission copy differs');
          await chat.getByRole('button',{name:'Close',exact:true}).click();
        }else if(route==='/test-aria/'){
          await checkMap('#aria-mosaic');await checkHealth('#lead-requirements',expected.health);await checkCopy('#aria-hero-form',expected.INQUIRY_TITLE);await checkCopy('#aria-first-visit-form',expected.VISIT_INQUIRY_TITLE);
        }else if(route==='/en/dog-daycare-kosice/'){
          await checkHealth('#requirements',expected.englishHealth);
          if(await page.locator('main > #requirements + #about + #care').count()!==1||await page.locator('main [data-home-daycare-day]').count()!==0)throw Error('English home uses the same compact admission, team and care sequence; full day belongs on hub');
          await page.locator('#spaces a[href="/en/daycare-facilities/"]').click();await page.waitForURL(/\/en\/daycare-facilities\/$/);await checkMap('footer');await page.goBack({waitUntil:'domcontentloaded'});
        }else{
          const health=page.locator('#podmienky,#lead-requirements');if(await health.count()===1)await checkHealth('#podmienky,#lead-requirements',expected.health);
        }
        if(errors.length)throw Error('Content runtime error '+route+' '+errors.join('; '));
        console.log('PASS public content '+engine+' '+route);
      }finally{await page.close();}
    }
  }finally{await context.close();}
}


async function assertLeadAcceptance(browser, engine) {
  // Test only the restored HOME entry and the paid landing surfaces touched by
  // this patch. Keep both engines, both browser UAs, and the restricted-storage case.
  const safariUA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const facebookUA=safariUA+' [FBAN/FBIOS;FBAV/500.0.0.0.0;]';
  for(const [route,reviewId] of [['/','recenzie'],['/en/dog-daycare-kosice/','reviews']]){
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    const page=await context.newPage();
    try{
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const notice=page.locator('[data-cookie-consent][role="dialog"]');
      await notice.waitFor({state:'visible'});
      if(await notice.getAttribute('aria-modal')!=='false'||await notice.locator('[data-aria-cookie-head]').count())throw Error('HOME cookies must be nonmodal without the portrait');
      await assertCookieBrandSurface(page);
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:844});
        await page.waitForFunction(()=>{
          const panel=document.querySelector('[data-cookie-panel]'),dock=document.querySelector('.mobile-dock[data-home-dock] .mobile-dock-bar');
          if(!panel||!dock)return false;
          const p=panel.getBoundingClientRect(),d=dock.getBoundingClientRect();
          return d.width>0&&d.height>0&&(dock.closest('[data-one-row-dock]')?getComputedStyle(dock).visibility==='hidden':p.bottom<=d.top-4)&&p.top>=0&&document.body.style.position!=='fixed'&&document.documentElement.style.overflow!=='hidden';
        },null,{timeout:5000});
      }
      await page.setViewportSize({width:390,height:844});
      await page.evaluate(()=>window.scrollTo({top:350,behavior:'instant'}));
      await page.waitForFunction(()=>scrollY>100);
      if(!await notice.isVisible())throw Error('HOME notice disappears during browsing');
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.waitForFunction(()=>scrollY<5);
      await notice.locator('[data-cookie-action="necessary"]').click();
      await notice.waitFor({state:'hidden'});
      const hero=page.locator('#top'),entry=hero.locator('[data-home-hero-interest-cta]');
      const en=route.startsWith('/en/'),applicationPath=en?'/en/daycare-application/':'/prihlaska-do-skolky/';
      await page.locator('[data-home-short-reviews]').waitFor({state:'visible'});
      if(await page.locator('#top [data-lead-step-form],[data-home-hero-review-section]').count()||await entry.getAttribute('href')!==applicationPath)throw Error('HOME must use localized standalone application without old hero reviews/form');
      if(await page.locator('[data-cookie-consent][role="status"]').count())throw Error('Cookie save confirmation must stay removed');
      await page.waitForFunction(()=>document.body.style.position!=='fixed'&&document.documentElement.style.overflow!=='hidden');
      await assertSkHomeApplicationNavigation(page,'#top [data-home-hero-interest-cta]');
      if(!en){const contact=await openHomeHeroMobile(page);await closeHomeDesktopVisit(page,contact);}
      await page.setViewportSize({width:1440,height:900});await assertHomeHeroDesktop(page,en);await assertSkDesktopApplicationHandoff(page);
      await assertSkHomeApplicationNavigation(page,'[data-home-sidebar] [data-sidebar-visit]');
      await openDockContact(page);await page.locator('[data-dock-contact] [data-contact-enquiry]').click();const visit=page.locator('[data-form-dialog="simple-v300"]:visible');await visit.locator('[data-lead-step-form]').waitFor({state:'visible'});await visit.getByRole('button',{name:'Close',exact:true}).click();await visit.waitFor({state:'hidden'});
      console.log('PASS '+engine+' localized HOME standalone entry and retained enquiry '+route);
    }finally{await context.close();}
  }
  for(const [ua,restricted] of [[safariUA,false],[facebookUA,false],[safariUA,true]]){
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:ua});
    if(restricted)await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Storage blocked','SecurityError')}}));
    const page=await context.newPage();
    const posted=[];
    await context.route('**/*',r=>{
      const req=r.request(),url=new URL(req.url());
      if(url.pathname.endsWith('/functions/v1/web-form-submit')){
        const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
        if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
        if(req.method()==='POST'){posted.push(req.postDataJSON());return r.fulfill({status:200,contentType:'application/json',headers,body:'{"ok":true}'});}
      }
      return ['GET','HEAD'].includes(req.method())&&url.origin===new URL(base).origin?r.continue():r.abort();
    });
    try{
      await page.goto(new URL('/psia-skolka-kosice/',base).href,{waitUntil:'domcontentloaded'});
      const notice=page.locator('[data-cookie-consent][role="dialog"]');
      await notice.waitFor({state:'visible'});
      await page.waitForFunction(expected=>document.querySelector('.lead-brand-live')?.hasAttribute('data-lead-ios-safari')===expected,ua===safariUA);
      await assertCookieBrandSurface(page);
      if(await page.evaluate(()=>document.body.style.position==='fixed'||document.documentElement.style.overflow==='hidden'))throw Error('LEAD notice locks scrolling');
      await page.evaluate(()=>window.scrollTo({top:450,behavior:'instant'}));
      await page.waitForFunction(()=>scrollY>100);
      await notice.locator('[data-cookie-action="necessary"]').click();
      await notice.waitFor({state:'hidden'});
      // Saving the choice closes the notice without a second overlay.
      if(await page.locator('[data-cookie-consent][role="status"],[data-lead-cookie-saved]').count())throw Error('Cookie save confirmation must stay removed');
      if(!restricted)await assertCookieChoices(page);
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await openPaidHeroEnquiry(page);
      const form=page.locator('#aria-hero-form [data-lead-step-form]');
      await form.waitFor({state:'visible'});
      // Idle Hero must not hide the launcher just because the form is visible.
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await page.waitForFunction(()=>scrollY<5&&getComputedStyle(document.querySelector('[data-aria-guide]')).visibility!=='hidden');
        await page.evaluate(()=>window.scrollTo({top:450,behavior:'instant'}));
        await page.waitForFunction(()=>scrollY>100);
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await page.waitForFunction(()=>scrollY<5&&getComputedStyle(document.querySelector('[data-aria-guide]')).visibility!=='hidden');
      }
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:844});
        const geometry=await page.evaluate(()=>{
          const f=document.querySelector('#aria-hero-form [data-lead-step-form]'),cta=document.querySelector('[data-paid-intro-hero]'),sp=document.querySelector('[data-paid-single-visit]');
          const r=f.getBoundingClientRect(),c=cta.getBoundingClientRect();
          return {width:r.width,gap:r.top-c.bottom,margin:parseFloat(getComputedStyle(sp).paddingTop),overflow:f.scrollWidth>f.clientWidth+1};
        });
        if(geometry.width<=0||geometry.gap<0||geometry.overflow||geometry.margin>24)throw Error('LEAD enquiry geometry '+width+': '+JSON.stringify(geometry));
      }
      await page.setViewportSize({width:390,height:844});
      await advanceLeadContact(form);
      await assertLeadContactIntro(form);
      if(await form.getByText('Nechajte nám kontakt a ozveme sa vám ohľadom vášho záujmu.',{exact:true}).count())throw Error('LEAD hero retains the removed contact description');
      await centerFixtureControl(form.locator('input[name="telefon"]'));
      await form.locator('input[name="telefon"]').focus();
      await page.waitForFunction(()=>{
        const f=document.querySelector('#aria-hero-form [data-lead-step-form]'),r=f.getBoundingClientRect();
        return [...document.querySelectorAll('[data-aria-message],[data-aria-chat-trigger]')].every(e=>{const b=e.getBoundingClientRect();return getComputedStyle(e).visibility==='hidden'||b.width===0||b.bottom<=r.top||b.top>=r.bottom||b.right<=r.left||b.left>=r.right;});
      });

      await form.locator('input[name="telefon"]').fill('+421901234567');
      await form.locator('input[type="checkbox"]').check();
      await activateFixtureControl(form.getByRole('button',{name:'Odoslať',exact:true}));
      await page.locator('#aria-hero-form [data-lead-step-success]').waitFor({state:'visible'});
      if(posted.length!==1||posted[0].cta_source!=='lead_landing_aria_hero_inline'||posted[0].marketing_consent!==false)throw Error('LEAD fixture payload/consent mismatch');
      const reviews=page.locator('#recenzie');
      await reviews.locator('[data-lead-review-heading]').waitFor({state:'visible'});
      const reviewState=await reviews.evaluate(el=>{
        const h=el.querySelector('h2'),summary=document.querySelector('[data-lead-hero-proof] [data-hero-review-summary]'),p=summary.querySelector('[data-review-summary-star]'),a=summary.getBoundingClientRect(),b=p.getBoundingClientRect();
        return {white:getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)',padding:parseFloat(getComputedStyle(el).paddingTop),order:document.querySelector('[data-paid-hero-reviews] > #recenzie')===el&&document.getElementById('lead-pricing')?.nextElementSibling?.id==='recenzie-dalsie'&&document.getElementById('recenzie-dalsie')?.nextElementSibling?.id==='lead-first-visit'&&(document.querySelector('[data-paid-hero-relocated]')?document.querySelector('[data-paid-enrollment]')?.nextElementSibling?.id==='aria-caretakers'&&document.querySelector('[data-paid-hero-relocated] [data-lead-step-success]')!==null:document.querySelector('[data-paid-enrollment]')?.nextElementSibling?.id==='lead-friendship-form'),title:h.textContent.trim(),proof:summary.textContent.trim()==='52 recenzií s hodnotením 5 z 5 ★ na Google a Facebooku'&&!el.querySelector('[data-review-summary]'),stars:p.textContent.trim()==='★'&&getComputedStyle(summary).color==='rgb(38, 50, 43)'&&el.querySelector('[data-review-stars]')?.textContent.trim()==='★★★★★',stack:Math.abs((b.top+b.bottom-a.top-a.bottom)/2)<3,card:!!el.querySelector('[data-review-card]'),paws:!!el.querySelector('[aria-hidden="true"] svg')};
      });
      if(!reviewState.white||reviewState.padding<12||!reviewState.order||reviewState.title!=='Čo o nás napísali majitelia škôlkarov'||!reviewState.proof||!reviewState.stars||!reviewState.stack||!reviewState.card||!reviewState.paws)throw Error('LEAD reviews '+JSON.stringify(reviewState));
      // Center the stationary review heading without changing manual scroll state.
      await centerFixtureControl(reviews.locator('[data-lead-review-heading]'));
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-aria-guide]')).visibility!=='hidden');
      console.log('PASS '+engine+' LEAD cookies/reviews/hero/submit/launcher '+(ua===safariUA?'Safari UA':'FB UA')+' restricted='+restricted);
    }finally{await context.close();}
  }
}


async function assertPaidInterestModal(browser,engine){
  const ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:ua,reducedMotion:'reduce'});
  try{
    await context.route('**/*',route=>{const req=route.request(),u=new URL(req.url());return u.origin===new URL(base).origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();});
    const page=await context.newPage();
    await page.goto(new URL('/psia-skolka-kosice/',base).href,{waitUntil:'domcontentloaded'});
    // Reuse the proven fresh-consent handshake; a visible SSR bubble alone is not hydration proof.
    const notice=page.locator('[data-cookie-consent][role="dialog"]');
    await notice.waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('.lead-brand-live')?.hasAttribute('data-lead-ios-safari'));
    await notice.locator('[data-cookie-action="necessary"]').click();
    await notice.waitFor({state:'hidden'});
    if(await page.locator('[data-cookie-consent][role="status"],[data-lead-cookie-saved]').count())throw Error('Cookie save confirmation must stay removed');
    await page.waitForFunction(()=>document.body.style.position!=='fixed'&&document.documentElement.style.overflow!=='hidden');
    await page.evaluate(()=>document.getElementById('lead-pricing').scrollIntoView({behavior:'instant',block:'start'}));
    await page.waitForFunction(()=>document.querySelector('main > section.hero-safe-top').getBoundingClientRect().bottom<=0,null,{timeout:5000}).catch(async cause=>{throw new Error('Hero not left: '+JSON.stringify(await page.evaluate(()=>({y:scrollY,hero:document.querySelector('main > section.hero-safe-top')?.getBoundingClientRect().toJSON(),pricing:document.querySelector('#lead-pricing')?.getBoundingClientRect().toJSON(),rootOverflow:document.documentElement.style.overflow,bodyPosition:document.body.style.position,occluded:document.querySelector('.lead-brand-live')?.hasAttribute('data-lead-form-occluded')}))),{cause});});
    // Existing price controls, scopes and accessible focus all converge on the
    // same below-Hero form. Its two-step validation is still tested at every width.
    const form=page.locator('#aria-hero-form [data-lead-step-form]');
    for(const plan of ['single','pass']){
      const interest=page.locator('#lead-pricing [data-daycare-price-cta="'+plan+'"]');
      await activateFixtureControl(interest);
      await page.waitForFunction(()=>location.hash==='#aria-hero-form'&&document.activeElement?.id==='aria-hero-form');
      if(await page.getByRole('dialog').count()||await page.locator('main [data-lead-step-form]').count()!==1)throw Error('Price CTA opened a duplicate paid enquiry');
    }
    const verify=async(step)=>{
      for(const width of [320,390,430,1280]){
        await page.setViewportSize({width,height:width===320?720:844});
        const g=await form.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return {left:r.left,right:r.right,width:r.width,viewport:innerWidth,overflow:el.scrollWidth>el.clientWidth+1,step:Number(el.dataset.leadStep)};
        });
        if(g.left<0||g.right>g.viewport+1||g.width<=0||g.overflow||g.step!==step)throw Error('Paid price-card enquiry geometry '+step+' '+width+': '+JSON.stringify(g));
      }
      await page.setViewportSize({width:390,height:844});
    };
    await verify(1);
    await advanceLeadContact(form);
    await assertLeadContactIntro(form);
    await verify(2);
    await activateFixtureControl(form.getByRole('button',{name:'Späť',exact:true}));
    await verify(1);
    await page.waitForFunction(()=>document.body.style.position!=='fixed'&&document.documentElement.style.overflow!=='hidden');
    console.log('PASS '+engine+' both price CTAs use the sole paid enquiry at 320/390/430/1280');
  }finally{await context.close();}
}

// Every new stateful scenario owns a fresh context. Never reuse the Hero/form
// page for scroll, motion preference, viewport or lazy-image experiments.
// Check the owner-approved lossless portrait on both paid surfaces, not just
// a filename which also matched the earlier color grade. No cross-origin reads.
async function assertApprovedPaidAriaPortrait(page, picture) {
  const originalHash='3d66c2dbf72203c4ff71c5d0723b5cbe796931edb1fdc40aa5ade8d2e03f2da8';
  const variants={
    240:'f0c9d5cc8b9d9f94be101c19432111a6ae5171334a54fa3fe174bac7cdcea3d0',
    360:'5ea4c9acfeb15ab994befc91f42dcfc708edbc316eab843e6eb0c118cf48c965',
    480:'4453358bc5ff650a2a9e87ef5f6a914551e40d74ff883eb266deacb8bf631760',
    1024:originalHash,
  };
  const asset=await picture.evaluate(async img=>{
    const rendered=new Image();
    rendered.src=img.currentSrc;
    await rendered.decode();
    return {original:img.src,selected:img.currentSrc,rawWidth:rendered.naturalWidth,rawHeight:rendered.naturalHeight,
      minimumWidth:Math.min(1024,Math.ceil(img.getBoundingClientRect().width*devicePixelRatio))};
  });
  const origin=new URL(page.url()).origin;
  const original=new URL(asset.original),selected=new URL(asset.selected);
  if(original.origin!==origin||selected.origin!==origin||
     !/^\/assets\/aria-fluffy-head-[^/]+\.webp$/.test(original.pathname)||
     !/^\/assets\/aria-fluffy-head-(?:(?:240|360|480)w-)?[^/]+\.webp$/.test(selected.pathname)||
     asset.rawWidth<asset.minimumWidth||Math.abs(asset.rawHeight-Math.round(asset.rawWidth*893/1024))>1)
    throw Error('Approved portrait or its pixel density changed: '+JSON.stringify(asset));
  const expectedSelected=variants[asset.rawWidth];
  const check=async (url,expected)=>{
    const response=await page.request.get(url.href);
    return response.ok()&&createHash('sha256').update(await response.body()).digest('hex')===expected;
  };
  if(!expectedSelected||!await check(original,originalHash)||
     (asset.original!==asset.selected&&!await check(selected,expectedSelected)))
    throw Error('Served portrait is not the approved original or its verified lossless resized derivative');
}

async function assertTestAriaStatic(browser, engine) {
  // TEST retains its reference launcher; public LEAD uses the unified greeting.
  // Each route and viewport owns its own context; all external writes are blocked.
  for(const width of [320,360,390,430,1280]) {
    const sample=async pathname=>{
      const context=await browser.newContext(width<640?{viewport:{width,height:844},isMobile:true,hasTouch:true}:{viewport:{width,height:900}});
      const events=[],errors=[];
      await context.route('**/*',async route=>{
        const request=route.request(),url=new URL(request.url());
        if(request.method()==='POST'){try{events.push(request.postDataJSON());}catch{}}
        return ['GET','HEAD'].includes(request.method())&&url.origin===new URL(base).origin?route.continue():route.abort();
      });
      const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
      try {
        await page.goto(new URL(pathname,base).href,{waitUntil:'domcontentloaded'});
        await page.getByRole('button',{name:'Len nevyhnutné',exact:true}).click();
        const guide=page.locator('[data-aria-guide]'),trigger=guide.locator('[data-aria-chat-trigger]');
        const portrait=trigger.locator('img'),speech=guide.locator('[data-aria-speech]');
        const testRoute=pathname==='/test-aria/';
        const expectedAsset=testRoute?'aria-plush-':'aria-fluffy-head-';
        const externalQuestion=guide.locator(testRoute?'[data-aria-bubble-question="requirements"]':'[data-public-aria-open]');
        await externalQuestion.waitFor({state:'visible'});
        await page.waitForFunction(()=>document.querySelector('[data-aria-speech]')?.dataset.ariaOutlineReady==='true');
        await portrait.evaluate(img=>img.decode());
        if(!testRoute&&width===390)await assertApprovedPaidAriaPortrait(page,portrait);
        const initial=await guide.evaluate((el,expected)=>{
          const img=el.querySelector('[data-aria-chat-trigger] img'),head=img.closest('button').getBoundingClientRect(),bubble=el.querySelector('[data-aria-speech]').getBoundingClientRect();
          return {asset:img.src.includes(expected),size:expected==='aria-fluffy-head-'?img.naturalWidth>=head.width&&img.naturalHeight>=head.height*0.85:img.naturalWidth>=400&&img.naturalHeight>=400,head:[head.x,head.y,head.width,head.height],guideBottom:parseFloat(getComputedStyle(el).bottom),inside:head.left>=-1&&head.right<=innerWidth+1&&bubble.left>=-1&&bubble.right<=innerWidth+1,
            choices:[...el.querySelectorAll('[data-aria-bubble-question]')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()),greeting:el.querySelector('[data-aria-bubble-greeting]')?.textContent.trim()??''};
        },expectedAsset);
        if(!initial.asset||!initial.size||!initial.inside||!(testRoute?initial.greeting.startsWith('Ahoj, volám sa Aria.'):initial.greeting==='Ahoj, som Aria. Máš otázku o škôlke?')||JSON.stringify(initial.choices)!==JSON.stringify(testRoute?['Koľko stojí deň v škôlke?','Čo musí môj psík spĺňať?']:[]))throw Error('Static Aria welcome/portrait '+pathname+' '+JSON.stringify(initial));
        const paidMobile=!testRoute&&width<640;
        if(!testRoute){
          await assertAriaCompactBadge(trigger,false);
          const paint=await speech.evaluate(el=>[el,el.querySelector('.public-aria-invite')].every(node=>{
            const style=getComputedStyle(node);
            return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.backdropFilter==='none'&&style.boxShadow==='none';
          }));
          if(!paint)throw Error('The official campaign speech must not be backed by a rectangular filter or fill');
        }
        if(paidMobile)await assertPaidHeroSwap(page,width);
        const noMotion=async()=>{
          if(await page.locator('[data-aria-test-motion], [data-aria-approved-frame], [data-aria-idle-prompt], [data-aria-idle-chat-cta]').count())throw Error('Retired TEST animation still mounted');
          if(await guide.locator('[data-aria-message]').getAttribute('data-aria-suppressed')!=='false'||!await speech.isVisible())throw Error('Static speech disappeared');
        };
        await noMotion();
        await page.evaluate(()=>{const hero=document.querySelector('main > section.hero-safe-top');scrollTo({top:scrollY+hero.getBoundingClientRect().bottom+80,behavior:'instant'});});
        if(testRoute)await guide.locator('[data-aria-bubble-interest-cta]').waitFor({state:'visible'});
        else if(paidMobile) {
          await guide.locator('[data-aria-chat-trigger]').waitFor({state:'visible'});
          await guide.locator('[data-aria-speech]').waitFor({state:'detached'});
          await assertAriaCompactBadge(trigger,true);
        } else if(await guide.locator('[data-aria-bubble-interest-cta]').count()||await guide.locator('[data-public-aria-open]:visible').count()!==1||await guide.locator('[data-aria-bubble-question]').count())throw Error('Public Aria greeting changed on scroll');
        if(!paidMobile) await noMotion();
        const after=await trigger.boundingBox();
        if(!after||(paidMobile ? after.width<44 || after.height<44 || after.x>16 :
          Math.abs(after.x-initial.head[0])>2||Math.abs(after.y-initial.head[1])>2||Math.abs(after.width-initial.head[2])>1||Math.abs(after.height-initial.head[3])>1))throw Error('Floating Aria position after scroll '+pathname);
        await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
        await externalQuestion.waitFor({state:'visible'});
        await noMotion();
        await trigger.click();
        const chat=page.locator('[data-aria-chat]');
        await chat.waitFor({state:'visible'});
        const pricing=chat.locator('[data-aria-chat-question="pricing"]');
        await pricing.waitFor({state:'visible'});
        if((await pricing.textContent())?.trim()!=='Koľko stojí deň v škôlke?')
          throw Error('Pricing must remain available inside the Aria chat '+pathname);
        if(await chat.locator('[data-aria-chat-question]').count()!==4)throw Error('Original chat greeting/options missing');
        const avatars=await chat.locator('img').evaluateAll(imgs=>imgs.map(img=>img.src));
        if(!avatars.length||avatars.some(src=>!src.includes(expectedAsset)))throw Error('Chat portrait differs from launcher '+pathname);
        await chat.getByRole('button',{name:'Close',exact:true}).click();await chat.waitFor({state:'hidden'});
        await page.waitForFunction(()=>document.documentElement.style.overflow!=='hidden'&&document.body.style.position!=='fixed');
        if(paidMobile) {
          await speech.waitFor({state:'detached'});
          await assertAriaCompactBadge(trigger,true);
          await trigger.locator('[data-aria-chat-badge]').click();
          await chat.waitFor({state:'visible'});
          await assertPublicMobileAria(chat,'campaign');
          await chat.getByRole('button',{name:'Close',exact:true}).click();
          await chat.waitFor({state:'hidden'});
        } else await noMotion();
        if(!testRoute&&width>=1024){
          await trigger.click();
          await chat.locator('[data-aria-chat-question="requirements"]').click();
          await chat.locator('[data-aria-chat-requirements] article').first().waitFor({state:'visible',timeout:20000});
          await chat.getByRole('button',{name:'Close',exact:true}).click();
          await chat.waitFor({state:'hidden'});
        }
        if(testRoute&&events.some(event=>/lead_landing_aria/.test(JSON.stringify(event))))throw Error('TEST emitted a production Aria source');
        if(errors.length)throw Error(errors.join('; '));
        await page.screenshot({path:path.join(out,'aria-static-'+engine+'-'+width+(testRoute?'-test':'-lead')+'.png')});
        return initial;
      }finally{await context.close();}
    };
    const test=await sample('/test-aria/'),lead=await sample('/psia-skolka-kosice/');
    // Paid-mobile launcher uses its established inset; TEST must stay put.
    // Float from the same left edge and baseline. LEAD's 320px portrait
    // gives the greeting room; TEST retains its original portrait size.
    const expectedTestBottom=Math.min(52,Math.max(12,844*.18-110));
    const paidMobile=width<640;
    const expectedLeadBottom=paidMobile?16:4;
    const offsetsOk=paidMobile ? Math.abs(test.guideBottom-expectedTestBottom)<=1&&Math.abs(lead.guideBottom-expectedLeadBottom)<=1 : Math.abs(lead.guideBottom-expectedLeadBottom)<=1;
    const yOffset=(paidMobile?expectedTestBottom:test.guideBottom)-expectedLeadBottom;
    const headingFits=width===320
      ? lead.head[2]===56&&lead.head[3]===56&&Math.abs(test.head[0]-lead.head[0])<=2&&
        Math.abs(test.head[1]+test.head[3]+yOffset-lead.head[1]-lead.head[3])<=2
      : test.head.every((v,i)=>Math.abs(v+(i===1?yOffset:0)-lead.head[i])<=2);
    // Public price is offered inside the popup, not repeated in its welcome.
    // The test route intentionally keeps its reference choices, checked above.
    if(!offsetsOk||!headingFits)
      throw Error('TEST and LEAD must retain the original left edge and baseline '+JSON.stringify({width,test,lead,yOffset}));
    results.push({engine,route:'/test-aria/',width,scope:'aria-static-isolated',status:'PASS'});
    console.log('PASS static TEST/LEAD Aria '+engine+' '+width);
  }
}

// Both full and focused geometry runs must view the same hydrated review
// track before measuring it. First-paint behavior remains covered separately.
async function prepareVisibleReviewTrack(page,url) {
  const selector=['/','/en/dog-daycare-kosice/'].includes(url.pathname)?'[data-home-short-reviews]':'#recenzie';
  const track=page.locator(selector+' [data-review-manual]:visible').first();
  await track.scrollIntoViewIfNeeded();
  if(await track.getAttribute('data-review-depth')!==null)await page.waitForFunction(selector=>[...document.querySelectorAll(selector+' [data-review-depth]')].some(el=>el.getClientRects().length&&el.getAttribute('data-review-loop-ready')==='true'),selector);
}

// Shared assertions: the full and isolated review modes must exercise the
// exact same release regression, not lightweight copies of it.
async function assertReviewExcerpts(page,url) {
  if (['/', '/v-com-je-chvostikovo-ine/', '/psia-skolka-kosice/', '/test-aria/', '/en/dog-daycare-kosice/'].includes(url.pathname)) {
    const shortHome=['/','/en/dog-daycare-kosice/'].includes(url.pathname);
    // APP-01: the Google mark, author and five stars must occupy one
    // compact horizontal row aligned to the quote, in SK and EN.
    let reviewSelector = shortHome?'[data-home-short-reviews]':'#recenzie';
    const previousReduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
    // Geometry assertions below inspect the real card design, not the
    // rotated projections of offscreen cards. The depth scenario checks
    // transformed pixels separately with normal motion.
    if(!previousReduced)await page.emulateMedia({reducedMotion:'reduce'});
    try {
    if(url.pathname!=='/test-aria/')await prepareVisibleReviewTrack(page,url);
    for (const reviewWidth of [320, 390, 1280]) {
      await page.setViewportSize({ width: reviewWidth, height: 900 });
      reviewSelector=shortHome?'[data-home-short-reviews] '+(reviewWidth>=1024?'[data-home-reviews-desktop]':'[data-home-reviews-mobile]'):url.pathname==='/v-com-je-chvostikovo-ine/'?'#recenzie '+(reviewWidth>=1024?'[data-hub-reviews-desktop]':'[data-hub-reviews-mobile]'):'#recenzie';
      if(url.pathname==='/psia-skolka-kosice/') {
        await page.waitForFunction(w=>innerWidth===w&&!!document.querySelector('.lead-brand-live [data-paid-hero-reviews] > #recenzie'),reviewWidth);
      }

      if (url.pathname !== '/test-aria/') {
        // A previous-width excerpt can have a working button while React
        // has not yet committed the new ResizeObserver measurement.
        // Settle the responsive fixture at the intended viewport, then
        // wait on the fonts that actually render the quotes and actions.
        // Another widget's requests must not gate this geometry assertion.
        const quoteSelector = reviewSelector+' [data-review-compact]';
        await page.locator(quoteSelector).first().waitFor({state:'visible'});
        await page.evaluate(async selector => {
          const samples = new Map();
          for (const card of document.querySelectorAll(selector)) {
            for (const el of card.querySelectorAll('blockquote, blockquote button')) {
              const {fontStyle, fontWeight, fontSize, fontFamily} = getComputedStyle(el);
              const font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
              samples.set(font, (samples.get(font)||'') + el.textContent);
            }
          }
          await Promise.race([
            Promise.all([...samples].map(([font, sample]) => document.fonts.load(font, sample))),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Review fonts did not resolve')), 5000)),
          ]);
        }, quoteSelector);
        await page.waitForFunction(({selector, width}) => {
          const reviews = [...document.querySelectorAll(selector)];
          return innerWidth === width && reviews.length > 0 && reviews.every(review => {
            const quoteWidth = review.querySelector('blockquote')?.clientWidth;
            return quoteWidth > 0 && Number(review.dataset.reviewMeasuredWidth) === quoteWidth;
          });
        }, {selector: quoteSelector, width: reviewWidth}, {timeout: 5000, polling: 50}).catch(async cause=>{
          const widths=await page.locator(quoteSelector).evaluateAll(cards=>cards.map(card=>{
            const quote=card.querySelector('blockquote'), action=card.querySelector('button');
            const font=el=>{if(!el)return null;const style=getComputedStyle(el),spec=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
              return {spec,ready:document.fonts.check(spec,el.textContent)};};
            return {author:card.closest('figure')?.querySelector('figcaption')?.textContent,
              actual:quote?.clientWidth,measured:card.dataset.reviewMeasuredWidth,probe:card.querySelector('[aria-hidden="true"] blockquote')?.clientWidth,
              quoteFont:font(quote),actionFont:font(action),fontStatus:document.fonts.status,viewport:innerWidth};
          })).catch(error=>({diagnosticError:String(error)}));
          throw new Error('Review resize measurement did not settle at '+reviewWidth+': '+JSON.stringify(widths),{cause});
        });
        const compact = await page.locator(reviewSelector+' [data-review-compact]').evaluateAll(quotes=>quotes.map(wrapper=>{
          const quote=wrapper.querySelector('blockquote'), snippet=quote.querySelector('[data-review-final-fragment]')||quote.querySelector('[data-review-excerpt]');
          const control=quote.querySelector('button');
          const line=parseFloat(getComputedStyle(quote).lineHeight), rect=quote.getBoundingClientRect();
          const range=document.createRange(); range.selectNodeContents(snippet);
          const textLines=[...range.getClientRects()];
          const tail=textLines.at(-1), action=control?.getBoundingClientRect();
          const card=wrapper.closest('[data-review-card]'), note=card.querySelector('[data-review-schoolmate-copy]');
          const svg=note?.querySelector('[data-review-speech-outline]');
          const caption=note?.querySelector('span');
          return {author:card.querySelector('figcaption').textContent.trim(), hasAction:!!action, lines:+(rect.height/line).toFixed(2), over:quote.scrollWidth-quote.clientWidth,
            fits:rect.height<=line*3+1&&quote.scrollWidth<=quote.clientWidth+1&&
              (!action||action.right<=rect.right+1&&action.top<tail.bottom&&action.bottom>tail.top&&
                /^(Zobraziť viac|Read more)$/.test(control.textContent)),
            note:!note||!!svg&&!['none','rgb(255, 255, 255)'].includes(getComputedStyle(svg).fill)&&
              getComputedStyle(svg).stroke==='none'&&Number(getComputedStyle(caption).fontWeight)>=700&&
              note.getBoundingClientRect().top-rect.bottom<=12};
        }));
        if (!compact.length || !compact.some(card=>card.hasAction) || compact.some(card=>!card.fits||!card.note))
          throw new Error('Review excerpt, action or speech bubble invalid at '+reviewWidth+': '+JSON.stringify(compact));
        const dots = await page.locator(reviewSelector+' [data-review-pagination]').evaluateAll(groups=>groups.map(group=>({
          gap:getComputedStyle(group).columnGap,
          targets:[...group.querySelectorAll('button')].every(button=>button.getBoundingClientRect().width>=(group.closest('[data-hub-reviews-mobile]')?12:32)&&button.getBoundingClientRect().height>=(group.closest('[data-hub-reviews-mobile]')?44:32)),
          oneRow:!group.closest('[data-hub-reviews-mobile]')||new Set([...group.querySelectorAll('button')].map(b=>Math.round(b.getBoundingClientRect().top))).size===1,
        })));
        if(dots.some(group=>group.gap!=='0px'||!group.targets||!group.oneRow))throw new Error('Review pagination spacing or target size changed: '+JSON.stringify(dots));
        if (reviewWidth===390 && url.pathname!=='/v-com-je-chvostikovo-ine/') {
          const pairs=page.locator(reviewSelector+' [data-review-pair]');
          const supplied=url.pathname.startsWith('/en/')
            ? new Map([['Danka & Kevin','eea487f38c7a467a35d319f30488abbfa0903cea1aa3ffa7c0fad994efa38508'],['Daniel & Teo','dc0aa9ba40bf9b168eb13ea7e1fe0f58f8c76598051fbd1f61e39f1d015d1feb'],['Dávid & Lara','d6c811aeb7f8b6246600f6388f89b59927ff20d3e5ed53d03fac483ded465c81'],['Zuzana & Paddy','5f596dc01b5963ef0665c98c39cf8ab78593e508d7c869901918906ba28cf43f']])
            : new Map([['Danka & Kevin','c0b439c7416731bc7cf7a6a0e2d194d9798744e79193ea32ba475b3399b2174a'],['Daniel & Teo','2900fb361271638fc47467e5e86fb70470ebb29b5d162376058cfbf843bb946f'],['Dávid & Lara','a4170642790f0e954dbcb4a51dc53e46b10e75dc2afe412a130d827b04493f6b'],['Zuzana & Paddy','970068310d7612dd790f227902761fb95fca451afce26ec00c8c6f5c426b54a8']]);
          const suppliedEntries=[...supplied].slice(0,4);
          const firstTwo = shortHome?(await pairs.locator('figcaption').allTextContents()).slice(0,4):[...await pairs.nth(0).locator('figcaption').allTextContents(), ...await pairs.nth(1).locator('figcaption').allTextContents()];
          if(JSON.stringify(firstTwo.map(n=>n.trim()))!==JSON.stringify(suppliedEntries.map(([name])=>name)))throw new Error('Original review order changed on '+url.pathname);
          for(const [index,[name,digest]] of suppliedEntries.entries()){
            const item=pairs.nth(shortHome?index:Math.floor(index/2)).locator('[data-review-card]').filter({has:page.getByText(name,{exact:true})});
            const toggle=item.locator('[data-review-read-more]');
            const expandable=await toggle.count()===1;
            if(index<2&&!expandable)throw new Error('Previously expandable review lost its disclosure: '+name);
            if(expandable)await toggle.evaluate(button=>button.click());
            const original=(await item.locator('[data-review-excerpt]').textContent()).replace(/\s+/g,' ').trim();
            if((expandable&&await toggle.getAttribute('aria-expanded')!=='true')||createHash('sha256').update(original).digest('hex')!==digest)
              throw new Error('Supplied localized review changed or failed to expand: '+name);
            if(expandable){
              await toggle.evaluate(button=>button.click());
              if(await toggle.getAttribute('aria-expanded')!=='false')throw new Error('Supplied review failed to collapse: '+name);
            }
          }
        }
        if(url.pathname==='/' && reviewWidth===390){
          const card=page.locator(reviewSelector+' [data-review-pair] figure').filter({hasText:'Ľubka & Aron'});
          const action=card.locator('[data-review-read-more]');
          const quote=card.locator('[data-review-excerpt]');
          const fragment=card.locator('[data-review-final-fragment]');
          const preview=(await quote.textContent())+(await fragment.textContent());
          await action.evaluate(button=>button.click());
          const full=await quote.textContent();
          if(await action.getAttribute('aria-expanded')!=='true'||!full.startsWith(preview.slice(0,-1))||full.length<=preview.length)
            throw new Error('Aron review did not expand to the full quote');
          await action.evaluate(button=>button.click());
          if(await action.getAttribute('aria-expanded')!=='false'||(await quote.textContent())+(await fragment.textContent())!==preview)
            throw new Error('Aron review did not return to its original preview');
        }
      } else if (await page.locator(reviewSelector+' [data-review-compact]').count()) {
        throw new Error('Test Aria must keep its original review layout');
      }
      const bylines = await page.locator(reviewSelector + ' figure').evaluateAll(cards => {
        // Check the leading card and the first example of each actual
        // variant. The total photo card is not a measure of its byline.
        const hasPortrait=card=>Boolean(card.querySelector('[data-review-schoolmate]'));
        const examples=[...new Set([cards[0],cards.find(hasPortrait),cards.find(card=>!hasPortrait(card))])].filter(Boolean);
        return examples.map(card=>{
          const head=card.querySelector('[data-review-byline]');
          const logo=head?.querySelector('[data-google-review-logo]');
          const caption=head?.querySelector('figcaption');
          const stars=head?.querySelector('[data-review-stars]');
          const quote=card.querySelector('blockquote');
          if(!head||!logo||!caption||!stars||!quote)return null;
          const l=logo.getBoundingClientRect(), n=caption.getBoundingClientRect(), s=stars.getBoundingClientRect();
          const h=head.getBoundingClientRect(), q=quote.getBoundingClientRect(), bounds=card.getBoundingClientRect();
          const portrait=card.querySelector('[data-review-schoolmate]');
          const note=portrait?.getBoundingClientRect();
          const image=portrait?.querySelector('img')?.getBoundingClientRect();
          const bubble=portrait?.querySelector('[data-review-schoolmate-copy]');
          const captionBox=bubble?.getBoundingClientRect();
          const style=portrait&&getComputedStyle(portrait);
          const extra=note?note.height+parseFloat(style.marginTop)+parseFloat(style.marginBottom):0;
          return {
            author:caption.textContent.trim(),
            withinRow:Math.max(l.bottom,n.bottom,s.bottom)-Math.min(l.top,n.top,s.top)<=32,
            order:l.right<=n.left+2&&n.right<=s.left+2,
            aligns:Math.abs(h.left-q.left)<=2,
            fits:n.right<=h.right+2&&s.right<=h.right+2,
            bodyHeight:bounds.height-extra,
            photo:!portrait?null:{
              height:note.height,
              fits:!!image&&!!captionBox&&image.width>=40&&Math.abs(image.width-image.height)<1&&
                note.left>=bounds.left-1&&note.right<=bounds.right+1&&note.bottom<=bounds.bottom+1&&
                image.right<=captionBox.left&&captionBox.right<=note.right+1&&bubble.scrollWidth<=bubble.clientWidth+1,
            },
          };
        });
      });
      if (!bylines.length || bylines.some(row=>!row||!row.withinRow||!row.order||!row.aligns||
          !row.fits||row.bodyHeight>210||(row.photo&&(!row.photo.fits||row.photo.height>96))))
        throw new Error('Review byline, quote-body or photo bounds invalid at '+reviewWidth+': '+JSON.stringify(bylines));

    }
    await page.setViewportSize({ width: 390, height: 844 });
    } finally {
      if(!previousReduced)await page.emulateMedia({reducedMotion:'no-preference'});
    }
  }
}
async function assertPuppyHasNoFloatingAria(page) {
  if(await page.locator('[data-home-public-aria], [data-aria-guide], [data-aria-chat-trigger], [data-public-aria-launcher], [data-aria-chat]').count())
    throw new Error('Neither Puppy locale may mount the floating Aria or its chat dialog: '+page.url());
}

async function assertSidebarHeadingType(page) {
  const sidebar = page.locator('[data-home-sidebar]');
  if(!await sidebar.isVisible())return;
  const styles=await sidebar.locator(':is(.chv-sidebar-group,.chv-sidebar-branch,.chv-sidebar-mini)').evaluateAll(rows=>rows.map(el=>{
    const css=getComputedStyle(el);
    return [css.fontFamily,css.fontWeight,css.fontSize,css.lineHeight];
  }));
  if(styles.length<2||new Set(styles.map(row=>JSON.stringify(row))).size!==1||
    !styles[0][0].includes('Poppins')||styles[0][1]!=='800'||styles[0][2]!=='17px')
    throw new Error('Sidebar headings must use the same local display face on every route '+page.url()+' '+JSON.stringify(styles));
  if(await sidebar.locator('[data-subpage-main-topics]').count()){
    const en=new URL(page.url()).pathname.startsWith('/en/'),home=en?'/en/dog-daycare-kosice/':'/',hub='/v-com-je-chvostikovo-ine/';
    const expected=en?[[home+'#en-what-is-daycare',home+'#en-first-visit'],['en-benefits','en-review-archive','about','care','en-introductory-visit','en-regular-benefits','en-day-at-daycare'].map(id=>'/en/what-makes-chvostikovo-different/#'+id),[home+'#pricing',home+'#requirements','/en/daycare-facilities/',home+'#faq']]:[['/#co-je-psia-skolka','/#ako-prihlasit-psika'],['nas-pristup','recenzie','o-nas','starostlivost','priebeh-uvodnej-navstevy','vyhody-skolky','den-v-psej-skolke'].map(id=>hub+'#'+id),['/#cennik','/#podmienky','/priestory-skolky/','/#faq']];
    const actual=await sidebar.evaluate(nav=>{const logo=nav.querySelector('.chv-sidebar-logo'),cta=nav.querySelector('[data-sidebar-visit]');return {groups:['[data-subpage-main-topics]','[data-subpage-main-about]','[data-sidebar-top-level]'].map(sel=>[...nav.querySelectorAll(sel+' a[href]')].map(a=>a.getAttribute('href'))),logo:logo.getAttribute('href'),brand:nav.firstElementChild===logo&&cta.nextElementSibling===nav.querySelector('.chv-sidebar-footer'),contact:nav.querySelectorAll('[data-sidebar-top-level] [data-sidebar-contact][aria-haspopup="dialog"]').length===1};});
    if(JSON.stringify(actual.groups)!==JSON.stringify(expected)||actual.logo!==home||!actual.brand||!actual.contact)throw Error('Subpage shared direct topics, top-level links and logo ordering '+JSON.stringify(actual));
  }
}

async function assertPlainCarouselArrows(page,selector) {
  const actual=await page.locator(selector).evaluateAll(nodes=>nodes.filter(el=>getComputedStyle(el).display!=='none').map(el=>{
    const s=getComputedStyle(el),r=el.getBoundingClientRect();return {width:r.width,height:r.height,background:s.backgroundColor,backgroundImage:s.backgroundImage,border:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],shadow:s.boxShadow,icon:!!el.querySelector('svg'),name:el.getAttribute('aria-label')};
  }));
  if(actual.some(x=>x.width<44||x.height<44||x.background!=='rgba(0, 0, 0, 0)'||x.backgroundImage!=='none'||x.border.some(b=>b!=='0px')||(x.shadow!=='none'&&!/^(?:(?:inset )?rgba\(0,\s*0,\s*0,\s*0\) 0px 0px 0px 0px(?:, )?)+$/.test(x.shadow))||!x.icon||!x.name))throw Error('Plain carousel arrow target and decoration '+selector+': '+JSON.stringify(actual));
}
async function assertReviewSummary(page,url) {
  const route=url.pathname.replace(/\/$/,'')||'/';
  const en=route.startsWith('/en/');
  const home=route==='/en/dog-daycare-kosice'||route==='/';
  const shortHome=home;
  const hub=route==='/v-com-je-chvostikovo-ine'||route==='/en/what-makes-chvostikovo-different';
  const paid=route==='/psia-skolka-kosice';
  const split=paid;
  const sitting=route==='/strazenie-psov-kosice';
  const expected=split?2:shortHome||hub||sitting?1:0;
  const expectedRatings=home?1:hub&&en?0:expected;
  const provenance=await page.locator('[data-review-verification]').evaluateAll(nodes=>nodes.map(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {text:el.textContent,heading:el.previousElementSibling?.tagName==='H2',fit:r.width>0&&r.left>=0&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1,size:parseFloat(s.fontSize),width:innerWidth,link:!!el.querySelector('a')};}));
  if(provenance.length!==expected||provenance.some(x=>x.text!==(en?'Verified reviews from Google and Facebook':'Overené recenzie z Google a Facebooku')||!x.heading||!x.fit||x.link||x.size!==(x.width>=768?12:10)))throw Error('Public review provenance scope and compact heading '+route+': '+JSON.stringify(provenance));
  if(home&&await page.evaluate(()=>innerWidth>=1024)){
    await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(()=>{const hero=document.querySelector('#top'),review=document.querySelector('[data-home-short-reviews]'),paw=hero?.querySelector('.paw-trail-background');return !!review&&!!paw&&getComputedStyle(review).backgroundColor==='rgba(0, 0, 0, 0)'&&paw.getBoundingClientRect().bottom>=review.getBoundingClientRect().bottom-2;},null,{timeout:3500}).catch(async cause=>{const state=await page.evaluate(()=>{const hero=document.querySelector('#top'),review=document.querySelector('[data-home-short-reviews]'),paw=hero?.querySelector('.paw-trail-background');return {background:review&&getComputedStyle(review).backgroundColor,reviewHeight:review?.getBoundingClientRect().height,reviewBottom:review?.getBoundingClientRect().bottom,pawBottom:paw?.getBoundingClientRect().bottom,measured:hero?.style.getPropertyValue('--home-review-height'),dock:document.querySelector('.mobile-dock')?.getAttribute('data-hydrated')};});throw Error('Desktop review backdrop failed to settle '+route+' '+JSON.stringify(state),{cause});});
  }
  if(home){
    const layout=await page.evaluate(({en})=>{const hero=document.querySelector('#top'),core=hero?.querySelector('[data-home-hero-core]'),paw=core?.querySelector('.paw-trail-background'),reviews=document.querySelector('[data-home-short-reviews]'),visible=(selector)=>[...hero.querySelectorAll(selector)].find(el=>el.getClientRects().length&&el.getBoundingClientRect().height>0),proof=visible('[data-schoolmates-proof]'),rating=visible('[data-hero-review-summary]'),heading=reviews?.querySelector('h2'),panel=hero?.querySelector('#home-hero-interest'),rect=e=>e?.getBoundingClientRect(),p=rect(proof),r=rect(rating),c=rect(core),w=rect(reviews),h=rect(hero),f=rect(panel),mobile=innerWidth<1024,deck=reviews?.querySelector(mobile?'[data-home-reviews-mobile]':'[data-home-reviews-desktop]');return {proof:!!p&&!!r&&p.bottom<=r.top+1&&r.bottom<=h.bottom+1,review:hero.nextElementSibling===reviews&&!hero.querySelector('[data-review-card]')&&reviews.nextElementSibling?.id===(en?'en-what-is-daycare':'co-je-psia-skolka'),firstFold:!mobile||!!paw&&rect(paw).bottom<=c.bottom+1&&w.top>=h.bottom-1,heading:heading?.textContent.trim()===(en?'What our daycare dog owners wrote about us':'Čo o nás napísali majitelia škôlkarov'),backdrop:mobile?getComputedStyle(reviews).backgroundColor==='rgb(255, 255, 255)':getComputedStyle(reviews).backgroundColor==='rgba(0, 0, 0, 0)'&&!!paw&&rect(paw).bottom>=w.bottom-2,partition:deck?.querySelectorAll('[data-review-pair] [data-review-card]').length===(mobile?6:3)&&!reviews.querySelector('[data-review-summary]'),form:!f||!f.height||!mobile||f.top>=c.bottom-1&&f.bottom<=w.top+1,one:hero.querySelectorAll('[data-home-hero-revealed-form] [data-lead-step-form]').length<=1};},{en});
    if(Object.values(layout).some(value=>!value))throw Error('HOME separated hero reviews and form contract '+route+' '+JSON.stringify(layout));
  }
  if(home){const title=await page.evaluate(()=>{const el=[...document.querySelectorAll('#top [data-marketing-hero-title]')].find(x=>x.getBoundingClientRect().height>0);if(!el||innerWidth>=1024)return null;const t=getComputedStyle(el),b=el.getBoundingClientRect();return {width:innerWidth,lines:Math.round(b.height/parseFloat(t.lineHeight)),font:parseFloat(t.fontSize),fits:b.left>=0&&b.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1};});if(title&&(!title.fits||title.width===390&&(Math.abs(title.font-28.08)>.5||!en&&title.lines!==3)))throw Error('HOME approved natural mobile title layout '+JSON.stringify(title));}
  // Read only: no clicks and no mutation of the stateful review carousel.
  const actual=await page.evaluate(({en,home,paid,sitting})=>{
    const summaries=[...document.querySelectorAll('[data-review-summary]')].filter(el=>el.getClientRects().length);
    const expectedText=en?'52 reviews · 5 out of 5 ★ on Google and Facebook':'52 recenzií · 5 z 5 ★ na Google a Facebooku';
    const expectedHeroText=en?'52 reviews rated 5 out of 5 ★ on Google and Facebook':'52 recenzií s hodnotením 5 z 5 ★ na Google a Facebooku';
    const measurements=summaries.map(summary=>{
      const r=summary.getBoundingClientRect(),s=getComputedStyle(summary),star=summary.querySelector('[data-review-summary-star]');
      const hero=summary.hasAttribute('data-hero-review-summary'),starStyle=star&&getComputedStyle(star);
      const spacing=!hero||innerWidth<640||Math.min(parseFloat(starStyle.marginLeft),parseFloat(starStyle.marginRight))>=5;
      const lane=hero?summary.closest('[data-hero-review-lane]')?.getBoundingClientRect():null; const availableViewport=Math.min(document.documentElement.clientWidth,document.body.clientWidth); const reserve=!hero||availableViewport>339||!!lane&&lane.width>=availableViewport-17&&lane.left>=7&&lane.right<=availableViewport-7;
      return {hero,expected:hero?expectedHeroText:expectedText,spacing,reserve,text:summary.textContent.trim(),geometry:{left:r.left,right:r.right,client:summary.clientWidth,scroll:summary.scrollWidth,font:s.fontSize,letterSpacing:s.letterSpacing,fontFamily:s.fontFamily,fontLoaded:document.fonts.check(`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,summary.textContent),lane:lane?.width},single:r.height<=parseFloat(s.lineHeight)+2,within:r.left>=0&&r.right<=innerWidth+1&&summary.scrollWidth<=summary.clientWidth+1,visible:r.height>0,star:star?.textContent==='★'&&star?.getAttribute('aria-hidden')==='true'&&getComputedStyle(star).color==='rgb(245, 179, 1)'&&summary.querySelectorAll('[data-review-summary-star]').length===1};
    });
    let homeGaps=null;
    if(home&&innerWidth<1024){
      const photos=document.querySelector('[data-home-hero-photos]')?.getBoundingClientRect();
      const cta=document.querySelector('[data-home-hero-interest-cta]')?.getBoundingClientRect();
      const proof=[...document.querySelectorAll('#top [data-schoolmates-proof]')].find(el=>el.getBoundingClientRect().height>0)?.getBoundingClientRect();
      if(photos&&cta&&proof)homeGaps={photoCta:cta.top-photos.bottom,ctaProof:proof.top-cta.bottom};
    }
    const ticker=sitting?[...document.querySelectorAll('.info-ticker-track > div')].some(track=>track.textContent.includes(expectedText)):true;
    const paidProof=paid?(()=>{const proof=document.querySelector('[data-lead-hero-proof]'), schools=proof?.querySelector('[data-schoolmates-proof]'),rating=proof?.querySelector('[data-hero-review-summary]'),cta=document.querySelector('[data-paid-hero-form-jump]'),intro=document.querySelector('[data-daycare-intro-in-hero]'),reviews=document.querySelector('[data-paid-hero-reviews] > #recenzie'),heading=reviews?.querySelector('[data-lead-review-heading] h2'); if(!schools||!rating||!cta||!intro||!heading)return false;const a=schools.getBoundingClientRect(),b=rating.getBoundingClientRect(),c=cta.getBoundingClientRect(),d=intro.getBoundingClientRect(),e=heading.getBoundingClientRect();const hero=document.querySelector('[data-paid-intro-hero]'),deck=reviews.parentElement,form=document.querySelector('[data-paid-hero-relocated]'),infoBottom=intro.querySelector('ul').getBoundingClientRect().bottom;
      // Earlier real form interactions intentionally relocate the single Monty surface
      // between hero and reviews. Measure whitespace, not the height of that surface.
      const f=form?.getBoundingClientRect(),surfaceCount=document.querySelectorAll('main [data-lead-step-form], main [data-lead-step-success]').length;
      const placement=form?hero?.nextElementSibling===form&&form.nextElementSibling===deck&&surfaceCount===1&&form.querySelector('[data-lead-step-form], [data-lead-step-success]')&&cta.getAttribute('aria-expanded')==='true'&&f.top>=infoBottom&&e.top>=f.bottom:hero?.nextElementSibling===deck&&surfaceCount===1&&cta.getAttribute('aria-expanded')==='false';
      const gap=e.top-infoBottom-(f?.height||0);
      return !!placement&&b.top>=a.bottom&&c.top>=b.bottom&&d.top>=c.bottom&&e.top>=d.bottom&&gap>=0&&gap<=(innerWidth<640?42:80)&&Math.abs(parseFloat(getComputedStyle(heading).fontSize)-Math.max(26,Math.min(innerWidth*.035,36)))<.5&&Number(getComputedStyle(heading).fontWeight)===700&&heading.textContent.trim()==='Čo o nás napísali majitelia škôlkarov'&&!reviews.querySelector('[data-review-summary]')&&reviews.querySelector('[data-review-stars]')?.textContent.trim()==='★★★★★';})():true;
    return {measurements,homeGaps,paidProof,ticker,width:innerWidth,expectedText};
  },{en,home,paid,sitting});
  if(actual.measurements.length!==expectedRatings||actual.measurements.filter(m=>m.hero).length!==(home||paid?1:0)||actual.measurements.some(m=>m.text!==m.expected||!m.single||!m.within||!m.visible||!m.star||!m.spacing||!m.reserve)||!actual.ticker||!actual.paidProof||
      home&&actual.width<1024&&(!actual.homeGaps||actual.homeGaps.photoCta<14||actual.homeGaps.ctaProof<14))
    throw Error('Public review summary, single line, star and mobile Hero spacing '+route+' '+JSON.stringify(actual));
}
async function assertPublicReviews(page,url) {
  await assertSidebarHeadingType(page);
  await assertReviewSummary(page,url);
  // The compact guide intentionally omits review sections in both locales.
  if (['/psia-skolka-pre-steniatka/','/en/puppy-daycare-kosice/'].includes(url.pathname)) {
    if (await page.locator('#recenzie, #recenzie-dalsie, #reviews, [data-review-card], [data-review-schoolmate]').count())
      throw new Error('Review sections must not return to the compact puppy guide: '+url.pathname);
    await assertPuppyHasNoFloatingAria(page);
    if(!await page.locator('#aria-puppy-check [data-aria-puppy-step]').count())throw new Error('The inline Puppy checker was removed');
    await assertPuppyHeroFlow(page);
    await assertPuppyEditorialContent(page);
    await assertLocalizedMontyForm(page.locator('#puppy-first-visit-form'), 'puppy-first-visit', url.pathname.startsWith('/en/'), true);
    return;
  }
  const redesigned=['/','/en/dog-daycare-kosice/','/v-com-je-chvostikovo-ine/','/en/what-makes-chvostikovo-different/'].includes(url.pathname);
  if(redesigned){
    const hub=url.pathname.includes('v-com-je-')||url.pathname.includes('what-makes-chvostikovo-different'),en=url.pathname.startsWith('/en/');
    const expectedSK=["Danka & Kevin","Daniel & Teo","Dávid & Lara","Zuzana & Paddy","Ľubka & Aron","Richard a Bella","Dominika & Eros","Erik & Gaston","Alena & Becky","Heka & Leraie","Bianka & Monty","Gabriela & Arsi","Martina & Belisha","Dagmar & Merlin","Ján & Max","Zuzana & Bullo","Helena & Colin","Anita & Bora","Alžbeta & Eliška","Martin & Monty"];
    const expectedEN=["Danka & Kevin","Daniel & Teo","Dávid & Lara","Zuzana & Paddy","Ľubka & Aron","Erik & Gaston","Alena & Becky","Heka & Leraie","Bianka & Monty","Martina & Belisha","Dagmar & Merlin","Richard & Bella","Helena & Colin","Alžbeta & Eliška"];
    const catalog=en?expectedEN:expectedSK;
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:900});await assertReviewSummary(page,url);
      const desktop=width>=1024;
      const selector=hub?(en?'#en-review-archive ':'#recenzie ')+(desktop?'[data-hub-reviews-desktop]':'[data-hub-reviews-mobile]'):'[data-home-short-reviews] '+(desktop?'[data-home-reviews-desktop]':'[data-home-reviews-mobile]');
      const track=page.locator(selector+' [data-review-manual]'),dots=page.locator(selector+' [data-review-page]');
      await track.scrollIntoViewIfNeeded();
      const expected=hub?(catalog):catalog.slice(0,desktop?3:6),pageSize=hub&&desktop?9:1,pages=Math.ceil(expected.length/pageSize);
      if(await track.count()!==1||await dots.count()!==pages||Number(await track.getAttribute('data-review-page-size'))!==pageSize)throw Error('Responsive review pagination '+selector+' '+width);
      const names=await track.locator('[data-review-pair] figcaption').allTextContents();
      if(JSON.stringify([...new Set(names.map(x=>x.trim()))])!==JSON.stringify(expected))throw Error('Review archive retains exact original author order '+JSON.stringify(names));
      if(!hub){await page.waitForFunction(selector=>document.querySelector(selector+' [data-review-depth]')?.dataset.reviewLoopReady==='true',selector);if(await track.locator('[data-review-loop-copy][inert][aria-hidden="true"]').count()!==2)throw Error('Decorative 3D loop copies must be inaccessible');}
      else if(await track.locator('[data-review-loop-copy]').count())throw Error('Hub archive must not duplicate decorative cards');
      const current=async index=>{try{await page.waitForFunction(({selector,index,hub})=>{const dot=document.querySelector(selector+' [data-review-page="'+index+'"]');if(dot?.getAttribute('aria-current')!=='true')return false;if(hub)return true;const el=document.querySelector(selector+' [data-review-manual]'),pair=el?.querySelector('[data-review-pair="'+index+'"]');if(!el||!pair||pair.dataset.reviewDepthState!=='center')return false;const a=el.getBoundingClientRect(),b=pair.getBoundingClientRect();return Math.abs((a.left+a.right-b.left-b.right)/2)<3;},{selector,index,hub});}catch(error){throw Error('Review navigation did not settle '+url.pathname+' '+width+' target '+index+' '+JSON.stringify(await track.evaluate(el=>({offset:el.scrollLeft,range:el.scrollWidth-el.clientWidth,slides:[...el.querySelectorAll('[data-review-slide]')].map(p=>({slide:p.dataset.reviewSlide,depth:p.dataset.reviewDepthState,x:p.getBoundingClientRect().x}))}))),{cause:error});}};
      await activateFixtureControl(dots.first());await current(0);
      if(!hub)await page.waitForFunction(selector=>{const el=document.querySelector(selector+' [data-review-manual]'),pair=el.querySelector('[data-review-pair="0"]'),a=el.getBoundingClientRect(),b=pair.getBoundingClientRect();return pair.dataset.reviewDepthState==='center'&&Math.abs((a.left+a.right-b.left-b.right)/2)<3;},selector);
      const geometry=await track.evaluate((el,{hub,desktop})=>{const pages=[...el.querySelectorAll('[data-review-pair]')],root=el.getBoundingClientRect(),a=pages[0].getBoundingClientRect(),b=pages[1].getBoundingClientRect(),cards=[...pages[0].querySelectorAll('figure')],rows=new Set(cards.map(c=>Math.round(c.getBoundingClientRect().top)));return {inside:document.documentElement.scrollWidth<=innerWidth+1,rows:rows.size,cardCount:cards.length,depth:el.getAttribute('data-review-depth')==='true',peek:hub&&desktop?true:root.right-b.left>=4,center:hub||Math.abs((a.left+a.right-root.left-root.right)/2)<3};},{hub,desktop});
      if(!geometry.inside||geometry.rows!==(pageSize===9?3:1)||geometry.cardCount!==pageSize||geometry.depth===hub||!geometry.peek||!geometry.center)throw Error('Approved review geometry '+width+' '+JSON.stringify(geometry));
      const before=await track.evaluate(el=>el.scrollLeft);await page.waitForTimeout(350);if(Math.abs(await track.evaluate(el=>el.scrollLeft)-before)>2)throw Error('Reviews must not autoplay');
      await activateFixtureControl(dots.last());await current(pages-1);await track.focus();await track.press('ArrowLeft');await current(pages-2);await track.press('ArrowRight');await current(pages-1);
      if(!hub){await track.press('ArrowRight');await current(0);await track.press('ArrowLeft');await current(pages-1);}
      const forward=page.locator(selector+' [data-review-step="1"]');if(await forward.count()&&await forward.isVisible()!==(width>=768))throw Error('Review arrow desktop-only visibility');await assertPlainCarouselArrows(page,selector+' [data-review-step]');
      await activateFixtureControl(dots.first());await current(0);
      if(!hub&&width===390){const wasReduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(selector=>{const t=document.querySelector(selector+' [data-review-depth]');const a=t.querySelector('[data-review-depth-state="center"]'),b=t.querySelector('[data-review-depth-state="next"]');return getComputedStyle(a).filter==='none'&&getComputedStyle(b).filter==='blur(2px)'&&getComputedStyle(b).transform.startsWith('matrix(');},selector);await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(selector=>[...document.querySelectorAll(selector+' [data-review-pair]')].every(p=>getComputedStyle(p).transform==='none'&&getComputedStyle(p).transitionDuration==='0s'),selector);if(!wasReduced)await page.emulateMedia({reducedMotion:'no-preference'});}
      if(en&&hub){const archive=page.locator('#en-review-archive [data-review-manual]:visible'),actual=await archive.locator('[data-review-pair] figcaption').allTextContents();if(JSON.stringify([...new Set(actual)])!==JSON.stringify(catalog))throw Error('Localized complete review archive lost original author order');}
    }
  }
  // APP-01 / HERO-MOBILE-01: stateful carousel navigation and viewport
  // changes must run after the existing Hero, modal and form interactions.
  // The page is still the actual hydrated route; do not mock the carousel.
  if (url.pathname==='/psia-skolka-kosice/') {
    await page.waitForFunction(()=>document.body.style.position!=='fixed'&&document.documentElement.style.overflow!=='hidden');
    const reviewSelector = url.pathname === '/en/dog-daycare-kosice/' ? '#reviews' : '#recenzie';
    const splitReviews=['/', '/psia-skolka-kosice/', '/en/dog-daycare-kosice/'].includes(url.pathname);
    const englishReviews=url.pathname==='/en/dog-daycare-kosice/';
    if(url.pathname==='/v-com-je-chvostikovo-ine/'){const names=(await page.locator('#recenzie [data-review-pair] figcaption').allTextContents()).map(name=>name.trim());const expected=["Danka & Kevin","Daniel & Teo","Dávid & Lara","Zuzana & Paddy","Ľubka & Aron","Richard a Bella","Dominika & Eros","Erik & Gaston","Alena & Becky","Heka & Leraie","Bianka & Monty","Gabriela & Arsi","Martina & Belisha","Dagmar & Merlin","Ján & Max","Zuzana & Bullo","Helena & Colin","Anita & Bora","Alžbeta & Eliška","Martin & Monty"];if(JSON.stringify(names)!==JSON.stringify(expected)||await page.locator('#recenzie [data-review-page]').count()!==10)throw Error('Relocated complete review order/pagination '+JSON.stringify(names));}
    const lowerSelector=englishReviews?'#more-reviews':'#recenzie-dalsie';
    const depthLower=url.pathname==='/';
    if(splitReviews){
      const upper=page.locator(reviewSelector),lower=page.locator(lowerSelector);
      if(await upper.count()!==1||await lower.count()!==1)throw new Error('Exactly two unique review sections required');
      const upperNames=await upper.locator('[data-review-pair] figure figcaption').allTextContents();
      const lowerNames=await lower.locator('[data-review-pair] figure figcaption').allTextContents();
      const allNames=[...upperNames,...lowerNames].map(x=>x.trim());
      if(upperNames.length!==(englishReviews?10:12)||lowerNames.length!==(englishReviews?4:8)||new Set(allNames).size!==allNames.length)
        throw new Error('Review partition must contain all distinct original authors '+JSON.stringify({upper:upperNames,lower:lowerNames}));
      const expectedReviewOrder = englishReviews
        ? ["Ľubka & Aron","Erik & Gaston","Alena & Becky","Heka & Leraie","Bianka & Monty","Martina & Belisha","Dagmar & Merlin","Richard & Bella","Helena & Colin","Alžbeta & Eliška"]
        : ["Ľubka & Aron","Richard a Bella","Dominika & Eros","Erik & Gaston","Alena & Becky","Heka & Leraie","Bianka & Monty","Gabriela & Arsi","Martina & Belisha","Dagmar & Merlin","Ján & Max","Zuzana & Bullo","Helena & Colin","Anita & Bora","Alžbeta & Eliška","Martin & Monty"];
      expectedReviewOrder.unshift("Danka & Kevin","Daniel & Teo","Dávid & Lara","Zuzana & Paddy");
      if(JSON.stringify(allNames)!==JSON.stringify(expectedReviewOrder))throw new Error('Review identity order mismatch '+JSON.stringify(allNames));
      const order=await lower.evaluate((el,route)=>{
        const isLead=route==='/psia-skolka-kosice/';
        const pricing=document.getElementById(isLead?'lead-pricing':el.id==='more-reviews'?'pricing':'cennik');
        if(pricing?.nextElementSibling!==el)return false;
        if(!isLead)return !!el.nextElementSibling?.matches('section');
        let next=el.nextElementSibling;
        const relocated=document.querySelector('[data-paid-hero-relocated]');
        if(relocated){
          if(document.querySelector('[data-paid-intro-hero]')?.nextElementSibling!==relocated||!relocated.nextElementSibling?.matches('[data-paid-hero-reviews]'))return false;
          const relocatedSelectors=['#lead-first-visit[data-paid-enrollment]','#aria-caretakers','#lead-benefits','#lead-knowledge','#aria-mosaic','#lead-faq'];
          return relocatedSelectors.every(selector=>{const cursor=next;if(!cursor?.matches(selector))return false;next=cursor.nextElementSibling;return true;});
        }
        return ['#lead-first-visit[data-paid-enrollment]','#lead-friendship-form[data-paid-single-visit]','#aria-caretakers','#lead-benefits','#lead-knowledge','#aria-mosaic','#lead-faq'].every(selector=>{
          if(!next?.matches(selector))return false;
          next=next.nextElementSibling;
          return true;
        });
      },url.pathname);
      if(!order)throw new Error('Second reviews must follow pricing and the live LEAD must retain its approved consecutive section order');
      if(await upper.locator('[data-review-page]').count()!==(englishReviews?5:6)||await lower.locator('[data-review-page]').count()!==(englishReviews?4:8))throw new Error('Incorrect review pagination count');
    }
    for (const reviewWidth of [320, 390, 1280]) {
      await page.setViewportSize({ width: reviewWidth, height: 900 });
      await page.waitForFunction(width => innerWidth===width && matchMedia('(min-width: 1024px)').matches===(width>=1024),reviewWidth);
      await assertReviewSummary(page,url);

      if(url.pathname==='/psia-skolka-kosice/') {
        await page.waitForFunction(w=>innerWidth===w&&!!document.querySelector('.lead-brand-live [data-paid-hero-reviews] > #recenzie'),reviewWidth);
      }
      // Reset actual native tracks before measuring initial peek; earlier
      // vertical scroll tests may have moved their horizontal position. WebKit
      // may suppress smooth scrolling while the review track is off-screen.
      // Bring the real controls into view and keep pointer hit testing.
      const requestedStart=page.locator(reviewSelector+' [data-review-page="0"]');
      await activateFixtureControl(requestedStart);
      const centeredOn=(index,selector=reviewSelector)=>page.waitForFunction(({selector,index})=>{
        const track=document.querySelector(selector+' [data-review-manual]'), pair=track.querySelector('[data-review-pair="'+index+'"]');
        if(!track.hasAttribute('data-review-depth')) return index===0&&track.scrollLeft<2;
        const a=track.getBoundingClientRect(), b=pair.getBoundingClientRect();
        return pair.dataset.reviewDepthState==='center'&&Math.abs((a.left+a.right-b.left-b.right)/2)<3;
      },{selector,index});
      await centeredOn(0);
      if(splitReviews){
        if(depthLower){
          await activateFixtureControl(page.locator(lowerSelector+' [data-review-page="0"]'));
          await centeredOn(0,lowerSelector);
        }else{
          await page.locator(lowerSelector+' [data-review-manual]').evaluate(el=>{el.scrollLeft=0;});
          await page.waitForFunction(selector=>document.querySelector(selector+' [data-review-manual]').scrollLeft<2,lowerSelector);
        }
      }
      if(url.pathname!=='/test-aria/'){
        const track=page.locator(reviewSelector+' [data-review-manual]');
        if(await track.count()!==1)throw new Error('Manual review carousel missing');
        const layout=await track.evaluate(el=>{
          const pairs=[...el.querySelectorAll('[data-review-pair]')];
          const first=pairs[0], second=pairs[1], cards=[...first.querySelectorAll('figure')];
          const [a,b]=cards.map(x=>x.getBoundingClientRect()), root=el.getBoundingClientRect(), next=second.getBoundingClientRect();
          const left=el.querySelector('[data-review-loop-copy]');
          return {pairs:pairs.length,cardCount:el.querySelectorAll('[data-review-pair] figure').length,stacked:cards.length===2&&b.top>=a.bottom&&Math.abs(a.left-b.left)<2,
            centered:Math.abs((a.left+a.right-root.left-root.right)/2)<2,
            leftPeek:left?left.getBoundingClientRect().right-root.left:0,
            rightPeek:root.right-next.left,current:first.dataset.reviewDepthState,
            inert:second.inert&&!first.inert,decorative:left?.getAttribute('aria-hidden')==='true'&&left.inert&&el.querySelectorAll('[data-review-loop-copy][inert]').length===2,
            depth:el.dataset.reviewDepth==='true',scroll:el.scrollLeft};
        });
        if(!layout.depth||!layout.stacked||!layout.centered||layout.current!=='center'||!layout.inert||!layout.decorative||
          layout.pairs<2||Math.min(layout.leftPeek,layout.rightPeek)<4||Math.max(layout.leftPeek,layout.rightPeek)>(reviewWidth<640?46:230)||
          layout.cardCount!==await track.locator('[data-review-pair] figcaption').count())throw new Error('Public 3D review pair geometry '+JSON.stringify(layout));
        await page.waitForTimeout(350);
        if(Math.abs(await track.evaluate(el=>el.scrollLeft)-layout.scroll)>2)throw new Error('Reviews must not autoplay');
        const dots=page.locator(reviewSelector+' [data-review-page]');
        const lastIndex=await dots.count()-1;
        await activateFixtureControl(dots.last());
        await centeredOn(lastIndex);
        const forward=page.locator(reviewSelector+' [data-review-step="1"]'),back=page.locator(reviewSelector+' [data-review-step="-1"]');
        if(await forward.isVisible()!==(reviewWidth>=768)||await back.isVisible()!==(reviewWidth>=768))throw Error('Review arrow desktop-only visibility');
        await assertPlainCarouselArrows(page,reviewSelector+' [data-review-step]');
        if(reviewWidth>=768)await activateFixtureControl(forward);else{await track.focus();await track.press('ArrowRight');}
        await centeredOn(0);
        if(reviewWidth>=768)await activateFixtureControl(back);else{await track.focus();await track.press('ArrowLeft');}
        await centeredOn(lastIndex);
        await activateFixtureControl(dots.first());
        await centeredOn(0);
        const reducedBefore=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
        if(reviewWidth===390){
          await page.emulateMedia({reducedMotion:'no-preference'});
          await page.waitForFunction(selector=>{
            const track=document.querySelector(selector+' [data-review-depth]');
            const front=track.querySelector('[data-review-depth-state="center"]');
            const side=track.querySelector('[data-review-depth-state="next"]');
            return getComputedStyle(front).filter==='none'&&getComputedStyle(side).filter==='blur(2px)'&&getComputedStyle(side).transform.startsWith('matrix(');
          },reviewSelector);
          await track.focus();
          await track.press('ArrowRight');
          await page.waitForFunction(selector=>document.querySelector(selector+' [data-review-page="1"]').getAttribute('aria-current')==='true',reviewSelector);
          await track.focus();await track.press('ArrowLeft');
          await centeredOn(0);
        }
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(selector=>{
          const track=document.querySelector(selector+' [data-review-depth]');
          return track.querySelector('[data-review-depth-state="center"]')?.dataset.reviewPair==='0'&&
            [...track.querySelectorAll('[data-review-pair]')].every(pair=>getComputedStyle(pair).transform==='none'&&getComputedStyle(pair).transitionDuration==='0s');
        },reviewSelector);
        await page.waitForFunction(()=>[...document.querySelectorAll('[data-review-schoolmate-copy]')].every(copy=>{
          const svg=copy.querySelector('[data-review-speech-outline]');
          return svg&&Math.abs(svg.viewBox.baseVal.width-copy.clientWidth)<=1&&Math.abs(svg.viewBox.baseVal.height-copy.clientHeight)<=1;
        }));
        const portraitGeometry=await page.locator('[data-review-schoolmate]').evaluateAll(notes=>notes.map(note=>{
          const card=note.closest('[data-review-card]').getBoundingClientRect(),r=note.getBoundingClientRect(),img=note.querySelector('img').getBoundingClientRect(),copy=note.querySelector('[data-review-schoolmate-copy]');
          const p=copy.getBoundingClientRect();
          const svg=copy.querySelector('[data-review-speech-outline]'),path=svg?.querySelector('path'),bounds=path?.getBoundingClientRect();
          const joined=!!bounds&&svg.querySelectorAll('path').length===1&&path.getAttribute('d').trim().endsWith('Z')&&getComputedStyle(svg).overflow==='visible'&&getComputedStyle(path).fill!=='none'&&bounds.left>=img.right-1&&bounds.left<=img.right+3&&bounds.right>=p.right-2&&Math.abs(bounds.top-p.top)<=2&&Math.abs(bounds.bottom-p.bottom)<=2;
          const textBox=copy.querySelector('span').getBoundingClientRect(), inset=p.width-textBox.width;
          return {dog:note.dataset.reviewSchoolmate,joined,inset,box:[r.left,r.right,r.bottom,card.left,card.right,card.bottom],imgWidth:img.width,imgHeight:img.height,copyWidth:copy.clientWidth,copyScroll:copy.scrollWidth,ok:joined&&(innerWidth<1024||inset<=26)&&img.width>=40&&Math.abs(img.width-img.height)<1&&r.left>=card.left-1&&r.right<=card.right+1&&r.bottom<=card.bottom+1&&p.left>=img.right&&p.right<=r.right+1&&copy.scrollWidth<=copy.clientWidth+1};
        }));
        if(portraitGeometry.some(x=>!x.ok))throw new Error('Review portrait geometry '+reviewWidth+' '+JSON.stringify(portraitGeometry));
        if(!reducedBefore)await page.emulateMedia({reducedMotion:'no-preference'});
        if(splitReviews){
          const lower=page.locator(lowerSelector+' [data-review-manual]');
          if(await lower.count()!==1)throw new Error('Manual lower review carousel missing');
          const row=await lower.evaluate(el=>{
            const pages=[...el.querySelectorAll('[data-review-pair]')],a=pages[0].getBoundingClientRect(),b=pages[1].getBoundingClientRect(),root=el.getBoundingClientRect();
            return {single:pages.every(p=>p.querySelectorAll('figure').length===1),horizontal:Math.abs(pages[0].offsetTop-pages[1].offsetTop)<2&&pages[1].offsetLeft>=pages[0].offsetLeft+pages[0].offsetWidth,peek:(root.right-b.left)/root.width,scroll:el.scrollLeft,pageSize:el.dataset.reviewPageSize};
          });
          if(!row.single||!row.horizontal||row.pageSize!=='1'||(depthLower?row.peek<=0:row.peek<0.05||row.peek>0.20))throw new Error('Lower review cards must be individual and horizontally adjacent '+JSON.stringify(row));
          await page.waitForTimeout(350);
          if(Math.abs(await lower.evaluate(el=>el.scrollLeft)-row.scroll)>2)throw new Error('Lower reviews must not autoplay');
          if(depthLower){
            const placement=await lower.evaluate(el=>{
              const a=el.getBoundingClientRect(),before=[...el.querySelectorAll('[data-review-loop-copy][inert][aria-hidden="true"]')];
              return el.hasAttribute('data-review-depth')&&before.length===2&&before[0].getBoundingClientRect().right>a.left+5;
            });
            if(!placement)throw Error('SK HOME lower 3D carousel must show both adjacent sides and keep copies inert');
            const dots=page.locator(lowerSelector+' [data-review-page]');
            const last=await dots.count()-1;
            await activateFixtureControl(dots.last()); await centeredOn(last,lowerSelector);
            const forward=page.locator(lowerSelector+' [data-review-step="1"]'),back=page.locator(lowerSelector+' [data-review-step="-1"]');
            if(await forward.isVisible()!==(reviewWidth>=768)||await back.isVisible()!==(reviewWidth>=768))throw Error('Lower review arrow desktop-only visibility');
            await assertPlainCarouselArrows(page,lowerSelector+' [data-review-step]');
            if(reviewWidth>=768)await activateFixtureControl(forward);else{await lower.focus();await lower.press('ArrowRight');} await centeredOn(0,lowerSelector);
            if(reviewWidth>=768)await activateFixtureControl(back);else{await lower.focus();await lower.press('ArrowLeft');} await centeredOn(last,lowerSelector);
            await activateFixtureControl(dots.first()); await centeredOn(0,lowerSelector);
            if(reviewWidth===390){
              await page.emulateMedia({reducedMotion:'no-preference'});
              await page.waitForFunction(selector=>getComputedStyle(document.querySelector(selector+' [data-review-depth-state="next"]')).filter==='blur(2px)',lowerSelector);
              await lower.focus(); await lower.press('ArrowRight'); await centeredOn(1,lowerSelector);
              await page.emulateMedia({reducedMotion:'reduce'}); await activateFixtureControl(dots.first()); await centeredOn(0,lowerSelector);
              if(await lower.evaluate(el=>[...el.querySelectorAll('[data-review-pair]')].some(card=>getComputedStyle(card).transitionDuration!=='0s')))throw Error('Reduced motion disables lower card transitions');
              if(!reducedBefore)await page.emulateMedia({reducedMotion:'no-preference'});
            }
          }else{
            await lower.evaluate(el=>{el.scrollLeft=el.scrollWidth-el.clientWidth});
            await page.waitForFunction(selector=>document.querySelector(selector+' [data-review-page]:last-child')?.getAttribute('aria-current')==='true',lowerSelector);
            await activateFixtureControl(page.locator(lowerSelector+' [data-review-page]').first());
            await page.waitForFunction(selector=>document.querySelector(selector+' [data-review-manual]').scrollLeft<2,lowerSelector);
          }
        }
      }
    }
  }
  // Check original-review identity and localized copy after all prior interactions.
  // Decode each unique local asset off-DOM: no lazy-loading scroll side effects.
  if (url.pathname === '/test-aria/') {
    if (await page.locator('[data-review-schoolmate], [data-review-schoolmate-copy]').count())
      throw new Error('Review portraits/notes must not leak into Test Aria');
    const testNames=(await page.locator('#recenzie figure figcaption').allTextContents()).map(author=>author.trim());
    if (testNames[0] !== 'Heka & Leraie' || testNames.some(author=>['Danka & Kevin','Daniel & Teo','Dávid & Lara','Zuzana & Paddy'].includes(author))) throw new Error('Test Aria original review order changed');
  }
  if (['/v-com-je-chvostikovo-ine/', '/psia-skolka-kosice/', '/en/dog-daycare-kosice/', '/en/what-makes-chvostikovo-different/', '/strazenie-psov-kosice/'].includes(url.pathname)) {
    const reviewNotes=await page.locator('[data-review-card]:not([data-review-loop-copy] *)').evaluateAll(cards=>cards.map(card=>{
      const note=card.querySelector('[data-review-schoolmate]'),img=note?.querySelector('img');
      return {author:card.querySelector('figcaption')?.textContent.trim(),dog:note?.dataset.reviewSchoolmate??null,alt:img?.alt??null,src:img?.src??null,copy:note?.querySelector('[data-review-schoolmate-copy]')?.textContent.trim()??null,count:card.querySelectorAll('[data-review-schoolmate]').length};
    }));
    const expectedNotes={"Erik & Gaston":["Gaston","dad","rád"],"Heka & Leraie":["Leraie","mum","rád"],"Bianka & Monty":["Monty","mum","rád"],"Ľubka & Aron":["Aron","mum","rád"],"Martina & Belisha":["Belisha","mum","rada"],"Richard a Bella":["Bella","dad","rada"],"Richard & Bella":["Bella","dad","rada"],"Anita & Bora":["Bora","mum","rada"]};
    const en=url.pathname.startsWith('/en/');
    const receivesNewPair=url.pathname!=='/strazenie-psov-kosice/';
    if(receivesNewPair){
      Object.assign(expectedNotes,{"Danka & Kevin":["Kevin","mum","rád"],"Daniel & Teo":["Teo","dad","rád"],"Dávid & Lara":["Lara","dad",null],"Zuzana & Paddy":["Paddy","mum",null],"Alena & Becky":["Becky","mum","rada"]});
      if(!en)Object.assign(expectedNotes,{"Dominika & Eros":["Eros","mum","rád"],"Gabriela & Arsi":["Arsi","mum",null]});
    }
    const pairAuthors=['Danka & Kevin','Daniel & Teo','Dávid & Lara','Zuzana & Paddy'];
    if(pairAuthors.some(author=>redesigned?!reviewNotes.some(note=>note.author===author):reviewNotes.filter(note=>note.author===author).length!==(receivesNewPair?1:0)))
      throw new Error('Submitted review placement must stay exclusive to HOME SK/EN and the paid lead route');
    const enHome=url.pathname==='/en/dog-daycare-kosice/';
    const expectedNewAuthors=enHome?["Ľubka & Aron"]:en?["Ľubka & Aron","Martina & Belisha","Richard & Bella"]:["Ľubka & Aron","Martina & Belisha","Richard a Bella","Anita & Bora"];
    if(!expectedNewAuthors.every(author=>reviewNotes.some(note=>note.author===author)))throw new Error('Public original reviews missing from '+url.pathname);
    for(const note of reviewNotes){
      const match=expectedNotes[note.author];
      const expectedCopy=match?(en?'My '+match[1]+' wrote this about the daycare I love visiting.':'Toto napísal'+(match[1]==='dad'?' môj oco':'a moja mamča')+' o škôlke'+(match[2]?', ktorú veľmi '+match[2]+' navštevujem.':', kam chodím.')):null;
      if(note.count!==(match?1:0)||note.dog!==(match?match[0]:null)||note.copy!==expectedCopy||(match&&(!note.src||note.alt!==match[0]||!new URL(note.src).pathname.includes('/review-'+match[0].toLowerCase()+'-'))))throw new Error('Review portrait identity/copy mismatch '+JSON.stringify(note));
    }
    if (reviewNotes.filter(note=>note.src).length === 0) throw new Error('Public review portraits are missing');
    if(url.pathname==='/psia-skolka-kosice/'){
      const portraitSlots=await page.locator('#recenzie [data-review-pair]').evaluateAll((pairs,count)=>pairs.slice(0,count).map(pair=>[...pair.querySelectorAll('figure')].map(card=>Boolean(card.querySelector('[data-review-schoolmate]')))),6);
      const expectedSlots=Array.from({length:6},()=>[true,true]);
      if(JSON.stringify(portraitSlots)!==JSON.stringify(expectedSlots))throw new Error('Public SK review photo distribution changed '+url.pathname+' '+JSON.stringify(portraitSlots));
    }
    const approvedPortraits = {
      Becky: '920d8ce3a19dcff9943bae7185e898e77377e5891deca5b15c94e078eae5f252',
      Eros: '24508ebe46064767aed5890815c7cfb5bdc61e64ecd875078aa5974a21e4b1d9',
      Arsi: '900d2eed96ec12b1fb2373c0ceef73f2f4f871ab66da8481d53dceda2c1a5355',
      Lara: '0278618f3a1f4328ea9b15c6c70a7704af1f05602164cadb3014f15a41300904',
      Paddy: '391a4c531a30892d4e6238586a6b45d6c3bbea238093764fffac2efa1f542407',
    };
    for(const [dog,digest] of Object.entries(approvedPortraits)){
      const notes=reviewNotes.filter(n=>n.dog===dog);
      const expected=receivesNewPair&&(enHome?['Lara','Paddy'].includes(dog):['Becky','Lara','Paddy'].includes(dog)||!en)?1:0;
      if(redesigned?Boolean(notes.length)!==Boolean(expected):notes.length!==expected)throw new Error('Review photo route isolation: '+dog);
      if(expected){
        const asset=new URL(notes[0].src);
        if(asset.origin!==url.origin)throw new Error('Review photo must remain local: '+dog);
        const bytes=await page.request.get(asset.href);
        if(!bytes.ok()||createHash('sha256').update(await bytes.body()).digest('hex')!==digest)
          throw new Error('Exact reviewed photograph mismatch: '+dog);
      }
    }
    const assetUrls=[...new Set(reviewNotes.map(n=>n.src).filter(Boolean))];
    const sizes=await page.evaluate(async urls=>Promise.all(urls.map(async src=>{const img=new Image();img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight];})),assetUrls);
    if(sizes.some(([w,h])=>w!==256||h!==256))throw new Error('Review portrait assets must decode to 256px square '+JSON.stringify(sizes));
  }
}
// The puppy route keeps a single entry heading, eligibility checks and Monty before its compact subpage content.
async function assertPuppyHeroFlow(page) {
  await assertPuppyHasNoFloatingAria(page);
  const shape=await page.locator('[data-puppy-hero]').evaluate(root=>{
    const title=root.querySelector('h1'),list=root.querySelector('[data-puppy-hero-conditions]');
    const admission=root.querySelector('[data-puppy-hero-admission]');
    const check=root.querySelector('#aria-puppy-check [data-puppy-checker-callout="monty"]');
    const rect=node=>node.getBoundingClientRect(),fits=node=>rect(node).left>=-1&&rect(node).right<=innerWidth+1&&node.scrollWidth<=node.clientWidth+2;
    const steps=[...list.querySelectorAll('li')],en=document.documentElement.lang==='en';
    const ambient=root.querySelector(':scope > div[aria-hidden="true"]');
    const paws=[...ambient?.querySelectorAll('svg')||[]];
    const question=check.querySelector('h2'), bubble=rect(question.parentElement);
    const range=document.createRange();range.selectNodeContents(question);
    return {
      copy:title.textContent.replace(/\s+/gu,' ').trim()===(en?'When can my puppy start daycare?':'Odkedy môže šteniatko chodiť do psej škôlky?')&&
        steps.map(el=>el.textContent.trim()).join('|')===(en?'From around 4 months|Fully vaccinated':'Približne od 4 mesiacov|Kompletné očkovanie')&&
        !admission,
      legibility:steps.every(x=>parseFloat(getComputedStyle(x).fontSize)>=(innerWidth>=640?18:16)&&Number(getComputedStyle(x).fontWeight)>=700),
      ambient:ambient?.getAttribute('aria-hidden')==='true'&&getComputedStyle(ambient).pointerEvents==='none'&&paws.length===7&&paws.every(p=>p.querySelectorAll('ellipse').length===4&&p.querySelectorAll('path').length===1&&getComputedStyle(p).fill==='none'),
      ordered:rect(title).bottom<=rect(list).top&&rect(list).bottom<=rect(check).top&&root.nextElementSibling?.id==='puppy-perspective',
      photos:!root.querySelector('[data-puppy-hero-photo],[data-puppy-hero-photos]')&&steps.length===2&&steps.every(x=>{
        const marks=x.querySelectorAll(':scope > .daycare-check[aria-hidden="true"]');
        if(marks.length!==1||!marks[0].querySelector('svg'))return false;
        const style=getComputedStyle(marks[0]),bounds=rect(marks[0]);
        return style.borderRadius==='50%'&&style.backgroundColor==='rgb(255, 234, 217)'&&
          style.color==='rgb(167, 65, 8)'&&bounds.width>=15&&Math.abs(bounds.width-bounds.height)<1;
      }),
      fits:[title,list,check].every(fits)&&[...range.getClientRects()].filter(r=>r.width>0).every(r=>r.left>=bubble.left+3&&r.right<=bubble.right-3),
      noDuplicates:!root.querySelector('.hero-cta-primary,.hero-cta-secondary,[data-lead-step-form],[data-puppy-hero-actions],[data-aria-service-badge]')&&document.querySelectorAll('#aria-puppy-check').length===1,
    };
  });
  if(Object.values(shape).some(v=>!v))throw Error('Puppy Hero order/fit on '+(await page.viewportSize()).width+': '+JSON.stringify(shape));
}

async function assertPuppyEditorialContent(page) {
  const shape=await page.evaluate(()=>{
    const en=document.documentElement.lang==='en',benefits=document.querySelector('#puppy-benefits'),note=document.querySelector('#puppy-perspective [data-puppy-benefits-note]'),quote=note?.querySelector('[data-puppy-perspective-quote]'),story=quote?.querySelector('blockquote'),caption=quote?.querySelector('figcaption'),falco=note?.querySelector('img'),bounds=falco?.getBoundingClientRect();
    const heads=[...benefits?.querySelectorAll('h2')||[]],titles=[...benefits?.querySelectorAll('article h3')||[]],paragraphs=[...story?.querySelectorAll('p')||[]];
    return {heading:heads.length===1&&heads[0].textContent.trim()===(en?'Why daycare can help your puppy':'Prečo šteniatku prospieva škôlka')&&titles.length===3&&titles.every(h=>h.textContent.trim().length>0)&&!benefits.querySelector('h2 + h2')&&benefits.textContent.includes(en?'Your puppy can start discovering the world before their first daycare visit, at their own pace and in a safe environment.':'So svetom sa môže šteniatko zoznamovať už pred prvou návštevou škôlky, vlastným tempom a v bezpečnom prostredí.'),
      note:!!note&&getComputedStyle(note).backgroundColor==='rgb(255, 231, 189)'&&Number(getComputedStyle(note.querySelector('h2')).fontWeight)>=700,
      story:paragraphs.length===2&&paragraphs.every(x=>!!x.querySelector('strong'))&&(en?paragraphs[0].textContent.includes('We introduced them gradually')&&paragraphs[1].textContent.includes('one visit a week')&&paragraphs[1].textContent.includes('two or three days apart'):paragraphs[0].textContent.includes('Od prvého dňa sme ich zoznamovali postupne')&&paragraphs[1].textContent.includes('jednu návštevu týždenne')&&paragraphs[1].textContent.includes('dvoj- až trojdňovým odstupom')),
      caption:caption?.textContent===(en?'Adriana and Marek':'Adriana a Marek')&&Number(getComputedStyle(caption).fontWeight)>=700,
      portrait:falco?.alt===(en?'Falco as a puppy':'Falco ako šteniatko')&&falco.offsetWidth>0&&bounds.width/falco.offsetWidth>=.88&&bounds.width/falco.offsetWidth<=.92&&bounds.left>=0&&bounds.right<=innerWidth+1};
  });
  if(Object.values(shape).some(v=>!v))throw Error('Puppy localized single heading, retained quote/attribution and scaled portrait: '+JSON.stringify(shape));
}

async function assertPawTrailFirstPaint(browser,engine) {
  const origin=new URL(base).origin;
  const routes=[['/',390,'no-preference'],['/en/dog-daycare-kosice/',1280,'no-preference'],['/psia-skolka-kosice/',390,'no-preference'],['/strazenie-psov-kosice/',390,'no-preference'],['/test-aria/',390,'no-preference'],['/',320,'reduce']];
  for(const [route,width,reducedMotion] of routes){
    const context=await browser.newContext({viewport:{width,height:844},isMobile:width<640,hasTouch:width<640,reducedMotion});
    let resume;
    const scriptGate=new Promise(resolve=>{resume=resolve;});
    try{
      await context.route('**/*',async request=>{
        const req=request.request();
        if(new URL(req.url()).origin!==origin||!['GET','HEAD'].includes(req.method()))return request.abort();
        if(req.resourceType()==='script')await scriptGate;
        return request.continue();
      });
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const scriptFailures=[];page.on('requestfailed',req=>{if(req.resourceType()==='script'&&new URL(req.url()).origin===origin)scriptFailures.push({path:new URL(req.url()).pathname,error:req.failure()?.errorText});});page.on('response',res=>{if(res.request().resourceType()==='script'&&new URL(res.url()).origin===origin&&res.status()>=400)scriptFailures.push({path:new URL(res.url()).pathname,status:res.status()});});
      const response=await page.goto(new URL(route,base).href,{waitUntil:'commit'});
      if(response?.status()!==200)throw Error('Paw trail first-paint fixture failed to load');
      const root=page.locator('.paw-trail-background').first();
      await root.waitFor({state:'attached'});
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.paw-trail-background')).pointerEvents==='none');
      await root.evaluate(el=>{
        const style=getComputedStyle(el);
        if(style.pointerEvents!=='none'||style.position!=='absolute'||el.getAttribute('aria-hidden')!=='true'||el.querySelectorAll('.paw-trail-print').length!==48)throw Error('Paw trail must remain decorative, pointer-transparent and inside the hero');
      });
      const readOpacity=el=>[...el.querySelectorAll('.paw-trail-print:not(.paw-trail-lane-2)')].map(p=>Number(getComputedStyle(p).opacity).toFixed(2)).join('|');
      if(reducedMotion==='reduce'){
        const initial=await root.evaluate(readOpacity);
        await page.waitForTimeout(500);
        if(await root.evaluate(readOpacity)!==initial||await root.evaluate(el=>el.querySelector('.paw-trail-print').getAnimations().length)!==0)throw Error('Reduced motion must keep static paw prints');
      }else{
        await page.waitForFunction(()=>document.querySelector('.paw-trail-print')?.getAnimations().some(a=>a.playState==='running'));
        const initial=await root.evaluate(readOpacity);
        await page.waitForFunction(initial=>[...document.querySelectorAll('.paw-trail-print:not(.paw-trail-lane-2)')].map(p=>Number(getComputedStyle(p).opacity).toFixed(2)).join('|')!==initial,initial);
      }
      // Scroll the actual prerendered page while every JavaScript request is
      // still held. This is separate from the existing post-hydration journey.
      const nativeScroll=async y=>{
        if(engine==='webkit')await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
        else{
          await page.mouse.move(width/2,440);
          const delta=await page.evaluate(y=>y-scrollY,y);
          await page.mouse.wheel(0,delta);
        }
      };
      if(route==='/'&&reducedMotion==='no-preference'){
        await nativeScroll(500);
        await page.waitForFunction(()=>scrollY>100);
        if(await page.evaluate(()=>document.querySelector('.mobile-dock[data-hydrated="true"]')||document.body.style.position==='fixed'||document.documentElement.style.overflow==='hidden'))throw Error('Initial prerendered HOME scroll must be available before scripts hydrate');
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await page.waitForFunction(()=>scrollY===0);
      }
      // Initial native motion was observed while every script was held. On
      // the home route also prove actual hydrate, cycle renewal, scrolling,
      // offscreen pause/resume and the absence of per-frame inline writes.
      const readDog=el=>[el.querySelector('.hero-wandering-dog')?.style.transform,el.querySelector('.hero-wandering-dog-facing')?.style.transform,...[...el.querySelectorAll('.hero-wandering-dog-art .leg,.hero-wandering-dog-art .tail')].map(e=>e.getAttribute('transform'))].join('|');
      if(route==='/'&&reducedMotion==='no-preference'){
        await root.evaluate(el=>{
          window.__pawStyleMutations=0;
          new MutationObserver(records=>{window.__pawStyleMutations+=records.filter(r=>r.target.matches('.paw-trail-print')).length;}).observe(el,{subtree:true,attributes:true,attributeFilter:['style']});
        });
        resume();
        await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'}).catch(async cause=>{const state=await page.evaluate(()=>({ready:document.readyState,modules:[...document.querySelectorAll('script[type=module]')].map(e=>e.getAttribute('src')),dock:document.querySelector('.mobile-dock')?.getAttribute('data-hydrated')})).catch(()=>null);throw Error('Paw held-script hydration did not settle '+engine+' '+route+' '+JSON.stringify({state,errors,scriptFailures}),{cause});});
        await root.evaluate(el=>{window.__pawFirstNode=el.querySelector('.paw-trail-lane-0');});
        await page.waitForFunction(()=>!window.__pawFirstNode.isConnected,null,{timeout:15000});
        if(await page.evaluate(()=>window.__pawStyleMutations)!==0)throw Error('Paw motion must not write inline styles per frame');
        // Playwright mobile WebKit does not expose a mouse wheel. Its native
        // viewport scroll remains testable without simulating touch events.
        if(engine==='webkit')await page.evaluate(()=>window.scrollTo(0,600));
        else{
          await page.mouse.move(190,440);
          await page.mouse.wheel(0,600);
        }
        await page.waitForFunction(()=>scrollY>100);
        await root.evaluate(el=>window.scrollTo(0,scrollY+el.getBoundingClientRect().bottom+200));
        await page.waitForFunction(()=>document.querySelector('.paw-trail-background')?.hasAttribute('data-paw-paused')&&getComputedStyle(document.querySelector('.paw-trail-print')).animationPlayState==='paused');
        await page.waitForFunction(()=>!document.querySelector('.hero-wandering-dog-layer')?.hasAttribute('data-wandering-dog-running'));
        // CSS animation-play-state changes before a browser has settled its
        // pending native pause. Confirm every visible print has actually paused.
        await page.waitForFunction(()=>{
          const prints=[...document.querySelectorAll('.paw-trail-print:not(.paw-trail-lane-2)')];
          return prints.length>0&&prints.every(p=>p.getAnimations().length>0&&p.getAnimations().every(a=>a.playState==='paused'&&!a.pending));
        });
        const pawState=el=>[...el.querySelectorAll('.paw-trail-print:not(.paw-trail-lane-2)')].map(p=>({opacity:Number(getComputedStyle(p).opacity).toFixed(2),times:p.getAnimations().map(a=>[a.playState,a.pending,a.currentTime])}));
        // Reproduce an iteration notification delivered after the native pause.
        // It must not recycle a trail while offscreen; actual animation clocks
        // and pixels must also remain frozen for the original full 700 ms.
        await root.evaluate(el=>{window.__pawPausedNode=el.querySelector('.paw-trail-lane-0');window.__pawPausedNode.dispatchEvent(new AnimationEvent('animationiteration',{bubbles:true}));});
        const paused=await root.evaluate(pawState);
        const stillDog=await root.evaluate(readDog);
        await page.waitForTimeout(700);
        const afterPause=await root.evaluate(pawState);
        if(JSON.stringify(afterPause)!==JSON.stringify(paused)||!await page.evaluate(()=>window.__pawPausedNode.isConnected))throw Error('Offscreen paw trail continued to animate/recycle: '+JSON.stringify({paused,afterPause}));
        if(await root.evaluate(readDog)!==stillDog)throw Error('Offscreen dog transform continued to change');
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.waitForFunction(()=>!document.querySelector('.paw-trail-background')?.hasAttribute('data-paw-paused')&&getComputedStyle(document.querySelector('.paw-trail-print')).animationPlayState==='running');
        await page.waitForFunction(()=>document.querySelector('.hero-wandering-dog-layer')?.hasAttribute('data-wandering-dog-running'));
        const resumedDog=await root.evaluate(readDog);
        await page.waitForTimeout(200);
        if(await root.evaluate(readDog)===resumedDog)throw Error('Visible dog motion did not resume');
        if(errors.length)throw Error(errors.join('; '));
      }else if(route==='/'&&reducedMotion==='reduce'){
        resume();
        await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
        await page.waitForFunction(()=>Boolean(document.querySelector('.hero-wandering-dog')?.style.transform));
        const staticDog=await root.evaluate(readDog);
        await page.waitForTimeout(700);
        if(await root.evaluate(readDog)!==staticDog||await root.locator('.hero-wandering-dog-layer[data-wandering-dog-running]').count())throw Error('Reduced motion must keep the hydrated dog static');
        if(errors.length)throw Error(errors.join('; '));
      }
      console.log('PASS '+engine+' paw motion '+route+' '+width+' '+reducedMotion);
    }finally{resume();await context.close();}
  }
}

async function assertPublicReviewFirstPaint(browser,engine) {
  for(const [route,width,reducedMotion='no-preference'] of [['/',390],['/',1280],['/en/dog-daycare-kosice/',1280],['/psia-skolka-kosice/',390],['/psia-skolka-kosice/',1280],['/',320,'reduce'],['/en/dog-daycare-kosice/',390,'reduce'],['/psia-skolka-kosice/',320,'reduce']]){
    const selector=route==='/'||route.startsWith('/en/')?'[data-home-short-reviews] '+(width>=1024?'[data-home-reviews-desktop]':'[data-home-reviews-mobile]')+' [data-review-depth]':'#recenzie [data-review-depth]';
    const context=await browser.newContext({viewport:{width,height:844},isMobile:width<640,hasTouch:width<640,reducedMotion});
    let resume;
    let scriptGate=new Promise(resolve=>{resume=resolve;});
    try{
      const origin=new URL(base).origin;
      await context.route('**/*',async route=>{
        const req=route.request();
        if(new URL(req.url()).origin!==origin||!['GET','HEAD'].includes(req.method()))return route.abort();
        if(req.resourceType()==='script')await scriptGate;
        return route.continue();
      });
      const page=await context.newPage();
      const response=await page.goto(new URL(route,base).href,{waitUntil:'commit'});
      if(response?.status()!==200)throw Error('Review first-paint fixture failed to load');
      const track=page.locator(selector);
      await page.waitForFunction(selector=>{
        const track=document.querySelector(selector);
        return track&&track.querySelector('[data-review-pair="0"]')&&getComputedStyle(track).overflowX==='clip';
      },selector,{polling:50}).catch(async cause=>{const state=await page.evaluate(selector=>({ready:document.readyState,styles:document.styleSheets.length,track:document.querySelector(selector)?.getBoundingClientRect().toJSON(),overflow:document.querySelector(selector)?getComputedStyle(document.querySelector(selector)).overflowX:null,pair:!!document.querySelector(selector+' [data-review-pair=\"0\"]')}),selector);throw new Error('Review prehydration fixture '+route+' '+width+' '+JSON.stringify(state),{cause});});
      const measure=el=>{
        const rect=el.getBoundingClientRect(),center=(rect.left+rect.right)/2;
        const covering=[...el.querySelectorAll(':scope > [data-review-slide]')].find(slide=>{
          const r=slide.getBoundingClientRect();return center>r.left&&center<r.right;
        });
        if(!covering)return null;
        const box=covering.getBoundingClientRect();
        const left=el.querySelector(':scope > [data-review-loop-copy]:first-child'),right=el.querySelector(':scope > [data-review-pair="1"]');
        const overlap=slide=>{const r=slide?.getBoundingClientRect();return r?Math.max(0,Math.min(r.right,rect.right)-Math.max(r.left,rect.left)):0;};
        const peeks=[overlap(left),overlap(right)];
        return {
          pair:covering.dataset.reviewPair??'copy',
          names:[...covering.querySelectorAll('figcaption')].map(e=>e.textContent.trim()),
          centered:Math.abs((box.left+box.right)/2-center)<3,
          crisp:getComputedStyle(covering).filter==='none',
          peeks,symmetric:Math.min(...peeks)>4&&Math.abs(peeks[0]-peeks[1])<2,decorative:left?.inert&&left?.getAttribute('aria-hidden')==='true',
          images:[...covering.querySelectorAll('img')].map(img=>[img.alt,img.loading,img.complete&&img.naturalWidth>0]),
        };
      };
      const paid=route==='/psia-skolka-kosice/';
      const verifyPaidFirstPaint = capture => {
        const hero=document.querySelector('[data-paid-intro-hero]');
        const intro=hero?.querySelector('[data-daycare-intro-in-hero]');
        const button=hero?.querySelector('[data-paid-hero-form-jump]');
        const reviews=document.getElementById('recenzie');
        const deck=reviews?.parentElement;
        const form=document.getElementById('aria-hero-form');
        const pricing=document.getElementById('lead-pricing');
        const follows=(a,b)=>a&&b&&Boolean(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
        if(capture)window.__paidFirstPaintNodes={hero,form,reviews};
        const saved=window.__paidFirstPaintNodes;
        return !!hero&&!!deck&&!!pricing&&!!form&&!hero.contains(form)&&form.getClientRects().length>0&&
          document.querySelector('[data-paid-enrollment]')?.nextElementSibling?.contains(form)&&
          follows(button,intro)&&follows(intro,form)&&
          deck.matches('[data-paid-hero-reviews]')&&hero.nextElementSibling===deck&&deck.nextElementSibling===pricing&&
          saved?.hero===hero&&saved?.form===form&&saved?.reviews===reviews;
      };
      if(paid&&!await page.evaluate(verifyPaidFirstPaint,true))
        throw Error('Paid first paint: expected a single Monty form below the introductory visit and the unchanged first review deck before pricing at '+width);
      const first=await track.evaluate(measure);
      if(!first||first.pair!=='0'||!first.centered||!first.crisp||!first.symmetric||!first.decorative||first.names.join('|')!==(paid?'Danka & Kevin|Daniel & Teo':'Danka & Kevin'))
        throw Error('Wrong initial review pair '+route+' '+width+': '+JSON.stringify(first));
      if(paid?first.images.map(i=>i[0]+':'+i[1]).join('|')!=='Kevin:eager|Teo:eager':first.images.map(i=>i[0]).join('|')!=='Kevin')
        throw Error('First real review photo identity or original paid eager loading changed: '+JSON.stringify(first.images));
      await track.locator('[data-review-pair="0"] img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      // Sample actual paint frames, not only the eventual result. No input
      // or call to carousel controls may hide a transitional wrap-copy flash.
      const recordPaint=()=>track.evaluate(el=>{
        const frames=[];
        window.__homeReviewPaintFrames=frames;
        window.__recordHomeReviewPaint=true;
        const sample=()=>{
          if(!window.__recordHomeReviewPaint)return;
          const root=el.getBoundingClientRect(),x=(root.left+root.right)/2;
          const visible=[...el.querySelectorAll(':scope > [data-review-slide]')].find(slide=>{
            const b=slide.getBoundingClientRect();return b.left<x&&b.right>x;
          });
          const overlap=slide=>{const b=slide?.getBoundingClientRect();return b?Math.max(0,Math.min(b.right,root.right)-Math.max(b.left,root.left)):0;};
          const left=overlap(el.querySelector(':scope > [data-review-loop-copy]:first-child')),right=overlap(el.querySelector(':scope > [data-review-pair="1"]'));
          frames.push({pair:visible&&getComputedStyle(visible).filter==='none'?visible.dataset.reviewPair??'copy':'blur-or-gap',left,right});
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      });
      await recordPaint();
      resume();
      await page.waitForFunction(selector=>document.querySelector(selector)?.getAttribute('data-review-loop-ready')==='true',selector);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const after=await track.evaluate(measure);
      if(paid&&!await page.evaluate(verifyPaidFirstPaint,false))
        throw Error('Paid first paint: hydration changed the Hero order, swapped the form/review nodes, or opened the form at '+width);
      const frames=await page.evaluate(()=>{window.__recordHomeReviewPaint=false;return window.__homeReviewPaintFrames;});
      if(!after||after.pair!=='0'||!after.centered||!after.crisp||!after.symmetric||!after.decorative||after.peeks.some((x,i)=>Math.abs(x-first.peeks[i])>2)||!after.images.every(i=>i[2])||!frames.length||frames.some(f=>f.pair!=='0'||Math.min(f.left,f.right)<4||Math.abs(f.left-f.right)>2||Math.abs(f.left-first.peeks[0])>2||Math.abs(f.right-first.peeks[1])>2))
        throw Error('Review carousel shifted during hydration '+route+' '+width+': '+JSON.stringify({after,frames}));
      if(width>=1024&&(route==='/'||route.startsWith('/en/'))){
        // A real horizontal position is saved by the inline router/browser
        // restoration. An older physical offset must not be applied to SSR
        // where the loop copies are deliberately absent.
        await track.focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(selector=>{
          const el=document.querySelector(selector),center=el?.querySelector('[data-review-depth-state="center"]');
          return center?.getAttribute('data-review-pair')==='1'&&getComputedStyle(center).filter==='none';
        },selector);
        const adjacent=await track.locator('[data-review-depth-state="next"]').first().evaluate(el=>getComputedStyle(el).filter);
        if(adjacent!=='blur(2px)')throw Error('Interactive review carousel lost its intentional side depth');
        scriptGate=new Promise(resolve=>{resume=resolve;});
        await page.reload({waitUntil:'commit'});
        await page.waitForFunction(selector=>{
          const el=document.querySelector(selector);
          return el?.querySelector('[data-review-pair="0"]')&&getComputedStyle(el).overflowX==='clip';
        },selector);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const restored=await track.evaluate(measure);
        if(!restored||restored.pair!=='0'||!restored.centered||!restored.crisp||!restored.symmetric||!restored.decorative)
          throw Error('A previous review swipe changed the reload first paint '+route+': '+JSON.stringify(restored));
        await recordPaint();
        resume();
        await page.waitForFunction(selector=>document.querySelector(selector)?.getAttribute('data-review-loop-ready')==='true',selector);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const settled=await track.evaluate(measure);
        const reloadFrames=await page.evaluate(()=>{window.__recordHomeReviewPaint=false;return window.__homeReviewPaintFrames;});
        if(!settled||settled.pair!=='0'||!settled.centered||!settled.crisp||!settled.symmetric||!settled.decorative||settled.peeks.some((x,i)=>Math.abs(x-restored.peeks[i])>2)||!reloadFrames.length||reloadFrames.some(f=>f.pair!=='0'||Math.min(f.left,f.right)<4||Math.abs(f.left-f.right)>2||Math.abs(f.left-restored.peeks[0])>2||Math.abs(f.right-restored.peeks[1])>2))
          throw Error('Reloaded review carousel moved while enabling native scroll '+route+': '+JSON.stringify({settled,reloadFrames}));
      }
      console.log('PASS '+engine+' reviews first paint and hydration '+route+' '+width);
    }finally{resume();await context.close();}
  }
}
async function assertReviewCandidate(browser,engine){
  for(const url of [...urls,new URL('/v-com-je-chvostikovo-ine/',base)]){
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try{
      await context.route('**/*',route=>{
        const req=route.request();
        return new URL(req.url()).origin===url.origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
      });
      const response=await page.goto(url.href,{waitUntil:'domcontentloaded'});
      if(response?.status()!==200)throw Error('Review route HTTP: '+url.pathname);
      // Consent behavior is tested separately; use the existing necessary-only
      // fixture here rather than racing the banner's client-side hydration.
      // Excerpt fixtures now share the same visible-track setup; the puppy
      // route has its own separate review/card checks, retaining its setup.
      if(url.pathname==='/psia-skolka-pre-steniatka/')await prepareVisibleReviewTrack(page,url);
      await assertReviewExcerpts(page,url);
      await assertPublicReviews(page,url);
      if(errors.length)throw Error(errors.join('; '));
      results.push({engine,route:url.pathname,scope:'reviews',status:'PASS'});
      console.log('PASS '+engine+' reviews '+url.pathname);
    }finally{await context.close();}
  }
}

async function assertMiniCarePreview(browser, engine) {
  for(const route of ['/','/en/dog-daycare-kosice/']) for(const width of [390,1440]) {
    const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
    try {
      await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin&&['GET','HEAD'].includes(r.request().method())?r.continue():r.abort());
      const page=await context.newPage();
      await page.goto(new URL(route,base).href);
      const close=page.locator('[data-cookie-notice-close]').first();if(await close.isVisible())await close.click();
      const section=page.locator('[data-mini-care-info]');await section.waitFor();
      await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await section.scrollIntoViewIfNeeded();
      const image=section.locator('img');await image.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>{const img=document.querySelector('[data-mini-care-info] img');return img?.complete&&img.naturalWidth===1417&&img.naturalHeight===1110&&/\/assets\/mini-two-pugs-[^/]+\.png$/.test(img.currentSrc);},null,{timeout:10000}).catch(async cause=>{const actual=await image.evaluate(img=>({src:img.getAttribute('src'),currentSrc:img.currentSrc,complete:img.complete,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,connected:img.isConnected})).catch(()=>null);throw Error('Mini care real image load failed '+route+' '+width+' '+JSON.stringify(actual),{cause});});
      await image.evaluate(img=>img.decode());await page.evaluate(()=>document.fonts.ready);
      const measured=await section.evaluate(s=>({width:s.clientWidth,scroll:s.scrollWidth,copy:s.querySelector('[data-mini-care-copy]').textContent.length,links:s.querySelectorAll('a').length,formCount:document.querySelectorAll('[data-mini-intake]').length}));
      if(measured.scroll>measured.width+1||measured.copy<150||measured.links!==0||measured.formCount!==0)throw new Error('Mini care disabled geometry/activation failure '+JSON.stringify(measured));
      await section.screenshot({path:path.join(out,'mini-care-'+engine+'-'+(route==='/'?'sk':'en')+'-'+width+'.png'),animations:'disabled'});
      console.log('PASS '+engine+' mini care '+route+' '+width+' '+JSON.stringify(measured));
    }finally{await context.close();}
  }
}


async function assertLeadPrehydrationProtection(browser,engine){
  for(const route of ['/v-com-je-chvostikovo-ine/','/en/what-makes-chvostikovo-different/','/psia-skolka-kosice/']){
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    try{
      const page=await context.newPage();const unsafe=[];
      await context.route('**/*',r=>{const req=r.request(),url=new URL(req.url());if(req.method()!=='GET'&&req.method()!=='HEAD'||['pes','meno','telefon','plemeno'].some(k=>url.searchParams.has(k))){unsafe.push(req.method()+' '+url.pathname);return r.abort();}return url.origin===new URL(base).origin&&req.resourceType()!=='script'&&req.resourceType()!=='media'?r.continue():r.abort();});
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const form=page.locator('[data-lead-step-form]').first();await form.waitFor({state:'visible'});
      const safe=await form.evaluate(el=>({method:el.method,ready:el.dataset.leadReady,busy:el.getAttribute('aria-busy'),controls:[...el.querySelectorAll('input,select,textarea,button')].map(e=>e.matches(':disabled'))}));
      if(safe.method!=='post'||safe.ready!=='false'||safe.busy!=='true'||!safe.controls.length||safe.controls.some(x=>!x))throw Error('Unhydrated lead form exposes native input/submit '+route+' '+JSON.stringify(safe));
      const submit=form.locator('button[type="submit"]');await submit.scrollIntoViewIfNeeded();const box=await submit.boundingBox(),before=page.url();if(!box)throw Error('SSR disabled submit is not laid out');await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await page.keyboard.press('Enter');await page.waitForTimeout(100);
      if(page.url()!==before||unsafe.length)throw Error('SSR lead submit attempted navigation or data transport '+route+' '+JSON.stringify(unsafe));
      console.log('PASS '+engine+' SSR lead native GET disabled '+route);
    }finally{await context.close();}
  }
}

async function assertJan1LocalizedDestinations(browser,engine){
  for(const [route,width] of [['/',390],['/en/dog-daycare-kosice/',390],['/en/dog-daycare-kosice/',1440]]){
    const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768,reducedMotion:'reduce'});
    try{
      await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
      await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin&&r.request().resourceType()!=='media'?r.continue():r.abort());
      const page=await context.newPage();await page.goto(new URL(route,base).href);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
      if(route==='/'){await openDockContact(page);const c=page.locator('[data-dock-contact]');await c.waitFor({state:'visible'});await page.keyboard.press('Escape');await c.waitFor({state:'hidden'});await page.waitForFunction(()=>document.activeElement?.matches('[data-dock-contact-trigger]'));}
      else{
        const home=page.url();const target=(id)=>id==='spaces'?'/en/daycare-facilities/':'/en/what-makes-chvostikovo-different/#'+id;
        if(width>=1024)await assertStandaloneNavGroups(page.locator('[data-home-sidebar="en"]'),true);
        for(const id of width<1024?['en-benefits','spaces']:['en-review-archive','en-introductory-visit','care','en-day-at-daycare','spaces']){
          const href=target(id),dest=new URL(href,base);
          const link=width>=1024?page.locator('[data-home-sidebar="en"] a[href="'+href+'"]'):id==='spaces'?(await openCompactMenu(page,true)).getByRole('link',{name:'Facilities',exact:true}):page.locator('[data-seven-item-dock] a[href="'+href+'"]:visible');
          await centerFixtureControl(link);await link.click();await page.waitForURL(u=>u.pathname===dest.pathname&&u.hash===dest.hash);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
          const destination=page.locator(id==='spaces'?'[data-spaces-page-heading]':'#'+id);await destination.waitFor({state:'visible'});
          if(width>=1024){const current=page.locator('[data-home-sidebar="en"] a[href="'+href+'"]');await current.hover();await page.waitForFunction(href=>[...document.querySelectorAll('[data-home-sidebar="en"] a[aria-current="location"]')].some(a=>a.getAttribute('href')===href),href);}
          await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(home);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
        }
      }
      console.log('PASS '+engine+' Jan1 contact and localized routes '+route+' '+width);
    }finally{await context.close();}
  }
}

async function assertJan1StructuralPreflight(browser,engine){
  if(process.env.JAN1_NAV_ONLY){await assertJan1LocalizedDestinations(browser,engine);return;}
  await assertLeadPrehydrationProtection(browser,engine);
  const cases=[['/',820,'tablet'],['/',820,'tablet-blocked'],['/en/dog-daycare-kosice/',320,'en-layout'],['/psia-skolka-pre-steniatka/',1280,'puppy'],['/',320,'enrollment'],['/',390,'enrollment'],['/',1440,'enrollment'],['/en/dog-daycare-kosice/',320,'enrollment'],['/en/dog-daycare-kosice/',390,'enrollment'],['/en/dog-daycare-kosice/',1440,'enrollment']];
  const errors=[];
  for(const [route,width,phase] of cases.filter(c=>!process.env.JAN1_ONLY_NARROW||c[2]==='tablet-blocked'||c[2]==='enrollment'&&c[1]===320)){const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768,reducedMotion:'reduce'});try{
    if(phase==='tablet-blocked')await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Storage blocked','SecurityError')}}));
    else await context.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
    await context.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin&&r.request().resourceType()!=='media'?r.continue():r.abort());
    const page=await context.newPage();await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});await page.evaluate(()=>document.fonts.ready);
    if(phase==='tablet'||phase==='tablet-blocked')await assertHomeTabletRows(page);
    else if(phase==='en-layout'){await assertPublicMobileRhythm(page,new URL(route,base));await assertPublicPricingDesign(page,route,width);}
    else if(phase==='puppy')await assertPuppyProductLinks(page);
    else await assertHomeEnrollmentDetails(page);
    console.log('PASS '+engine+' Jan1 structural '+route+' '+width+' '+phase);
  }catch(error){errors.push(route+' '+width+' '+phase+': '+error.message);console.error('FAIL '+engine+' Jan1 structural '+route+' '+width+' '+phase+' '+error.stack);}finally{await context.close();}}
  if(errors.length)throw Error(errors.join('\n'));
}

(async () => {
  for (const [engine, browserType] of selectedEngines) {
    const browser = await browserType.launch();
    try {
    if(runtimeScope==='jan1-structural-preflight'){await assertJan1StructuralPreflight(browser,engine);results.push({engine,scope:'jan1-structural-preflight',status:'PASS'});continue;}
    if(runtimeScope==='mini-care-preview'){await assertMiniCarePreview(browser,engine);results.push({engine,scope:'mini-care-preview',status:'PASS'});continue;}
    if(runtimeScope==='paw-motion'){
      await assertPawTrailFirstPaint(browser,engine);
      results.push({engine,scope:'paw-motion',status:'PASS'});
      continue;
    }
    if(runtimeScope==='conversion-preflight'){
      await assertConversionPreflight(browser,engine);
      results.push({engine,scope:'conversion-preflight',status:'PASS'});
      continue;
    }
    if(runtimeScope==='lead-interest-modal'){
      await assertPaidInterestModal(browser,engine);
      results.push({engine,scope:'lead-interest-modal',status:'PASS'});
      continue;
    }
    if(runtimeScope==='lead-acceptance'){
      await assertLeadAcceptance(browser,engine);
      results.push({engine,scope:'lead-acceptance',status:'PASS'});
      continue;
    }
    if(runtimeScope==='reviews'){
      await assertPublicReviewFirstPaint(browser,engine);
      await assertReviewCandidate(browser,engine);
      continue;
    }
    if(runtimeScope==='content'){
      await assertPublicContent(browser,engine);
      results.push({engine,scope:'content',status:'PASS'});
      continue;
    }
    if(runtimeScope==='contact-preflight'){
      await assertContactPreflight(browser,engine);
      continue;
    }
    if(runtimeScope==='home-sidebar'){
      await assertBilingualNavigation(browser,engine,{navigationOnly:true});
      results.push({engine,scope:'home-sidebar',status:'PASS'});
      continue;
    }
    if(runtimeScope==='navigation'){
      await assertBilingualNavigation(browser,engine,{navigationOnly:true});
      await assertCampaignNavigation(browser,engine);
      await assertDogSittingNavigation(browser,engine);
      await assertMobileDockPolish(browser,engine);
      await assertSharedContentNavigation(browser,engine);
      await assertPaidReturnNavigation(browser,engine);
      results.push({engine,scope:'navigation',status:'PASS'});
      continue;
    }
    if (browserPart !== 'body' && !bellaris && brandPreviewCandidate && runtimeScope==='full') {
      await assertLeadPrehydrationProtection(browser,engine);
      await assertMiniCarePreview(browser,engine);
      await assertPawTrailFirstPaint(browser,engine);
      await assertConversionPreflight(browser,engine);
      await assertHomeApproachVideo(browser,engine);
      await assertHomeAria(browser,engine);
      await assertBilingualLegalFooter(browser, engine);
      await assertFooterMapGeometry(browser, engine);
      await assertBilingualNavigation(browser,engine);
      await assertCampaignNavigation(browser,engine);
      await assertDogSittingNavigation(browser,engine);
      await assertMobileDockPolish(browser,engine);
      await assertSharedContentNavigation(browser,engine);
      // The WebKit target crashed at different steps of first-visit cookie
      // checks after this prefix in CI. Isolate that fixture in its own
      // browser process, retaining all checks and propagating any failure.
      if (engine === 'webkit') {
        const cookieBrowser = await browserType.launch();
        try { await assertSlimCookieFirstVisit(cookieBrowser,engine); }
        finally { await cookieBrowser.close(); }
      } else {
        await assertSlimCookieFirstVisit(browser,engine);
      }
      await assertStableHomeCookie(browser,engine);
      if (browserPart === 'prefix') console.log(`${phaseMarker} prefix PASS`);
    }
    if (browserPart === 'prefix') continue;
    for (const restricted of (runtimeScope==='aria-visual'?[false]:[false,true])) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      // Each URL must start without a saved choice from the preceding URL.
      if (!restricted) await context.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); });
      await context.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        // No production submissions or measurement writes, including same-origin POSTs.
        if (!['GET', 'HEAD'].includes(request.method()) || !urls.some(target => target.origin === url.origin)) return route.abort();
        return route.continue();
      });
      if (restricted) await context.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Storage blocked by privacy settings', 'SecurityError'); } });
      });
      for (const url of urls) {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const label = `${engine}-${restricted ? 'blocked-storage' : 'fresh'}-${url.pathname.replaceAll('/', '_')}`;
        const observeHomeResize = brandPreviewCandidate && !bellaris && restricted && url.pathname === '/';
        if (observeHomeResize) await page.addInitScript(() => {
          const Native = window.ResizeObserver;
          if (!Native) return;
          const state = window.__qaHomeDogResize = { delivered: 0, writes: 0 };
          window.ResizeObserver = class extends Native {
            constructor(callback) {
              super((entries, observer) => {
                const dog = entries.find(entry => entry.target.matches('.hero-wandering-dog-layer'))?.target;
                if (!dog) return callback(entries, observer);
                const mutations = new MutationObserver(() => {});
                mutations.observe(dog, { attributes: true, subtree: true, attributeFilter: ['style', 'transform'] });
                try {
                  state.delivered++;
                  callback(entries, observer);
                } finally {
                  state.writes += mutations.takeRecords().length;
                  mutations.disconnect();
                }
              });
            }
          };
        });
        // Record only synthetic events from this browser fixture. Prevent
        // automated interactions from polluting production campaign analytics.
        const trackedEvents = [];
        if (!bellaris && !restricted && ['/', '/psia-skolka-kosice/', '/psia-skolka-pre-steniatka/'].includes(url.pathname)) {
          await page.route('**/functions/v1/website-landing-event', async route => {
            const request = route.request();
            const data = request.method() === 'POST' ? request.postDataJSON() : {};
            if (data?.event_name) trackedEvents.push({ name: data.event_name, source: data.event_source, attemptId: data.attempt_id });
            await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
          });
        }
        try {
          const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 40000 });
          if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`);
          // APP-01: SSR must never display an unmeasured diagonal SVG tail.
          if (brandPreviewCandidate && !restricted &&
              ['/psia-skolka-kosice/', '/test-aria/'].includes(url.pathname)) {
            const serverHtml = await response.text();
            if (!serverHtml.includes('data-aria-outline-ready="false"') ||
                /<svg\b[^>]*\bdata-aria-tail\b/i.test(serverHtml))
              throw new Error('Aria SSR must not show an unmeasured SVG tail');
            if(url.pathname==='/psia-skolka-kosice/'&&!serverHtml.includes('data-aria-initial-outline="true"'))
              throw new Error('Paid Aria must have a complete stable outline on first paint');
          }
          if(brandPreviewCandidate&&!bellaris&&!restricted&&runtimeScope==='full'){
            await assertPublicMobileRhythm(page,url);
          }
          // The server HTML is visible before effects run; wait for client hydration.
          await page.waitForTimeout(3000);
          const text = await page.locator('body').innerText();
          if (/This page didn.t load|Stránku sa nepodarilo načítať|Something went wrong on our end/i.test(text)) throw new Error('Root error boundary replaced the website');
          if (!await page.locator('h1').count()) throw new Error('Missing page heading');
          // Cookie preferences are installed by a client effect, so this also verifies hydration.
          const cookieButton = page.getByRole('button', { name: /Odmietnuť|Reject|Reject all|Len nevyhnutné|Necessary only/i }).first();
          await cookieButton.waitFor({ timeout: 10000 });
          const revisedLead=url.pathname==='/psia-skolka-kosice/' && await page.locator('[data-lead-hero-pills]').count()>0;
          const paidTest=url.pathname==='/test-aria/' && await page.locator('[data-aria-lead-chat]').count()===1;
          if (brandPreviewCandidate && !bellaris && !revisedLead && ['/test-aria/', '/psia-skolka-kosice/'].includes(url.pathname)) {
            const palette = await page.evaluate(() => {
              const exp = document.querySelector('[data-aria-brand-experiment]');
              const info = exp ? getComputedStyle(exp) : null;
              const headline = document.querySelector('[data-aria-hero-content] h1 span');
              const action = document.querySelector('#aria-hero-form [data-visit-continue]');
              const badge = document.querySelector('[data-aria-service-badge]');
              return {
                variant: exp?.getAttribute('data-aria-brand-experiment') || null,
                rose: info?.getPropertyValue('--preview-cta-rose').trim() || '',
                sage: info?.getPropertyValue('--preview-sage').trim() || '',
                actionBg: action ? getComputedStyle(action).backgroundColor : '',
                badgeBg: badge ? getComputedStyle(badge).backgroundColor : '',
                badgeFg: badge ? getComputedStyle(badge).color : '',
                headline: headline ? getComputedStyle(headline).color : '',
                heroCopyBg: document.querySelector('[data-aria-hero-description]') ? getComputedStyle(document.querySelector('[data-aria-hero-description]')).backgroundColor : '',
                heroCopyFg: document.querySelector('[data-aria-hero-description]') ? getComputedStyle(document.querySelector('[data-aria-hero-description]')).color : '',
                earlyFaqBg: document.querySelector('#aria-early-faq details') ? getComputedStyle(document.querySelector('#aria-early-faq details')).backgroundColor : '',
                pricingBg: document.querySelector('#lead-pricing') ? getComputedStyle(document.querySelector('#lead-pricing')).backgroundColor : '',
                footerBg: document.querySelector('footer') ? getComputedStyle(document.querySelector('footer')).backgroundColor : '',
                benefitHeading: document.querySelector('#lead-benefits h3') ? getComputedStyle(document.querySelector('#lead-benefits h3')).color : '',
                greenPills: document.querySelector('[data-hero-benefits] .bg-forest') ? getComputedStyle(document.querySelector('[data-hero-benefits] .bg-forest')).backgroundColor : '',
                earlySectionBg: document.querySelector('#aria-early-faq') ? getComputedStyle(document.querySelector('#aria-early-faq')).backgroundColor : '',
                prices: [...document.querySelectorAll('#lead-pricing [data-lead-price]')].map(el => getComputedStyle(el).color),
                bestValueBg: document.querySelector('[data-lead-best-value]') ? getComputedStyle(document.querySelector('[data-lead-best-value]')).backgroundColor : '',
                bestValueFg: document.querySelector('[data-lead-best-value]') ? getComputedStyle(document.querySelector('[data-lead-best-value]')).color : '',
                taxiBg: document.querySelector('[data-aria-taxi]') ? getComputedStyle(document.querySelector('[data-aria-taxi]')).backgroundColor : '',
                requirementTitle: document.querySelector('#lead-requirements h3') ? getComputedStyle(document.querySelector('#lead-requirements h3')).color : '',
                requirementIcon: document.querySelector('#lead-requirements article svg') ? getComputedStyle(document.querySelector('#lead-requirements article svg')).color : '',
                firstVisitAction: document.querySelector('#aria-first-visit-form [data-visit-continue]') ? getComputedStyle(document.querySelector('#aria-first-visit-form [data-visit-continue]')).backgroundColor : '',
              };
            });
            if (url.pathname === '/test-aria/' || url.pathname === '/psia-skolka-kosice/') {
              if (palette.variant !== 'orange-rose' ||
                  palette.rose !== '#b82e7f' || palette.sage !== '#f3f8ef' ||
                  palette.actionBg !== 'rgb(183, 78, 20)' ||
                  palette.firstVisitAction !== 'rgb(183, 78, 20)' ||
                  palette.badgeBg !== (url.pathname === '/psia-skolka-kosice/' ? 'rgba(255, 181, 85, 0.38)' : 'rgb(255, 164, 20)') ||
                  palette.badgeFg !== (url.pathname === '/psia-skolka-kosice/' ? 'rgb(38, 50, 43)' : 'rgb(255, 255, 255)') ||
                  palette.headline !== 'rgb(255, 164, 20)' ||
                  (url.pathname === '/test-aria/' && (palette.heroCopyBg !== 'rgb(255, 164, 20)' || palette.heroCopyFg !== 'rgb(23, 28, 24)')) ||
                  palette.earlyFaqBg !== 'rgb(255, 255, 255)' ||
                  palette.earlySectionBg !== 'rgba(255, 164, 20, 0.26)' ||
                  palette.pricingBg !== 'rgba(255, 164, 20, 0.26)' ||
                  palette.footerBg !== 'rgba(255, 164, 20, 0.26)' ||
                  palette.benefitHeading !== 'rgb(255, 164, 20)' ||
                  palette.requirementTitle !== 'rgb(255, 164, 20)' ||
                  palette.requirementIcon !== 'rgb(38, 50, 43)' ||
                  palette.prices.length !== 2 ||
                  (url.pathname === '/test-aria/'
                    ? palette.prices[0] !== 'rgb(255, 164, 20)' || palette.prices[1] !== 'rgb(184, 46, 127)' ||
                      palette.bestValueBg !== 'rgb(255, 164, 20)' || palette.bestValueFg !== 'rgb(255, 255, 255)' ||
                      palette.taxiBg !== 'rgb(184, 46, 127)'
                    : palette.prices[0] !== 'rgb(112, 48, 84)' || palette.prices[1] !== 'rgb(48, 32, 12)' ||
                      palette.taxiBg !== 'rgb(255, 164, 20)') ||
                  palette.greenPills !== 'rgb(45, 118, 75)')
                throw new Error('Preview palette differs from approved orange/rose/soft-background contracts: '+JSON.stringify(palette));
            } else if (palette.variant || palette.rose || palette.sage) {
              throw new Error('Unexpected palette on non-lead page: '+JSON.stringify(palette));
            }
          }
          // The released lead URL and the noindex preview share Aria UI. The
          // production baseline may still show its pre-release landing.
          const isAriaPage = !bellaris && (url.pathname === '/test-aria/' || url.pathname === '/psia-skolka-kosice/') && await page.locator('[data-aria-guide]').count() > 0;
          // Bind local cookie/checker coverage to the route, not to the retired chat.
          const isPuppyPage = !bellaris && url.pathname === '/psia-skolka-pre-steniatka/';
          if (!bellaris && (brandPreviewCandidate || isAriaPage || isPuppyPage)) {
            const englishCookie=url.pathname.startsWith("/en/");
            if (!await page.getByText(englishCookie ? "We use cookies" : "Ahoj! Používame cookies 🍪",{exact:true}).count())
              throw new Error('Preview cookie greeting missing');
            const bubble = page.locator('[data-aria-cookie-bubble="true"]');
            await bubble.waitFor({ state: 'visible' });
            if (!await page.getByRole('button', { name: englishCookie ? 'Accept all' : 'Prijať všetky' }).isVisible() ||
                !await page.getByRole('button', { name: isSlimCookieFixture(page) ? (englishCookie ? 'Cookie settings' : 'Nastavenia cookies') : (englishCookie ? 'Customize' : 'Prispôsobiť'), exact:true }).first().isVisible() ||
                !await cookieButton.isVisible())
              throw new Error('Aria cookie bubble lost equivalent accept, customize or reject options');
            if(brandPreviewCandidate)await assertCookieBrandSurface(page);
            if(!isSlimCookieFixture(page)) {
            const head = bubble.locator('xpath=..').locator('img[alt*="Aria"]');
            const geometry = await Promise.all([bubble.boundingBox(), head.boundingBox()]);
            if (!geometry[0] || !geometry[1] || geometry[1].y >= geometry[0].y || geometry[1].y + geometry[1].height <= geometry[0].y)
              throw new Error('Cookie portrait must gently overlap the card, not connect via a triangle');
            if (await bubble.locator('xpath=..').locator('svg[viewBox="0 0 56 32"]').count())
              throw new Error('Rejected cookie triangle resurfaced');
            const cookieHeader = await bubble.locator('#cookie-consent-title').evaluate(el => ({
              wraps: el.getBoundingClientRect().height > 62,
              overflows: el.scrollWidth > el.clientWidth + 2,
              nowrap: getComputedStyle(el).whiteSpace === 'nowrap',
            }));
            if (cookieHeader.wraps || cookieHeader.overflows || !cookieHeader.nowrap)
              throw new Error('Aria cookie title must fit in one row next to portrait');
            if (url.pathname === '/test-aria/') {
              const cookieGap = await bubble.evaluate(el => {
                const title = el.querySelector('#cookie-consent-title');
                const paragraph = title?.nextElementSibling;
                if (!title || !paragraph) return Infinity;
                return paragraph.getBoundingClientRect().top - title.getBoundingClientRect().bottom;
              });
              if (cookieGap > 6 || cookieGap < -1)
                throw new Error('Aria cookie heading needs a compact gap before the description: ' + cookieGap);
            }
            const cookieLock = await page.evaluate(() => ({
              rootOverflow: document.documentElement.style.overflow,
              bodyPosition: document.body.style.position,
              bodyTop: document.body.style.top,
              scrollY: window.scrollY,
            }));
            if (cookieLock.rootOverflow !== 'hidden' || cookieLock.bodyPosition !== 'fixed')
              throw new Error('First-visit consent must lock iPhone background scrolling');
            // Playwright mobile WebKit does not support mouse.wheel; verify the
            // fixed-body/html lock in both engines and the actual wheel effect
            // in Chromium without disguising a browser driver limitation.
            if (engine === 'chromium') {
              await page.mouse.wheel(0, 460);
              const scrolledBehindCookie = await page.evaluate(() => window.scrollY);
              if (Math.abs(scrolledBehindCookie - cookieLock.scrollY) > 1)
                throw new Error('Cookie overlay allowed the background to scroll');
            }
            } else {
            const cookieState = await page.evaluate(() => ({
              rootOverflow: document.documentElement.style.overflow,
              bodyPosition: document.body.style.position,
              modal: document.querySelector('[data-cookie-compact]')?.getAttribute('aria-modal'),
              scrollY: window.scrollY,
            }));
            if (cookieState.rootOverflow === 'hidden' || cookieState.bodyPosition === 'fixed' || cookieState.modal !== 'false')
              throw new Error('Initial cookie notice must allow browsing without consent');
            // Verify real document scroll without accepting optional cookies.
            await page.evaluate(()=>window.scrollTo({top:300,behavior:'instant'}));
            await page.waitForFunction(()=>window.scrollY>100,null,{timeout:5000});
            if(!await bubble.isVisible())throw new Error('Cookie notice must remain available while scrolling');
            await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
            await page.waitForFunction(()=>window.scrollY<5,null,{timeout:5000});
            }
          }
          await cookieButton.click();
          await page.waitForTimeout(300);
          if(brandPreviewCandidate&&!bellaris&&url.pathname==='/')await assertCookieChoices(page);
          if(runtimeScope==='aria-visual'){
            if(!revisedLead)throw new Error('Visual scope requires the current LEAD fixture');
            await assertCampaignContentFlow(page,{visualOnly:true});
            results.push({engine,restricted,route:url.pathname,scope:'aria-visual',status:'PASS'});
            console.log('PASS LEAD visual geometry and chat surface '+engine);continue;
          }
          if(revisedLead) await assertCampaignContentFlow(page,{trackedEvents:restricted?null:trackedEvents});
          // Candidate-only regression for the three unified Chvostíkovo galleries.
          // Production-baseline CI keeps testing its already published version.
          if (!bellaris && !restricted && !revisedLead && new URL(base).hostname === '127.0.0.1') {
            const verifyLightbox = async (fullResolution = false) => {
              const modal = page.locator('[data-photo-lightbox]');
              await modal.waitFor({state:'visible'});
              if (fullResolution) {
                await page.waitForFunction(() => {
                  const image=document.querySelector('[data-photo-lightbox-image]');
                  return image && image.complete && image.naturalWidth >= 1100 && image.naturalHeight >= 1500;
                },null,{timeout:5000});
              }
              const measured = await modal.evaluate(node => {
                const photo = node.querySelector('[data-photo-lightbox-image]');
                const close = node.querySelector('[data-photo-lightbox-close]');
                const left = node.querySelector('[data-photo-lightbox-prev]');
                const right = node.querySelector('[data-photo-lightbox-next]');
                if (!photo || !close || !left || !right) return {missing:true};
                const img=photo.getBoundingClientRect(), x=close.getBoundingClientRect();
                const prev=left.getBoundingClientRect(), next=right.getBoundingClientRect();
                return {
                  src:photo.getAttribute('src'),
                  w:img.width,h:img.height,naturalWidth:photo.naturalWidth,naturalHeight:photo.naturalHeight,
                  dx:Math.abs(img.right-x.right),dy:x.top-img.top,
                  arrows:[prev.width,next.width],
                  centers:[Math.abs(prev.top+prev.height/2-img.top-img.height/2),Math.abs(next.top+next.height/2-img.top-img.height/2)],
                  gesture:getComputedStyle(node.querySelector('[data-photo-lightbox-frame]')).touchAction,
                  lock:document.body.style.overflow==='hidden'
                };
              });
              if (measured.missing || !measured.lock || measured.w < 100 ||
                  (fullResolution && (measured.h < 100 || measured.naturalWidth < 1100 || measured.naturalHeight < 1500)) ||
                  measured.gesture!=='pan-y' || measured.dx>18 ||
                  measured.dy<0 || measured.dy>50 ||
                  measured.arrows.some(w=>w>42) ||
                  (measured.naturalWidth > 0 && measured.centers.some(y=>y>14)))
                throw new Error('Photo controls must be small and anchored to photo: '+JSON.stringify(measured));
              if (fullResolution && !measured.src.includes('-full'))
                throw new Error('User photo modal must load full resolution, not thumbnail: '+measured.src);
              await modal.locator('[data-photo-lightbox-next]').click();
              const next=await modal.locator('[data-photo-lightbox-image]').getAttribute('src');
              if (next===measured.src) throw new Error('Next photo arrow did not advance gallery');
              await page.keyboard.press('ArrowLeft');
              await page.waitForFunction(initial=>document.querySelector('[data-photo-lightbox-image]')?.getAttribute('src')===initial,measured.src,{timeout:2500});
              // Dispatch an actual TouchEvent sequence in both Chromium and WebKit:
              // horizontal swipe must advance, vertical scrolling must not be hijacked.
              await modal.locator('[data-photo-lightbox-frame]').evaluate(frame => {
                // WebKit's desktop Playwright driver rejects the native Touch
                // constructor. Dispatch touch event types with array-shaped
                // TouchLists, matching the successful stand pinch regression.
                const emit=(name,touches,changed)=>{
                  const event=new Event(name,{bubbles:true,cancelable:true});
                  Object.defineProperty(event,'touches',{value:touches});
                  Object.defineProperty(event,'changedTouches',{value:changed});
                  frame.dispatchEvent(event);
                };
                const before={clientX:260,clientY:360},after={clientX:80,clientY:364};
                emit('touchstart',[before],[before]);
                emit('touchend',[],[after]);
              });
              await page.waitForFunction(initial=>document.querySelector('[data-photo-lightbox-image]')?.getAttribute('src')!==initial,measured.src,{timeout:2500});
              await modal.locator('[data-photo-lightbox-close]').click();
              await modal.waitFor({state:'hidden'});
              if (await page.evaluate(()=>document.body.style.overflow==='hidden'))
                throw new Error('Photo modal leaked body scroll lock');
            };
            if (isAriaPage) {
              const isPaidCarousel = url.pathname === '/psia-skolka-kosice/';
              if (isPaidCarousel) {
                // HERO-MOBILE-01: move the *existing moving carousel* under hero,
                // not the unrelated static mosaic. The two approved former
                // teaser photos appear once in the first set, and retain their
                // original hi-res files in the lightbox.
                const gallery = page.locator('#lead-photo-carousel [data-gesture-track="photos"]');
                const highlights = gallery.locator(':scope > div:first-child [data-aria-lead-highlight]');
                if (await gallery.count() !== 1 ||
                    await page.locator('[data-aria-review-photo]').count() !== 0 ||
                    await page.locator('#aria-mosaic').count() !== 1 ||
                    await highlights.count() !== 2)
                  throw new Error('Paid LEAD must have one moved moving carousel and two unique teaser highlights');
                for (const [n, expected] of [['1', 'lead-review-border-collies'], ['2', 'lead-review-retrievers-aussie']]) {
                  const photo = highlights.filter({has:page.locator('img')}).filter({has:page.locator('img[src*="' + expected + '"]')});
                  if (await photo.count() !== 1 ||
                      await photo.getAttribute('data-aria-lead-highlight') !== n)
                    throw new Error('Missing or duplicated approved original teaser inside moving carousel: ' + expected);
                }
                const layout = await page.evaluate(() => {
                  const hero = document.querySelector('section.hero-safe-top');
                  const heading = hero?.querySelector('h1')?.getBoundingClientRect();
                  const badge = hero?.querySelector('[data-aria-service-group]')?.getBoundingClientRect();
                  const reviews = document.querySelector('#recenzie')?.getBoundingClientRect();
                  const gallery = document.querySelector('#lead-photo-carousel');
                  const track = gallery?.querySelector('[data-gesture-track="photos"]');
                  const form = document.querySelector('#aria-hero-form')?.getBoundingClientRect();
                  // The section shell can start near the fixed dock while the
                  // interactive form inside it must remain below the dock.
                  const formContent = document.querySelector('#aria-hero-form [data-lead-step-form]')?.getBoundingClientRect();
                  const dock = document.querySelector('[data-aria-guide]');
                  const cards = [...(track?.querySelectorAll(':scope > div:first-child button') ?? [])];
                  const highRes = cards.filter(card => card.hasAttribute('data-aria-lead-highlight'));
                  const gr = gallery?.getBoundingClientRect(), tr = track?.getBoundingClientRect();
                  const formNode = document.querySelector('#aria-hero-form');
                  const cta = hero?.querySelector('[data-aria-lead-hero-cta]')?.getBoundingClientRect();
                  const description = hero?.querySelector('[data-lead-hero-photos]')?.getBoundingClientRect();
                  const inner = formNode?.querySelector('[data-lead-inline-card]');
                  const lower = document.querySelector('#aria-first-visit-form .form-liquid-surface');
                  const ctaNode = hero?.querySelector('[data-aria-lead-hero-cta]');
                  const badgeNode = hero?.querySelector('[data-aria-service-badge]');
                  const dockNode = document.querySelector('[data-aria-dock]');
                  const liquidProperties = (node) => {
                    if (!node) return null;
                    const css = getComputedStyle(node);
                    return { fill: css.backgroundColor, image: css.backgroundImage,
                      border: css.borderTopColor, borderWidth: css.borderTopWidth,
                      shadow: css.boxShadow, filter: css.backdropFilter || css.webkitBackdropFilter };
                  };
                  const upperStyle = liquidProperties(inner);
                  const lowerStyle = liquidProperties(lower);
                  const liquidGlass = node => {
                    const css = node ? getComputedStyle(node) : null;
                    return !!css && css.backgroundColor.startsWith('rgba(') &&
                      ((css.backdropFilter || '').includes('blur(') || (css.webkitBackdropFilter || '').includes('blur('));
                  };
                  const heroDogs = formNode?.querySelector('[data-aria-hero-form-dogs]');
                  const firstVisitDogs = document.querySelector('#aria-first-visit-form [data-aria-first-visit-dogs]');
                  return {
                    width: window.innerWidth,
                    cardCount: cards.length, highlightCount: highRes.length,
                    headingBottom: heading?.bottom, badgeTop: badge?.top,
                    reviewBottom: reviews?.bottom, galleryTop: gr?.top, trackTop: tr?.top, trackBottom: tr?.bottom,
                    heroBottom: hero?.getBoundingClientRect().bottom,
                    menuBottom: dock?.getBoundingClientRect().bottom,
                    formHidden: !!formNode?.hidden, formTop: form?.top, formContentTop: formContent?.top, formBottom: form?.bottom,
                    ctaTop: cta?.top, ctaBottom: cta?.bottom, descBottom: description?.bottom,
                    matchingFormStyles: !!upperStyle && !!lowerStyle &&
                      Object.keys(upperStyle).every(k => upperStyle[k] === lowerStyle[k]) &&
                      !formNode.querySelector('div.rounded-4xl'),
                    dogCrownMatches: !!heroDogs && !!firstVisitDogs &&
                      heroDogs.querySelector('img')?.getAttribute('src') === firstVisitDogs.querySelector('img')?.getAttribute('src') &&
                      !!heroDogs.querySelector('[data-crown-ground]'),
                    liquidBadge: liquidGlass(badgeNode) && getComputedStyle(badgeNode).color === 'rgb(38, 50, 43)',
                    liquidCta: getComputedStyle(ctaNode).backgroundColor === 'rgb(255, 164, 20)' && getComputedStyle(ctaNode).color === 'rgb(38, 50, 43)' && getComputedStyle(ctaNode,'::after').backgroundColor === 'rgba(0, 0, 0, 0)' &&
                      cta.width >= 225 && cta.width <= 300 &&
                      ctaNode.getAttribute('aria-controls') === 'lead-pricing' && !ctaNode.getAttribute('aria-haspopup'),
                    liquidDock: liquidGlass(dockNode) &&
                      !!dockNode.querySelector('[data-aria-interest-cta]'),
                    fixed: dock ? getComputedStyle(dock).position === 'fixed' && !hero.contains(dock) : false,
                    reviewSpacing: parseFloat(getComputedStyle(hero?.querySelector('[data-aria-lead-review-spacing]')).marginTop),
                  };
                });
                if (!layout.fixed || layout.cardCount !== 20 || layout.highlightCount !== 2 ||
                    layout.badgeTop < layout.headingBottom + 8 ||
                    layout.ctaTop < layout.descBottom - 1 || layout.ctaBottom > layout.reviewBottom ||
                    !layout.matchingFormStyles || !layout.dogCrownMatches ||
                    !layout.liquidBadge || !layout.liquidCta || !layout.liquidDock ||
                    layout.galleryTop < layout.heroBottom - 8 || layout.trackTop < layout.heroBottom - 8 ||
                    (!layout.formHidden && (layout.formTop < layout.reviewBottom + 12 ||
                      layout.galleryTop < layout.formBottom - 8)))
                  throw new Error('Paid photo hero → amber liquid CTA → matching visit form + glass dock regressed: ' + JSON.stringify(layout));
                if (layout.width < 640 && (layout.reviewSpacing < 24 || layout.reviewSpacing > 36))
                  throw new Error('Approved mobile review spacing regressed: ' + JSON.stringify(layout));
                await highlights.first().scrollIntoViewIfNeeded();
                await highlights.first().click();
                await verifyLightbox(true);
                // Paid LEAD has both the original moving carousel AND the restored
                // two-column mosaic, which must open higher-res copies of the SAME
                // eight Wix gallery asset IDs. No new photos or static carousel clones.
                const mosaic = page.locator('#aria-mosaic');
                const tiles = mosaic.locator('button[aria-label^="Otvoriť fotografiu"]');
                if (await tiles.count() !== 8 ||
                    !await mosaic.getByRole('heading', {name:'Kde bude váš psík počas dňa?'}).count())
                  throw new Error('Paid LEAD mosaic must restore all eight approved photos below Prečo Chvostíkovo');
                const photoQuality = await mosaic.evaluate(el => {
                  const images = [...el.querySelectorAll('button img')];
                  return images.length === 8 && images.every(img =>
                    img.getAttribute('src')?.includes('/w_1600,h_1600,al_c,q_92,enc_auto/') &&
                    img.getAttribute('srcset')?.includes('/w_900,h_900,al_c,q_85,enc_auto/') &&
                    img.getAttribute('srcset')?.includes('/w_1600,h_1600,al_c,q_92,enc_auto/'));
                });
                if (!photoQuality) throw new Error('Restored mosaic must retain original photo IDs with 900w/1600w responsive CDN renditions');
                await tiles.first().scrollIntoViewIfNeeded();
                await tiles.first().click();
                await verifyLightbox();
              } else {
                const cards = page.locator('[data-aria-review-photo]');
                if (await cards.count() !== 2) throw new Error('Aria preview must retain two standalone teaser photos');
                await cards.first().scrollIntoViewIfNeeded();
                await page.waitForFunction(() => [...document.querySelectorAll('[data-aria-review-photo] img')]
                  .every(img => img.complete && img.naturalWidth >= 640 && img.naturalHeight >= 850),
                  null, {timeout:5000});
                await cards.first().click();
                await verifyLightbox(true);
                const mosaic = page.locator('#aria-mosaic button[aria-label^="Otvoriť fotografiu"]');
                await mosaic.first().scrollIntoViewIfNeeded();
                await mosaic.first().click();
                await verifyLightbox();
              }
            }
            if (url.pathname==='/' || isAriaPage) {
              const moving=page.locator('[data-gesture-track="photos"]').first();
              await activateMovingDaycarePhoto(moving);
              await verifyLightbox();
            }
            if (url.pathname==='/') {
              const previous=page.url();const facilities=page.locator('#priestory a[href="/priestory-skolky/"]');await centerFixtureControl(facilities);await facilities.click();await page.waitForURL(/\/priestory-skolky\/$/);const gallery=page.locator('[data-approach-space-group] button[aria-label^="Otvoriť fotografiu"]').first();await gallery.scrollIntoViewIfNeeded();await gallery.click();await verifyLightbox();await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(previous);await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
            }
            await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
          }

          if (!bellaris && (isAriaPage || isPuppyPage)) {
            const restoredScroll = await page.evaluate(() => ({
              rootOverflow: document.documentElement.style.overflow,
              bodyPosition: document.body.style.position,
            }));
            if (restoredScroll.rootOverflow === 'hidden' || restoredScroll.bodyPosition === 'fixed')
              throw new Error('Cookie scroll lock was not restored after saving preferences');
          }
          if (!bellaris && !restricted && ['/', '/psia-skolka-kosice/', '/test-aria/', '/en/dog-daycare-kosice/'].includes(url.pathname)) {
            const previousReviewScroll=await page.evaluate(()=>window.scrollY);
            try{await assertReviewExcerpts(page, url);}
            finally{await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),previousReviewScroll);}
          }

          if (!bellaris && isAriaPage && !restricted && !revisedLead) {
            // Desktop release regression: phone and desktop must share the same
            // approved liquid copy, paired photographs and stable Aria panels.
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 420); });
            await page.waitForTimeout(140);
            const desktop = await page.evaluate(() => {
              const rect = selector => document.querySelector(selector)?.getBoundingClientRect();
              const photos = window.location.pathname === '/psia-skolka-kosice/'
                ? [...document.querySelectorAll('#lead-photo-carousel [data-gesture-track="photos"] > div:first-child button')].slice(0, 2)
                : [...document.querySelectorAll('[data-aria-review-gap-photos] [data-aria-review-photo]')];
              const badge = rect('[data-aria-service-badge]');
              const crown = rect('[data-aria-hero-dogs] [aria-hidden="true"]');
              const text = document.querySelector('[data-aria-hero-description]');
              const team = document.querySelector('[data-hero-benefits]');
              const teamBounds = team?.getBoundingClientRect();
              return {
                photoHero:document.querySelectorAll('[data-lead-hero-photo]').length===2&&!document.querySelector('.lead-brand-live [data-aria-hero-description],.lead-brand-live [data-aria-hero-dogs]'),
                heroHeader: !!document.querySelector('header.fixed'),
                photos: photos.length,
                visiblePhotos: photos.filter(photo => {
                  const bounds = photo.getBoundingClientRect();
                  return bounds.width >= 140 && bounds.height >= 110 && getComputedStyle(photo).display !== 'none';
                }).length,
                dogsWidth: crown?.width ?? 0,
                dogsTouchBadge: !!badge && !!crown && Math.abs(crown.bottom - badge.top) <= 3,
                liquid: !!text && (window.location.pathname === '/psia-skolka-kosice/'
                  ? getComputedStyle(text).backgroundImage === 'none'
                  : getComputedStyle(text).backgroundImage.includes('radial-gradient')) &&
                  parseFloat(getComputedStyle(text).borderTopLeftRadius) >= 15,
                about: window.location.pathname === '/psia-skolka-kosice/'
                  ? !!document.querySelector('#aria-about [data-hero-benefits]') && !!document.querySelector('#aria-about [data-safety-certificates]') &&
                    ![...document.querySelectorAll('#aria-about h2')].some(h => h.textContent?.includes('Viac o nás a našej škôlke')) &&
                    !document.body.textContent.includes('Viac o nás a našej škôlke')
                  : !!document.querySelector('#aria-about') && document.querySelectorAll('#aria-about p').length >= 2,
                teamPills: team?.children.length ?? 0,
                teamContained: !!teamBounds && [...team.children].every(pill => {
                  const bounds = pill.getBoundingClientRect();
                  return bounds.left >= teamBounds.left - 2 && bounds.right <= teamBounds.right + 2 &&
                    bounds.bottom <= teamBounds.bottom + 2;
                }),
                sliderStyle: getComputedStyle(document.querySelector('.aria-puppy-range')).appearance,
              };
            });
            if (desktop.heroHeader || desktop.photos !== 2 || desktop.visiblePhotos !== 2 ||
                (url.pathname === '/psia-skolka-kosice/' ? !desktop.photoHero : (desktop.dogsWidth < 390 || !desktop.dogsTouchBadge || !desktop.liquid)) ||
                !desktop.about || desktop.teamPills !== 3 || !desktop.teamContained ||
                desktop.sliderStyle !== 'none')
              throw new Error('Desktop lead diverges from responsive contract: ' + JSON.stringify(desktop));
            const ariaDesktop = page.locator('[data-aria-guide]');
            const beforeOpen = await page.locator('[data-aria-service-badge]').evaluate(el => el.getBoundingClientRect().left);
            if (url.pathname === '/psia-skolka-kosice/') {
              const bubbleGeometry = await ariaDesktop.locator('[data-aria-speech]').evaluate(el => {
                const rect = el.getBoundingClientRect();
                const face = document.querySelector('[data-aria-dock] img[alt^="Aria"]')?.getBoundingClientRect();
                const textRect = el.querySelector('p')?.getBoundingClientRect();
                return {
                  bubbleLeft: rect.left, bubbleRight: rect.right,
                  width: rect.width, height: rect.height,
                  faceRight: face?.right ?? -1,
                  textLeft: textRect?.left ?? -1,
                  textSize: parseFloat(getComputedStyle(el.querySelector('p') ?? el).fontSize),
                };
              });
              if (bubbleGeometry.width < 420 || bubbleGeometry.height < 68 ||
                  bubbleGeometry.textSize < 16 ||
                  (bubbleGeometry.bubbleLeft - bubbleGeometry.faceRight < 2 || bubbleGeometry.bubbleLeft - bubbleGeometry.faceRight > 5) ||
                  bubbleGeometry.faceRight > bubbleGeometry.textLeft - 26 ||
                  await page.locator('#lead-section-menu').count())
                throw new Error('Paid desktop Aria must be large with portrait clear of speech and no page menu: ' +
                  JSON.stringify(bubbleGeometry));
              const nav = ariaDesktop.locator('[data-aria-section-navigation="true"]');
              if (await nav.locator('button').count() !== 5 || await ariaDesktop.locator('[data-aria-panel]').count())
                throw new Error('Paid LEAD should have five in-page shortcuts and no floating panel');
              for (const [label,id] of [['O nás','aria-about'],['Cenník škôlky','lead-pricing'],
                ['Podmienky prijatia','lead-requirements'],['Mám záujem o škôlku','aria-hero-form']]) {
                if (!await page.locator('#'+id).count()) throw new Error('Missing paid scroll target '+id);
                await nav.getByRole('button',{name:label,exact:true}).click();
                const activeKey=id==='aria-about'?'about':id==='lead-pricing'?'pricing':id==='lead-requirements'?'requirements':'interest';
                await page.waitForFunction(key=>document.querySelector('[data-lead-nav-key="'+key+'"]')?.getAttribute('aria-current')==='location',activeKey,{timeout:5000});
                if (await ariaDesktop.locator('[data-aria-panel]').count())
                  throw new Error('Paid section shortcut must not open a floating panel');
              }
              const menuButton = nav.getByRole('button',{name:'Otvoriť menu',exact:true});
              await menuButton.click();
              if (!await ariaDesktop.locator('[data-aria-panel="menu"]').isVisible() ||
                  await menuButton.getAttribute('aria-expanded') !== 'true')
                throw new Error('Paid Menu must use existing accessible popover, not added page grid');
              await menuButton.click();
              if (await ariaDesktop.locator('[data-aria-panel]').count())
                throw new Error('Paid Menu must close on the second click');
              // APP-01: about begins at the actual team photo, not repeated content.
              await nav.getByRole('button',{name:'O nás',exact:true}).click();
              await page.waitForFunction(() => {
                const target = document.getElementById('aria-about');
                if (!target) return false;
                const top = target.getBoundingClientRect().top;
                return top > 62 && top < 112;
              }, null, {timeout: 9000});
              if (!await page.locator('#aria-about img[alt*="Majitelia"]').isVisible() ||
                  await nav.getByRole('button',{name:'O nás'}).locator('svg').count() !== 1)
                throw new Error('Paid about navigation must lead to the owners photo with outline icon');
              await page.waitForTimeout(1000);
              // APP-01: reproduce the exact screenshot scenario at the footer,
              // after Aria changes from intro to contact. A valid SVG path alone
              // does not prove the balloon does not cover the portrait.
              await page.evaluate(() => {
                document.documentElement.style.scrollBehavior = 'auto';
                window.scrollTo(0, document.documentElement.scrollHeight);
              });
              await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'contact', null, {timeout: 6000});
              await page.waitForFunction(() => document.querySelector('[data-aria-speech]')?.getAttribute('data-aria-outline-ready') === 'true');
              const footerBubble = await page.evaluate(() => {
                const speech = document.querySelector('[data-aria-speech]');
                const bubble = speech.getBoundingClientRect();
                const head = document.querySelector('[data-aria-dock] img[alt^="Aria"]').getBoundingClientRect();
                const dock = document.querySelector('[data-aria-dock]').getBoundingClientRect();
                const tipX = Number(speech.querySelector('svg[data-aria-tail]')?.dataset.tipX);
                return {
                  headGap: bubble.left - head.right,
                  dockGap: dock.top - bubble.bottom,
                  width: bubble.width,
                  right: bubble.right,
                  viewport: window.innerWidth,
                  tipX,
                };
              });
              if ((footerBubble.headGap < 2 || footerBubble.headGap > 5) || footerBubble.dockGap < 8 ||
                  footerBubble.width < 455 || footerBubble.right > footerBubble.viewport - 8 ||
                  footerBubble.tipX >= -8)
                throw new Error('Paid desktop footer speech overlaps head or dock: '+JSON.stringify(footerBubble));
              // Tablet formerly inherited only sm:pl-112px while its portrait
              // was centered in a much narrower dock. Guard this breakpoint.
              await page.setViewportSize({width:768, height:900});
              await page.evaluate(() => window.scrollTo(0,0));
              await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'intro', null, {timeout:6000});
              const tabletSpeech = await page.evaluate(() => {
                const bubble = document.querySelector('[data-aria-speech]').getBoundingClientRect();
                const head = document.querySelector('[data-aria-dock] img[alt^="Aria"]').getBoundingClientRect();
                const dock = document.querySelector('[data-aria-dock]').getBoundingClientRect();
                return {headGap: bubble.left-head.right, dockGap: dock.top-bubble.bottom,
                  left:bubble.left, right:bubble.right,viewport:window.innerWidth};
              });
              if ((tabletSpeech.headGap < 2 || tabletSpeech.headGap > 5) || tabletSpeech.dockGap < 8 ||
                  tabletSpeech.left < 0 || tabletSpeech.right > tabletSpeech.viewport)
                throw new Error('Paid tablet speech overlaps Aria head or dock: '+JSON.stringify(tabletSpeech));
             } else if (paidTest) {
              // Approved replacement: TEST now uses the current paid launcher.
              if(await ariaDesktop.locator('[data-aria-section-navigation]').count() ||
                 !await ariaDesktop.locator('[data-aria-bubble-question="pricing"]').isVisible() ||
                 !await ariaDesktop.locator('[data-aria-bubble-question="requirements"]').isVisible())
                throw Error('TEST desktop must reuse the two paid Aria choices');
            } else for (const [name, panel] of [['Otvoriť menu', 'menu'], ['Cenník škôlky', 'pricing'], ['Podmienky prijatia', 'requirements']]) {
              await ariaDesktop.getByRole('button', { name }).click();
              await ariaDesktop.locator('[data-aria-panel="' + panel + '"]').waitFor({ state: 'visible' });
              const afterOpen = await page.locator('[data-aria-service-badge]').evaluate(el => el.getBoundingClientRect().left);
              if (Math.abs(beforeOpen - afterOpen) > 1)
                throw new Error('Aria ' + panel + ' shifted the desktop document by ' + (afterOpen - beforeOpen) + 'px');
              if (panel === 'menu') {
                const wordmark = ariaDesktop.locator('[data-aria-menu-logo]');
                if (!await wordmark.isVisible())
                  throw new Error('Lead menu missing Chvostikovo wordmark');
              }
              await ariaDesktop.getByRole('button', { name: 'Zavrieť panel Arie' }).click();
              if (await page.evaluate(() => document.documentElement.style.overflow === 'hidden'))
                throw new Error('Aria panel did not restore page scrolling');
            }
            await page.evaluate(() => window.scrollTo(0, 0));
            if (url.pathname === '/test-aria/')
              await page.waitForTimeout(1650); // Let short-lived consent-saved notice clear before visual snapshots.
            for (const width of [320, 375, 390, 430]) {
              // Stop the previous smooth scroll without navigating: this fixture
              // explicitly clears localStorage on every fresh navigation to
              // test first-visit consent, so reload would reopen the cookie modal.
              await page.setViewportSize({ width, height: 844 });
              await page.evaluate(() => {
                document.documentElement.style.scrollBehavior = 'auto';
                document.body.style.scrollBehavior = 'auto';
                window.scrollTo(0, 0);
              });
              await page.waitForTimeout(160);
              await page.evaluate(() => window.scrollTo(0, 0));
              const aria = page.locator('[data-aria-guide]');
              await aria.waitFor({ state: 'visible' });
              // Calm first fold: form remains below the opening viewport, while
              // the fixed Aria dock has only a modest 90–160px post-review gap.
              // Google proof must remain a single row at 320–430px.
              const firstFold = await page.evaluate(() => {
                if(location.pathname==='/psia-skolka-kosice/'){
                  const hero=document.querySelector('section.hero-safe-top'), title=hero.querySelector('h1'), badge=hero.querySelector('[data-aria-service-badge]');
                  const frame=hero.querySelector('[data-lead-hero-photos]'), photos=[...hero.querySelectorAll('[data-lead-hero-photo]')], images=photos.map(el=>el.querySelector('img'));
                  const cta=hero.querySelector('[data-aria-lead-hero-cta]'), reviews=hero.querySelector('#recenzie'), proof=reviews?.querySelector('[data-aria-review-proof]');
                  const guide=document.querySelector('[data-aria-guide]'), form=document.getElementById('aria-hero-form'), carousel=document.getElementById('lead-photo-carousel');
                  const about=document.getElementById('aria-caretakers'), aboutHeading=about?.querySelector('h2'), benefits=about?.querySelector('[data-hero-benefits]');
                  if(!title||!badge||!frame||photos.length!==2||!cta||!reviews||!proof||!guide||!form||!carousel||!aboutHeading||!benefits)return {paidHero:true,checks:{elements:false}};
                  const t=title.getBoundingClientRect(),b=badge.getBoundingClientRect(),f=frame.getBoundingClientRect(),c=cta.getBoundingClientRect(),v=reviews.getBoundingClientRect(),q=proof.getBoundingClientRect();
                  const rects=photos.map(el=>el.getBoundingClientRect()), dockOffset=innerHeight-guide.getBoundingClientRect().bottom;
                  const reviewCard=reviews.querySelector('[data-review-card]:not([data-review-loop-copy] *)'),track=reviews.querySelector('[data-gesture-track="reviews"]');
                  return {paidHero:true,floatingDockBottomOffset:dockOffset,checks:{
                    photoAssets:images[0]?.getAttribute('src')?.includes('lead-hero-user-1')&&images[1]?.getAttribute('src')?.includes('lead-hero-user-2')&&images.every(img=>!!img.alt.trim()&&img.complete&&img.naturalWidth>0),
                    responsivePhotoSources:images.every((img,index)=>{
                      const selected=new URL(img.currentSrc,location.href);
                      const source=img.getAttribute('srcset')?.split(',').map(part=>part.trim().split(/\s+/)).find(([url])=>new URL(url,location.href).href===selected.href);
                      const fullWidth=index===0?1021:959;
                      const rawWidth=Number(source?.[1]?.replace(/w$/,''));
                      return selected.origin===location.origin&&selected.pathname.includes('lead-hero-user-'+(index+1)+'-')&&
                        rawWidth>=Math.min(fullWidth,Math.ceil(Math.max(rects[index].width,rects[index].height*fullWidth/1280)*devicePixelRatio))&&
                        img.getAttribute('width')===String(fullWidth)&&img.getAttribute('height')==='1280'&&getComputedStyle(img).objectFit==='cover'&&
                        (index!==0||img.getAttribute('fetchpriority')==='high');
                    }),
                    minimalCopy:!hero.querySelector('[data-aria-hero-description],[data-aria-hero-dogs]'),
                    order:b.top>=t.bottom+8&&f.top>=b.bottom+8&&c.top>=f.bottom+8&&v.top>=c.bottom+8,
                    paired:Math.abs(rects[0].top-rects[1].top)<=2&&Math.abs(rects[0].width-rects[1].width)<=2&&rects[0].right<=rects[1].left&&rects.every(r=>r.left>=0&&r.right<=innerWidth+1&&r.height>=110),
                    fitting:title.scrollWidth<=title.clientWidth+2&&badge.scrollWidth<=badge.clientWidth+2&&cta.scrollWidth<=cta.clientWidth+2&&c.height>=44,
                    proof:q.left>=0&&q.right<=innerWidth+1&&q.height<=parseFloat(getComputedStyle(proof).lineHeight)*1.55&&proof.scrollWidth<=proof.clientWidth+2,
                    reviews:!!reviewCard&&!!track&&getComputedStyle(reviews).overflowY!=='hidden'&&getComputedStyle(reviewCard).boxShadow!=='none',
                    fixedDock:getComputedStyle(guide).position==='fixed'&&dockOffset>=6&&dockOffset<=54,
                    controlledChat:cta.getAttribute('aria-controls')==='lead-pricing'&&!cta.getAttribute('aria-haspopup')&&cta.textContent.trim()==='Spoznajte našu škôlku'&&!form.hidden,
                    carouselOrder:carousel.getBoundingClientRect().top>=(form.hidden?hero.getBoundingClientRect().bottom:form.getBoundingClientRect().bottom)-8,
                    caretakers:benefits.children.length===3&&aboutHeading.scrollWidth<=aboutHeading.clientWidth+2,
                    crownInForm:!!form.querySelector('[data-crown-ground]')&&!!document.querySelector('#aria-first-visit-form [data-crown-ground]')
                  }};
                }
                const form = document.getElementById('aria-hero-form');
                const reviews = document.getElementById('recenzie');
                const proof = reviews?.querySelector('[data-aria-review-proof]');
                const hero = document.querySelector('section.hero-safe-top');
                const content = hero?.querySelector('[data-aria-hero-content]');
                const topSpacer = hero?.querySelector('[data-aria-intro-top-space]');
                const headline = hero?.querySelector('h1');
                const serviceBadge = hero?.querySelector('[data-aria-service-badge]');
                const heroDogs = hero?.querySelector('[data-aria-hero-dogs] img');
                const crown = hero?.querySelector('[data-aria-hero-dogs] [aria-hidden="true"]');
                const serviceGroup = hero?.querySelector('[data-aria-service-group]');
                const description = hero?.querySelector('[data-aria-hero-description]');
                const spacer = window.location.pathname === '/psia-skolka-kosice/'
                  ? document.querySelector('[data-aria-lead-photos]')
                  : hero?.querySelector('[data-aria-intro-space]');
                const caretakers = document.getElementById('aria-caretakers');
                const caretakerHeading = caretakers?.querySelector('h2');
                const relocatedBenefits = caretakers?.querySelector('[data-hero-benefits]');
                const caretakersPhoto = caretakers?.querySelector('img');
                const firstVisitDogs = document.querySelector('#aria-first-visit-form [data-aria-first-visit-dogs] img');
                if (!form || !reviews || !proof || !hero || !content || !topSpacer ||
                    !headline || !serviceBadge || !heroDogs || !crown || !serviceGroup ||
                    !description || !spacer || !caretakerHeading || !relocatedBenefits ||
                    !caretakersPhoto || !firstVisitDogs) return { missing: true };
                const rect = proof.getBoundingClientRect();
                const badgeRect = serviceBadge.getBoundingClientRect();
                const crownRect = crown.getBoundingClientRect();
                const descriptionRect = description.getBoundingClientRect();
                const reviewsRect = reviews.getBoundingClientRect();
                // The public carousel has real indexed pairs and inert copies; the
                // isolated TEST route still uses the original unpaired track.
                const reviewCard = reviews.querySelector('[data-review-pair="0"] figure') ?? reviews.querySelector('figure');
                const reviewCardRect = reviewCard?.getBoundingClientRect();
                const headlineRect = headline.getBoundingClientRect();
                const caretakerHeadingRect = caretakerHeading.getBoundingClientRect();
                const caretakerHeadingLine = parseFloat(getComputedStyle(caretakerHeading).lineHeight);
                const contentTop = content.getBoundingClientRect().top;
                const reviewsBottom = reviews.getBoundingClientRect().bottom;
                const paidCarousel = window.location.pathname === '/psia-skolka-kosice/';
                const formIsHidden = paidCarousel && form.hidden;
                const formTop = formIsHidden ? hero.getBoundingClientRect().bottom : form.getBoundingClientRect().top;
                const formContentTop = formIsHidden
                  ? window.innerHeight // no interactive form exists in the rendered flow while hidden
                  : form.querySelector('[data-lead-step-form]')?.getBoundingClientRect().top;
                const reviewBottom = reviews.getBoundingClientRect().bottom;
                const newPhotos = paidCarousel
                  ? document.querySelector('#lead-photo-carousel [data-gesture-track="photos"]')
                  : hero.querySelector('[data-aria-review-gap-photos]');
                const photoCards = paidCarousel
                  ? [...(newPhotos?.querySelectorAll(':scope > div:first-child button') ?? [])].slice(0, 2)
                  : [...(newPhotos?.querySelectorAll('[data-aria-review-photo]') ?? [])];
                const photoImages = paidCarousel
                  ? [...(newPhotos?.querySelectorAll(':scope > div:first-child [data-aria-lead-highlight] img') ?? [])]
                  : photoCards.map(card => card.querySelector('img'));
                const photoRects = photoCards.map(card => card.getBoundingClientRect());
                const photoFrame = newPhotos?.getBoundingClientRect();
                const floatingGuide = document.querySelector('[data-aria-guide]');
                const floatingDock = floatingGuide?.querySelector('[data-aria-dock]');
                const floatingBubble = floatingGuide?.querySelector('[data-aria-speech]');
                const reviewTrack = reviews.querySelector('[data-gesture-track="reviews"]');
                const lineHeight = parseFloat(getComputedStyle(proof).lineHeight);
                return {
                  missing: false,
                  formTop,
                  formContentTop,
                  formIsHidden,
                  reviewGap: formTop - reviewBottom,
                  photoCount: photoCards.length,
                  floatingDockFixed: !!floatingGuide && getComputedStyle(floatingGuide).position === 'fixed' && !hero.contains(floatingGuide),
                  floatingDockBottomOffset: floatingGuide ? window.innerHeight - floatingGuide.getBoundingClientRect().bottom : -1,
                  floatingReviewGap: floatingBubble && reviewCardRect ? floatingBubble.getBoundingClientRect().top - reviewCardRect.bottom : -1,
                  heroTopGap: headlineRect.top,
                  heroBalancedGaps: window.location.pathname !== '/psia-skolka-kosice/' ||
                    window.innerWidth < 375 || window.innerWidth > 430 ||
                    (!!floatingBubble && !!reviewCardRect &&
                      headlineRect.top >= 40 &&
                      floatingBubble.getBoundingClientRect().top - reviewCardRect.bottom >= 35 &&
                      Math.abs(headlineRect.top -
                        (floatingBubble.getBoundingClientRect().top - reviewCardRect.bottom)) <=
                        Math.max(56, window.innerHeight * 0.08)),
                  softenedShadowRoom: reviewTrack && reviewCardRect ? reviewTrack.getBoundingClientRect().bottom - reviewCardRect.bottom : -1,
                   raisedReview: window.location.pathname !== '/psia-skolka-kosice/' ||
                     (!!reviewCard && getComputedStyle(reviewCard).borderTopWidth === '1px' &&
                      getComputedStyle(reviewCard).boxShadow.includes('rgba(') &&
                      parseFloat(getComputedStyle(reviewTrack).paddingTop) >= 9),
                  reviewLinkSize: parseFloat(getComputedStyle(reviewCard?.querySelector('button') || reviews).fontSize),
                  photoApprovedAssets: photoImages.length === 2 &&
                    !!photoImages[0]?.getAttribute('src')?.includes('lead-review-border-collies') &&
                    !!photoImages[1]?.getAttribute('src')?.includes('lead-review-retrievers-aussie') &&
                    photoImages.every(img => !!img?.getAttribute('alt')?.trim()) &&
                    photoImages[0]?.getAttribute('src') !== photoImages[1]?.getAttribute('src'),
                  paidPhotosBelowFloatingDock: !paidCarousel ||
                    (!!photoFrame && !!floatingGuide && formTop >= reviewsBottom + 8 &&
                     formTop >= window.innerHeight - 24 &&
                     Number.isFinite(formContentTop) &&
                     (formIsHidden
                       ? Math.abs(hero.getBoundingClientRect().bottom - spacer.getBoundingClientRect().top) <= 2
                       : Math.abs(form.getBoundingClientRect().bottom - spacer.getBoundingClientRect().top) <= 2) &&
                     !hero.contains(newPhotos) &&
                     photoRects.every(rect => rect.top >= spacer.getBoundingClientRect().top - 2)),
                  heroCopyBlack: window.location.pathname === '/psia-skolka-kosice/'
                    ? (getComputedStyle(description).color === 'rgb(255, 255, 255)' &&
                       getComputedStyle(description.querySelector('strong')).color === 'rgb(255, 255, 255)')
                    : (getComputedStyle(description).color === 'rgb(23, 28, 24)' &&
                       getComputedStyle(description.querySelector('strong')).color === 'rgb(17, 17, 17)'),
                  mobileDescriptionMetrics: (() => {
                    const style = getComputedStyle(description);
                    const lineHeight = parseFloat(style.lineHeight);
                    const innerHeight = descriptionRect.height - parseFloat(style.paddingTop) -
                      parseFloat(style.paddingBottom) - parseFloat(style.borderTopWidth) -
                      parseFloat(style.borderBottomWidth);
                    return { fontSize: parseFloat(style.fontSize), lineCount: Math.round(innerHeight / lineHeight) };
                  })(),
                  paidDescriptionWhite: window.location.pathname !== '/psia-skolka-kosice/' ||
                    (getComputedStyle(description).color === 'rgb(255, 255, 255)' &&
                     getComputedStyle(description.querySelector('strong')).color === 'rgb(255, 255, 255)' &&
                     getComputedStyle(description).backgroundColor === 'rgb(255, 164, 20)'),
                  photoGeometry: photoRects.length === 2 && !!photoFrame &&
                    photoRects.every((rect, i) => rect.width > 80 && rect.height >= 110 &&
                      rect.left >= -1 && rect.right <= window.innerWidth + 1 &&
                      rect.top >= (paidCarousel ? form.getBoundingClientRect().bottom - 2 : reviewBottom - 2) &&
                      rect.bottom <= (paidCarousel ? caretakers.getBoundingClientRect().top + 2 : formTop + 2)) &&
                    Math.abs(photoRects[0].top - photoRects[1].top) <= (window.location.pathname === '/psia-skolka-kosice/' ? 32 : 2) &&
                    photoRects[0].right <= photoRects[1].left &&
                    photoFrame.width <= window.innerWidth + 2,
                  contentCenterY: (contentTop + reviewsBottom) / 2,
                  topSpacerHeight: topSpacer.getBoundingClientRect().height,
                  viewportHeight: window.innerHeight,
                  serviceBadgeBelowH1: badgeRect.top >= headlineRect.bottom + 55,
                  dogsRestOnOrange: serviceGroup.contains(crown) && Math.abs(crownRect.bottom - badgeRect.top) <= 2,
                  serviceBadgeFits: badgeRect.left >= -1 && badgeRect.right <= window.innerWidth + 1 &&
                    serviceBadge.scrollWidth <= serviceBadge.clientWidth + 2,
                  descriptionGap: descriptionRect.top - badgeRect.bottom,
                  reviewGapAbove: reviewsRect.top - (paidCarousel
                    ? (hero.querySelector('[data-aria-lead-hero-cta]')?.getBoundingClientRect().bottom ?? descriptionRect.bottom)
                    : descriptionRect.bottom),
                  focusedDescription: descriptionRect.width <=
                    (window.location.pathname === '/psia-skolka-kosice/'
                      ? Math.min(window.innerWidth - 30, 402)
                      : (window.innerWidth < 390 ? 322 : window.innerWidth < 640 ? 362 : 542)) &&
                    description.querySelectorAll('strong').length === 4 &&
                    [...description.querySelectorAll('strong')].every(node => getComputedStyle(node).fontWeight >= 700),
                  liquidFullDescription: (window.location.pathname === '/psia-skolka-kosice/'
                     ? getComputedStyle(description).backgroundImage === 'none'
                     : getComputedStyle(description).backgroundImage.includes('radial-gradient')) &&
                    parseFloat(getComputedStyle(description).borderTopLeftRadius) >= 15 &&
                    parseFloat(getComputedStyle(description).paddingLeft) >= 10,
                  naturalReviewBottom: getComputedStyle(reviews).overflowY !== 'hidden' &&
                    !!reviewCardRect && reviewsRect.bottom - reviewCardRect.bottom >= (window.location.pathname === '/psia-skolka-kosice/' ? 0 : 32),
                  noBenefitsInHero: hero.querySelectorAll('[data-hero-benefits]').length === 0,
                  relocatedBenefitsCount: relocatedBenefits.children.length,
                  caretakersHeadingFits: caretakerHeading.scrollWidth <= caretakerHeading.clientWidth + 2 &&
                    caretakerHeadingRect.height <= caretakerHeadingLine * 2.55,
                  whiteInfoBackground: getComputedStyle(form).backgroundColor === 'rgb(255, 255, 255)' &&
                    !!form.querySelector('.pointer-events-none.absolute.inset-0') &&
                    (!paidCarousel ||
                      (!!form.querySelector('[data-lead-inline-card]') &&
                       !!form.querySelector('[data-aria-hero-form-dogs]') &&
                       !form.querySelector('div.rounded-4xl'))),
                  groundedFirstVisit: !!document.querySelector('#aria-first-visit-form [data-crown-ground]'),
                  bothDogCrowns: heroDogs.getAttribute('src') === firstVisitDogs.getAttribute('src'),
                  proofLeft: rect.left,
                  proofRight: rect.right,
                  proofHeight: rect.height,
                  lineHeight,
                  textOverflows: proof.scrollWidth > proof.clientWidth + 2,
                };
              });
              if(firstFold.paidHero){
                if(Object.values(firstFold.checks).some(value=>!value))throw new Error('Paid photo Hero regression at '+width+': '+JSON.stringify(firstFold));
              } else if (firstFold.missing ||
                  // After LEAD form/gallery swap only the section shell may peek
                  // at the fold; actual form fields must stay clear of the dock.
                  (url.pathname === '/psia-skolka-kosice/'
                    ? !Number.isFinite(firstFold.formContentTop) || firstFold.formContentTop < firstFold.viewportHeight - 2
                    : firstFold.formTop < firstFold.viewportHeight - 2) ||
                  (url.pathname === '/test-aria/' && firstFold.topSpacerHeight < 0) ||
                  (url.pathname === '/test-aria/' && firstFold.contentCenterY < firstFold.viewportHeight * 0.36) ||
                  (url.pathname === '/test-aria/' && (firstFold.reviewGap < 90 || firstFold.reviewGap > 240)) ||
                  (url.pathname === '/psia-skolka-kosice/' && (!firstFold.floatingDockFixed ||
                     (width <= 430 && (firstFold.floatingDockBottomOffset < 12 || firstFold.floatingDockBottomOffset > 54)) ||
                     (width >= 390 && width <= 430 && firstFold.floatingReviewGap < 8) ||
                     !firstFold.paidPhotosBelowFloatingDock || !firstFold.paidDescriptionWhite ||
                     !firstFold.heroBalancedGaps || !firstFold.raisedReview ||
                     (width <= 430 && (firstFold.softenedShadowRoom < 28 || firstFold.reviewLinkSize > 13)))) ||
                  firstFold.photoCount !== 2 || !firstFold.photoApprovedAssets || (url.pathname === '/test-aria/' && !firstFold.photoGeometry) ||
                  !firstFold.serviceBadgeBelowH1 || !firstFold.dogsRestOnOrange ||
                  !firstFold.serviceBadgeFits ||
                  firstFold.descriptionGap > 35 || firstFold.descriptionGap < 5 ||
                  firstFold.reviewGapAbove > (url.pathname === '/psia-skolka-kosice/' ? 40 : 35) ||
                  !firstFold.heroCopyBlack || !firstFold.focusedDescription || !firstFold.liquidFullDescription ||
                  (url.pathname === '/psia-skolka-kosice/' &&
                   (firstFold.mobileDescriptionMetrics.fontSize < 15 ||
                    (width >= 390 && firstFold.mobileDescriptionMetrics.lineCount > 3) ||
                    firstFold.mobileDescriptionMetrics.lineCount > 5)) ||
                  !firstFold.naturalReviewBottom ||
                  !firstFold.noBenefitsInHero || firstFold.relocatedBenefitsCount !== 3 ||
                  !firstFold.caretakersHeadingFits || !firstFold.whiteInfoBackground ||
                  !firstFold.groundedFirstVisit || !firstFold.bothDogCrowns ||
                  firstFold.proofLeft < -1 || firstFold.proofRight > width + 1 ||
                  firstFold.textOverflows || firstFold.proofHeight > firstFold.lineHeight * 1.55)
                throw new Error('Aria first fold form or Google proof layout regressed at ' + width + ': ' + JSON.stringify(firstFold));

              if (!paidTest) {
              // Historical navigation-stage assertions apply only to that variant.
              // The puppy message starts at caretakers, never over the review gap
              // or the first contact form. Check both the live lead and preview.
              const leadInfoForm = page.locator('#aria-hero-form');
              if (url.pathname === '/psia-skolka-kosice/' && !await leadInfoForm.isVisible())
                 throw new Error('Paid direct inline form must remain available independently of Hero chat');
              await leadInfoForm.scrollIntoViewIfNeeded();
              await page.waitForFunction(() => document.getElementById('aria-hero-form')?.getBoundingClientRect().top < window.innerHeight);
              if (url.pathname === '/psia-skolka-kosice/') {
                const dockOffsetAfterScroll = await aria.evaluate(el => window.innerHeight - el.getBoundingClientRect().bottom);
                if (Math.abs(dockOffsetAfterScroll - firstFold.floatingDockBottomOffset) > 4)
                  throw new Error('Paid lead Aria dock must remain floating at the same viewport offset while scrolling: ' + dockOffsetAfterScroll);
              }
              if (await page.locator('[data-aria-guide]').getAttribute('data-aria-stage') !== 'intro')
                throw new Error('Aria puppy speech appeared before caretakers at ' + width);
              const caretakersTop = await page.evaluate(() => {
                const el = document.getElementById('aria-caretakers');
                return el ? window.scrollY + el.getBoundingClientRect().top : -1;
              });
              if (caretakersTop < 0) throw new Error('Aria caretaker section missing');
              const caretakerViewportHeight = await page.evaluate(() => window.innerHeight);
              // The caretaker section may first peek at the bottom; Aria
              // must remain in the intro until the heading is central.
              await page.evaluate((y) => window.scrollTo(0, y), caretakersTop - Math.round(caretakerViewportHeight * 0.68));
              await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'intro',
                null, {timeout: 2500});
              await page.evaluate((y) => window.scrollTo(0, y), caretakersTop - Math.round(caretakerViewportHeight * 0.44));
              await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'puppy',
                null, {timeout: 2500});
              if (!await page.locator('[data-aria-message]').getByText(/Máte šteniatko/).count())
                throw new Error('Aria must offer puppy suitability only at caretakers');
              await page.evaluate(() => window.scrollTo(0, 0));
              await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'intro',
                null, {timeout: 2500});
              await page.locator('[data-aria-guide][data-intro="true"]').waitFor({ state: 'visible' });
              if (!await aria.locator('[data-aria-message]').getByText(/Ahoj, volám sa Aria\./).count())
                throw new Error('Aria single-line greeting missing at ' + width);
              const welcome = await aria.locator('[data-aria-message] p').evaluate(el => ({
                fontSize: parseFloat(getComputedStyle(el).fontSize),
                overflows: el.scrollWidth > el.clientWidth + 2,
              }));
              if (welcome.fontSize < 10.5 || welcome.overflows)
                throw new Error('Aria greeting must remain readable without clipping at ' + width);
              const guidance = url.pathname === '/test-aria/'
                ? 'Klikni a zisti viac'
                : 'Zisti viac z našej ponuky nižšie.';
              if (!await aria.getByText(guidance).count())
                throw new Error('Aria introduction must show the offer guidance at ' + width);
              if (url.pathname === '/test-aria/' &&
                  await aria.locator('[data-aria-message]').getAttribute('data-aria-suppressed') !== 'false')
                throw new Error('Aria intro must actually be visible, not merely present in the DOM, at ' + width);
              const comicBubble = aria.locator('[data-aria-speech]');
              if (await comicBubble.getAttribute('data-aria-outline-ready') !== 'true')
                throw new Error('Aria speech must switch from SSR fallback to measured SVG after hydration');
              const portrait = aria.locator('[data-aria-dock] img[alt^="Aria"]');
              const tail = comicBubble.locator('svg[data-aria-tail]');
              const pathElement = tail.locator('path');
              // Changing stage after scroll recreates the bubble. Give
              // ResizeObserver the next layout frame to measure it, rather
              // than asserting on the transient SSR fallback.
              await pathElement.waitFor({ state: 'attached', timeout: 6000 });
              const [speechBox, headBox, paths] = await Promise.all([
                comicBubble.boundingBox(), portrait.boundingBox(), comicBubble.locator('svg[data-aria-tail] > path').count(),
              ]);
              if (!speechBox || !headBox || paths !== 1)
                throw new Error('Aria must render one outlined SVG path for speech and tail at ' + width +
                  ': ' + JSON.stringify({ speechBox, headBox, paths }));
              if (await pathElement.getAttribute('fill') !== 'var(--card)')
                throw new Error('Speech and tail must use the original card fill');
              const speechStyle = await comicBubble.evaluate(el => ({
                height: el.getBoundingClientRect().height,
                shadow: getComputedStyle(el).boxShadow,
              }));
              if (speechStyle.height < 39 || speechStyle.height > (width >= 1024 && url.pathname === '/psia-skolka-kosice/' ? 165 : 110) || speechStyle.shadow !== 'none')
                throw new Error('Speech must stay compact without stacked box shadows at ' + width);
              const tip = await tail.evaluate(el => ({
                x: Number(el.dataset.tipX), y: Number(el.dataset.tipY),
              }));
              const tipOnHead = speechBox.x + tip.x > headBox.x + 4 &&
                speechBox.x + tip.x < headBox.x + headBox.width - 4 &&
                speechBox.y + tip.y > headBox.y + 4 &&
                speechBox.y + tip.y < headBox.y + headBox.height - 4;
              if (!tipOnHead) throw new Error('One-piece speech tail must terminate at Aria portrait at ' + width);
              if (url.pathname === '/psia-skolka-kosice/') {
                const contour = await tail.evaluate(svg => {
                  const { width: w, height: h } = svg.viewBox.baseVal;
                  const d = svg.querySelector('path')?.getAttribute('d') || '';
                  return {
                    top: Number(svg.dataset.tailBaseTop),
                    bottom: Number(svg.dataset.tailBaseBottom),
                    roundedBottomRight: d.includes('L ' + (w - 1) + ' ' + (h - 16) +
                      ' Q ' + (w - 1) + ' ' + (h - 1) + ' ' + (w - 16) + ' ' + (h - 1)),
                    roundedBottomLeft: d.includes('L 16 ' + (h - 1) +
                      ' Q 1 ' + (h - 1) + ' 1 ' + (h - 16)),
                    height: h,
                  };
                });
                const dockSize = await aria.locator('[data-aria-dock]').boundingBox();
                if ((width >= 1024 && (dockSize.width < 450 || dockSize.width > 482)) ||
                    Math.abs(dockSize.height - 50) > 2)
                  throw new Error('Paid dock must stay narrower with 44px hit targets: ' + JSON.stringify({width, dockSize}));
                const textMetrics = await comicBubble.evaluate(el => ({
                  fontSize: parseFloat(getComputedStyle(el.querySelector('p')).fontSize),
                  maxWidth: parseFloat(getComputedStyle(el).maxWidth),
                }));
                if (!contour.roundedBottomRight || !contour.roundedBottomLeft ||
                    contour.top < 16 || contour.bottom <= contour.top ||
                    contour.bottom > contour.height - 16 ||
                    // A pointer landing on the head never guarantees the
                    // rectangular speech body is outside the head image.
                    speechBox.x < headBox.x + headBox.width + 2 ||
                    speechBox.x > headBox.x + headBox.width + 5 ||
                    tip.x < -25 || contour.bottom - contour.top > 20 ||
                    speechBox.x < -1 || speechBox.x + speechBox.width > width + 2 ||
                    tip.x >= -8 ||
                    (width >= 1024 && (textMetrics.fontSize < 16 || textMetrics.maxWidth < 450)) ||
                    await aria.locator('[data-aria-chat-trigger], [data-aria-chat]').count())
                  throw new Error('Paid Aria must have a readable left-side head and intact right bubble: ' +
                    JSON.stringify({ width, contour, speechBox, headBox, textMetrics }));
              }

              if (url.pathname === '/test-aria/') {
                // APP-01: the right-side bubble must taper gently toward Aria.
                // Never substitute a triangle cut out of the bottom border.
                const contour = await tail.evaluate(svg => {
                  const { width: w, height: h } = svg.viewBox.baseVal;
                  const d = svg.querySelector('path')?.getAttribute('d') || '';
                  return {
                    top: Number(svg.dataset.tailBaseTop),
                    bottom: Number(svg.dataset.tailBaseBottom),
                    hasRoundedBottomRight: d.includes(
                      'L ' + (w - 1) + ' ' + (h - 16) +
                      ' Q ' + (w - 1) + ' ' + (h - 1) +
                      ' ' + (w - 16) + ' ' + (h - 1)),
                    height: h,
                  };
                });
                if (!contour.hasRoundedBottomRight || contour.top < 16 ||
                    contour.bottom <= contour.top || contour.bottom > contour.height - 16)
                  throw new Error('Test Aria tail must widen into the side while preserving the rounded bottom of the bubble at ' + width + ': ' + JSON.stringify(contour));
                const stableTail = await tail.evaluate(svg => {
                  const box = svg.viewBox.baseVal;
                  return { x: Number(svg.dataset.tipX), y: Number(svg.dataset.tipY),
                    top: Number(svg.dataset.tailBaseTop), bottom: Number(svg.dataset.tailBaseBottom),
                    width: box.width };
                });
                if (Math.abs(stableTail.x - (stableTail.width + 24)) > 1 ||
                    stableTail.y <= stableTail.top || stableTail.y >= stableTail.bottom ||
                    stableTail.bottom - stableTail.top < 15)
                  throw new Error('Preview tail geometry must have a stable outward tip and non-inverted neck: ' + JSON.stringify(stableTail));
                if (await aria.evaluate(el => getComputedStyle(el).position) !== 'fixed')
                  throw new Error('Test Aria menu must remain floating and fixed at ' + width);
              }
              } // End superseded preview launcher geometry; retain page/content checks.
              if (url.pathname === '/test-aria/') {
                const trigger = aria.locator('[data-aria-chat-trigger]');
                if (!await trigger.isVisible()) throw new Error('Preview must make the Aria portrait a real chat control');
                const triggerBox = await trigger.boundingBox();
                const dockBox = await aria.locator('[data-aria-dock]').boundingBox();
                if (!triggerBox || !dockBox || triggerBox.y + triggerBox.height > dockBox.y - 4 ||
                    triggerBox.x + triggerBox.width > width + 4 ||
                    Math.abs((dockBox.x + dockBox.width / 2) - width / 2) > 12)
                  throw new Error('Aria portrait must float above the centered dock at ' + width);
                if (await trigger.evaluate(el => {
                  const style = getComputedStyle(el);
                  return style.webkitTapHighlightColor !== 'rgba(0, 0, 0, 0)' ||
                    style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
                    style.webkitAppearance !== 'none';
                }))
                  throw new Error('Preview portrait must suppress the colored tap and click zone');
                if (width === 390) {
                  const chatCta = paidTest ? trigger : page.locator('[data-aria-bubble-chat-cta]');
                  if (!await chatCta.isVisible() ||
                      (!paidTest && !await chatCta.getByText('Klikni a zisti viac').count()))
                    throw new Error('Bubble must show generic discover-more CTA');
                  const bubbleGeometry = await page.locator('[data-aria-speech]').boundingBox();
                  const ctaGeometry = await chatCta.boundingBox();
                  if (!bubbleGeometry || !ctaGeometry || ctaGeometry.height < 43 ||
                      (!paidTest && (ctaGeometry.x < bubbleGeometry.x - 1 ||
                      ctaGeometry.x + ctaGeometry.width > bubbleGeometry.x + bubbleGeometry.width + 1)))
                    throw new Error('Discover-more CTA must fit the bubble with a 44px touch target');
                  await chatCta.click();
                  const chat = page.locator('[data-aria-chat]');
                  await chat.waitFor({ state: 'visible' });
                  const chatWindow = await chat.boundingBox();
                  if (!chatWindow || chatWindow.x < -1 || chatWindow.x + chatWindow.width > width + 1)
                    throw new Error('Chat must fit mobile viewport');
                  const questionMenu=chat.locator('[data-aria-chat-questions]');
                  await questionMenu.waitFor({state:'visible',timeout:10000});
                  const ids=async()=>questionMenu.locator('[data-aria-chat-question]').evaluateAll(nodes=>
                    nodes.map(node=>node.getAttribute('data-aria-chat-question')));
                  if(JSON.stringify(await ids())!==JSON.stringify(['pricing','requirements','caretakers','puppy'])||
                     await chat.locator('[data-aria-chat-show-questions]').count()||
                     await chat.locator('[data-aria-chat-form-scroll]').count())
                    throw new Error('TEST Aria must start with four questions but no extra toggle or form panel');
                  const actions=chat.locator('[data-aria-chat-action-panel]');
                  const interestCta=actions.locator('[data-aria-chat-interest-cta]');
                  const otherCta=actions.locator('[data-aria-chat-other-cta]');
                  if(!await otherCta.getByText('Máš inú otázku?').count() ||
                     await interestCta.evaluate(el=>el.getBoundingClientRect().width<=el.previousElementSibling.getBoundingClientRect().width||el.getBoundingClientRect().left<=el.previousElementSibling.getBoundingClientRect().left))
                    throw new Error('CTA must rename the question and widen Mám záujem o škôlku');
                  await page.setViewportSize({width:320,height:720});
                  const size=await chat.evaluate(el=>{
                    const r=el.getBoundingClientRect(),h=el.querySelector('[data-aria-chat-history]');
                    const cards=[...el.querySelectorAll('[data-aria-chat-questions] button')].map(x=>x.getBoundingClientRect());
                    return {left:r.left,right:r.right,width:innerWidth,overflow:h.scrollWidth-h.clientWidth,
                      cards:cards.map(c=>({left:c.left,right:c.right,height:c.height}))};
                  });
                  if(size.left< -1||size.right>size.width+1||size.overflow>2||size.cards.length!==4||
                     size.cards.some(c=>c.left< -1||c.right>size.width+1||c.height<43))
                    throw new Error('320px TEST Aria must have 4 accessible FAQ bubbles without clipping: '+JSON.stringify(size));
                  await page.setViewportSize({width:390,height:844});
                  await questionMenu.locator('[data-aria-chat-question="pricing"]').click();
                  const typing=chat.locator('[data-aria-chat-turn="aria"] [data-aria-typing="true"]');
                  await typing.waitFor({state:'visible',timeout:10000});
                  await typing.locator('[data-aria-composing]').waitFor({state:'visible',timeout:2500});
                  if(await questionMenu.count())throw new Error('FAQ must wait until Aria finishes composing');
                  await page.waitForFunction(()=>{
                    const t=document.querySelector('[data-aria-chat-turn="aria"] [data-aria-typing="true"]');
                    return (t?.querySelector('[aria-hidden="true"]')?.textContent?.length||0)>12;
                  },null,{timeout:5000});
                  const sample=await typing.evaluate(el=>({
                    shown:el.querySelector('[aria-hidden="true"]')?.textContent?.length||0,
                    full:el.querySelector('.sr-only')?.textContent?.length||0,
                    top:el.getBoundingClientRect().top,
                    viewport:el.closest('[data-aria-chat-history]').getBoundingClientRect(),
                  }));
                  await page.waitForTimeout(230);
                  const afterSample=await typing.evaluate(el=>el.querySelector('[aria-hidden="true"]')?.textContent?.length||0);
                  if(sample.shown>=sample.full||afterSample<=sample.shown||
                    sample.top<sample.viewport.top-2||sample.top>sample.viewport.bottom)
                    throw new Error('iPhone reply text must progressively animate visibly rather than appear after auto scroll: '+JSON.stringify({sample,afterSample}));
                  await typing.waitFor({state:'hidden',timeout:20000});
                  if(!await chat.getByText(/20 €\/deň/).count()||
                     !await chat.getByText(/ušetríš 50 €/).count()||
                     !await chat.getByText(/200 €/).count())
                    throw new Error('Pass must state 20 €/day, saving 50 € and pass price 200 €');
                  if(JSON.stringify(await ids())!==JSON.stringify(['requirements','caretakers','puppy','eligibility'])||
                     await chat.locator('[data-aria-chat-followup-prompt]').count())
                    throw new Error('Four next unanswered questions must show without redundant followup');
                  await questionMenu.locator('[data-aria-chat-question="requirements"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  if(await chat.locator('[data-aria-chat-requirements] article').count()!==5||await questionMenu.locator('button').count()!==4)
                    throw new Error('Existing four requirement cards and four FAQ options must remain visible');
                  await questionMenu.locator('[data-aria-chat-question="puppy"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  const puppy=chat.locator('[data-aria-chat-puppy-check]');
                  await puppy.waitFor({state:'visible'});
                  if(!await puppy.locator('[data-aria-puppy-step="single"]').isVisible()||
                     !await puppy.getByText('Zistite, či vaše šteniatko spĺňa podmienky prijatia').count()||
                     await puppy.getByText('Máte šteniatko?',{exact:true}).count()||
                     await puppy.getByText(/Rýchle orientačné overenie/).count()||
                     await puppy.getByRole('button',{name:/Pokračovať na očkovania/}).count()||
                     await chat.locator('[data-aria-chat-form-scroll]').count()||
                     !await chat.locator('[data-aria-chat-history]').isVisible())
                    throw new Error('Puppy checker must be one compact inline chat step under the typed answer');
                  if(await puppy.getByRole('button',{name:/Pokračovať na kontakt/}).count())
                    throw new Error('Puppy check cannot approve unknown vaccines');
                  const fields=puppy.locator('fieldset');
                  if(await fields.count()!==3)throw new Error('Puppy checker must show all three vaccines');
                  for(const field of await fields.all()) await field.getByText('Áno',{exact:true}).click();
                  await puppy.getByRole('button',{name:/Pokračovať na kontakt/}).click();
                  const puppyContact=chat.locator('[data-aria-chat-puppy-contact]');
                  await puppyContact.waitFor({state:'visible'});
                  if(!await puppyContact.locator('form').count()||!await questionMenu.isVisible())
                    throw new Error('Puppy contact must extend the same conversation, not require going back');
                  await questionMenu.locator('[data-aria-chat-question="caretakers"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  if(JSON.stringify(await ids())!==JSON.stringify(['eligibility','first_visit','reservation','location']))
                    throw new Error('New questions must fill all 4 available slots after the first four selections');
                  await questionMenu.locator('[data-aria-chat-question="reservation"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  const booking=chat.locator('[data-aria-chat-turn="aria"]').last();
                  if(!await booking.locator('strong').filter({hasText:'do nedele 20:00'}).count()||
                     !await booking.locator('strong').filter({hasText:'vieme sa dohodnúť aj individuálne'}).count())
                    throw new Error('Booking must preserve approved Sunday planning and individual agreement');
                  if(!/ideálne do nedele 20:00/u.test((await booking.innerText()).replace(/\s+/gu,' ')))
                    throw new Error('Booking must distinguish the suggested Sunday planning time from a mandatory deadline');
                  if(JSON.stringify(await ids())!==JSON.stringify(['eligibility','first_visit','location','space']))throw new Error('Reservation refills with space in correct order');
                  await questionMenu.locator('[data-aria-chat-question="eligibility"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  if(!(await chat.locator('[data-aria-chat-turn="aria"]').last().innerText()).includes('nad 15 kg')||JSON.stringify(await ids())!==JSON.stringify(['first_visit','location','space','taxi']))throw new Error('Eligibility answer and taxi refill must follow ten-question order');
                  await questionMenu.locator('[data-aria-chat-question="taxi"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  if(!(await chat.locator('[data-aria-chat-turn="aria"]').last().innerText()).includes('5 € za jednu jazdu')||JSON.stringify(await ids())!==JSON.stringify(['first_visit','location','space']))throw new Error('Taxi answer and final three remaining choices must be correct');
                  // Location answer always exposes the canonical map link, without third-party requests.
                  await questionMenu.locator('[data-aria-chat-question="location"]').click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  const locationMap=chat.locator('[data-aria-location-map]');
                  await locationMap.waitFor({state:'visible'});
                  const locationReply=await chat.locator('[data-aria-chat-turn="aria"]').last().innerText();
                  if(!['Poľskej 6','Rastislavova','autoumyvárke','bezplatné parkovisko','12 a 54'].every(value=>locationReply.includes(value))||await locationMap.locator('iframe').count()||await locationMap.locator('a').getAttribute('href')!==readPublicContent().MAP_LINK||!await assertArrivalImage(locationMap))throw new Error('Location answer or canonical map link');
                  await otherCta.click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  const other=chat.locator('[data-aria-chat-other]');
                  await other.waitFor({state:'visible'});
                  const wizard=other.locator('[data-home-faq-contact-form]');
                  if(await wizard.getAttribute('data-step')!=='1'||!await wizard.locator('textarea[name="otazka"]').isVisible()||
                     await wizard.locator('input[name="meno"]').isVisible()||!await chat.locator('[data-aria-chat-history]').isVisible())
                    throw new Error('Question-first contact must reuse homepage form INLINE and show no contact fields initially');
                  await wizard.locator('textarea[name="otazka"]').fill('Aké sú možnosti pre dvoch psíkov?');
                  await wizard.getByRole('button',{name:'Pokračovať'}).click();
                  if(await wizard.getAttribute('data-step')!=='2'||!await wizard.locator('input[name="meno"]').isVisible())
                    throw new Error('Contact fields must display in wizard step 2');
                  let askedPayload=null;
                  await page.route('**/functions/v1/web-form-submit',async route=>{
                    const cors={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
                    if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:cors});return;}
                    askedPayload=route.request().postDataJSON();
                    await route.fulfill({status:200,contentType:'application/json',headers:cors,body:JSON.stringify({ok:true})});
                  });
                  await wizard.locator('input[name="meno"]').fill('Test Otázka');
                  await wizard.locator('input[name="telefon"]').fill('+421901234567');
                  await wizard.locator('input[name="email"]').fill('test@example.invalid');
                  await wizard.locator('input[type="checkbox"]').check();
                  await wizard.getByRole('button',{name:'Poslať'}).click();
                  await other.locator('[data-home-faq-contact-success]').waitFor({state:'visible'});
                  if(!askedPayload||askedPayload.cta_source!=='aria_preview_chat_other'||
                     askedPayload.raw_payload?.['Otázka návštevníka']!=='Aké sú možnosti pre dvoch psíkov?')
                    throw new Error('Inline question must preserve CRM contact source after explicit consent');
                  await page.unroute('**/functions/v1/web-form-submit');
                  await interestCta.click();
                  await chat.locator('[data-aria-typing="true"]').waitFor({state:'hidden',timeout:20000});
                  const interest=chat.locator('[data-aria-chat-interest]').last();
                  await interest.locator('[data-lead-step-form]').waitFor({state:'visible'});
                  if(!await chat.locator('[data-aria-chat-history]').isVisible()||
                     await chat.locator('[data-aria-chat-form-scroll]').count()||
                     !await interest.getByText('Krok 1 z 2').count())
                    throw new Error('Interest form must remain in conversation and reuse original 2-step experience');
                  await advanceLeadContact(interest.locator('[data-lead-step-form]'),'Írsky vlkodav');
                  await interest.getByText('Krok 2 z 2').waitFor({state:'visible'});

                  await interest.locator('input[name="telefon"]').fill('+421901234567');
                  await interest.locator('input[type="checkbox"]').check();
                  let posted=null;
                  await page.route('**/functions/v1/web-form-submit',async route=>{
                    const cors={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
                    if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:cors});return;}
                    posted=route.request().postDataJSON();
                    await route.fulfill({status:200,contentType:'application/json',headers:cors,body:JSON.stringify({ok:true})});
                  });
                  await interest.getByRole('button',{name:'Odoslať'}).click();
                  await interest.locator('[data-lead-step-success]').waitFor({state:'visible'});
                  if(!posted||posted.cta_source!=='aria_preview_chat_interest')
                    throw new Error('Inline interest must preserve the original CRM tracking source');
                  await page.unroute('**/functions/v1/web-form-submit');
                  await chat.getByRole('button', { name: 'Close' }).click();
                  await chat.waitFor({ state: 'hidden' });
                  if (await page.locator('html').evaluate(el => getComputedStyle(el).overflow === 'hidden'))
                    throw new Error('Chat left the page scroll locked');
                  await page.setViewportSize({ width: 1280, height: 900 });
                  await trigger.click();
                  await chat.waitFor({ state: 'visible' });
                  const desktopChat = await chat.boundingBox();
                  if (!desktopChat || desktopChat.width < 560 ||
                      Math.abs(desktopChat.x + desktopChat.width / 2 - 640) > 10)
                    throw new Error('Desktop Aria chat must be wider and centered: ' + JSON.stringify(desktopChat));
                  await chat.getByRole('button', { name: 'Close' }).click();
                  await chat.waitFor({ state: 'hidden' });
                  await page.setViewportSize({ width: 390, height: 844 });
                  // After a hard reload, the test route must hydrate and its
                  // lazy-loaded chat should open again (iOS fresh-document path).
                  await page.reload({ waitUntil: 'domcontentloaded' });
                  // Every fresh-document navigation gets a new consent fixture.
                  // Exercise a real user flow: dismiss cookie modal before
                  // clicking Aria, never force-click through an overlay.
                  const reloadedCookie = page.getByRole('button', { name: /Odmietnuť|Reject|Reject all|Len nevyhnutné|Necessary only/i }).first();
                  await reloadedCookie.waitFor({ state: 'visible', timeout: 10000 });
                  await reloadedCookie.click();
                  await page.locator('[aria-labelledby="cookie-consent-title"]').waitFor({ state: 'hidden' });
                  const freshTrigger = page.locator('[data-aria-chat-trigger]');
                  await freshTrigger.waitFor({ state: 'visible', timeout: 15000 });
                  if (await page.getByText("This page didn't load").count())
                    throw new Error('Preview displayed the root route failure after full reload');
                  await freshTrigger.click();
                  await page.locator('[data-aria-chat]').waitFor({ state: 'visible' });
                  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
                  await page.locator('[data-aria-chat]').waitFor({ state: 'hidden' });
                  // Browser-specific dialog close animations must finish before
                  // the next section scroll is tested. This is an app contract:
                  // closing chat must actually unlock the underlying page.
                  await page.waitForFunction(() => {
                    const html = getComputedStyle(document.documentElement);
                    const body = getComputedStyle(document.body);
                    return html.overflow !== 'hidden' && body.overflow !== 'hidden' && body.position !== 'fixed';
                  }, null, { timeout: 7000 });

                  // Simulate a stale/lost lazy chunk in a completely isolated
                  // browser context. Never pollute the normal page: its consent,
                  // scroll and modal state must remain intact for following tests.
                  const failureContext = await browser.newContext({
                    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
                  });
                  try {
                    await failureContext.route('**/*', route => {
                      const request = route.request();
                      if (!['GET', 'HEAD'].includes(request.method()) ||
                          new URL(request.url()).origin !== url.origin) return route.abort();
                      return route.continue();
                    });
                    await failureContext.route(/AriaGuidedChat-[^/]+\.js(?:\?.*)?$/, route => route.abort('failed'));
                    const failurePage = await failureContext.newPage();
                    await failurePage.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 40000 });
                    const failureConsent = failurePage.getByRole('button', { name: /Odmietnuť|Reject|Reject all|Len nevyhnutné|Necessary only/i }).first();
                    await failureConsent.waitFor({ state: 'visible', timeout: 10000 });
                    await failureConsent.click();
                    await failurePage.locator('[data-aria-chat-trigger]').click();
                    await failurePage.locator('[data-aria-chat-load-error]').waitFor({ state: 'visible', timeout: 12000 });
                    if (await failurePage.getByText("This page didn't load").count() ||
                        !await failurePage.locator('[data-aria-chat-trigger]').isVisible())
                      throw new Error('A failed lazy chat import must preserve the landing and dock');
                    await failurePage.getByRole('button', { name: 'Zavrieť' }).click();
                  } finally {
                    await failureContext.close();
                  }
                }
              }

              if (!paidTest) {
              if (url.pathname === '/test-aria/') {
                await page.screenshot({ path: path.join(out, 'aria-' + engine + '-' + width + '-welcome.png') });
                const initialSpeech = await aria.locator('[data-aria-message]').evaluate(el => ({
                  visible: getComputedStyle(el).visibility === 'visible',
                  pointerEvents: getComputedStyle(el).pointerEvents,
                  suppressed: el.dataset.ariaSuppressed
                }));
                if (!initialSpeech.visible || initialSpeech.pointerEvents !== 'none' || initialSpeech.suppressed !== 'false')
                  throw new Error('Intro speech must be always visible but nonblocking at ' + width);
                await page.locator('#aria-hero-form').scrollIntoViewIfNeeded();
                await page.waitForTimeout(180);
                const overForm = await aria.locator('[data-aria-message]').evaluate(el =>
                  getComputedStyle(el).visibility === 'visible' && el.dataset.ariaSuppressed === 'false');
                if (!overForm) throw new Error('Aria speech flickers/hides over the lead form at ' + width);
                await page.screenshot({ path: path.join(out, 'aria-' + engine + '-' + width + '-form-visible.png') });
                await page.evaluate(() => window.scrollTo(0, 0));
                await page.waitForTimeout(140);
              }
              const interestButton = aria.getByRole('button', { name: 'Mám záujem o škôlku' });
              if ((await interestButton.getAttribute('class') || '').includes('bg-coral/15'))
                throw new Error('Rejected special interest button highlight resurfaced');
              for (const choice of await aria.locator('[data-aria-dock] button:not([data-aria-chat-trigger])').all()) {
                const radius = await choice.evaluate(button => parseFloat(getComputedStyle(button).borderTopLeftRadius));
                if (!Number.isFinite(radius) || radius > 15)
                  throw new Error('Dock choices must be rounded rectangles, never circles');
              }
              const dockRadius = await aria.locator('[data-aria-dock]').evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius));
              if (dockRadius < 13 || dockRadius > 18)
                throw new Error('Dock frame and buttons need consistent rounded rectangles');
              const dock = await aria.locator('[data-aria-dock]').boundingBox();
              const portraitAboveDock = await aria.locator('[data-aria-dock] img[alt^="Aria"]').boundingBox();
              // HERO-MOBILE-01: both mobile docks keep a 10px visual gutter,
              // with Aria ABOVE the bar and no portrait clipped at 320px.
              const dockMargin = url.pathname === '/psia-skolka-kosice/' ? 20 : 10;
              if (!dock || !portraitAboveDock || Math.abs(dock.x - dockMargin) > 2 ||
                  Math.abs(width - dock.x - dock.width - dockMargin) > 2 ||
                  dock.width < width - dockMargin*2 - 4 || dock.width > width - dockMargin*2 + 4 ||
                  dock.height > 65 || portraitAboveDock.y + portraitAboveDock.height > dock.y - 4 ||
                  portraitAboveDock.x < -1 || portraitAboveDock.x + portraitAboveDock.width > width + 2)
                throw new Error('Aria inset mobile dock / portrait above dock regressed at ' + width + ': ' + JSON.stringify({dock, portraitAboveDock}));
              // The paid landing keeps one floating, viewport-anchored Aria dock.
              // Scrolling changes the contextual message, never its fixed
              // position or visibility (the former inline test is obsolete).
              if (url.pathname === '/psia-skolka-kosice/') {
                const stability = await page.evaluate(async () => {
                  const guide = document.querySelector('[data-aria-guide]');
                  const dock = guide?.querySelector('[data-aria-dock]');
                  const message = guide?.querySelector('[data-aria-message]');
                  if (!guide || !dock || !message) return ['missing Aria'];
                  const baseline = dock.getBoundingClientRect();
                  const baselineViewportY = baseline.y;
                  const failures = [];
                  for (const y of [150, 950, 2200, 3100, 1700, 3600, 110, 0]) {
                    window.scrollTo(0, y);
                    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                    const box = dock.getBoundingClientRect();
                    const guideStyle = getComputedStyle(guide);
                    if (document.querySelector('[data-aria-dock]') !== dock ||
                        guideStyle.position !== 'fixed' || guideStyle.visibility !== 'visible' ||
                        guideStyle.opacity !== '1' ||
                        getComputedStyle(message).visibility !== 'visible' ||
                        message.dataset.ariaSuppressed !== 'false' ||
                        Math.abs(baselineViewportY - box.y) > 3 ||
                        Math.abs(baseline.height - box.height) > 2) {
                      failures.push({ y, stage: guide.dataset.ariaStage, dockY: box.y,
                        baselineY: baseline.y, message: getComputedStyle(message).visibility });
                    }
                  }
                  window.scrollTo(0, 0);
                  return failures;
                });
                if (stability.length) throw new Error('Paid Aria flicker/dock instability at ' + width + ': ' + JSON.stringify(stability));
                await page.screenshot({ path: path.join(out, 'lead-aria-' + engine + '-' + width + '-stable.png') });
              }
              const navFrames = await aria.locator('[data-aria-dock] button').evaluateAll(buttons =>
                buttons.every(button => getComputedStyle(button).boxShadow === 'none'));
              if (!navFrames) throw new Error('Only the overall Aria menu frame should be outlined, not each navigation item');

              if (url.pathname === '/test-aria/') {
                // Check that the speech switches to a real modal CTA only after
                // the requirements section, and that the dock does not jump.
                const requirementsEnd = await page.evaluate(() => {
                  const target = document.getElementById('lead-requirements');
                  if (!target) return -1;
                  return window.scrollY + target.getBoundingClientRect().bottom;
                });
                if (requirementsEnd < 0) throw new Error('Aria requirements boundary missing');
                await page.evaluate(y => window.scrollTo(0, y), requirementsEnd + 20);
                // Do not assume iOS/Chromium scroll + React useEffect settles
                // within 220ms after the dialog closes. Check the actual state.
                const contactReady = await page.waitForFunction(() => {
                  const dock = document.querySelector('[data-aria-guide]');
                  return dock?.getAttribute('data-aria-stage') === 'contact' &&
                    (dock.textContent || '').includes('Vyplňte nezáväzný formulár');
                }, null, { timeout: 7000 }).then(() => true).catch(() => false);
                if (!contactReady) {
                  const state = await page.evaluate(() => ({
                    stage: document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage'),
                    scrollY: window.scrollY,
                    bodyPosition: getComputedStyle(document.body).position,
                    rootOverflow: getComputedStyle(document.documentElement).overflow,
                    targetBottom: document.getElementById('lead-requirements')?.getBoundingClientRect().bottom,
                    viewportHeight: window.innerHeight,
                  }));
                  throw new Error('Contact offer should replace puppy text after requirements at ' + width + ': ' + JSON.stringify(state));
                }
                const contactDock = await aria.locator('[data-aria-dock]').boundingBox();
                if (!contactDock || Math.abs(contactDock.y - dock.y) > 3)
                  throw new Error('Aria fixed navigation jumped vertically on section change at ' + width);
                const contactCta = aria.getByRole('button', { name: 'Vyplniť', exact: true });
                for (const offset of [20, 200, 400, 650, 950, 1250, 1600]) {
                  if (await contactCta.isVisible()) break;
                  await page.evaluate(y => window.scrollTo(0, y), requirementsEnd + offset);
                  await page.waitForTimeout(140);
                }
                if (!await contactCta.isVisible())
                  throw new Error('Post-requirements modal CTA never becomes visible at ' + width);
                await page.screenshot({ path: path.join(out, 'aria-' + engine + '-' + width + '-contact.png') });
                await contactCta.click();
                if (url.pathname === '/test-aria/') {
                  await page.waitForFunction(() => {
                    const form = document.getElementById('aria-first-visit-form');
                    if (!form) return false;
                    const top = form.getBoundingClientRect().top;
                    return top >= 60 && top <= 112;
                  }, null, { timeout: 9000 });
                  if (await page.locator('[role="dialog"]').filter({ has: page.locator('[data-lead-step-form]') }).count())
                    throw new Error('Test Aria contextual contact CTA must scroll to inline form instead of modal at ' + width);
                } else {
                  const contact = page.locator('[role="dialog"]').filter({ has: page.locator('[data-lead-step-form]') }).last();
                  await contact.waitFor({ state: 'visible' });
                  await contact.getByRole('button', { name: 'Close' }).click();
                  await contact.waitFor({ state: 'hidden' });
                }
                await page.evaluate(() => window.scrollTo(0, 0));
                await page.waitForTimeout(190);
              }

              // Four widths receive screenshots and overlay checks. Run the
              // full wizard/modal journey at the original 320 and 390 widths.
              if (![320, 390].includes(width)) {
                if (!paidTest) {
              const caretakerPromptY = await page.evaluate(() => {
                  const section = document.getElementById('aria-caretakers');
                  if (!section) return -1;
                  return window.scrollY + section.getBoundingClientRect().top - window.innerHeight * 0.44;
                });
                if (caretakerPromptY < 0) throw new Error('Caretakers section missing for Aria puppy prompt');
                await page.evaluate(y => window.scrollTo(0, y), caretakerPromptY);
                await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'puppy', null, {timeout:3000});
                if (!await page.locator('[data-aria-guide][data-intro="false"]').count() ||
                    await aria.locator('[data-aria-message]').getAttribute('data-aria-suppressed') !== 'false')
                  throw new Error('Aria puppy prompt should be visible at caretaker section at ' + width);
                if (url.pathname === '/test-aria/')
                  await page.screenshot({ path: path.join(out, 'aria-' + engine + '-' + width + '-puppy-prompt.png') });
                continue;
              }
              if (url.pathname === '/psia-skolka-kosice/') {
                const dockNav = aria.locator('[data-aria-section-navigation="true"]');
                if (await dockNav.locator('button').count() !== 5)
                  throw new Error('Paid mobile dock must contain five section shortcuts');
                for (const [label,id] of [['O nás','aria-about'],['Cenník škôlky','lead-pricing'],
                  ['Podmienky prijatia','lead-requirements'],['Mám záujem o škôlku','aria-hero-form']]) {
                  if (!await page.locator('#'+id).count()) throw new Error('Missing paid nav anchor '+id);
                  await dockNav.getByRole('button',{name:label,exact:true}).click();
                  if (await aria.locator('[data-aria-panel]').count())
                    throw new Error('Paid section shortcuts may not open floating panels');
                }
                if (await page.locator('#lead-section-menu').count() ||
                    await page.getByRole('heading',{name:'Prejsť na sekciu'}).count())
                  throw new Error('Removed section grid must not reappear on paid LEAD');
                await dockNav.getByRole('button',{name:'Otvoriť menu',exact:true}).click();
                const menu = aria.locator('[data-aria-panel="menu"]');
                if (!await menu.isVisible())
                  throw new Error('Paid mobile Menu must open existing floating menu');
                await menu.getByRole('button',{name:/Fotogaléria/}).click();
                await page.waitForFunction(() => {
                  const section = document.querySelector('#lead-photo-carousel');
                  const top = section?.getBoundingClientRect().top ?? -1;
                  return top >= 60 && top <= 112;
                }, null, {timeout:9000});
                if (await aria.locator('[data-aria-panel]').count())
                  throw new Error('Paid mobile Menu must close on gallery selection');
                await page.waitForTimeout(950);
              } else if (url.pathname === '/test-aria/') {
                const navItems = [
                  ['Cenník škôlky', 'lead-pricing'],
                  ['Podmienky prijatia', 'lead-requirements'],
                  ['O nás', 'aria-about'],
                  ['Mám záujem o škôlku', 'aria-first-visit-form'],
                ];
                for (const [name, targetId] of navItems) {
                  await aria.getByRole('button', { name, exact: true }).click();
                  await page.waitForFunction(id => {
                    const element = document.getElementById(id);
                    if (!element) return false;
                    const top = element.getBoundingClientRect().top;
                    return top >= 60 && top <= 112;
                  }, targetId, { timeout: 9000 });
                  if (await aria.locator('[data-aria-panel="pricing"], [data-aria-panel="requirements"], [data-aria-panel="faq"]').count() ||
                      await page.evaluate(() => document.documentElement.style.overflow === 'hidden'))
                    throw new Error('Preview nav must scroll to ' + targetId + ' without opening a modal or locking scroll at ' + width);
                }
                // The preview menu stays a compact navigation overlay. Its
                // "Chcem sa informovať" action now scrolls to the existing
                // inline form rather than opening another modal.
                await aria.getByRole('button', { name: 'Otvoriť menu' }).click();
                const menu = aria.locator('[data-aria-menu]');
                await menu.waitFor({ state: 'visible' });
                const puppyMenuLine = menu.getByText('Zistite, či vaše šteniatko spĺňa podmienky');
                if (!await menu.getByText('3 dôvody, prečo si vybrať nás').count() ||
                    !await puppyMenuLine.count() ||
                    await menu.getByText('Nastavenia cookies').count())
                  throw new Error('Preview menu descriptions or cookie removal regressed');
                await menu.getByRole('button', { name: /Chcem sa informovať/ }).click();
                await aria.locator('[data-aria-panel="menu"]').waitFor({ state: 'hidden' });
                await page.waitForFunction(() => {
                  const target = document.getElementById('aria-first-visit-form');
                  if (!target) return false;
                  const y = target.getBoundingClientRect().top;
                  return y >= 60 && y <= 112;
                }, null, { timeout: 9000 });
                if (await page.locator('[role="dialog"]').filter({ has: page.locator('[data-lead-step-form]') }).count())
                  throw new Error('Preview menu enquiry must scroll to the form, not open a dialog');
              } else {
              await aria.getByRole('button', { name: 'Časté otázky' }).click();
              await aria.locator('[data-aria-panel="faq"]').waitFor({ state: 'visible' });
              const puppyQuestion = aria.getByRole('button', { name: 'Kedy môže moje šteniatko začať chodiť do škôlky?' });
              if (await puppyQuestion.getAttribute('aria-expanded') !== 'true') await puppyQuestion.click();
              await aria.getByRole('button', { name: 'Overiť vhodnosť šteniatka' }).click();
              const wizard = page.locator('[data-aria-puppy-embedded="true"]');
              await wizard.waitFor({ state: 'visible' });
              if (!await wizard.locator('[data-aria-puppy-step="age"]').count()) throw new Error('Puppy wizard age step missing');
              const ageSlider = wizard.getByRole('slider', { name: 'Vek šteniatka v mesiacoch' });
              await ageSlider.focus();
              await ageSlider.press('ArrowLeft');
              await ageSlider.press('ArrowLeft');
              if (!await wizard.getByText(/Zatiaľ nespĺňa/).count()) throw new Error('Age 1–3 must be blocked');
              await ageSlider.press('ArrowRight');
              await ageSlider.press('ArrowRight');
              await wizard.getByRole('button', { name: /Pokračovať na očkovania/ }).click();
              if (!await wizard.locator('[data-aria-puppy-step="vaccines"]').count()) throw new Error('Puppy vaccinations missing');
              for (let i = 0; i < 3; i++) await wizard.locator('fieldset').nth(i).getByText('Áno', { exact: true }).click();
              if (await wizard.getByText(/Plemeno \(voliteľné\)/).count() ||
                  await wizard.getByPlaceholder('Plemeno alebo kríženec').count())
                throw new Error('Puppy checker must collect only age and vaccines, not breed');
              await wizard.getByRole('button', { name: /Pokračovať na kontakt/ }).click();
              await page.locator('[role="dialog"] [data-lead-step-form]').last().getByText('Krok 2 z 2').waitFor({ state: 'visible' });
              // No dog/result intermediate step: the existing contact owns breed.
              const contactDialog = page.locator('[role="dialog"]').filter({ has: page.locator('[data-lead-step-form]') }).last();
              await assertCompactPuppyContact(contactDialog);
              const breedInput = contactDialog.getByLabel('Ako sa volá váš psík?');
              if (!await breedInput.isVisible() || await breedInput.inputValue() !== '')
                throw new Error('Puppy breed must be entered exactly once, at contact');
              await breedInput.fill('Írsky vlkodav');
              if (await breedInput.inputValue() !== 'Írsky vlkodav')
                throw new Error('Puppy contact breed must remain editable');
              await contactDialog.getByRole('button', { name: 'Close' }).click();
              await contactDialog.waitFor({ state: 'hidden' });
              await aria.waitFor({ state: 'visible' });

              await aria.getByRole('button', { name: 'Cenník škôlky' }).click();
              const pricingPanel = aria.locator('[data-aria-panel="pricing"]');
              await pricingPanel.waitFor({ state: 'visible' });
              const cards = pricingPanel.locator('[data-aria-pricing] article');
              if (await cards.count() !== 2) throw new Error('Two Aria pricing cards required');
              if (!await pricingPanel.getByText('Permanentka – 10 vstupov').count() ||
                  /od prvého vstupu|permanentka platí|platnosť permanentky/i.test(await pricingPanel.innerText()) ||
                  !await pricingPanel.getByText('Ušetríte 50 €').count())
                throw new Error('Preview modal pricing copy/layout incomplete');
              const cardBoxes = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
              if (!cardBoxes[0] || !cardBoxes[1] || cardBoxes.some(box => box && box.height > 160))
                throw new Error('Aria pricing cards must be compact FAQ-like rows at ' + width);
              const backgroundLocked = await page.evaluate(() => getComputedStyle(document.documentElement).overflow === 'hidden');
              if (!backgroundLocked) throw new Error('Expanded Aria panel must prevent background scrolling');
              const visitQuestion = pricingPanel.getByRole('button', { name: 'Ako prebieha prvá návšteva?' });
              if (await visitQuestion.getAttribute('aria-expanded') !== 'true') await visitQuestion.click();
              await pricingPanel.locator('[data-aria-first-visit]').waitFor({ state: 'visible' });
              if (!await pricingPanel.isVisible()) throw new Error('First visit explanation must not redirect to FAQ');
              await aria.getByRole('button', { name: 'Podmienky prijatia' }).click();
              if (await aria.locator('[data-aria-requirements] article').count() !== 5)
                throw new Error('Aria must list the four conditions');
              if (!await aria.locator('[data-aria-requirements]').getByText(/Hárajúce feny/).count() ||
                  !await aria.locator('[data-aria-requirements] strong').count())
                throw new Error('Preview-only hygiene/health wording or highlight missing');
              await aria.locator('[data-aria-requirements]').getByRole('button', { name: 'Chcem sa informovať o škôlke' }).click();
              await page.locator('[role="dialog"] [data-lead-step-form]').last().getByText('Krok 2 z 2').waitFor({ state: 'visible' });
              await page.keyboard.press('Escape');

              await aria.getByRole('button', { name: 'Otvoriť menu' }).click();
              const menu = aria.locator('[data-aria-menu]');
              const puppyMenuLine = menu.getByText('Zistite, či vaše šteniatko spĺňa podmienky');
              if (!await menu.getByText('3 dôvody, prečo si vybrať nás').count() ||
                  !await puppyMenuLine.count() ||
                  await menu.getByText('Nastavenia cookies').count())
                throw new Error('Aria menu descriptions or cookie removal missing');
              if (await puppyMenuLine.evaluate(el => el.scrollWidth > el.clientWidth + 1 || getComputedStyle(el).whiteSpace !== 'nowrap'))
                throw new Error('Puppy menu subtitle must fit on a single unclipped row at ' + width);
              await aria.getByRole('button', { name: 'Zavrieť panel Arie' }).click();

              }

              } // Legacy navigation removed by the approved TEST-only LEAD reuse.
              const cols = await page.locator('#lead-pricing .grid').first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
              const pageCards = await Promise.all([page.locator('#lead-pricing article').nth(0).boundingBox(), page.locator('#lead-pricing article').nth(1).boundingBox()]);
              if (cols !== 2 || !pageCards[0] || !pageCards[1] || Math.abs(pageCards[0].height - pageCards[1].height) > 2 || (url.pathname === '/test-aria/' && Math.max(pageCards[0].height, pageCards[1].height) > 175))
                throw new Error('Preview webpage pricing must display equal height columns at ' + width);
              if (url.pathname === '/test-aria/') {
                const valuePill = page.locator('#lead-pricing [data-lead-best-value]');
                const labelShape = await valuePill.evaluate(el => {
                  const r = el.getBoundingClientRect(), card = el.closest('article')?.getBoundingClientRect();
                  return { text: el.textContent.trim(), fits: el.scrollWidth <= el.clientWidth + 2,
                    row: r.height <= parseFloat(getComputedStyle(el).lineHeight) * 1.8,
                    inside: !!card && r.bottom <= card.bottom + 2 && r.top >= card.top };
                });
                if (labelShape.text !== 'Najvýhodnejšie. Ušetríte 50 €' ||
                    !labelShape.fits || !labelShape.row || !labelShape.inside)
                  throw new Error('Permanentka value label must fit on one bottom line at ' + width + ': ' + JSON.stringify(labelShape));
              } else {
                const total=page.locator('#lead-pricing [data-lead-pass-total]');
                if(!await total.getByText('200 €',{exact:true}).count()||await page.locator('#lead-pricing [data-lead-best-value]').count())
                  throw Error('Paid pass shows its total without the former savings label');
              }
              if (url.pathname === '/test-aria/' && !await page.getByRole('heading', { name: 'Takto vyzerá Chvostíkovo' }).count())
                throw new Error('Preview mosaic title regression');
              if (url.pathname === '/psia-skolka-kosice/') {
                const paidPrices=page.locator('#lead-pricing');
                if(await paidPrices.locator('[data-daycare-price-cta]').count()!==2||
                  await paidPrices.locator('[data-pass-app-benefit]').count()!==1||
                  await paidPrices.locator('[data-aria-taxi] img[src*="dante-dog-taxi"]').count()!==1)
                  throw Error('Paid price cards: both enquiries, app pass benefit, and new taxi');
                for(const id of ['aria-hero-form','aria-first-visit-form']){
                  const inside=await page.locator('#'+id+' [data-lead-step-form]').evaluate(el=>{
                    const shell=el.closest('[data-lead-form-shell]');
                    return !!shell?.classList.contains('form-liquid-surface')&&
                      !shell.querySelector('[data-lead-form-intro],[data-visit-form-call]')&&
                      !!shell.previousElementSibling?.querySelector('[data-monty-visit-title]');
                  });
                  if(!inside)throw new Error('Paid LEAD introduction belongs only to Monty: '+id);
                }
              } else {
                const firstVisitCompact = await page.locator('#lead-pricing details').evaluate(el => {
                  const wrapper = el.parentElement;
                  if (!wrapper) return false;
                  const box = el.getBoundingClientRect();
                  const outer = wrapper.getBoundingClientRect();
                  return box.width <= outer.width + 2 &&
                    (window.innerWidth < 768 || box.width >= 480) &&
                    Math.abs((box.left + box.width / 2) - (outer.left + outer.width / 2)) <= 3;
                });
                if (!firstVisitCompact) throw new Error('Preview first-visit accordion must fit under its heading');
              }
              if (await page.locator('#lead-pricing article').first().getByText('1 vstup').count())
                throw new Error('Page one-off card must omit redundant 1 vstup');
              const visitGroup = page.locator('[data-first-visit-group]');
              if (url.pathname === '/test-aria/' && (await visitGroup.count() !== 1 ||
                  !await visitGroup.locator('details summary').getByText('Ako prebieha úvodná návšteva?').count()))
                throw new Error('First-visit free badge or preview-only accordion missing');
              if (await page.locator('#lead-requirements span').getByText('Podmienky prijatia', { exact: true }).count())
                throw new Error('Redundant preview requirements eyebrow resurfaced');
              const eligibilityCopy = page.locator('#aria-early-faq details').first();
              for (const phrase of ['stredné a veľké psy', 'nad 15 kg', 'očkované šteniatka', 'približne od 4 mesiacov', 'Vyžadujeme potrebné očkovania, dobrý zdravotný stav a vhodnosť do kolektívu']) {
                if (!await eligibilityCopy.locator('strong').getByText(phrase, { exact: true }).count())
                  throw new Error('Eligibility highlights missing: ' + phrase);
              }
              if (!await page.locator('#lead-requirements strong').getByText('besnote', { exact: true }).count() ||
                  !await page.locator('#lead-requirements strong').getByText('infekčným ochoreniam', { exact: true }).count() ||
                  !await page.locator('#lead-requirements strong').getByText('kotercovému kašľu', { exact: true }).count())
                throw new Error('Preview vaccination keywords must be emphasized');
              if (url.pathname === '/test-aria/') {
                const faqDetails = visitGroup.locator('details');
                await faqDetails.locator('summary').click();
                if (await faqDetails.locator('strong').count() < 2)
                  throw new Error('Preview-only first-visit explanation must remain highlighted');
              }
              const visitSteps = page.locator('#lead-first-visit [data-first-visit-step]');
              if (await visitSteps.count() !== 3 ||
                  !await visitSteps.nth(0).locator('strong').getByText('náročné situácie, nielen to dobré').count() ||
                  !await visitSteps.nth(1).getByText('najviac hodinu a pol',{exact:false}).count() ||
                  !await visitSteps.nth(2).getByText('zapíšeme ho do škôlky',{exact:false}).count())
                throw new Error('Three first-visit steps must explain contact, a free visit and admission');
              if (url.pathname === '/psia-skolka-kosice/') {
                const softness = await page.locator('#recenzie [data-gesture-track="reviews"]').evaluate(track => {
                  const card = track.querySelector('[data-review-card]:not([data-review-loop-copy] *)');
                  if (!card) return null;
                  const style = getComputedStyle(card);
                  return { border: style.borderTopWidth, shadow: style.boxShadow,
                    bottom: parseFloat(getComputedStyle(track).paddingBottom) };
                });
                if (!softness || softness.border !== '1px' || softness.bottom < 55 ||
                    softness.shadow === 'none' || softness.shadow.includes('inset'))
                  throw new Error('Paid review shadow clipped or too harsh: ' + JSON.stringify(softness));
              }
              if (url.pathname === '/test-aria/' &&
                  (await page.locator('[data-aria-location-chips] a').count() !== 1 ||
                   !await page.locator('[data-aria-location-chips]').getByText('Bezplatné parkovanie').count()))
                throw new Error('Preview static mosaic must preserve location and parking chips');
              if (url.pathname === '/test-aria/' && !await page.locator('#lead-pricing [data-lead-best-value]').getByText(/Ušetríte 50/).count())
                throw new Error('Lead permanentka must retain the orange best-value label');
              if (await page.locator('#aria-mosaic img').count() !== 8)
                throw new Error('Paid LEAD and preview must both reuse the original eight-photo mosaic');
              // Compare document order rather than screen rects (some sections may be offscreen).
              const hasHeroFormAndCaretakerOrder = await page.evaluate((isPaidLead) => {
                const reviews = document.getElementById('recenzie');
                const form = document.getElementById('aria-hero-form');
                const team = document.getElementById('aria-caretakers');
                const leadHero = document.querySelector('section.hero-safe-top');
                const content = leadHero?.querySelector('[data-aria-hero-content]');
                const introTopSpace = leadHero?.querySelector('[data-aria-intro-top-space]');
                const heroHeading = content?.querySelector('h1');
                const headlineSpacer = content?.querySelector('[data-aria-hero-heading-spacer]');
                const serviceGroup = content?.querySelector('[data-aria-service-group]');
                const heroDogs = serviceGroup?.querySelector('[data-aria-hero-dogs]');
                const badge = serviceGroup?.querySelector('[data-aria-service-badge]');
                const leadDescription = content?.querySelector('[data-aria-hero-description]');
                const photoHero = content?.querySelector('[data-lead-hero-photos]');
                const proof = reviews?.querySelector('[data-aria-review-proof]');
                const introSpace = isPaidLead ? document.querySelector('[data-aria-lead-photos]')
                  : leadHero?.querySelector('[data-aria-intro-space]');
                const benefits = team?.querySelector('[data-hero-benefits]');
                const inlineMenu = leadHero?.querySelector('[data-aria-hero-menu]');
                const floatingMenu = document.querySelector('[data-aria-guide]');
                const firstVisitDogs = document.querySelector('#aria-first-visit-form [data-aria-first-visit-dogs]');
                if (!reviews || !form || !team || !leadHero || !content || !introTopSpace ||
                    !headlineSpacer || !serviceGroup || !heroHeading ||
                    (!isPaidLead && (!heroDogs || !leadDescription)) ||
                    (isPaidLead && (!photoHero || heroDogs || leadDescription)) ||
                    !badge || !proof || !introSpace ||
                    !benefits || !firstVisitDogs ||
                    !content.contains(reviews) || content.parentElement !== leadHero ||
                    form.parentElement !== leadHero.parentElement) return false;
                const follows = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
                const heading = team.querySelector('h2');
                const photo = team.querySelector('img');
                const copy = team.querySelector('p');
                const commonOrder = follows(introTopSpace, headlineSpacer) && follows(headlineSpacer, heroHeading) &&
                  follows(heroHeading, serviceGroup) &&
                  (isPaidLead ? (follows(badge, photoHero) && follows(photoHero, proof)) :
                    (follows(heroHeading, heroDogs) && follows(heroDogs, badge) && follows(badge, leadDescription) && follows(leadDescription, proof))) &&
                  (isPaidLead ? (follows(form, reviews) && follows(form, introSpace) &&
                    !leadHero.contains(introSpace) && !inlineMenu && !!floatingMenu && !leadHero.contains(floatingMenu) &&
                    getComputedStyle(floatingMenu).position === 'fixed' && follows(form, reviews))
                  : (follows(reviews, introSpace) && follows(introSpace, form))) &&
                  follows(form, team) &&
                  !!heading && !!photo && !!copy &&
                  follows(heading, photo) && follows(photo, benefits) && follows(benefits, copy) &&
                  follows(team, firstVisitDogs);
                return commonOrder;
              }, url.pathname === '/psia-skolka-kosice/');
              if (!hasHeroFormAndCaretakerOrder) throw new Error('Aria H1/dogs/badge/liquid copy/reviews/lead form/photos or caretakers order changed');
              if (width >= 768) {
                const heights = await page.locator(url.pathname === '/psia-skolka-kosice/'
                  ? '#lead-photo-carousel [data-gesture-track="photos"] > div:first-child button'
                  : '[data-aria-review-photo]')
                  .evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().height));
                if (heights.length < 2 || heights.some(h => h < 240))
                  throw new Error('Desktop photo gallery thumbnails too short: ' + JSON.stringify(heights));
              }
              const stacked = await page.locator('#aria-caretakers').evaluate(section => {
                const rect = query => section.querySelector(query)?.getBoundingClientRect();
                const photo=rect('img'), pills=rect('[data-hero-benefits]'), copy=rect('p');
                if (!photo || !pills || !copy) return false;
                const cx=window.innerWidth/2,centered=r=>Math.abs(r.left+r.width/2-cx)<15;
                return centered(photo)&&centered(pills)&&centered(copy)&&photo.bottom<=pills.top&&pills.bottom<=copy.top;
              });
              if (!stacked) throw new Error('Caretaker photo, badges and copy must be stacked and centered');
              if (await page.locator('#lead-first-visit').getByText('Úvodná návšteva zadarmo', { exact: true }).count())
                throw new Error('Duplicated first-visit ribbon returned to three-step section');
              if(url.pathname==='/psia-skolka-kosice/')await openPaidHeroEnquiry(page);
              const hero = page.locator('#aria-hero-form');
              if (!await hero.getByRole('heading', { name: 'Bezplatná úvodná návšteva', exact:true }).count())
                throw new Error('New compact hero form heading missing');
              const enquiry = hero.locator('[data-lead-step-form]');
              if(await enquiry.locator('[data-lead-contact-step]').count())throw new Error('Paid Hero contact must not exist before a deliberate step');
              const requiredDog=enquiry.getByLabel('Ako sa volá váš psík?');
              await enquiry.getByRole('button',{name:'Pokračovať',exact:true}).click();
              if(await enquiry.getAttribute('data-lead-step')!=='1'||await requiredDog.evaluate(el=>el.validity.valid))throw new Error('Required dog details must block contact reveal');
              if(await enquiry.locator('input[name="pohlavie"]').count())throw Error('First-visit enquiry exposes the retired sex field');
              await advanceLeadContact(enquiry,'Írsky vlkodav');
              await enquiry.locator('input[name="telefon"]').fill('912345678');
              await enquiry.getByRole('button',{name:'Späť',exact:true}).click();
              if(await requiredDog.inputValue()!=='Írsky vlkodav')throw new Error('Going back must preserve all dog details');
              await advanceLeadContact(enquiry,'Írsky vlkodav');
              if(await enquiry.locator('input[name="telefon"]').inputValue()!=='912345678')throw new Error('Going back must preserve typed contact');
              await enquiry.locator('input[name="telefon"]').fill('');
              await enquiry.getByRole('button',{name:'Späť',exact:true}).click();
              const hasCorrectOrder = await page.evaluate(() => {
                const ids = window.location.pathname === '/psia-skolka-kosice/'
                  ? ['recenzie','aria-hero-form', 'lead-pricing', 'recenzie-dalsie', 'lead-benefits', 'lead-photo-carousel', 'lead-first-visit', 'aria-first-visit-form', 'aria-caretakers', 'aria-about',
                      'aria-puppy-check', 'lead-requirements', 'aria-mosaic', 'lead-faq']
                  : ['recenzie', 'aria-caretakers', 'aria-about', 'aria-early-faq', 'aria-mosaic',
                     'lead-benefits', 'lead-pricing', 'lead-requirements', 'lead-faq',
                     'aria-puppy-check', 'lead-first-visit'];
                const elements = ids.map(id => document.getElementById(id));
                return elements.every((node, idx) => node && (idx === 0 || !!(elements[idx-1] && elements[idx-1].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)));
              });
              if (!hasCorrectOrder) throw new Error('LEAD/preview section hierarchy differs from approved mobile layout');
              if (url.pathname === '/psia-skolka-kosice/') {
                const adjacent = await page.evaluate(() => {
                  const admission = document.getElementById('lead-knowledge');
                  const mosaic = document.getElementById('aria-mosaic');
                  const faq = document.getElementById('lead-faq');
                  return !!admission && !!mosaic && !!faq &&
                    admission.nextElementSibling === mosaic && mosaic.nextElementSibling === faq &&
                    mosaic.scrollWidth <= document.documentElement.clientWidth + 2;
                });
                if (!adjacent) throw new Error('Mosaic must directly follow admission, without horizontal overflow');
              }
              if (await page.locator('section video').count()) throw new Error('Video must be omitted from preview');


              const caretakerPromptY = await page.evaluate(() => {
                const section = document.getElementById('aria-caretakers');
                if (!section) return -1;
                return window.scrollY + section.getBoundingClientRect().top - window.innerHeight * 0.44;
              });
              if (caretakerPromptY < 0) throw new Error('Caretakers section not found before Aria prompt');
              await page.evaluate(y => window.scrollTo(0, y), caretakerPromptY);
              await page.waitForFunction(() => document.querySelector('[data-aria-guide]')?.getAttribute('data-aria-stage') === 'puppy', null, {timeout:3000});
              if (!await page.locator('[data-aria-guide][data-intro="false"]').count())
                throw new Error('Aria intro must yield to puppy prompt at caretaker section');
              if (await aria.locator('[data-aria-message]').getAttribute('data-aria-suppressed') !== 'false')
                throw new Error('Aria puppy speech should reappear away from important content');
              if (url.pathname === '/test-aria/')
                await page.screenshot({ path: path.join(out, 'aria-' + engine + '-' + width + '-puppy-prompt.png') });
              const overitRadius = await aria.getByRole('button', { name: 'Overiť', exact: true })
                .evaluate(button => parseFloat(getComputedStyle(button).borderTopLeftRadius));
              if (overitRadius < 10 || overitRadius > 13)
                throw new Error('Puppy check CTA must match the squared comic bubble shape');
              if (url.pathname !== '/psia-skolka-kosice/') {
                // The paid lead menu now ends inside the hero; after scrolling to
                // caretakers it is intentionally no longer a floating control.
                await aria.getByRole('button', { name: 'Overiť', exact: true }).click();
                await page.waitForTimeout(120);
                if (!await page.locator('#aria-puppy-check').count()) throw new Error('Scroll CTA must link to the puppy checker');
              }
              } // TEST now uses the LEAD welcome/idle flow; checker itself remains tested.
            }
          }
          if (!restricted && isAriaPage && url.pathname === '/psia-skolka-kosice/') {
            // Campaign funnel smoke: mock every backend action. Active campaigns
            // must never receive synthetic web-form submissions or analytics.
            const submissions = [], recoveries = [];
            await page.route('**/functions/v1/web-form-submit', async route => {
              const data = route.request().postDataJSON() || {};
              if (data.action === 'recover_contact') {
                recoveries.push(data);
                await route.fulfill({ status: 200, contentType: 'application/json',
                  body: '{"recovery_saved":true}' });
                return;
              }
              submissions.push(data);
              const success = submissions.length === 2;
              await route.fulfill({ status: success ? 201 : 503,
                contentType: 'application/json',
                body: JSON.stringify(success ? { ok: true } : { ok: false, recovery_saved: false }) });
            });
            await page.setViewportSize({ width: 390, height: 844 });
            const priorSubmits=trackedEvents.filter(e=>e.name==='form_submit').length;
            await assertHeroAriaEntry(page);
            if(trackedEvents.some(e=>e.name==='explore_daycare'&&e.source==='lead_landing_hero_aria_cta')||trackedEvents.filter(e=>e.name==='form_submit').length!==priorSubmits||submissions.length)throw new Error('Removed Hero CTA must not emit tracking or conversion');
            // Test the retained direct inline form without the removed duplicate CTA. Preserve failure/retry tracking.
            await page.evaluate(()=>{
              const consent={...JSON.parse(localStorage.getItem('chvostikovo-cookies')||'{}'),
                version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,analytics:true,marketing:false};
              localStorage.setItem('chvostikovo-cookies',JSON.stringify(consent));
              window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed',{detail:consent}));
            });
            await openPaidHeroEnquiry(page);
            await page.evaluate(()=>document.getElementById('aria-hero-form').scrollIntoView({block:'start',behavior:'instant'}));
            const contact = page.locator('#aria-hero-form [data-lead-step-form]');
            await contact.waitFor({ state: 'visible' });
            await page.waitForFunction(() => {
              const r = document.querySelector('#aria-hero-form')?.getBoundingClientRect();
              return !!r && r.top < window.innerHeight && r.bottom > 0;
            });
            if (await page.locator('[role="dialog"] [data-lead-step-form]').count())
              throw new Error('Paid dock must scroll to inline form without opening a modal');
            await advanceLeadContact(contact,'Írsky vlkodav');

            await contact.locator('input[name="telefon"]').fill('912345678');
            await centerFixtureControl(contact.locator('input[type="checkbox"][required]'));
            await contact.locator('input[type="checkbox"][required]').check();
            await contact.getByRole('button', { name: 'Odoslať' }).click();
            await contact.getByRole('alert').waitFor({ state: 'visible' });
            if (trackedEvents.some(e => e.name === 'form_submit' && e.source === 'lead_landing_aria_hero_inline'))
              throw new Error('Backend error must NOT emit a paid Lead');
            await contact.getByRole('button', { name: 'Odoslať' }).click();
            await page.locator('#aria-hero-form [data-lead-step-success]').waitFor({ state: 'visible' });
            if(await page.locator('#aria-hero-form [data-lead-success-links] a').count()!==2)throw new Error('Public form must keep both success links as button-like anchors');
            for (let i = 0; i < 15 && !trackedEvents.some(e => e.name === 'form_submit' && e.source === 'lead_landing_aria_hero_inline'); i++)
              await page.waitForTimeout(100);
            const sent = trackedEvents.filter(e => e.name === 'form_submit' && e.source === 'lead_landing_aria_hero_inline');
            const cta = trackedEvents.filter(e => e.name === 'explore_daycare' && e.source === 'lead_landing_hero_aria_cta');
            if (submissions.length !== 2 || recoveries.length !== 1 || sent.length !== 1 ||
                cta.length !== 0 || !submissions.every(data => data.form_type === 'lead' &&
                  data.cta_source === 'lead_landing_aria_hero_inline' &&
                  data.interest_reason === 'Chcem sa informovať o škôlke' &&
                  data.dog_name === 'Írsky vlkodav' && data.lead_variant === 'intro_visit' &&
                  !('owner_name' in data) && !('email' in data) && !('dog_sex' in data) &&
                  data.raw_payload?.['Meno psa'] === 'Írsky vlkodav')) {
              throw new Error('Campaign lead breed/source/conversion or recovery failed: ' +
                JSON.stringify({ submissions: submissions.length, recoveries: recoveries.length,
                  sent: sent.length, cta: cta.length, breeds: submissions.map(x => x.dog_breed) }));
            }
            await page.screenshot({ path: path.join(out, 'lead-aria-' + engine + '-390-mocked-success.png') });
            if (!await page.locator('#aria-hero-form [data-lead-step-success]').isVisible())
              throw new Error('Inline lead success receipt must remain visible');
          }
          if (!restricted && !bellaris && url.pathname === '/') {
            await page.setViewportSize({width:390,height:844});
            const faqForm=page.locator('[data-home-faq-contact-form]');
            const question=faqForm.locator('textarea[name="otazka"]');
            const faqPosts=[];
            const handler=async route=>{
              const cors={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
              if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:cors});return;}
              const payload=route.request().postDataJSON()||{};
              faqPosts.push(payload);
              await route.fulfill({status:201,contentType:'application/json',headers:cors,body:'{"ok":true}'});
            };
            await page.route('**/functions/v1/web-form-submit',handler);
            const faqNext=faqForm.getByRole('button',{name:'Pokračovať',exact:true});
            const faqBack=faqForm.getByRole('button',{name:'Späť',exact:true});
            const faqSend=faqForm.getByRole('button',{name:'Poslať',exact:true});
            const faqConsent=faqForm.locator('input[type="checkbox"][required]');
            await centerFixtureControl(question);
            await question.fill('Ako vyzerá deň v škôlke?');
            await centerFixtureControl(faqNext);
            await faqNext.click();
            await faqForm.locator('input[name="meno"]').waitFor({state:'visible',timeout:5000});
            await faqForm.locator('input[name="meno"]').fill('Testovací kontakt');
            await faqForm.locator('input[name="telefon"]').fill('912345678');
            await faqForm.locator('input[name="email"]').fill('test@example.com');
            await centerFixtureControl(faqBack);
            await faqBack.click();
            await question.waitFor({state:'visible',timeout:5000});
            if(await question.inputValue()!=='Ako vyzerá deň v škôlke?') throw new Error('FAQ question lost on Back');
            await centerFixtureControl(faqNext);
            await faqNext.click();
            await faqConsent.waitFor({state:'visible',timeout:5000});
            if(await faqForm.locator('input[name="meno"]').inputValue()!=='Testovací kontakt') throw new Error('FAQ contact lost on Back');
            if(await faqConsent.isChecked()) throw new Error('FAQ contact unexpectedly pre-consented');
            await centerFixtureControl(faqSend);
            await faqSend.click();
            if(faqPosts.length) throw new Error('FAQ contact accepted without consent');
            await centerFixtureControl(faqConsent);
            await faqConsent.check();
            if(!await faqConsent.isChecked()) throw new Error('FAQ contact consent did not select');
            const invalid=await faqForm.evaluate(el=>[...el.elements].filter(field=>field.willValidate&&!field.validity.valid).map(field=>({name:field.name,message:field.validationMessage})));
            if(invalid.length) throw new Error('FAQ contact invalid before submit: '+JSON.stringify(invalid));
            await centerFixtureControl(faqSend);
            await faqSend.click();
            await page.locator('[data-home-faq-contact-success]').waitFor({state:'visible',timeout:10000}).catch(async error=>{
              throw new Error('FAQ contact receipt missing: '+JSON.stringify({posts:faqPosts.length,alert:await faqForm.locator('[role="alert"]').allTextContents(),invalid:await faqForm.evaluate(el=>[...el.elements].filter(field=>field.willValidate&&!field.validity.valid).map(field=>({name:field.name,message:field.validationMessage}))).catch(()=>[]),cause:String(error)}));
            });
            for(let i=0;i<20&&!trackedEvents.some(e=>e.name==='explore_daycare'&&e.source==='home_faq_contact_submitted');i++) await page.waitForTimeout(100);
            const faqPayload=faqPosts[0];
            if(faqPosts.length!==1||faqPayload.cta_source!=='home_faq_contact'||faqPayload.marketing_consent!==false||faqPayload.email!=='test@example.com'||faqPayload.raw_payload?.['Otázka návštevníka']!=='Ako vyzerá deň v škôlke?'||faqPayload.dog_breed||trackedEvents.filter(e=>e.name==='explore_daycare'&&e.source==='home_faq_contact_submitted').length!==1||trackedEvents.some(e=>e.name==='form_submit'&&e.source==='home_faq_contact')) throw new Error('FAQ contact source, data, consent or non-conversion tracking regression');
            await page.unroute('**/functions/v1/web-form-submit',handler);
            await page.setViewportSize({ width: 390, height: 844 });
            await restoreFixtureHomeNavigation(page);
            const puppyMenuPanel=await openCompactMenu(page);
            const puppyShortcut=puppyMenuPanel.locator('a[href="/psia-skolka-pre-steniatka/"]');
            if(await page.locator('[data-home-puppy-checker]').count())throw new Error('SK Home must not duplicate the Puppy checker');
            await puppyShortcut.click();
            await page.waitForURL(u=>u.pathname==='/psia-skolka-pre-steniatka/');
            await page.locator('[data-subpage-main]').waitFor({state:'visible'});
            await page.waitForLoadState('load');
            await page.goBack({waitUntil:'domcontentloaded'});
            await page.waitForURL(u=>u.pathname==='/');
            await page.locator('#steniatka').scrollIntoViewIfNeeded();
            const puppyCard=page.locator('#steniatka');
            await puppyCard.getByRole('img',{name:'Falco ako šteniatko'}).waitFor({state:'visible'});
            if(await puppyCard.locator('[data-home-puppy-lead]').count()!==1 || !/vyvaž|fyzicky ani mentálne/.test(await puppyCard.locator('[data-home-puppy-lead]').textContent()))throw Error('SK Home puppy teaser must include one short introduction with Falco and the link');
            const puppyPageLink=puppyCard.getByRole('link',{name:'Viac o škôlke pre šteniatka'});
            if(await puppyPageLink.getAttribute('href')!=='/psia-skolka-pre-steniatka/')throw new Error('Home puppy card must link to the full puppy page');
            await puppyPageLink.click();
            await page.waitForURL(u=>u.pathname==='/psia-skolka-pre-steniatka/');
            await page.locator('#aria-puppy-check [data-aria-puppy-step="age"]').waitFor({state:'visible'});
            // Wait for the user-visible puppy document to finish loading before
            // exercising a real Back navigation. A competing goto during the
            // Safari process swap can fail with a WebKit internal protocol error.
            await page.waitForLoadState('load');
            await page.goBack({waitUntil:'domcontentloaded'});
            await page.waitForURL(u=>u.pathname==='/');
            const homeReturnNotice=page.locator('[data-cookie-consent][role="dialog"]');
            await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
            if(await homeReturnNotice.isVisible()){
              await activateFixtureControl(homeReturnNotice.locator('[data-cookie-action="necessary"]'));
              await homeReturnNotice.waitFor({state:'hidden',timeout:10000});
            }
            if(await page.evaluate(()=>JSON.parse(localStorage.getItem('chvostikovo-cookies')||'null')?.necessary)!==true)
              throw Error('Home back navigation must retain or restore necessary-only consent');
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          if (/This page didn.t load|Stránku sa nepodarilo načítať/i.test(await page.locator('body').innerText())) throw new Error('Cookie selection crashed the page');
          if (isPuppyPage && !restricted) {
            await assertPuppyHasNoFloatingAria(page);
            const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
            const robots = await page.locator('meta[name="robots"]').getAttribute('content');
            const schema = await page.locator('script[type="application/ld+json"]').allTextContents();
            if (canonical !== 'https://chvostikovo.sk/psia-skolka-pre-steniatka/' ||
                robots !== 'index, follow' || !schema.some(value => value.includes('FAQPage')) ||
                !(await page.title()).includes('šteniatka'))
              throw new Error('Puppy organic SEO canonical, indexing or FAQ contract missing');
            if (await page.locator('[data-puppy-landing] > header').count() ||
                await page.locator('.mobile-dock').count()!==1 ||
                await page.locator('[data-subpage-dock] [data-subpage-main][href="/"]').count()!==1)
              throw new Error('Puppy must have one local dock with a homepage return, and no old header');
            for (const width of [320, 375, 390, 430]) {
              await page.setViewportSize({width,height:844});
              await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
              await assertPuppyHasNoFloatingAria(page);
              await assertPuppyHeroFlow(page);
              await assertPuppyEditorialContent(page);
              await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
              await page.waitForFunction(()=>{
                const credit=document.querySelector('.footer-bellaris-liquid'),dock=document.querySelector('.mobile-dock-bar');
                if(!credit||!dock)return false;
                const a=credit.getBoundingClientRect(),b=dock.getBoundingClientRect();
                return a.top>=0&&a.bottom<=b.top&&credit.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2));
              },{},{timeout:5000});
            }
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.evaluate(() => window.scrollTo(0,0));
            await assertPuppyHeroFlow(page);
            await assertPuppyEditorialContent(page);
            await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
            await page.waitForFunction(()=>{const a=document.querySelector('.footer-bellaris-liquid');if(!a)return false;const r=a.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));},{},{timeout:5000});
            await page.evaluate(()=>window.scrollTo(0,0));
            if(await page.locator('[data-puppy-landing] > header:visible').count() || !await page.locator('[data-puppy-landing] [data-home-sidebar] [data-subpage-sections]').isVisible())throw new Error('Puppy must use the shared desktop sidebar, not the old header');
            await assertSidebarHeadingType(page);
            await assertPuppyProductLinks(page);
            await assertPuppyHeroFlow(page);
            await page.setViewportSize({ width: 320, height: 640 });
            const shortButton=page.locator('#aria-puppy-check [data-aria-puppy-step="age"] button').first();
            await centerFixtureControl(shortButton);
            await page.waitForFunction(()=>{const el=document.querySelector('#aria-puppy-check [data-aria-puppy-step="age"] button');if(!el)return false;const a=el.getBoundingClientRect();return el.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2));});
            await page.setViewportSize({ width: 390, height: 844 });
            const inline = page.locator('#aria-puppy-check');
            await inline.scrollIntoViewIfNeeded();
            await inline.locator('[data-aria-puppy-step="age"]').waitFor({ state: 'visible' });
            if (await inline.locator('[data-puppy-progress] [role="progressbar"]').getAttribute('aria-valuenow')!=='1' || !await inline.getByText('Krok 1 z 2',{exact:true}).isVisible()) throw new Error('Puppy checker progress step one missing');
            await page.waitForFunction(()=>{const b=document.querySelector('#aria-puppy-check [role="progressbar"]');return b&&b.clientWidth>100&&Math.abs(b.firstElementChild.clientWidth/b.clientWidth-.5)<.03;});
            const ageFill = await readPuppyWarmFill(inline.locator('[data-aria-puppy-step="age"] output'));
            const ageStatusFill = await readPuppyWarmFill(inline.locator('[data-aria-puppy-step="age"] p[role="status"]'));
            if (!(ageFill[0] > ageFill[1] && ageFill[1] > ageFill[2] && ageFill[3] > 0) ||
                ageFill.join() !== ageStatusFill.join())
              throw new Error('Puppy age badge and eligible age guidance must share a warm orange fill');
            if (await inline.getByText(/Plemeno \(voliteľné\)/).count())
              throw new Error('Breed must not be asked in puppy age step');
            await centerFixtureControl(inline.getByRole('button', { name: /Pokračovať na očkovania/ }));
            await inline.getByRole('button', { name: /Pokračovať na očkovania/ }).click();
            if (await inline.locator('[data-puppy-progress] [role="progressbar"]').getAttribute('aria-valuenow')!=='2' || !await inline.getByText('Krok 2 z 2',{exact:true}).isVisible()) throw new Error('Puppy checker progress step two missing');
            await page.waitForFunction(()=>{const b=document.querySelector('#aria-puppy-check [role="progressbar"]');return b&&b.clientWidth>100&&Math.abs(b.firstElementChild.clientWidth/b.clientWidth-1)<.03;});
            if (!await inline.locator('[data-aria-puppy-step="vaccines"]').count())
              throw new Error('Vaccination step missing');
            for (let i = 0; i < 3; i++) {
              const yes=inline.locator('fieldset').nth(i).getByText('Áno', { exact: true });
              await centerFixtureControl(yes); await yes.click();
            }
            const eligibleFill = await readPuppyWarmFill(inline.getByText(/^Orientačné overenie je splnené/));
            if (ageFill.join() !== eligibleFill.join())
              throw new Error('Positive puppy vaccination guidance must use the same warm orange fill');
            await centerFixtureControl(inline.getByRole('button', { name: /Pokračovať na kontakt/ }));
            await inline.getByRole('button', { name: /Pokračovať na kontakt/ }).click();
            const leadDialog = page.locator('[role="dialog"]').filter({ has: page.locator('[data-lead-step-form]') }).last();
            await leadDialog.waitFor({ state: 'visible' });
            await assertCompactPuppyContact(leadDialog);
            const puppyBreed = leadDialog.getByLabel('Ako sa volá váš psík?');
            if (!await puppyBreed.isVisible() || await puppyBreed.inputValue() !== '')
              throw new Error('Breed field missing or prefilled in final contact form');
            await puppyBreed.fill('Írsky vlkodav');
            if (await puppyBreed.inputValue() !== 'Írsky vlkodav')
              throw new Error('Puppy contact breed must remain editable');
            await page.screenshot({ path: path.join(out, 'puppy-aria-' + engine + '-390-contact-form.png') });
            await leadDialog.getByRole('button', { name: 'Close' }).click();
            await leadDialog.waitFor({ state: 'hidden' });
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.waitForTimeout(190);

            await assertPuppyHasNoFloatingAria(page);

            // Simulate failed lead, separate recover_contact, then accepted
            // lead. Every POST is fulfilled within Playwright: no Supabase,
            // SMS, email, CRM or real marketing conversion is sent.
            await page.evaluate(()=>{
              const consent={...JSON.parse(localStorage.getItem('chvostikovo-cookies')||'{}'),
                version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,analytics:true,marketing:false};
              localStorage.setItem('chvostikovo-cookies',JSON.stringify(consent));
              window.dispatchEvent(new CustomEvent('chvostikovo-consent-changed',{detail:consent}));
            });
            const syntheticLeads = [];
            const syntheticRecoveries = [];
            await page.route('**/functions/v1/web-form-submit', async route => {
              const payload = route.request().postDataJSON();
              if (payload?.action === 'recover_contact') {
                syntheticRecoveries.push(payload);
                await route.fulfill({
                  status: 200, contentType: 'application/json',
                  body: JSON.stringify({ recovery_saved: true }),
                });
                return;
              }
              syntheticLeads.push(payload);
              const accepted = syntheticLeads.length > 1;
              await route.fulfill({
                status: accepted ? 201 : 503,
                contentType: 'application/json',
                body: JSON.stringify(accepted ? { ok: true } : { ok: false, recovery_saved: false }),
              });
            });
            // Check the inline form before the synthetic receipt replaces it.
            await assertLocalizedMontyForm(page.locator('#puppy-first-visit-form'), 'puppy-first-visit', false);
            const bottom=page.locator('#puppy-bottom-contact [data-lead-step-form]');
            if(await bottom.getAttribute('data-lead-step')!=='1'||await bottom.locator('[data-lead-contact-step], input[name="zaujem"]').count()||
              await page.locator('main [data-lead-step-form]').count()!==1||
              await page.locator('#puppy-benefits article h3').count()!==3||
              await page.locator('#recenzie, #recenzie-dalsie, #puppy-pricing, [data-first-visit-step], [data-puppy-visit-check]').count())
              throw new Error('Puppy must render three benefits, one direct form and none of the retired sections');
            const note=await page.locator('#puppy-perspective [data-puppy-benefits-note]').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,weight:Number(getComputedStyle(el.querySelector('h2')).fontWeight),size:parseFloat(getComputedStyle(el.querySelector('h2')).fontSize)}));
            if(note.bg!=='rgb(255, 231, 189)'||note.weight<700||note.size<16)throw new Error('Puppy benefits note emphasis missing');
            await advanceLeadContact(bottom,'Kríženec');
            await centerFixtureControl(bottom.locator('input[name="telefon"]'));
            await bottom.locator('input[name="telefon"]').fill('912345678');
            await centerFixtureControl(bottom.locator('input[type="checkbox"][required]'));
            await bottom.locator('input[type="checkbox"][required]').check();
            const submit=bottom.getByRole('button',{name:'Odoslať'});
            await activateFixtureControl(submit);
            await bottom.getByRole('alert').waitFor({state:'visible'});
            const source='puppy_landing_bottom';
            const events=(name, from)=>trackedEvents.filter(e=>e.name===name&&e.source===from);
            if(events('form_submit',source).length)throw new Error('Failed synthetic lead must not count as conversion');
            await activateFixtureControl(submit);
            await page.locator('#puppy-bottom-contact [data-lead-step-success]').waitFor({state:'visible'});
            for(let i=0;i<12&&!events('form_submit',source).length;i++)await page.waitForTimeout(100);
            if(trackedEvents.some(e=>/^puppy_landing_(en_)?aria_chat/.test(e.source)) ||
              events('form_submit',source).length!==1 || syntheticLeads.length!==2 || syntheticRecoveries.length<1 ||
              !syntheticLeads.every(data=>data.form_type==='lead' && data.cta_source===source &&
                data.interest_reason==='Chcem sa informovať o škôlke' && data.dog_name==='Kríženec' && !data.puppy_check))
              throw new Error('Puppy isolated direct lead, event and recovery contract');
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.waitForTimeout(120);
          }
          // Shared Slovak Hero CTA: approved home single interest CTA; other routes retain their pair.
          // Layout regression 320/375/390/1440 in Chromium and Safari WebKit.
          if (!bellaris && ['/', '/psia-skolka-kosice/', '/strazenie-psov-kosice/'].includes(url.pathname) && !isAriaPage) {
            const verifyReviewAndTaxiSpacing=async()=>{
                const result=await page.evaluate(async()=>{
                  await document.fonts.ready;
                  const hero=document.querySelector('#top');
                  const portrait=document.querySelector('[data-daycare-intro="home"] img').getBoundingClientRect();
                  const taxi=document.querySelector('#cennik [data-home-taxi]');
                  const range=document.createRange();range.selectNodeContents(taxi.querySelector('p:last-child'));
                  const text=[...range.getClientRects()].filter(r=>r.width>0);
                  const lines=new Set(text.map(r=>Math.round(r.top))).size;
                  const car=taxi.querySelector('img').getBoundingClientRect();
                  return {clearance:portrait.top-document.querySelector('[data-home-short-reviews]').getBoundingClientRect().bottom,lines,
                    artClear:text.every(r=>r.right<=car.left+1),price:taxi.querySelector('.daycare-taxi-price').textContent};
                });
                if(result.clearance<5||result.lines<1||result.lines>2||!result.artClear||!/^5\s*€\s*\/\s*jazda$/u.test(result.price))
                  throw new Error('Home review/taxi layout at '+(await page.viewportSize()).width+'px: '+JSON.stringify(result));
              };
            if (url.pathname === '/') {
              await page.setViewportSize({width:820,height:900});
              await assertHomeTabletRows(page);
              await verifyReviewAndTaxiSpacing();
            }
            for (const width of [320, 375, 390, 1440]) {
              await page.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
              if(url.pathname==='/'&&width>=1024)await verifyReviewAndTaxiSpacing();
              const hero = page.locator('section.hero-safe-top').first();
              const primary = url.pathname === '/'
                ? (width<1024?hero.locator('[data-home-hero-interest-cta]:visible'):page.locator('[data-home-sidebar] [data-sidebar-visit]'))
                : hero.locator('.hero-cta-primary:visible').first();
              // Earlier interactions use this page; restore the initial Hero position before measuring.
              await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
              const homeRoute = url.pathname === '/';
              // Measure the exact viewport and visible control together. A delayed
              // WebKit response must be judged by its DOM, not a second polling clock.
              const readHeroState = () => page.evaluate(({homeRoute,width}) => {
                const root=document.querySelector(homeRoute?'#top.hero-safe-top':'section.hero-safe-top');
                const visible=el=>{
                  if(!el)return false;
                  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
                  return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility==='visible';
                };
                const count=selector=>root?[...root.querySelectorAll(selector)].filter(visible).length:0;
                const button=homeRoute?(width<1024?root?.querySelector('[data-home-hero-interest-cta]'):document.querySelector('[data-home-sidebar] [data-sidebar-visit]')):
                  [...(root?.querySelectorAll('.hero-cta-primary')||[])].find(visible);
                return {innerWidth,desktop:matchMedia('(min-width: 1024px)').matches,scrollY:window.scrollY,expectedVisible:visible(button),
                  primaryCount:count('.hero-cta-primary'),text:button?.textContent.trim(),photoCount:count('[data-home-hero-photo]'),
                  visibleFormCount:count('[data-lead-step-form]'),visibleApplicationCount:count('[data-application-form]'),visibleHandoffCount:count('[data-hero-application-handoff]'),visiblePairCount:count('.hero-cta-pair')};
              },{homeRoute,width});
              const deadline=Date.now()+4500;
              const ready=state=>state.innerWidth===width&&state.desktop===(width>=1024)&&state.expectedVisible&&(homeRoute&&width>=1024?state.primaryCount===0&&state.visibleApplicationCount===1&&state.visibleHandoffCount===1:state.primaryCount===1);
              let homeState;
              do {
                homeState=await readHeroState();
                if(ready(homeState)||Date.now()>=deadline)break;
                await new Promise(resolve=>setTimeout(resolve,80));
              } while(true);
              if(!ready(homeState))throw new Error('Hero viewport or prominent CTA did not settle: '+JSON.stringify({expected:width,...homeState}));
              const ctaPair = hero.locator('.hero-cta-pair:visible');
              if(url.pathname==='/'&&width<1024){
                const heroCopy=await primary.evaluate(node=>{
                  const range=document.createRange();range.selectNodeContents(node);
                  const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
                  const outer=node.getBoundingClientRect(), arrow=parseFloat(getComputedStyle(node,'::after').width)||0;
                  return rects.length>0&&new Set(rects.map(r=>Math.round(r.top))).size===1&&rects.every(r=>r.left>=outer.left&&r.right<=outer.right-arrow-3)&&
                    node.getAttribute('href')==='/prihlaska-do-skolky/';
                });
                if(!heroCopy)throw Error('The one-line Home mobile visit button did not fit at '+width);
              }
              if (url.pathname === '/') {
                if (width < 1024) {
                  if (homeState.photoCount !== 2 || !homeState.expectedVisible ||
                      homeState.text !== 'Chcem prihlásiť psíka' || homeState.visibleFormCount !== 0 || homeState.visibleApplicationCount !== 0 || homeState.visiblePairCount)
                    throw new Error('Mobile HOME needs two photos, a visit button and a closed enquiry: ' + width);
                } else {
                  if ((await primary.innerText()).trim() !== 'Chcem prihlásiť psíka' || homeState.visibleFormCount !== 0 || homeState.visibleApplicationCount !== 1 || homeState.visibleHandoffCount !== 1)
                    throw new Error('Desktop HOME needs sidebar visit CTA and visible approved application step: ' + width);
                  await assertHomeHeroDesktop(page);
                  if(restricted){
                    const fallback=await context.newPage();
                    try{
                      await fallback.addInitScript(()=>{Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw new DOMException('Storage blocked by privacy settings','SecurityError');}});});
                      await fallback.setViewportSize({width:1440,height:900});await fallback.goto(url.href);
                      const notice=fallback.locator('[data-cookie-consent][role="dialog"]');await notice.waitFor({state:'visible'});await activateFixtureControl(notice.locator('[data-cookie-action="necessary"]'));await notice.waitFor({state:'hidden'});
                      const form=fallback.locator('#top [data-application-form]'),cta=form.locator('[data-hero-application-handoff]');
                      await form.locator('input[name=pes]').fill('Fixture Dog');await form.locator('input[name=plemeno]').fill('Fixture Breed');await cta.click();
                      await form.getByRole('alert').getByText(/doplniť znova/).waitFor({state:'visible'});
                      if(await cta.innerText()!=='Otvoriť prihlášku'||await cta.getAttribute('href')!=='/prihlaska-do-skolky/')throw Error('Storage-unavailable enrollment must offer a working explicit restart');
                      await Promise.all([fallback.waitForURL(/\/prihlaska-do-skolky\/$/),cta.click()]);
                      const application=fallback.locator('[data-application-form]');await application.locator('input[name=pes]').waitFor({state:'visible'});
                      if(new URL(fallback.url()).search||await application.locator('input[name=pes]').inputValue()||await application.locator('input[name=plemeno]').inputValue()||await application.locator('input[name=meno]').isVisible())throw Error('Restricted storage must open a clean ordinary dog-first application without personal data in URL');
                    }finally{await fallback.close();}
                  }
                }
                if(width===320){
                  // The old decorative review cutout moved out of Home.
                  // Check an actual Hero photo before the narrow layout measurement.
                  const image=page.locator('#top [data-home-hero-photo]:visible img').first();
                  await image.scrollIntoViewIfNeeded({timeout:10000});
                  await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,
                    await image.elementHandle({timeout:5000}),{timeout:10000});
                  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
                  await page.waitForFunction(()=>scrollY<5,null,{timeout:5000});
                }
                const layout = await page.evaluate(() => {
                  const ids=['top','recenzie-dalsie','co-je-psia-skolka','preco-chvostikovo','ako-prihlasit-psika','prva-navsteva','vyhody-skolky','cennik','podmienky','o-nas','starostlivost','priestory','steniatka','psie-priatelstva','faq','kontakt'];
                  const nodes=ids.map(id=>id==='psie-priatelstva'?document.querySelector('[data-home-friendship-cta]')?.closest('section'):document.getElementById(id));
                  const photo=document.querySelector('#o-nas img'), aboutIntro=document.querySelector('#o-nas [data-about-intro]');
                  const cutout=[...document.querySelectorAll('#top [data-schoolmates-proof] img')].find(el=>el.getBoundingClientRect().width>0);
                  const inputs=[...document.querySelectorAll('input[id]')].map(el=>el.id);
                  const prices=document.querySelector('[data-home-prices]').getBoundingClientRect();
                  const taxi=document.querySelector('[data-home-taxi]');
                  const cards=[...document.querySelectorAll('[data-home-price-card]')].map(el=>el.getBoundingClientRect());
                  const aboutHeading=document.querySelector('#o-nas h2');
                  const aboutText=document.querySelector('#o-nas [data-about-expanded]');
                  const faq=document.querySelector('#faq');
                  const dock=document.querySelector('.mobile-dock[data-variant="main"]');
                  const heroCta=[...document.querySelectorAll('#top .hero-cta-primary')].find(el=>el.getBoundingClientRect().width>0);
                  const videoGrid=document.querySelector('#preco-chvostikovo [data-home-video-layout]');
                  return {
                    ordered:nodes.every((node,i)=>node && (!i || !!(nodes[i-1].compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING)))&&document.querySelectorAll("#kontakt").length===1&&nodes.at(-1)?.matches("footer[data-footer-editorial]")&&!!nodes.at(-1)?.querySelector("a[href^=tel]"),
                    reviewsOutsideHero:!document.querySelector('#top [data-review-card]')&&[...document.querySelectorAll('[data-home-short-reviews] [data-review-manual]')].find(el=>el.getBoundingClientRect().width>0)?.querySelectorAll('[data-review-pair] [data-review-card]').length===(innerWidth>=1024?3:6),
                    tickerAbsent:!document.querySelector('main .info-ticker-track'),
                    redundantBadgesAbsent:!document.querySelector('#o-nas [data-hero-benefits], #top [data-hero-benefits]'),
                    bottomInquiry:!document.querySelector('#kontakt [data-monty-contact]')&&document.querySelectorAll('#kontakt a[href="tel:+421951069395"]').length===1&&!document.querySelector('#kontakt [data-lead-step-form],#kontakt [data-application-form]'),
                    aboutWidth:(()=>{const h=aboutHeading.getBoundingClientRect(),p=photo.getBoundingClientRect();return p.width>0&&h.width>0&&(innerWidth>=768?p.right<=h.left+1:Math.abs(p.width-h.width)<2);})(),
                    forms:document.querySelectorAll('main [data-application-form]').length===1&&!document.querySelector('main [data-lead-step-form]')&&!!document.querySelector('#faq [data-home-faq-contact] form'),
                    uniqueFields:inputs.length===new Set(inputs).size,
                    cutout:!!cutout && cutout.complete && cutout.naturalWidth>0,
                    palette:document.body.classList.contains('site-brand') && getComputedStyle(document.querySelector('#top h1')).color==='rgb(184, 46, 127)',
                    noHomeSalesBox:!document.querySelector('#top .home-hero-copy'),
                    noMobileSalesBox:innerWidth>=1024 || [...document.querySelectorAll('#top .home-hero-copy')].every(el=>el.getBoundingClientRect().height===0),
                    mobileOrangePhrase:innerWidth>=1024 || (() => {
                      const el=document.querySelector('[data-home-mobile-orange-phrase]');
                      return el?.textContent?.trim()==='váš psík zamiluje' &&
                        getComputedStyle(el).color==='rgb(255, 164, 20)';
                    })(),
                    homeHeroResponsiveMedia:(() => {
                      const images=[...document.querySelectorAll('#top [data-home-hero-photo] img')];
                      return images.length===2 && images.every((img,index) => {
                        const desktop=!!img.closest('[data-home-stage3-desktop-photos]');
                        if(desktop)return img.parentElement?.querySelector('source[media="(max-width: 1023.98px)"]')&&(!img.getClientRects().length?img.currentSrc.startsWith('data:image/gif'):img.complete&&img.naturalWidth>0&&img.getAttribute('srcset')?.includes('384w'));
                        const hints=[...document.querySelectorAll('link[rel=preload][as=image][media="(max-width: 1023.98px)"]')].filter(link =>
                          link.getAttribute('imagesrcset')===img.getAttribute('srcset') && link.getAttribute('imagesizes')===img.getAttribute('sizes'));
                        const firstStyle=document.head.querySelector('link[rel=stylesheet]');
                        const early=index!==0 || (hints[0]?.getAttribute('fetchpriority')==='high' && firstStyle &&
                          (hints[0].compareDocumentPosition(firstStyle) & Node.DOCUMENT_POSITION_FOLLOWING)!==0);
                        return img.getAttribute('srcset')?.includes('384w') && img.getAttribute('srcset')?.includes('672w') &&
                          !!img.getAttribute('sizes') && img.parentElement?.querySelector('source[media="(min-width: 1024px)"]') && hints.length===1 && early &&
                          (innerWidth>=1024
                            ? img.currentSrc.startsWith('data:image/gif') && !img.getClientRects().length
                            : img.complete && img.naturalWidth>0 && img.currentSrc.includes('-card-'));
                      });
                    })(),
                    mobileHeroPhotoOrder:innerWidth>=1024 || (() => {
                      const images=[...document.querySelectorAll('#top [data-home-hero-photo] img')].filter(img=>img.getClientRects().length);
                      const cta=document.querySelector('#top [data-home-hero-interest-cta]');
                      const reviews=[...document.querySelectorAll('#top [data-schoolmates-proof]')].find(el=>el.getBoundingClientRect().height>0);
                      if (images.length!==2 || !cta || !reviews) return false;
                      const a=images[0].getBoundingClientRect(), b=images[1].getBoundingClientRect();
                      const c=cta.getBoundingClientRect(), d=reviews.getBoundingClientRect();
                      return images.every(img=>img.complete && img.naturalWidth>0) &&
                        Math.abs(a.top-b.top)<2 && a.right<=b.left+2 &&
                        Math.min(a.width,b.width)>80 &&
                        c.top>=a.bottom+10 && d.top>=c.bottom+14 && !document.getElementById('home-hero-interest') &&
                        a.left>=-1 && b.right<=innerWidth+1;
                    })(),
                    introResponsive:(()=>{const intro=document.querySelector('[data-daycare-intro=home]'),img=intro.querySelector('img').getBoundingClientRect(),copy=intro.querySelector('[data-home-daycare-explanation]').getBoundingClientRect();return innerWidth>=768?img.right<=copy.left+2:img.top>=copy.bottom-2;})(),
                    careBeforeGalleryAfterAbout:(()=>{const about=document.getElementById('o-nas'),care=document.getElementById('starostlivost'),gallery=document.querySelector('main > section[aria-label="Fotogaléria zo psiej škôlky Chvostíkovo"]');return about.nextElementSibling===care&&care.nextElementSibling===gallery&&gallery.nextElementSibling?.id==='priestory'&&care.querySelectorAll('article img').length===4&&care.querySelectorAll('article h3').length===4&&care.querySelectorAll('a[href="/v-com-je-chvostikovo-ine/#o-nas"]').length===1&&!care.querySelector('article p');})(),
                    mobileHeroBreathingAndThinCta:innerWidth>=640 || (() => {
                      const section=document.getElementById('top');
                      const title=section?.querySelector('h1')?.getBoundingClientRect();
                      const photos=section?.querySelector('[data-home-hero-photos]')?.getBoundingClientRect();
                      const cta=section?.querySelector('[data-home-hero-interest-cta]')?.getBoundingClientRect();
                      const reviews=[...document.querySelectorAll('#top [data-schoolmates-proof]')].find(el=>el.getBoundingClientRect().height>0)?.getBoundingClientRect();
                      if(!section || !title || !photos || !cta || !reviews) return false;
                      const shortNarrow=innerWidth<380 && innerHeight<=800;
                      const topSpace=parseFloat(getComputedStyle(section.querySelector('[data-home-hero-core]')).paddingTop);
                      return topSpace >= (shortNarrow ? 16 : 30) &&
                        photos.top>=title.bottom+14 && cta.top>=photos.bottom+10 &&
                        cta.height>=44 && cta.height<=49 &&
                        reviews.top>=cta.bottom+(shortNarrow ? 10 : 14) &&
                        !document.getElementById('home-hero-interest');
                    })(),
                    approachExactThree:document.querySelectorAll('#preco-chvostikovo [data-video-reasons-copy] article').length===3&&document.querySelector('#preco-chvostikovo [data-video-reasons-copy] article:last-of-type h3').textContent==='Bezpečie a pohoda sú na prvom mieste',
                    sidebarExplore:innerWidth<1024||document.querySelector('[data-home-sidebar] a[href="/#co-je-psia-skolka"]')?.textContent==='Čo je psia škôlka?',
                    desktopFormClosed:innerWidth<1024||!document.querySelector('#home-hero-inline-form,[data-form-dialog][data-visit-sheet]'),
                    friendshipInline:!!document.querySelector('[data-home-friendship-cta][href="/prihlaska-do-skolky/"]')&&!document.querySelector('[data-home-friendship-form],#home-friendship-application'),
                    firstVisitUsesOneFreeStatement:document.querySelector('#ako-prihlasit-psika [data-home-signup-step="2"] p strong:last-child')?.textContent==='Úvodná návšteva je bezplatná.'&&document.querySelector('#prva-navsteva p strong')?.textContent==='Úvodná návšteva je bezplatná.',
                    approachHeadingClear:(()=>{const title=document.querySelector('#preco-chvostikovo h2').getBoundingClientRect();const grid=videoGrid.getBoundingClientRect();return grid.top>=title.bottom&&!document.querySelector('#preco-chvostikovo [data-review-reasons-paws]');})(),
                    pricing:cards.length===2 && Math.abs(cards[0].top-cards[1].top)<2 && Math.abs(cards[0].bottom-cards[1].bottom)<2 && cards[1].left>=cards[0].right+7 &&
                      !document.querySelector('#cennik [data-daycare-price-cta]') &&
                      document.querySelectorAll('#cennik [data-home-pricing-application-cta]').length===1 &&
                      document.querySelector('#cennik [data-home-pricing-application-cta]').getBoundingClientRect().height>=44 &&
                      !!document.querySelector('#cennik [data-home-price-card="pass"] [data-pass-app-benefit]'),
                    pricingAmounts:(()=>{const pass=document.querySelector('[data-home-price-card="pass"]'),single=document.querySelector('[data-home-price-card="single"]');
                      const value=pass.querySelector('[data-home-price]'),sv=single.querySelector('[data-home-price]'),saving=pass.querySelector('[data-home-best-value]');
                      return /20\s*€\s*\/ deň/.test(value.textContent)&&/25\s*€\s*\/ deň/.test(sv.textContent)&&
                        /200\s*€\s*·\s*10 vstupov/.test(pass.querySelector('[data-home-pass-total]').textContent)&&
                        !saving&&!!single.querySelector('[data-price-app-booking]:not([data-pass-app-benefit])')&&!/prehľad zostávajúcich vstupov/.test(single.querySelector('[data-price-app-booking]').textContent)&&!!pass.querySelector('[data-pass-app-benefit]')&&
                        !/od prvého vstupu|platí|platnosť/i.test(pass.textContent)&&
                        !document.querySelector('#cennik [data-daycare-visit-hours]')&&
                        /Škôlka na rezerváciu\s+Pondelok\s*[–-]\s*piatok\s+7:00\s*[–-]\s*17:00/i.test(document.querySelector('footer')?.innerText.replace(/\s+/gu,' ').trim()||'')&&
                        Math.abs(sv.getBoundingClientRect().top-value.getBoundingClientRect().top)<2;
                    })(),
                    passApricot:(()=>{const s=getComputedStyle(document.querySelector('[data-home-price-card="pass"]'));return s.backgroundColor==='rgb(255, 225, 190)'&&s.boxShadow.includes('rgb(255, 164, 20) 0px 0px 0px 3px inset');})(),
                    taxiCentered:!!taxi&&taxi.getBoundingClientRect().top>=prices.bottom+7&&/5\s*€\s*\/ jazda/.test(taxi.textContent)&&
                      !!taxi.querySelector('img[src*="dante-dog-taxi"]')&&Math.abs((taxi.getBoundingClientRect().left+taxi.getBoundingClientRect().right-prices.left-prices.right)/2)<2&&
                      (innerWidth<640 || (taxi.getBoundingClientRect().width>=384 && taxi.getBoundingClientRect().width<=513 && taxi.getBoundingClientRect().width<prices.width &&
                        taxi.querySelector('img').getBoundingClientRect().width>=taxi.getBoundingClientRect().width*.47)),
                    compactIncludedHeading:[...document.querySelectorAll('#cennik [data-daycare-included] h4')].length===2,
                    aboutExpanded:!document.querySelector('#o-nas summary')&&aboutHeading.textContent==='Kto sa postará o vášho psíka?'&&!!document.querySelector('#o-nas p strong')&&aboutHeading.scrollWidth<=aboutHeading.clientWidth+2&&document.querySelectorAll('#o-nas p').length===1,
                    aboutNoOrphan:document.querySelector('#o-nas p').scrollWidth<=document.querySelector('#o-nas p').clientWidth+2,
                    aboutStack:!!photo&&photo.alt.includes('Majitelia')&&!!document.querySelector('#o-nas p strong')&&document.querySelector('#o-nas p strong').textContent==='Sme Adriana a Marek.'&&!document.querySelector('#o-nas [data-about-expanded],[data-home-owner-trust]'),
                    faqContactResponsiveWidth:(()=>{const card=faq.querySelector('[data-home-faq-contact]'), question=faq.querySelector('button[aria-expanded]');if(!card||!question)return false;const c=card.getBoundingClientRect(),q=question.getBoundingClientRect();return c.width<=q.width+2 && (innerWidth>=1024?Math.abs(c.width-q.width)<2:c.width<=512+2) && card.scrollWidth<=card.clientWidth+2 && getComputedStyle(card).backgroundColor==='rgba(255, 252, 248, 0.94)';})(),
                    singleHomeFaq:!document.getElementById('home-early-faq') && faq.querySelectorAll('h3 > button[aria-expanded][aria-controls]').length===10 && !faq.querySelector('a[href="/caste-otazky"]') && !!faq.querySelector('[data-home-faq-contact]') && [...faq.querySelectorAll('button')].some(b=>b.textContent.includes('Pre koho je škôlka určená?')) && !document.querySelector('#starostlivost button[aria-expanded]') && !document.querySelector('#podmienky a[href="#aria-puppy-check"]'),
                    pricingAndLowerReviews:document.getElementById('cennik').nextElementSibling?.id==='podmienky'&&document.getElementById('top').nextElementSibling?.id==='recenzie-dalsie'&&!document.querySelector('#aria-puppy-check'),
                    orangeRequirementHeadings:(()=>{const cards=[...document.querySelectorAll('#podmienky article')];return cards.length===5&&cards.every(el=>getComputedStyle(el.querySelector('h3')).color==='rgb(147, 69, 0)'&&getComputedStyle(el).boxShadow.includes('rgb(224, 145, 73)'));})(),
                    approvedMainDock:(()=>{const style=getComputedStyle(dock.querySelector('.mobile-dock-bar'));return innerWidth>=1024||style.backgroundColor==='rgb(255, 255, 255)'&&style.backgroundImage==='none';})(),
                    distinguishMainDock:(()=>{
                      const bar=dock.querySelector('.mobile-dock-bar');
                      const visible=selector=>[...bar.querySelectorAll(selector)].find(el=>el.getClientRects().length);
                      const tone=el=>el?getComputedStyle(el).backgroundColor:null;
                      const active=bar.querySelector('.mobile-dock-item[aria-current="location"]');
                      return dock.hasAttribute('data-one-row-dock') && (innerWidth>=1024||tone(bar)==='rgb(255, 255, 255)') &&
                        (!active || innerWidth>=1024 || tone(active)==='rgb(184, 46, 127)'&&getComputedStyle(active).color==='rgb(255, 255, 255)') && !dock.querySelector('[data-language-switch]') &&
                        !visible('.mobile-dock-apply');
                    })(),
                    mainMenuOrder:(()=> {
                      const visible=el=>!!el?.getClientRects().length;
                      const hrefs=links=>[...links].map(el=>el.getAttribute('href')).join('|');
                      const sidebar=document.querySelector('[data-home-sidebar]');
                      if(innerWidth<1024) return visible(dock)&&!visible(sidebar)&&
                        !dock.querySelector('[data-dock-visit-trigger]')&&
                        visible(dock.querySelector('[data-dock-contact-trigger]'))&&dock.hasAttribute('data-seven-item-dock')&&
                        [...dock.querySelectorAll('.mobile-dock-bar > .mobile-dock-item')].filter(visible).map(el=>el.textContent.trim()).join('|')==='Domov|Ako prihlásiť|Cenník|V čom sme iní|Priestory|Kontakt|Menu'&&
                        hrefs([...dock.querySelectorAll('.mobile-dock-bar > a')].filter(visible))==='/|/#ako-prihlasit-psika|/#cennik|/v-com-je-chvostikovo-ine/#nas-pristup|/priestory-skolky/';
                      const visit=sidebar?.querySelector('[data-sidebar-visit][href="/prihlaska-do-skolky/"]'),logo=sidebar?.querySelector('.chv-sidebar-logo[href="/"]'),footer=sidebar?.querySelector('.chv-sidebar-footer');
                      return visible(sidebar)&&!visible(dock)&&visible(visit)&&visible(logo)&&sidebar.firstElementChild===logo&&visit.nextElementSibling===footer&&logo.getBoundingClientRect().height>=44&&visit.getBoundingClientRect().height>=44&&visit.getBoundingClientRect().bottom<=footer.getBoundingClientRect().top+1&&
                        visible(sidebar.querySelector('[data-sidebar-contact][aria-haspopup="dialog"]'))&&
                        sidebar.querySelector('h2[data-sidebar-home]:not([tabindex],[aria-current])')?.textContent==='Psia škôlka'&&
                        hrefs(sidebar.querySelectorAll('[data-sidebar-topics] a'))==='/#co-je-psia-skolka|/#ako-prihlasit-psika'&&
                        hrefs(sidebar.querySelectorAll('[data-sidebar-about] a'))==='/v-com-je-chvostikovo-ine/#nas-pristup|/v-com-je-chvostikovo-ine/#recenzie|/v-com-je-chvostikovo-ine/#o-nas|/v-com-je-chvostikovo-ine/#starostlivost|/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy|/v-com-je-chvostikovo-ine/#vyhody-skolky|/v-com-je-chvostikovo-ine/#den-v-psej-skolke'&&
                        hrefs(sidebar.querySelectorAll('[data-sidebar-top-level] a'))==='/#cennik|/#podmienky|/priestory-skolky/|/#faq'&&
                        hrefs(sidebar.querySelectorAll('ul[aria-label="Produkty"] a'))===
                          '/stojan-na-misky-pre-psa|/target-na-cvicenie-pre-psov';
                    })(),
                    certs:!document.querySelector('#o-nas [data-safety-certificates]')&&!!document.querySelector('#starostlivost a[href="/v-com-je-chvostikovo-ine/#o-nas"]'),
                    formDepth:(()=>{const el=document.querySelector('#faq [data-home-faq-contact]'),style=getComputedStyle(el),rim=getComputedStyle(el,'::after');return style.boxShadow==='none'&&style.borderTopWidth==='0px'&&rim.backgroundImage.includes('rgb(186, 100, 142)')&&rim.paddingTop==='2px'&&rim.pointerEvents==='none';})(),
                    heroFormOrDesktopCta:!document.getElementById('home-hero-interest')&&(innerWidth<1024?heroCta?.getAttribute('href')==='/prihlaska-do-skolky/'&&heroCta?.getBoundingClientRect().height>=44:!!document.querySelector('[data-home-sidebar] [data-sidebar-visit][href="/prihlaska-do-skolky/"]')&&!!document.querySelector('#top [data-hero-application-handoff][href="/prihlaska-do-skolky/"]')),
                    earlyVisitAndAdmissionOrder:!!document.querySelector('#top + #recenzie-dalsie + #co-je-psia-skolka + #preco-chvostikovo + #ako-prihlasit-psika + #prva-navsteva + #vyhody-skolky + [data-mini-care-info] + #cennik + #podmienky + #o-nas + #starostlivost'),
                    opaqueCards:videoGrid.classList.contains('home-approach-editorial')&&getComputedStyle(videoGrid).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(videoGrid.querySelector('[data-video-reasons-copy]')).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(videoGrid).boxShadow!=='none',
                    approachHubCta:document.querySelector('#preco-chvostikovo a[href="/v-com-je-chvostikovo-ine/"]')?.getBoundingClientRect().height>=44&&!document.querySelector('#preco-chvostikovo [data-lead-step-form]'),
                    homeMobileVideoLayout:(()=>{const video=document.querySelector('#preco-chvostikovo video')?.getBoundingClientRect(),texts=[...document.querySelectorAll('#preco-chvostikovo [data-video-reasons-copy] article')].map(e=>e.getBoundingClientRect());return !!video&&texts.length===3&&video.width>0&&video.height>0&&video.height<=570&&video.top<videoGrid.getBoundingClientRect().top&&Math.abs(video.width/video.height-9/16)<.04&&document.querySelectorAll('#preco-chvostikovo [data-home-approach-icon]').length===3&&texts.every((r,i)=>!i||r.top>=texts[i-1].bottom-2)&&(innerWidth>=768?texts.every(r=>r.left>=video.right-2):texts[0].top>=video.bottom-1);})(),
                    homeReviewSoftShadow:(() => {
                      const track=document.querySelector('[data-home-short-reviews] [data-gesture-track="reviews"]');
                      const card=track?.querySelector('[data-review-card]:not([data-review-loop-copy] *)');
                      if (!track || !card) return false;
                      const style=getComputedStyle(card);
                      return style.borderTopWidth==='1px' && style.boxShadow!=='none' &&
                        !style.boxShadow.includes('inset') && parseFloat(getComputedStyle(track).paddingBottom)>=55;
                    })(),
                    admissionFlow:(()=>{
                      const h2s=['#o-nas h2','#podmienky h2','#prva-navsteva h2','#priestory h2'].map(sel=>document.querySelector(sel));
                      const styles=h2s.map(el=>getComputedStyle(el));
                      const rule=document.querySelector('[data-home-first-visit-notice]');
                      const vaccines=[...document.querySelectorAll('[data-home-admission-vaccines] li')].map(el=>el.textContent);
                      const hygiene=document.querySelector('[data-home-admission-hygiene]');
                      return styles.every(s=>s.fontSize===styles[0].fontSize&&s.textAlign==='center') &&
                        !rule &&
                        document.querySelectorAll('#podmienky article').length===5 && /až po dohode termínu/.test(document.querySelector('#podmienky article:last-child')?.textContent||'') &&
                        vaccines.length===3&&/besnote/.test(vaccines[0])&&/leptospiróza/.test(vaccines[1])&&/kotercovému kašľu/.test(vaccines[2])&&
                        hygiene?.querySelectorAll('p').length===3&&hygiene.querySelector('p:nth-child(2) strong')?.textContent==='Majiteľ je povinný'&&hygiene.querySelector('p:last-child strong')?.textContent==='Počas dňa psíkom zabezpečujeme pravidelné venčenie podľa ich potrieb.';
                    })(),
                    firstVisitNotDuplicated:document.querySelectorAll('#ako-prihlasit-psika [data-home-signup-step]').length===3&&document.querySelector('#ako-prihlasit-psika [data-home-signup-step="1"] h3')?.textContent==='Zavolajte nám alebo vyplňte prihlášku.'&&!document.querySelector('#ako-prihlasit-psika [data-home-signup-step="1"] p')&&!document.querySelector('#prva-navsteva [data-home-visit-stage],#prva-navsteva [data-lead-step-form]'),
                    frostForm:(()=>{const el=document.querySelector('#faq [data-home-faq-contact]'),style=getComputedStyle(el);return el.classList.contains('form-liquid-surface')&&style.backdropFilter.includes('blur')&&style.backgroundColor==='rgba(255, 252, 248, 0.94)'&&style.borderTopColor==='rgba(0, 0, 0, 0)'&&style.boxShadow==='none'&&getComputedStyle(el,'::after').backgroundImage.includes('rgb(186, 100, 142)')&&getComputedStyle(el,'::after').pointerEvents==='none';})(),
                    firstVisit:(()=>{const section=document.getElementById('prva-navsteva'),link=section.querySelector('a');return section.querySelector('h2').textContent==='Úvodná návšteva'&&section.querySelectorAll('a').length===1&&link.getAttribute('href')==='/v-com-je-chvostikovo-ine/#priebeh-uvodnej-navstevy'&&link.getBoundingClientRect().height>=44&&!section.querySelector('[data-home-visit-safety]');})(),
                    pricingFits:[...document.querySelectorAll('[data-home-pricing-columns] *')].every(el=>el.scrollWidth<=el.clientWidth+2),
                    paws:!!document.querySelector('#top .paw-trail-background'),
                  };
                });
                if(Object.values(layout).some(value=>!value)) throw new Error('Home brand/layout regression at '+width+'px: '+JSON.stringify(layout));
                if (width===320) {
                  // Narrow Android short viewport: review proof visible above
                  // the dock; controls remain >=44px despite compact mode.
                  await page.setViewportSize({width:320,height:760});
                  await page.locator('[data-home-short-reviews] [data-review-card]').first().scrollIntoViewIfNeeded();
                  const narrow=await page.evaluate(()=>{
                    const review=document.querySelector('[data-home-short-reviews] [data-review-card]')?.getBoundingClientRect();
                    const dock=document.querySelector('.mobile-dock[data-variant="main"]')?.getBoundingClientRect();
                    const item=document.querySelector('.mobile-dock[data-variant="main"] .mobile-dock-item')?.getBoundingClientRect();
                    return {visible:review&&dock?Math.min(review.bottom,dock.top)-review.top:0, buttonHeight:item?.height};
                  });
                  if (narrow.visible<110 || narrow.buttonHeight<44 || narrow.buttonHeight>55)
                    throw new Error('Narrow Android review covered by dock: '+JSON.stringify(narrow));
                  await page.setViewportSize({width:320,height:844});
                  await page.evaluate(() => window.scrollTo(0, 0));
                }
                // ContextFaq mounts its CTA only while the disclosure is open:
                // verify the actual clickable link after user interaction,
                // rather than querying a deliberately unmounted child.
                const puppyToggle=page.locator('#faq button').filter({hasText:'Pre koho je škôlka určená?'});
                await centerFixtureControl(puppyToggle);
                await puppyToggle.click();
                const puppyLink=page.locator('#faq a[href="/psia-skolka-pre-steniatka"]');
                await puppyLink.waitFor({state:'visible',timeout:5000});
                if(await page.locator('#aria-puppy-check').count())throw new Error('Expanded SK puppy FAQ must link to the dedicated route, not a local checker');
                await centerFixtureControl(puppyToggle);
                await puppyToggle.click();
                await puppyLink.waitFor({state:'hidden',timeout:5000});
              } else if (width < 1024) {
                if (!await ctaPair.isVisible()) throw new Error('Mobile Hero CTA pair missing at ' + width);
                const shape = await ctaPair.evaluate(el => {
                  const primary = el.querySelector('.hero-cta-primary');
                  const secondary = el.querySelector('.hero-cta-secondary');
                  const label = secondary?.querySelector('span');
                  const icon = secondary?.querySelector('.hero-cta-icon');
                  if (!primary || !secondary || !label || !icon) return null;
                  const b = el.getBoundingClientRect(), p = primary.getBoundingClientRect(), s = secondary.getBoundingClientRect();
                  return {
                    viewportWidth: window.innerWidth, left: b.left, right: b.right,
                    primaryWidth: p.width, secondaryWidth: s.width, text: secondary.textContent?.trim(),
                    nowrap: getComputedStyle(secondary).whiteSpace === 'nowrap',
                    labelRight: label.getBoundingClientRect().right,
                    iconLeft: icon.getBoundingClientRect().left,
                    iconRight: icon.getBoundingClientRect().right,
                    secondaryRight: s.right,
                  };
                });
                if (!shape || !shape.nowrap || !shape.text?.includes('Viac o škôlke'))
                  throw new Error('Mobile second CTA must stay in one line: ' + width);
                if (shape.primaryWidth <= shape.secondaryWidth * 1.35)
                  throw new Error('Mobile interest CTA must be wider: ' + width);
                if (shape.left < -1 || shape.right > shape.viewportWidth + 1)
                  throw new Error('CTA pair extends past viewport: ' + width);
                if (shape.labelRight > shape.iconLeft + 1 || shape.iconRight > shape.secondaryRight - 2)
                  throw new Error('CTA label or arrow overlaps: ' + width);
              } else {
                if (await ctaPair.count() !== 0) throw new Error('Desktop must hide the interest CTA pair');
                if (!(await primary.innerText()).includes('Viac o škôlke'))
                  throw new Error('Desktop Hero must only offer the prominent learn-more CTA');
                if (!await hero.locator('[data-lead-step-form]:visible').first().isVisible())
                  throw new Error('Desktop guided form missing beside Hero');
                if (['/', '/psia-skolka-kosice/', '/psia-skolka-pre-steniatka/'].includes(url.pathname)) {
                  // Benefit chips should start at the left edge of Hero copy,
                  // not float right. The EN hero was already left-aligned.
                  const benefits = hero.locator('[data-hero-benefits]').first();
                  if (!await benefits.isVisible()) throw new Error('Hero benefits missing on desktop');
                  const delta = await benefits.evaluate(row => {
                    // Main Hero renders a separate hidden mobile h1 first:
                    // select the actual visible heading at the active viewport.
                    const title = [...(row.closest('section')?.querySelectorAll('h1') || [])].find(node => {
                      const rect = node.getBoundingClientRect();
                      return rect.width > 0 && rect.height > 0;
                    });
                    if (!title) return null;
                    return Math.abs(row.getBoundingClientRect().left - title.getBoundingClientRect().left);
                  });
                  if (delta === null || delta > 8)
                    throw new Error('Desktop Hero benefit badges not aligned with text left edge: ' + delta);
                }
              }
              // The approved primary surface is now solid brand orange with readable dark text.
              // Keep native hover/focus feedback; a resting halo or pink arrow disk is not required.
              {
                const paint = await primary.evaluate(el => {
                  const css=getComputedStyle(el),arrow=getComputedStyle(el,'::after');
                  const lum=color=>color.match(/\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
                  return {fill:css.backgroundColor,contrast:(lum(css.backgroundColor)+.05)/(lum(css.color)+.05),height:el.getBoundingClientRect().height,rest:el.matches(':hover,:active,:focus-visible')||css.boxShadow==='none',arrow:el.hasAttribute('data-sidebar-visit')||arrow.backgroundColor==='rgba(0, 0, 0, 0)'&&arrow.backgroundImage.includes('url(')};
                });
                if(paint.fill!=='rgb(255, 164, 20)'||paint.contrast<4.5||paint.height<44||!paint.rest||!paint.arrow)
                  throw new Error('Approved solid primary CTA palette or affordance changed: '+width+' '+JSON.stringify(paint));
              }
            }
            if(url.pathname==='/' && !restricted) {
              await page.locator('[data-home-sidebar] a[href="/#co-je-psia-skolka"]').click();
              await page.waitForFunction(()=>{const y=document.getElementById('co-je-psia-skolka').getBoundingClientRect().top;return y>=0&&y<260;});
              if(await modalDialogsOutsideNotice(page).count()) throw new Error('Desktop sidebar section link opened a dialog');
              await page.setViewportSize({width:390,height:844});
              await openCompactMenu(page);
              await assertSkHomeApplicationNavigation(page,'.one-row-menu a.one-row-menu-application',true);
              if(await page.locator('#faq button').filter({hasText:'Kde sa škôlka nachádza?'}).count())throw new Error('Home location question should not duplicate the facilities detail');
              const facilitiesLink=page.locator('#priestory a[href="/priestory-skolky/"]');
              if(await facilitiesLink.count()!==1)throw new Error('HOME must link to the current full facilities page');
              const facilitiesPage=await page.context().newPage();
              try{
                await facilitiesPage.goto(new URL(await facilitiesLink.getAttribute('href'),base).href);
                const locationCard=facilitiesPage.locator('[data-spaces-arrival]');
                await locationCard.waitFor({state:'visible'});
                const locationText=await locationCard.innerText();
                for(const value of ['Poľskej 6','Starou nemocnicou a Verejným cintorínom','Rastislavov','autoumyvár','bezplatné parkovisko','12 a 54','Telekomom'])if(!locationText.includes(value))throw new Error('Moved facilities location content missing '+value);
                const boldLocation=(await locationCard.locator('strong').allTextContents()).join('|');
                for(const value of ['Poľskej 6','Starou nemocnicou a Verejným cintorínom','Rastislavov','autoumyvár','bezplatné parkovisko','12 a 54','Telekomom'])if(!boldLocation.includes(value))throw new Error('Moved facilities location emphasis missing '+value);
                if(await locationCard.locator('a').count()!==0||await facilitiesPage.locator('footer [data-daycare-arrival-map]').getAttribute('href')!==readPublicContent().MAP_LINK)throw new Error('Moved facilities map must remain in footer only');
                await facilitiesPage.goto(new URL('/#faq-home-12',base).href);
                await facilitiesPage.waitForURL(new URL('/priestory-skolky/#spaces-arrival-title',base).href);
              }finally{await facilitiesPage.close();}
              const puppyFaq=page.locator('#faq button').filter({hasText:'Pre koho je škôlka určená?'});
              // Center the real disclosure and link above the fixed mobile dock.
              if(await puppyFaq.getAttribute('aria-expanded')!=='true') {
                await centerFixtureControl(puppyFaq);
                await puppyFaq.click();
              }
              const homePuppyLink=page.locator('#faq a[href="/psia-skolka-pre-steniatka"]');
              await homePuppyLink.waitFor({state:'visible',timeout:5000});
              const mergedEligibility=await page.locator('#faq-home-7').innerText();
              for(const part of ['malých, stredných aj veľkých','4 mesiacov','kompletným očkovaním','bezpečne fungovať v kolektíve','bezplatnej úvodnej návšteve'])if(!mergedEligibility.includes(part))throw new Error('Merged eligibility content missing '+part);
              if(await page.locator('#aria-puppy-check').count())throw new Error('SK FAQ must point to the dedicated Puppy route');
              const contact=await openHomeDesktopVisit(page),inquiry=contact.locator('[data-lead-step-form]');await assertFreshCompactHomeLead(inquiry,'home_dock_contact_form');await advanceLeadContact(inquiry);await inquiry.locator('[role="progressbar"][aria-valuenow="2"]').waitFor({state:'attached',timeout:7000});await inquiry.locator('input[name="telefon"]').waitFor({state:'visible',timeout:7000});await inquiry.getByRole('button',{name:'Späť',exact:true}).click();await waitForLeadHeadingFocus(inquiry,1);await closeHomeDesktopVisit(page,contact);
              await assertSkHomeApplicationNavigation(page,'[data-home-friendship-cta]',true);
              await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
            }
            await page.setViewportSize({ width: 390, height: 844 });
          }
          // New LEAD pilot: one question at a time without any real submission.
          if (!bellaris && !restricted && url.pathname === '/psia-skolka-kosice/' && !isAriaPage) {
            const wizard = page.locator('#lead-form [data-lead-step-form]');
            if (!await wizard.isVisible()) throw new Error('Missing inline mobile lead wizard');
            // 19 Nov LEAD funnel: proof before first contact, editable inline entries,
            // and no regression to the existing wizard/backend contract.
            const order = await page.evaluate(() => {
              const ids = ['recenzie', 'lead-form', 'lead-benefits', 'lead-pricing', 'lead-requirements', 'lead-form-pricing'];
              return ids.map(id => {
                const el = document.getElementById(id);
                return el ? { id, top: window.scrollY + el.getBoundingClientRect().top } : null;
              });
            });
            if (order.some((item, index) => !item || (index > 0 && item.top <= order[index - 1].top)))
              throw new Error('LEAD funnel order must be reviews > first form > benefits > pricing > requirements > follow-up form: ' + JSON.stringify(order));
            if (!await page.locator('#lead-benefits [data-lead-step-form]').count())
              throw new Error('Benefits must show the guided form, not only a button');
            if (!await page.locator('#lead-form-pricing img').count())
              throw new Error('Requirements follow-up form must retain the four-dog crown');
            const video = page.locator('video[poster]').last();
            if (!await video.count() || await video.getAttribute('preload') !== 'metadata')
              throw new Error('Daycare video needs a preview and explicit in-app-browser playback');
            if (!await page.getByRole('button', { name: 'Prehrať video zo škôlky' }).count())
              throw new Error('Daycare video requires a direct user-gesture play control');
            // Prevent duplicate native Safari and custom play overlays before user interaction.
            if (await video.getAttribute('controls') !== null)
              throw new Error('Daycare video must not render native controls beneath the custom play button');
            // A real user click must start the clip wherever the browser supports MP4.
            // Some Playwright Linux images lack proprietary codecs; report that limitation.
            const supportsMp4 = await video.evaluate(el => el.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'));
            if (supportsMp4) {
              await page.getByRole('button', { name: 'Prehrať video zo škôlky' }).click();
              let played = false;
              try {
                await page.waitForFunction(() => {
                  const el = document.querySelector('video[poster]');
                  return Boolean(el && !el.paused && el.currentTime > 0.05);
                }, null, { timeout: 6000 });
                played = true;
              } catch {
                const state = await video.evaluate(async el => {
                  let status = 0;
                  let contentType = null;
                  try {
                    const response = await fetch(el.currentSrc || el.src, { method: 'HEAD' });
                    status = response.status;
                    contentType = response.headers.get('content-type');
                  } catch { /* browser route or network policy */ }
                  return {
                    currentTime: el.currentTime, paused: el.paused, readyState: el.readyState,
                    networkState: el.networkState, error: el.error?.code ?? null,
                    status, contentType,
                  };
                });
                if (state.error === 4 && state.status === 200 && state.contentType?.includes('video/mp4')) {
                  console.log('Video source HTTP/MIME valid, but ' + engine + ' CI image cannot decode MP4: ' + JSON.stringify(state) + ' (physical iOS browser unverified)');
                } else {
                  throw new Error('Daycare video failed after explicit tap: ' + JSON.stringify(state));
                }
              }
              if (played && await video.getAttribute('controls') === null)
                throw new Error('Native controls must appear after playback starts');
              if (played) await video.evaluate(el => el.pause());
            } else {
              console.log('Video playback codec unavailable in ' + engine + ' CI browser; DOM-only video controls checked');
            }
            await page.locator('section.hero-safe-top .hero-cta-primary:visible').first().click();
            await page.waitForTimeout(1100);
            const placement = await page.evaluate(() => ({
              formTop: document.getElementById('lead-form').getBoundingClientRect().top,
              reviewBottom: document.getElementById('recenzie').getBoundingClientRect().bottom,
              height: window.innerHeight,
            }));
            if (placement.formTop < 115 || placement.formTop > placement.height * 0.5 || placement.reviewBottom < 110)
              throw new Error('Hero interest CTA must scroll to form with reviews still visible: ' + JSON.stringify(placement));

            await advanceLeadContact(wizard);
            if (!await wizard.locator('input[name="meno"]').isVisible() || !await wizard.locator('input[name="telefon"]').isVisible())
              throw new Error('Lead contact fields missing');
            await wizard.getByRole('button', { name: 'Späť' }).click();
            if(await wizard.locator('input[name="pes"]').inputValue()!=='Labrador')throw new Error('Wizard lost dog details on back');
            await page.setViewportSize({ width: 1440, height: 900 });
            if (!await page.locator('#lead-form-desktop [data-lead-step-form]').isVisible()) throw new Error('Missing desktop hero wizard');
            if (!await page.locator('#lead-form-pricing [data-lead-step-form]').count() || !await page.locator('[data-lead-step-form]').last().count()) throw new Error('Missing additional inline lead forms');
            await page.setViewportSize({ width: 390, height: 844 });
          }
          // Real browser-level regression: wheel over moving carousels must
          // continue page scrolling, and their computed touch-action must not
          // reserve gestures for horizontal panning only.
          if (!bellaris && !restricted) {
            const tracks = page.locator('[data-gesture-track]');
            const count = await tracks.count();
            if (url.pathname === '/' && count < 2) throw new Error('Missing homepage carousel tracks');
            const identity=el=>{
              let mode=null,wrapper=null;
              for(let node=el.parentElement;node;node=node.parentElement){
                if(node.classList.contains('lg:hidden')){mode='mobile';wrapper=node.hasAttribute('data-home-reviews-mobile')?'home-mobile':'responsive-mobile';break;}
                if(node.classList.contains('lg:block')&&node.classList.contains('hidden')){mode='desktop';wrapper=node.hasAttribute('data-home-reviews-desktop')?'home-desktop':'responsive-desktop';break;}
              }
              return {mode,wrapper,type:el.getAttribute('data-gesture-track'),size:el.getAttribute('data-review-page-size'),depth:el.getAttribute('data-review-depth'),section:el.closest('section')?.id||null};
            };
            const inventory=[];for(let i=0;i<count;i++)inventory.push(await tracks.nth(i).evaluate(identity));
            for (let i = 0; i < count; i++) {
              let targetPage=page,carousel=tracks.nth(i),responsiveContext=null;
              try{
                // The original journey retains its consent, form and scroll state.
                // Responsive hidden decks must be exercised at their actual initial
                // viewport rather than resizing an already stateful document.
                if(!await carousel.isVisible()) {
                  const mode=inventory[i].mode;
                  if(!mode)throw Error('Invisible non-responsive carousel track '+i+' '+JSON.stringify(inventory[i]));
                  responsiveContext=await browser.newContext({viewport:{width:mode==='desktop'?1440:390,height:844},isMobile:mode==='mobile',hasTouch:mode==='mobile'});
                  await responsiveContext.addInitScript(()=>localStorage.setItem('chvostikovo-cookies',JSON.stringify({version:'2026-10-03-v2',savedAt:new Date().toISOString(),necessary:true,functional:false,analytics:false,marketing:false})));
                  await responsiveContext.route('**/*',r=>['GET','HEAD'].includes(r.request().method())&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
                  targetPage=await responsiveContext.newPage();
                  const response=await targetPage.goto(url.href,{waitUntil:'domcontentloaded'});
                  if(!response?.ok()||new URL(targetPage.url()).pathname!==url.pathname)throw Error('Responsive carousel fixture reached wrong route '+targetPage.url());
                  if(url.pathname==='/'||url.pathname==='/en/dog-daycare-kosice/')await targetPage.locator('[data-one-row-dock][data-hydrated="true"]').waitFor({state:'attached'});
                  await targetPage.evaluate(()=>document.fonts.ready);
                  const targetTracks=targetPage.locator('[data-gesture-track]');
                  if(await targetTracks.count()!==count)throw Error('Responsive carousel inventory changed '+count+' -> '+await targetTracks.count());
                  carousel=targetTracks.nth(i);
                  if(JSON.stringify(await carousel.evaluate(identity))!==JSON.stringify(inventory[i]))throw Error('Responsive carousel identity changed '+i+' '+JSON.stringify(inventory[i]));
                  await carousel.waitFor({state:'visible',timeout:5000}).catch(async cause=>{const state=await targetPage.evaluate(i=>{const x=document.querySelectorAll('[data-gesture-track]')[i];return {width:innerWidth,path:location.pathname,rect:x?.getBoundingClientRect().toJSON(),state:x?.parentElement?.parentElement?.className};},i).catch(()=>null);throw Error('Responsive carousel did not become visible '+JSON.stringify({expected:inventory[i],state}),{cause});});
                }
                const touchAction = await carousel.evaluate(el => getComputedStyle(el).touchAction);
                if (touchAction !== 'auto') throw new Error('Carousel blocks vertical touch panning: ' + touchAction);
                // Settle setup before measuring a real wheel; a pending smooth
                // anchor scroll can otherwise cancel the wheel and report 0 -> 0.
                await carousel.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
                await targetPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
                const box = await carousel.boundingBox();
                if (!box) throw new Error('Invisible carousel track');
                if (engine === 'chromium') {
                  const before = await targetPage.evaluate(() => window.scrollY);
                  // Chromium can simulate wheel input; verify actual scroll chaining.
                  await targetPage.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                  await targetPage.mouse.wheel(0, 330);
                  await targetPage.waitForTimeout(320);
                  const after = await targetPage.evaluate(() => window.scrollY);
                  if (after <= before + 15)
                    throw new Error('Vertical page scroll blocked on carousel ' + i + ': ' + before + ' -> ' + after);
                } else {
                  // Mobile WebKit cannot dispatch an actual mouse wheel. Programmatic
                  // scrollBy in this carousel is altered by scroll anchoring and can
                  // return near-identical positions even when touch panning is allowed.
                  // Guard scrollability and touch-action without treating synthetic
                  // window scrolling as a real iOS swipe.
                  const gate = await targetPage.evaluate(() => {
                    const root = document.scrollingElement;
                    const overflow = getComputedStyle(document.documentElement).overflowY;
                    return { scrollable: !!root && root.scrollHeight > root.clientHeight + 20,
                      overflow };
                  });
                  if (!gate.scrollable || gate.overflow === 'hidden' || gate.overflow === 'clip')
                    throw new Error('WebKit page is not vertically scrollable over carousel ' + i);
                }
              }finally{if(responsiveContext)await responsiveContext.close();}
            }
          }
          // Check dialogs only after scrolling/carousels: Radix locks background
          // scroll while open. Keep the actual modal centered and scrollable.
          if (!bellaris && !restricted && ['/', '/psia-skolka-kosice/', '/psia-skolka-pre-steniatka/', '/strazenie-psov-kosice/', '/en/dog-daycare-kosice/'].includes(url.pathname)) {
            if (url.pathname === '/') {
              await page.setViewportSize({width:390,height:844});
              await page.goto(url.href,{waitUntil:'domcontentloaded'});
              await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
              await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
              const contact=await openHomeHeroMobile(page),inline=contact.locator('[data-lead-step-form]');
              await assertFreshCompactHomeLead(inline,'home_dock_contact_form');
              await advanceLeadContact(inline);
              await inline.locator('input[name="telefon"]').waitFor({state:'visible',timeout:5000});
              await inline.getByRole('button',{name:'Späť',exact:true}).click();
              if(await inline.locator('input[name="pes"]').inputValue()!=='Labrador')throw new Error('Retained Contact dog details were lost on Back');
              await closeHomeDesktopVisit(page,contact);
            } else {
              if (url.pathname === '/psia-skolka-kosice/') {
                await openPaidHeroEnquiry(page);
                await page.evaluate(()=>document.getElementById('aria-hero-form').scrollIntoView({block:'start',behavior:'instant'}));
              } else if (url.pathname === '/en/dog-daycare-kosice/' && await page.locator('.mobile-dock[data-one-row-dock]').count()) {
                await openCompactMenu(page,true);await assertSkHomeApplicationNavigation(page,'.one-row-menu a.one-row-menu-application',true);await openDockContact(page);await page.locator('[data-dock-contact] [data-contact-enquiry]').click();
              } else if (isPuppyPage) {
                const desktop = await page.locator('[data-sidebar-visit]').isVisible();
                if (!desktop) await page.setViewportSize({width:1280,height:844});
                await page.locator('[data-sidebar-visit]').click();
                if (!desktop) await page.setViewportSize({width:390,height:844});
              } else if (url.pathname === '/strazenie-psov-kosice/') {
                // The shared subpage dock links to local sections, not a generic Apply action.
                // Verify both preserved inquiry entries: inline Hero and the pricing dialog.
                await page.locator('.hero-cta-pair-mobile a[href="#informacie"]').click();
                await page.waitForFunction(() => location.hash === '#informacie' &&
                  document.getElementById('informacie')?.getBoundingClientRect().top < innerHeight - 32);
                const inline = page.locator('#informacie [data-lead-step-form]');
                await inline.waitFor({state:'visible', timeout:5000});
                if (await page.getByRole('dialog').count()) throw new Error('Dog-sitting Hero enquiry must remain inline');
                // Finish the previous inline anchor's scroll before the next physical hit.
                // Keep the real pointer event, modal assertion and form flow below.
                await activateFixtureControl(page.locator('#dog-sitting-pricing').getByRole('button',{name:'Chcem sa informovať',exact:true}));
              } else {
                const entry = isAriaPage ? page.locator('[data-aria-guide]').getByRole('button', { name: 'Mám záujem o škôlku' })
                  : page.locator('.mobile-dock .mobile-dock-apply').first();
                await entry.click();
              }
              if (url.pathname === '/psia-skolka-kosice/') {
              // Approved paid-LEAD section navigation: the bottom interest button
              // scrolls to the existing inline form, never opens an above-dock dialog.
              const inline = page.locator('#aria-hero-form');
              await inline.waitFor({ state: 'visible', timeout: 5000 });
              // An earlier synthetic, consented form submission in this same
              // browser case may have replaced the form with its success receipt.
              // Both are legitimate *in-page* states, unlike the retired modal.
              if (!await inline.locator('[data-lead-step-form], [data-lead-step-success]').count())
                throw new Error('Paid LEAD interest target is missing form or prior submission receipt');
              await page.waitForFunction(() => {
                const form = document.querySelector('#aria-hero-form')?.getBoundingClientRect();
                return Boolean(form && form.top >= -8 && form.top <= window.innerHeight - 32);
              }, null, {timeout: 4500});
              if (await page.getByRole('dialog').count() !== 0 ||
                  await page.locator('[data-aria-panel]').count() !== 0)
                throw new Error('Paid LEAD interest shortcut must scroll to inline form without a modal');
            } else {
            const modal = page.getByRole('dialog');
            await modal.waitFor({ state: 'visible' });
            if (!await modal.locator('[data-lead-step-form]').count())
              throw new Error('Mobile CTA must open the correct shared form');
            {const leadForm=modal.locator('[data-lead-step-form]');await advanceLeadContact(leadForm);}
            if(brandPreviewCandidate && !url.pathname.startsWith('/en/')) await assertLeadContactIntro(modal.locator('[data-lead-step-form]'));
            const modalFrame = await modal.evaluate(el => {
              const rect = el.getBoundingClientRect();
              const inner = el.querySelector('.form-dialog-scroll');
              return {
                midpointOffset: Math.abs((rect.top + rect.bottom) / 2 - window.innerHeight / 2),
                top: rect.top, bottom: rect.bottom, viewport: window.innerHeight,
                innerScrollable: !!inner && getComputedStyle(inner).overflowY === 'auto',
              };
            });
            if (modalFrame.midpointOffset > 20 || modalFrame.top < -1 || modalFrame.bottom > modalFrame.viewport + 1 || !modalFrame.innerScrollable)
              throw new Error('Mobile FormDialog is not centered/scrollable: ' + JSON.stringify(modalFrame));
            await page.keyboard.press('Escape');
            await modal.waitFor({ state: 'hidden' });
              }
            }

            if (url.pathname === '/') {
              // Verify the real standalone registration, with the original expanded dog-step geometry.
              await assertSkHomeApplicationNavigation(page,'[data-home-friendship-cta]',true);
            }
          }
          if (observeHomeResize) {
            const privacyResize = await page.evaluate(() => ({
              trace: window.__qaHomeDogResize,
              painted: Boolean(document.querySelector('.hero-wandering-dog')?.style.transform),
            }));
            if (!privacyResize.trace?.delivered || privacyResize.trace.writes || !privacyResize.painted)
              throw new Error('HOME dog must animate without mutating observed SVG during resize delivery: ' + JSON.stringify(privacyResize));
          }
          if (errors.length) throw new Error(errors.join('; '));
          if(brandPreviewCandidate&&!bellaris&&!restricted){
            // Freeze DOM indices instead of re-resolving a changing :visible list
            // while WebKit scrolls/paints the previously revealed homepage forms.
            const homeRoute=url.pathname==='/';
            // The previous modal or carousel may still be releasing the page.
            // Preserve the page-unlock contract. The exact centered control
            // separately waits for a genuinely intercepting closing overlay.
            await page.waitForFunction(()=>document.body.style.position!=='fixed'&&document.documentElement.style.overflow!=='hidden',
              null,{polling:100,timeout:5000});
            const forms=page.locator('[data-lead-step-form]');
            const visibleIndices=await forms.evaluateAll(nodes=>nodes.flatMap((node,index)=>node.getClientRects().length&&node.getBoundingClientRect().height>0?[index]:[]));
            for(const i of visibleIndices){
              const form=forms.nth(i);
              if(await form.getAttribute('data-lead-step')==='1')await advanceLeadContact(form);
              if(url.pathname.startsWith('/en/')) {
                await form.getByRole('heading',{name:'How can we contact you?',exact:true}).waitFor({state:'visible'});
                if(await form.getAttribute('data-lead-step')!=='2')throw new Error('EN contact step missing');
              } else await assertLeadContactIntro(form);
              const sharedBack=form.getByRole('button',{name:url.pathname.startsWith('/en/')?'Back':'Späť',exact:true});
              if(homeRoute||isPaidLeadFixture(page))await activateFixtureControl(sharedBack);
              else await sharedBack.click();
              await form.getByRole('button',{name:url.pathname.startsWith('/en/')?'Continue':'Pokračovať',exact:true}).waitFor({state:'visible',timeout:5000});
              if(await form.getAttribute('data-lead-step')!=='1')throw new Error('Shared form back failed');
              const restored=await form.evaluate(el=>{const shell=el.closest('[data-lead-form-shell]');return [...shell.querySelectorAll(':scope > [data-lead-form-intro]')].every(node=>getComputedStyle(node).display!=='none');});
              if(!restored)throw new Error('Shared introduction not restored on back');
            }
          }

          if (!bellaris && !restricted) await assertPublicReviews(page, url);
          if (errors.length) throw new Error(errors.join('; '));
          results.push({ engine, restricted, route: url.pathname, status: 'PASS' });
          console.log(`PASS ${label}`);
        } catch (error) {
          const failure = { engine, restricted, route: url.pathname, status: 'FAIL', error: error.message, runtimeErrors: errors };
          results.push(failure); failures.push(failure);
          await page.screenshot({ path: path.join(out, `${label}.png`), fullPage: true }).catch(() => {});
          console.error(`FAIL ${label}: ${error.stack || error.message}`, errors);
        } finally { await page.close(); }
      }
      if (runtimeScope === 'full' && !bellaris && !restricted) {
        // Retired checkout addresses must never show a cart. Test both viewport sizes.
        for (const width of [390, 1440]) {
          const productPage = await context.newPage();
          await productPage.setViewportSize({ width, height: width === 390 ? 844 : 900 });
          try {
            for (const route of ['/produkty/', '/blog/', '/blog/je-psia-skolka-vhodna-pre-kazdeho-psa/']) {
              await productPage.goto(new URL(route, base).href);
              const brand = await productPage.evaluate(() => ({
                scoped:document.body.classList.contains('site-brand'),
                title:getComputedStyle(document.querySelector('h1')).color,
                text:getComputedStyle(document.body).getPropertyValue('--forest').trim(),
                overflow:document.documentElement.scrollWidth>innerWidth+1,
              }));
              if (!brand.scoped || brand.title!=='rgb(184, 46, 127)' || brand.text!=='#26322b' || brand.overflow)
                throw new Error('Shared product/blog brand regression: '+route+' '+JSON.stringify(brand));
              if (route.startsWith('/blog/')) {
                const sidebar = productPage.locator('[data-home-sidebar]');
                const mobileDock = productPage.locator('.mobile-dock');
                if (await sidebar.isVisible() !== (width === 1440) || await mobileDock.isVisible() !== (width === 390) ||
                    await productPage.locator('[data-home-aria],[data-aria-guide]').count() ||
                    !await sidebar.locator('a[href="/#cennik"]').count())
                  throw new Error('Blog routes must share site sidebar on desktop and dock on mobile, without Aria: '+route);
                if (width === 1440) {
                  const left = await sidebar.boundingBox();
                  const main = await productPage.locator('main').boundingBox();
                  if (!left || !main || Math.abs(left.x) > 1 || Math.abs(left.x + left.width - main.x) > 2)
                    throw new Error('Blog content must sit beside, not under, the fixed sidebar: '+route);
                }
              }
            }
            for (const [route, action] of [['/stojan-na-misky-pre-psa', 'Mám záujem o stojan'], ['/target-na-cvicenie-pre-psov', 'Mám záujem o target']]) {
              await productPage.goto(new URL(route, base).href);
              await productPage.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
              const consent = productPage.getByRole('button', { name: 'Len nevyhnutné', exact: true });
              if (await consent.isVisible()) await consent.click();
              if (!await productPage.locator('body.site-brand').count()) throw new Error('Product palette scope missing: '+route);
              const relatedArticles = productPage.locator('[data-product-related-articles]');
              const relatedCarousel = relatedArticles.locator('[data-product-article-carousel]');
              for (const href of ['/blog/stojan-na-misky-pre-psa-vyhody-a-vyber/', '/blog/target-na-cvicenie-psov-prve-cviky/']) {
                if (await relatedCarousel.locator('a[href="'+href+'"]').count() !== 1) throw new Error('Missing shared product article '+href);
              }
              const relatedLayout = await relatedCarousel.evaluate(el => ({display:getComputedStyle(el).display,snap:getComputedStyle(el).scrollSnapType,scroll:el.scrollWidth,client:el.clientWidth,width:document.documentElement.scrollWidth,viewport:innerWidth}));
              if (relatedLayout.width>relatedLayout.viewport+1 || relatedLayout.display!=='flex' || !relatedLayout.snap.startsWith('x') || (width===390 && relatedLayout.scroll<=relatedLayout.client)) throw new Error('Product article carousel regression: '+JSON.stringify(relatedLayout));
              const heroTitle = productPage.getByRole('heading', { level: 1 });
              if (!await heroTitle.isVisible()) throw new Error('Product hero title missing: ' + route);
              const firstFold=await productPage.evaluate(()=>{
                const title=document.querySelector('h1'),range=document.createRange();range.selectNodeContents(title);
                const lines=new Set([...range.getClientRects()].filter(r=>r.width).map(r=>Math.round(r.top)));
                const sidebar=document.querySelector('[data-home-sidebar]'),dock=document.querySelector('.mobile-dock-bar');
                const card=document.querySelector('[data-product-variant-edge]'),button=card?.querySelector('button');
                const a=button?.getBoundingClientRect(),price=button?.previousElementSibling?.getBoundingClientRect();
                const visible=el=>!!el?.getClientRects().length;
                return !!a&&!!price&&a.bottom<=innerHeight+1&&price.right<=a.left+1&&
                  getComputedStyle(card).boxShadow.includes('224, 145, 73')&&
                  (innerWidth>=1024?visible(sidebar)&&!visible(dock)&&lines.size===1:!visible(sidebar)&&visible(dock)&&lines.size<=3)&&
                  !document.querySelector('[data-home-aria],[data-aria-guide]');
              });
              if(!firstFold)throw new Error('Product navigation, heading or first product price/action is not in the first fold: '+route);
              const detailText=(await productPage.locator('h1 + p').innerText()).trim();
              if (route.includes('stojan') ? detailText!=='Vyberte si variant a objednajte si stojan pre svojho psíka.' :
                detailText.includes('Vyberte si variant a objednajte si target')||!detailText.includes('vyrábame ručne')) {
                throw new Error('Wrong compact product introduction: ' + route);
              }
              if (route.includes('stojan')) {
                const cards = productPage.locator('[data-product-stand-cards]');
                // The mobile dock can hydrate before the product CTA handlers.
                // Wait for this component's own client-ready marker instead.
                await productPage.locator('[data-product-stand-cards][data-stand-cards-hydrated="true"]').waitFor({state:'attached',timeout:8000});
                if (await cards.locator('article').count() !== 3) throw new Error('Exactly three stand variant cards required');
                if (width === 390 && !(await cards.evaluate(el => el.scrollWidth > el.clientWidth + 30))) {
                  throw new Error('Stand carousel must swipe on mobile');
                }
                const cases = [
                  {type:'small', label:'„S“ verzia', price:'40 €', photo:'MIA'},
                  {type:'large', label:'„M“ verzia', price:'45 €', photo:'CORI'},
                  {type:'extra_large', label:'„L“ verzia', price:'50 €', photo:'ROSE'},
                ];
                for (const item of cases) {
                  const card = cards.locator('article[data-stand-size="' + item.type + '"]');
                  const cardCount = await card.count();
                  const cardText = cardCount === 1 ? await card.textContent() : '(card not found)';
                  if (cardCount !== 1 || !cardText.includes(item.label) || !cardText.includes(item.price)) {
                    throw new Error('Stand card label/price wrong: '+item.label+
                      ' count='+cardCount+' text='+JSON.stringify(cardText.slice(0,250)));
                  }
                  if (!(await card.locator('img').getAttribute('alt')).includes(item.photo)) {
                    throw new Error('Stand card photo missing: ' + item.photo);
                  }
                  if (await card.locator('[aria-label="Vlastnosti stojana"] span').count() !== 3) {
                    throw new Error('Stand feature badges missing: '+item.label);
                  }
                }
                for (const type of ['small', 'large', 'extra_large']) {
                  const item = cards.locator('article[data-stand-size="' + type + '"]');
                  const photoHeight = await item.locator('img').evaluate(el => el.getBoundingClientRect().height);
                  if (photoHeight < 175) throw new Error('Stand photo must retain usable height in the compact layout: ' + type);
                  if(!await item.evaluate(el=>{const css=getComputedStyle(el);return css.borderLeftWidth==='1px'&&css.borderRightWidth==='1px'&&css.boxShadow.includes('224, 145, 73');}) ||
                    (width===390&&!await item.locator('[data-product-variant-interest]').evaluate(el=>el.offsetWidth>=145&&el.offsetHeight>=44)))
                    throw new Error('Stand variant needs quiet side edges, orange lip and wide mobile CTA');
                  if (await item.locator('svg.lucide-star').count() !== 5) throw new Error('Five decorative filled stars must appear above first feature');
                  const fill=await item.locator('svg.lucide-star').first().getAttribute('class');
                  if (!fill?.includes('fill-current')) throw new Error('Product stars must be filled');
                  const heading=item.locator('[data-stand-card-heading]');
                  const label=heading.locator('p');
                  const stars=heading.locator('[data-stand-decorative-stars]');
                  const [labelBox,starBox,starStyle]=await Promise.all([
                    label.boundingBox(),stars.boundingBox(),stars.evaluate(el=>getComputedStyle(el).color)]);
                  if (!labelBox || !starBox || starBox.x<=labelBox.x+labelBox.width ||
                      Math.abs(starBox.y-labelBox.y)>9) {
                    throw new Error('Decorative stars must be at the right of S/M/L size label');
                  }
                  if (starStyle !== 'rgb(233, 182, 0)') throw new Error('Stand stars must be yellow, not coral');
                  const version=label.locator('span').nth(1);
                  if (await version.textContent() !== 'verzia' ||
                      await version.evaluate(el=>getComputedStyle(el).color) !== 'rgb(24, 24, 24)')
                    throw new Error('Stand version must be black beside the quoted size');
                }
                if (await productPage.getByText('Recenzie spokojných zákazníkov čoskoro').count()) throw new Error('No review teaser on stand detail');
                if (await productPage.getByText('Potiahnite do strany').count()) throw new Error('Obvious swipe instruction should be removed');
                if(!await productPage.locator('[data-stand-inline-form]').evaluate(el=>el.nextElementSibling?.matches('[data-product-related-articles]'))||
                  !await productPage.locator('[data-stand-benefits]').evaluate(el=>{
                    const btn=el.querySelector('button'),link=el.querySelector('a[href^="/blog/"]'),steps=el.querySelector('[data-stand-benefit-steps]');
                    return btn.getBoundingClientRect().bottom<=link.getBoundingClientRect().top+1&&getComputedStyle(steps).backgroundColor==='rgba(0, 0, 0, 0)';
                  }))throw new Error('Stand related reading must follow the form and the related CTA below the offer');
                if(width===390&&!await productPage.locator('[data-stand-inline-form] [data-stand-height]').evaluate(async field=>{
                  const viewport=window.visualViewport;
                  const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
                  field.scrollIntoView({block:'center',behavior:'instant'});
                  const before=scrollY, real=viewport.height;
                  Object.defineProperty(viewport,'height',{configurable:true,value:Math.max(200,field.getBoundingClientRect().bottom-60)});
                  try{
                    viewport.dispatchEvent(new Event('resize'));await frame();
                    const silentUnfocused=Math.abs(scrollY-before)<2;
                    field.focus({preventScroll:true});await frame();
                    const clear=field.getBoundingClientRect().bottom<=viewport.height+viewport.offsetTop-19&&scrollY>before+5;
                    const after=scrollY;
                    field.blur();
                    viewport.dispatchEvent(new Event('resize'));await frame();
                    return silentUnfocused&&clear&&Math.abs(scrollY-after)<2;
                  }finally{
                    field.blur();
                    delete viewport.height;
                    if(viewport.height!==real)throw Error('Stand keyboard fixture did not restore the viewport');
                    window.scrollTo({top:0,behavior:'instant'});
                  }
                }))throw Error('Inline Stand focused height must clear a shrunken viewport without an unfocused jump');
                const stepList=productPage.locator('[data-stand-benefit-steps] ol');
                const items=stepList.locator('[data-stand-benefit-step]');
                if (await items.count()!==3) throw new Error('Three stand benefits expected');
                const stepBoxes=await items.evaluateAll(nodes=>nodes.map(node=>{
                  const r=node.getBoundingClientRect();
                  return {x:r.x,y:r.y,width:r.width,height:r.height};
                }));
                if (width===390) {
                  if (!(stepBoxes[0].y+stepBoxes[0].height<stepBoxes[1].y+5 &&
                        stepBoxes[1].y+stepBoxes[1].height<stepBoxes[2].y+5))
                    throw new Error('Mobile stand benefits must stack vertically');
                  for(const item of await items.all()){
                    if(!await item.locator('img').isVisible()) throw new Error('Mobile stand benefit needs circular photo');
                    const round=await item.locator('img').evaluate(el=>{
                      const radius=getComputedStyle(el).borderTopLeftRadius;
                      const size=el.getBoundingClientRect().width;
                      return radius.includes('%') ? parseFloat(radius)>=50 : parseFloat(radius)>=size/2-1;
                    });
                    if(!round)throw new Error('Benefit photos must be circular');
                    const size=await item.locator('p').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
                    if(size<14) throw new Error('Mobile benefit text too small');
                  }
                }else{
                  if (Math.abs(stepBoxes[0].y-stepBoxes[1].y)>5 ||
                      Math.abs(stepBoxes[1].y-stepBoxes[2].y)>5)
                    throw new Error('Desktop benefit timeline must remain horizontal');
                }
                if (await productPage.locator('section[data-stand-gallery-section]').count() !== 1
                    || await productPage.locator('section[data-stand-breeds]').count() !== 1
                    || await productPage.locator('section[data-stand-benefits]').count() !== 1) {
                  throw new Error('Stand content sections missing');
                }
                const order=await productPage.locator('section[data-stand-gallery-section],section[data-stand-breeds],section[data-stand-benefits]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-stand-gallery-section') !== null?'gallery':el.hasAttribute('data-stand-breeds')?'breeds':'benefits'));
                if (order.join(',') !== 'gallery,breeds,benefits') throw new Error('Stand content order wrong: '+order);
                const captions=await productPage.locator('[data-photo-carousel="stand"] figcaption').allTextContents();
                for(const [n, name] of ['MIA','CORI','ROSE','BUNCA & LINDEN','ARCANA & AIDEN'].entries()){
                  if(!captions[n]?.startsWith(name))throw new Error('Newest stand gallery order wrong: '+name);
                }
                const card = cards.locator('article[data-stand-size="large"]');
                await card.getByRole('button', {name:/M verzia/i}).click();
                const dlg = productPage.getByRole('dialog',{name:'Mám záujem o stojan'});
                await dlg.waitFor({state:'visible'});
                if (await dlg.getAttribute('data-form-dialog') !== 'simple-v300') throw new Error('Stand needs stable iOS FormDialog');
                if (await dlg.locator('[data-product-inquiry-steps][data-step="1"]').count() !== 1) throw new Error('Stand step 1 missing');
                const progress = dlg.getByRole('progressbar',{name:'Priebeh formulára'});
                if (await progress.count() !== 1 || await progress.getAttribute('aria-valuenow') !== '1') throw new Error('Stand step progress missing');
                if (await dlg.locator('[aria-label="Postup dopytu"]').count()) throw new Error('Old three-box wizard still present');
                const selected = dlg.locator('[data-stand-size-picker="inquiry"] button[aria-pressed="true"]');
                if (!(await selected.innerText()).includes('M verzia')) throw new Error('Stand CTA did not preselect M');
                const field=dlg.locator('[data-stand-height]');
                await field.focus();
                if(!await field.evaluate(el=>getComputedStyle(el).outlineColor==='rgb(169, 84, 0)'))throw Error('Stand height focus must be visible and not pink');
                if(!await dlg.evaluate(el=>getComputedStyle(el,'::after').boxShadow.includes('173, 82, 125'))||
                  !(await selected.innerText()).includes('Šírku a dĺžku stojana vieme prispôsobiť.'))throw Error('Stand form must show the matching product descriptions and bottom edge');
                await dlg.getByPlaceholder('napr. 58').fill('65');
                await dlg.getByRole('button',{name:'Pokračovať'}).click();
                if (await dlg.locator('[data-product-inquiry-steps][data-step="2"]').count() !== 1) throw new Error('Stand personalization step missing');
                await assertPublicCtaPairs(dlg);
                if (await dlg.locator('[data-lead-dialog-intro]').count() || !(await dlg.evaluate(el=>getComputedStyle(el).backgroundColor==='rgba(255, 252, 248, 0.94)'))) throw new Error('Stand step two must hide intro and keep shared light liquid');
                for(const color of ['Svetlohnedá','Tmavohnedá','Biela','Čierna']){
                  if(!await dlg.getByRole('button',{name:color,exact:true}).count())throw Error('Missing stand personalization color '+color);
                }
                const custom=dlg.getByRole('button',{name:'Iné',exact:true});
                if(await custom.count()!==2)throw Error('Each stand color group allows a custom option');
                await custom.nth(0).click();await custom.nth(1).click();
                if(await dlg.getByText('Zavoláme vám a doladíme farbu.',{exact:true}).count()!==2)throw Error('Custom color must show guidance in each group');
                await dlg.getByPlaceholder('napr. Bella').fill('Rex');
                await dlg.getByRole('button',{name:'Pokračovať'}).click();
                if (await dlg.locator('[data-product-inquiry-steps][data-step="3"]').count() !== 1) throw new Error('Stand contact step missing');
              } else {
                const targetCards=productPage.locator('[data-target-variant-cards]');
                if(await targetCards.locator('article').first().getAttribute('data-target-size')!=='medium'||
                  !await productPage.locator('[data-target-inline-form]').evaluate(el=>el.nextElementSibling?.matches('[data-product-related-articles]'))||
                  !await productPage.locator('[data-target-inline-form] [data-product-enquiry-surface] form').isVisible()||
                  !await productPage.locator('[data-target-inline-form]').evaluate(el=>{
                    const next=el.nextElementSibling,heading=next.querySelector('h2'),form=el.querySelector('[data-product-enquiry-surface]');
                    const gap=heading.getBoundingClientRect().top-form.getBoundingClientRect().bottom;
                    return getComputedStyle(el).backgroundColor===getComputedStyle(next).backgroundColor&&gap>=24&&gap<=58;
                  }))
                  throw Error('Target starts from the medium variant and the open form must precede articles');
                if (await targetCards.locator('article').count() !== 3)
                  throw new Error('Target must have exactly three stand-style size cards');
                if (width===390 && !(await targetCards.evaluate(el=>el.scrollWidth>el.clientWidth+30)))
                  throw new Error('Target size cards must swipe on mobile');
                const variants=[
                  {type:'large',size:'40 × 20 cm',photo:'Veľký drevený target'},
                  {type:'medium',size:'30 × 15 cm',photo:'Stredný drevený target'},
                  {type:'small',size:'25 × 25 cm',photo:'Malý drevený target'},
                ];
                for (const variant of variants){
                  const card=targetCards.locator('article[data-target-size="'+variant.type+'"]');
                  const content=await card.textContent();
                  if (!content || /„(?:Veľký|Stredný|Malý)“|verzia/u.test(content) || !content.includes(variant.size)
                    || !content.includes(variant.type==='medium'?'18 €':'20 €')) throw new Error('Target size/card copy wrong: '+variant.type);
                  if (!(await card.locator('img').getAttribute('alt'))?.includes(variant.photo))
                    throw new Error('Target photo missing: '+variant.type);
                  const cardImageHeight=await card.locator('img').evaluate(el=>el.getBoundingClientRect().height);
                  if (cardImageHeight < 175)throw new Error('Target photo must retain usable height in the compact layout');
                  const photoPosition=await card.locator('img').evaluate(el=>getComputedStyle(el).objectPosition);
                  if (photoPosition !== (variant.type === 'medium' ? '50% 56%' : variant.type === 'small' ? '50% 100%' : '50% 90%'))
                    throw new Error('Target crop mismatch; all sizes should reveal the product: '+variant.type+' '+photoPosition);
                  const badges=card.locator('[aria-label="Vlastnosti targetu"] span');
                  if (await badges.count()!==3)throw new Error('Target needs three photo badges');
                  const stars=card.locator('[data-target-decorative-stars] svg.lucide-star');
                  if (await stars.count()!==5 ||
                      !(await stars.first().getAttribute('class'))?.includes('fill-current'))
                    throw new Error('Target needs five filled decorative stars');
                  const textColor=await card.locator('[data-target-decorative-stars]').evaluate(el=>getComputedStyle(el).color);
                  if(textColor!=='rgb(233, 182, 0)')throw new Error('Target stars must be yellow');
                  const heading=card.locator('[data-target-card-heading]');
                  const [labelBounds,starBounds]=await Promise.all([heading.locator('p').boundingBox(),
                    heading.locator('[data-target-decorative-stars]').boundingBox()]);
                  if(!labelBounds||!starBounds||starBounds.x<=labelBounds.x+labelBounds.width||
                    Math.abs(starBounds.y-labelBounds.y)>9)
                    throw new Error('Target stars must align to right of variant label');
                  if (await heading.locator('p').textContent()!=='Target' ||
                      await card.locator('h2').textContent()!==variant.size ||
                      (width===390&&!await card.locator('[data-product-variant-interest]').evaluate(el=>el.offsetWidth>=145&&el.offsetHeight>=44)) ||
                      !await card.locator('p strong').count())
                    throw new Error('Target uses dimensional labels, meaningful emphasis and wider mobile CTA');
                }
                if (width===1440){
                  const [a,b]=await Promise.all([
                    targetCards.locator('article').first().boundingBox(),
                    targetCards.locator('article').nth(1).boundingBox()]);
                  if(!a||!b||Math.abs(a.y-b.y)>5)
                    throw new Error('Desktop Target variants must share a horizontal row');
                }
                // Preserve the existing SMALL CTA regression as well as the new MEDIUM option.
                await targetCards.locator('[data-target-size="small"] button').click();
                const smallDialog=productPage.getByRole('dialog',{name:action});
                if(!await smallDialog.evaluate(el=>getComputedStyle(el,'::after').boxShadow.includes('173, 82, 125')))throw Error('Target enquiry bottom edge missing');
                if(!await smallDialog.locator('button[aria-pressed="true"][data-target-size-option="small"]').getByText('25 × 25 cm',{exact:true}).isVisible())throw new Error('Small target CTA selection regressed');
                await productPage.keyboard.press('Escape');
                await smallDialog.waitFor({state:'hidden'});
                // Select the MEDIUM card and make sure the original wizard receives that size,
                // rather than resetting to its former default LARGE.
                await targetCards.locator('[data-target-size="medium"]')
                  .getByRole('button',{name:'Mám záujem o target 30 × 15 cm',exact:true}).click();
                const dlg=productPage.getByRole('dialog',{name:action});
                await dlg.waitFor({state:'visible'});
                if (await dlg.locator('[data-product-inquiry-steps][data-step="1"]').count() !== 1)
                  throw new Error('Target step 1 missing');
                const selected=dlg.locator('button[aria-pressed="true"]');
                if (await selected.getAttribute('data-target-size-option')!=='medium' ||
                    !await selected.getByText('30 × 15 cm',{exact:true}).isVisible() ||
                    !(await selected.innerText()).startsWith('Target'))
                  throw new Error('Target medium-card CTA did not select medium variant');
                await dlg.getByRole('button',{name:'Pokračovať'}).click();
                if (await dlg.locator('[data-product-inquiry-steps][data-step="2"]').count() !== 1)
                  throw new Error('Target step 2 missing');
                await assertPublicCtaPairs(dlg);
                const note=dlg.locator('textarea[data-target-inquiry-field]');
                await note.focus();
                if(!await note.evaluate(el=>{const f=getComputedStyle(el);return f.outlineStyle==='solid'&&f.outlineWidth==='2px'&&f.outlineOffset==='-2px'&&f.boxShadow==='none';}))
                  throw new Error('Target textarea must retain one unclipped focus ring');

                if(await dlg.locator('[data-lead-dialog-intro]').count() || !(await dlg.evaluate(el=>getComputedStyle(el).backgroundColor==='rgba(255, 252, 248, 0.94)'))) throw new Error('Target step two must hide intro and keep shared light liquid');
                await dlg.getByRole('button',{name:'Pokračovať'}).click();
                if (await dlg.locator('[data-product-inquiry-steps][data-step="3"]').count() !== 1)
                  throw new Error('Target contact step missing');
              }
              const formDialog = productPage.getByRole('dialog',{name:action});
              const locationInput=formDialog.locator('input[name="customer_location"]:not([type="hidden"])');
              if (!await formDialog.locator('input[name="customer_name"]').count()
                || !await formDialog.locator('input[name="email"]').count()
                || await locationInput.count()!==1)
                throw new Error('Original single product location field missing');
              if (await formDialog.locator('[type="checkbox"][required]').count() !== 1)
                throw new Error('Shared privacy-policy acknowledgement must remain mandatory');
              if (await formDialog.locator('input[name="delivery_street"], input[name="delivery_postal"], input[name="delivery_city"], input[name="delivery_mode"]').count())
                throw new Error('Do not add extra delivery fields or choices');
              const privacyTrigger=formDialog.getByRole('button',{name:'zásadami ochrany osobných údajov'});
              if (await privacyTrigger.count()!==1)
                throw new Error('Product and daycare must reuse same privacy-policy component');
              await locationInput.fill('Hlavná 12, Košice, 040 01');
              if (!await locationInput.evaluate(el=>el.checkValidity()) ||
                  await locationInput.getAttribute('required')===null ||
                  !(await locationInput.getAttribute('placeholder'))?.includes('Hlavná 12'))
                throw new Error('Single product address field must accept street, city and postal code');
              await locationInput.fill('Košice, 040 01');
              if (!await locationInput.evaluate(el=>el.checkValidity()))
                throw new Error('Legacy city/postal format must remain valid');
              await locationInput.fill('Hlavná 12, Košice, 040 01');
              await formDialog.getByRole('button',{name:'Ako je to s doručením?'}).click();
              const deliveryDialog=productPage.getByRole('dialog',{name:'Doprava a doručenie'});
              await deliveryDialog.waitFor({state:'visible'});
              for(const label of ['Košice','Zadarmo','Okolie Košíc a Prešov','5 €','Vzdialenejšie lokality','Individuálne']) {
                if(!await deliveryDialog.getByText(label,{exact:true}).isVisible()) throw new Error('Shipping option missing '+label);
              }
              await productPage.keyboard.press('Escape');
              await deliveryDialog.waitFor({state:'hidden'});
              if (width === 390) {
                for(const field of await formDialog.locator('input:visible:not([type="checkbox"]):not([type="radio"])').all()) {
                  if (await field.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) < 16) throw new Error('Product input risks Safari zoom');
                }
              }
              await productPage.keyboard.press('Escape');
              await formDialog.waitFor({state:'hidden'});
              if (route.includes('stojan')) {
                const openForm=productPage.locator('[data-stand-inline-form]');
                if (!await openForm.locator('[data-product-inquiry-steps]').count()) throw new Error('Bottom inline stand form missing');
                if (await openForm.locator('[data-product-inquiry-steps]').getAttribute('data-step') !== '3') throw new Error('Bottom form and modal must share progress');
                if(await openForm.getByRole('heading',{name:'Máte záujem o stojan?',exact:true}).isVisible()) throw new Error('Inline stand introduction must be hidden after step one');
                if (await productPage.locator('section[data-stand-gallery-section] button:has-text("Mám záujem o stojan")').count()) throw new Error('Gallery should precede product explanation without stray CTA');
              }
              const galleryTrack=productPage.locator('[data-photo-carousel="' + (route.includes('stojan')?'stand':'target') + '"]');
              if (await galleryTrack.count() !== 1 || await galleryTrack.locator('figure').count() !== (route.includes('stojan')?16:10)) {
                throw new Error('Product gallery missing: '+route);
              }
              const edgeBounds=await galleryTrack.evaluate(el=>{
                const r=el.getBoundingClientRect(),rail=document.querySelector('[data-home-sidebar]');
                const railEdge=rail?.getClientRects().length?rail.getBoundingClientRect().right:0;
                return {left:r.left,right:r.right,width:document.documentElement.offsetWidth,railEdge};
              });
              if(Math.abs(edgeBounds.left-edgeBounds.railEdge)>2||Math.abs(edgeBounds.right-edgeBounds.width)>2)throw new Error('Product gallery must reach both available content edges without covering navigation: '+JSON.stringify(edgeBounds));
              if (!route.includes('stojan')) {
                if(await galleryTrack.locator('[data-target-photo-open]').count()!==10) throw new Error('All target photos must be openable');
                await galleryTrack.locator('[data-target-photo-open]').first().click();
                const targetLightbox=productPage.locator('[data-stand-lightbox]');
                await targetLightbox.waitFor({state:'visible'});
                const photo=targetLightbox.locator('[data-stand-photo-viewport] img');
                await productPage.waitForFunction(()=>document.querySelector('[data-stand-photo-viewport] img')?.naturalWidth>0,null,{timeout:8000});
                const fits=await photo.evaluate(img=>{const r=img.getBoundingClientRect();return r.width>0 && r.height>0 && Math.abs(r.width/r.height-img.naturalWidth/img.naturalHeight)<0.04 && getComputedStyle(img).objectFit==='contain';});
                if(!fits || !await targetLightbox.getByRole('heading',{name:/Fotografia targetu/}).count()) throw new Error('Target viewer must fit original aspect ratio with accessible product name');
                const src=await photo.getAttribute('src');
                await targetLightbox.getByRole('button',{name:'Ďalšia fotografia'}).click();
                await productPage.waitForFunction(old=>document.querySelector('[data-stand-photo-viewport] img')?.getAttribute('src')!==old,src,{timeout:5000});
                await productPage.keyboard.press('Escape');
                await targetLightbox.waitFor({state:'hidden'});
              }
              if (await productPage.locator('a[href="/kosik"], a[href="/objednavka"]').count()) throw new Error('Product routes to retired checkout');
            }
            // Test the same product wizard inline in the new article without sending real inquiries.
            await productPage.goto(new URL('/blog/target-pri-rehabilitacii-psa/', base).href);
            await productPage.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
            const rehabConsent=productPage.getByRole('button',{name:'Len nevyhnutné',exact:true});
            if(await rehabConsent.isVisible())await rehabConsent.click();
            const rehabGallery=productPage.locator('[data-blog-target-gallery]');
            if(await rehabGallery.locator('figure').count()!==3)throw new Error('Rehab article three photos missing');
            const rehabForm=productPage.locator('[data-blog-target-inquiry]');
            if(await rehabForm.count()!==1)throw new Error('Rehab inline inquiry missing');
            const inquiryUrl='**/functions/v1/product-inquiry-submit';
            let rehabPayloads=[];
            const rehabMock=async route=>{
              const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
              if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers});return;}
              rehabPayloads.push(route.request().postDataJSON());
              await route.fulfill({status:200,headers,contentType:'application/json',body:'{"ok":true,"inquiry_id":1}'});
            };
            await productPage.route(inquiryUrl,rehabMock);
            try{
              await rehabForm.getByRole('button',{name:/^Target\s+30 × 15 cm\s/i}).click();
              await rehabForm.getByPlaceholder('5',{exact:true}).fill('4');
              await rehabForm.getByRole('button',{name:'Pokračovať',exact:true}).click();
              await rehabForm.getByRole('button',{name:'Pokračovať',exact:true}).click();
              await rehabForm.locator('input[name="customer_name"]').fill('TEST Fixture');
              await rehabForm.locator('input[type="tel"]').fill('901234567');
              await rehabForm.locator('input[name="email"]').fill('test@example.com');
              await rehabForm.locator('input[name="customer_location"]').fill('Hlavná 12, Košice, 040 01');
              await rehabForm.locator('input[type="checkbox"][required]').check();
              await rehabForm.getByRole('button',{name:'Odoslať záujem',exact:true}).click();
              await rehabForm.getByRole('status').waitFor({state:'visible'});
              const payload=rehabPayloads[0];
              if(rehabPayloads.length!==1||payload?.configuration?.size!=='medium'||payload?.configuration?.height_cm!==4||payload?.source_ref!=='/blog/target-pri-rehabilitacii-psa/'||payload?.product_type!=='target')throw new Error('Rehab inquiry payload mismatch');
            }finally{await productPage.unroute(inquiryUrl,rehabMock);}
            await productPage.goto(new URL('/blog/stojan-na-misky-pre-psa-vyhody-a-vyber/', base).href);
            await productPage.locator('.mobile-dock[data-hydrated="true"]').waitFor({ state: 'attached' });
            const standFigure = productPage.locator('article section.flow-root figure').first();
            const standImage = standFigure.locator('img').first();
            if (!(await standImage.getAttribute('src'))?.includes('stand-mia-')) {
              throw new Error('Stand guide is not using restored MIA AVIF source');
            }
            const floatStyle = await standFigure.evaluate(el => ({
              float: getComputedStyle(el).float,
              background: getComputedStyle(el).backgroundColor,
            }));
            if (floatStyle.background !== 'rgba(0, 0, 0, 0)') throw new Error('Article photo still has a colored frame');
            if (width === 1440 && floatStyle.float !== 'right') throw new Error('Desktop blog cover must float beside the text');
            if (width === 390 && floatStyle.float !== 'none') throw new Error('Mobile blog cover must remain in reading flow');
            const relatedCarousel = productPage.getByRole('region', { name: 'Mohlo by vás zaujímať', exact: true });
            const relatedTrack = relatedCarousel.locator('[data-blog-single-row]');
            const relatedCards = relatedTrack.locator(':scope > div > a');
            if (await relatedCards.count() < 4) throw new Error('Related blog cards missing');
            const relatedGeometry = await relatedTrack.evaluate(el => {
              const cards = [...el.querySelectorAll(':scope > div > a')].map(card => card.getBoundingClientRect());
              return cards.every((card, i) => Math.abs(card.y - cards[0].y) <= 3 && (i === 0 || card.x > cards[i - 1].x)) &&
                el.scrollWidth > el.clientWidth && getComputedStyle(el).scrollSnapType.startsWith('x');
            });
            if (!relatedGeometry) throw new Error('All related blog cards must share one scrollable snap row');
            const prevArticles = relatedCarousel.getByRole('button', { name: 'Predchádzajúce články' });
            const nextArticles = relatedCarousel.getByRole('button', { name: 'Ďalšie články' });
            if (await prevArticles.getAttribute('aria-disabled') !== 'true') throw new Error('Carousel must begin at first article');
            await nextArticles.focus();
            await nextArticles.press('Enter');
            await productPage.waitForFunction(() => document.querySelector('[data-blog-single-row]')?.scrollLeft > 20);
            await relatedCarousel.locator('button[aria-label="Predchádzajúce články"][aria-disabled="false"]').waitFor({state:'visible'});
            await prevArticles.press('Enter');
            await productPage.waitForFunction(() => document.querySelector('[data-blog-single-row]')?.scrollLeft < 2);
            if (await productPage.locator('[data-blog-article-header] a[href="/stojan-na-misky-pre-psa"], [data-blog-article-header] p').count()) throw new Error('Blog header must not contain product CTA or long intro');
            if (!(await productPage.locator('article section.flow-root p strong').count())) throw new Error('Blog editorial emphasis missing');
            const pair=productPage.locator('[data-blog-cta-pair]').first();
            const pairFits=await pair.evaluate(group=>{
              const links=[...group.querySelectorAll(':scope > a')];
              if(links.length!==2)return false;
              const [one,two]=links.map(link=>link.getBoundingClientRect()),grid=group.getBoundingClientRect();
              // Measure both in the same frame and require overlapping vertical
              // hit areas; the primary CTA can lift/scale slightly on hover.
              return links[0].offsetTop===links[1].offsetTop&&two.left>=one.right-2&&
                Math.min(one.bottom,two.bottom)-Math.max(one.top,two.top)>=40&&
                one.left>=grid.left-3&&two.right<=grid.right+3;
            });
            if (!pairFits) throw new Error('Article product CTA pair must be side by side');
            await assertPublicCtaPairs(productPage);
            const previousViewport=productPage.viewportSize();
            try { await productPage.setViewportSize({width:320,height:844}); await assertPublicCtaPairs(productPage); }
            finally { if(previousViewport) await productPage.setViewportSize(previousViewport); }
            const guideCarousel = productPage.locator('[data-stand-gallery="autoplay"]');
            if (await guideCarousel.count() !== 1) throw new Error('Stand guide carousel missing above product CTA');
            if (await guideCarousel.locator('figure').count() !== 16) throw new Error('Stand guide must show sixteen distinct realizations');
            if (await guideCarousel.locator('button[data-stand-photo-open]').count() !== 16) throw new Error('Guide stand photos must open too');
            const cookieLayerBeforeGuide = productPage.locator('[aria-labelledby="cookie-consent-title"]');
            if (await cookieLayerBeforeGuide.isVisible()) {
              await cookieLayerBeforeGuide.getByRole('button', { name: 'Len nevyhnutné', exact: true }).click();
              await cookieLayerBeforeGuide.waitFor({state:'hidden'});
            }
            await guideCarousel.locator('button[data-stand-photo-open]').first().click();
            const articleLightbox = productPage.locator('[data-stand-lightbox]');
            await articleLightbox.waitFor({state:'visible'});
            // LIVE CDN may deliver the image after the dialog opens. Await
            // image availability before testing visibility, not vice versa.
            await productPage.waitForFunction(() => document.querySelector('[data-stand-photo-viewport] img')?.naturalWidth>0, null, {timeout:7500});
            await articleLightbox.locator('img').first().waitFor({state:'visible',timeout:7500});
            if (await articleLightbox.getByText('Priblížte si fotografiu').count())
              throw new Error('Obsolete zoom instructions visible');
            if (await articleLightbox.getByRole('button',{name:'Priblížiť fotografiu'}).count() ||
                await articleLightbox.getByRole('button',{name:'Oddialiť fotografiu'}).count())
              throw new Error('Stand viewer must not show zoom buttons');
            const viewport=articleLightbox.locator('[data-stand-photo-viewport]');
            await articleLightbox.locator('[data-stand-photo-viewport][data-pinch-ready="true"]').waitFor({state:'attached'});
            if (await viewport.getAttribute('data-pinch-enabled')!=='true')
              throw new Error('Pinch-ready stand image viewport missing');
            if (await viewport.evaluate(el=>getComputedStyle(el).touchAction)!=='none')
              throw new Error('Touch viewport must allow custom pinch/pan');
            // Radix opens the dialog with a short zoom-in animation. Measure
            // the real 44px touch target only after the transition settles,
            // not midway while the entire modal is temporarily scaled.
            await productPage.waitForFunction(() => {
              const control=document.querySelector('[data-stand-photo-previous]');
              return !!control && control.getBoundingClientRect().width>=43.9;
            }, null, {timeout:3000});
            // It can cross the 43.9px threshold in the last animation frame.
            // Wait for the completed 100% transform before the strict 44px check.
            await productPage.waitForTimeout(350);
            const tinyNav = await articleLightbox.evaluate(el => {
              const photo=el.querySelector('[data-stand-photo-viewport]')?.getBoundingClientRect();
              const prev=el.querySelector('[data-stand-photo-previous]')?.getBoundingClientRect();
              const next=el.querySelector('[data-stand-photo-next]')?.getBoundingClientRect();
              const close=[...el.children].find(node => node.tagName==='BUTTON')?.getBoundingClientRect();
              return photo && prev && next ? {
                arrows:[prev.width,next.width],centers:[prev.top+prev.height/2,next.top+next.height/2],
                center:photo.top+photo.height/2,closeTop:close?.top,photoTop:photo.top
              } : null;
            });
            if (!tinyNav || tinyNav.arrows.some(w=>w<44||w>52) ||
                tinyNav.centers.some(y=>Math.abs(y-tinyNav.center)>14) ||
                (tinyNav.closeTop!==undefined && Math.abs(tinyNav.closeTop-tinyNav.photoTop)>26))
              throw new Error('Stand photo must keep centered accessible navigation at picture edges: '+JSON.stringify(tinyNav));
            const fluidPhoto = await articleLightbox.evaluate(el => {
              const vp=el.querySelector('[data-stand-photo-viewport]')?.getBoundingClientRect();
              const image=el.querySelector('[data-stand-photo-viewport] img');
              const im=image?.getBoundingClientRect();
              const frame=el.getBoundingClientRect(), caption=el.querySelector('[data-stand-photo-caption]')?.getBoundingClientRect();
              const buttons=[el.querySelector('[data-stand-photo-previous]'),el.querySelector('[data-stand-photo-next]'),[...el.children].find(b=>b.tagName==='BUTTON')];
              if(!vp || !im || !image || !caption || buttons.some(b=>!b)) return null;
              return {
                natural: image.naturalWidth>0 && image.naturalHeight>0,
                ratioError: Math.abs(im.width/im.height-image.naturalWidth/image.naturalHeight),
                emptyWidth: Math.abs(vp.width-im.width),emptyHeight:Math.abs(vp.height-im.height),
                symmetry:Math.abs(im.left-frame.left-(frame.right-im.right)),
                captionGap:caption.top-im.bottom,
                buttons:buttons.map(b=>({width:b.getBoundingClientRect().width,background:getComputedStyle(b).backgroundColor,radius:parseFloat(getComputedStyle(b).borderRadius)}))
              };
            });
            if (!fluidPhoto || !fluidPhoto.natural || fluidPhoto.ratioError>0.03 ||
                fluidPhoto.emptyWidth>3 || fluidPhoto.emptyHeight>3 || fluidPhoto.symmetry>4 ||
                fluidPhoto.captionGap<5 || fluidPhoto.captionGap>25 ||
                fluidPhoto.buttons.some(b=>b.width<44 || b.background!=='rgba(0, 0, 0, 0)' || b.radius>1))
              throw new Error('Product lightbox must fit image with symmetric padding, caption and bare 44px controls: '+JSON.stringify(fluidPhoto));
            if (width===390) {
              const startingSrc=await viewport.locator('img').getAttribute('src');
              await viewport.evaluate(el => {
                const emit=(name,touches,changed)=>{
                  const event=new Event(name,{bubbles:true,cancelable:true});
                  Object.defineProperty(event,'touches',{value:{length:touches.length,item:i=>touches[i]??null}});
                  Object.defineProperty(event,'changedTouches',{value:{length:changed.length,item:i=>changed[i]??null}});
                  el.dispatchEvent(event);
                };
                emit('touchstart',[{clientX:240,clientY:300}],[{clientX:240,clientY:300}]);
                emit('touchend',[],[{clientX:80,clientY:306}]);
              });
              await productPage.waitForFunction(src => document.querySelector('[data-stand-photo-viewport] img')?.getAttribute('src')!==src,startingSrc,{timeout:2500});
              await articleLightbox.locator('[data-stand-photo-previous]').click();
              await productPage.waitForFunction(src => document.querySelector('[data-stand-photo-viewport] img')?.getAttribute('src')===src,startingSrc,{timeout:2500});
            }
            if (width===390) {
              const pinch=await viewport.evaluate(el=>{
                // Browser-independent synthetic touch-list input: WebKit desktop
                // rejects the Touch constructor, even when touch handlers work.
                // Dispatch real event types with the TouchList shape our handlers use.
                const r=el.getBoundingClientRect(), y=r.y+r.height/2, x=r.x+r.width/2;
                const emit=(name,points)=>{
                  const touches={length:points.length,item:index=>points[index]??null};
                  const event=new Event(name,{bubbles:true,cancelable:true});
                  Object.defineProperty(event,'touches',{value:touches});
                  return el.dispatchEvent(event);
                };
                emit('touchstart',[{clientX:x-35,clientY:y},{clientX:x+35,clientY:y}]);
                emit('touchmove',[{clientX:x-100,clientY:y},{clientX:x+100,clientY:y}]);
                const zoomAfterMove=Number(el.dataset.zoom);
                emit('touchend',[]);
                return {zoomAfterMove,zoomAfterEnd:Number(el.dataset.zoom)};
              });
              if (!Number.isFinite(pinch.zoomAfterMove) || pinch.zoomAfterMove<=1.3 ||
                  pinch.zoomAfterEnd<=1.3)
                throw new Error('Two-finger stand image pinch must actually scale: '+JSON.stringify(pinch));
              if (await productPage.locator('.mobile-dock').isVisible())
                throw new Error('Mobile dock must not obstruct photo viewer navigation');
            }

            await productPage.keyboard.press('Escape');
            await articleLightbox.waitFor({state:'hidden'});
            {
              const galleryFits=await guideCarousel.evaluate(gallery=>{
                const article=gallery.closest('main')?.getBoundingClientRect(),rail=gallery.getBoundingClientRect();
                // Content must span to both edges of the article, not behind
                // the fixed desktop sidebar introduced on editorial pages.
                return !!article&&Math.abs(rail.left-article.left)<=2&&Math.abs(rail.right-article.right)<=2&&rail.width>0;
              });
              if (!galleryFits) throw new Error('Stand guide gallery must use full article width on mobile and desktop');
            }
            if (!(await productPage.getByRole('heading', { name: 'Pozrite si naše vyhotovenia', exact: true }).count())) {
              throw new Error('Simplified stand article CTA title missing');
            }
            if (width === 390) {
              const photoBox = await standImage.boundingBox();
              if (!photoBox || photoBox.height > 310) throw new Error('Stand article hero photo remains too tall on mobile');
            }
            await productPage.goto(new URL('/blog/kam-so-psom-pocas-pracovneho-dna/', base).href);
            if(brandPreviewCandidate){
              await productPage.locator('.mobile-dock[data-hydrated="true"]').waitFor({state:'attached'});
              const consent=productPage.getByRole('button',{name:'Len nevyhnutné',exact:true});
              if(await consent.isVisible())await consent.click();
              const blogForm=productPage.locator('#zaujem [data-lead-step-form]');
              await advanceLeadContact(blogForm);
              await assertLeadContactIntro(blogForm);
              if(await productPage.locator('#zaujem > p').isVisible())throw new Error('Blog contact introduction paragraph remains visible');
              await blogForm.getByRole('button',{name:'Späť',exact:true}).click();
            }
            const workdayOptions = productPage.locator('article section.flow-root').nth(1);
            const workdayPhoto = workdayOptions.locator('figure img');
            const workdayBullets = workdayOptions.locator('ul > li');
            if (await workdayBullets.count() !== 4) throw new Error('Workday care options list must retain all four bullets');
            const [photoBounds, firstBulletBounds, lastBulletBounds] = await Promise.all([
              workdayPhoto.boundingBox(), workdayBullets.first().boundingBox(), workdayBullets.last().boundingBox(),
            ]);
            if (!photoBounds || !firstBulletBounds || !lastBulletBounds) throw new Error('Workday image/list geometry missing');
            if (Math.abs(firstBulletBounds.x - lastBulletBounds.x) > 3) {
              throw new Error('Workday bullets shift horizontally around the photo');
            }
            if (width === 1440 && firstBulletBounds.x <= photoBounds.x + photoBounds.width + 12) {
              throw new Error('Desktop workday list must stay in the column beside the photo');
            }
            if (width === 390 && firstBulletBounds.y <= photoBounds.y + photoBounds.height - 2) {
              throw new Error('Mobile workday bullet list must follow the photo');
            }
            await productPage.goto(new URL('/strazenie-psov-kosice/', base).href);
            const dogHero = productPage.locator('section#top');
            const dogForm = productPage.locator('#informacie form');
            const dogHeading = dogHero.getByRole('heading', { level: 1 });
            if (!await dogHeading.isVisible() || !await dogForm.isVisible()) {
              throw new Error('Dog-sitting hero or inline inquiry form is missing');
            }
            await assertLocalizedMontyForm(productPage.locator('#informacie'), 'dog-sitting-visit', false);
            const dogCity = dogHeading.locator('span').first();
            if (await dogCity.evaluate(el => getComputedStyle(el).display) !== 'block') {
              throw new Error('Dog-sitting city line must not wrap unpredictably');
            }
            const dogHeroBox = await dogHero.boundingBox();
            if (!dogHeroBox) throw new Error('Missing dog-sitting hero geometry');
            if (width === 1440 && dogHeroBox.height >= 850) {
              throw new Error('Dog-sitting desktop hero is too tall: ' + dogHeroBox.height);
            }
            await productPage.goto(new URL('/', base).href);
            await restoreFixtureHomeNavigation(productPage);
            await assertHomeEnrollmentDetails(productPage);
            // The real details journey returns via a fresh document. Make its
            // hydration/consent boundary explicit before testing a new disclosure.
            await restoreFixtureHomeNavigation(productPage);
            const careToggle = productPage.locator('#faq').getByRole('button', { name: 'Ako zabezpečujete bezpečnosť psíkov v škôlke?', exact: true });
            if (await careToggle.count() !== 1 || await productPage.locator('#starostlivost').getByRole('button', { name: /Ako dbáme na bezpečnosť|Hrajú sa psíkovia/ }).count()) {
              throw new Error('Safety and daily-rhythm FAQ must live in the single homepage FAQ, not Care');
            }
            const closedAnswer = careToggle.locator('xpath=../..').locator('[data-faq-answer]');
            if (!(await closedAnswer.textContent()).includes('neustálym dohľadom') || await closedAnswer.isVisible()) throw new Error('Closed FAQ answer missing from HTML or unexpectedly visible');
            await activateFixtureControl(careToggle);
            await closedAnswer.waitFor({state:'visible',timeout:5000});
            const careFaq = careToggle.locator('xpath=../..');
            if (await careToggle.getAttribute('aria-expanded') !== 'true' ||
                !(await careFaq.getByText('neustálym dohľadom', { exact: false }).count())) {
              throw new Error('Consolidated safety FAQ must open with its detailed answer');
            }
            const faqBox = await careFaq.boundingBox();
            const faqLayout = await productPage.locator('#faq > .relative.z-10').boundingBox();
            if (!faqBox || !faqLayout || Math.abs(faqBox.width - (faqLayout.width - 32)) > 4) {
              throw new Error('Consolidated FAQ should span its content width');
            }
            if (await careFaq.getByRole('heading', { name: 'Ako zabezpečujete bezpečnosť psíkov v škôlke?' }).count() !== 1) throw new Error('FAQ repeats a second heading inside its answer');
            if (!await careFaq.getByText('Bezpečnosť začína už vstupnou návštevou.', { exact: false }).count()) {
              throw new Error('Safety FAQ answer missing after consolidation');
            }
            await activateFixtureControl(careToggle);
            await closedAnswer.waitFor({state:'hidden',timeout:5000});
            const eligibilityToggle = productPage.locator('#faq').getByRole('button', { name: 'Pre koho je škôlka určená?', exact: true });
            await activateFixtureControl(eligibilityToggle);
            const eligibilityAnswer=eligibilityToggle.locator('xpath=../..').locator('[data-faq-answer]');
            await eligibilityAnswer.waitFor({state:'visible',timeout:5000});
            if (await eligibilityToggle.getAttribute('aria-expanded') !== 'true' || !(await eligibilityAnswer.locator('p').count())) throw new Error('Eligibility FAQ must retain its answer');
            await activateFixtureControl(eligibilityToggle);
            await eligibilityAnswer.waitFor({state:'hidden',timeout:5000});
            for (const [name, phrases] of [
              ['Koľko stojí deň v psej škôlke?', ['25 €','200 €','10 vstupov']],
              ['Ako si rezervujem miesto v škôlke?', ['ideálne na nasledujúci týždeň do nedele 20:00']],
              ['Kedy môžem psíka priviesť a vyzdvihnúť?', ['od 7:00 do 8:30','od 14:00 do 17:00']],
              ['Ako funguje psí taxík?', ['5 € za jednu jazdu','10 €']],
              ['Musí psík chodiť do škôlky každý týždeň?', ['Nemusí.','ideálne v rovnaký deň','odporúčanie, nie podmienka.']],
              ['Zabezpečujete aj stravu?', ['stravu nepodávame']],
            ]) {
              const item=productPage.locator('#faq').getByRole('button',{name,exact:true});
              await activateFixtureControl(item);
              const answerSurface=item.locator('xpath=../..').locator('[data-faq-answer]');
              await answerSurface.waitFor({state:'visible',timeout:5000});
              const answer=await item.locator('xpath=../..').innerText();
              if(!phrases.every(p=>answer.includes(p))) throw new Error('Missing practical FAQ content: '+name);
              if(name.startsWith('Musí psík chodiť') && /Dve návštevy týždenne sa týkajú|len permanentky/i.test(answer)) throw new Error('Retired pass requirement must not appear in the Slovak attendance FAQ');
              if(!await item.locator('xpath=../..').locator('p strong').count()) throw new Error('FAQ must highlight essential facts: '+name);
              if(name.startsWith('Koľko stojí deň')) {
                if(/od prvého vstupu|permanentka platí|platnosť permanentky/i.test(answer)) throw new Error('Slovak pricing FAQ must not publish internal pass expiry');
                if(!await item.locator('xpath=../..').locator('a[href="/#cennik"]').isVisible()) throw new Error('Missing pricing link');
              }
              await activateFixtureControl(item);
              await answerSurface.waitFor({state:'hidden',timeout:5000});
            }
            const friends=productPage.locator('section').filter({has:productPage.locator('[data-home-friendship-cta]')});if(await friends.locator('p strong').getByText('pravidelne',{exact:true}).count()!==1||await friends.locator('[data-home-friendship-cta]').getAttribute('href')!=='/prihlaska-do-skolky/')throw Error('Friendship standalone application CTA and emphasized regular-visits explanation missing');
            const previousHome=productPage.url();await productPage.locator('#starostlivost a[href="/v-com-je-chvostikovo-ine/#o-nas"]').click();await productPage.waitForURL(/\/v-com-je-chvostikovo-ine\/#o-nas$/);const whyArticle=productPage.locator('#preco a[href="/blog/je-psia-skolka-vhodna-pre-kazdeho-psa/"]');if(await whyArticle.count()!==1||await productPage.locator('#preco button,#preco a[href^="tel:"]').count())throw Error('Suitability article retained beside full hub care, without duplicate phone/application');await productPage.goBack({waitUntil:'domcontentloaded'});await productPage.waitForURL(previousHome);
            const homeArrival=productPage.locator('footer [data-daycare-arrival-map]');if(await productPage.locator('#priestory [data-daycare-arrival-map]').count()||await homeArrival.getAttribute('href')!==readPublicContent().MAP_LINK||!await assertArrivalImage(homeArrival,'Otvoriť v Google Mapách'))throw Error('HOME uses original arrival map once, in the footer');
            const teaser=await productPage.locator('#priestory').evaluate(section=>{const title=section.querySelector('h2'),photos=[...section.querySelectorAll('img')].filter(e=>e.getBoundingClientRect().width>0),rows=new Set(photos.map(e=>Math.round(e.getBoundingClientRect().top)));return {center:getComputedStyle(title).textAlign==='center',count:photos.length,rows:rows.size,link:section.querySelector('a')?.getAttribute('href'),original:photos.every(p=>p.alt&&p.src.includes('wixstatic.com'))};});if(!teaser.center||teaser.count!==(width===390?4:3)||teaser.rows!==(width===390?2:1)||teaser.link!=='/priestory-skolky/'||!teaser.original)throw Error('Responsive facilities teaser '+JSON.stringify(teaser));
            await productPage.locator('#priestory a[href="/priestory-skolky/"]').click();await productPage.waitForURL(/\/priestory-skolky\/$/);const hygiene=productPage.locator('[data-approach-space-hygiene] article');if(await hygiene.count()!==3)throw Error('The original three openly readable hygiene cards must live on facilities');for(let card=0;card<3;card++){const visibleCard=hygiene.nth(card);if(!await visibleCard.isVisible())throw Error('Hygiene card not visible '+width+' '+card);const titleLayout=await visibleCard.evaluate(node=>{const title=node.querySelector('h4'),icon=title.previousElementSibling,row=title.parentElement,a=title.getBoundingClientRect(),b=icon.getBoundingClientRect();return {flexRow:getComputedStyle(row).display==='flex',centerDiff:Math.abs((a.top+a.height/2)-(b.top+b.height/2)),counter:/[1-3]\/3/.test(node.querySelector('p').textContent)};});if(!titleLayout.flexRow||titleLayout.centerDiff>9||titleLayout.counter)throw Error('Hygiene icon and heading alignment '+JSON.stringify(titleLayout));}if(!await productPage.locator('#priestory').getByText('Germicídna lampa s ozónom').count())throw Error('Existing hygiene information retained on facilities');await productPage.goBack({waitUntil:'domcontentloaded'});await productPage.waitForURL(previousHome);
            if (await productPage.getByRole('heading', { name: 'Zo života v škôlke' }).count()) {
              throw new Error('Standalone Instagram follow section still exists');
            }
            const footerSocial = productPage.locator('footer [data-social-links="footer"]:visible');
            await footerSocial.waitFor({ state: 'visible' });
            const footerLinks = footerSocial.locator('a');
            if (await footerLinks.count() !== 2) throw new Error('Footer must expose exactly two social buttons');
            const [instaHref, fbHref] = await Promise.all([footerLinks.nth(0).getAttribute('href'), footerLinks.nth(1).getAttribute('href')]);
            if (!instaHref?.startsWith('https://www.instagram.com/') || !fbHref?.startsWith('https://www.facebook.com/')) {
              throw new Error('Footer social links do not have the correct destinations');
            }
            const [instagramBox, facebookBox] = await Promise.all([footerLinks.nth(0).boundingBox(), footerLinks.nth(1).boundingBox()]);
            if (!instagramBox || !facebookBox || Math.abs(instagramBox.y - facebookBox.y) > 6 ||
              instagramBox.x + instagramBox.width > facebookBox.x + 5 ||
              Math.abs(instagramBox.width - facebookBox.width) > 6) {
              throw new Error('Footer social links must be wide and side by side');
            }
            if (width === 1440) {
              const footer = productPage.locator('footer');
              await assertDesktopFooterContact(footer);
              // Measure the related footer elements in one layout snapshot.
              // Independent boundingBox calls can straddle a late image/font reflow.
              await footer.getByText('Pondelok – piatok', {exact:true}).waitFor({state:'visible'});
              await footer.getByText('7:00 – 17:00', {exact:true}).waitFor({state:'visible'});
              await productPage.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
              const hours=await footer.evaluate(el=>{
                const find=text=>[...el.querySelectorAll('span')].find(node=>node.textContent.trim()===text&&node.getClientRects().length);
                const day=find('Pondelok – piatok'), time=find('7:00 – 17:00');
                const social=[...el.querySelectorAll('[data-social-links="footer"] a')].find(node=>node.getClientRects().length);
                return {day:day?.getBoundingClientRect().toJSON(),time:time?.getBoundingClientRect().toJSON(),social:social?.getBoundingClientRect().toJSON(),sameParent:!!day&&!!time&&day.parentElement===time.parentElement};
              });
              if (!hours.day || !hours.time || !hours.sameParent || hours.day.width<=0 || hours.time.width<=0 ||
                  hours.time.y < hours.day.y + hours.day.height - 1 ||
                  Math.abs(hours.day.x - hours.time.x) > 2) {
                throw new Error('Footer hours must render on two aligned lines: day above time '+JSON.stringify(hours));
              }
              if (!hours.social || hours.social.y <= hours.day.y) throw new Error('Desktop footer socials must be below opening hours '+JSON.stringify(hours));
            }
            if (width === 390) {
              await restoreFixtureHomeNavigation(productPage);
              await assertCompactHomeMenu(productPage,false);
            }
            const sectionOrder = await productPage.evaluate(() => {
              const faq = document.querySelector('main #faq');
              const products = document.querySelector('main #produkty');
              const cards = [...(products?.querySelectorAll('article a[href]') ?? [])].map(el => el.getAttribute('href'));
              return {
                directlyAfterFaq: Boolean(faq && products && faq.nextElementSibling === products),
                heading: products?.querySelector('h2')?.textContent?.trim(),
                count: document.querySelectorAll('main #produkty').length,
                cards,
              };
            });
            const homepageStandCard = productPage.locator('#produkty a[href="/stojan-na-misky-pre-psa"]');
            if (await homepageStandCard.getByRole('heading', { name: 'Drevený stojan na misky pre psa', exact: true }).count() !== 1) {
              throw new Error('Homepage stand card title must match the catalogue');
            }
            if (width === 1440 && await homepageStandCard.getByText('Dve nerezové misky, výška podľa psíka a prevedenie s personalizáciou podľa vášho želania.', { exact: true }).count() !== 1) {
              throw new Error('Homepage stand card description must be short');
            }
            if (!sectionOrder.directlyAfterFaq || sectionOrder.heading !== 'Naše produkty' || sectionOrder.count !== 1) {
              throw new Error('Homepage product section must appear exactly once immediately below FAQ: ' + JSON.stringify(sectionOrder));
            }
            if (!sectionOrder.cards.includes('/stojan-na-misky-pre-psa') || !sectionOrder.cards.includes('/target-na-cvicenie-pre-psov')) {
              throw new Error('Homepage must preserve both existing product detail links');
            }
            if (width === 390) {
              const dock = productPage.locator('.mobile-dock[data-variant="main"]');
              const panel = await openCompactMenu(productPage);
              const productsLink = panel.getByRole('link', { name: 'Produkty', exact: true });
              if (await productsLink.count() !== 1 || await productsLink.getAttribute('href') !== '/produkty') {
                throw new Error('Main mobile dock Products link must go to /produkty');
              }
              // Facilities and Products remain reachable from the mobile More menu.
              const spacesLink = panel.getByRole('link', { name: 'Priestory', exact: true });
              if (await spacesLink.count() !== 1 || await spacesLink.getAttribute('href') !== '/priestory-skolky/' ||
                  !await spacesLink.isVisible() || !await spacesLink.evaluate(el=>el.getBoundingClientRect().height>=44)) {
                throw new Error('Approved mobile Spaces shortcut must remain visible and usable');
              }
              await panel.getByRole('button',{name:'Zavrieť menu',exact:true}).click();
            }
            for (const route of ['/stojan-na-misky-pre-psa', '/target-na-cvicenie-pre-psov']) {
              const card = productPage.locator('#produkty article a').filter({ has: productPage.locator('h3') }).filter({ has: productPage.locator('img') }).filter({ hasText: route.includes('stojan') ? 'Drevený stojan' : 'Target na cvičenie' }).first();
              const box = await card.boundingBox();
              if (!box || Math.abs(box.width - box.height) > 3) throw new Error('Homepage product card must be square: ' + route);
            }
            if (width === 390) {
              await (await openCompactMenu(productPage)).getByRole('link', { name: 'Produkty', exact: true }).click();
              await productPage.waitForURL(/\/produkty\/?$/);
              // Consent is a real blocking dialog; accept only the necessary cookies
              // before interacting, never force-click through the overlay.
              const catalogueConsent = productPage.getByRole('button', { name: 'Len nevyhnutné', exact: true });
              if (await catalogueConsent.isVisible()) await catalogueConsent.click();
              if (!await productPage.getByRole('heading', { level: 1, name: /Naše produkty pre psov/i }).count()) {
                throw new Error('Mobile dock did not open the existing products catalogue');
              }
              if(!await productPage.locator('[data-products-carousel]').getByText('od 40 €',{exact:true}).isVisible()||
                 !await productPage.locator('[data-products-carousel]').getByText('od 18 €',{exact:true}).isVisible())throw Error('Product catalogue starting prices differ');
              if (!await productPage.getByText('Praktické produkty, ktoré ručne vyrábame.', { exact: false }).count()) {
                throw new Error('Updated catalogue intro missing');
              }
              const catalog = productPage.locator('[data-products-carousel]');
              if (await catalog.locator('[data-product-card]').count() !== 2) throw new Error('Two products must be in one carousel');
              if (!await catalog.evaluate(el => el.scrollWidth > el.clientWidth + 40)) throw new Error('Catalogue must swipe horizontally on mobile');
              // Horizontal snap must not steal vertical gestures on either mobile browser.
              const catalogTouchAction = await catalog.evaluate(el => getComputedStyle(el).touchAction);
              if (catalogTouchAction !== 'auto') throw new Error('Product cards block vertical scrolling: ' + catalogTouchAction);
              const pageColors = await productPage.evaluate(() => ({
                meta: document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
                root: getComputedStyle(document.documentElement).colorScheme,
              }));
              if (pageColors.meta !== 'only light' || !['only light', 'light only'].includes(pageColors.root)) {
                throw new Error('Android Auto Dark Theme opt-out is missing: ' + JSON.stringify(pageColors));
              }
              // Seven-item public dock: Conditions remains accessible in Menu, not a direct slot.
              await productPage.setViewportSize({ width: 320, height: 760 });
              await assertCompactDockRow(productPage,['Domov','Ako prihlásiť','Cenník','V čom sme iní','Priestory','Kontakt','Menu']);
              const narrowMenu=await openCompactMenu(productPage),conditions=narrowMenu.getByRole('link',{name:'Podmienky',exact:true});
              const narrowItem=await conditions.boundingBox();const narrowLabel=await conditions.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth}));
              if(!narrowItem||await conditions.getAttribute('href')!=='/#podmienky'||narrowItem.x<0||narrowItem.x+narrowItem.width>321||narrowItem.height<44||narrowLabel.scrollWidth>narrowLabel.width+1)
                throw new Error('Narrow shared Menu must expose accessible Conditions anchor without overflow '+JSON.stringify({narrowItem,narrowLabel}));
              await productPage.keyboard.press('Escape');await narrowMenu.waitFor({state:'hidden'});
              await productPage.setViewportSize({ width: 390, height: 844 });
              const actionRows=await catalog.locator('[data-product-actions]').evaluateAll(nodes=>
                nodes.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom};}));
              if (actionRows.length!==2 || Math.abs(actionRows[0].bottom-actionRows[1].bottom)>2)
                throw new Error('Product target and stand CTA rows must share bottom alignment: '+JSON.stringify(actionRows));
              const firstCard = catalog.locator('[data-product-card]').first();
              const cardBox = await firstCard.boundingBox();
              if (!cardBox || cardBox.height > 540) throw new Error('Mobile catalogue card must remain compact');
              const photo = firstCard.locator('[data-product-photo]');
              const photoBox = await photo.boundingBox();
              if (!photoBox || photoBox.height < 210 || photoBox.height > 260) throw new Error('Product photo must be taller on mobile');
              if (!await firstCard.getByRole('heading', { name: 'Drevený stojan na misky pre psa', exact: true }).count()) throw new Error('Catalogue stand title incorrect');
              if (!await firstCard.getByText('Stabilný ručne vyrábaný stojan s dvoma miskami.', { exact: false }).count()) {
                throw new Error('Catalogue stand description incorrect');
              }
              const badges = photo.locator('[data-product-photo-features] > span');
              if (await badges.count() !== 3) throw new Error('Three product benefits must overlay the photo');
              const imageBounds = await photo.boundingBox();
              const badgeBounds = await Promise.all([0,1,2].map(i => badges.nth(i).boundingBox()));
              if (badgeBounds.some(b => !b) || !imageBounds) throw new Error('Product photo benefits are missing geometry');
              if (badgeBounds.some(b => Math.abs(b.y - badgeBounds[0].y) > 2 || b.x < imageBounds.x - 1 || b.x + b.width > imageBounds.x + imageBounds.width + 1)) {
                throw new Error('Product photo benefits must fit within one horizontal row');
              }
              for (const feature of ['2 misky v cene', 'Personalizácia', 'Výška na mieru']) {
                if (!await badges.getByText(feature, { exact: true }).count()) throw new Error('Missing stand photo benefit: ' + feature);
              }
              for (const label of ['2 misky v cene', 'Personalizácia', 'Výška na mieru']) {
                const item = badges.filter({ hasText: label });
                if (await item.evaluate(el => el.scrollWidth > el.clientWidth + 2)) throw new Error('Product photo badge text overflows: ' + label);
              }
              const targetBadges = catalog.locator('[data-product-card]').nth(1).locator('[data-product-photo-features] > span');
              if (await targetBadges.count() !== 3) throw new Error('Target benefits must also overlay its photo');
              const nextProduct = productPage.getByRole('button', { name: 'Ďalší produkt' });
              const catalogueCookieLayer = productPage.locator('[aria-labelledby="cookie-consent-title"]');
              // The cookie modal can appear after hydration, including between
              // our first consent check and a swipe/arrow click. Never force-click.
              if (await catalogueCookieLayer.isVisible()) {
                await catalogueCookieLayer.getByRole('button', { name: 'Len nevyhnutné', exact: true }).click();
                await catalogueCookieLayer.waitFor({ state: 'hidden' });
              }
              try {
                await nextProduct.click({ timeout: 4000 });
              } catch (error) {
                if (!(await catalogueCookieLayer.isVisible())) throw error;
                await catalogueCookieLayer.getByRole('button', { name: 'Len nevyhnutné', exact: true }).click();
                await catalogueCookieLayer.waitFor({ state: 'hidden' });
                await nextProduct.click();
              }
              // Smooth scroll and snap update the counter asynchronously.
              await productPage.getByText('2 / 2', { exact: true }).waitFor({ state: 'visible', timeout: 6000 });
              await productPage.waitForFunction(
                () => {
                  const track = document.querySelector('[data-products-carousel]');
                  return track && track.scrollLeft > 30;
                },
                null,
                { timeout: 6000 },
              ).catch(() => { throw new Error('Product carousel did not complete horizontal smooth scroll'); });
            }
            if (width === 390) {
              await productPage.goto(new URL('/en/dog-daycare-kosice', base).href);
              await productPage.locator('.mobile-dock[data-hydrated="true"]').waitFor({ state: 'attached' });
              const englishConsent = productPage.getByRole('button', { name: /Necessary only|Reject all/i }).first();
              if (await englishConsent.isVisible()) await englishConsent.click();
              const englishFooterSocial = productPage.locator('footer [data-social-links="footer"]:visible');
              await englishFooterSocial.waitFor({ state: 'visible' });
              if (await englishFooterSocial.locator('a').count() !== 2) throw new Error('English footer social buttons missing');
              await assertCompactHomeMenu(productPage,true);

            }
            for (const legacy of ['/kosik/', '/objednavka/']) {
              // Meta refresh / location.replace can race with Playwright's navigation
              // promise in WebKit, even while correctly moving to /produkty/.
              const aliasUrl = new URL(legacy, base).href;
              try {
                await productPage.goto(aliasUrl, { waitUntil: 'commit' });
              } catch (error) {
                // Tolerate only the specific verified redirect race, not a failed navigation.
                const expectedRedirect = new URL('/produkty/', base).href;
                const message = String(error);
                if (!message.includes(`Navigation to "${aliasUrl}" is interrupted by another navigation to "${expectedRedirect}"`)) {
                  throw error;
                }
              }
              // The real destination heading and path must still be present.
              await productPage.getByRole('heading', { name: 'Naše produkty pre psov', exact: true }).waitFor({ state: 'visible' });
              if (!['/produkty', '/produkty/'].includes(new URL(productPage.url()).pathname)) {
                throw new Error('Retired product alias did not redirect to /produkty: ' + legacy);
              }
              if (await productPage.getByRole('heading', { name: /Košík|Dokončenie objednávky/ }).count()) throw new Error('Retired cart UI is still exposed');
            }
            const faqAlias=new URL('/caste-otazky/',base).href;
            try { await productPage.goto(faqAlias,{waitUntil:'commit'}); }
            catch(error) {
              const message=String(error),expected=new URL('/#faq',base).href;
              if(!message.includes(`Navigation to "${faqAlias}" is interrupted by another navigation to "${expected}"`)) throw error;
            }
            // The alias can replace the temporary document before WebKit signals load.
            // Wait for the real destination's content, then verify its exact URL.
            await productPage.locator('#faq [data-home-faq-contact]').waitFor({state:'visible'});
            if(productPage.url()!==new URL('/#faq',base).href)
              throw new Error('FAQ redirect reached an unexpected URL: '+productPage.url());
            if(await productPage.locator('#faq button[aria-expanded]').count()!==10) throw new Error('FAQ redirect did not land on consolidated home content');
            results.push({engine, restricted:false, route:'product-inquiries-' + width, status:'PASS'});
            console.log('PASS product inquiries and retired shop redirects ' + engine + ' ' + width);
          } catch (error) {
            const failure = {engine, width, route:'product-inquiries', status:'FAIL', error:error.message};
            failures.push(failure);
            results.push(failure);
            console.error('FAIL product inquiries and redirects ' + engine + ' ' + width + ': ' + (error.stack || error.message));
            await productPage.screenshot({path:path.join(out, 'products-' + engine + '-' + width + '.png'), fullPage:true}).catch(()=>{});
          } finally { await productPage.close(); }
        }
      }
      await context.close();
    }
    // New scroll/motion state never precedes or mutates the original scenarios.
    if(!bellaris && urls.some(url=>url.pathname==='/test-aria/')) await assertTestAriaStatic(browser,engine);
    if(!bellaris && brandPreviewCandidate && runtimeScope==='full') await assertFirstVisitJourney(browser,engine);
    if(!bellaris && brandPreviewCandidate && runtimeScope==='full'){await assertDirectHomeInquiry(browser,engine);await assertPublicReviewFirstPaint(browser,engine);}
    if (browserPart === 'body' && !failures.length) console.log(`${phaseMarker} body PASS`);
    } finally { await browser.close(); }
  }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ checkedAt: new Date().toISOString(), base, results }, null, 2));
  if (failures.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
