import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";

const base = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
await mkdir("artifacts/mobile-dock", { recursive: true });
const waitForServer = async () => {
  for (let i = 0; i < 45; i++) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("Preview server unavailable at " + base);
};
await waitForServer();

const captures = [];
async function run(engine, width, height, suffix) {
  const browser = await engine.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: width < 1024,
      hasTouch: width < 1024,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    // Do not leave test landing/navigation interactions in production reports.
    await page.route("**/*supabase.co/**", route => route.fulfill({ status: 204, body: "" }));
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.locator("h1:visible").first().waitFor({ timeout: 15000 });
    await page.locator(".mobile-dock[data-hydrated=\"true\"]").waitFor({ state: "attached", timeout: 20000 });
    // Fresh-visitor consent blocks page interaction by design. Choose
    // necessary-only and let the existing confirmation toast disappear.
    const consent = page.getByRole("dialog", { name: /Používame cookies|We use cookies/i });
    if (await consent.isVisible()) {
      await consent.getByRole("button", { name: /Len nevyhnutné|Necessary only/i }).click();
      await page.getByRole("status").waitFor({ state: "hidden", timeout: 10000 });
    }
    await page.waitForTimeout(600);

    const details = await page.evaluate(() => {
      const bar = document.querySelector(".mobile-dock");
      const items = [...document.querySelectorAll(".mobile-dock-item")];
      const visible = bar && getComputedStyle(bar).display !== "none";
      return {
        visible, count: items.length,
        widths: items.map((x) => x.getBoundingClientRect().width),
        heights: items.map((x) => x.getBoundingClientRect().height),
        labelOverflow: items.some((item) => {
          const label = item.querySelector("span");
          const outer = item.getBoundingClientRect();
          const inner = label?.getBoundingClientRect();
          return inner && (inner.left < outer.left - 1 || inner.right > outer.right + 1);
        }),
        overflow: document.documentElement.scrollWidth - innerWidth,
        fixed: bar && getComputedStyle(bar).position === "fixed",
        top: bar?.getBoundingClientRect().top,
      };
    });

    assert(details.overflow <= 1, suffix + " horizontal document overflow " + details.overflow);
    if (width >= 1024) assert(!details.visible, suffix + " desktop should keep old header");
    else {
      assert(details.visible && details.fixed, suffix + " dock must be fixed");
      assert.equal(details.count, 6, suffix + " must show six slots");
      assert(details.widths.every((v) => v >= 44), suffix + " slot under 44 px " + details.widths);
      assert(details.heights.every((v) => v >= 44), suffix + " touch height under 44 px");
      assert(!details.labelOverflow, suffix + " item labels overlap adjacent slots");
    }

    // Both desktop and mobile must paint the premium CTA depth without altering
    // the original shape, label, dimensions or native button actions.
    const premium = await page.evaluate(() => {
      const heroCta = [...document.querySelectorAll("#top .btn-coral")].find((node) => node.getBoundingClientRect().width >= 44);
      const primaryDock = document.querySelector(".mobile-dock-apply");
      const describe = (el) => {
        if (!el) return null;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          shadow: style.boxShadow,
          gradient: style.backgroundImage,
          radius: style.borderRadius,
          background: style.backgroundColor,
          width: rect.width,
          height: rect.height,
        };
      };
      return { hero: describe(heroCta), dock: describe(primaryDock) };
    });
    assert(premium.hero && premium.hero.shadow.includes("inset") && premium.hero.gradient.includes("linear-gradient"),
      suffix + " Hero CTA lacks top light/depth: " + JSON.stringify(premium.hero));
    assert(premium.hero.width >= 44 && premium.hero.height >= (width < 1024 ? 44 : 38), suffix + " Hero CTA original dimensions regressed");
    if (width < 1024) {
      assert(premium.dock && premium.dock.shadow.includes("inset") && premium.dock.gradient.includes("linear-gradient"),
        suffix + " orange dock CTA lacks premium finish: " + JSON.stringify(premium.dock));
      assert(premium.dock.height >= 44, suffix + " orange dock CTA height regressed");
    }
    await page.screenshot({ path: "artifacts/mobile-dock/" + suffix + "-hero.png" });

    if (width < 1024) {
      await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" }));
      await page.waitForTimeout(100);
      const fixedTop = await page.locator(".mobile-dock").boundingBox();
      assert(Math.abs((fixedTop?.y ?? 0) - (details.top ?? 0)) < 3, suffix + " dock must not move on scroll");

      await page.getByRole("button", { name: /otvoriť menu/i }).click();
      await page.locator(".mobile-dock-menu").waitFor({ state: "visible", timeout: 8000 });
      const menuGeometry = await page.locator(".mobile-dock-menu").evaluate((panel) => {
        const logo = panel.querySelector(".mobile-dock-menu-logo img")?.getBoundingClientRect();
        const heading = panel.querySelector(".mobile-dock-menu-title")?.getBoundingClientRect();
        const actions = [...panel.querySelectorAll(".mobile-dock-menu-actions a")];
        const buttons = actions.map((button) => {
          const b = button.getBoundingClientRect();
          return {
            width: b.width,
            height: b.height,
            overflow: button.scrollWidth - button.clientWidth,
            text: button.textContent?.trim(),
          };
        });
        const rect = panel.getBoundingClientRect();
        const actionRow = panel.querySelector(".mobile-dock-menu-actions")?.getBoundingClientRect();
        return {
          headingVisible: heading && heading.width > 0 && heading.height > 0,
          logoVisible: logo && logo.top >= rect.top && logo.bottom <= rect.bottom + 1,
          logoGap: (logo && actionRow) ? logo.top - actionRow.bottom : -1,
          buttons,
          titleToLinks: (heading && panel.querySelector(".mobile-dock-menu-links")) ?
            panel.querySelector(".mobile-dock-menu-links").getBoundingClientRect().top - heading.bottom : -1,
        };
      });
      assert(menuGeometry.headingVisible, suffix + " Menu heading missing");
      assert(menuGeometry.logoVisible, suffix + " menu logo is hidden until scroll");
      assert(menuGeometry.logoGap >= 13, suffix + " logo too close to contact buttons: " + JSON.stringify(menuGeometry));
      assert(menuGeometry.titleToLinks <= 6, suffix + " excessive gap after menu title");
      assert(menuGeometry.buttons.length === 2 && menuGeometry.buttons.every((b) => b.width >= 44 && b.height >= 44 && b.overflow <= 1),
        suffix + " action buttons overflow: " + JSON.stringify(menuGeometry));
      assert(menuGeometry.buttons[1].text === "English version", suffix + " EN link must use full label");
      assert.equal(await page.locator('.mobile-dock-menu a[href="/strazenie-psov-kosice"]').count(), 0, "Remove dog sitting from menu");
      await page.screenshot({ path: "artifacts/mobile-dock/" + suffix + "-menu.png" });
      await page.keyboard.press("Escape");
      await page.locator(".mobile-dock-menu").waitFor({ state: "hidden" });

      await page.locator(".mobile-dock-apply").click();
      await page.locator("[data-form-dialog]").waitFor({ state: "visible" });
      assert(await page.locator(".mobile-dock").isHidden(), suffix + " dock must be hidden behind application");
      await page.screenshot({ path: "artifacts/mobile-dock/" + suffix + "-form.png" });
      await page.keyboard.press("Escape");
      await page.locator("[data-form-dialog]").waitFor({ state: "hidden" });
      assert(await page.locator(".mobile-dock").isVisible(), suffix + " dock must return after form");

      await page.goto(base + "/caste-otazky/", { waitUntil: "commit" }).catch(error => {
        if (!String(error).includes("interrupted by another navigation to")) throw error;
      });
      await page.waitForFunction(() => location.pathname === "/" && location.hash === "#faq", null, { timeout: 15000 });
      assert(await page.locator("#faq [data-home-faq-contact]").isVisible(), suffix + " FAQ alias must open the real homepage contact section");
    }
    captures.push({ suffix, width, passed: true });
    await context.close();
  } finally {
    await browser.close();
  }
}

for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
  await run(chromium, width, width < 1024 ? 740 : 900, "chromium-" + width);
}
await run(webkit, 390, 844, "webkit-390");
await run(chromium, 320, 568, "chromium-320-short");
await run(webkit, 320, 568, "webkit-320-short");
// The EN page uses its existing English enquiry form and localized anchors.
{
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    // Do not leave test landing/navigation interactions in production reports.
    await page.route("**/*supabase.co/**", route => route.fulfill({ status: 204, body: "" }));
    await page.goto(base + "/en/dog-daycare-kosice", { waitUntil: "domcontentloaded" });
    await page.locator(".mobile-dock[data-hydrated=\"true\"]").waitFor();
    const consent = page.getByRole("dialog", { name: /We use cookies/i });
    if (await consent.isVisible()) {
      await consent.getByRole("button", { name: /Necessary only/i }).click();
      await page.getByRole("status").waitFor({ state: "hidden", timeout: 10000 });
    }
    assert.equal(await page.locator(".mobile-dock-item").count(), 5);
    for (const label of ["Home", "Why us?", "Interested in daycare", "Prices", "Menu"]) {
      assert(await page.locator(".mobile-dock-item").filter({ hasText: label }).count() >= 1, "Missing EN dock label: " + label);
    }
    await page.screenshot({ path: "artifacts/mobile-dock/chromium-en-390-hero.png" });
    await page.locator(".mobile-dock-apply").click();
    await page.locator("[data-form-dialog]").waitFor({ state: "visible" });
    assert(await page.locator(".mobile-dock").isHidden(), "EN enquiry must hide dock");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Open menu/i }).click();
    await page.locator(".mobile-dock-menu").waitFor({ state: "visible" });
    assert.equal(await page.locator(".mobile-dock-menu a[lang=sk]").count(), 1, "EN menu missing Slovak return");
    assert.equal(await page.locator(".mobile-dock-menu a[lang=sk]").innerText(), "Slovak version");
    assert.equal(await page.locator('.mobile-dock-menu a[href="/strazenie-psov-kosice"]').count(), 0);
    await page.screenshot({ path: "artifacts/mobile-dock/chromium-en-390-menu.png" });
    await context.close();
    captures.push({ suffix: "chromium-en-390", passed: true });
  } finally {
    await browser.close();
  }
}

// The puppy route uses the shared subpage dock in both languages.
for (const [route, localizedHome, labels] of [
  ["/psia-skolka-pre-steniatka/", "/", ["Overenie","Prínosy","Otázky","Návšteva"]],
  ["/en/puppy-daycare-kosice/", "/en/dog-daycare-kosice/", ["Check","Benefits","FAQ","Visit"]],
]) {
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    await page.route("**/*supabase.co/**", entry => entry.fulfill({status:204,body:""}));
    await page.goto(base + route, {waitUntil:"domcontentloaded"});
    const nav = page.locator('.mobile-dock[data-subpage-dock][data-hydrated="true"]');
    await nav.waitFor({state:"visible"});
    const necessary = page.locator('[data-cookie-action="necessary"]');
    if(await necessary.isVisible())await necessary.click();
    assert.equal(await nav.locator('[data-subpage-main]').getAttribute("href"),localizedHome);
    for(const [index,id] of ["aria-puppy-check","puppy-benefits","puppy-faq","puppy-first-visit"].entries()){
      const link = nav.locator('a[href$="#'+id+'"]');
      assert.equal((await link.innerText()).trim(),labels[index]);
      await link.click();
      await page.waitForFunction(hash=>location.hash==="#"+hash&&document.getElementById(hash)?.getBoundingClientRect().top<innerHeight,id);
      assert.equal(new URL(page.url()).pathname,route);
    }
    assert.equal(await page.locator('main [data-lead-step-form]').count(),1);
  } finally { await browser.close(); }
}

// Route-local marketing dock: no button navigates unexpectedly to the homepage.
for (const { route, why, price, first } of [
  { route: "/psia-skolka-kosice", why: "lead-benefits", price: "lead-pricing", first: "lead-first-visit" },
  { route: "/strazenie-psov-kosice", why: "dog-sitting-why", price: "dog-sitting-pricing", first: "dog-sitting-first-visit" },
]) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
    const page = await context.newPage();
    // Do not leave test landing/navigation interactions in production reports.
    await page.route("**/*supabase.co/**", route => route.fulfill({ status: 204, body: "" }));
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await page.locator('.mobile-dock[data-hydrated="true"]').waitFor({ state: "attached" });
    const consent = page.getByRole("dialog", { name: /Používame cookies/i });
    if (await consent.isVisible()) {
      await consent.getByRole("button", { name: /Len nevyhnutné/i }).click();
      await page.getByRole("status").waitFor({ state: "hidden", timeout: 10000 });
    }
    assert.equal(await page.locator(".mobile-dock-item").count(), 5, route + " must have five buttons");
    assert.equal(await page.locator('.mobile-dock-apply').innerText(), "Mám záujem o škôlku");
    const expected = [route, route + "#" + why, route + "#" + price];
    const destinations = await page.locator(".mobile-dock-item[href]").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    assert.deepEqual(destinations, expected, route + " must use local section URLs");
    const visualOrder = await page.locator(".mobile-dock-bar > .mobile-dock-item").allTextContents();
    assert.deepEqual(visualOrder.map(label => label.trim()), ["Domov", "Prečo my?", "Mám záujem o škôlku", "Cenník", "Menu"], route + " central CTA order");

    await page.screenshot({ path: "artifacts/mobile-dock/landing-" + route.slice(1) + "-hero.png" });
    await page.getByRole("button", { name: /otvoriť menu/i }).click();
    const menu = page.locator(".mobile-dock-menu");
    await menu.waitFor({ state: "visible" });
    const logo = await menu.locator(".mobile-dock-menu-logo img").boundingBox();
    const panel = await menu.boundingBox();
    assert(logo && panel && logo.y >= panel.y - 2 && logo.y + logo.height <= panel.y + panel.height + 2,
      route + " menu logo must be visible without scrolling");
    assert.equal(await menu.locator('a[href="' + route + '#' + first + '"]').count(), 1);
    await page.screenshot({ path: "artifacts/mobile-dock/landing-" + route.slice(1) + "-menu.png" });
    await page.keyboard.press("Escape");
    await page.locator(".mobile-dock-apply").click();
    await page.locator("[data-form-dialog]").waitFor({ state: "visible" });
    assert(await page.locator(".mobile-dock").isHidden(), route + " interest dialog must hide dock");
    await page.screenshot({ path: "artifacts/mobile-dock/landing-" + route.slice(1) + "-interest.png" });
    await page.keyboard.press("Escape");
    await page.locator("[data-form-dialog]").waitFor({ state: "hidden" });
    await page.locator('.mobile-dock-item[href="' + route + '#' + why + '"]').click();
    await page.waitForFunction((hash) => location.hash === hash, "#" + why);
    assert.equal(new URL(page.url()).pathname, route, route + " Why us must stay on landing");
    await page.locator('.mobile-dock-item[href="' + route + '#' + price + '"]').click();
    await page.waitForFunction((hash) => location.hash === hash, "#" + price);
    assert.equal(new URL(page.url()).pathname, route, route + " pricing must stay on landing");
    await context.close();
    captures.push({ suffix: "landing-" + route.slice(1), passed: true });
  } finally {
    await browser.close();
  }
}


// Simulate a 55px top safe inset in WebKit (Linux browser emulation otherwise
// reports env(safe-area-inset-top)=0). Confirm the decorative white paw layer
// begins at y=0 while the heading remains below the simulated system cutout.
{
  const browser = await webkit.launch({ headless: true });
  try {
    for (const route of ["/", "/psia-skolka-kosice", "/psia-skolka-pre-steniatka", "/strazenie-psov-kosice", "/en/dog-daycare-kosice"]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
      const page = await context.newPage();
    // Do not leave test landing/navigation interactions in production reports.
    await page.route("**/*supabase.co/**", route => route.fulfill({ status: 204, body: "" }));
      await page.goto(base + route, { waitUntil: "domcontentloaded" });
      await page.locator(".paw-trail-background").first().waitFor();
      // Simulate a real iPhone safe inset without changing the tested layout
      // rules: the Hero must begin at y=0, while its content starts below 55px.
      await page.addStyleTag({
        content: "@media(max-width:1023px){.hero-safe-top{--hero-safe-inset:55px!important}}",
      });
      const measure = await page.evaluate(() => {
        const paw = document.querySelector(".paw-trail-background");
        const hero = document.querySelector(".hero-safe-top");
        const heading = hero?.querySelector("h1");
        const pawY = paw?.getBoundingClientRect().top;
        const heroY = hero?.getBoundingClientRect().top;
        const headingY = heading?.getBoundingClientRect().top;
        return { pawY, heroY, headingY, viewport: window.innerWidth, documentWidth: document.documentElement.scrollWidth };
      });
      assert(Math.abs(measure.pawY ?? 999) <= 2, route + " paw background must paint behind status bar: " + JSON.stringify(measure));
      assert(Math.abs(measure.heroY ?? 999) <= 2, route + " Hero top must extend to screen edge");
      assert((measure.headingY ?? -1) >= 55, route + " heading must stay below the phone cutout");
      assert((measure.documentWidth ?? 99999) <= measure.viewport + 1, route + " must have no horizontal overflow");
      await page.screenshot({ path: "artifacts/mobile-dock/safe-area-" + (route === "/" ? "home" : route.slice(1)) + "-webkit.png" });
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

console.log("Browser visual / navigation assertions PASS:", JSON.stringify(captures));
