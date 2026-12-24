import { runInNewContext } from "node:vm";
import { transpileModule, ScriptTarget, ModuleKind } from "typescript";
import { readFileSync } from "node:fs";
import { shortSchema, longSchema, inquirySchema, buildDbPayload } from "../src/lib/inquiry";
import { standInquirySchema, targetInquirySchema } from "../src/lib/product-inquiry";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}


import { createAriaChatAnalytics, ariaEventSource, ariaFormKind, ARIA_IDLE_MS } from "../src/lib/aria-chat-analytics";
{
  let now = 1000;
  let serial = 0;
  const id = () => "11111111-1111-4111-8111-" + String(++serial).padStart(12,"0");
  const a = createAriaChatAnalytics(() => now, id);
  const opened = a.record("open")!;
  assert(a.record("question_offer","eligibility")?.detail === "eligibility", "New FAQ offer recorded");
  assert(!a.record("question_offer","eligibility"), "Offer once per conversation");
  assert(a.record("question_offer","taxi")?.detail === "taxi", "Taxi offer accepted");
  assert(!a.record("question_offer","unknown"), "Unknown offer rejected");
  const q1 = a.record("question","pricing")!;
  const q2 = a.record("question","pricing")!;
  const q3 = a.record("question","requirements")!;
  const interest = a.record("interest_open")!;
  const attempt = id();
  a.record("form_open","interest");
  a.record("form_start","interest");
  a.record("form_attempt","interest",attempt);
  const failed = a.record("form_error","interest",attempt)!;
  const retry = id();
  a.record("form_attempt","interest",retry);
  a.record("close");
  now += 100;
  const reopened = a.record("open")!;
  assert(reopened.action === "reopen" && reopened.chat_id === opened.chat_id, "Aria reopens within 30 minutes retain chat ID");
  assert(q1.sequence < q2.sequence && q2.sequence < q3.sequence && q3.sequence < interest.sequence && failed.sequence < reopened.sequence, "All clicks retain order, including repeated FAQ");
  assert(ariaEventSource(q1.action,q1.detail) === ariaEventSource(q2.action,q2.detail), "Same FAQ uses stable source, sequence handles distinct click");
  assert(!a.record("question","contact@example.com"), "Aria never records unknown/free-text question IDs");
  assert(ariaFormKind("lead_landing_aria_chat_interest:backend_http:500") === "interest" && !ariaFormKind("hero_desktop_inline"), "Only explicit Aria forms get conversation attribution");
  a.record("close");
  now += ARIA_IDLE_MS + 1;
  const later = a.record("open")!;
  assert(later.chat_id !== opened.chat_id && later.visit_id === opened.visit_id && later.sequence === 1, "Expired chat gets fresh ID, visit is in-memory");
  assert(!a.record("form_submit","interest",retry), "Expired attempt must not attach to a new conversation");
  assert(a.record("question_offer","eligibility")?.chat_id === later.chat_id, "New conversation gets new offer");
  const automatic = a.record("auto_question","pricing")!;
  assert(automatic.action === "auto_question", "Automatic answer distinct from manual click");
  const laterAttempt = id();
  a.record("form_attempt","other",laterAttempt);
  a.record("close");
  const submitted = a.record("form_submit","other",laterAttempt)!;
  assert(submitted.chat_id === later.chat_id && submitted.form_attempt_id === laterAttempt, "Confirmed contact outcome retained after close, no contact text");
  assert(!a.record("form_submit","other",laterAttempt), "Same outcome not emitted twice");
}

const phone = "+421915349028";

shortSchema.parse({
  typ: "informacie",
  consent: true,
  meno: "Test",
  telefon: phone,
  zaujem: "Mám záujem o pravidelné návštevy",
});

shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  email: "test@example.com", zaujem: "Mám záujem o pravidelné návštevy",
});
assert(!shortSchema.safeParse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  email: "nesprávny-adresát", zaujem: "Mám záujem o pravidelné návštevy",
}).success, "Invalid optional email should be rejected.");

const ariaVisit = shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Mám záujem využívať škôlku pravidelne", plemeno: "Írsky vlkodav",
});
const ariaPayload = buildDbPayload(ariaVisit);
assert(ariaPayload.form_type === "lead" && ariaPayload.interest_reason === ariaVisit.zaujem,
  "Preview breed must not change the backend-allowlisted lead interest.");
assert(ariaPayload.raw_payload["Plemeno psíka"] === "Írsky vlkodav" && ariaPayload.dog_breed === "Írsky vlkodav",
  "Optional breed must survive the existing lead's raw payload.");
const ariaInfoPayload = buildDbPayload(shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Chcem sa informovať o škôlke",
}));
assert(!("dog_breed" in ariaInfoPayload) && !("Plemeno psíka" in ariaInfoPayload.raw_payload),
  "An empty information-only enquiry must not fabricate dog breed.");
const ariaInfoWithBreed = buildDbPayload(shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Chcem sa informovať o škôlke", plemeno: "Írsky vlkodav",
}));
assert(ariaInfoWithBreed.interest_reason === "Chcem sa informovať o škôlke" &&
  ariaInfoWithBreed.dog_breed === "Írsky vlkodav" &&
  ariaInfoWithBreed.raw_payload["Plemeno psíka"] === "Írsky vlkodav",
  "Information-only enquiry must persist an optionally provided breed using the current lead contract.");
assert(!shortSchema.safeParse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Mám záujem využívať škôlku občasne", plemeno: "x".repeat(201),
}).success, "Preview breed must respect the 200-character limit.");

// APP-01: a free Aria question is an ordinary consented information lead,
// never a second chat backend nor an unvalidated ad attribution string.
const ariaQuestion = buildDbPayload(shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  email: "test@example.com", zaujem: "Chcem sa informovať o škôlke",
  otazka: "Je škôlka vhodná pre bojazlivejšieho psíka?",
}));
assert(ariaQuestion.interest_reason === "Chcem sa informovať o škôlke" &&
  ariaQuestion.raw_payload["Otázka návštevníka"] === "Je škôlka vhodná pre bojazlivejšieho psíka?",
  "A free-form question must be retained in existing lead raw_payload.");
assert(!shortSchema.safeParse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Chcem sa informovať o škôlke", otazka: "x".repeat(601),
}).success, "An oversized Aria question must never bypass validation.");
assert(!shortSchema.safeParse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Chcem sa informovať o škôlke", otazka: "x",
}).success, "An empty or too-short question must not create a lead.");
const ariaBackend = readFileSync(new URL("../supabase/functions/web-form-submit/index.ts", import.meta.url), "utf8");
assert(ariaBackend.includes("invalid_aria_question") &&
  ariaBackend.includes("Otázka návštevníka") &&
  ariaBackend.includes("lines.push(`Otázka návštevníka: ${question}`)"),
  "Aria question must be validated on the server and delivered in operator email.");

// A plain question remains a contact, NOT a paid marketing conversion,
// even if the visitor granted GA4/Meta measurement consent.
const ariaFormsSource = readFileSync(new URL("../src/components/site/Forms.tsx", import.meta.url), "utf8");
const ariaAnalyticsSource = readFileSync(new URL("../src/lib/analytics.ts", import.meta.url), "utf8");
assert(ariaAnalyticsSource.includes('pushAnalyticsEvent("aria_question_submit"') &&
  ariaAnalyticsSource.includes('pushAnalyticsEvent("generate_lead"'),
  "Custom Aria contact event and primary GA4 interest event must both exist.");
assert(ariaFormsSource.includes('trackAriaQuestionSubmit(trackingSource') &&
  ariaFormsSource.includes('if (showQuestionField)') &&
  ariaFormsSource.includes('trackMetaFormConversion("informacie"'),
  "An Aria question must not be counted as the normal Meta/GA4 Lead.");
assert(ariaBackend.includes("lead_landing_aria_chat_other") &&
  ariaBackend.includes("if (ARIA_QUESTION_SOURCES.has(text(input.cta_source, 100)) ||") &&
  ariaBackend.includes("text(input.source_ref, 500) === '/test-aria/'"),
  "Aria questions must not trigger backend Meta CAPI Lead, even with marketing consent.");



// Homepage contact: explicit source, mandatory email and question, no dog details or paid conversion.
const faqContactInput = { typ: "informacie" as const, consent: true as const, meno: "Test", telefon: phone, email: "test@example.com", zaujem: "Chcem sa informovať o škôlke", otazka: "Aký je priebeh dňa?", cta_source: "home_faq_contact" };
const faqContact = buildDbPayload(inquirySchema.parse(faqContactInput));
assert(faqContact.cta_source === "home_faq_contact" && faqContact.raw_payload["Otázka návštevníka"] === faqContactInput.otazka && !("dog_breed" in faqContact), "FAQ contact must retain the question and source without dog details.");
for (const patch of [{ email: undefined }, { otazka: undefined }, { meno: " " }, { consent: false }]) assert(!inquirySchema.safeParse({ ...faqContactInput, ...patch }).success, "FAQ contact requires the question, identity and consent.");
const faqFormBlock = ariaFormsSource.slice(ariaFormsSource.indexOf("export function HomeFaqContactForm"), ariaFormsSource.indexOf("/** Inline binary choices"));
assert(faqFormBlock.includes("await submitInquiry(") && faqFormBlock.includes("trackFaqContactSubmit(source)") && !faqFormBlock.includes("trackMetaFormConversion") && !faqFormBlock.includes("trackFormSubmit") && !faqFormBlock.includes('trackVisitFormEvent("form_submit"') && faqFormBlock.includes('trackAriaChatAction("form_submit", "other", attemptId)'), "FAQ contact may record dedicated Aria success but must never emit the ordinary form/advertising conversion.");
assert(ariaAnalyticsSource.includes('pushAnalyticsEvent("faq_contact_submit"') && ariaBackend.includes("'home_faq_contact',"), "FAQ contact source must be isolated on both analytics and server.");
assert(readFileSync(new URL("../src/lib/submit-inquiry.ts", import.meta.url), "utf8").includes("data.cta_source !== HOME_FAQ_CONTACT_SOURCE"), "Do not attach Meta consent/identifiers to FAQ contact transport.");

// The approved puppy wizard asks only age and vaccinations; dog breed is
// collected by the existing shared lead contact (no second dog details step).
const checkerSource = readFileSync(new URL("../src/components/site/AriaPuppyChecker.tsx", import.meta.url), "utf8");
assert(checkerSource.includes('onInterest(snapshot())') &&
  checkerSource.includes('type Step = "age" | "vaccines"') &&
  !checkerSource.includes('data-aria-puppy-step="dog"') &&
  !checkerSource.includes('Plemeno (voliteľné)'),
  "Puppy wizard must pass age and vaccination answers directly to shared contact without duplicate breed collection");
const puppyLandingSource = readFileSync(new URL("../src/routes/psia-skolka-pre-steniatka.tsx", import.meta.url), "utf8");
assert(!puppyLandingSource.includes("<AriaLeadAssistant") && !puppyLandingSource.includes("<HomeAria") &&
  puppyLandingSource.includes("<AriaPuppyChecker") &&
  puppyLandingSource.includes("setPuppyCheck(details)") &&
  puppyLandingSource.includes("puppy_landing_checker_eligible"),
  "Puppy landing must retain the tracked checker-to-contact handoff without a floating chat");

// Replacing the old mobile dock must not remove its distinct funnel metrics.
const ariaDockTracking = readFileSync(new URL("../src/components/site/AriaLeadAssistant.tsx", import.meta.url), "utf8");
const ariaLandingTracking = readFileSync(new URL("../src/routes/test-aria.tsx", import.meta.url), "utf8");
for (const marker of [
  'trackCookielessInteraction("nav_click", trackingPrefix + "_" + action',
  'trackMarketingInteraction("view_pricing", trackingPrefix + "_pricing")',
  'trackingPrefix + "_first_visit_pricing_details"',
  '"faq_first_visit"',
  'trackCookielessInteraction("explore_daycare", trackingPrefix + "_" + topic)',
]) assert(ariaDockTracking.includes(marker), "Aria navigation/FAQ metrics missing: " + marker);
assert(puppyLandingSource.includes('trackMarketingInteraction("inquiry_cta", source)') &&
  puppyLandingSource.includes('trackCookielessInteraction("inquiry_cta", source, language)') &&
  /if \(event\.currentTarget\.open\) \{\s+void trackPublicFaqOpen\("puppy", item\.trackingId, language\);\s+\}/.test(puppyLandingSource) &&
  !puppyLandingSource.includes('trackCookielessInteraction("explore_daycare", "puppy_landing_faq_') &&
  puppyLandingSource.includes('trackingSource="puppy_landing_bottom"') &&
  puppyLandingSource.includes('{id:"puppy-first-visit",label:t("Návšteva","Visit")}'),
  "Puppy keeps localized CTA/modal and FAQ tracking plus the sole original direct lead source");
assert(ariaLandingTracking.includes('"lead_landing_first_visit_details"') &&
  ariaLandingTracking.includes('"lead_landing_first_visit_steps"'),
  "Campaign first-visit explanation and three-step shortcut must remain tracked");
const guidedLeadTracking = readFileSync(new URL("../src/components/site/LeadStepForm.tsx", import.meta.url), "utf8");
const ariaChatMobile = readFileSync(new URL("../src/components/site/AriaGuidedChat.tsx", import.meta.url), "utf8");
assert(ariaChatMobile.includes('const visibleQuestions = unanswered.slice(0, 4)') &&
  !ariaChatMobile.includes('data-aria-chat-followup-prompt') &&
  ariaChatMobile.includes('compact chatReceipt') &&
  guidedLeadTracking.includes('!compact&&<div data-lead-success-links') &&
  ariaChatMobile.indexOf('data-aria-chat-other-cta') < ariaChatMobile.indexOf('data-aria-chat-interest-cta') &&
  ariaChatMobile.includes('data-aria-chat-inline') &&
  ariaChatMobile.includes('data-aria-chat-message-id') &&
  ariaChatMobile.includes('chatCompact') &&
  ariaChatMobile.includes('data-lead-form-shell') &&
  ariaChatMobile.includes('HomeFaqContactForm source=') &&
  ariaChatMobile.includes('Máš inú otázku?') &&
  ariaChatMobile.includes('dockless = false') &&
  !ariaChatMobile.includes('data-aria-chat-show-questions') &&
  !ariaChatMobile.includes('data-aria-chat-form-scroll'),
  "APP-01: four always-visible choices, inline forms, puppy and mobile typewriter layout must be preserved.");

// Approved 4 + 4 content stays confined to the TEST Aria chatbot. The
// question IDs are also stable analytics event suffixes.
const approvedQuestions = {
  pricing: "Koľko stojí deň v škôlke?",
  requirements: "Čo musí môj psík spĺňať?",
  caretakers: "Kto sa postará o môjho psíka?",
  puppy: "Kedy môže moje šteniatko začať chodiť do škôlky?",
  eligibility: "Je škôlka vhodná pre môjho psíka?",
  first_visit: "Ako prebieha prvá návšteva?",
  reservation: "Treba si miesto rezervovať vopred?",
  location: "Kde sa škôlka nachádza?",
  space: "Kde bude môj psík tráviť deň?",
  taxi: "Viete môjho psíka vyzdvihnúť aj odviezť domov?",
} as const;
const locationContent = readFileSync(new URL("../src/content/site.ts", import.meta.url), "utf8");
const sharedAriaLabels = readFileSync(new URL("../src/content/aria-question-labels.ts", import.meta.url), "utf8");
const ariaLauncher = readFileSync(new URL("../src/components/site/AriaLeadAssistant.tsx", import.meta.url), "utf8");
const catalogTokens = Object.keys(approvedQuestions).map(id => 'title: ' + (id === 'location' ? 'DAYCARE_LOCATION_QUESTION' : 'ARIA_QUESTION_LABELS.' + id) + ',');
assert(locationContent.includes('export const DAYCARE_LOCATION_QUESTION = "Kde sa škôlka nachádza?"') &&
  ariaChatMobile.includes('answer: "Haf! 🐾 " + DAYCARE_LOCATION_ANSWER + " 🧡"') &&
  Object.entries(approvedQuestions).every(([id, title]) =>
    ariaChatMobile.includes('id: "' + id + '"') && (id === 'location' || sharedAriaLabels.includes(id + ': "' + title + '",'))) &&
  catalogTokens.every((token, index) => ariaChatMobile.includes(token) && (index === 0 || ariaChatMobile.indexOf(catalogTokens[index - 1]!) < ariaChatMobile.indexOf(token))) &&
  ariaLauncher.includes('ARIA_QUESTION_LABELS.pricing') &&
  ariaChatMobile.includes('id: "reservation"') &&
  ariaChatMobile.includes("**do nedele 20:00**") &&
  ariaChatMobile.includes("**vieme sa dohodnúť aj individuálne**") &&
  !ariaChatMobile.includes("deň vopred do 19:00") &&
  ariaChatMobile.includes('if (question.id === "puppy") track("puppy_check_open")') &&
  ariaChatMobile.includes('track((origin === "manual" ? "question_" : "auto_question_") + question.id)') &&
  ariaChatMobile.includes('trackAriaChatAction(origin === "manual" ? "question" : "auto_question", question.id)') &&
  ariaChatMobile.includes('unanswered.slice(0, 4)'),
  "APP-01 TEST Aria must preserve ordered FAQ catalogue, refreshed choices and analytics.");

const puppyChatSource = readFileSync(new URL("../src/components/site/AriaPuppyChecker.tsx", import.meta.url), "utf8");
assert(puppyChatSource.includes('if (chatCompact) return (') &&
  puppyChatSource.includes('data-aria-puppy-step="single"') &&
  puppyChatSource.includes('Zistite, či vaše šteniatko spĺňa podmienky prijatia') &&
  puppyChatSource.includes('onInterest(snapshot())'),
  "APP-01 chat-only puppy checker must reuse existing age and vaccine snapshot.");
const sharedFaqForm = readFileSync(new URL("../src/components/site/Forms.tsx", import.meta.url), "utf8");
assert(sharedFaqForm.includes('source = HOME_FAQ_CONTACT_SOURCE') &&
  sharedFaqForm.includes('data-aria-contact-wizard') &&
  sharedFaqForm.includes('trackAriaQuestionSubmit(source)'),
  "APP-01 Aria contact must reuse homepage question-first form with own analytics.");

const successBoundary = guidedLeadTracking.indexOf("const result=await submitInquiry(");
const conversionBoundaries = [
  guidedLeadTracking.indexOf('trackVisitFormEvent("form_submit"'),
  guidedLeadTracking.indexOf('trackFormSubmit({'),
  guidedLeadTracking.indexOf('trackMetaFormConversion("informacie"'),
];
assert(successBoundary > 0 && conversionBoundaries.every(position => position > successBoundary),
  "Cookieless/GA4/Meta lead conversion must happen only after the backend acknowledges success");
assert(guidedLeadTracking.includes('cta_source: trackingSource') &&
  guidedLeadTracking.includes('trackCookielessInteraction("form_error"'),
  "Lead receipt must preserve CTA attribution and record failures separately from success");

// Aria puppy checker: transfer the *answers* into the existing allowlisted
// lead raw_payload, never into the validated interest_reason or ad events.
const puppyAnswers = {
  age_months: 7, dog_name: "Mia", dog_breed: "Doga", dog_weight_kg: 18.5,
  vaccines: { rabies: "yes", dhppi: "no", kennel: "unknown" },
};
const puppyLead = shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Mám záujem o škôlku pre šteniatko", puppy_check: puppyAnswers,
});
const puppyPayload = buildDbPayload(puppyLead);
const revisedPuppy = buildDbPayload(shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Mám záujem o škôlku pre šteniatko", plemeno: "Írsky vlkodav",
  puppy_check: { ...puppyAnswers, dog_breed: "Írsky vlkodav" },
}));
assert(revisedPuppy.dog_breed === "Írsky vlkodav" &&
  revisedPuppy.raw_payload["Plemeno psíka"] === "Írsky vlkodav" &&
  revisedPuppy.raw_payload["Šteniatko – plemeno"] === "Írsky vlkodav",
  "An edited puppy breed must be identical in the contact lead and attached puppy-check summary.");
assert(puppyPayload.form_type === "lead" && puppyPayload.interest_reason === "Mám záujem o škôlku pre šteniatko",
  "Puppy checker must preserve the Edge allowlist interest.");
for (const [key, value] of [
  ["Šteniatko – vek", "7 mesiacov"], ["Šteniatko – meno", "Mia"],
  ["Šteniatko – plemeno", "Doga"], ["Šteniatko – váha", "18.5 kg"],
  ["Šteniatko – besnota", "Áno"], ["Šteniatko – DHPPi+L", "Nie"],
  ["Šteniatko – kotercový kašeľ", "Neviem"],
  ["Šteniatko – výsledok orientačnej kontroly", "Potrebné individuálne posúdenie"],
] as const) assert(puppyPayload.raw_payload[key] === value, "Puppy payload dropped field: " + key);
const eligiblePuppy = buildDbPayload(shortSchema.parse({
  typ: "informacie", consent: true, meno: "Test", telefon: phone,
  zaujem: "Mám záujem o škôlku pre šteniatko",
  puppy_check: { age_months: 5, vaccines: { rabies: "yes", dhppi: "yes", kennel: "yes" } },
}));
assert(eligiblePuppy.raw_payload["Šteniatko – výsledok orientačnej kontroly"] === "Predbežne splnené",
  "Fully vaccinated puppy must still get an orientational, never final, result.");
assert(!("Šteniatko – vek" in ariaPayload.raw_payload),
  "Normal regular lead must not invent puppy assessment data.");
assert(!shortSchema.safeParse({ ...puppyLead, puppy_check: { ...puppyAnswers, age_months: 30 } }).success,
  "Puppy age must be within the actual checker range.");
assert(!shortSchema.safeParse({ ...puppyLead, puppy_check: { ...puppyAnswers, dog_weight_kg: 400 } }).success,
  "Puppy weight cannot exceed 150 kg.");
assert(!shortSchema.safeParse({ ...puppyLead, puppy_check: { ...puppyAnswers, vaccines: { ...puppyAnswers.vaccines, rabies: "unconfirmed" } } }).success,
  "Puppy vaccine state must be an explicit yes/no/unknown.");


longSchema.parse({
  typ: "prihlaska",
  consent: true,
  meno: "Test",
  telefon: phone,
  pes: "Rocky",
  plemeno: "Labrador",
  vaha: "25 kg",
  pohlavie: "Pes",
  vek: "2 roky",
  kastrovana: "Áno",
  duvod: "Pravidelne – 1 až 2× týždenne",
  viac: "Test validácie formulára.",
});


const twoDogApplication = {
  typ: "prihlaska" as const, consent: true as const, meno: "Test", telefon: phone,
  dog_count: "2" as const,
  pes: "Prvý", plemeno: "Labrador", vaha: "25 kg", pohlavie: "Pes",
  vek: "2 roky", kastrovana: "Áno", duvod: "Pravidelne – 1× alebo viackrát týždenne",
  alergie: "", povaha: "Priateľský a pokojný.",
  pes2: "Druhý", plemeno2: "Retríver", vaha2: "19,5 kg", pohlavie2: "Fenka",
  vek2: "3 roky", kastrovana2: "Nie",
  alergie2: "Citlivé trávenie", povaha2: "Hravá a spoločenská.",
};
const parsedTwoDogs = inquirySchema.parse(twoDogApplication);
const dualPayload = buildDbPayload(parsedTwoDogs);
assert(dualPayload.dogs?.[1]?.interest_reason === twoDogApplication.duvod, "Both dogs must share the first usage choice.");
assert(dualPayload.form_type === "application" && "dogs" in dualPayload, "Two-dog form must remain one application.");
assert(dualPayload.dog_count === 2 && dualPayload.dogs.length === 2, "Application must include exactly two dog objects.");
assert(dualPayload.dogs[0].dog_name === "Prvý" && dualPayload.dogs[1].dog_name === "Druhý", "The dogs must retain their separate identities.");
assert(dualPayload.dogs[1].dog_weight_kg === 19.5 && dualPayload.dogs[1].dog_allergies === "Citlivé trávenie", "Second dog weight/health fields were lost.");
assert(dualPayload.owner_name === "Test" && dualPayload.phone === phone, "Both dogs must belong to the one submitted owner.");
assert(!inquirySchema.safeParse({ ...twoDogApplication, pes2: "" }).success, "Missing second dog's name must fail validation.");
assert(!inquirySchema.safeParse({ ...twoDogApplication, vaha2: "invalid" }).success, "Invalid second dog's weight must fail validation.");
assert(!inquirySchema.safeParse({ ...twoDogApplication, povaha2: "" }).success, "Missing second dog's temperament must fail validation.");
const oneDogPayload = buildDbPayload(inquirySchema.parse({ ...twoDogApplication, dog_count: "1" }));
assert(oneDogPayload.form_type === "application" && "dogs" in oneDogPayload && oneDogPayload.dog_count === 1 && oneDogPayload.dogs.length === 1, "Switching back to one dog must keep the old payload shape.");


standInquirySchema.parse({
  client_submission_id: "00000000-0000-4000-8000-000000000001",
  product_type: "stand",
  customer_name: "Test",
  phone,
  email: "test@example.com",
  customer_location: "Košice, 040 01",
  source_ref: "/stojan-na-misky-pre-psa",
  consent: true,
  configuration: {
    size: "small",
    color: "natural",
    dog_height_cm: 40,
    name_on_stand: "TEST",
    letter_color: "dark",
  },
});

targetInquirySchema.parse({
  client_submission_id: "00000000-0000-4000-8000-000000000002",
  product_type: "target",
  customer_name: "Test",
  phone,
  email: "test@example.com",
  customer_location: "Košice, 040 01",
  source_ref: "/target-na-cvicenie-pre-psov",
  consent: true,
  configuration: {
    size: "small",
    height_cm: 20,
    note: "Test",
  },
});

targetInquirySchema.parse({
  client_submission_id: "00000000-0000-4000-8000-000000000002",
  product_type: "target",
  customer_name: "Test",
  phone,
  email: "test@example.com",
  customer_location: "Košice, 040 01",
  source_ref: "/target-na-cvicenie-pre-psov",
  consent: true,
  configuration: {
    size: "medium",
    height_cm: 20,
    note: "Test",
  },
});


assert(!standInquirySchema.safeParse({
  client_submission_id: "00000000-0000-4000-8000-000000000001",
  product_type: "stand",
  customer_name: "Test",
  phone,
  email: "test@example.com",
  customer_location: "Košice 04001",
  source_ref: "/stojan-na-misky-pre-psa",
  consent: true,
  configuration: { size: "small", color: "natural", dog_height_cm: 40, name_on_stand: "", letter_color: "dark" },
}).success, "Product city/postcode must be separated by a comma");
const forms = readFileSync(new URL("../src/components/site/Forms.tsx", import.meta.url), "utf8");
assert(!forms.includes('name="duvod2"'), "Second usage selector must not be rendered.");

// Shared 1/2-dog application usage is one required radio group with two compact cards.
// Keep backend compatibility for historical submissions and record the broadened regular choice.
const applicationSource = forms.slice(forms.indexOf("export function LongForm"));
assert(applicationSource.includes('name="duvod" value={option.value} aria-label={t(option.value, option.enLabel)} required'), "The application requires a native accessible radio choice.");
assert(applicationSource.includes("grid grid-cols-2 gap-2") && applicationSource.includes("min-h-20") && applicationSource.includes("peer-checked:border-coral") && applicationSource.includes("peer-focus-visible:outline") && applicationSource.includes("-webkit-tap-highlight-color:transparent"), "Two cards must retain size, selection, focus and mobile touch styling.");
assert(applicationSource.includes('lines: ["Pravidelne", "1× alebo viackrát", "týždenne"]') && applicationSource.includes('lines: ["Občas", "podľa potreby"]') && !applicationSource.includes('value: "Jednorazové stráženie"'), "Application wording must not limit weekly visits to one or two.");
assert(!applicationSource.includes('<select id={`l-${formId}-duvod`') && !applicationSource.includes("defaultChecked"), "No application usage dropdown or preselected radio.");
assert(applicationSource.includes('duvod: String(fd.get("duvod") ?? "")'), "Do not alter submission mapping.");
assert((applicationSource.match(/name="duvod"/g) || []).length === 1, "Single shared usage field even for two dogs.");
for (const row of ["identity", "age-weight", "sex-neuter"]) {
  assert((applicationSource.match(new RegExp(`data-application-dog-row="${row}"`, "g")) || []).length === 2, `Both dogs share the same ${row} layout.`);
}
for (const usage of ["Pravidelne – 1× alebo viackrát týždenne", "Občas podľa potreby", "Jednorazové stráženie"]) {
  assert(applicationSource.includes(usage) === (usage !== "Jednorazové stráženie"), "Only the two requested categories are visible; legacy payload remains valid.");
  const parsed = longSchema.parse({ ...twoDogApplication, dog_count: "1", duvod: usage });
  assert(buildDbPayload(parsed).interest_reason === usage, "One-dog application must preserve the selected usage in CRM.");
  const dual = buildDbPayload(inquirySchema.parse({ ...twoDogApplication, duvod: usage }));
  assert(dual.dogs?.[0]?.interest_reason === usage && dual.dogs?.[1]?.interest_reason === usage, "Both dogs must share the correct usage value.");
}
assert(!longSchema.safeParse({ ...twoDogApplication, duvod: "" }).success, "Unselected application usage must not submit.");
const backendUsageSrc = readFileSync(new URL("../supabase/functions/web-form-submit/index.ts", import.meta.url), "utf8");
for (const usage of ["Pravidelne – 1 až 2× týždenne", "Pravidelne – 1× alebo viackrát týždenne", "Občas podľa potreby", "Jednorazové stráženie"]) {
  assert(backendUsageSrc.includes(`'${usage}'`), "Backend allowlist must keep both the old and the new application usage values.");
}

assert((forms.match(/<LeadPhoneReceipt /g)||[]).length===2, "Lead and application must both offer the same phone receipt.");
const englishForm = readFileSync(new URL("../src/components/site/EnglishInquiryForm.tsx", import.meta.url), "utf8");
const sharedLeadForm = readFileSync(new URL("../src/components/site/LeadStepForm.tsx", import.meta.url), "utf8");
const progressSource = readFileSync(new URL("../src/lib/form-progress.ts", import.meta.url), "utf8");
assert(forms.includes("progress.onInvalidCapture") && forms.includes("progress.onBlurCapture"), "SK forms must record browser-native validation and per-field completion.");
assert(englishForm.includes('<LeadStepForm language="en"') && sharedLeadForm.includes("progress.onInvalidCapture"), "EN enquiry must use the shared native validation flow.");
 
// EN keeps the already accepted CRM information label without asking twice.
assert(!sharedLeadForm.includes('name="interest"') &&
  sharedLeadForm.includes('EN_DAYCARE_ENQUIRY') &&
  sharedLeadForm.includes('{step===2 && <fieldset') && sharedLeadForm.includes('{step===1 && <fieldset'),
  "EN starts with dog name only and mounts contact after the visitor continues.");
const firstVisit = { typ: "informacie", lead_variant: "intro_visit", consent: true,
  telefon: phone, zaujem: "Chcem sa informovať o škôlke", plemeno: "Labrador" } as const;
const firstVisitPayload = buildDbPayload(inquirySchema.parse(firstVisit));
assert(firstVisitPayload.dog_breed === "Labrador" && !("owner_name" in firstVisitPayload) &&
  !("email" in firstVisitPayload) && !("dog_sex" in firstVisitPayload) &&
  !("Meno majiteľa" in firstVisitPayload.raw_payload), "A first-visit request must send no substitute personal fields.");
for (const bad of [{ plemeno: " " }, { plemeno: "x".repeat(81) }, { telefon: "123" }, { meno: "Synthetic" }, { cta_source: "home_faq_contact" }]) {
  assert(!inquirySchema.safeParse({ ...firstVisit, ...bad }).success, "The minimal contract cannot bypass required values or contact-question rules.");
}
assert(!inquirySchema.safeParse({ ...firstVisit, lead_variant: undefined }).success, "Legacy requests still need a name.");
for (const enInterest of ["I just want more information", "Regular daycare visits", "Occasional daycare"]) {
  const fullInterest = `EN – Dog daycare enquiry | ${enInterest}`;
  const payload = shortSchema.parse({ typ: "informacie", consent: true, meno: "Test", telefon: phone, zaujem: fullInterest });
  assert(buildDbPayload(payload).interest_reason === fullInterest, "The original EN CRM values remain backward-compatible.");
}
assert(!shortSchema.safeParse({ typ: "informacie", consent: true, meno: "Test", telefon: phone, zaujem: "" }).success, "A blank payload interest still fails validation.");

assert(progressSource.includes("hasAnalyticsConsent()"), "Field analytics must require analytics consent.");
assert(!progressSource.includes("JSON.stringify(target.value)") && !progressSource.includes("event.target.value"), "Never transmit form values in diagnostics.");
assert(forms.includes("hideInterest = false"), "Critical form check failed: informational interest selector is not enabled by default.");

// v303: three visible Slovak ShortForm choices; same required field and CRM contract.
// Guided LEAD pilot: exact new UI choices must persist as exact CRM interest_reason values.
const stagedLeadSource = readFileSync(new URL("../src/components/site/LeadStepForm.tsx", import.meta.url), "utf8");
const allowedStagedInterests = [
  "Chcem sa informovať o škôlke",
  "Mám záujem využívať škôlku pravidelne",
  "Mám záujem využívať škôlku občasne",
];
for (const value of allowedStagedInterests) {
  assert(stagedLeadSource.includes(`value: "${value}"`), "Guided lead choice missing from UI: " + value);
  assert(backendUsageSrc.includes(`'${value}'`), "Guided lead choice missing from backend allowlist: " + value);
  const payload = buildDbPayload(shortSchema.parse({ typ: "informacie", consent: true, meno: "Test", telefon: phone, zaujem: value }));
  assert(payload.interest_reason === value, "New interest must be stored verbatim");
}
const inquiryDogFields=readFileSync(new URL("../src/components/site/InquiryDogFields.tsx", import.meta.url), "utf8");
const namedVisit = { ...firstVisit, plemeno: undefined, intro_visit_identity:"dog_name", pes:"Bodka" } as const;
const namedVisitPayload = buildDbPayload(inquirySchema.parse(namedVisit));
assert(namedVisitPayload.dog_name==="Bodka" && !("dog_breed" in namedVisitPayload) &&
  !("owner_name" in namedVisitPayload) && !("email" in namedVisitPayload) && !("dog_sex" in namedVisitPayload),
  "Name-only contract must not fabricate or add data.");
const namedWithOwner = buildDbPayload(inquirySchema.parse({...namedVisit, meno:"Fixture Owner"}));
assert(namedWithOwner.owner_name==="Fixture Owner" && namedWithOwner.dog_name==="Bodka","Optional owner name maps independently of the dog name.");
for(const meno of ["x".repeat(161),"A\nB"]){assert(!inquirySchema.safeParse({...namedVisit,meno}).success,"Owner name must be bounded and single-line");}
const namedWithBreed = buildDbPayload(inquirySchema.parse({...namedVisit, plemeno:"Írsky vlkodav"}));
assert(namedWithBreed.dog_name==="Bodka" && namedWithBreed.dog_breed==="Írsky vlkodav", "Name and optional breed map to separate CRM fields.");
for (const plemeno of ["x".repeat(81), "A\nB"]) {
  assert(!inquirySchema.safeParse({...namedVisit,plemeno}).success,"Named visit breed stays bounded and single-line.");
}
for (const pes of [" ", "x".repeat(71)]) {
  assert(!inquirySchema.safeParse({...namedVisit,pes}).success,"Name is required and bounded.");
}
assert(stagedLeadSource.includes('name="pes"') && stagedLeadSource.includes('puppy_check:{...puppyCheck,dog_name:dog,...(breed?{dog_breed:breed}:{})}') &&
  !stagedLeadSource.includes('name="pohlavie"'), "Share name with the puppy handoff without asking for sex.");
const releasedLeadRoute = readFileSync(new URL("../src/routes/psia-skolka-kosice.tsx", import.meta.url), "utf8");
assert(releasedLeadRoute.includes('component: AriaPreviewPage') &&
  !releasedLeadRoute.includes('component: LeadLandingPage') &&
  releasedLeadRoute.includes('content: "noindex, follow"') &&
  releasedLeadRoute.includes('rel: "canonical"'),
  "Paid campaign route must use the approved Aria page and retain original SEO isolation");
assert(ariaLandingTracking.includes('const isLiveLead = useRouterState') &&
  ariaLandingTracking.includes('lead_landing_aria_hero_inline') &&
  ariaLandingTracking.includes('lead_landing_aria_puppy_check') &&
  ariaLandingTracking.includes('lead_landing_aria_first_visit_inline') &&
  ariaLandingTracking.includes('<AriaLeadAssistant trackingPrefix=') &&
  !ariaLandingTracking.includes('<Header landingMinimal') &&
  ariaLandingTracking.includes('setPuppyCheck(details)'),
  "Approved live Aria must have one dock, shared guided lead and puppy-to-contact attribution");
assert(stagedLeadSource.includes("zaujem:presetInterest") &&
  !stagedLeadSource.includes('name="zaujem"') &&
  stagedLeadSource.includes('presetInterest || (en') &&
  stagedLeadSource.includes('name="visit_consent"') &&
  stagedLeadSource.includes("startFormAttempt(trackingSource, language)") &&
  stagedLeadSource.includes('trackMetaFormConversion("informacie"') &&
  stagedLeadSource.includes("VisitReceipt"),
  "All lead routes must preserve consent, CRM interest, successful-conversion tracking and receipt");
assert(stagedLeadSource.includes('name="meno"') && stagedLeadSource.includes('Full name (optional)') &&
  stagedLeadSource.includes('name="pes"') &&
  !stagedLeadSource.includes('name="email"') &&
  stagedLeadSource.includes('type="tel" inputMode="tel" autoComplete="tel"'),
  "Paid and homepage enquiry must retain required dog name and phone and offer optional owner name.");
assert(stagedLeadSource.includes('{step===2 && <fieldset') &&
  stagedLeadSource.includes('{step===1 && <fieldset') &&
  stagedLeadSource.includes('const fixedContact = Boolean(puppyCheck && presetInterest)'),
  "SK contact must not be in the first step; completed puppy-check handoff keeps the approved preset.");

const homePuppy = readFileSync(new URL("../src/components/site/HomePuppyChecker.tsx", import.meta.url), "utf8");
const homePage = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
const englishHome = readFileSync(new URL("../src/routes/en.dog-daycare-kosice.tsx", import.meta.url), "utf8");
const homeDock = readFileSync(new URL("../src/components/site/MobileDock.tsx", import.meta.url), "utf8");
const homePuppyPerspective = readFileSync(new URL("../src/components/site/HomePuppyPerspective.tsx", import.meta.url), "utf8");
assert(!homePage.includes("<HomePuppyChecker") &&
  homePage.includes("<HomePuppyPerspective />") &&
  homeDock.includes('href:skHomeSurface ? "/#steniatka" : "/psia-skolka-pre-steniatka/"') &&
  homePuppyPerspective.includes('href="/psia-skolka-pre-steniatka/"') &&
  homePuppyPerspective.includes('"home_puppy_story_to_puppy"') &&
  !homePuppyPerspective.includes('<LeadStepForm') && !homePuppyPerspective.includes('submitInquiry(') &&
  puppyLandingSource.includes('puppyCheck={puppyCheck}') &&
  englishHome.includes('<HomePuppyChecker language="en"') &&
  homePuppy.includes("<AriaPuppyChecker") &&
  homePuppy.includes("<LeadStepForm") &&
  homePuppy.includes('trackingSource={source}') &&
  homePuppy.includes('puppyCheck={answers}') &&
  homePuppy.includes('home_puppy_checker_eligible') &&
  homePuppy.includes('home_puppy_checker_info'),
  "SK homepage Falco anchor links to the dedicated consented puppy intake without a second form; EN retains its inline handoff and original CTA attribution");
assert(!releasedLeadRoute.includes("submitInquiry(") &&
  !homePuppy.includes("submitInquiry(") && !puppyLandingSource.includes("submitInquiry("),
  "Routes/checker must not bypass the single existing backend submission gate");
assert(stagedLeadSource.includes('pes:dog,...(breed?{plemeno:breed}:{}),...(owner?{meno:owner}:{}),telefon:phone') &&
  stagedLeadSource.includes("cta_source: trackingSource") &&
  stagedLeadSource.includes('trackVisitFormEvent("form_submit"'),
  "Dog name, source and successful conversion must be retained inside shared LeadStepForm");
assert(backendUsageSrc.includes("if (leadBreed) payload.dog_breed = leadBreed;") &&
  backendUsageSrc.includes('text(input.dog_breed ?? input.plemeno, introVisit ? 81 : 80)') &&
  backendUsageSrc.includes('Plemeno psíka: ${text(payload.dog_breed, 80)}') &&
  backendUsageSrc.indexOf("if (!LEAD_INTERESTS.has(rawInterest))") <
    backendUsageSrc.indexOf("if (leadBreed) payload.dog_breed = leadBreed;"),
  "Live lead receiver must persist optional breed as a normal CRM column and send it to operator email after allowlist validation");

const shortFormSource = forms.slice(forms.indexOf("export function ShortForm"), forms.indexOf("/** Inline binary choices"));
assert(shortFormSource.includes("!hideInterest") && shortFormSource.includes('name="zaujem"'), "Hidden-interest variants and the existing zaujem name must remain.");
assert(shortFormSource.includes('type="radio" name="zaujem" value={option.value} aria-label={option.value} required'), "Visible short-form interest must use a mandatory native radio group.");
assert(shortFormSource.includes("grid-cols-3") && shortFormSource.includes("peer-checked:border-coral") && shortFormSource.includes("peer-focus-visible:outline") && shortFormSource.includes("-webkit-tap-highlight-color:transparent"), "Three responsive choices must retain selected and keyboard focus states without a touch highlight.");
assert(!shortFormSource.includes('name="zaujem" required className="field"'), "Remove only the original short-form native dropdown.");
assert(shortFormSource.includes("Potrebujem škôlku občas") && !shortFormSource.includes("Potrebujem jednorazové stráženie"), "Only the one-off-sitting option must remain hidden in the short-form UI.");
assert(shortFormSource.includes("Chcem zistiť") && shortFormSource.includes("viac o škôlke"), "First option must show the shortened two-line label.");
assert(!shortFormSource.includes("defaultChecked") && !shortFormSource.includes('checked={'), "No radio option may start selected.");
for (const interest of ["Chcem sa dozvedieť viac o psej škôlke", "Mám záujem o pravidelné návštevy", "Potrebujem škôlku občas"]) {
  assert(shortFormSource.includes(interest), "All three original Slovak values must remain unmodified.");
  const parsed = shortSchema.parse({ typ: "informacie", consent: true, meno: "Test", telefon: phone, zaujem: interest });
  assert(buildDbPayload(parsed).interest_reason === interest, "Selected interest text must arrive unchanged in the CRM payload.");
}
assert(!shortSchema.safeParse({ typ: "informacie", consent: true, meno: "Test", telefon: phone, zaujem: "" }).success, "Blank interest must remain invalid.");

// v306: typography-only changes in the three option groups; input value attributes are unchanged.
assert(applicationSource.includes('option.value === "Občas podľa potreby"') && applicationSource.includes("text-xs font-bold sm:text-[13px]") && applicationSource.includes("text-[10px] font-normal sm:text-[11px]"), "Application choice titles must be bold and descriptions smaller; occasional full title bold.");
assert(shortFormSource.includes('option.value === "Potrebujem škôlku občas"') && shortFormSource.includes("text-xs font-bold sm:text-[13px]") && shortFormSource.includes("text-[10px] font-normal sm:text-[11px]"), "SK enquiry choice titles must stand out without changing option values.");
assert(sharedLeadForm.includes("What’s your dog’s name?") && sharedLeadForm.includes("How can we contact you?") &&
  sharedLeadForm.includes('type="submit"') && sharedLeadForm.includes('"Continue"'), "EN two-step enquiry must show clear, native step controls.");
assert(applicationSource.includes("min-h-20") && !applicationSource.includes("min-h-24"), "Only application usage cards should be more compact.");


assert(forms.includes('name="email"') && !sharedLeadForm.includes('name="email"'), "Legacy/contact-question forms retain their email field and the first-visit form omits it.");
assert(forms.includes('LeadPhoneReceipt') && sharedLeadForm.includes('VisitReceipt'), "Receipts must display a submitted phone.");
const receiptSource = readFileSync(new URL("../src/components/site/LeadPhoneReceipt.tsx", import.meta.url), "utf8");
const smsDelayMigration = readFileSync(new URL("../supabase/migrations/20261013_lead_sms_two_minute_delay.sql", import.meta.url), "utf8");
assert(receiptSource.includes("smsQueued") && receiptSource.includes("SMS bude odoslaná na aktualizované číslo."), "Phone correction must confirm queued SMS or explain a previously sent SMS.");
assert(stagedLeadSource.includes("Ďakujeme! Ozveme sa čo najskôr na") && stagedLeadSource.includes("correctInquiryPhone") &&
  forms.includes("Príde vám SMS potvrdenie o prijatí záujmu") && !receiptSource.includes("približne o 2 minúty"),
  "Short visit confirms the submitted phone; legacy form keeps its approved SMS copy.");
assert(smsDelayMigration.includes("new.created_at + interval '2 minutes'") && smsDelayMigration.includes("greatest(available_at,v_created_at+interval '2 minutes')"), "Queued lead SMS must retain the two-minute delay even after correction.");
assert(smsDelayMigration.includes("new.form_type='lead'") && smsDelayMigration.includes("ELSE now()"), "Application SMS must not be delayed.");

const backend = readFileSync(new URL("../supabase/functions/web-form-submit/index.ts", import.meta.url), "utf8");
assert(backend.includes('securityLimitV336') && backend.includes('securityAccessV336'),
  "Production Edge security additions must be retained when adding puppy notification fields.");
assert(backend.includes('--- KONTROLA ŠTENIATKA (ÚDAJE OD MAJITEĽA) ---') &&
  backend.includes("input.raw_payload") && backend.includes("'Šteniatko – kotercový kašeľ'"),
  "Operator notification must include the submitted puppy-check fields, not just the lead interest.");
assert(backend.includes("/^\\+[1-9]\\d{6,14}$/"), "Critical form check failed: web-form-submit phone regex is not the expected E.164 validation.");
assert(backend.includes("input.dry_run === true"), "Critical form check failed: backend dry-run smoke-test support is missing.");
assert(backend.includes("correct_web_lead_phone_once") && backend.includes("phone_edit_token"), "Backend must implement the one-time phone correction.");

for (const interest of [
  "Chcem sa dozvedieť viac o psej škôlke",
  "Mám záujem o pravidelné návštevy",
  "Potrebujem škôlku občas",
  "Potrebujem jednorazové stráženie",
  "Mám záujem o škôlku pre šteniatko",
]) {
  assert(backend.includes(interest), `Critical form check failed: backend does not accept interest option: ${interest}`);
}

const productBackend = readFileSync(new URL("../supabase/functions/product-inquiry-submit/index.ts", import.meta.url), "utf8");
assert(productBackend.includes("/^\\+\\d{7,15}$/"), "Critical form check failed: product inquiry phone regex is not the expected E.164 validation.");
assert(productBackend.includes("customer_location") && productBackend.includes("securityLimitV336"), "Location persistence must retain LIVE product rate limiting");


// PRODUCT_BACKEND_REGRESSION_START: actual handler with isolated DB/email transports.
for (const chosenSize of ["small", "medium", "large", "invalid"]) {
  let handler: (request: Request) => Promise<Response> = async () => new Response(null, { status: 500 });
  let stored: any = null;
  let sentEmail: any = null;
  let networkCalls = 0;
  const env: Record<string, string> = { SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture", RESEND_API_KEY: "fixture", NOTIFY_TO: "fixture@example.invalid" };
  const program = transpileModule(productBackend.replace(/^import[^\n]+\n/, ""), { compilerOptions: { target: ScriptTarget.ES2022, module: ModuleKind.CommonJS } }).outputText;
  runInNewContext(program, {
    Request, Response, Intl, Date, console,
    securityLimitV336: async () => null,
    securityAccessV336: async () => null,
    Deno: { env: { get: (name: string) => env[name] }, serve: (fn: typeof handler) => { handler = fn; } },
    fetch: async (url: string, init: RequestInit = {}) => {
      networkCalls++;
      if (url === "https://api.resend.com/emails") { sentEmail = JSON.parse(String(init.body)); return Response.json({ id: "fixture-email" }); }
      if (init.method === "POST") { stored = { ...JSON.parse(String(init.body)), id: "fixture-inquiry", created_at: "2026-11-24T12:00:00Z" }; return Response.json([stored]); }
      if (init.method === "PATCH") return new Response(null, { status: 204 });
      return Response.json([]);
    },
  });
  const response = await handler(new Request("https://fixture.invalid/functions/v1/product-inquiry-submit", { method: "POST", headers: { origin: "https://chvostikovo.sk" }, body: JSON.stringify({
    client_submission_id: "00000000-0000-4000-8000-000000000003", product_type: "target", customer_name: "Fixture", phone: "+421900000000", email: "fixture@example.invalid", customer_location: "Košice, 040 01", consent: true, configuration: { size: chosenSize, height_cm: 5, note: "" },
  }) }));
  if (chosenSize === "invalid") {
    assert(response.status === 400 && networkCalls === 0, "Unknown target size must fail before DB/email access");
  } else {
    assert(response.status === 201 && stored?.configuration.size === chosenSize && !!sentEmail, "Target size must survive actual handler persistence and notification");
    if (chosenSize === "medium") assert(sentEmail.text.includes("Veľkosť: Stredný 30 × 15 cm"), "Medium target notification must name its size and dimensions");
  }
}
// PRODUCT_BACKEND_REGRESSION_END

await import("./tracking-form-checks");
await import("./form-autofill-checks");
await import("./form-alert-checks");
await import("./application-dog-details-checks");
await import("./application-health-fields-checks");

console.log("Critical form checks passed.");

const leadWithSex=buildDbPayload(shortSchema.parse({
 typ:"informacie",consent:true,meno:"Test",telefon:phone,
 zaujem:"Mám záujem využívať škôlku pravidelne",plemeno:"Labrador",pohlavie:"female",
}));
assert(leadWithSex.dog_breed==="Labrador" && leadWithSex.dog_sex==="female" &&
 leadWithSex.raw_payload["Pohlavie psíka"]==="Suka",
 "Optional dog sex must be saved as a CRM column and human-readable history.");
const leadWithoutSex=buildDbPayload(shortSchema.parse({
 typ:"informacie",consent:true,meno:"Test",telefon:phone,
 zaujem:"Chcem sa informovať o škôlke",plemeno:"Vlkodav",
}));
assert(!("dog_sex" in leadWithoutSex),"Unselected sex must remain optional.");

const currentBackend=readFileSync(new URL("../supabase/functions/web-form-submit/index.ts",import.meta.url),"utf8");
assert(currentBackend.includes("const leadSex = sex(input.dog_sex ?? input.pohlavie)") &&
 currentBackend.includes("if (leadSex) payload.dog_sex = leadSex") &&
 currentBackend.includes("payload.dog_sex === 'male' ? 'Pes' : 'Suka'"),
 "Backend must normalize and store optional enquiry sex with operator notification without widening interest allowlist.");

assert(ariaLandingTracking.includes("leadChat portraitSrc={isLiveLead ? leadAriaHead : plushAriaHead}") && !ariaLandingTracking.includes("testMotion=") && ariaLandingTracking.includes('isLiveLead ? "lead_landing_aria" : "aria_preview_v3"') && ariaDockTracking.includes("dockless={leadChat}") && ariaDockTracking.includes("{!leadChat && <div data-aria-section-navigation="), "LEAD and TEST reuse the existing dockless chat; TEST uses static plush portrait, LEAD retains original, tracking stays separate");

// The dedicated envelope uses only existing columns, not the migration candidate.
{
  const edgeSource = readFileSync("supabase/functions/website-landing-event/index.ts", "utf8");
  assert(edgeSource.includes("event_source: encodeAriaObservation(aria)"), "Aria uses a versioned event envelope in the existing source column");
  assert(!edgeSource.includes("JSON.stringify({ ...aria, path:"), "Aria must not require new DB columns");
}

{
  const source=readFileSync("supabase/functions/website-landing-event/index.ts","utf8");
  let handler: ((request: Request) => Promise<Response>) | undefined;
  const records: Record<string, unknown>[]=[];
  const program=transpileModule(source,{compilerOptions:{target:ScriptTarget.ES2022,module:ModuleKind.CommonJS}}).outputText;
  runInNewContext(program,{
    Deno:{env:{get:(key:string)=>key==="SUPABASE_URL"?"https://fixture.invalid":"isolated-fixture"},serve:(fn:typeof handler)=>{handler=fn}},
    Request,Response,Headers,URL,console,
    fetch:async (url:string,init:RequestInit)=>{assert(url==="https://fixture.invalid/rest/v1/website_interaction_events","Only existing telemetry table may be written");records.push(JSON.parse(String(init.body)));return new Response(null,{status:201})}
  });
  assert(handler,"Aria collector mock registered");
  const send=(body:unknown)=>handler!(new Request("https://fixture.invalid",{method:"POST",headers:{origin:"https://chvostikovo.sk","user-agent":"Mozilla/5.0","content-type":"application/json"},body:JSON.stringify(body)}));
  const chat_id="11111111-1111-4111-8111-111111111111",visit_id="22222222-2222-4222-8222-222222222222";
  const payload={path:"/psia-skolka-kosice/",event_name:"aria_chat_event",event_source:"lead_landing_aria_chat_question_pricing",aria_environment:"qa",aria:{chat_id,visit_id,sequence:2,action:"question",detail:"pricing",form_attempt_id:null},utm_source:"qa"};
  assert((await send(payload)).status===201,"Validated QA detail accepted by collector");
  assert((await send({...payload,aria:{...payload.aria,sequence:3}})).status===201,"Repeated FAQ receives new sequence");
  assert(records.length===2&&records[0]?.event_source!==records[1]?.event_source,"Repeated questions distinct in existing DB source");
  assert(String(records[0]?.event_source).includes("|q|"),"QA envelope distinct");
  assert(!("aria_chat_id" in records[0]!) && !("utm_source" in records[0]!),"No schema-dependent or raw UTM fields");
  assert((await send({...payload,aria:{...payload.aria,detail:"free text"}})).status===400,"Unknown question rejected");
  assert((await send({...payload,aria:{...payload.aria,phone:"synthetic"}})).status===400,"Unknown payload property rejected");
  assert((await send({path:"/psia-skolka-kosice/",event_name:"form_submit",event_source:"lead_landing_aria_chat_interest",attempt_id:chat_id})).status===201,"Existing ordinary form event still accepted");
  assert(records[2]?.event_name==="form_submit" && records[2]?.attempt_id===chat_id,"Ordinary form event preserves attempt ID and type");
  for(const [index,detail] of ["eligibility","taxi"].entries()) {
    for(const action of ["question_offer","question"]) {
      assert((await send({...payload,event_source:"lead_landing_aria_chat_"+action+"_"+detail,aria:{...payload.aria,sequence:4+index*2+(action==="question"?1:0),action,detail}})).status===201,"New FAQ "+action+" accepted");
    }
  }
  assert((await send({...payload,event_source:"lead_landing_aria_chat_question_offer_unknown",aria:{...payload.aria,action:"question_offer",detail:"unknown"}})).status===400,"Unknown offers rejected");
  const paid = {...payload, utm_source:"fb", utm_medium:"paid_social", utm_campaign:"lead_web"};
  for (const [index, creative] of ["aria_visual", "dogs_video", "dogs_static", "cold_video", "puppy_static", "puppy_video"].entries()) {
    assert((await send({...paid,utm_content:creative,aria:{...payload.aria,sequence:20+index}})).status===201,"Approved creative accepted");
    const last=records.at(-1)!;
    assert(last.utm_campaign==="lead_web" && last.utm_content===creative && String(last.event_source).includes("|q|"),"Creative attribution survives collector without changing QA envelope");
    assert(!("utm_source" in last) && !("meta_click_hash" in last) && !("utm_id" in last),"No additional identifiers");
  }
  for(const extra of [{utm_content:"private@example.invalid"},{utm_content:"aria_visual",utm_campaign:"unapproved"},{utm_content:"aria_visual",utm_source:"direct",utm_medium:"none"}]) {
    assert((await send({...paid,...extra,aria:{...payload.aria,sequence:40}})).status===201,"Unknown attribution does not block the chat");
    assert(!("utm_content" in records.at(-1)!) && !("utm_campaign" in records.at(-1)!),"Unapproved campaign, creative or source not stored");
  }
}
