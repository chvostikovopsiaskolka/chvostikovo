import { useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, Settings, X } from "lucide-react";
import ariaHead from "@/assets/aria-assistant-head-lead.webp";
import {
  CONSENT_STORAGE_KEY,
  emptyConsent,
  readStoredConsent,
  writeStoredConsent,
  type Consent,
} from "@/lib/consent";

type Category = "necessary" | "functional" | "analytics" | "marketing";

type Service = {
  name: string;
  provider: string;
  category: Category;
  purposeSk: string;
  purposeEn: string;
  dataSk: string;
  dataEn: string;
  retentionSk: string;
  retentionEn: string;
};

const SERVICES: Service[] = [
  {
    name: "Chvostíkovo Cookie Consent",
    provider: "Chvostíkovo",
    category: "necessary",
    purposeSk: "Uloženie vašej voľby cookies a opätovné zobrazenie nastavení po zmene pravidiel alebo po uplynutí platnosti súhlasu.",
    purposeEn: "Stores your cookie preferences and asks again after a policy/version change or when consent expires.",
    dataSk: "Zvolené kategórie súhlasu, verzia textov a čas uloženia. Ukladá sa lokálne v prehliadači pod kľúčom chvostikovo-cookies.",
    dataEn: "Selected consent categories, policy version and save time. Stored locally in the browser under chvostikovo-cookies.",
    retentionSk: "Najviac 180 dní; pri zmene verzie pravidiel sa vyžiada nová voľba.",
    retentionEn: "Up to 180 days; a new choice is requested when the policy version changes.",
  },
  {
    name: "Google Maps",
    provider: "Google Ireland Limited",
    category: "functional",
    purposeSk: "Zobrazenie interaktívnej mapy prevádzky Chvostíkovo.",
    purposeEn: "Displays the interactive map for the Chvostíkovo premises.",
    dataSk: "Pri načítaní mapy môže Google spracovať technické údaje prehliadača, IP adresu a vlastné identifikátory/cookies.",
    dataEn: "When the map loads, Google may process browser technical data, IP address and its own identifiers/cookies.",
    retentionSk: "Podľa pravidiel Google. Mapa sa načíta až po povolení funkčných cookies.",
    retentionEn: "According to Google's policies. The map loads only after functional cookies are allowed.",
  },
  {
    name: "Google Analytics 4",
    provider: "Google Ireland Limited",
    category: "analytics",
    purposeSk: "Meranie návštevnosti, zdrojov návštev a správania používateľov na webe, aby sme vedeli web zlepšovať.",
    purposeEn: "Measures traffic, acquisition sources and website usage so we can improve the site.",
    dataSk: "Udalosti a návštevy stránok, technické údaje prehliadača a identifikátory Google Analytics, napr. _ga a _ga_*.",
    dataEn: "Page and event activity, browser technical data and Google Analytics identifiers such as _ga and _ga_*.",
    retentionSk: "Podľa nastavení služby Google Analytics; analytika sa spúšťa iba po vašom súhlase.",
    retentionEn: "According to the Google Analytics configuration; analytics starts only after your consent.",
  },
  {
    name: "Google Tag Manager",
    provider: "Google Ireland Limited",
    category: "analytics",
    purposeSk: "Technická správa meracích tagov a odovzdanie nastavenia súhlasu analytickým a marketingovým nástrojom.",
    purposeEn: "Technical management of measurement tags and distribution of consent settings to analytics/marketing tools.",
    dataSk: "Technické údaje potrebné na spustenie a riadenie tagov; samotný GTM nepoužívame ako samostatný profilovací nástroj.",
    dataEn: "Technical data required to load and manage tags; we do not use GTM as a separate profiling tool.",
    retentionSk: "Aktivuje sa iba vtedy, keď je povolená analytika alebo marketing.",
    retentionEn: "Activated only when analytics or marketing is allowed.",
  },
  {
    name: "Meta Pixel",
    provider: "Meta Platforms Ireland Limited",
    category: "marketing",
    purposeSk: "Meranie návštev a konverzií z reklám na Facebooku a Instagrame a vyhodnocovanie reklamných kampaní.",
    purposeEn: "Measures visits and conversions from Facebook and Instagram ads and evaluates campaign performance.",
    dataSk: "Pixel ID, udalosti ako PageView, Contact, HeroLearnMore, ExploreDaycare, InquiryCTA, Lead a CompleteRegistration, technické identifikátory prehliadača a cookies _fbp/_fbc.",
    dataEn: "Pixel ID, events such as PageView, Contact, HeroLearnMore, ExploreDaycare, InquiryCTA, Lead and CompleteRegistration, browser identifiers and _fbp/_fbc cookies.",
    retentionSk: "Podľa pravidiel Meta; Pixel sa aktivuje až po marketingovom súhlase. Po odvolaní súhlasu marketingové cookies odstránime.",
    retentionEn: "According to Meta's policies; Pixel activates only after marketing consent. Marketing cookies are removed when consent is withdrawn.",
  },
  {
    name: "Meta Conversions API",
    provider: "Meta Platforms Ireland Limited",
    category: "marketing",
    purposeSk: "Serverové meranie konverzií a presnejšie priradenie odoslaného formulára k reklamnej kampani.",
    purposeEn: "Server-side conversion measurement and improved attribution of submitted forms to advertising campaigns.",
    dataSk: "Pri marketingovom súhlase môžeme pri konverzii odoslať hashovaný telefón, IP adresu, user-agent, _fbp/_fbc a ID udalosti na deduplikáciu s Pixelom.",
    dataEn: "With marketing consent, a conversion may include hashed phone number, IP address, user-agent, _fbp/_fbc and an event ID for Pixel deduplication.",
    retentionSk: "Podľa pravidiel Meta. Bez marketingového súhlasu tieto marketingové atribučné údaje cez CAPI neposielame.",
    retentionEn: "According to Meta's policies. Without marketing consent we do not send these marketing attribution details through CAPI.",
  },
];

const CATEGORY_TEXT: Record<Category, { sk: string; en: string }> = {
  necessary: { sk: "Nevyhnutné", en: "Necessary" },
  functional: { sk: "Funkčné", en: "Functional" },
  analytics: { sk: "Analytické", en: "Analytics" },
  marketing: { sk: "Marketingové", en: "Marketing" },
};

export function CookieBanner() {
  const routePath = useRouterState({select:state=>state.location.pathname});
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [hasSavedConsent, setHasSavedConsent] = useState(false);
  const [expandedService, setExpandedService] = useState<string | null>(null);
  const [consent, setConsent] = useState<Consent>(emptyConsent());
  const compactRef = useRef<HTMLDivElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const detailsCloseRef = useRef<HTMLButtonElement>(null);
  const restoreNoticeFocus = useRef(false);
  const [chatHost, setChatHost] = useState<HTMLElement | null>(null);
  const path = routePath.replace(/\/$/, "") || "/";
  const isPaidLead = path === "/psia-skolka-kosice";
  const isHome = ["/", "/en/dog-daycare-kosice"].includes(path);
  const oneRowDockPage = isHome;
  const isPuppy = ["/psia-skolka-pre-steniatka", "/en/puppy-daycare-kosice"].includes(path);
  // Public routes share the initial card; TEST Aria owns its legacy dialog.
  const nonmodalNotice = path !== "/test-aria";

  useEffect(() => {
    setMounted(true);

    const saved = readStoredConsent();
    if (saved) {
      setConsent(saved);
      setHasSavedConsent(true);
    } else {
      // First visit (or expired/old consent): show only the simple consent panel.
      setShowDetails(false);
      setOpen(true);
    }

    function handleOpenSettings() {
      const latest = readStoredConsent();
      if (latest) setConsent(latest);
      setShowDetails(true);
      setHasSavedConsent(Boolean(latest));
      setOpen(true);
    }

    window.addEventListener("chvostikovo-open-cookie-settings", handleOpenSettings);
    return () =>
      window.removeEventListener("chvostikovo-open-cookie-settings", handleOpenSettings);
  }, []);

  // Radix traps focus and pointer input within the active chat. Render the
  // existing consent UI inside that dialog for direct paid entry only, rather
  // than raising a sibling above its modal focus boundary.
  useEffect(() => {
    if (!mounted || !open || !isPaidLead || new URLSearchParams(window.location.search).get("aria") !== "open") {
      setChatHost(null);
      return;
    }
    const sync = () => setChatHost(document.querySelector<HTMLElement>("[data-aria-chat-lead][data-state='open']"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] });
    return () => observer.disconnect();
  }, [mounted, open, isPaidLead, routePath]);

  useEffect(() => {
    if (!open || chatHost || (nonmodalNotice && !showDetails) || typeof document === "undefined") return;

    // Safari iOS can continue to scroll the page with body overflow hidden alone.
    // Freeze the underlying document at its current scroll position while allowing
    // the consent panel itself to scroll when its content exceeds the viewport.
    const body = document.body;
    const root = document.documentElement;
    const y = window.scrollY;
    const previous = {
      rootOverflow: root.style.overflow,
      bodyOverflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    };
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.width = "100%";

    return () => {
      root.style.overflow = previous.rootOverflow;
      body.style.overflow = previous.bodyOverflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      window.scrollTo(0, y);
    };
  }, [open, showDetails, nonmodalNotice, chatHost]);

  // First-visit notice is nonmodal. Reserve the actual visible fixed launcher
  // or navigation height instead of changing either component's geometry.
  useEffect(() => {
    if (!nonmodalNotice || !open || showDetails || chatHost || !compactRef.current) return;
    // Keep the HOME notice above the fixed dock and its protruding language
    // tab. Use heights, not scroll-dependent positions, for stable clearance.
    if (isHome) {
      const panel = compactRef.current;
      let homeFrame = 0;
      const dock = document.querySelector<HTMLElement>(".mobile-dock[data-home-dock]");
      const bar = dock?.querySelector<HTMLElement>(".mobile-dock-bar");
      const languageTab = dock?.querySelector<HTMLElement>(".one-row-language-tab");
      const measureHome = () => {
        homeFrame = 0;
        const desktop = window.innerWidth >= 1024;
        const height = bar?.offsetHeight || 0;
        const bottom = desktop ? 12 : (dock ? parseFloat(getComputedStyle(dock).bottom) || 7 : 7);
        const compactDock = dock?.hasAttribute("data-one-row-dock");
        const tabHeight = languageTab?.offsetHeight || 0;
        const clearance = compactDock
          ? (desktop ? (tabHeight ? Math.max(132, (height || 54) + tabHeight + bottom + 10) : (height || 54) + bottom + 10) : 12)
          : desktop ? Math.max(132, height + bottom + 10) : height ? height + bottom + 10 : 145;
        const nextClearance = Math.ceil(clearance) + "px";
        if (panel.style.getPropertyValue("--cookie-clearance") !== nextClearance) {
          panel.style.setProperty("--cookie-clearance", nextClearance);
        }
      };
      // As on the other routes, leave the ResizeObserver delivery phase
      // before writing a style. Coalesce dock and viewport bursts.
      const scheduleHome = () => { if (!homeFrame) homeFrame = requestAnimationFrame(measureHome); };
      const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleHome) : null;
      if (bar) observer?.observe(bar);
      if (languageTab) observer?.observe(languageTab);
      window.addEventListener("resize", scheduleHome);
      window.visualViewport?.addEventListener("resize", scheduleHome);
      measureHome();
      return () => {
        cancelAnimationFrame(homeFrame);
        observer?.disconnect();
        window.removeEventListener("resize", scheduleHome);
        window.visualViewport?.removeEventListener("resize", scheduleHome);
        panel.style.removeProperty("--cookie-clearance");
      };
    }
    let frame = 0;
    const nodes = [...document.querySelectorAll<HTMLElement>(".mobile-dock, .mobile-dock-bar, [data-aria-guide], [data-aria-speech], [data-aria-dock] img[alt^='Aria']")];
    const measure = () => {
      frame = 0;
      const panel = compactRef.current;
      if (!panel) return;
      if (isPuppy && window.innerWidth < 1024) {
        panel.style.removeProperty("--cookie-clearance");
        return;
      }
      let clearance = 12;
      for (const node of document.querySelectorAll<HTMLElement>(".mobile-dock, .mobile-dock-bar, [data-aria-guide], [data-aria-speech], [data-aria-dock] img[alt^=\'Aria\']")) {
        const rect = node.getBoundingClientRect();
        const fixed = getComputedStyle(node).position === "fixed" ||
          !!node.closest("[data-aria-guide]") ||
          !!node.closest(".mobile-dock[data-desktop-floating='true']");
        if (fixed && rect.width > 0 && rect.height > 0 && rect.bottom > 0 &&
          rect.top < window.innerHeight && getComputedStyle(node).visibility !== "hidden") {
          const paidMobile = isPaidLead && window.innerWidth < 640;
          clearance = Math.max(clearance, window.innerHeight - Math.max(0, rect.top) + (paidMobile ? 16 : 10));
        }
      }
      panel.style.setProperty("--cookie-clearance", Math.min(clearance, Math.max(12, window.innerHeight - 155)) + "px");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    nodes.forEach(node => observer?.observe(node));
    // The launcher can mount after hydration or change its content on scroll.
    const mutation = new MutationObserver(schedule);
    document.querySelectorAll("[data-aria-guide], .mobile-dock").forEach(node => mutation.observe(node, {subtree:true, childList:true, attributes:true, attributeFilter:["data-desktop-floating","data-intro","data-aria-stage"]}));
    const leadRoot = document.querySelector(".lead-brand-live");
    if (leadRoot) mutation.observe(leadRoot, {attributes:true, attributeFilter:["data-lead-form-occluded"]});
    // On the paid mobile landing the launcher can settle after its CSS
    // transition, or mount after the first cookie measurement. Re-measure
    // only its own geometry; never move the launcher or change consent.
    const paidLauncherMotion = (event: Event) => {
      if (isPaidLead && window.innerWidth < 640 && event.target instanceof Element && event.target.closest("[data-aria-guide]")) schedule();
    };
    if (isPaidLead) {
      leadRoot?.addEventListener("transitionend", paidLauncherMotion, true);
      leadRoot?.addEventListener("animationend", paidLauncherMotion, true);
    }
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, {passive:true});
    window.visualViewport?.addEventListener("resize", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      mutation.disconnect();
      leadRoot?.removeEventListener("transitionend", paidLauncherMotion, true);
      leadRoot?.removeEventListener("animationend", paidLauncherMotion, true);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
    };
  }, [open, showDetails, routePath, nonmodalNotice, chatHost, isHome, isPuppy, isPaidLead]);

  useEffect(() => {
    if (!mounted || !open || !nonmodalNotice) return;
    if (showDetails) detailsCloseRef.current?.focus({ preventScroll: true });
    else if (restoreNoticeFocus.current) {
      restoreNoticeFocus.current = false;
      settingsTriggerRef.current?.focus({ preventScroll: true });
    }
  }, [mounted, open, nonmodalNotice, showDetails, chatHost]);

  const closeDetails = useCallback(() => {
    if (!nonmodalNotice || hasSavedConsent) {
      setOpen(false);
      return;
    }
    // Returning without a choice never creates consent, including if toggles
    // were adjusted before Escape or Close.
    setExpandedService(null);
    setConsent(emptyConsent());
    restoreNoticeFocus.current = true;
    setShowDetails(false);
  }, [hasSavedConsent, nonmodalNotice]);

  // A nested Aria dialog listens for Escape at document capture. Consume
  // only Escape aimed at open cookie settings before it reaches that dialog.
  useEffect(() => {
    if (!mounted || !open || !showDetails || !nonmodalNotice) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !(event.target instanceof Node) ||
          !compactRef.current?.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      closeDetails();
    }
    window.addEventListener("keydown", handleEscape, true);
    return () => window.removeEventListener("keydown", handleEscape, true);
  }, [mounted, open, showDetails, nonmodalNotice, closeDetails]);

  if (!mounted) return null;

  const isEnglish = routePath.startsWith("/en/");

  function save(next: Pick<Consent, "functional" | "analytics" | "marketing">) {
    const stored = writeStoredConsent(next);
    if (stored) setConsent(stored);
    setHasSavedConsent(true);
    restoreNoticeFocus.current = false;
    setOpen(false);
  }

  function acceptAll() {
    save({ functional: true, analytics: true, marketing: true });
  }

  function rejectAll() {
    save({ functional: false, analytics: false, marketing: false });
  }

  function savePreferences() {
    save({
      functional: consent.functional,
      analytics: consent.analytics,
      marketing: consent.marketing,
    });
  }

  function toggleCategory(category: Exclude<Category, "necessary">, checked: boolean) {
    setConsent((current) => ({ ...current, [category]: checked }));
  }

  function handleDetailsKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!nonmodalNotice || !showDetails || event.key !== "Tab") return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
    )).filter(control => control.tabIndex >= 0 && control.getClientRects().length > 0);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  if (!open) return null;

  const compact = nonmodalNotice && !showDetails;
  const shortNotice = compact;
  const slimInitial = compact;
  const policyLink = (
    <a data-cookie-policy-link href={isEnglish ? "/en/cookies" : "/cookies"} target="_blank" rel="noreferrer"
      className="font-semibold text-coral-dark underline underline-offset-2 hover:text-forest">
      {isEnglish ? "Cookie policy" : "Pravidlá používania cookies"}
    </a>
  );
  const acceptButton = (
          <button type="button" data-cookie-action="accept" onClick={acceptAll}
            className={"min-h-11 rounded-xl bg-coral font-display text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-coral-dark hover:text-white sm:text-base " + (shortNotice || slimInitial ? "px-2 py-1.5 border border-coral-dark/30" : "col-span-2 px-5 py-3")}>
            {isEnglish ? "Accept all" : "Prijať všetky"}
          </button>
  );
  const panel = (
    <div
      // On slow mobile GPUs, avoid blurring the entire page behind the cookie modal.
      // Consent text is the measured LCP element on first visit; retain the same panel and choices.
      data-cookie-consent
      ref={compactRef}
      data-cookie-compact={compact || undefined}
      data-cookie-initial={!showDetails || undefined}
      data-cookie-before-navigation={oneRowDockPage && !hasSavedConsent || undefined}
      data-cookie-slim={slimInitial || undefined}
      data-cookie-home={compact && isHome || undefined}
      data-cookie-puppy={compact && isPuppy || undefined}
      data-cookie-paid-lead={compact && isPaidLead || undefined}
      data-cookie-chat-overlay={chatHost ? true : undefined}
      className={chatHost ? "cookie-chat-overlay" : compact ? "cookie-compact-notice fixed "+(isPaidLead?"z-[130]":"z-[100]") : "fixed inset-0 z-[100] flex items-end justify-center bg-[#26322b]/35 px-2 pb-2 pt-16 sm:items-center sm:p-6 sm:backdrop-blur-[2px]"}
      role="dialog"
      aria-modal={!compact && !chatHost}
      aria-labelledby="cookie-consent-title"
      onKeyDown={handleDetailsKeyDown}
    >
      <div data-cookie-frame className={"relative w-full " + (compact ? "max-w-[680px]" : showDetails ? "max-w-4xl" : shortNotice ? "max-w-xl" : "max-w-xl pt-7")}>
        {!showDetails && !shortNotice && (
          <img src={ariaHead} alt="Aria, psia pomocníčka" width={512} height={474}
            data-aria-cookie-head
            className="pointer-events-none absolute left-3 top-2 z-20 size-[80px] object-contain drop-shadow-[0_5px_7px_rgba(0,0,0,.2)] sm:left-4 sm:size-[94px]" />
        )}
        <div data-cookie-panel data-aria-cookie-bubble={!showDetails ? "true" : undefined}
          className={"relative w-full overflow-y-auto rounded-3xl border text-forest " + (compact ? "cookie-compact-panel lead-cookie-liquid px-3 py-2 sm:px-4 sm:py-3 " : shortNotice ? "max-h-[calc(100dvh-1rem)] px-3 py-2 sm:px-4 sm:py-3 " : "max-h-[calc(100dvh-1rem)] p-4 sm:p-6 ") +
            (!showDetails
              ? "border-white/80 bg-card/95 shadow-[0_12px_50px_rgba(38,50,43,.22)] ring-1 ring-forest/15 backdrop-blur-xl"
              : "border-forest/10 bg-card shadow-2xl")}>
        <div className={compact ? "flow-root" : "flex items-start gap-2"}>
          {compact && <button type="button" data-cookie-notice-close
            aria-label={isEnglish ? "Close cookie notice without a choice" : "Zavrieť upozornenie bez výberu"}
            onClick={() => setOpen(false)}
            className={"flex size-11 items-start justify-end rounded-lg bg-transparent pr-1 pt-1.5 text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] " + (isEnglish ? "-mr-1 -mt-1 float-right ml-1" : "absolute right-2 top-0.5")}>
            <X className="size-4" aria-hidden="true" />
          </button>}
          <div className="min-w-0 flex-1">
            <p id="cookie-consent-title" className={!showDetails
                ? shortNotice ? "flex min-h-8 items-center font-display text-[clamp(13px,3.8vw,16px)] font-bold leading-tight sm:text-lg" + (isEnglish ? "" : " pr-11") : "flex min-h-[48px] items-center whitespace-nowrap pl-[76px] font-display text-[clamp(10px,3.1vw,17px)] font-bold leading-tight sm:pl-[94px] sm:text-xl"
                : "font-display text-lg font-bold sm:text-xl"}>
              {showDetails
                ? isEnglish ? "Cookie settings" : "Nastavenia cookies"
                : isEnglish ? "We use cookies" : "Ahoj! Používame cookies 🍪"}
            </p>

            {!showDetails && (
              <p className={shortNotice || slimInitial ? "mt-1 max-w-3xl text-[12px] leading-snug font-medium text-forest/90 sm:text-sm" : "mt-0 max-w-3xl text-sm leading-relaxed sm:text-base font-medium text-forest/90"}>
                {isEnglish
                  ? <>{!shortNotice && <>My name is Aria and welcome to our website!<br /></>}Necessary cookies help the website work.<br />You decide whether to allow functional, analytics and marketing cookies.{" "}</>
                  : shortNotice
                    ? <>Nevyhnutné cookies pomáhajú webu fungovať. O funkčných, analytických a marketingových cookies {"rozhoduješ\u00a0ty."}</>
                    : <>Volám sa Aria a vítam ťa na našom webe!<br />Nevyhnutné cookies pomáhajú webu fungovať.<br />O funkčných, analytických a marketingových cookies rozhoduješ ty.{" "}</>}
                {!slimInitial && policyLink}
              </p>
            )}

            {showDetails && (
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-forest/70">
                {isEnglish
                  ? "Choose which optional cookies you allow. You can also open each service below for more details."
                  : "Vyberte si, ktoré voliteľné cookies povolíte. Nižšie si môžete rozkliknúť aj podrobnosti ku konkrétnym službám."}
              </p>
            )}
          </div>

          {(hasSavedConsent || (nonmodalNotice && showDetails)) && (
            <button
              type="button"
              ref={detailsCloseRef}
              onClick={closeDetails}
              aria-label={isEnglish ? "Close cookie settings" : "Zavrieť nastavenia cookies"}
              className={"flex shrink-0 items-center justify-center rounded-full bg-secondary text-forest transition hover:bg-coral-dark hover:text-white " + (nonmodalNotice ? "size-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" : "size-8 sm:size-9")}
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {showDetails && (
          <div className="mt-4 space-y-4">
            {nonmodalNotice && <div className="space-y-4">
              <div className="text-sm">{policyLink}</div>
              <h2 className="font-display text-base font-bold text-forest">{isEnglish ? "Customize" : "Prispôsobiť"}</h2>
            </div>}
            <div className="grid gap-3 sm:grid-cols-2">
              <CategoryToggle
                title={CATEGORY_TEXT.necessary[isEnglish ? "en" : "sk"]}
                description={isEnglish
                  ? "Required for basic website functions and remembering your choice."
                  : "Potrebné na základné fungovanie webu a uloženie vašej voľby."}
                checked
                disabled
                onChange={() => undefined}
              />
              <CategoryToggle
                title={CATEGORY_TEXT.functional[isEnglish ? "en" : "sk"]}
                description={isEnglish
                  ? "Optional functions such as the Google map."
                  : "Voliteľné funkcie, napríklad Google mapa."}
                checked={consent.functional}
                onChange={(checked) => toggleCategory("functional", checked)}
              />
              <CategoryToggle
                title={CATEGORY_TEXT.analytics[isEnglish ? "en" : "sk"]}
                description={isEnglish
                  ? "Website traffic and usage measurement."
                  : "Meranie návštevnosti a používania webu."}
                checked={consent.analytics}
                onChange={(checked) => toggleCategory("analytics", checked)}
              />
              <CategoryToggle
                title={CATEGORY_TEXT.marketing[isEnglish ? "en" : "sk"]}
                description={isEnglish
                  ? "Advertising performance and conversion measurement."
                  : "Meranie účinnosti reklám a konverzií."}
                checked={consent.marketing}
                onChange={(checked) => toggleCategory("marketing", checked)}
              />
            </div>

            <div className="border-t border-forest/10 pt-4">
              <p className="font-display text-base font-bold text-forest">
                {isEnglish ? "Which services do we use?" : "Aké služby používame?"}
              </p>
              <p className="mt-1 text-sm text-forest/60">
                {isEnglish
                  ? "Tap a service for purpose, processed data and retention information."
                  : "Kliknite na službu a zobrazí sa účel, spracúvané údaje a informácia o uchovávaní."}
              </p>

              <div className="mt-3 space-y-2">
                {SERVICES.map((service) => {
                  const active =
                    service.category === "necessary" ||
                    (service.category === "functional" && consent.functional) ||
                    (service.category === "analytics" && consent.analytics) ||
                    (service.category === "marketing" && consent.marketing);
                  const expanded = expandedService === service.name;

                  return (
                    <div key={service.name} className="rounded-2xl border border-forest/10 bg-secondary/30 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setExpandedService(expanded ? null : service.name)}
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-forest">{service.name}</p>
                          <p className="mt-0.5 text-xs text-forest/55">{service.provider}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                            active ? "bg-card text-forest" : "bg-card/60 text-forest/40"
                          }`}>
                            {CATEGORY_TEXT[service.category][isEnglish ? "en" : "sk"]}
                          </span>
                          {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                        </div>
                      </button>

                      {expanded && (
                        <div className="mt-3 space-y-2 border-t border-forest/10 pt-3 text-sm leading-relaxed text-forest/70">
                          <p>
                            <strong className="text-forest">{isEnglish ? "Purpose:" : "Účel:"}</strong>{" "}
                            {isEnglish ? service.purposeEn : service.purposeSk}
                          </p>
                          <p>
                            <strong className="text-forest">{isEnglish ? "Processed data:" : "Spracúvané údaje:"}</strong>{" "}
                            {isEnglish ? service.dataEn : service.dataSk}
                          </p>
                          <p>
                            <strong className="text-forest">{isEnglish ? "Retention:" : "Uchovávanie:"}</strong>{" "}
                            {isEnglish ? service.retentionEn : service.retentionSk}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div data-cookie-actions className={shortNotice || slimInitial ? "mt-2 grid grid-cols-2 gap-1.5 sm:gap-2" : "mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-3"}>
          {slimInitial && (
            <button type="button" ref={settingsTriggerRef} data-cookie-settings-trigger
              aria-label={isEnglish ? "Cookie settings" : "Nastavenia cookies"}
              title={isEnglish ? "Cookie settings" : "Nastavenia cookies"}
              aria-haspopup="dialog"
              onClick={() => setShowDetails(true)}
              className="flex size-11 shrink-0 items-center justify-center justify-self-start rounded-full border border-coral-dark/30 bg-secondary text-forest transition hover:bg-coral-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
              <Settings className="size-5" aria-hidden="true" />
            </button>
          )}
          {!slimInitial && acceptButton}
          <button type="button" data-cookie-action="necessary" onClick={rejectAll}
            className={"min-h-11 rounded-xl border border-coral-dark/25 bg-card px-2 font-display text-xs text-forest transition hover:bg-secondary sm:px-4 sm:text-sm " + (shortNotice || slimInitial ? "py-1.5 font-bold" : "py-3 font-semibold")}>
            {isEnglish ? "Necessary only" : "Len nevyhnutné"}
          </button>
          {slimInitial && acceptButton}
          {!slimInitial && (
            <button type="button" data-cookie-action="customize"
              onClick={() => { if (showDetails) savePreferences(); else setShowDetails(true); }}
              className={"min-h-11 rounded-xl border border-coral-dark/25 bg-secondary px-2 font-display text-xs text-forest transition hover:bg-coral-soft sm:px-4 sm:text-sm " + (shortNotice ? "col-span-2 py-1.5 font-bold" : "py-3 font-semibold")}>
              {showDetails ? isEnglish ? "Save settings" : "Uložiť nastavenia" : isEnglish ? "Customize" : "Prispôsobiť"}
            </button>
          )}
        </div>

        {showDetails && (
          <p className="mt-3 text-center text-xs text-forest/50">
            {isEnglish
              ? "You can change this choice at any time via Cookie settings in the footer."
              : "Svoju voľbu môžete kedykoľvek zmeniť cez Nastavenia cookies v pätičke."}
          </p>
        )}
        </div>
      </div>
    </div>
  );
  return chatHost ? createPortal(panel, chatHost) : panel;
}

function CategoryToggle({
  title,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-secondary/45 p-3.5">
      <div>
        <p className="font-display text-sm font-bold text-forest">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-forest/60">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
          checked ? "bg-coral-dark" : "bg-forest/60"
        } ${disabled ? "cursor-not-allowed opacity-70" : ""}`}
      >
        <span
          className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}
