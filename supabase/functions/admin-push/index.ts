import { dispatchNative } from "./native-dispatch.ts";
import {securityLimitV336,securityAccessV336} from "./security-v336.ts";
import webpush from "npm:web-push@3.6.7";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-push-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
let VAPID_PUBLIC_KEY = "";
let VAPID_PRIVATE_KEY = "";
let WEBHOOK_SECRET = "";

type Json = Record<string, unknown>;


function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Database ${res.status}: ${await res.text()}`);
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

let pushRuntimeReady = false;
async function ensurePushRuntime() {
  if (pushRuntimeReady) return;
  const cfg = await rest("rpc/admin_push_runtime_config", {
    method: "POST",
    body: "{}",
  });
  VAPID_PUBLIC_KEY = String(cfg?.vapid_public_key || "");
  VAPID_PRIVATE_KEY = String(cfg?.vapid_private_key || "");
  WEBHOOK_SECRET = String(cfg?.webhook_secret || "");
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !WEBHOOK_SECRET) {
    throw new Error("Push runtime configuration missing");
  }
  webpush.setVapidDetails("mailto:info@chvostikovo.sk", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  pushRuntimeReady = true;
}

async function requireUser(req: Request) {
  const authorization = req.headers.get("authorization") || "";
  if (!authorization.toLowerCase().startsWith("bearer ")) throw new Error("Najprv sa prihláste.");
  const auth = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: authorization },
  });
  if (!auth.ok) throw new Error("Prihlásenie vypršalo.");
  const user = await auth.json();
  return String(user.id);
}

async function requireStaff(req: Request) {
  const userId = await requireUser(req);
  const rows = await rest(`staff?user_id=eq.${encodeURIComponent(userId)}&active=eq.true&select=user_id`);
  if (!Array.isArray(rows) || !rows.length) throw new Error("Nemáte oprávnenie.");
  return userId;
}

function taxiDescriptionV329(mode: unknown): string {
  return ({pickup:"Vyzdvihnutie (5 €)",dropoff:"Dovoz domov (5 €)",pickup_dropoff:"Vyzdvihnutie aj dovoz domov (10 €)"} as Record<string,string>)[String(mode || "none")] || "Bez taxíka";
}

// Message content stays in the push body, never in navigation URLs or diagnostics.
function customerMessagePreviewV364(value: unknown): string {
  if (typeof value !== "string") return "Máte novú správu od Chvostíkova.";
  const text = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  const chars = Array.from(text);
  return chars.length ? chars.slice(0, 240).join("") + (chars.length > 240 ? "…" : "") : "Máte novú správu od Chvostíkova.";
}

function customerNotificationUrlV363(record: Json): string {
  const id = Number(record.entity_id), type = String(record.notification_type || "");
  const recipient = String(record.recipient_user_id || "");
  if (!Number.isSafeInteger(id) || id <= 0 || !recipient) return "/";
  const suffix = "&recipient=" + encodeURIComponent(recipient);
  if (type === "staff_message_customer" && record.entity_type === "conversation")
    return "/?open=messages&conversation=" + id + suffix;
  if (['vet_appointment_before','vet_appointment_vaccination'].includes(type) && record.entity_type === 'dog') {
    const notice = Number(record.id);
    return '/?open=vet-appointment&dog=' + id + '&section=' + (type === 'vet_appointment_vaccination' ? 'vaccines' : 'vet')
      + (Number.isSafeInteger(notice) && notice > 0 ? '&notice=' + notice : '') + suffix;
  }
  if (type === "gradebook_entry" && record.entity_type === "gradebook_visit") return '/?open=gradebook&visit=' + id + suffix;
  if (type === "announcement_push" && record.entity_type === "announcement")
    return "/?open=announcement&announcement=" + id + suffix;
  return "/";
}

async function messageForWebhook(body: Json) {
  const table = String(body.table || "");
  const record = (body.record && typeof body.record === "object" ? body.record : {}) as Json;
  const id = String(record.id || Date.now());

  if (table === "portal_vaccination_review_events_v234") {
    if (record.passport_upload_id != null || record.passport_baseline_token != null) return null;
    // v343: one save is one transaction; its review rows share the exact created_at.
    // Only the lowest event ID sends, even when webhooks arrive concurrently/out of order.
    // Only on a genuinely pending event: staff marking reviewed never sends another push.
    if (String(record.review_status || "") !== "pending" ||
        !["INSERT","UPDATE"].includes(String(body.type || ""))) return null;
    const dogId = Number(record.dog_id);
    if (!Number.isSafeInteger(dogId) || dogId <= 0) return null;
    const eventId = Number(record.id), savedAt = String(record.created_at || "");
    if (!Number.isSafeInteger(eventId) || eventId <= 0 || !savedAt) return null;
    // Preserve PostgreSQL microseconds; Date conversion would merge distinct saves.
    const batch = await rest("portal_vaccination_review_events_v234?dog_id=eq." + dogId +
      "&created_at=eq." + encodeURIComponent(savedAt) + "&passport_upload_id=is.null&select=id,review_status&order=id.asc&limit=100");
    if (!Array.isArray(batch) || Number(batch[0]?.id) !== eventId ||
        batch[0]?.review_status !== "pending") return null;
    const dogRows = await rest("dogs?id=eq." + dogId + "&select=name&limit=1");
    const name = Array.isArray(dogRows) && dogRows[0]?.name
      ? String(dogRows[0].name).replace(/[\r\n\t]/g, " ").trim().slice(0, 70)
      : "Psík";
    const vaccine = ({
      rabies: "Besnota", infectious: "Infekčné ochorenia",
      kennel_cough: "Kotercový kašeľ", lepto_l4: "Leptospiróza (L4)",
    } as Record<string, string>)[String(record.vaccination_type || "")] || "Očkovanie";
    const multiple = batch.length > 1;
    return {
      title: multiple ? "Aktualizované očkovania 🐾" : "Aktualizované očkovanie 🐾",
      body: multiple ? name + " – aktualizované očkovania čakajú na kontrolu." :
        name + " – " + vaccine + ". Očkovanie čaká na kontrolu.",
      tag: "vaccination-review-" + dogId + "-" + savedAt,
    };
  }

  if (table === "web_form_submissions") {
    const application = record.form_type === "application";
    const owner = String(record.owner_name || "Nový kontakt");
    const raw = record.raw_payload && typeof record.raw_payload === "object" ? record.raw_payload as Json : {};
    const dogs = Array.isArray(raw.dogs)
      ? raw.dogs.map((entry: Json) => String(entry?.dog_name || "").trim().slice(0, 160)).filter(Boolean).slice(0, 2)
      : [];
    if (!dogs.length && record.dog_name) dogs.push(String(record.dog_name).trim().slice(0, 160));
    const dog = dogs.join(" a ");

    if (!application) {
      const openLeads = await rest("web_form_submissions?form_type=eq.lead&status=eq.new&select=id");
      const count = Math.max(1, Array.isArray(openLeads) ? openLeads.length : 1);
      const title = count === 1
        ? "Máte 1 nový záujem"
        : count >= 2 && count <= 4
          ? `Máte ${count} nové záujmy`
          : `Máte ${count} nových záujmov`;
      return {
        title,
        body: dog ? `${owner} · ${dog}` : owner,
        tag: `web-form-${id}`,
      };
    }

    return {
      title: dogs.length > 1 ? "Nová prihláška psíkov" : "Nová prihláška psa",
      body: dog ? `${owner} · ${dog}` : owner,
      tag: `web-form-${id}`,
    };
  }

  if (table === "booking_batch_push_events") {
    const count = Math.max(0, Math.min(15, Number(record.day_count) || 0));
    if (!count) return null;
    const ids = Array.isArray(record.dog_ids) ? [...new Set(record.dog_ids.map(Number).filter(id=>Number.isSafeInteger(id)&&id>0))].slice(0,2) : [];
    const dogRows = await rest(ids.length ? `dogs?id=in.(${ids.join(',')})&select=id,name&order=id` : `dogs?id=eq.${encodeURIComponent(String(record.dog_id || ""))}&select=name&limit=1`);
    const dogName = Array.isArray(dogRows) && dogRows.length ? dogRows.map(row=>String(row.name||'Psík')).join(' a ') : "Psík";
    const dates = Array.isArray(record.dates) ? record.dates.map(String).filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)) : [];
    let taxiDetail = "";
    const bookingDogIds=ids.length?ids:[Number(record.dog_id)].filter(n=>Number.isSafeInteger(n)&&n>0);
    if(bookingDogIds.length && dates.length){
      try {
        const bookings=await rest(`customer_booking_requests?dog_id=in.(${bookingDogIds.join(",")})&reservation_date=in.(${dates.join(",")})&status=eq.pending&select=dog_id,reservation_date,taxi_mode&order=reservation_date.asc,dog_id.asc&limit=30`);
        const labels=Array.isArray(bookings)?[...new Set(bookings.filter(row=>bookingDogIds.includes(Number(row.dog_id))&&dates.includes(String(row.reservation_date))&&row.taxi_mode!=="none").map(row=>taxiDescriptionV329(row.taxi_mode)))]:[];
        if(labels.length)taxiDetail=" · Taxi: "+labels.join("; ");
      } catch(error){console.warn("Batch taxi labels unavailable",error instanceof Error?error.message:String(error));}
    }
    const dayWord = count === 1 ? "deň" : count < 5 ? "dni" : "dní";
    const dateDetail = count === 1 && dates.length ? ` · ${dates[0].split("-").reverse().join(".")}` : "";
    return {
      title: "Nová rezervácia čaká na schválenie",
      body: `${dogName} ${ids.length===2?"majú":"má"} záujem o rezerváciu na ${count} ${dayWord}${dateDetail}.${taxiDetail}`,
      tag: `booking-batch-${id}`,
    };
  }


  if (table === "booking_approval_push_events_v284") {
    const account = String(record.user_id || "");
    const requestIds = Array.isArray(record.request_ids)
      ? [...new Set(record.request_ids.map(Number).filter(n => Number.isSafeInteger(n) && n > 0))].slice(0, 60)
      : [];
    if (!account || !requestIds.length) return null;
    const rows = await rest(`customer_booking_requests?id=in.(${requestIds.join(",")})&user_id=eq.${encodeURIComponent(account)}&status=eq.approved&select=id,dog_id,reservation_date,user_id,status&order=reservation_date.asc,id.asc&limit=60`);
    const approved = (Array.isArray(rows) ? rows : []).filter(r =>
      String(r.user_id) === account && r.status === "approved" &&
      requestIds.includes(Number(r.id)) && /^\d{4}-\d{2}-\d{2}$/.test(String(r.reservation_date)));
    if (!approved.length) return null;
    const dates = [...new Set(approved.map(r => String(r.reservation_date)))].sort();
    const dogIds = [...new Set(approved.map(r => Number(r.dog_id)))];
    const dogs = await rest(`dogs?id=in.(${dogIds.join(",")})&select=id,name`);
    const names = dogIds.map(dogId => String((Array.isArray(dogs) ? dogs.find(d => Number(d.id) === dogId) : null)?.name || "Psík"));
    const count = dates.length;
    const multiple = names.length > 1;
    const subject = names.join(" a ");
    const dayWord = count < 5 ? "dni" : "dní";
    const date = dates[0];
    const dateLabel = `${Number(date.slice(8,10))}. ${Number(date.slice(5,7))}. ${date.slice(0,4)}`;
    return {
      title: count > 1 ? "Rezervácie boli schválené 🐾" : "Rezervácia bola schválená 🐾",
      body: count > 1
        ? `${subject} ${multiple ? "majú" : "má"} ${count < 5 ? "schválené" : "schválených"} ${count} ${dayWord} v škôlke. ${multiple ? "Tešíme sa na nich!" : "Už sa tešíme!"}`
        : `${subject} ${multiple ? "majú" : "má"} schválenú rezerváciu na ${dateLabel}. ${multiple ? "Tešíme sa na nich!" : "Už sa tešíme!"}`,
      tag: `booking-approval-batch-${id}`,
      recipientUserId: account,
      audience: "customer",
    };
  }

  if (table === "customer_booking_requests") {
    const dogRows = await rest(`dogs?id=eq.${encodeURIComponent(String(record.dog_id || ""))}&select=name&limit=1`);
    const dogName = Array.isArray(dogRows) && dogRows[0]?.name ? String(dogRows[0].name) : "Psík";
    const date = String(record.reservation_date || "");
    if (record.taxi_change_status === "pending") {
      return {
        title: "Zmena taxi čaká na schválenie",
        body: `${dogName}${date ? ` · ${date.split("-").reverse().join(".")}` : ""} · ${taxiDescriptionV329(record.taxi_mode)} → ${taxiDescriptionV329(record.requested_taxi_mode)}`,
        tag: `taxi-change-${id}`,
        audience: "admin",
      };
    }
    if (record.status === "approved") {
      // v29: include names of ACTUALLY approved dogs within the same shared booking.
      // An unapproved second dog is never implied. A stable group tag updates
      // the first notification if a second dog is approved later.
      const group = String(record.booking_group_id || "").trim();
      const account = String(record.user_id || "").trim();
      let approved = [record];
      if (group && /^[0-9a-f-]{36}$/i.test(group) && account && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        try {
          const grouped = await rest(
            `customer_booking_requests?booking_group_id=eq.${encodeURIComponent(group)}&user_id=eq.${encodeURIComponent(account)}&reservation_date=eq.${encodeURIComponent(date)}&status=eq.approved&select=id,dog_id,booking_group_id,user_id,reservation_date,status&order=id.asc&limit=4`,
          );
          if (Array.isArray(grouped)) approved = grouped.filter(row =>
            String(row.user_id || "") === account &&
            String(row.booking_group_id || "") === group &&
            String(row.reservation_date || "") === date &&
            String(row.status || "") === "approved"
          );
        } catch (error) {
          console.warn("Grouped approval lookup unavailable", error instanceof Error ? error.message : String(error));
        }
      }
      if (!approved.some(row => String(row.id) === id)) approved.push(record);
      const ids = [...new Set(approved.map(row => Number(row.dog_id))
        .filter(value => Number.isSafeInteger(value) && value > 0))].slice(0, 2);
      let dogRows = [];
      try {
        if (ids.length) dogRows = await rest(`dogs?id=in.(${ids.join(",")})&select=id,name`);
      } catch (error) {
        console.warn("Approval dog labels unavailable", error instanceof Error ? error.message : String(error));
      }
      const names = ids.map(dogId => {
        const found = Array.isArray(dogRows) ? dogRows.find(row => Number(row.id) === dogId) : null;
        return String(found?.name || (dogId === Number(record.dog_id) ? dogName : "Psík")).trim().slice(0, 100);
      });
      if (!names.length) names.push(dogName);
      const dateLabel = /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? `${Number(date.slice(8, 10))}. ${Number(date.slice(5, 7))}. ${date.slice(0, 4)}`
        : "";
      const multiple = names.length > 1;
      return {
        title: "Rezervácia bola schválená 🐾",
        body: multiple
          ? `${names.join(" a ")} majú schválenú rezerváciu${dateLabel ? " na " + dateLabel : ""}. Tešíme sa na nich!`
          : `${names[0]} má schválenú rezerváciu${dateLabel ? " na " + dateLabel : ""}. Už sa tešíme!`,
        tag: `booking-approved-${group || id}`,
        recipientUserId: String(record.user_id || ""),
        audience: "customer",
      };
    }
    if (record.status === "cancelled") {
      const reason = String(record.cancellation_reason || "").trim();
      return {
        title: "Rezervácia bola zrušená zákazníkom",
        body: `${dogName}${date ? ` · ${date.split("-").reverse().join(".")}` : ""}${reason ? ` · Dôvod: ${reason}` : ""}`,
        tag: `booking-cancelled-${id}`,
      };
    }
    return {
      title: "Nová rezervácia čaká na schválenie",
      body: `${dogName}${date ? ` · ${date.split("-").reverse().join(".")}` : ""} · ${taxiDescriptionV329(record.taxi_mode)}`,
      tag: `booking-${id}`,
    };
  }

  if (table === "customer_pass_requests") {
    // v28: summarize only genuine pending interests by this same account, within a brief session.
    const userId = String(record.user_id || "");
    const stamp = Date.parse(String(record.requested_at || ""));
    const windowMs = 20 * 60 * 1000;
    let related = [record];
    if (userId && Number.isFinite(stamp)) {
      try {
        const minTime = encodeURIComponent(new Date(stamp - windowMs).toISOString());
        const rows = await rest(`customer_pass_requests?user_id=eq.${encodeURIComponent(userId)}&status=eq.pending&requested_at=gte.${minTime}&select=id,dog_id,dog_ids,requested_at,status&order=requested_at.asc&limit=20`);
        if (Array.isArray(rows)) related = rows.filter(row =>
          Number.isFinite(Date.parse(String(row.requested_at || ""))) &&
          Math.abs(Date.parse(String(row.requested_at || "")) - stamp) <= windowMs
        );
      } catch (error) { console.warn("Pass interest grouping unavailable", error instanceof Error ? error.message : String(error)); }
    }
    if (!related.some(row => String(row.id) === id)) related.push(record);
    const confirmed = related.filter(row => String(row.status || "pending") === "pending");
    const ids = [...new Set(confirmed.flatMap(row =>
      Array.isArray(row.dog_ids) && row.dog_ids.length ? row.dog_ids.map(Number) : [Number(row.dog_id)]
    ).filter(value => Number.isSafeInteger(value) && value > 0))].slice(0, 2);
    const dogRows = ids.length ? await rest(`dogs?id=in.(${ids.join(",")})&select=id,name`) : [];
    const names = ids.map(dogId => {
      const dog = Array.isArray(dogRows) ? dogRows.find(row => Number(row.id) === dogId) : null;
      return String(dog?.name || "Psík").trim().slice(0, 100);
    });
    const multiple = names.length > 1;
    const shared = multiple && confirmed.length === 1;
    const earliestId = confirmed.map(row => Number(row.id)).filter(value => Number.isSafeInteger(value) && value > 0).sort((a,b) => a-b)[0] || id;
    return {
      title: multiple ? "Záujem o permanentky" : "Záujem o permanentku",
      body: multiple
        ? `${names.join(" a ")} majú záujem o ${shared ? "spoločnú 10-vstupovú permanentku" : "nové 10-vstupové permanentky"}.`
        : `${names[0] || "Psík"} má záujem o novú 10-vstupovú permanentku.`,
      // A shared notification tag replaces the first alert if the second consent arrives.
      tag: `pass-interest-${earliestId}`,
    };
  }

  if (table === "customer_profiles") {
    const name = String(record.full_name || record.email || "Nový majiteľ");
    return {
      title: "Nový majiteľ čaká na priradenie",
      body: name,
      tag: `customer-${String(record.user_id || id)}`,
    };
  }

  if (table === "admin_payment_reminder_notice_v1") {
    if(body.type!=='INSERT'||body.schema!=='private'||typeof record.recipient_user_id!=='string'||!record.recipient_user_id)return null;
    const notice=Number(record.id);if(!Number.isSafeInteger(notice)||notice<=0||![18,19].includes(Number(record.stage)))return null;
    try{const allowed=await rest('rpc/admin_payment_reminder_push_current_v1',{method:'POST',body:JSON.stringify({p_user:record.recipient_user_id,p_notice:notice})});if(allowed!==true)return null;}catch{return null;}
    return {title:'Jednorazové platby',body:'Dnešné platby ešte nie sú uzavreté. Skontrolujte spôsob úhrady v admine.',tag:'payment-reminder-'+notice,recipientUserId:String(record.recipient_user_id),audience:'admin',ttl:900,adminUrl:'/?workspace=chvostikovo&open=payments'};
  }
  if (table === "gradebook_review_notice_v3") {
    if(Deno.env.get('GRADEBOOK_REVIEW_REMINDER_PILOT_ENABLED')!=='true'||body.type!=='INSERT'||body.schema!=='private'||typeof record.recipient_user_id!=='string'||!record.recipient_user_id)return null;
    const notice=Number(record.id);if(!Number.isSafeInteger(notice)||notice<=0)return null;
    try{const allowed=await rest('rpc/admin_gradebook_review_push_current_v3',{method:'POST',body:JSON.stringify({p_user:record.recipient_user_id,p_notice:notice})});if(allowed!==true)return null;}catch{return null;}
    return {title:'Žiacka knižka',body:'Skontrolujte dnešné zápisy. Ak nič nezmeníte, zverejnia sa automaticky po 17:15.',tag:'gradebook-review-'+notice,recipientUserId:String(record.recipient_user_id),audience:'admin',ttl:900,adminUrl:'/?workspace=chvostikovo&open=gradebook'};
  }
  if (table === "portal_notifications") {
    if (record.notification_type === 'gradebook_entry') {
      if(Deno.env.get('GRADEBOOK_PILOT_NOTIFICATIONS_ENABLED')!=='true'||body.type!=='INSERT'||record.entity_type!=='gradebook_visit')return null;
      const visit=Number(record.entity_id);
      if(!Number.isSafeInteger(visit)||visit<=0||typeof record.recipient_user_id!=='string'||!record.recipient_user_id)return null;
      try{
        const allowed=await rest('rpc/portal_gradebook_push_current_v1',{method:'POST',body:JSON.stringify({p_user:record.recipient_user_id,p_visit:visit,p_event_key:record.event_key})});
        if(allowed!==true)return null;
      }catch{return null;}
      let gradebookBody='V žiackej knižke pribudol nový zápis.';
      if(Deno.env.get('GRADEBOOK_DEFAULT_BEES_PUSH_ENABLED')==='true')try{
        const summary=await rest('rpc/portal_gradebook_push_summary_v3',{method:'POST',body:JSON.stringify({p_user:record.recipient_user_id,p_visit:visit,p_event_key:record.event_key})}) as Json|null;
        if(summary&&Number.isSafeInteger(summary.bees)&&Number.isSafeInteger(summary.pigs)&&Number(summary.bees)>=0&&Number(summary.pigs)>=0)gradebookBody='V žiackej knižke pribudol zápis z dnešnej návštevy. Včielky: '+summary.bees+' · Prasiatka: '+summary.pigs+'. '+(Number(summary.pigs)>0?'Pozrite si, prečo.':'Pozrite si, ako sa vášmu psíkovi darilo.');
      }catch{/* Existing authorized generic message remains the safe fallback. */}
      return {title:'Chvostíkovo',body:gradebookBody,tag:'portal-'+id,
        recipientUserId:String(record.recipient_user_id),audience:'customer',customerUrl:customerNotificationUrlV363(record)};
    }

    if(record.notification_type==='prevention_repeat'){
      if(Deno.env.get('PASSPORT_PREVENTION_V2_REMINDERS_ENABLED')!=='true'||body.type!=='INSERT'||record.entity_type!=='dog')return null;
      try{const allowed=await rest('rpc/portal_prevention_push_current_v2',{method:'POST',body:JSON.stringify({p_user:record.recipient_user_id,p_dog:record.entity_id,p_event:record.event_key})});if(allowed!==true)return null;}catch{return null;}
      return {title:'Chvostíkovo',body:'Máte pripomienku k preukazu psíka.',tag:'portal-'+id,recipientUserId:String(record.recipient_user_id),audience:'customer',customerUrl:'/'};
    }
    if (["vet_appointment_before","vet_appointment_vaccination"].includes(String(record.notification_type))) {
      if (Deno.env.get("PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED") !== "true" || body.type!=="INSERT" || record.entity_type!=="dog") return null;
      try {
        const allowed=await rest("rpc/portal_vet_appointment_push_current_v1",{method:"POST",body:JSON.stringify({p_user_id:record.recipient_user_id,p_dog_id:record.entity_id,p_event_key:record.event_key})});
        if(allowed!==true)return null;
      }catch{return null;}
    }
    const isAdminMessage = ["customer_message_admin", "taxi_cancelled_admin", "app_diagnostics_admin"].includes(String(record.notification_type));
    const isCustomerMessage = record.notification_type === "staff_message_customer";
    const notificationBody = isCustomerMessage ? customerMessagePreviewV364(record.body) : String(record.push_body || record.body || "Máte nové upozornenie.");
    const isTaxiInterest = isAdminMessage && notificationBody.toLocaleLowerCase("sk-SK").includes("doplnenie taxi");
    return {
      title: isCustomerMessage ? "Chvostíkovo" : isTaxiInterest ? "Nová žiadosť o taxi" : String(record.push_title || record.title || "Chvostíkovo"),
      body: notificationBody,
      tag: `portal-${id}`,
      recipientUserId: String(record.recipient_user_id || ""),
      audience: isAdminMessage ? "admin" : "customer",
      // Route only from trusted notification metadata; never from message content.
      customerUrl: customerNotificationUrlV363(record),
    };
  }

  return null;
}


function bratislavaParts() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bratislava",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  return Object.fromEntries(parts.map((part) => [part.type, part.value])) as Record<string, string>;
}

function adminTaxiLabel(mode: unknown) {
  const value = String(mode || "").trim().toLowerCase();
  if (["pickup_dropoff", "do/zo", "do-zo"].includes(value)) return "vyzdvihnutie aj dovoz domov";
  if (["pickup", "do", "one_way"].includes(value)) return "vyzdvihnutie";
  if (value === "dropoff") return "dovoz domov";
  return value && value !== "none" ? value : "";
}

async function dispatchAdminDailySummary(body: Json) {
  const now = bratislavaParts();
  const day = `${now.year}-${now.month}-${now.day}`;
  const force = body.force === true;

  if (!force && (now.hour !== "06" || now.minute !== "15")) {
    return { sent: 0, removed: 0, ignored: true, reason: "outside_0615" };
  }

  if (!force) {
    const existing = await rest(`admin_daily_push_log?day=eq.${encodeURIComponent(day)}&select=day&limit=1`);
    if (Array.isArray(existing) && existing.length) {
      return { sent: 0, removed: 0, ignored: true, reason: "already_sent" };
    }
  }

  const reservations = await rest(
    `reservations?reservation_date=eq.${encodeURIComponent(day)}&status=eq.booked&select=id,dog_id,taxi_mode,taxi_service`
  );
  const rows = Array.isArray(reservations) ? reservations : [];
  const dogIds = [...new Set(rows.map((row) => Number(row.dog_id)).filter((id) => Number.isFinite(id) && id > 0))];
  const dogs = dogIds.length
    ? await rest(`dogs?id=in.(${dogIds.join(",")})&select=id,name`)
    : [];
  const dogNames = new Map((Array.isArray(dogs) ? dogs : []).map((dog) => [Number(dog.id), String(dog.name || "Psík")]));

  const taxiRows = rows
    .map((row) => ({
      name: dogNames.get(Number(row.dog_id)) || "Psík",
      mode: adminTaxiLabel(row.taxi_mode || row.taxi_service),
    }))
    .filter((row) => row.mode);

  const dogCount = rows.length;
  const taxiText = taxiRows.length
    ? ` Taxi: ${taxiRows.map((row) => `${row.name} – ${row.mode}`).join(", ")}.`
    : "";
  const message = {
    title: "Dobré ráno z Chvostíkova 🐾",
    body: `Dnes máte v škôlke ${dogCount} psíkov.${taxiText} Prajeme pekný deň!`,
    tag: `admin-daily-summary-${day}`,
  };

  const subscriptions = await rest("admin_push_subscriptions?active=eq.true&select=id,user_id,endpoint,p256dh,auth");
  const adminBadge=await adminBadgeForExistingPush(Array.isArray(subscriptions)?subscriptions:[]);
  let sent = 0;
  let removed = 0;
  const payload = JSON.stringify({
    ...message,
    badge: "/notification-badge.png?v=20260917-push",
    data: { url: "/" },
  });

  for (const row of Array.isArray(subscriptions) ? subscriptions : []) {
    try {
      await webpush.sendNotification({
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      }, adminBadge?.users.has(String(row.user_id)) ? JSON.stringify({...JSON.parse(payload),...adminBadge.badge}) : payload, { TTL: 21600, urgency: "normal" });
      sent += 1;
    } catch (error) {
      const status = Number((error as { statusCode?: number }).statusCode || 0);
      if (status === 404 || status === 410) {
        await rest(`admin_push_subscriptions?id=eq.${encodeURIComponent(String(row.id))}`, { method: "DELETE" });
        removed += 1;
      } else {
        console.error("Daily summary push failed", status, error instanceof Error ? error.message : String(error));
      }
    }
  }

  if (!force) {
    await rest("admin_daily_push_log?on_conflict=day", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        day,
        sent_at: new Date().toISOString(),
        sent_count: sent,
        dog_count: dogCount,
        taxi_count: taxiRows.length,
      }),
    });
  }

  return { sent, removed, ignored: false, day, dog_count: dogCount, taxi_count: taxiRows.length };
}


async function dispatchMarketingPreview(body: Json) {
  const day = String(body.report_date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw new Error("Invalid report date");
  }
  const publications = await rest(
    "admin_marketing_report_publications?report_date=eq." + encodeURIComponent(day) + "&select=report_date,snapshot&limit=1"
  ) as Array<Json>;
  if (!Array.isArray(publications) || !publications.length) {
    throw new Error("Marketing report is not published");
  }
  const snap = (publications[0].snapshot || {}) as Json;
  const owners = await rest("staff?active=eq.true&role=eq.owner&select=user_id") as Array<Json>;
  const allowed = new Set((Array.isArray(owners) ? owners : []).map(row => String(row.user_id)));
  const all = await rest("admin_push_subscriptions?active=eq.true&select=id,user_id,endpoint,p256dh,auth") as Array<Json>;
  const subscriptions = (Array.isArray(all) ? all : []).filter(row => allowed.has(String(row.user_id)));
  const web = Number(snap.web_openings || 0);
  const paid = Number(snap.web_meta_paid || 0);
  const spend = Number(snap.meta_spend_eur || 0);
  const links = Number(snap.meta_link_clicks || 0);
  const metaDay = String(snap.meta_day || "posledný import");
  const content = JSON.stringify({
    title: "Nový marketingový report 📊",
    body: "Dnes: " + web + " otvorení webu, " + paid + " z platených Meta odkazov. Meta " +
      metaDay + ": " + spend.toFixed(2).replace(".", ",") + " €, " + links + " klikov na web.",
    tag: "chv-marketing-preview-" + day,
    badge: "/notification-badge.png?v=20260917-push",
    data: { url: "/#kampane-report-" + day },
  });
  let sent = 0, removed = 0, failed = 0;
  for (const row of subscriptions) {
    try {
      await webpush.sendNotification({
        endpoint: String(row.endpoint),
        keys: { p256dh: String(row.p256dh), auth: String(row.auth) },
      }, content, { TTL: 21600, urgency: "high" });
      sent++;
    } catch(error) {
      const status = Number((error as { statusCode?: number }).statusCode || 0);
      if (status === 404 || status === 410) {
        await rest("admin_push_subscriptions?id=eq." + encodeURIComponent(String(row.id)), { method: "DELETE" });
        removed++;
      } else {
        failed++;
        console.error("Marketing report push failed", status, error instanceof Error ? error.message : String(error));
      }
    }
  }
  return { sent, removed, failed, targeted: subscriptions.length, day, audience: "owner" };
}

// Called only when a customer push is being sent, never by a polling loop.
async function customerUnreadBadgeCountV186(userId: string) {
  const conversations = await rest('portal_conversations?customer_user_id=eq.'
    + encodeURIComponent(userId) + '&select=id&limit=1') as Array<Json>;
  const conversationId = conversations.length ? Number(conversations[0].id) : null;
  const [messages, notices] = await Promise.all([
    conversationId
      ? rest('portal_messages?conversation_id=eq.' + conversationId
          + '&sender_role=eq.staff&read_at=is.null&select=id&limit=1000') as Promise<Array<Json>>
      : Promise.resolve([] as Array<Json>),
    rest('portal_notifications?recipient_user_id=eq.' + encodeURIComponent(userId)
      + '&read_at=is.null&select=notification_type,visible_from,visible_until&limit=1000') as Promise<Array<Json>>,
  ]);
  const todayParts = bratislavaParts();
  const today = todayParts.year + '-' + todayParts.month + '-' + todayParts.day;
  const excluded = new Set(['staff_message_customer','customer_message_admin','pass_request_admin',
    'pass_interest_registered','weekly_booking_reminder','weekly_booking_reminder_test']);
  const currentNotices = notices.filter(n => {
    if(excluded.has(String(n.notification_type || '')))return false;
    if(n.visible_from && String(n.visible_from) > today)return false;
    if(n.visible_until && String(n.visible_until) < today)return false;
    return true;
  });
  return messages.length + currentNotices.length;
}


type AdminBadge = { badgeCount: number; badgeComputedAt: string };
async function adminBadgeRows(path: string, signal?:AbortSignal): Promise<Array<Json>> {
  const size=250, results: Array<Json>=[];
  for(let offset=0;offset<5000;offset+=size){
    const rows=await rest(path+'&limit='+size+'&offset='+offset,{signal});
    if(!Array.isArray(rows))throw new Error('Invalid admin badge query response');
    results.push(...rows);
    if(rows.length<size)return results;
  }
  throw new Error('Admin badge query exceeded safety bound');
}
function adminPendingBookingGroups(rows:Array<Json>):number {
  const units=new Map<string,{kind:string;account:string;dogs:Set<number>}>();
  for(const row of rows){
    if(row.status!=='pending'&&row.taxi_change_status!=='pending')continue;
    const kind=row.taxi_change_status==='pending'?'taxi':'booking';
    const dog=row.dog as Json|undefined, owner=dog?.owner_id;
    const account=row.user_id?String(row.user_id)+':'+(owner?String(owner):'account'):'dog:'+row.dog_id;
    const key=JSON.stringify([kind,account,row.reservation_date,kind==='taxi'?row.id:'']);
    if(!units.has(key))units.set(key,{kind,account,dogs:new Set<number>()});
    units.get(key)!.dogs.add(Number(row.dog_id));
  }
  return new Set([...units.values()].map(({kind,account,dogs})=>JSON.stringify([kind,account,kind==='taxi'?[...dogs].sort((a,b)=>a-b):[]]))).size;
}
async function adminBadgeSnapshot(signal=AbortSignal.timeout(3000)): Promise<AdminBadge> {
  const badgeComputedAt=new Date().toISOString();
  const [unread,bookings,vaccines]=await Promise.all([
    adminBadgeRows('portal_messages?sender_role=eq.customer&read_at=is.null&select=id&order=id.asc',signal),
    adminBadgeRows('customer_booking_requests?or=(status.eq.pending,taxi_change_status.eq.pending)&select=id,user_id,dog_id,reservation_date,status,taxi_change_status,dog:dogs!customer_booking_requests_dog_id_fkey(owner_id)&order=id.asc',signal),
    adminBadgeRows('portal_vaccination_review_events_v234?review_status=eq.pending&select=id,dog:dogs!inner(id)&order=id.asc',signal)
  ]);
  return {badgeCount:unread.length+adminPendingBookingGroups(bookings)+Math.min(vaccines.length,50),badgeComputedAt};
}
async function adminBadgeForExistingPush(rows:Array<Json>):Promise<{badge:AdminBadge;users:Set<string>}|null>{
  if(!rows.length)return null;
  try {
    const signal=AbortSignal.timeout(1500);
    const [badge,staff]=await Promise.all([adminBadgeSnapshot(signal),adminBadgeRows('staff?active=eq.true&select=user_id&order=user_id.asc',signal)]);
    return {badge,users:new Set(staff.map(row=>String(row.user_id)))};
  }catch(_){console.error('Admin badge count unavailable');return null;}
}

async function dispatch(body: Json) {
  const message = await messageForWebhook(body);
  if (!message) return { sent: 0, removed: 0, ignored: true };
  const customer = message.audience === "customer";
  if (customer && !message.recipientUserId) return { sent: 0, removed: 0, ignored: true };
  const subscriptionTable = customer ? "portal_push_subscriptions" : "admin_push_subscriptions";
  const userFilter = message.recipientUserId ? `&user_id=eq.${encodeURIComponent(message.recipientUserId)}` : "";
  const rows = await rest(`${subscriptionTable}?active=eq.true${userFilter}&select=id,user_id,endpoint,p256dh,auth`);
  let sent = 0;
  let removed = 0;
  let badgeCount: number | null = null;
  if(customer && Array.isArray(rows) && rows.length) {
    try { badgeCount = await customerUnreadBadgeCountV186(String(message.recipientUserId)); }
    catch(error) { console.error('Customer unread badge query failed',error instanceof Error ? error.message : String(error)); }
  }
  const adminBadge=customer?null:await adminBadgeForExistingPush(Array.isArray(rows)?rows:[]);
  const payload = JSON.stringify({
    ...message,
    ...(badgeCount === null ? {} : { badgeCount, badgeComputedAt: new Date().toISOString() }),
    badge: "/notification-badge.png?v=20260917-push",
    data: { url: customer ? ("customerUrl" in message ? message.customerUrl : "/") : ("adminUrl" in message && ["/?workspace=chvostikovo&open=gradebook","/?workspace=chvostikovo&open=payments"].includes(String(message.adminUrl)) ? message.adminUrl : "/") },
  });

  for (const row of Array.isArray(rows) ? rows : []) {
    try {
      await webpush.sendNotification({
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      }, adminBadge?.users.has(String(row.user_id)) ? JSON.stringify({...JSON.parse(payload),...adminBadge.badge}) : payload, { TTL: "ttl" in message&&message.ttl===900?900:86400, urgency: "high" });
      sent += 1;
    } catch (error) {
      const status = Number((error as { statusCode?: number }).statusCode || 0);
      if (status === 404 || status === 410) {
        await rest(`${subscriptionTable}?id=eq.${encodeURIComponent(String(row.id))}`, { method: "DELETE" });
        removed += 1;
      } else {
        console.error("Push delivery failed", status, error instanceof Error ? error.message : String(error));
      }
    }
  }
  let nativeSent = 0;
  try { nativeSent = (await dispatchNative(message, SUPABASE_URL, SERVICE_KEY)).sent; }
  catch { console.error("Native push dispatch unavailable"); }
  return { sent, removed, nativeSent, ignored: false };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return response({ error: "Server configuration missing" }, 500);

  try {
    await ensurePushRuntime();
    const body = await req.json().catch(() => ({})) as Json;
    if (req.headers.get("x-push-secret") === WEBHOOK_SECRET) {
      if (body.action === "daily_summary") return response(await dispatchAdminDailySummary(body));
      if (body.action === "marketing_report_preview") return response(await dispatchMarketingPreview(body));
      return response(await dispatch(body));
    }

    const audience = body.audience === "customer" ? "customer" : "admin";
    const userId = audience === "customer" ? await requireUser(req) : await requireStaff(req);
    if(audience==='customer'){const denied=await securityAccessV336(req,SUPABASE_URL,SERVICE_KEY,CORS);if(denied)return denied;const limited=await securityLimitV336(req,'push_user',userId,SUPABASE_URL,SERVICE_KEY,CORS);if(limited)return limited;}
    const subscriptionTable = audience === "customer" ? "portal_push_subscriptions" : "admin_push_subscriptions";
    const action = String(body.action || "subscribe");
    if(action==="admin_badge_snapshot")return audience==="admin" ? response(await adminBadgeSnapshot()) : response({error:"Not allowed"},403);
    if (action === "unsubscribe") {
      const endpoint = String(body.endpoint || "");
      if (endpoint) {
        await rest(`${subscriptionTable}?user_id=eq.${encodeURIComponent(userId)}&endpoint=eq.${encodeURIComponent(endpoint)}`, { method: "DELETE" });
      }
      return response({ ok: true, subscribed: false });
    }

    const subscription = (body.subscription && typeof body.subscription === "object" ? body.subscription : {}) as Json;
    const keys = (subscription.keys && typeof subscription.keys === "object" ? subscription.keys : {}) as Json;
    const endpoint = String(subscription.endpoint || "");
    const p256dh = String(keys.p256dh || "");
    const auth = String(keys.auth || "");
    if (!endpoint.startsWith("https://") || !p256dh || !auth) throw new Error("Neplatný push odber.");

    const saved = await rest(`${subscriptionTable}?on_conflict=endpoint`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({
        user_id: userId,
        endpoint,
        p256dh,
        auth,
        active: true,
        user_agent: String(req.headers.get("user-agent") || "").slice(0, 500),
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    });
    return response({ ok: true, subscribed: true, id: Array.isArray(saved) ? saved[0]?.id : null });
  } catch (error) {
    console.error(error);
    return response({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});
