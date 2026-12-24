import { ariaEventSource, ariaFormKind, createAriaChatAnalytics, isLeadAriaPath, ariaSurface, type AriaAction, type AriaEvent } from "./aria-chat-analytics";

import { hasAnalyticsConsent } from "./consent";

// Fixed creative labels only; never copy arbitrary campaign text or click IDs.
const ARIA_CREATIVE_LABELS = new Set(["aria_visual", "dogs_video", "dogs_static", "cold_video", "puppy_static", "puppy_video"]);
const ariaAnalytics = createAriaChatAnalytics();
const ENDPOINT =
  "https://tlhcqwsluyqpywymjoxn.supabase.co/functions/v1/website-landing-event";

export type CookielessInteractionName =
  | "phone_click"
  | "nav_click"
  | "explore_daycare"
  | "inquiry_cta"
  | "form_start"
  | "form_attempt"
  | "form_submit"
  | "form_error"
  | "form_field_touch"
  | "form_field_complete"
  | "form_field_invalid"
  | "form_abandon"
  | "success_conditions_click"
  | "success_pricing_click"
  | "aria_chat_event";

function safeReferrerHost() {
  if (typeof document === "undefined" || !document.referrer) return "";
  try {
    return new URL(document.referrer).hostname.slice(0, 253);
  } catch {
    return "";
  }
}

function navigationType() {
  if (typeof performance === "undefined") return "other";
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return entry?.type || "other";
}

async function sha256Hex(value: string) {
  if (!value || !globalThis.crypto?.subtle) return "";
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function normalizeUtm(value: string) {
  const plusNormalized = value.replace(/\+/g, " ");
  try {
    return decodeURIComponent(plusNormalized).replace(/\+/g, " ");
  } catch {
    return plusNormalized;
  }
}

function claimSessionGuard(key: string) {
  try {
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
    return true;
  } catch {
    return true;
  }
}

function releaseSessionGuard(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Tracking must never affect the page.
  }
}

function landingPath(url: URL, metaClickHash: string) {
  const cleanPath = `${url.pathname}${url.hash || ""}`.slice(0, 500);
  if (!metaClickHash) return cleanPath;

  const marker = `|chv2h:${metaClickHash}`;
  return `${cleanPath.slice(0, 500 - marker.length)}${marker}`;
}

function landingGuardKey(url: URL, metaClickHash: string) {
  if (metaClickHash) return `chvostikovo:landing:meta-click:${metaClickHash}`;

  const params = url.searchParams;
  const safeParts = [
    url.pathname,
    url.hash,
    params.get("utm_source") || "",
    params.get("utm_medium") || "",
    params.get("utm_campaign") || "",
    params.get("utm_content") || "",
    params.get("utm_term") || "",
    params.get("utm_id") || "",
  ];
  return `chvostikovo:landing:session:${safeParts.join("|")}`;
}

function landingConfirmedKey(guardKey: string) {
  return `${guardKey}:confirmed`;
}

function isLandingConfirmed(guardKey: string) {
  try {
    return window.sessionStorage.getItem(landingConfirmedKey(guardKey)) === "1";
  } catch {
    return false;
  }
}

async function ensureLandingRecorded(url: URL, metaClickHash: string, language: "sk" | "en") {
  const guardKey = landingGuardKey(url, metaClickHash);
  if (isLandingConfirmed(guardKey)) return;

  // Give the root landing tracker a brief chance to finish first.
  await new Promise((resolve) => window.setTimeout(resolve, 250));
  if (isLandingConfirmed(guardKey)) return;

  try {
    // If the normal landing tracker is still working, do not race it.
    if (window.sessionStorage.getItem(guardKey)) return;
    window.sessionStorage.setItem(guardKey, "1");
  } catch {
    // If storage is unavailable we can still attempt a best-effort recovery.
  }

  const params = url.searchParams;
  const payload = {
    path: landingPath(url, metaClickHash),
    language,
    utm_source: params.get("utm_source") || "",
    utm_medium: params.get("utm_medium") || "",
    utm_campaign: normalizeUtm(params.get("utm_campaign") || ""),
    utm_content: normalizeUtm(params.get("utm_content") || ""),
    utm_term: normalizeUtm(params.get("utm_term") || ""),
    utm_id: params.get("utm_id") || "",
    has_fbclid: Boolean(params.get("fbclid")),
    referrer_host: safeReferrerHost(),
    navigation_type: navigationType(),
  };

  try {
    const result = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (result.ok) {
      try {
        window.sessionStorage.setItem(landingConfirmedKey(guardKey), "1");
      } catch {
        // Confirmation is optional.
      }
    } else {
      releaseSessionGuard(guardKey);
    }
  } catch {
    releaseSessionGuard(guardKey);
  }
}

export async function trackCookielessInteraction(
  eventName: CookielessInteractionName,
  eventSource: string,
  language: "sk" | "en" = "sk",
  attemptId?: string,
  aria?: AriaEvent,
) {
  if (typeof window === "undefined") return;

  const url = new URL(window.location.href);
  // Dedicated event type, same endpoint/table. Old aggregates and dedup remain
  // untouched; detailed events do not masquerade as form or CTA conversions.
  if (eventName === "aria_chat_event") {
    const surface = ariaSurface(url.pathname);
    if (!aria || !surface || (surface === "home" && !hasAnalyticsConsent()) || eventSource !== ariaEventSource(aria.action, aria.detail, surface)) return;
    const safeTag = (value: string | null) => value && /^[a-zA-Z0-9_-]{1,80}$/.test(value) && !/\d{7,}/.test(value) ? value : "";
    const qa = url.searchParams.get("aria_qa") === "1" || /^(qa|test|demo)$/i.test(url.searchParams.get("utm_source") || "");
    const creative = url.searchParams.get("utm_content") || "";
    const attribution = hasAnalyticsConsent() && url.searchParams.get("utm_campaign") === "lead_web" && ARIA_CREATIVE_LABELS.has(creative)
      ? { utm_campaign: "lead_web", utm_content: creative } : {};
    try {
      await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
        body: JSON.stringify({ path: surface === "home" ? "/" : "/psia-skolka-kosice/", event_name: eventName, event_source: eventSource,
          language: "sk", aria, aria_edition: "guided_dec19", aria_environment: qa ? "qa" : "production",
          ...(surface === "lead" ? { ...attribution,
          utm_source: safeTag(url.searchParams.get("utm_source")), utm_medium: safeTag(url.searchParams.get("utm_medium")),
          has_fbclid: Boolean(url.searchParams.get("fbclid")), referrer_host: safeReferrerHost(), navigation_type: navigationType() } : {}) }) });
    } catch { /* best effort, no UI dependency */ }
    return;
  }
  if (isLeadAriaPath(url.pathname)) {
    const kind = ariaFormKind(eventSource);
    if (kind && (eventName === "form_start" || eventName === "form_attempt" || eventName === "form_error" || eventName === "form_submit")) {
      void trackAriaChatAction(eventName, kind, attemptId);
    }
  }
  const trackedPaths = new Set([
    "/",
    "/psia-skolka-kosice",
    "/psia-skolka-kosice/",
    "/psia-skolka-pre-steniatka",
    "/psia-skolka-pre-steniatka/",
    "/strazenie-psov-kosice",
    "/strazenie-psov-kosice/",
    "/caste-otazky",
    "/caste-otazky/",
    "/en/dog-daycare-kosice",
    "/en/dog-daycare-kosice/",
    "/en/puppy-daycare-kosice",
    "/en/puppy-daycare-kosice/",
  ]);
  // Preview chatbot events are measured in the existing interaction log under
  // /test-aria/, but preview pageviews are NOT inserted into the production
  // landing funnel. No typed questions or contact details are sent here.
  const previewChatOnly = ["/test-aria", "/test-aria/"].includes(url.pathname);
  if (previewChatOnly && (!eventSource.startsWith("aria_preview_v3_chat_") || eventName !== "explore_daycare")) return;
  if (!previewChatOnly && !trackedPaths.has(url.pathname)) return;

  const params = url.searchParams;
  const fbclid = params.get("fbclid") || "";
  const landingMetaClickHash = fbclid ? await sha256Hex(fbclid) : "";
  // Skip landing recovery on the non-indexable, isolated Aria design preview.
  if (!previewChatOnly) void ensureLandingRecorded(url, landingMetaClickHash, language).catch(() => {});

  const metaClickHash = !attemptId ? landingMetaClickHash : "";
  const source = eventSource.slice(0, 200);
  // form_start is a page-level funnel step. Ignore placement in the guard so
  // browser autofill cannot count several rendered forms as several visitors.
  const guardSource = eventName === "form_start" ? "any_form" : source;
  const guardKey = metaClickHash
    ? `chvostikovo:interaction:meta:${metaClickHash}:${eventName}:${guardSource}`
    : `chvostikovo:interaction:session:${url.pathname}:${eventName}:${guardSource}`;

  if (!attemptId && !claimSessionGuard(guardKey)) return;

  const payload = {
    path: `${url.pathname}${url.hash || ""}`.slice(0, 500),
    event_name: eventName,
    event_source: source,
    language,
    utm_source: params.get("utm_source") || "",
    utm_medium: params.get("utm_medium") || "",
    utm_campaign: normalizeUtm(params.get("utm_campaign") || ""),
    utm_content: normalizeUtm(params.get("utm_content") || ""),
    utm_term: normalizeUtm(params.get("utm_term") || ""),
    utm_id: params.get("utm_id") || "",
    has_fbclid: Boolean(fbclid),
    // Form attempts are counted individually, including retries from one ad click.
    meta_click_hash: attemptId ? null : metaClickHash || null,
    ...(attemptId ? { attempt_id: attemptId } : {}),
    referrer_host: safeReferrerHost(),
    navigation_type: navigationType(),
  };

  try {
    const result = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (!result.ok) releaseSessionGuard(guardKey);
  } catch {
    releaseSessionGuard(guardKey);
  }
}


// Consent-only, direct public form views. Separate from Aria chat and from
// ad attribution. Reuse the same event table; send only route and language.
const PUBLIC_FORM_VIEW_PATHS = new Set([
  "/", "/psia-skolka-kosice/", "/psia-skolka-pre-steniatka/",
  "/strazenie-psov-kosice/", "/caste-otazky/", "/en/dog-daycare-kosice/",
  "/en/puppy-daycare-kosice/",
]);
const formViewPageMemory = new Set<string>();
export function isVisiblePublicForm(target: HTMLElement) {
  if (typeof window === "undefined" || document.visibilityState === "hidden" ||
      !target.isConnected || target.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
  const r = target.getBoundingClientRect();
  const style = window.getComputedStyle(target);
  return Boolean(r.width && r.height && r.bottom > 0 && r.right > 0 &&
    r.top < window.innerHeight && r.left < window.innerWidth &&
    style.visibility !== "hidden" && style.display !== "none");
}
export async function trackPublicFormView(source: string, language: "sk" | "en" = "sk") {
  if (typeof window === "undefined" || !hasAnalyticsConsent() || !source ||
      /^(?:home_sk_aria_chat_|lead_landing_aria_chat_|aria_preview)/.test(source)) return;
  const url = new URL(window.location.href);
  if (url.searchParams.get("aria_qa") === "1" || /^(qa|test|demo)$/i.test(url.searchParams.get("utm_source") || "")) return;
  const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/";
  if (!PUBLIC_FORM_VIEW_PATHS.has(path) || (path.startsWith("/en/") !== (language === "en"))) return;
  const key = "chvostikovo:interaction:session:" + path + ":form_view:any_form";
  if (formViewPageMemory.has(key) || !claimSessionGuard(key)) return;
  formViewPageMemory.add(key);
  try {
    const result = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ path, language, event_name: "form_view", event_source: "public_form_view" }) });
    if (result.ok) return;
  } catch { /* optional analytics, never block a form */ }
  formViewPageMemory.delete(key);
  releaseSessionGuard(key);
}

// FAQ opens reuse the established event family, without URL fragments, query,
// identity, click IDs, labels, or a duplicate landing recovery call.
export async function trackPublicFaqOpen(surface: "home" | "lead" | "puppy", question: number | string, language: "sk" | "en") {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (url.searchParams.get("aria_qa") === "1" || /^(qa|test|demo)$/i.test(url.searchParams.get("utm_source") || "")) return;
  const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/";
  const expected = surface === "home" ? (language === "en" ? "/en/dog-daycare-kosice/" : "/")
    : surface === "lead" ? "/psia-skolka-kosice/"
    : language === "en" ? "/en/puppy-daycare-kosice/" : "/psia-skolka-pre-steniatka/";
  if (path !== expected) return;
  if (surface === "lead"
    ? language !== "sk" || !["eligibility", "supervision", "first-visit", "pricing", "taxi", "puppies", "play-rest"].includes(String(question))
    : typeof question !== "number" || !Number.isInteger(question) || question < 1 || (surface === "puppy" ? question > 6 : ![2,3,4,6,7,8,9,10,12,13,14,15,16].includes(question))) return;
  const source = surface === "puppy" ? "puppy_landing_faq_" + question : "faq_" + surface + "_" + question;
  const eventName = "explore_daycare";
  const guard = `chvostikovo:interaction:session:${path}:${eventName}:${source}`;
  if (!claimSessionGuard(guard)) return;
  try {
    const result = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, language, event_name: eventName, event_source: source }), keepalive: true });
    if (!result.ok) releaseSessionGuard(guard);
  } catch { releaseSessionGuard(guard); }
}

export function trackAriaChatAction(action: AriaAction, detail: string | null = null, attemptId?: string) {
  try {
    if (typeof window === "undefined") return;
    const surface = ariaSurface(window.location.pathname);
    if (!surface || (surface === "home" && !hasAnalyticsConsent())) return;
    const event = ariaAnalytics.record(action, detail, attemptId);
    if (event) void trackCookielessInteraction("aria_chat_event", ariaEventSource(event.action, event.detail, surface), "sk", undefined, event);
  } catch { /* optional analytics */ }
}

export function startFormAttempt(source: string, language: "sk" | "en" = "sk") {
  // Monitoring is optional: even restricted browser APIs must not block a form.
  try {
    const attemptId = globalThis.crypto.randomUUID();
    void trackCookielessInteraction("form_attempt", source, language, attemptId).catch(() => {});
    return attemptId;
  } catch {
    return undefined;
  }
}
