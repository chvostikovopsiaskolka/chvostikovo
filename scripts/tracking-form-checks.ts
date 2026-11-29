import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { buildDbPayload, inquirySchema, type InquiryInput } from "../src/lib/inquiry";
import { sanitizeTracking, safeTrackingString, TRACKING_LIMITS } from "../src/lib/tracking-sanitization";
import { submitInquiry } from "../src/lib/submit-inquiry";
import { getTrafficAttribution } from "../src/lib/traffic-source";

const dom = new Window({ url: "https://chvostikovo.sk/psia-skolka-kosice" });
Object.defineProperty(globalThis, "window", { configurable: true, writable: true, value: dom });
Object.defineProperty(globalThis, "document", { configurable: true, writable: true, value: dom.document });
const lead: InquiryInput = { typ: "informacie", consent: true, meno: "Test", telefon: "+421912345678", zaujem: "Mám záujem o pravidelné návštevy" };
const instagram = "/psia-skolka-kosice?utm_source=ig&utm_medium=social&utm_campaign=test&fbclid=" + "x".repeat(600);
const application: InquiryInput = { typ: "prihlaska", consent: true, meno: "Test", telefon: lead.telefon, pes: "Rocky", plemeno: "Labrador", vaha: "25 kg", pohlavie: "Pes", vek: "2 roky", kastrovana: "Áno", duvod: "Pravidelne – 1 až 2× týždenne", viac: "Test validácie." };
// Regression: both enquiry and full application must retain useful campaign
// identity even when Meta appends a very long fbclid parameter.
const trackedApplication = inquirySchema.parse(sanitizeTracking({
  ...application,
  source_ref: "/psia-skolka-pre-steniatka?utm_source=instagram&utm_campaign=lead_web&fbclid=" + "x".repeat(700),
  landing_page: "/psia-skolka-pre-steniatka?utm_source=instagram&utm_campaign=lead_web",
  traffic_source: "instagram",
  traffic_medium: "paid_social",
  utm_campaign: "lead_web",
  utm_content: "puppy_static",
}));
const trackedPayload = buildDbPayload(trackedApplication);
assert.equal(trackedPayload.utm_campaign, "lead_web");
assert.equal(trackedPayload.utm_content, "puppy_static");
assert.equal(trackedPayload.traffic_source, "instagram");
assert.equal(trackedPayload.traffic_medium, "paid_social");
const originalFetch = globalThis.fetch;
let payload: any;
globalThis.fetch = (async (_url: any, options: any) => {
  payload = JSON.parse(options.body);
  return new Response(JSON.stringify({ ok: true }), { status: 201 });
}) as typeof fetch;
try {
  for (const input of [
    { ...lead, source_ref: "/psia-skolka-kosice?utm_source=ig" },
    { ...lead, source_ref: "/" + "x".repeat(1000) },
    { ...lead, source_ref: instagram },
    { ...lead, landing_page: instagram + "x".repeat(1000) },
    { ...lead, telefon: "+421 912 345 678" },
    { ...application, source_ref: instagram, landing_page: instagram },
  ]) {
    await submitInquiry(input);
    assert.equal(payload.phone, lead.telefon);
    assert(!payload.source_ref.includes("fbclid"));
    assert(payload.source_ref.length <= 300);
  }
  const { CONSENT_STORAGE_KEY, CONSENT_VERSION } = await import("../src/lib/consent");
  dom.happyDOM.setURL("https://chvostikovo.sk" + instagram);
  dom.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ version: CONSENT_VERSION, savedAt: new Date().toISOString(), necessary: true, marketing: true, analytics: false, functional: false }));
  await submitInquiry({ ...lead, source_ref: instagram });
  assert(payload.meta_fbc.endsWith("." + "x".repeat(600)), "Original fbclid must remain available to CAPI");
  assert(!payload.source_ref.includes("fbclid"));
  // Isolated LEAD chat conversion: the browser and server transport must
  // share one event ID; denial and FAQ questions must never emit a Meta Lead.
  const metaCalls: unknown[][] = [];
  (dom as any).fbq = (...args: unknown[]) => metaCalls.push(args);
  const { trackMetaFormConversion, trackAriaQuestionSubmit } = await import("../src/lib/analytics");
  dom.happyDOM.setURL("https://chvostikovo.sk/psia-skolka-kosice/");
  const accepted = await submitInquiry({ ...lead, cta_source: "lead_landing_aria_chat_interest" });
  assert.equal(payload.marketing_consent, true);
  assert.equal(payload.meta_event_id, accepted.metaEventId);
  trackMetaFormConversion("informacie", "lead_landing_aria_chat_interest", accepted.metaEventId);
  assert.equal(metaCalls.length, 1);
  assert.deepEqual(metaCalls[0]?.slice(0, 2), ["track", "Lead"]);
  assert.deepEqual(metaCalls[0]?.[3], { eventID: payload.meta_event_id });
  trackAriaQuestionSubmit("lead_landing_aria_chat_other");
  assert.equal(metaCalls.length, 1, "A chat question is not a Meta conversion");
  dom.localStorage.clear();
  const denied = await submitInquiry({ ...lead, cta_source: "lead_landing_aria_chat_interest" });
  assert.equal(payload.marketing_consent, false);
  assert.equal(payload.meta_fbp, "");
  assert.equal(payload.meta_fbc, "");
  trackMetaFormConversion("informacie", "lead_landing_aria_chat_interest", denied.metaEventId);
  assert.equal(metaCalls.length, 1, "Denied marketing consent must suppress Meta Lead");
  globalThis.fetch = (async () => new Response('{"ok":false}', { status: 500 })) as typeof fetch;
  await assert.rejects(() => submitInquiry({ ...lead, cta_source: "lead_landing_aria_chat_interest" }));
  assert.equal(metaCalls.length, 1, "A failed form must not emit a conversion");
  globalThis.fetch = (async (_url: any, options: any) => {
    payload = JSON.parse(options.body);
    return new Response(JSON.stringify({ ok: true }), { status: 201 });
  }) as typeof fetch;
  // Aria creative attribution: the existing chat transport only sends fixed labels with analytics consent.
  const { trackCookielessInteraction } = await import("../src/lib/cookieless-interactions");
  const aria = { chat_id: "11111111-1111-4111-8111-111111111111", visit_id: "22222222-2222-4222-8222-222222222222", sequence: 1, action: "open" as const, detail: null, form_attempt_id: null };
  for (const [creative, analytics, expected] of [["aria_visual", true, "aria_visual"], ["dogs_static", true, "dogs_static"], ["dogs_video", true, "dogs_video"], ["private@example.invalid", true, undefined], ["aria_visual", false, undefined]] as const) {
    dom.happyDOM.setURL("https://chvostikovo.sk/psia-skolka-kosice/?aria=open&utm_source=fb&utm_medium=paid_social&utm_campaign=lead_web&utm_content="+encodeURIComponent(creative)+"&fbclid=fixture");
    dom.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ version: CONSENT_VERSION, savedAt: new Date().toISOString(), necessary: true, marketing: false, analytics, functional: false }));
    await trackCookielessInteraction("aria_chat_event", "lead_landing_aria_chat_open", "sk", undefined, aria);
    assert.equal(payload.utm_content, expected);
    assert.equal(payload.utm_campaign, expected ? "lead_web" : undefined);
    assert.equal(payload.meta_click_hash, undefined);
    assert.equal(payload.utm_id, undefined);
  }
  dom.localStorage.clear();
  const broken = Object.fromEntries(Object.keys(TRACKING_LIMITS).map((key) => [key, { unexpected: true }]));
  await submitInquiry({ ...lead, ...broken } as InquiryInput);
  const huge = Object.fromEntries(Object.keys(TRACKING_LIMITS).map((key) => [key, "x".repeat(5000)]));
  assert(inquirySchema.safeParse(sanitizeTracking({ ...lead, ...huge })).success);
  assert.equal(safeTrackingString(null, 300), "");
  await assert.rejects(() => submitInquiry({ ...lead, telefon: "bad" }));
  await assert.rejects(() => submitInquiry({ ...lead, meno: "" }), (error: any) => {
    assert.deepEqual(error.issues, [{ field: "meno", code: "too_small" }]);
    return error.stage === "zod_validation";
  });
  assert(!inquirySchema.safeParse(sanitizeTracking({ ...application, consent: false })).success);
  for (const stored of ["{invalid", "null", "[]", JSON.stringify({ landing_page: instagram, source: {}, campaign: "x".repeat(5000) })]) {
    dom.sessionStorage.setItem("chvostikovo_traffic_attribution", stored);
    const attribution = getTrafficAttribution();
    assert(!attribution.landing_page.includes("fbclid"));
    assert(attribution.landing_page.length <= 500);
    assert(attribution.campaign.length <= 300);
  }
  // A fresh paid-ads click must replace an old direct visit's session tag.
  dom.happyDOM.setURL("https://chvostikovo.sk/");
  dom.sessionStorage.setItem("chvostikovo_traffic_attribution", JSON.stringify({
    landing_page: "/", source: "direct", medium: "none", campaign: "", content: "", term: "", referrer: "",
  }));
  dom.happyDOM.setURL("https://chvostikovo.sk/psia-skolka-pre-steniatka?utm_source=instagram&utm_medium=paid_social&utm_campaign=lead_web&utm_content=puppy_static");
  const refreshed = getTrafficAttribution();
  assert.equal(refreshed.campaign, "lead_web");
  assert.equal(refreshed.content, "puppy_static");
  assert.equal(refreshed.medium, "paid_social");
  dom.happyDOM.setURL("https://chvostikovo.sk" + instagram);
  Object.defineProperty(dom, "sessionStorage", { configurable: true, get() { throw new Error("blocked storage"); } });
  const attribution = getTrafficAttribution();
  assert.equal(attribution.source, "ig");
  assert.equal(attribution.medium, "social");
  assert.equal(attribution.campaign, "test");
  assert(!attribution.landing_page.includes("fbclid"));
  await submitInquiry({ ...lead, landing_page: attribution.landing_page });
  console.log("Attribution regression A–H passed; corrupt/blocked storage, oversized and wrong-type metadata, strict consent and private diagnostics passed.");
} finally {
  globalThis.fetch = originalFetch;
  await dom.happyDOM.abort();
}
