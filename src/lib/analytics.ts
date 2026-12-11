import { hasAnalyticsConsent, hasMarketingConsent } from "./consent";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

type EventParams = Record<string, string | number | boolean>;

function pagePath() {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}` || "/";
}

function pushAnalyticsEvent(eventName: string, params: EventParams) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;

  window.gtag?.("event", eventName, params);

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: eventName,
      ...params,
    });
  }
}

export function trackVisitFormEvent(event: "form_view" | "form_step1_complete" | "form_submit" | "form_phone_edit" | "call_click",
  source: "inline" | "nav_modal", placement: string): boolean {
  if (typeof window === "undefined" || !hasAnalyticsConsent() || /^(?:\/test-aria)(?:\/|$)/.test(window.location.pathname)
      || new URL(window.location.href).searchParams.get("utm_source") === "qa") return false;
  pushAnalyticsEvent(event, { source, cta_source: placement });
  return true;
}

export function trackLeadFormProgress(event: "lead_form_continue" | "lead_phone_corrected", source: string) {
  pushAnalyticsEvent(event, { cta_source: source, page_path: pagePath() });
}

function trackMetaStandard(eventName: string, params: EventParams, eventId?: string) {
  if (typeof window === "undefined" || !hasMarketingConsent()) return;

  const send = (attempt = 0) => {
    const fbq = (window as unknown as Record<string, unknown>)["fbq"] as
      ((...args: unknown[]) => void) | undefined;

    if (!fbq) {
      // Form submissions can finish before the Pixel bootstrap has completed,
      // especially in Safari. Retry briefly instead of silently dropping the
      // browser-side event; the server CAPI event is still sent independently.
      if (attempt < 20) {
        window.setTimeout(() => send(attempt + 1), 100);
      }
      return;
    }

    if (eventId) {
      fbq("track", eventName, params, { eventID: eventId });
      return;
    }

    fbq("track", eventName, params);
  };

  send();
}

function trackMetaCustom(eventName: string, params: EventParams) {
  if (typeof window === "undefined" || !hasMarketingConsent()) return;
  const fbq = (window as unknown as Record<string, unknown>)["fbq"] as
    ((...args: unknown[]) => void) | undefined;
  fbq?.("trackCustom", eventName, params);
}

export function trackMarketingInteraction(
  kind: "inquiry_cta" | "phone_click" | "view_pricing" | "hero_learn_more" | "explore_daycare" | "view_care",
  source: string,
  label?: string,
) {
  const params = {
    source,
    page_path: pagePath(),
  };
  const gaParams = {
    cta_source: source,
    ...(label ? { cta_label: label } : {}),
    page_path: pagePath(),
  };

  if (kind === "phone_click") {
    trackMetaStandard("Contact", {
      ...params,
      content_name: "phone_click",
    });
    pushAnalyticsEvent("phone_click", gaParams);
    return;
  }

  if (kind === "inquiry_cta") {
    trackMetaCustom("InquiryCTA", {
      ...params,
      content_name: "informacie",
    });
    pushAnalyticsEvent("inquiry_cta_click", gaParams);
    return;
  }

  if (kind === "hero_learn_more") {
    trackMetaCustom("HeroLearnMore", {
      ...params,
      content_name: "daycare_info",
    });
    pushAnalyticsEvent("hero_learn_more", gaParams);
    return;
  }

  if (kind === "explore_daycare") {
    trackMetaCustom("ExploreDaycare", {
      ...params,
      content_name: "daycare_spaces",
    });
    pushAnalyticsEvent("explore_daycare", gaParams);
    return;
  }

  if (kind === "view_care") {
    trackMetaCustom("ViewCare", {
      ...params,
      content_name: "starostlivost",
    });
    pushAnalyticsEvent("view_care", gaParams);
    return;
  }

  trackMetaCustom("ViewPricing", {
    ...params,
    content_name: "cennik",
  });
  pushAnalyticsEvent("view_pricing", gaParams);
}

export function trackMetaFormConversion(
  formType: "informacie" | "prihlaska",
  source?: string,
  eventId?: string,
) {
  if (typeof window !== "undefined" && (new URL(window.location.href).searchParams.get("utm_source") === "qa" || /^\/test-aria\/?$/.test(window.location.pathname))) return;
  const params = {
    content_name: formType,
    page_path: pagePath(),
    ...(source ? { source } : {}),
  };

  if (formType === "informacie") {
    trackMetaStandard("Lead", params, eventId);
    return;
  }

  trackMetaStandard("CompleteRegistration", params, eventId);
}

/** A submitted free-text question is a contact, not an ad Lead or GA4 generate_lead. */
export function trackAriaQuestionSubmit(source: string) {
  if (typeof window === "undefined") return;
  if (new URL(window.location.href).searchParams.get("utm_source") === "qa") return;
  pushAnalyticsEvent("aria_question_submit", {
    cta_source: source,
    page_path: pagePath(),
  });
}

/** Contact-only event; not a GA4 generate_lead or a Meta conversion. */
export function trackFaqContactSubmit(source: string) {
  if (typeof window === "undefined" || new URL(window.location.href).searchParams.get("utm_source") === "qa") return;
  pushAnalyticsEvent("faq_contact_submit", { cta_source: source, page_path: pagePath() });
}

export function trackFormSubmit(params: {
  formType: "informacie" | "prihlaska";
  sourceRef: string;
  trafficSource?: string;
  trafficMedium?: string;
  landingPage?: string;
  ctaSource?: string;
}) {
  if (typeof window === "undefined") return;

  if (new URL(window.location.href).searchParams.get("utm_source") === "qa" || /^\/test-aria\/?$/.test(window.location.pathname)) return;

  const eventParams = {
    form_type: params.formType,
    source_ref: params.sourceRef,
    traffic_source: params.trafficSource || "unknown",
    traffic_medium: params.trafficMedium || "unknown",
    landing_page: params.landingPage || "",
    cta_source: params.ctaSource || "",
  };

  if (params.formType === "informacie") {
    pushAnalyticsEvent("generate_lead", eventParams);
    return;
  }

  pushAnalyticsEvent("application_submit", eventParams);
}
