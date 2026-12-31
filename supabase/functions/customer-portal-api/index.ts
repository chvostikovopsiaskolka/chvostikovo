import {verifiedJpeg, PROFILE_JPEG_BYTES, VACCINE_JPEG_BYTES, boundedBody, BodyLimitError} from "./upload-image-guard.ts";
import {securityLimitV336,securityAccessV336} from "./security-v336.ts";
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

type Json = Record<string, unknown>;
const DOG_ROSTER_CONSENT_VERSION = '2026-09-09';

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function fail(message: string, status = 400) {
  return json({ error: message }, status);
}

function cleanText(value: unknown, max = 500) {
  const valueText = String(value ?? '').trim();
  return valueText ? valueText.slice(0, max) : null;
}

function normalizePhone(value: unknown) {
  let phone = String(value ?? '').trim().replace(/[\s()-]/g, '').replace(/^00/, '+');
  if (/^09\d{8}$/.test(phone)) phone = '+421' + phone.slice(1);
  return /^\+[1-9]\d{8,14}$/.test(phone) ? phone : null;
}

function validIsoDate(value: unknown) {
  const valueText = String(value ?? '');
  return /^\d{4}-\d{2}-\d{2}$/.test(valueText) ? valueText : null;
}

function inFilter(values: Array<string | number>) {
  return 'in.(' + values.map((value) => String(value).replace(/,/g, '\\,')).join(',') + ')';
}

async function rest(
  path: string,
  options: { method?: string; body?: unknown; prefer?: string; token?: string } = {},
) {
  const headers: Record<string, string> = {
    apikey: SERVICE_KEY,
    Authorization: 'Bearer ' + (options.token || SERVICE_KEY),
    'Content-Type': 'application/json',
  };
  if (options.prefer) headers.Prefer = options.prefer;
  const response = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const responseText = await response.text();
  let data: unknown = null;
  try { data = responseText ? JSON.parse(responseText) : null; } catch { data = responseText; }
  if (!response.ok) {
    const detail = typeof data === 'object' && data
      ? String((data as Json).message || (data as Json).error || response.status)
      : String(data || response.status);
    throw new Error(detail);
  }
  return data;
}

async function getUser(req: Request) {
  const auth = req.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) throw new Error('Najprv sa prihláste.');
  const token = auth.slice(7).trim();
  const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + token },
  });
  if (!response.ok) throw new Error('Prihlásenie vypršalo. Prihláste sa znova.');
  const user = await response.json();
  return { user, token };
}

async function isStaff(userId: string) {
  const rows = await rest('staff?user_id=eq.' + encodeURIComponent(userId) + '&active=eq.true&select=user_id');
  return Array.isArray(rows) && rows.length > 0;
}

async function linkedOwnerIds(userId: string) {
  const rows = await rest(
    'customer_owner_links?user_id=eq.' + encodeURIComponent(userId) + '&select=owner_id',
  ) as Array<{ owner_id: number }>;
  return rows.map((row) => Number(row.owner_id));
}

async function linkedDogs(userId: string) {
  const links = await rest('customer_owner_links?user_id=eq.'+encodeURIComponent(userId)+'&select=owner_id,allowed_dog_ids') as Array<Json>;
  if (!links.length) return [];
  const ownerIds = links.map(row=>Number(row.owner_id));
  const rows = await rest('dogs?owner_id='+encodeURIComponent(inFilter(ownerIds))+'&select=id,owner_id,name,customer_name,age_text,birth_date,breed,weight_kg,sex,neutered,allergies,temperament,default_entry_type,legacy_total_visits,active,booking_late_exception,photo_path,photo_updated_at,share_name_photo,share_name_photo_at,share_name_photo_version&order=name.asc') as Array<Json>;
  return rows.filter(dog=>links.some(link=>Number(link.owner_id)===Number(dog.owner_id) && (link.allowed_dog_ids==null || (Array.isArray(link.allowed_dog_ids)&&link.allowed_dog_ids.map(Number).includes(Number(dog.id))))));
}

async function signedPhotoUrl(pathValue: unknown, expiresIn = 3600) {
  const path = cleanText(pathValue, 500);
  if (!path) return null;
  const objectPath = path.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(
    SUPABASE_URL + '/storage/v1/object/sign/dog-profile-photos/' + objectPath,
    {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: 'Bearer ' + SERVICE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn }),
    },
  );
  if (!response.ok) return null;
  const result = await response.json().catch(() => ({})) as Json;
  const signed = String(result.signedURL || result.signedUrl || '');
  if (!signed) return null;
  return signed.startsWith('http') ? signed : SUPABASE_URL + '/storage/v1' + signed;
}

async function getAppSetting(key: string) {
  const rows = await rest(
    'app_settings?setting_key=eq.' + encodeURIComponent(key) + '&select=setting_value&limit=1',
  ) as Array<Json>;
  return cleanText(rows[0]?.setting_value, 500);
}

async function staffChatPhotoUrl() {
  const path = await getAppSetting('chat_staff_photo_path');
  return path ? await signedPhotoUrl(path, 86400) : null;
}

async function uploadStaffChatPhoto(payload: Json) {
  const bytes = await verifiedJpeg(payload.image_data, PROFILE_JPEG_BYTES);

  const previousPath = await getAppSetting('chat_staff_photo_path');
  const path = 'staff/chat/' + crypto.randomUUID() + '.jpg';
  const objectPath = path.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(
    SUPABASE_URL + '/storage/v1/object/dog-profile-photos/' + objectPath,
    {
      method:'POST',
      headers:{
        apikey:SERVICE_KEY,
        Authorization:'Bearer ' + SERVICE_KEY,
        'Content-Type':'image/jpeg',
        'Cache-Control':'3600',
        'x-upsert':'false',
      },
      body:bytes,
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error('Fotografiu sa nepodarilo uložiť: ' + detail.slice(0, 180));
  }

  const updatedAt = new Date().toISOString();
  try {
    await rest('app_settings?on_conflict=setting_key', {
      method:'POST',
      prefer:'resolution=merge-duplicates,return=representation',
      body:{setting_key:'chat_staff_photo_path',setting_value:path,updated_at:updatedAt},
    });
  } catch (error) {
    await removeProfilePhoto(path);
    throw error;
  }
  if (previousPath && previousPath !== path && previousPath.startsWith('staff/chat/')) await removeProfilePhoto(previousPath);
  return {photo_path:path,photo_url:await signedPhotoUrl(path,86400),updated_at:updatedAt};
}

async function withSignedPhotos(rows: Array<Json>, userId?: string) {
  const photos = userId && rows.length ? await rest('customer_dog_photos?user_id=eq.' + encodeURIComponent(userId) + '&dog_id=' + encodeURIComponent(inFilter(rows.map(row => Number(row.id)))) + '&select=dog_id,photo_path,updated_at') as Array<Json> : [];
  const own = new Map(photos.map(photo => [Number(photo.dog_id), photo]));
  return await Promise.all(rows.map(async (row) => {
    const personal = own.get(Number(row.id));
    const path = personal ? personal.photo_path : row.photo_path;
    return {...row, photo_path: path, photo_updated_at: personal ? personal.updated_at : row.photo_updated_at,
      personal_photo: !!personal, photo_url: await signedPhotoUrl(path)};
  }));
}

async function signedVaccinationProofUrl(pathValue: unknown, expiresIn = 3600) {
  const path = cleanText(pathValue, 500);
  if (!path) return null;
  const objectPath = path.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(
    SUPABASE_URL + '/storage/v1/object/sign/vaccination-proof-photos/' + objectPath,
    {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: 'Bearer ' + SERVICE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn }),
    },
  );
  if (!response.ok) return null;
  const result = await response.json().catch(() => ({})) as Json;
  const signed = String(result.signedURL || result.signedUrl || '');
  if (!signed) return null;
  return signed.startsWith('http') ? signed : SUPABASE_URL + '/storage/v1' + signed;
}

async function withSignedVaccinationProofs(rows: Array<Json>) {
  return await Promise.all(rows.map(async (row) => ({
    ...row,
    image_url: await signedVaccinationProofUrl(row.storage_path),
  })));
}

function localDateIso() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return String(value.year) + '-' + String(value.month) + '-' + String(value.day);
}

function addDays(iso: string, days: number) {
  const date = new Date(iso + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function bookingHistoryWindowV268(today = localDateIso()) {
  const weekday = new Date(today + 'T12:00:00Z').getUTCDay();
  const monday = addDays(today, weekday === 0 ? -6 : 1 - weekday);
  return {from:addDays(monday,-7),to:addDays(monday,6)};
}

function nextMonday() {
  const today = localDateIso();
  const day = new Date(today + 'T12:00:00Z').getUTCDay();
  const mondayOffset = ((8 - day) % 7) || 7;
  return addDays(today, mondayOffset);
}

async function ensureProfile(user: Json) {
  const userId = String(user.id);
  let rows = await rest(
    'customer_profiles?user_id=eq.' + encodeURIComponent(userId) + '&select=*',
  ) as Array<Json>;
  if (rows.length) return rows[0];

  const metadata = (user.user_metadata || {}) as Json;
  const payload = {
    user_id: userId,
    email: cleanText(user.email, 320),
    full_name: cleanText(metadata.full_name, 120),
    phone: normalizePhone(metadata.phone),
    status: 'pending',
  };
  rows = await rest('customer_profiles?on_conflict=user_id', {
    method: 'POST',
    body: payload,
    prefer: 'resolution=merge-duplicates,return=representation',
  }) as Array<Json>;
  return rows[0] || payload;
}

async function ensureDogSubmission(user: Json) {
  const userId = String(user.id);
  const metadata = (user.user_metadata || {}) as Json;
  const dogName = cleanText(metadata.dog_name, 100);
  if (!dogName) return;

  const [links, submissions] = await Promise.all([
    rest('customer_owner_links?user_id=eq.' + encodeURIComponent(userId) + '&select=owner_id'),
    rest('customer_dog_submissions?user_id=eq.' + encodeURIComponent(userId) + '&status=' + encodeURIComponent('in.(pending,approved)') + '&select=id,status,linked_dog_id&limit=10'),
  ]);
  if (Array.isArray(submissions) && submissions.length) return;

  const ownerIds = (Array.isArray(links) ? links : [])
    .map((row: Json) => Number(row.owner_id))
    .filter((id: number) => Number.isFinite(id) && id > 0);
  if (ownerIds.length) {
    const dogs = await rest(
      'dogs?owner_id=' + encodeURIComponent(inFilter(ownerIds)) + '&active=eq.true&select=id&limit=1',
    ) as Array<Json>;
    if (dogs.length) return;
  }

  await rest('customer_dog_submissions', {
    method: 'POST',
    body: { user_id: userId, dog_name: dogName, status: 'pending' },
  });
}

function nextWeekdays(startIso: string, count: number) {
  const values: string[] = [];
  let cursor = startIso;
  while (values.length < count) {
    const day = new Date(cursor + 'T12:00:00Z').getUTCDay();
    if (day >= 1 && day <= 5) values.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return values;
}

async function rosterPhotoPaths(rows: Array<Json>, viewerId?: string, viewerDogIds = new Set<number>(), ownerLinks?: Array<Json>) {
  const paths = new Map<number,unknown>(rows.map(dog => [Number(dog.id),dog.photo_path]));
  const missing = rows.filter(dog => (dog.share_name_photo === true || viewerDogIds.has(Number(dog.id))) && dog.owner_id);
  if (!missing.length) return paths;
  const [photos,links] = await Promise.all([
    rest('customer_dog_photos?dog_id=' + encodeURIComponent(inFilter(missing.map(dog => Number(dog.id)))) + '&select=dog_id,user_id,photo_path'),
    ownerLinks ? Promise.resolve(ownerLinks) : rest('customer_owner_links?owner_id=' + encodeURIComponent(inFilter([...new Set(missing.map(dog => Number(dog.owner_id)))])) + '&select=user_id,owner_id,allowed_dog_ids'),
  ]) as [Array<Json>,Array<Json>];
  const userIds = [...new Set(links.map(link => String(link.user_id)))];
  const profiles = userIds.length ? await rest('customer_profiles?user_id=' + encodeURIComponent(inFilter(userIds)) + '&select=user_id,created_at&order=created_at.asc,user_id.asc') as Array<Json> : [];
  for (const dog of missing) {
    const owners = new Set(links.filter(link => Number(link.owner_id) === Number(dog.owner_id) && (link.allowed_dog_ids==null || (link.allowed_dog_ids as number[]||[]).map(Number).includes(Number(dog.id)))).map(link => String(link.user_id)));
    const primary = profiles.find(profile => owners.has(String(profile.user_id)));
    const primaryPhoto = primary && photos.find(photo => Number(photo.dog_id) === Number(dog.id) && String(photo.user_id) === String(primary.user_id) && photo.photo_path);
    // Other customers see the first registered owner's current photo, never the partner's.
    paths.set(Number(dog.id),primaryPhoto ? primaryPhoto.photo_path : dog.photo_path);
    if (viewerId && viewerDogIds.has(Number(dog.id))) {
      const ownPhoto = photos.find(photo => Number(photo.dog_id) === Number(dog.id) && String(photo.user_id) === viewerId && photo.photo_path);
      paths.set(Number(dog.id),ownPhoto ? ownPhoto.photo_path : dog.photo_path);
    }
  }
  return paths;
}

async function availabilityRows(path: string) {
  const rows: Array<Json> = [];
  for (let offset=0; ; offset+=500) {
    const page=await rest(path+'&order=reservation_date.asc,id.asc&limit=500&offset='+offset) as Array<Json>;
    if(!Array.isArray(page))throw new Error('Dostupnosť miest sa nepodarilo načítať.');
    rows.push(...page);if(page.length<500)return rows;
  }
}
function availabilityDates(today: string) {
  const weekday = new Date(today + 'T12:00:00Z').getUTCDay();
  const firstMonday = addDays(today, weekday === 0 ? 1 : 1 - weekday);
  const [year, month] = today.split('-').map(Number);
  const endDate = new Date(Date.UTC(year, month + 1, 0, 12)).toISOString().slice(0, 10);
  return nextWeekdays(firstMonday, 50).filter(date => date <= endDate);
}

function classmateDates(today: string, dates = availabilityDates(today)) {
  return new Set(dates.filter(date=>date<=addDays(today,21)).slice(0,20));
}

async function getAvailability(userId: string, linkedDogRows?: Array<Json>) {
  const today = localDateIso();
  const dates = availabilityDates(today);
  // Read only January opening overrides, never extend availability or the reservation horizon.
  const openingPreviewDates = today >= '2026-11-27' && today < '2027-01-01' ? nextWeekdays('2027-01-01', 23).filter(date => date < '2027-02-01') : [];
  const openingSettingsEnd = openingPreviewDates.length ? openingPreviewDates[openingPreviewDates.length - 1] : dates[dates.length - 1];
  const rosterDates = classmateDates(today, dates);
  const monday = dates[0];
  const friday = dates[dates.length - 1];
  const results = await Promise.all([
    availabilityRows('reservations?reservation_date=gte.' + monday + '&reservation_date=lte.' + friday + '&status=in.(booked,attended)&select=id,reservation_date,dog_id'),
    availabilityRows('customer_booking_requests?reservation_date=gte.' + monday + '&reservation_date=lte.' + friday + '&status=eq.pending&select=id,reservation_date'),
    rest('portal_day_settings?day=gte.' + monday + '&day=lte.' + openingSettingsEnd + '&select=day,capacity,bookings_open,note'),
    linkedDogRows ? Promise.resolve(linkedDogRows) : linkedDogs(userId),
    rest('customer_booking_requests?user_id=eq.' + encodeURIComponent(userId) + '&reservation_date=gte.' + monday + '&reservation_date=lte.' + friday + '&status=eq.approved&select=reservation_date'),
    getAppSetting('daycare_default_capacity'),
  ]);
  const reservations = results[0] as Array<{ reservation_date: string; dog_id: number }>;
  const pending = results[1] as Array<{ reservation_date: string }>;
  const settings = results[2] as Array<Json>;
  const ownDogs = results[3] as Array<Json>;
  const approvedRequests = results[4] as Array<{ reservation_date: string }>;
  const ownDogIds = new Set(ownDogs.map((dog) => Number(dog.id)));
  const rosterDogIds = [...new Set(reservations.filter(row=>rosterDates.has(row.reservation_date)).map((row) => Number(row.dog_id)).filter(Boolean))];
  const rosterDogs = rosterDogIds.length
    ? await rest(
      'dogs?id=' + encodeURIComponent(inFilter(rosterDogIds)) +
      '&select=id,owner_id,name,customer_name,sex,active,photo_path,photo_updated_at,share_name_photo,share_name_photo_at',
    ) as Array<Json>
    : [];
  const rosterDogMap = new Map(rosterDogs.map((dog) => [Number(dog.id), dog]));
  // Roster-only visibility: an active dog without a linked portal account and
  // without a previous visibility decision may appear by name, never by photo.
  // A customer link ends this temporary rule automatically; the existing
  // onboarding then asks the linked owner to opt in (or decline).
  const rosterOwnerIds = [...new Set(rosterDogs.map((dog) => Number(dog.owner_id)).filter(Boolean))];
  const rosterOwnerLinks = rosterOwnerIds.length
    ? await rest('customer_owner_links?owner_id=' + encodeURIComponent(inFilter(rosterOwnerIds)) +
        '&select=user_id,owner_id,allowed_dog_ids') as Array<Json>
    : [];
  const rosterAutoNameV389 = (dog: Json | undefined) => !!dog
    && dog.active === true
    && dog.share_name_photo === false
    && dog.share_name_photo_at == null
    && !rosterOwnerLinks.some((link) =>
      Number(link.owner_id) === Number(dog.owner_id)
      && (link.allowed_dog_ids == null
        || (Array.isArray(link.allowed_dog_ids)
          && link.allowed_dog_ids.map(Number).includes(Number(dog.id)))));
  const publicPhotoPaths = await rosterPhotoPaths(rosterDogs,userId,ownDogIds,rosterOwnerLinks);
  const publicPhotoUrls = new Map<number,Promise<string|null>>();
  const rosterPhotoUrl = (dogId: number) => {
    if (!publicPhotoUrls.has(dogId)) publicPhotoUrls.set(dogId,signedPhotoUrl(publicPhotoPaths.get(dogId)));
    return publicPhotoUrls.get(dogId)!;
  };
  const configuredCapacity = Number(results[5]);
  const defaultCapacity = Number.isInteger(configuredCapacity) && configuredCapacity >= 1 && configuredCapacity <= 30 ? configuredCapacity : 8;
  const settingMap = new Map(settings.map((setting) => [String(setting.day), setting]));
  const days = await Promise.all(dates.map(async (date) => {
    const capacity = Number(settingMap.get(date)?.capacity ?? defaultCapacity);
    const booked = reservations.filter((row) => row.reservation_date === date).length;
    const waiting = pending.filter((row) => row.reservation_date === date).length;
    const viewerApproved = rosterDates.has(date) && (approvedRequests.some((row) => row.reservation_date === date) ||
      reservations.some((row) => row.reservation_date === date && ownDogIds.has(Number(row.dog_id))));
    const consentedDogs = viewerApproved
      ? reservations.filter((row) => row.reservation_date === date)
        .map((row) => rosterDogMap.get(Number(row.dog_id)))
        .filter((dog) => dog?.share_name_photo === true || rosterAutoNameV389(dog))
      : [];
    const visibleDogs = await Promise.all(consentedDogs.map(async (dog) => ({
      dog_id: Number(dog.id),
      name: dog?.customer_name || dog?.name || 'Psík',
      sex: dog?.sex || null,
      photo_url: dog.share_name_photo === true ? await rosterPhotoUrl(Number(dog.id)) : null,
    })));
    return {
      date,
      capacity,
      occupied: booked + waiting,
      available: Math.max(0, capacity - booked - waiting),
      bookings_open: settingMap.get(date)?.bookings_open !== false,
      note: settingMap.get(date)?.note || null,
      roster_visible: viewerApproved,
      dogs: visibleDogs,
      anonymous_dogs: viewerApproved ? Math.max(0, booked - visibleDogs.length) : booked,
    };
  }));
  const opening_preview = openingPreviewDates.map(date => ({ date, bookings_open: settingMap.get(date)?.bookings_open === false ? false : settingMap.get(date)?.bookings_open === true ? true : null }));
  return { monday, friday, deadline_label: 'deň vopred 19:00', days, opening_preview };
}

// A single owner-scoped metadata read restores pending review state after cold start.
// This never reads or signs a proof image. Omitted means unavailable, not approved.
async function passportPendingOverview(user: Json, passportDogId: number | null) {
  if (!passportDogId || Deno.env.get('PASSPORT_VACCINE_PENDING_PROOF_PILOT_ENABLED') !== 'true') return undefined;
  try {
    const userId = String(user.id);
    const types = passportL4PilotEnabled() ? ['rabies','infectious','kennel_cough','lepto_l4'] : ['rabies','infectious','kennel_cough'];
    const query = 'portal_vaccination_review_events_v234?dog_id=eq.' + passportDogId +
      '&passport_submitted_by=eq.' + encodeURIComponent(userId) +
      '&review_status=eq.pending&passport_upload_id=not.is.null&vaccination_type=' + encodeURIComponent(inFilter(types)) +
      '&select=dog_id,passport_submitted_by,vaccination_type,passport_proposed_until';
    const rows = await rest(query);
    if (!Array.isArray(rows) || rows.length > types.length) return undefined;
    const pending: Record<string,string> = {};
    for (const row of rows as Array<Json>) {
      const key = String(row.vaccination_type || '');
      const until = validIsoDate(row.passport_proposed_until);
      if (Number(row.dog_id) !== passportDogId || row.passport_submitted_by !== userId || !types.includes(key) || !until || Object.hasOwn(pending,key)) return undefined;
      pending[key] = until;
    }
    return pending;
  } catch { return undefined; }
}

// v623 protocol negotiation is not authorization. Only this authenticated
// request can use the additional scope. Old clients retain their original wire contract.
const passportRequestsV623 = new WeakSet<Json>();
function passportRolloutV623() {
  return Deno.env.get('PASSPORT_ROLLOUT_V623_ENABLED') === 'true';
}
async function passportGrantIdsV623(user:Json,profile:Json,dogs:Json[]) {
  if (!passportRequestsV623.has(user) || !passportRolloutV623() || !user.email_confirmed_at ||
      profile?.status !== 'active' || !dogs.length) return [];
  try {
    const ids=await rest('rpc/portal_passport_grants_v623',{method:'POST',body:{p_user:user.id}});
    if(!Array.isArray(ids)||ids.some(r=>!Number.isSafeInteger(r?.id)||r.id<=0||typeof r.manage!=='boolean')||
      new Set(ids.map(r=>r.id)).size!==ids.length)return [];
    return ids.filter(r=>dogs.some(d=>d.active===true && Number(d.id)===r.id)) as Array<{id:number,manage:boolean}>;
  }catch{return [];}
}
async function passportCapabilitiesV623(user:Json,ids:Array<{id:number,manage:boolean}>,notifications:Json[],legacy:Json|null){
  if(!ids.length)return {};
  const userId=String(user.id);
  const scopes=await Promise.all(ids.map(async ({id,manage})=>{
    if(legacy?.passport_vaccine_pilot_dog_id===id)return legacy;
    const enabled=gradebookPilotCapability(userId,id);
    const [pending,gradebook,badge,hours,details]=await Promise.all([passportPendingOverview(user,id),
      enabled,gradebookPilotBadge(userId,id,enabled),manage&&vetHoursSuggestionCapability(user,id),manage&&vetAppointmentDetailsCapability(user,id)]);
    return {passport_vaccine_pilot_dog_id:id,passport_classmates_and_name:true,
      passport_vaccine_l4_pilot:passportL4PilotEnabled(),passport_pending:pending,
      passport_vet_appointment_pilot:manage&&Deno.env.get('PASSPORT_VET_APPOINTMENT_PILOT_ENABLED')==='true',
      passport_vet_hours_suggestion_pilot:hours,passport_vet_appointment_details_pilot:details,
      gradebook_pilot:gradebook,gradebook_badge:badge};
  }));
  if(legacy&&!ids.some(r=>r.id===Number(legacy.passport_vaccine_pilot_dog_id)))scopes.push(legacy);
  const visits=notifications.filter(n=>n.notification_type==='gradebook_entry'&&Number.isSafeInteger(n.entity_id)).map(n=>n.entity_id);
  let routes:Json[]=[];
  if(visits.length&&scopes.some(d=>d.gradebook_pilot===true)){
    try{
      const items=await rest('rpc/portal_passport_visit_routes_v623',{method:'POST',body:{p_user:userId,p_visits:visits}});
      if(Array.isArray(items))routes=items.filter(r=>visits.includes(r.visit_id)&&scopes.some(s=>s.gradebook_pilot===true&&s.passport_vaccine_pilot_dog_id===r.dog_id))
        .map(({visit_id,dog_id})=>({visit_id,dog_id}));
    }catch{/* No ambiguous deep link when routing metadata is unavailable. */}
  }
  return {passport_scope_v623:{account_id:userId,dogs:scopes,visits:routes}};
}

async function customerBootstrap(user: Json, token: string) {
  const userId = String(user.id);
  const [profile, linkedDogRows] = await Promise.all([
    ensureProfile(user),
    linkedDogs(userId),
    ensureDogSubmission(user),
  ]);
  const passportDogId = passportPilotDog(user, profile, linkedDogRows);
  const grantIds=passportGrantIdsV623(user,profile,linkedDogRows);
  const passportPending = passportPendingOverview(user,passportDogId);
  const gradebookCapability = gradebookPilotCapability(userId,passportDogId);
  const gradebookBadge = gradebookPilotBadge(userId,passportDogId,gradebookCapability);
  const dogIds = linkedDogRows.map((dog) => Number(dog.id)).filter(Boolean);
  const sharedActiveRequests = dogIds.length
    ? rest(
      'customer_booking_requests?dog_id=' + encodeURIComponent(inFilter(dogIds)) +
      '&status=' + encodeURIComponent('in.(pending,approved)') +
      '&select=*&order=reservation_date.asc,created_at.asc',
    )
    : Promise.resolve([]);
  const sharedInfo = dogIds.length ? await userRpc('portal_shared_bootstrap_v260',{},token) as Json : {};
  const sharedMemberships = (Array.isArray(sharedInfo.memberships) ? sharedInfo.memberships : []) as Array<Json>;
  const sharedPassIds = [...new Set(sharedMemberships.map(m=>Number(m.pass_id)))];
  const sharedFilter = sharedPassIds.length ? 'or='+encodeURIComponent('(dog_id.in.('+dogIds.join(',')+'),id.in.('+sharedPassIds.join(',')+'))') : 'dog_id='+encodeURIComponent(inFilter(dogIds));
  const visiblePass = (pass: Json) => {
    const members = (Array.isArray(pass.pass_dogs) ? pass.pass_dogs : []) as Array<Json>;
    const all = [...new Set([Number(pass.dog_id),...members.map(m=>Number(m.dog_id))])];
    const visible = all.filter(id=>dogIds.includes(id));
    const {pass_dogs: _, ...safe} = pass;
    return {...safe,dog_id:dogIds.includes(Number(pass.dog_id))?pass.dog_id:visible[0],dog_ids:visible,is_shared:all.length===2};
  };
  const results = await Promise.all([
    rest('customer_dog_submissions?user_id=eq.' + encodeURIComponent(userId) + '&select=*&order=created_at.desc'),
    rest('customer_booking_requests?user_id=eq.' + encodeURIComponent(userId) + '&select=*&order=reservation_date.asc,created_at.asc'),
    sharedActiveRequests,
    rest('portal_notifications?recipient_user_id=eq.' + encodeURIComponent(userId) + '&select=*&order=created_at.desc&limit=30'),
    getAvailability(userId, linkedDogRows),
    rest('customer_pass_requests?user_id=eq.' + encodeURIComponent(userId) + '&select=*&order=requested_at.desc'),
    rest('dog_visibility_consents?changed_by=eq.' + encodeURIComponent(userId) + '&select=dog_id,granted,consent_version,created_at&order=created_at.desc'),
    rest('portal_dog_onboarding?user_id=eq.' + encodeURIComponent(userId) + '&select=dog_id,details_prompt_answered_at,details_prompt_skipped'),
    rest('portal_push_subscriptions?user_id=eq.' + encodeURIComponent(userId) + '&active=eq.true&select=id&limit=1'),
    // These are already linked to the authenticated user. Signing need not
    // wait for availability, notifications or the dog's display name.
    withSignedPhotos(linkedDogRows,userId),
  ]);
  const submissions = results[0] as Array<Json>;
  const registrationDogName = cleanText((user.user_metadata as Json | undefined)?.dog_name, 100);
  const nameByDogId = new Map<number,string>();
  for (const submission of submissions) {
    const linkedId = Number(submission.linked_dog_id || 0);
    const submittedName = cleanText(submission.dog_name, 100);
    if (linkedId && submittedName && !nameByDogId.has(linkedId)) nameByDogId.set(linkedId, submittedName);
  }
  const issued=await grantIds;
  const dogs = (results[9] as Array<Json>).map((dog) => ({
    ...dog,
    name: (Number(dog.id) === passportDogId || issued.some(r=>r.id===Number(dog.id)) ? cleanText(dog.customer_name, 100) : null) ||
      nameByDogId.get(Number(dog.id)) ||
      (linkedDogRows.length === 1 ? registrationDogName : null) ||
      cleanText(dog.customer_name, 100) ||
      dog.name,
  }));
  const ownRequests = results[1] as Array<Json>;
  const dogRequests = results[2] as Array<Json>;
  const requests = [...new Map(
    [...ownRequests, ...dogRequests].map((row) => [Number(row.id), row]),
  ).values()].map((row) => {
    const { user_id: requestUserId, ...dogBooking } = row;
    return { ...dogBooking, can_manage: String(requestUserId) === userId };
  });
  const notifications = results[3] as Array<Json>;
  const availability = results[4] as Json;
  const [sharedPassRequests, otherDogOnboarding] = dogIds.length ? await Promise.all([
    rest('customer_pass_requests?or='+encodeURIComponent('(dog_id.in.('+dogIds.join(',')+'),dog_ids.ov.{'+dogIds.join(',')+'})')+'&status=eq.pending&select=id,dog_id,dog_ids,total_entries,status,requested_at'),
    rest('portal_dog_onboarding?dog_id=' + encodeURIComponent(inFilter(dogIds)) + '&user_id=neq.' + encodeURIComponent(userId) + '&select=dog_id,details_prompt_answered_at'),
  ]) as [Array<Json>,Array<Json>] : [[],[]];
  const passRequests = [...new Map([...(results[5] as Array<Json>),...sharedPassRequests].map(row => [Number(row.id),row])).values()].filter(row=>dogIds.includes(Number(row.dog_id))||((row.dog_ids||[]) as number[]).some(id=>dogIds.includes(Number(id)))).map(row=>({...row,dog_id:dogIds.includes(Number(row.dog_id))?row.dog_id:((row.dog_ids||[]) as number[]).find(id=>dogIds.includes(Number(id))),dog_ids:((row.dog_ids||[row.dog_id]) as number[]).map(Number).filter(id=>dogIds.includes(id))}));
  const visibilityConsents = results[6] as Array<Json>;
  const dogOnboarding = results[7] as Array<Json>;
  const pushSubscriptions = results[8] as Array<Json>;
  const [conversations, chatStaffPhotoUrl, chatStaffPhone] = await Promise.all([
    rest(
      'portal_conversations?customer_user_id=eq.' + encodeURIComponent(userId) + '&select=id&limit=1',
    ) as Promise<Array<Json>>,
    staffChatPhotoUrl(),
    getAppSetting('chat_staff_phone'),
  ]);
  const conversationId = conversations.length ? Number(conversations[0].id) : null;
  const messages = conversationId
    ? await rest('portal_messages?conversation_id=eq.' + conversationId + '&select=*&order=created_at.asc&limit=200') as Array<Json>
    : [];

  let passes: Array<Json> = [];
  let vaccinations: Array<Json> = [];
  let vaccinationProofs: Array<Json> = [];
  let reservations: Array<Json> = [];
  let bookingHistory: Array<Json> = [];
  let visits: Array<Json> = [];
  let monthlyTotals: Array<Json> = [];
  if (dogIds.length) {
    const dogFilter = encodeURIComponent(inFilter(dogIds));
    const historyWindow = bookingHistoryWindowV268();
    const dogResults = await Promise.all([
      rest('passes?' + sharedFilter + '&status=' + encodeURIComponent('in.(active,queued)') + '&select=id,dog_id,total_entries,used_entries,purchased_on,valid_from,valid_until,no_expiry,status,pass_dogs(dog_id)&order=created_at.asc'),
      rest('vaccinations?dog_id=' + dogFilter + '&select=id,dog_id,vaccination_type,valid_until,notes&order=vaccination_type.asc'),
      rest('reservations?dog_id=' + dogFilter + '&reservation_date=gte.' + localDateIso() + '&status=in.(booked,attended)&select=id,dog_id,reservation_date,status,entry_type,pass_id,planned_entry_number,planned_pass_total,taxi_mode,taxi_amount&order=reservation_date.asc'),
      rest('visits?dog_id=' + dogFilter + '&select=id,dog_id,visit_date&order=visit_date.desc'),
      rest('monthly_visit_totals?dog_id=' + dogFilter + '&select=dog_id,month,visits&order=month.desc'),
      rest('vaccination_proofs?dog_id=' + dogFilter + '&is_current=eq.true&select=id,dog_id,batch_id,storage_path,source,uploaded_at&order=uploaded_at.desc'),
      rest('reservations?dog_id=' + dogFilter + '&reservation_date=gte.' + historyWindow.from + '&reservation_date=lte.' + historyWindow.to + '&status=in.(booked,attended)&select=dog_id,reservation_date,status&order=reservation_date.asc'),
    ]);
    passes = (dogResults[0] as Array<Json>).map(visiblePass);
    vaccinations = dogResults[1] as Array<Json>;
    reservations = dogResults[2] as Array<Json>;
    bookingHistory = dogResults[6] as Array<Json>;
    // Keep the just-finished pass visible on its last attendance day only.
    const finishedPassIds = [...new Set(reservations
      .filter(row => row.status === 'attended' && row.reservation_date === localDateIso())
      .map(row => Number(row.pass_id)).filter(id => id > 0 && !passes.some(pass => Number(pass.id) === id)))];
    if (finishedPassIds.length) {
      const finishedPasses = await rest('passes?' + sharedFilter + '&id=' + encodeURIComponent(inFilter(finishedPassIds)) + '&status=eq.used_up&select=id,dog_id,total_entries,used_entries,purchased_on,valid_from,valid_until,no_expiry,status,pass_dogs(dog_id)') as Array<Json>;
      passes.push(...finishedPasses.map(visiblePass));
    }
    visits = dogResults[3] as Array<Json>;
    monthlyTotals = dogResults[4] as Array<Json>;
    vaccinationProofs = await withSignedVaccinationProofs(dogResults[5] as Array<Json>);
  }

  const legacyPassport={
    ...(passportDogId ? {passport_vaccine_pilot_dog_id:passportDogId,passport_vaccine_l4_pilot:passportL4PilotEnabled(),passport_classmates_and_name:true,passport_vet_appointment_pilot:Deno.env.get('PASSPORT_VET_APPOINTMENT_PILOT_ENABLED') === 'true',passport_vet_hours_suggestion_pilot:await vetHoursSuggestionCapability(user,passportDogId),passport_vet_appointment_details_pilot:await vetAppointmentDetailsCapability(user,passportDogId)} : {}),
    passport_pending: await passportPending,
    gradebook_pilot: await gradebookCapability,
    gradebook_badge: await gradebookBadge,
  };
  return {
    profile,
    dogs,
    ...legacyPassport,
    ...await passportCapabilitiesV623(user,issued,notifications,passportDogId?legacyPassport:null),
    submissions,
    requests,
    shared_passes_enabled: sharedInfo.enabled === true,
    shared_dog_ids: [...new Set(sharedMemberships.map(m=>Number(m.dog_id)).filter(id=>dogIds.includes(id)))],
    pass_requests: passRequests,
    visibility_consents: visibilityConsents,
    dog_onboarding: dogOnboarding,
    other_owner_onboarded_dog_ids: [...new Set(otherDogOnboarding.filter(row => row.details_prompt_answered_at).map(row => Number(row.dog_id)))],
    push_subscription_active: pushSubscriptions.length > 0,
    passes,
    vaccinations,
    vaccination_proofs: vaccinationProofs,
    reservations,
    booking_history: bookingHistory,
    visits,
    monthly_totals: monthlyTotals,
    notifications,
    availability,
    conversation_id: conversationId,
    messages,
    chat_staff_photo_url: chatStaffPhotoUrl,
    chat_staff_phone: chatStaffPhone,
  };
}

async function staffBootstrap() {
  const results = await Promise.all([
    rest('customer_profiles?select=*&order=created_at.desc'),
    rest('customer_dog_submissions?status=eq.pending&select=*&order=created_at.asc'),
    rest('customer_booking_requests?or=' + encodeURIComponent('(status.eq.pending,taxi_change_status.eq.pending)') + '&select=*&order=reservation_date.asc,created_at.asc'),
    rest('dogs?active=eq.true&select=id,owner_id,name&order=name.asc'),
    rest('owners?select=id,name,phone&order=name.asc'),
    rest('portal_conversations?select=*&order=last_message_at.desc'),
    rest('portal_messages?select=*&order=created_at.asc&limit=500'),
    rest('customer_pass_requests?status=eq.pending&select=*&order=requested_at.asc'),
  ]);
  return {
    profiles: results[0],
    submissions: results[1],
    bookings: results[2],
    dogs: results[3],
    owners: results[4],
    conversations: results[5],
    messages: results[6],
    pass_requests: results[7],
  };
}

async function requestNewPass(user: Json, payload: Json) {
  const userId = String(user.id);
  const dogId = Number(payload.dog_id || 0);
  const totalEntries = Number(payload.total_entries || 0);
  if (!dogId || !await ownsDog(userId, dogId)) {
    throw new Error('Tento psík nie je priradený k vášmu účtu.');
  }
  if (totalEntries !== 10) {
    throw new Error('Zákaznícky portál umožňuje požiadať iba o 10-vstupovú permanentku.');
  }

  const profiles = await rest(
    'customer_profiles?user_id=eq.' + encodeURIComponent(userId) + '&select=status&limit=1',
  ) as Array<Json>;
  if (profiles[0]?.status === 'suspended') {
    throw new Error('Účet je pozastavený. Kontaktujte Chvostíkovo telefonicky.');
  }

  const pending = await rest(
    'customer_pass_requests?user_id=eq.' + encodeURIComponent(userId) +
    '&dog_id=eq.' + dogId + '&status=eq.pending&select=id&limit=1',
  ) as Array<Json>;
  if (pending.length) throw new Error('Žiadosť o novú permanentku už čaká na schválenie.');

  const passes = await rest(
    'passes?dog_id=eq.' + dogId +
    '&status=' + encodeURIComponent('in.(active,queued)') +
    '&select=id,status,used_entries,total_entries,valid_until,no_expiry',
  ) as Array<Json>;
  const today = localDateIso();
  if (passes.some((pass) => pass.status === 'queued')) {
    throw new Error('Psík už má pripravenú ďalšiu permanentku.');
  }
  const active = passes.find((pass) => pass.status === 'active' &&
    Number(pass.used_entries) < Number(pass.total_entries) &&
    (pass.no_expiry === true || !pass.valid_until || String(pass.valid_until) >= today)
  );
  if (active) {
    const used = Number(active.used_entries) || 0;
    const total = Number(active.total_entries) || 0;
    const [reservations, requests] = await Promise.all([
      rest(
        'reservations?dog_id=eq.' + dogId +
        '&reservation_date=gte.' + today +
        '&status=eq.booked&entry_type=eq.pass&select=planned_entry_number,planned_pass_total',
      ) as Promise<Array<Json>>,
      rest(
        'customer_booking_requests?dog_id=eq.' + dogId +
        '&reservation_date=gte.' + today +
        '&status=eq.pending&select=projected_entry_number,projected_pass_total',
      ) as Promise<Array<Json>>,
    ]);
    const reservedEntries = new Set<number>();
    for (const row of reservations) {
      if (Number(row.planned_pass_total) === total) {
        const entry = Number(row.planned_entry_number) || 0;
        if (entry > used && entry <= total) reservedEntries.add(entry);
      }
    }
    for (const row of requests) {
      if (Number(row.projected_pass_total) === total) {
        const entry = Number(row.projected_entry_number) || 0;
        if (entry > used && entry <= total) reservedEntries.add(entry);
      }
    }
    const everyRemainingEntryReserved = Array.from(
      { length: Math.max(0, total - used) },
      (_, index) => used + index + 1,
    ).every((entry) => reservedEntries.has(entry));
    if (!everyRemainingEntryReserved) {
      throw new Error('Psík má ešte voľný vstup na aktuálnej permanentke.');
    }
  }

  const rows = await rest('customer_pass_requests', {
    method: 'POST',
    body: { user_id: userId, dog_id: dogId, total_entries: totalEntries },
    prefer: 'return=representation',
  }) as Array<Json>;
  return rows[0];
}

async function saveProfile(user: Json, payload: Json) {
  const fullName = cleanText(payload.full_name, 120);
  const phone = normalizePhone(payload.phone);
  if (!fullName) throw new Error('Zadajte meno a priezvisko.');
  if (!phone) throw new Error('Telefón zadajte v tvare 09… alebo +421…');
  const rows = await rest('customer_profiles?on_conflict=user_id', {
    method: 'POST',
    body: {
      user_id: String(user.id),
      email: cleanText(user.email, 320),
      full_name: fullName,
      phone,
    },
    prefer: 'resolution=merge-duplicates,return=representation',
  }) as Array<Json>;
  // Personal contacts belong to this account. The linked owner's original
  // application contacts and manually selected SMS number remain independent.
  return rows[0];
}

function cleanVaccinations(value: unknown) {
  if (!Array.isArray(value)) return [];
  const allowed = new Set(['rabies', 'infectious', 'kennel_cough']);
  return value.flatMap((raw) => {
    const item = raw as Json;
    const type = String(item.type || '');
    if (!allowed.has(type)) return [];
    const validUntil = validIsoDate(item.valid_until);
    if (!validUntil) return [];
    return [{
      type,
      valid_until: validUntil,
      notes: cleanText(item.notes, 300),
    }];
  });
}

function cleanDogPayload(payload: Json) {
  const dogName = cleanText(payload.dog_name, 100);
  if (!dogName) throw new Error('Zadajte meno psíka.');
  const sex = payload.sex === 'male' || payload.sex === 'female' ? payload.sex : null;
  const weightValue = Number(String(payload.weight_kg ?? '').replace(',', '.'));
  const weightKg = Number.isFinite(weightValue) && weightValue > 0 && weightValue <= 150
    ? weightValue
    : null;
  return {
    dog_name: dogName,
    age_text: cleanText(payload.age_text, 80),
    birth_date: validIsoDate(payload.birth_date),
    breed: cleanText(payload.breed, 150),
    weight_kg: weightKg,
    sex,
    neutered: typeof payload.neutered === 'boolean' ? payload.neutered : null,
    allergies: cleanText(payload.allergies, 3000),
    temperament: cleanText(payload.temperament, 3000),
    vaccinations: cleanVaccinations(payload.vaccinations),
  };
}

async function ownsDog(userId: string, dogId: number) {
  const dogs = await linkedDogs(userId);
  return dogs.some((dog) => Number(dog.id) === dogId);
}

function passportPilotDog(user: Json, profile: Json, dogs: Array<Json>) {
  const account = Deno.env.get('PASSPORT_VACCINE_PILOT_USER_ID');
  const configured = Deno.env.get('PASSPORT_VACCINE_PILOT_DOG_ID') || '';
  const dogId = Number(configured);
  return account && user.id === account && user.email_confirmed_at && profile?.status === 'active' &&
    /^[1-9]\d*$/.test(configured) && Number.isSafeInteger(dogId) &&
    dogs.some(dog => Number(dog.id) === dogId && dog.active === true) ? dogId : null;
}

async function authorizedPassportDogs(user: Json, dogId: unknown, manages=false) {
  const userId = String(user.id);
  if (typeof dogId!=='number' || !Number.isSafeInteger(dogId) || dogId<=0) return null;
  const original=userId===Deno.env.get('PASSPORT_VACCINE_PILOT_USER_ID') &&
      dogId===Number(Deno.env.get('PASSPORT_VACCINE_PILOT_DOG_ID'));
  if (!original && (!passportRolloutV623() || !passportRequestsV623.has(user))) return null;
  const [profiles, dogs] = await Promise.all([
    rest('customer_profiles?user_id=eq.' + encodeURIComponent(userId) + '&select=status&limit=1') as Promise<Array<Json>>,
    linkedDogs(userId),
  ]);
  if(original)return passportPilotDog(user, profiles[0], dogs) === dogId ? dogs : null;
  return (await passportGrantIdsV623(user,profiles[0],dogs)).some(r=>r.id===dogId&&(!manages||r.manage))?dogs:null;
}

async function authorizedPassportDog(user: Json, dogId: unknown, manages=false) {
  return !!await authorizedPassportDogs(user, dogId, manages);
}

async function pendingPassportClassmates(user: Json, payload: Json) {
  const date = validIsoDate(payload.date);
  const today = localDateIso();
  if (!date || date < today || !classmateDates(today).has(date)) return fail('Spolužiaci nie sú k dispozícii.', 403);
  const ownDogs = await authorizedPassportDogs(user, payload.dog_id);
  if (!ownDogs) return fail('Spolužiaci nie sú k dispozícii.', 403);
  const ownIds = new Set(ownDogs.map(dog => Number(dog.id)));
  const userId = encodeURIComponent(String(user.id));
  const pending = await rest('customer_booking_requests?user_id=eq.' + userId + '&dog_id=eq.' + Number(payload.dog_id) +
    '&reservation_date=eq.' + date + '&status=eq.pending&select=id&limit=1') as Array<Json>;
  if (!pending.length) return fail('Spolužiaci nie sú k dispozícii.', 403);

  const photoId = payload.photo_dog_id;
  if (photoId !== undefined && (typeof photoId !== 'number' || !Number.isSafeInteger(photoId) || photoId < 1 || ownIds.has(photoId))) {
    return fail('Fotografia nie je k dispozícii.', 403);
  }
  const enrolled = await availabilityRows('reservations?reservation_date=eq.' + date + '&status=in.(booked,attended)' +
    (photoId === undefined ? '' : '&dog_id=eq.' + photoId) + '&select=id,dog_id,reservation_date');
  const ids = [...new Set(enrolled.map(row => Number(row.dog_id)).filter(id => id > 0 && !ownIds.has(id)))];
  const shared = ids.length ? await rest('dogs?id=' + encodeURIComponent(inFilter(ids)) +
    '&active=eq.true&share_name_photo=eq.true&share_name_photo_at=not.is.null&share_name_photo_version=eq.' + DOG_ROSTER_CONSENT_VERSION +
    '&select=id,owner_id,name,customer_name,sex,active,share_name_photo,share_name_photo_at,share_name_photo_version,photo_path&order=id.asc') as Array<Json> : [];
  const consented = shared.filter(dog => dog.active === true && dog.share_name_photo === true &&
    dog.share_name_photo_version === DOG_ROSTER_CONSENT_VERSION && Number.isFinite(Date.parse(String(dog.share_name_photo_at))) && Date.parse(String(dog.share_name_photo_at)) <= Date.now() &&
    ids.includes(Number(dog.id)));
  if (photoId !== undefined && consented.length !== 1) return fail('Fotografia nie je k dispozícii.', 403);
  const paths = await rosterPhotoPaths(consented);
  if (photoId === undefined) {
    const dogs = consented.map(dog => ({
      dog_id:Number(dog.id), name:dog.customer_name || dog.name || 'Psík', sex:dog.sex || null,
      has_photo:!!paths.get(Number(dog.id)),
    }));
    const shown = payload.preview === true
      ? dogs.sort((a,b) => Number(b.has_photo) - Number(a.has_photo)).slice(0,3) : dogs;
    return json({data:{dogs:shown, anonymous_dogs:ids.length - dogs.length}});
  }

  const path = cleanText(paths.get(photoId), 500);
  if (!path) return fail('Fotografia nie je k dispozícii.', 404);
  const objectPath = path.split('/').map(encodeURIComponent).join('/');
  const photo = await fetch(SUPABASE_URL + '/storage/v1/object/dog-profile-photos/' + objectPath,
    {headers:{apikey:SERVICE_KEY, Authorization:'Bearer ' + SERVICE_KEY}});
  const type = photo.headers.get('content-type')?.split(';')[0];
  if (!photo.ok || !type || !['image/jpeg','image/webp','image/png'].includes(type) ||
      Number(photo.headers.get('content-length')) > 1048576) return fail('Fotografia nie je k dispozícii.', 404);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!bytes.length || bytes.length > 1048576) return fail('Fotografia nie je k dispozícii.', 404);
  let binary = '';
  for (let offset=0; offset<bytes.length; offset+=8192) binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
  return json({data:{image:'data:' + type + ';base64,' + btoa(binary)}});
}

async function passportVet(user: Json, payload: Json, action: string) {
  const dogId = payload.dog_id;
  if (!await authorizedPassportDog(user, dogId)) return fail('Táto úprava nie je dostupná.', 403);
  const scope = {p_user_id:String(user.id),p_dog_id:dogId};
  if (action === 'get_passport_vet') return json({data:await rest('rpc/portal_passport_vet_contact',{method:'POST',body:scope})});
  if (Deno.env.get('PASSPORT_VET_PILOT_WRITES_ENABLED') !== 'true') return fail('Ukladanie veterinára je pozastavené.', 403);
  const {name,address,phone} = payload;
  if (typeof name !== 'string' || typeof address !== 'string' || typeof phone !== 'string' ||
      !name.trim() || name.trim().length > 150 || !address.trim() || address.trim().length > 300 ||
      phone.length > 30) return fail('Skontrolujte údaje ambulancie.');
  const normalized=phone.replace(/[\s().-]/g,'').replace(/^00/,'+').replace(/^0(?=\d{9}$)/,'+421');
  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) return fail('Zadajte platné telefónne číslo.');
  return json({data:await rest('rpc/portal_passport_vet_contact',{method:'POST',body:{
    ...scope,p_contact:{name:name.trim(),address:address.trim(),phone:normalized},
  }})});
}


// Private pilot suggestions. Never writes the public catalogue or a dog's stored clinic contact.
async function passportVetHoursSuggestion(user: Json, payload: Json, action: string) {
  const dogId=payload.dog_id;
  if (!await authorizedPassportDog(user,dogId,action==='submit_passport_vet_hours_suggestion')) return fail('Doplnenie hodín nie je dostupné.',403);
  const scope={p_user_id:String(user.id),p_dog_id:dogId};
  const clinic=payload.clinic_id;
  const uuid=(v:unknown)=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  if(typeof clinic!=='string'||clinic.length>64||! /^(registry:[A-Za-z0-9]+|clinic:[a-z0-9-]+)$/.test(clinic))return fail('Skontrolujte ambulanciu.');
  try {
    if(action==='get_passport_vet_hours_suggestion')return json({data:await rest('rpc/portal_vet_hours_state_v1',{method:'POST',body:{...scope,p_clinic_id:clinic,p_action:'get'}})});
    if(action==='withdraw_passport_vet_hours_suggestion'){
      if(!uuid(payload.id))return fail('Skontrolujte návrh.');
      return json({data:await rest('rpc/portal_vet_hours_state_v1',{method:'POST',body:{...scope,p_clinic_id:clinic,p_action:'withdraw',p_id:payload.id}})});
    }
    if(action!=='submit_passport_vet_hours_suggestion')return fail('Neznáma akcia.',404);
    if(Deno.env.get('PASSPORT_VET_HOURS_SUGGESTION_PILOT_ENABLED')!=='true')return fail('Doplnenie hodín je pozastavené.',403);
    if(!uuid(payload.operation_id)||!Array.isArray(payload.weekly)||payload.weekly.length!==7||JSON.stringify(payload.weekly).length>6000||!['yes','no','unknown'].includes(String(payload.emergency))||typeof payload.emergency_hours!=='string'||payload.emergency_hours.length>120||typeof payload.note!=='string'||payload.note.length>500||!['official','phone','personal'].includes(String(payload.source_kind))||!(payload.source_url===null||typeof payload.source_url==='string'&&payload.source_url.length<=500))return fail('Skontrolujte ordinačné hodiny a zdroj.');
    const data=await rest('rpc/portal_vet_hours_submit_v1',{method:'POST',body:{...scope,p_clinic_id:clinic,p_operation_id:payload.operation_id,p_weekly:payload.weekly,p_emergency:payload.emergency,p_emergency_hours:payload.emergency_hours,p_note:payload.note,p_source_kind:payload.source_kind,p_source_url:payload.source_url}});
    return json({data});
  }catch(error){
    const message=error instanceof Error?error.message:'';
    if(message==='Suggestion unavailable')return fail('Doplnenie hodín nie je dostupné.',403);
    if(message==='A pending suggestion already exists'||message==='Operation already used for a different suggestion'||message==='Suggestion already reviewed')return fail('Návrh už evidujeme alebo sa medzitým zmenil. Obnovte údaje.',409);
    if(message==='Too many requests'||message==='Too many suggestions today')return fail('Príliš veľa požiadaviek. Skúste neskôr.',429);
    if(/^(Invalid|Seven weekdays|Duplicate weekday|Provide known|Clinic hours are not open)/.test(message))return fail('Skontrolujte ordinačné hodiny a zdroj.',400);
    return fail('Návrh sa nepodarilo spracovať. Skúste neskôr.',503);
  }
}
async function vetHoursSuggestionCapability(user:Json,dogId:number|null){
  if(!dogId||Deno.env.get('PASSPORT_VET_HOURS_SUGGESTION_PILOT_ENABLED')!=='true')return false;
  try{const data=await rest('rpc/portal_vet_hours_state_v1',{method:'POST',body:{p_user_id:String(user.id),p_dog_id:dogId,p_clinic_id:null,p_action:'capability'}}) as Json;return data?.enabled===true;}catch{return false;}
}

// Separate pilot storage: no changes to the ordinary passport, vaccines or bookings.
function passportExtrasDate(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      value < '1900-01-01' || value > '2199-12-31') return null;
  const stamp = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(stamp.getTime()) && stamp.toISOString().slice(0,10) === value ? value : null;
}

// V2 is independently hard-off; V1 is still authoritative for the chip and old records.
async function preventionV2Data(scope:Json,base:Json){
  if(Deno.env.get('PASSPORT_PREVENTION_V2_ENABLED')!=='true')return base;
  try{
    const v2=await rest('rpc/portal_passport_prevention_get_v2',{method:'POST',body:{p_user:scope.p_user_id,p_dog:scope.p_dog_id}}) as Json;
    if(v2?.enabled===true&&Array.isArray(v2.prevention))return {...base,prevention:v2.prevention,prevention_v2_enabled:true,prevention_v2_writes_enabled:base.writes_enabled===true&&Deno.env.get('PASSPORT_PREVENTION_V2_WRITES_ENABLED')==='true'};
  }catch{/* Old app functionality survives a separately disabled/unavailable candidate. */}
  return base;
}
async function passportPreventionV2(user:Json,payload:Json,action:string){
  if(Deno.env.get('PASSPORT_EXTRAS_PILOT_ENABLED')!=='true'||Deno.env.get('PASSPORT_PREVENTION_V2_ENABLED')!=='true'||!await authorizedPassportDog(user,payload.dog_id,true))return fail('Prevencia nie je dostupná.',403);
  const scope={p_user:String(user.id),p_dog:payload.dog_id},baseScope={p_user_id:scope.p_user,p_dog_id:scope.p_dog};
  const uuid=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
  if(!uuid(payload.entry_id))return fail('Skontrolujte údaje prevencie.');
  try{
    const capability=await rest('rpc/portal_passport_prevention_get_v2',{method:'POST',body:scope}) as Json;
    if(capability?.enabled!==true)return fail('Prevencia nie je dostupná.',403);
    if(action==='get_passport_prevention_photo_v2'){
      const image=await rest('rpc/portal_passport_prevention_photo_v2',{method:'POST',body:{...scope,p_entry:payload.entry_id}});
      if(typeof image!=='string'||!image.length)return json({data:{image_data:null}});
      return json({data:{image_data:'data:image/jpeg;base64,'+image}});
    }
    if(Deno.env.get('PASSPORT_EXTRAS_PILOT_WRITES_ENABLED')!=='true'||Deno.env.get('PASSPORT_PREVENTION_V2_WRITES_ENABLED')!=='true')return fail('Ukladanie je pozastavené.',403);
    const treatment=passportExtrasDate(payload.treatment_on),next=payload.next_reminder===null?null:passportExtrasDate(payload.next_reminder);
    if(!uuid(payload.operation_id)||!['deworming','external_parasites'].includes(String(payload.kind))||!treatment||treatment>localDateIso()||!(payload.expected_version===null||typeof payload.expected_version==='string'&&payload.expected_version.length<=100)||!['keep','replace','remove'].includes(String(payload.photo_mode))||(payload.next_reminder!==null&&(!next||next<=treatment))||(payload.photo_mode==='replace')!==(typeof payload.image_data==='string'))return fail('Skontrolujte údaje prevencie.');
    let encoded:string|null=null;
    if(payload.photo_mode==='replace'){
      const bytes=await verifiedJpeg(payload.image_data,VACCINE_JPEG_BYTES);
      let raw='';for(let i=0;i<bytes.length;i+=32768)raw+=String.fromCharCode(...bytes.subarray(i,i+32768));encoded=btoa(raw);
    }
    const v2=await rest('rpc/portal_passport_prevention_save_v2',{method:'POST',body:{...scope,p_entry:payload.entry_id,p_kind:payload.kind,p_treatment:treatment,p_next:next,p_expected:payload.expected_version,p_operation:payload.operation_id,p_photo_mode:payload.photo_mode,p_photo_base64:encoded}}) as Json;
    const base=await rest('rpc/portal_passport_extras_pilot_get_v1',{method:'POST',body:baseScope}) as Json;
    if(v2?.enabled!==true||!Array.isArray(v2.prevention)||typeof base?.writes_enabled!=='boolean')return fail('Údaje prevencie sa nepodarilo načítať.',503);
    return json({data:{...base,prevention:v2.prevention,prevention_v2_enabled:true,prevention_v2_writes_enabled:base.writes_enabled===true}});
  }catch(error){
    const message=error instanceof Error?error.message:'';
    if(message==='Prevention unavailable')return fail('Prevencia nie je dostupná.',403);
    if(message==='Prevention changed')return fail('Záznam sa medzitým zmenil. Znova otvorte preukaz.',409);
    if(message==='Invalid prevention')return fail('Skontrolujte údaje prevencie.',400);
    return fail('Prevenciu sa nepodarilo uložiť alebo načítať.',503);
  }
}
async function passportExtrasPilot(user: Json, payload: Json, action: string) {
  const dogId = payload.dog_id;
  if (Deno.env.get('PASSPORT_EXTRAS_PILOT_ENABLED') !== 'true' ||
      !await authorizedPassportDog(user, dogId, action !== 'get_passport_extras_pilot')) return fail('Preukaz nie je dostupný.', 403);
  const allowWrites = Deno.env.get('PASSPORT_EXTRAS_PILOT_WRITES_ENABLED') === 'true';
  const scope = {p_user_id:String(user.id),p_dog_id:dogId};
  let rpc = 'portal_passport_extras_pilot_get_v1';
  let input: Json = scope;
  if (action !== 'get_passport_extras_pilot') {
    if (!allowWrites) return fail('Ukladanie je pozastavené.',403);
    if (action === 'save_passport_chip_pilot') {
      const chip = payload.chip_number;
      // null is an explicit user-confirmed clear; missing or numeric input is invalid.
      if (chip !== null && (typeof chip !== 'string' || !/^[0-9]{15}$/.test(chip)))
        return fail('Číslo čipu musí mať 15 číslic.');
      rpc = 'portal_passport_extras_pilot_chip_v1';
      input = {...scope,p_chip_number:chip};
    } else {
      const {entry_id,kind,status,remind_on} = payload;
      const treatmentOn = passportExtrasDate(payload.treatment_on);
      const remindOn = remind_on == null ? null : passportExtrasDate(remind_on);
      if (typeof entry_id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entry_id) ||
          (kind !== 'deworming' && kind !== 'external_parasites') ||
          (status !== 'planned' && status !== 'done') || !treatmentOn ||
          (status === 'done' && treatmentOn > localDateIso()) ||
          (remind_on != null && (!remindOn || status !== 'planned' || remindOn > treatmentOn)))
        return fail('Skontrolujte údaje prevencie.');
      rpc = 'portal_passport_extras_pilot_prevention_v1';
      input = {...scope,p_entry_id:entry_id,p_kind:kind,p_status:status,p_treatment_on:treatmentOn,p_remind_on:remindOn};
    }
  }
  try {
    const data = await rest('rpc/'+rpc,{method:'POST',body:input}) as Json;
    const validChip = data?.chip_number===null ||
      (typeof data?.chip_number==='string' && /^[0-9]{15}$/.test(data.chip_number));
    if (!validChip || !Array.isArray(data?.prevention) || typeof data?.writes_enabled!=='boolean')
      return fail('Údaje preukazu sa nepodarilo načítať.',503);
    return json({data:await preventionV2Data(scope,{chip_number:data.chip_number,prevention:data.prevention,writes_enabled:allowWrites && data.writes_enabled})});
  } catch (error) {
    // Don't return raw database/infra error text or payload details to the client.
    const msg = error instanceof Error ? error.message : '';
    if (msg === 'Preukaz nie je dostupný.') return fail(msg,403);
    if (msg === 'História prevencie je plná.') return fail(msg,409);
    return fail('Údaje preukazu sa nepodarilo načítať alebo uložiť.',503);
  }
}

// Read-only gradebook pilot. Never use payload identity and never expose drafts.
async function gradebookPilotCapability(userId: string, dogId: number | null) {
  if(Deno.env.get('GRADEBOOK_PILOT_ENABLED')!=='true'||!Number.isSafeInteger(dogId))return false;
  try {
    return await rest('rpc/portal_gradebook_capability_v1',{method:'POST',body:{p_user:userId,p_dog:dogId}})===true;
  }catch{return false;}
}
async function gradebookPilotBadge(userId: string,dogId: number | null,enabled: Promise<boolean>) {
  if(!await enabled)return 0;
  try {
    const n=await rest('rpc/portal_gradebook_badge_v1',{method:'POST',body:{p_user:userId,p_dog:dogId}});
    return Number.isSafeInteger(n)&&Number(n)>=0?Number(n):0;
  }catch{return 0;}
}
async function gradebookPilotRead(user: Json,payload: Json) {
  const dogId=payload.dog_id,ids=payload.visit_ids;
  if(Deno.env.get('GRADEBOOK_PILOT_ENABLED')!=='true'||!await authorizedPassportDog(user,dogId)||
    !await gradebookPilotCapability(String(user.id),dogId as number))return fail('Gradebook unavailable.',403);
  if(!Array.isArray(ids)||ids.length>500||ids.some(id=>!Number.isSafeInteger(id)||Number(id)<=0))return fail('Invalid gradebook visit list.');
  try{
    const n=await rest('rpc/portal_gradebook_read_v1',{method:'POST',body:{p_user:String(user.id),p_dog:dogId,p_visit_ids:[...new Set(ids)]}});
    if(!Number.isSafeInteger(n)||Number(n)<0)return fail('Gradebook could not load.',503);
    return json({data:{badge:n}});
  }catch{return fail('Gradebook could not load.',503);}
}
async function gradebookPilotEntries(user: Json, payload: Json) {
  const dogId=payload.dog_id;
  if(Deno.env.get('GRADEBOOK_PILOT_ENABLED')!=='true'||!await authorizedPassportDog(user,dogId))
    return fail('Gradebook unavailable.',403);
  const scope={p_user:String(user.id),p_dog:dogId};
  if(!await gradebookPilotCapability(scope.p_user,dogId as number))
    return fail('Gradebook unavailable.',403);
  try{
    const [rows,subjects]=await Promise.all([rest('rpc/portal_gradebook_entries_v1',{method:'POST',body:scope}),rest('rpc/portal_gradebook_catalog_v2',{method:'POST',body:scope})]) as [Array<Json>,Array<Json>];
    if(!Array.isArray(rows)||!Array.isArray(subjects))return fail('Gradebook could not load.',503);
    return json({data:{entries:rows.map(r=>({date:r.date,visit_id:r.visit_id,revision:r.revision,marks:r.marks,note:r.note,day_bee:r.day_bee})),subjects:subjects.map(s=>({id:s.id,sk:s.sk,en:s.en,description_sk:s.description_sk,description_en:s.description_en,active:s.active,sort_order:s.sort_order,revision:s.revision}))}});
  }catch{return fail('Gradebook could not load.',503);}
}

function vetAppointmentDetailsFlag(){return Deno.env.get('PASSPORT_VET_APPOINTMENT_DETAILS_ENABLED')==='true' && Deno.env.get('PASSPORT_VET_APPOINTMENT_PILOT_ENABLED')==='true';}
async function vetAppointmentDetailsCapability(user:Json,dogId:unknown){
  if(!vetAppointmentDetailsFlag())return false;
  try{return await rest('rpc/portal_passport_vet_details_capability_v1',{method:'POST',body:{p_user:String(user.id),p_dog:dogId}})===true;}catch{return false;}
}
async function vetAppointmentNoticeDetails(user:Json,payload:Json){
 const dogId=payload.dog_id;
 if(!vetAppointmentDetailsFlag()||Deno.env.get('PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED')!=='true'||!await authorizedPassportDog(user,dogId,true)||!await vetAppointmentDetailsCapability(user,dogId))return fail('Appointment unavailable',403);
 if(Object.keys(payload).some(key=>!['action','dog_id','notice_id'].includes(key))||!Number.isSafeInteger(payload.notice_id)||Number(payload.notice_id)<=0)return fail('Invalid notice',400);
 try{
  const result=await rest('rpc/portal_passport_vet_notice_details_v1',{method:'POST',body:{p_user:String(user.id),p_dog:dogId,p_notice:payload.notice_id}});
  return json({data:result});
 }catch{return fail('Appointment unavailable',503);}
}
// Bella-only private appointment; no booking/reservation, no direct clinic communication.
async function passportVetAppointment(user: Json, payload: Json, action: string) {
  const dogId=payload.dog_id;
  if (Deno.env.get('PASSPORT_VET_APPOINTMENT_PILOT_ENABLED')!=='true' || !await authorizedPassportDog(user,dogId,true))
    return fail('Termín nie je dostupný.',403);
  const details=action.endsWith('_details_v1');
  if(details&&!await vetAppointmentDetailsCapability(user,dogId))return fail('Appointment unavailable',403);
  const writes=Deno.env.get('PASSPORT_VET_APPOINTMENT_PILOT_WRITES_ENABLED')==='true';
  const reminders=Deno.env.get('PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED')==='true';
  const scope={p_user_id:String(user.id),p_dog_id:dogId};
  let input:Json={...scope,p_action:'get'};
  if (!action.startsWith('get_')) {
    if(!writes)return fail('Ukladanie termínov je pozastavené.',403);
    const {appointment_id,expected_revision}=payload;
    if(typeof appointment_id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(appointment_id)||
       !Number.isSafeInteger(expected_revision)||Number(expected_revision)<0)return fail('Skontrolujte údaje termínu.');
    input={...scope,p_action:action.startsWith('cancel_')?'cancel':'save',p_appointment_id:appointment_id,p_expected_revision:expected_revision};
    if(action.startsWith('save_')){
      const date=passportExtrasDate(payload.scheduled_on),time=payload.scheduled_time,purpose=payload.purpose;
      if(!date||date<localDateIso()||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||
          (purpose!=='vaccination'&&purpose!=='other'))return fail('Skontrolujte dátum a čas termínu.');
      input={...input,p_scheduled_on:date,p_scheduled_time:time,p_purpose:purpose};
      if(details){
        const kind=payload.vaccination_type??null, raw=payload.other_reason??null;
        if((raw!==null&&(typeof raw!=='string'||Array.from(raw).length>200||/[\u0000-\u001f\u007f-\u009f]/.test(raw)))||
          (purpose==='vaccination'&&(!['rabies','infectious','kennel_cough'].includes(String(kind))||kind!==String(kind)||(typeof raw==='string'&&raw.trim()!=='')))||
          (purpose==='other'&&kind!==null))return fail('Invalid appointment details',400);
        input={...input,p_vaccination_type:kind,p_other_reason:typeof raw==='string'?raw.trim()||null:null};
      }
    }
  }
  try {
    const data=await rest(details?'rpc/portal_passport_vet_appointment_details_v1':'rpc/portal_passport_vet_appointment_v1',{method:'POST',body:input});
    return json({data:{appointment:data,writes_enabled:writes,reminders_enabled:reminders}});
  }catch(error){
    const message=error instanceof Error?error.message:'';
    if(details&&message==='Appointment unavailable')return fail(message,403);
    if(details&&message==='Appointment changed')return fail(message,409);
    if(details&&message==='Invalid appointment details')return fail(message,400);
    if(message==='Termín nie je dostupný.')return fail(message,403);
    if(message==='Termín sa zmenil. Znova otvorte preukaz.')return fail(message,409);
    if(message==='Skontrolujte dátum a čas termínu.'||message==='Najprv pridajte svojho veterinára.')return fail(message,400);
    return fail('Termín sa nepodarilo načítať alebo uložiť.',503);
  }
}
function passportL4PilotEnabled() {
  return Deno.env.get('PASSPORT_VACCINE_L4_PILOT_ENABLED') === 'true';
}
async function passportVaccine(user: Json, payload: Json, action: string) {
  const userId=String(user.id);
  const dogId=payload.dog_id;
  if (!await authorizedPassportDog(user, dogId)) return fail('Táto úprava nie je dostupná.', 403);
  const kind = payload.vaccination_type;
  if (kind !== 'rabies' && kind !== 'infectious' && kind !== 'kennel_cough' && kind !== 'lepto_l4') return fail('Vyberte očkovanie.');
  if (kind === 'lepto_l4' && !passportL4PilotEnabled()) return fail('Táto úprava nie je dostupná.',403);
  const scope = {p_user_id:userId,p_dog_id:dogId,p_type:kind};
  const details = () => rest('rpc/portal_passport_vaccine_detail', {method:'POST',body:scope}) as Promise<Json>;
  const canWrite = Deno.env.get('PASSPORT_VACCINE_PILOT_WRITES_ENABLED') === 'true';
  if (action === 'get_passport_vaccine') {
    const {proof_path, pending_until, pending_proof_path} = await details();
    const prefix = 'dogs/' + dogId + '/passport-drafts/' + kind + '/';
    const pendingFile = typeof pending_proof_path === 'string' && pending_proof_path.startsWith(prefix)
      ? pending_proof_path.slice(prefix.length) : '';
    const pendingPhotoEnabled = Deno.env.get('PASSPORT_VACCINE_PENDING_PROOF_PILOT_ENABLED') === 'true';
    const pendingProofUrl = pendingPhotoEnabled && pending_until &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.jpg$/.test(pendingFile)
      ? await signedVaccinationProofUrl(pending_proof_path,120) : null;
    return json({data:{proof_url:await signedVaccinationProofUrl(proof_path),pending_until,pending_proof_url:pendingProofUrl,writes_enabled:canWrite}});
  }
  if (!canWrite) return fail('Príjem návrhov je pozastavený.',403);
  if (action === 'upload_passport_vaccine_proof') {
    const {pending_until} = await details();
    if (pending_until) return fail('Návrh už čaká na kontrolu.', 409);
    const bytes = await verifiedJpeg(payload.image_data, VACCINE_JPEG_BYTES);
    const uploadId = crypto.randomUUID();
    const path = 'dogs/' + dogId + '/passport-drafts/' + kind + '/' + uploadId + '.jpg';
    const response = await fetch(SUPABASE_URL + '/storage/v1/object/vaccination-proof-photos/' + path, {
      method:'POST',headers:{apikey:SERVICE_KEY,Authorization:'Bearer ' + SERVICE_KEY,'Content-Type':'image/jpeg','x-upsert':'false'},body:bytes,
    });
    if (!response.ok) return fail('Novú fotografiu sa nepodarilo nahrať. Skúste znova.', 502);
    return json({data:{upload_id:uploadId}});
  }
  const uploadId = payload.upload_id;
  const until = typeof payload.valid_until === 'string' && validIsoDate(payload.valid_until);
  const previous = payload.previous_valid_until;
  if (typeof uploadId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(uploadId) ||
      !until || (previous !== null && (typeof previous !== 'string' || !validIsoDate(previous)))) return fail('Skontrolujte fotografiu a dátum platnosti.');
  return json({data:await rest('rpc/portal_submit_passport_vaccine', {method:'POST',body:{
    ...scope, p_upload_id:uploadId, p_valid_until:until, p_previous_valid_until:previous,
  }})});
}

async function staffPassportVaccine(userId: string, payload: Json, action: string) {
  // Staff never supplies an owner or dog. Bind each event to its current
  // submitter, then use the existing transactional RPC with that exact pair.
  if(passportRolloutV623()){
    const listing=action==='admin_passport_review_ids';
    const ids=listing?payload.event_ids:[payload.event_id];
    if(!Array.isArray(ids)||ids.length>50||ids.some(i=>!Number.isSafeInteger(i)||i<=0))return fail('Neplatný rozsah kontroly.');
    if(!ids.length)return json({data:[]});
    const rows=await rest('rpc/portal_staff_passport_targets_v623',{method:'POST',body:{p_staff:userId,p_events:ids}});
    if(!Array.isArray(rows)||new Set(rows.map(r=>r.id)).size!==rows.length||
      rows.some(r=>!ids.includes(r.id)||!Number.isSafeInteger(r.dog_id)||r.dog_id<1||typeof r.submitter!=='string'))return fail('Neplatný rozsah kontroly.',403);
    if(!listing){
      if(!rows.length)return staffPassportPairV623(userId,payload,action);
      return staffPassportPairV623(userId,payload,action,rows[0].submitter,String(rows[0].dog_id));
    }
    const pairs=new Map<string,{owner:string,dog:string,ids:number[]}>();
    for(const id of new Set(ids)){
      const row=rows.find(r=>r.id===id);
      const owner=row?.submitter??Deno.env.get('PASSPORT_VACCINE_PILOT_USER_ID'),dog=String(row?.dog_id??Deno.env.get('PASSPORT_VACCINE_PILOT_DOG_ID'));
      if(!owner||!/^[1-9]\d*$/.test(dog))continue;
      const key=owner+':'+dog,group=pairs.get(key)||{owner,dog,ids:[] as number[]};group.ids.push(id);pairs.set(key,group);
    }
    const result:number[]=[];
    for(const {owner,dog,ids:eventIds} of pairs.values()){
      const accepted=await rest('rpc/portal_staff_passport_review_ids',{method:'POST',body:{p_staff_id:userId,p_user_id:owner,p_dog_id:Number(dog),p_event_ids:eventIds}});
      if(Array.isArray(accepted))result.push(...accepted.filter(i=>eventIds.includes(i)));
    }
    return json({data:result.sort((a,b)=>a-b)});
  }
  return staffPassportPairV623(userId,payload,action);
}
async function staffPassportPairV623(userId:string,payload:Json,action:string,owner?:string,selected?:string){
  const account = owner || Deno.env.get('PASSPORT_VACCINE_PILOT_USER_ID');
  const dog = selected || Deno.env.get('PASSPORT_VACCINE_PILOT_DOG_ID') || '';
  const dogId = Number(dog);
  if (!account || !/^[1-9]\d*$/.test(dog) || !Number.isSafeInteger(dogId)) {
    return action === 'admin_passport_review_ids' ? json({data:[]}) : fail('Pilotná kontrola nie je dostupná.',403);
  }
  const validId = (id: unknown) => Number.isSafeInteger(id) && Number(id) > 0;
  const scope = {p_staff_id:userId,p_user_id:account,p_dog_id:dogId};
  if (action === 'admin_passport_review_ids') {
    const ids = payload.event_ids;
    if (!Array.isArray(ids) || ids.length > 50 || !ids.every(validId)) return fail('Neplatný rozsah kontroly.');
    if (!ids.length) return json({data:[]});
    return json({data:await rest('rpc/portal_staff_passport_review_ids',{method:'POST',body:{...scope,p_event_ids:ids}})});
  }
  const eventId = payload.event_id;
  const deciding = action === 'admin_passport_review_decide';
  const canDecide = Deno.env.get('PASSPORT_VACCINE_PILOT_WRITES_ENABLED') === 'true';
  if (deciding && !canDecide) return fail('Rozhodovanie o návrhoch je pozastavené.',403);
  const decision = deciding ? payload.decision : null;
  if (!validId(eventId) || (deciding && decision !== 'approved' && decision !== 'rejected')) return fail('Neplatné rozhodnutie.');
  const result = await rest('rpc/portal_staff_passport_review',{method:'POST',body:{...scope,p_event_id:eventId,p_decision:decision}}) as Json;
  if (deciding) return json({data:result});
  const {proof_path, previous_valid_until, proposed_valid_until} = result;
  return json({data:{previous_valid_until,proposed_valid_until,proof_url:await signedVaccinationProofUrl(proof_path,120),decisions_enabled:canDecide}});
}

function dogCarePatch(payload: Json, cleaned: Json, vaccinationsProvided: boolean): Json {
  // Updating vaccination dates must not overwrite unrelated care notes from a stale form.
  if (vaccinationsProvided) return {};
  return payload.care_fields_version === 2
    ? { allergies: cleaned.allergies, temperament: cleaned.temperament }
    : { allergies: cleaned.allergies };
}

async function saveDog(user: Json, payload: Json, token: string) {
  const cleaned = cleanDogPayload(payload);
  const userId = String(user.id);
  const dogId = Number(payload.dog_id || 0);
  const vaccinationsProvided = Array.isArray(payload.vaccinations);
  const requiredVaccinations = ['rabies', 'infectious', 'kennel_cough'];
  const today = localDateIso();
  const allDatesPresent = vaccinationsProvided && requiredVaccinations.every((type) =>
    cleaned.vaccinations.some((v) => v.type === type && !!v.valid_until)
  );
  const hasExpiredVaccination = vaccinationsProvided && cleaned.vaccinations.some((v) =>
    requiredVaccinations.includes(v.type) && !!v.valid_until && String(v.valid_until) < today
  );
  const datesComplete = allDatesPresent && !hasExpiredVaccination;
  if (dogId) {
    const ownedDog = (await linkedDogs(userId)).find(dog => Number(dog.id) === dogId);
    if (!ownedDog) throw new Error('Tento psík nie je priradený k vášmu účtu.');
    let customerName: string | null = null;
    if (Object.hasOwn(payload, 'customer_name')) {
      if (vaccinationsProvided || payload.care_fields_version !== 2 || !await authorizedPassportDog(user, dogId)) {
        throw new Error('Táto úprava mena nie je dostupná.');
      }
      customerName = typeof payload.customer_name === 'string' ? payload.customer_name.trim() : null;
      if (!customerName || customerName.length > 100 || /[\p{Cc}]/u.test(customerName)) {
        throw new Error('Zadajte meno psíka do 100 znakov.');
      }
    }
    if (!vaccinationsProvided && payload.care_fields_version !== 2 && ownedDog.temperament) {
      throw new Error('Údaje psíka majú nové samostatné polia. Obnovte aplikáciu a skúste uloženie znova.');
    }
    let proofRows: Array<Json> = [];
    if (vaccinationsProvided && datesComplete) {
      proofRows = await rest(
        'vaccination_proofs?dog_id=eq.' + dogId + '&is_current=eq.true&select=id&limit=1',
      ) as Array<Json>;
    }
    if (payload.require_vaccination_proof === true) {
      if (!allDatesPresent) throw new Error('Doplňte platnosť všetkých troch očkovaní.');
      if (hasExpiredVaccination) throw new Error('Očkovanie je po platnosti. Aktualizujte dátum „Platí do“.');
      if (!proofRows.length) throw new Error('Nahrajte aspoň jednu fotografiu očkovacieho preukazu.');
    }
    const dogPatch: Json = {
      age_text: cleaned.age_text,
      birth_date: cleaned.birth_date,
      breed: cleaned.breed,
      weight_kg: cleaned.weight_kg,
      sex: cleaned.sex,
      neutered: cleaned.neutered,
      ...dogCarePatch(payload, cleaned, vaccinationsProvided),
      ...(customerName ? {customer_name:customerName} : {}),
    };
    const dogPath = 'dogs?id=eq.' + dogId;
    if (customerName) {
      const updated = await rest(dogPath + '&owner_id=eq.' + Number(ownedDog.owner_id) + '&active=eq.true&select=id,customer_name',
        {method:'PATCH', body:dogPatch, prefer:'return=representation'}) as Array<Json>;
      if (updated.length !== 1 || updated[0].customer_name !== customerName) {
        throw new Error('Zobrazované meno psíka sa nepodarilo uložiť.');
      }
    } else await rest(dogPath, {method:'PATCH', body:dogPatch});
    if (vaccinationsProvided) {
      return await userRpc('portal_save_vaccinations_v287', {
        p_dog_id: dogId, p_vaccinations: cleaned.vaccinations,
        p_l4: payload.lepto_l4_until || null,
        p_include_l4: payload.include_optional_l4 === true,
      }, token);
    }
    const completeVaccinations = datesComplete && proofRows.length > 0;
    if (completeVaccinations) {
      await rest('portal_dog_onboarding?on_conflict=user_id,dog_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          user_id: userId,
          dog_id: dogId,
          details_prompt_answered_at: new Date().toISOString(),
          details_prompt_skipped: false,
        },
      });
    }
    return { dog_id: dogId, linked: true, onboarding_complete: completeVaccinations,
      ...(customerName ? {customer_name:customerName} : {}) };
  }

  const submissionId = Number(payload.submission_id || 0);
  const body = { user_id: userId, ...cleaned, status: 'pending' };
  if (submissionId) {
    const { dog_name: _ignoredDogName, ...editableBody } = body;
    const rows = await rest(
      'customer_dog_submissions?id=eq.' + submissionId + '&user_id=eq.' +
      encodeURIComponent(userId) + '&status=eq.pending',
      { method: 'PATCH', body: editableBody, prefer: 'return=representation' },
    ) as Array<Json>;
    if (!rows.length) throw new Error('Profil psíka už nie je možné upraviť.');
    return rows[0];
  }
  const rows = await rest('customer_dog_submissions', {
    method: 'POST',
    body,
    prefer: 'return=representation',
  }) as Array<Json>;
  return rows[0];
}

async function sendMessage(user: Json, staff: boolean, payload: Json) {
  const userId = String(user.id);
  const body = cleanText(payload.message, 2000);
  if (!body) throw new Error('Napíšte správu.');
  let customerUserId = userId;
  let senderRole = 'customer';
  let conversationId = Number(payload.conversation_id || 0);

  if (staff) {
    senderRole = 'staff';
    if (!conversationId) throw new Error('Konverzácia sa nenašla.');
    const rows = await rest('portal_conversations?id=eq.' + conversationId + '&select=customer_user_id&limit=1') as Array<Json>;
    if (!rows.length) throw new Error('Konverzácia sa nenašla.');
    customerUserId = String(rows[0].customer_user_id);
  } else {
    const profiles = await rest('customer_profiles?user_id=eq.' + encodeURIComponent(userId) + '&select=status&limit=1') as Array<Json>;
    if (profiles[0]?.status === 'suspended') throw new Error('Účet je pozastavený. Kontaktujte Chvostíkovo telefonicky.');
    const rows = await rest('portal_conversations?customer_user_id=eq.' + encodeURIComponent(userId) + '&select=id&limit=1') as Array<Json>;
    if (rows.length) conversationId = Number(rows[0].id);
    else {
      const created = await rest('portal_conversations', {
        method: 'POST',
        body: { customer_user_id: userId },
        prefer: 'return=representation',
      }) as Array<Json>;
      conversationId = Number(created[0]?.id || 0);
    }
  }
  if (!conversationId) throw new Error('Konverzáciu sa nepodarilo vytvoriť.');

  const bookingId = Number(payload.booking_request_id || 0) || null;
  if (bookingId && !staff) {
    const rows = await rest(
      'customer_booking_requests?id=eq.' + bookingId + '&user_id=eq.' + encodeURIComponent(userId) + '&select=id&limit=1',
    ) as Array<Json>;
    if (!rows.length) throw new Error('Vybraná rezervácia nepatrí k vášmu účtu.');
  }
  const rows = await rest('portal_messages', {
    method: 'POST',
    body: {
      conversation_id: conversationId,
      sender_user_id: userId,
      sender_role: senderRole,
      body,
      booking_request_id: bookingId,
    },
    prefer: 'return=representation',
  }) as Array<Json>;
  return { conversation_id: conversationId, message: rows[0], customer_user_id: customerUserId };
}

async function markMessagesRead(userId: string, staff: boolean, conversationId: number) {
  if (staff) {
    await rest('portal_messages?conversation_id=eq.' + conversationId + '&sender_role=eq.customer&read_at=is.null', {
      method: 'PATCH', body: { read_at: new Date().toISOString() },
    });
  } else {
    const conversations = await rest(
      'portal_conversations?id=eq.' + conversationId + '&customer_user_id=eq.' + encodeURIComponent(userId) + '&select=id&limit=1',
    ) as Array<Json>;
    if (!conversations.length) throw new Error('Konverzácia sa nenašla.');
    const readAt = new Date().toISOString();
    await rest('portal_messages?conversation_id=eq.' + conversationId + '&sender_role=eq.staff&read_at=is.null', {
      method: 'PATCH', body: { read_at: readAt },
    });
    // Shadow notification for the same conversation is read together with the actual message.
    await rest('portal_notifications?recipient_user_id=eq.' + encodeURIComponent(userId)
      + '&notification_type=eq.staff_message_customer&entity_type=eq.conversation&entity_id=eq.'
      + conversationId + '&read_at=is.null&created_at=lte.' + encodeURIComponent(readAt), {
      method: 'PATCH', body: { read_at: readAt },
    });
  }
  return true;
}

async function uploadVaccinationProofs(userId: string, staff: boolean, payload: Json) {
  const dogId = Number(payload.dog_id || 0);
  if (!dogId) throw new Error('Psík sa nenašiel.');
  if (!staff && !await ownsDog(userId, dogId)) {
    throw new Error('Tento psík nie je priradený k vášmu účtu.');
  }
  const images = Array.isArray(payload.images) ? payload.images : [];
  if (!images.length) throw new Error('Vyberte aspoň jednu fotografiu očkovacieho preukazu.');
  if (images.length > 5) throw new Error('Naraz môžete nahrať najviac 5 fotografií.');

  const decoded: Uint8Array[] = [];
  for (const value of images) decoded.push(await verifiedJpeg(value, VACCINE_JPEG_BYTES));

  const append = payload.append === true;
  const replaceId = payload.replace_proof_id == null ? 0 : Number(payload.replace_proof_id);
  if (!Number.isSafeInteger(replaceId) || replaceId < 0) throw new Error('Neplatná fotografia na úpravu.');
  if (replaceId && images.length !== 1) throw new Error('Na jedno miesto vyberte jednu novú fotografiu.');
  const preserve = append || replaceId > 0;
  const existing = await rest(
    'vaccination_proofs?dog_id=eq.' + dogId + '&is_current=eq.true&select=id,dog_id,batch_id,storage_path,source,uploaded_at&order=uploaded_at.desc',
  ) as Array<Json>;
  if (replaceId && !existing.some(row => Number(row.id) === replaceId)) {
    throw new Error('Táto fotografia už nie je aktuálna. Obnovte si prehľad.');
  }
  if ((preserve ? existing.length : 0) + images.length - (replaceId ? 1 : 0) > 5) {
    throw new Error('Na jedného psíka možno uložiť najviac 5 fotografií.');
  }
  const batchId = preserve && existing.length ? String(existing[0].batch_id) : crypto.randomUUID();
  const uploadedAt = new Date().toISOString();
  const source = staff ? 'staff' : 'customer';
  const uploadedPaths: string[] = [];
  let insertedCurrentRows = false;
  try {
    for (const bytes of decoded) {
      const path = 'dogs/' + dogId + '/' + batchId + '/' + crypto.randomUUID() + '.jpg';
      const objectPath = path.split('/').map(encodeURIComponent).join('/');
      const response = await fetch(
        SUPABASE_URL + '/storage/v1/object/vaccination-proof-photos/' + objectPath,
        {
          method: 'POST',
          headers: {
            apikey: SERVICE_KEY,
            Authorization: 'Bearer ' + SERVICE_KEY,
            'Content-Type': 'image/jpeg',
            'Cache-Control': '3600',
            'x-upsert': 'false',
          },
          body: bytes,
        },
      );
      if (!response.ok) {
        const detail = await response.text();
        throw new Error('Fotografiu očkovania sa nepodarilo uložiť: ' + detail.slice(0, 160));
      }
      uploadedPaths.push(path);
    }

    const inserted = await rest('vaccination_proofs', {
      method: 'POST',
      body: uploadedPaths.map((path) => ({
        dog_id: dogId,
        uploaded_by: userId,
        batch_id: batchId,
        storage_path: path,
        source,
        is_current: true,
        uploaded_at: uploadedAt,
      })),
      prefer: 'return=representation',
    }) as Array<Json>;
    insertedCurrentRows = true;

    // Store the new proof first. Failed cleanup keeps the old proof visible and
    // returns a warning so its owner can retry Delete without uploading again.
    let cleanupWarning: string | null = null;
    const obsolete = replaceId ? existing.filter(row => Number(row.id) === replaceId) : (append ? [] : existing);
    for (const row of obsolete) {
      try { await permanentlyRemoveVaccinationProof(row, dogId); }
      catch { cleanupWarning = 'Nová fotografia je uložená. Pôvodnú sa nepodarilo vymazať. Skúste ju vymazať cez ceruzku.'; }
    }

    return {
      dog_id: dogId,
      batch_id: batchId,
      cleanup_warning: cleanupWarning,
      proofs: await adminVaccinationProofs(dogId),
    };
  } catch (error) {
    // Never delete the photo object after its database row was inserted.
    if (uploadedPaths.length && !insertedCurrentRows) {
      await fetch(SUPABASE_URL + '/storage/v1/object/vaccination-proof-photos', {
        method: 'DELETE',
        headers: {
          apikey: SERVICE_KEY,
          Authorization: 'Bearer ' + SERVICE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prefixes: uploadedPaths }),
      }).catch(() => undefined);
    }
    throw error;
  }
}

// Storage API removes actual bytes; SQL alone would leave billable orphan objects.
async function permanentlyRemoveVaccinationProof(row: Json, dogId: number) {
  const path = String(row.storage_path || '');
  if (!path.startsWith('dogs/' + dogId + '/') || path.includes('..')) throw new Error('Neplatná cesta fotografie.');
  const response = await fetch(SUPABASE_URL + '/storage/v1/object/vaccination-proof-photos', {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefixes: [path] }),
  });
  if (!response.ok) throw new Error('Fotografiu sa nepodarilo vymazať z úložiska. Skúste to znova.');
  // Retain the metadata until Storage succeeds. A failed metadata delete can be
  // retried with the same ID; Storage removal is idempotent.
  await rest('vaccination_proofs?dog_id=eq.' + dogId + '&id=eq.' + Number(row.id), { method: 'DELETE' });
}

async function deleteVaccinationProof(userId: string, staff: boolean, payload: Json) {
  const dogId = Number(payload.dog_id), proofId = Number(payload.proof_id);
  if (!Number.isSafeInteger(dogId) || dogId <= 0 || !Number.isSafeInteger(proofId) || proofId <= 0) throw new Error('Neplatná fotografia očkovacieho preukazu.');
  if (!staff && !await ownsDog(userId, dogId)) throw new Error('Tento psík nie je priradený k vášmu účtu.');
  const rows = await rest('vaccination_proofs?dog_id=eq.' + dogId + '&id=eq.' + proofId + '&is_current=eq.true&select=id,dog_id,storage_path') as Array<Json>;
  if (rows.length !== 1) throw new Error('Fotografia už nie je aktuálna. Obnovte si prehľad.');
  await permanentlyRemoveVaccinationProof(rows[0], dogId);
  return { dog_id: dogId, proofs: await adminVaccinationProofs(dogId) };
}

async function adminPushStatuses(payload: Json) {
  const ids = Array.isArray(payload.user_ids) ? [...new Set(payload.user_ids.map(String))].slice(0,500) : [];
  if (ids.some(id => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) throw new Error('Neplatný zákaznícky účet.');
  if (!ids.length) return [];
  const rows = await rest('portal_push_subscriptions?user_id=' + encodeURIComponent(inFilter(ids)) + '&active=eq.true&select=user_id') as Array<Json>;
  const counts = new Map<string,number>();
  for (const row of rows) counts.set(String(row.user_id),(counts.get(String(row.user_id))||0)+1);
  return ids.map(user_id => ({user_id,active_devices:counts.get(user_id)||0}));
}

async function adminVaccinationProofs(dogId: number) {
  if (!dogId) throw new Error('Psík sa nenašiel.');
  const rows = await rest(
    'vaccination_proofs?dog_id=eq.' + dogId +
    '&is_current=eq.true&select=id,dog_id,batch_id,storage_path,source,uploaded_at&order=uploaded_at.desc',
  ) as Array<Json>;
  return await withSignedVaccinationProofs(rows);
}

// Staff management only. Retain the private object/history; remove it from both apps.
async function adminDeleteVaccinationProof(payload: Json) {
  const dogId = Number(payload.dog_id), proofId = Number(payload.proof_id);
  if (!Number.isSafeInteger(dogId) || dogId <= 0 || !Number.isSafeInteger(proofId) || proofId <= 0) {
    throw new Error('Neplatná fotografia očkovacieho preukazu.');
  }
  const removed = await rest('vaccination_proofs?dog_id=eq.' + dogId + '&id=eq.' + proofId + '&is_current=eq.true', {
    method: 'PATCH', body: { is_current: false, replaced_at: new Date().toISOString() }, prefer: 'return=representation',
  }) as Array<Json>;
  if (removed.length !== 1) throw new Error('Fotografia už nie je aktuálna. Obnovte si prehľad.');
  return { dog_id: dogId, proofs: await adminVaccinationProofs(dogId) };
}

async function removeProfilePhoto(path: string) {
  await fetch(SUPABASE_URL + '/storage/v1/object/dog-profile-photos', {
    method:'DELETE', headers:{apikey:SERVICE_KEY,Authorization:'Bearer ' + SERVICE_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({prefixes:[path]}),
  }).catch(() => undefined);
}

async function uploadDogPhoto(userId: string, staff: boolean, payload: Json) {
  const dogId = Number(payload.dog_id || 0);
  if (!dogId) throw new Error('Psík sa nenašiel.');
  if (!staff && !await ownsDog(userId, dogId)) {
    throw new Error('Tento psík nie je priradený k vášmu účtu.');
  }

  const bytes = await verifiedJpeg(payload.image_data, PROFILE_JPEG_BYTES);

  const currentRows = await rest(
    staff ? 'dogs?id=eq.' + dogId + '&select=photo_path&limit=1' : 'customer_dog_photos?dog_id=eq.' + dogId + '&user_id=eq.' + encodeURIComponent(userId) + '&select=photo_path&limit=1',
  ) as Array<Json>;
  if (staff && !currentRows.length) throw new Error('Psík sa nenašiel.');
  const previousPath = cleanText(currentRows[0]?.photo_path, 500);
  const path = (staff ? 'dogs/' : 'customers/' + userId + '/' + dogId + '/') + crypto.randomUUID() + '.jpg';
  const objectPath = path.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(
    SUPABASE_URL + '/storage/v1/object/dog-profile-photos/' + objectPath,
    {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: 'Bearer ' + SERVICE_KEY,
        'Content-Type': 'image/jpeg',
        'Cache-Control': '3600',
        'x-upsert': 'false',
      },
      body: bytes,
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error('Fotografiu sa nepodarilo uložiť: ' + detail.slice(0, 180));
  }

  const updatedAt = new Date().toISOString();
  try {
    await rest(staff ? 'dogs?id=eq.' + dogId : 'customer_dog_photos?on_conflict=dog_id,user_id', {
      method: staff ? 'PATCH' : 'POST',
      prefer: staff ? undefined : 'resolution=merge-duplicates,return=representation',
      body: staff ? {photo_path:path,photo_updated_at:updatedAt} : {dog_id:dogId,user_id:userId,photo_path:path},
    });
  } catch (error) {
    await removeProfilePhoto(path);
    throw error;
  }
  if (previousPath && previousPath.startsWith(staff ? 'dogs/' : 'customers/' + userId + '/' + dogId + '/')) await removeProfilePhoto(previousPath);

  return { dog_id: dogId, photo_path: path, photo_updated_at: updatedAt };
}

async function deleteDogPhoto(userId: string, staff: boolean, payload: Json) {
  const dogId = Number(payload.dog_id || 0);
  if (!dogId) throw new Error('Psík sa nenašiel.');
  if (!staff && !await ownsDog(userId, dogId)) {
    throw new Error('Tento psík nie je priradený k vášmu účtu.');
  }

  const currentRows = await rest(
    staff ? 'dogs?id=eq.' + dogId + '&select=photo_path&limit=1' : 'customer_dog_photos?dog_id=eq.' + dogId + '&user_id=eq.' + encodeURIComponent(userId) + '&select=photo_path&limit=1',
  ) as Array<Json>;
  if (staff && !currentRows.length) throw new Error('Psík sa nenašiel.');

  const previousPath = cleanText(currentRows[0]?.photo_path, 500);
  const updatedAt = new Date().toISOString();
  await rest(staff ? 'dogs?id=eq.' + dogId : 'customer_dog_photos?on_conflict=dog_id,user_id', {
    method: staff ? 'PATCH' : 'POST',
    prefer: staff ? undefined : 'resolution=merge-duplicates,return=representation',
    body: staff ? {photo_path:null,photo_updated_at:updatedAt} : {dog_id:dogId,user_id:userId,photo_path:null},
  });

  if (previousPath && previousPath.startsWith(staff ? 'dogs/' : 'customers/' + userId + '/' + dogId + '/')) await removeProfilePhoto(previousPath);

  return { dog_id: dogId, photo_path: null, photo_updated_at: updatedAt };
}

async function setPhotoVisibility(userId: string, staff: boolean, payload: Json) {
  const dogId = Number(payload.dog_id || 0);
  const granted = payload.granted === true;
  if (!dogId) throw new Error('Psík sa nenašiel.');
  if (!staff && !await ownsDog(userId, dogId)) {
    throw new Error('Tento psík nie je priradený k vášmu účtu.');
  }
  const current = await rest('dogs?id=eq.' + dogId + '&select=id&limit=1') as Array<Json>;
  if (!current.length) throw new Error('Psík sa nenašiel.');
  const decidedAt = new Date().toISOString();
  await rest('dogs?id=eq.' + dogId, {
    method: 'PATCH',
    body: {
      share_name_photo: granted,
      share_name_photo_at: decidedAt,
      share_name_photo_version: DOG_ROSTER_CONSENT_VERSION,
    },
  });
  await rest('dog_visibility_consents', {
    method: 'POST',
    body: { dog_id: dogId, changed_by: userId, granted, consent_version: DOG_ROSTER_CONSENT_VERSION },
  });
  return { dog_id: dogId, granted, decided_at: decidedAt };
}

async function completePushPrompt(user: Json) {
  const userId = String(user.id);
  await ensureProfile(user);
  const answeredAt = new Date().toISOString();
  await rest('customer_profiles?user_id=eq.' + encodeURIComponent(userId), {
    method: 'PATCH',
    body: { push_prompt_answered_at: answeredAt },
  });
  return { answered_at: answeredAt };
}

async function setDogDetailsPrompt(userId: string, payload: Json) {
  const dogId = Number(payload.dog_id || 0);
  if (!dogId || !await ownsDog(userId, dogId)) {
    throw new Error('Tento psík nie je priradený k vášmu účtu.');
  }
  const answeredAt = new Date().toISOString();
  const skipped = payload.skipped === true;
  await rest('portal_dog_onboarding?on_conflict=user_id,dog_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      user_id: userId,
      dog_id: dogId,
      details_prompt_answered_at: answeredAt,
      details_prompt_skipped: skipped,
    },
  });
  return { dog_id: dogId, skipped, answered_at: answeredAt };
}

async function userRpc(name: string, args: Json, token: string) {
  return await rest('rpc/' + name, {
    method: 'POST',
    body: args,
    token,
    prefer: 'return=representation',
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!SUPABASE_URL || !SERVICE_KEY) return fail('Chýba konfigurácia servera.', 500);
  try {
    const auth = await getUser(req);
    const user = auth.user as Json;
    if (passportRolloutV623() && req.headers.get('x-client-info')==='chvo-pwa/623') passportRequestsV623.add(user);
    const token = auth.token;
    const staff = await isStaff(String(user.id));
    if (!staff) { const denied=await securityAccessV336(req,SUPABASE_URL,SERVICE_KEY,CORS);if(denied)return denied; }
    if (!staff && req.method==='GET') { const limited=await securityLimitV336(req,'bootstrap_user',String(user.id),SUPABASE_URL,SERVICE_KEY,CORS);if(limited)return limited; }

    if (req.method === 'GET') {
      const result = await customerBootstrap(user, token);
      return json({ ...result, is_staff: staff, staff: staff ? await staffBootstrap() : null });
    }
    if (req.method !== 'POST') return fail('Nepodporovaná metóda.', 405);

    let rawBody:string;
    try { rawBody=await boundedBody(req,9_000_000); } catch(error) { if(error instanceof BodyLimitError)return fail(error.message,413); throw error; }
    let body:Json={};try{body=JSON.parse(rawBody)}catch{}
    const action = String(body.action || '');
    if(!staff){const scope=action==='send_message'?'message_user':action.startsWith('upload_')?'upload_user':'mutation_user';const limited=await securityLimitV336(req,scope,String(user.id),SUPABASE_URL,SERVICE_KEY,CORS);if(limited)return limited;}
    if (action === 'maintenance_access') {
      // Application maintenance is a presentation gate, never an auth bypass.
      // Enrollment never opens maintenance, even for another linked owner of the pilot dog.
      if (user.id !== Deno.env.get('PASSPORT_VACCINE_PILOT_USER_ID')) return json({ data: { allowed: false } });
      try { return json({ data: { allowed: await authorizedPassportDog(user, Number(Deno.env.get('PASSPORT_VACCINE_PILOT_DOG_ID'))) } }); }
      catch (_) { return json({ data: { allowed: false } }); }
    }
    if (action === 'get_gradebook_pilot') return await gradebookPilotEntries(user,body);
    if (action === 'mark_gradebook_read') return await gradebookPilotRead(user,body);
    if (action === 'get_passport_pending_classmates') return await pendingPassportClassmates(user, body);
    if (action === 'get_passport_vet' || action === 'save_passport_vet') return await passportVet(user, body, action);
    if (['get_passport_vet_hours_suggestion','submit_passport_vet_hours_suggestion','withdraw_passport_vet_hours_suggestion'].includes(action)) return await passportVetHoursSuggestion(user,body,action);
    if (['get_passport_vet_appointment_pilot','save_passport_vet_appointment_pilot','cancel_passport_vet_appointment_pilot','get_passport_vet_appointment_details_v1','save_passport_vet_appointment_details_v1','cancel_passport_vet_appointment_details_v1'].includes(action)) return await passportVetAppointment(user,body,action);
    if (action === 'resolve_passport_vet_notice_details_v1') return await vetAppointmentNoticeDetails(user,body);
    if (['get_passport_prevention_photo_v2','save_passport_prevention_v2_pilot'].includes(action)) return await passportPreventionV2(user,body,action);
    if (action === 'get_passport_extras_pilot' || action === 'save_passport_chip_pilot' || action === 'save_passport_prevention_pilot') {
      return await passportExtrasPilot(user, body, action);
    }
    if (action === 'get_passport_vaccine' || action === 'upload_passport_vaccine_proof' || action === 'submit_passport_vaccine') {
      return await passportVaccine(user, body, action);
    }
    if (action === 'admin_passport_review_ids' || action === 'admin_passport_review_detail' || action === 'admin_passport_review_decide') {
      if (!staff) return fail('Prístup len pre personál.',403);
      return await staffPassportVaccine(String(user.id),body,action);
    }
    if (action === 'save_profile') return json({ data: await saveProfile(user, body) });
    if (action === 'save_dog') {
      await ensureProfile(user);
      return json({ data: await saveDog(user, body, token) });
    }
    if (action === 'upload_vaccination_proofs') {
      return json({ data: await uploadVaccinationProofs(String(user.id), staff, body) });
    }
    if (action === 'delete_vaccination_proof') {
      return json({ data: await deleteVaccinationProof(String(user.id), staff, body) });
    }
    if (action === 'upload_dog_photo') {
      return json({ data: await uploadDogPhoto(String(user.id), staff && body.photo_scope !== 'account', body) });
    }
    if (action === 'delete_dog_photo') {
      return json({ data: await deleteDogPhoto(String(user.id), staff && body.photo_scope !== 'account', body) });
    }
    if (action === 'set_photo_visibility') {
      return json({ data: await setPhotoVisibility(String(user.id), staff, body) });
    }
    if (action === 'complete_push_prompt') {
      return json({ data: await completePushPrompt(user) });
    }
    if (action === 'set_dog_details_prompt') {
      return json({ data: await setDogDetailsPrompt(String(user.id), body) });
    }
    if (action === 'request_new_pass') {
      return json({ data: await requestNewPass(user, body) });
    }
    if (action === 'request_late_booking') {
      const dogId = Number(body.dog_id || 0);
      const date = validIsoDate(body.reservation_date);
      const message = cleanText(body.message, 2000);
      if (!dogId || !date || !message) throw new Error('Vyberte psíka, deň a napíšte správu.');
      return json({ data: await userRpc('portal_request_late_booking', {
        p_dog_id: dogId,
        p_reservation_date: date,
        p_message: message,
      }, token) });
    }
    if (action === 'shared_booking_v257') {
      return json({data:await userRpc('portal_shared_booking_v244',{p_items:body.items,p_operation_id:body.operation_id||null,p_expected:body.expected||null},token)});
    }
    if (action === 'request_dogs_bookings') {
      const ids = Array.isArray(body.dog_ids) ? body.dog_ids.map(Number) : [];
      if (!ids.length || ids.length > 2 || new Set(ids).size !== ids.length || ids.some(id=>!Number.isSafeInteger(id)||id<=0)) throw new Error('Vyberte jedného alebo oboch psíkov.');
      return json({ data: await userRpc('portal_request_dogs_batch_v254', {p_dog_ids:ids,p_bookings:body.bookings,p_request_key:body.request_key}, token) });
    }
    if (action === 'request_bookings') {
      const dogId = Number(body.dog_id || 0);
      const items = Array.isArray(body.bookings) ? body.bookings : [];
      if (!Number.isSafeInteger(dogId) || dogId <= 0 || !items.length || items.length > 15) {
        throw new Error('Vyberte psíka a 1 až 15 dní.');
      }
      const bookings = items.map(item => {
        const date = validIsoDate(item?.date);
        const taxiMode = String(item?.taxi_mode || 'none');
        if (!date || !['none', 'pickup', 'dropoff', 'pickup_dropoff'].includes(taxiMode)) {
          throw new Error('Neplatný dátum alebo voľba taxi.');
        }
        return { date, taxi_mode: taxiMode };
      });
      return json({ data: await userRpc('portal_request_bookings_batch', {
        p_dog_id: dogId,
        p_bookings: bookings,
      }, token) });
    }
    if (action === 'request_booking') {
      const dogId = Number(body.dog_id || 0);
      const date = validIsoDate(body.reservation_date);
      const taxiMode = ['none', 'pickup', 'dropoff', 'pickup_dropoff'].includes(String(body.taxi_mode || ''))
        ? String(body.taxi_mode)
        : 'none';
      if (!dogId || !date) throw new Error('Vyberte psíka a deň.');
      return json({ data: await userRpc('portal_request_booking', {
        p_dog_id: dogId,
        p_reservation_date: date,
        p_taxi_mode: taxiMode,
      }, token) });
    }
    if (action === 'cancel_booking') {
      const requestId = Number(body.request_id || 0);
      const reservationId = Number(body.reservation_id || 0);
      const reason = cleanText(body.reason, 500);
      if (requestId) {
        return json({ data: await userRpc('portal_cancel_booking', {
          p_request_id: requestId,
          p_reason: reason,
        }, token) });
      }
      if (reservationId) {
        return json({ data: await userRpc('portal_cancel_reservation', {
          p_reservation_id: reservationId,
          p_reason: reason,
        }, token) });
      }
      throw new Error('Rezervácia sa nenašla.');
    }
    if (action === 'request_taxi_change') {
      const requestId = Number(body.request_id || 0);
      const taxiMode = String(body.taxi_mode || '');
      if (!requestId || !['pickup', 'dropoff', 'pickup_dropoff'].includes(taxiMode)) {
        throw new Error('Vyberte rezerváciu a možnosť taxi.');
      }
      return json({ data: await userRpc('portal_request_taxi_change', {
        p_request_id: requestId,
        p_taxi_mode: taxiMode,
      }, token) });
    }
    if (action === 'mark_notifications_read') {
      const ids = Array.isArray(body.notification_ids) ? [...new Set(body.notification_ids.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))].slice(0,100) : null;
      if (ids && !ids.length) return json({ data: true });
      await rest('portal_notifications?recipient_user_id=eq.' + encodeURIComponent(String(user.id)) + '&read_at=is.null' + (ids ? '&id=' + encodeURIComponent(inFilter(ids)) : ''), {
        method: 'PATCH',
        body: { read_at: new Date().toISOString() },
      });
      return json({ data: true });
    }
    if (action === 'send_message') {
      return json({ data: await sendMessage(user, false, body) });
    }
    if (action === 'mark_messages_read') {
      return json({ data: await markMessagesRead(String(user.id), false, Number(body.conversation_id || 0)) });
    }

    if (!staff) return fail('Nemáte oprávnenie.', 403);
    if (action === 'admin_push_status') {
      return json({ data: await adminPushStatuses(body) });
    }
    if (action === 'admin_chat_photo') {
      return json({ data: { photo_url: await staffChatPhotoUrl() } });
    }
    if (action === 'admin_upload_chat_photo') {
      return json({ data: await uploadStaffChatPhoto(body) });
    }
    if (action === 'admin_vaccination_proofs') {
      return json({ data: await adminVaccinationProofs(Number(body.dog_id || 0)) });
    }
    if (action === 'admin_delete_vaccination_proof') {
      return json({ data: await adminDeleteVaccinationProof(body) });
    }
    if (action === 'admin_send_message') {
      return json({ data: await sendMessage(user, true, body) });
    }
    if (action === 'admin_mark_messages_read') {
      return json({ data: await markMessagesRead(String(user.id), true, Number(body.conversation_id || 0)) });
    }
    if (action === 'staff_photo_urls') {
      const ids = Array.isArray(body.dog_ids)
        ? body.dog_ids.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0).slice(0, 500)
        : [];
      const dogs = ids.length
        ? await rest('dogs?id=' + encodeURIComponent(inFilter(ids)) + '&select=id,owner_id,photo_path,photo_updated_at') as Array<Json>
        : [];
      const photos = ids.length ? await rest('customer_dog_photos?dog_id=' + encodeURIComponent(inFilter(ids)) + '&select=dog_id,user_id,photo_path,updated_at') as Array<Json> : [];
      const userIds = [...new Set(photos.map(photo => String(photo.user_id)))];
      const profiles = userIds.length ? await rest('customer_profiles?user_id=' + encodeURIComponent(inFilter(userIds)) + '&select=user_id,full_name') as Array<Json> : [];
      const links = userIds.length ? await rest('customer_owner_links?user_id=' + encodeURIComponent(inFilter(userIds)) + '&select=user_id,owner_id,allowed_dog_ids') as Array<Json> : [];
      const names = new Map(profiles.map(profile => [String(profile.user_id), profile.full_name]));
      return json({ data: await Promise.all(dogs.map(async (dog) => ({
        id:Number(dog.id), photo_url:await signedPhotoUrl(dog.photo_path), photo_updated_at:dog.photo_updated_at || null,
        owner_photos:await Promise.all(photos.filter(photo => Number(photo.dog_id)===Number(dog.id) && photo.photo_path && links.some(link => String(link.user_id)===String(photo.user_id) && Number(link.owner_id)===Number(dog.owner_id) && (link.allowed_dog_ids==null || (link.allowed_dog_ids as number[]||[]).map(Number).includes(Number(dog.id))))).map(async photo => ({
          owner_name:names.get(String(photo.user_id)) || 'Majiteľ', photo_url:await signedPhotoUrl(photo.photo_path), updated_at:photo.updated_at,
        }))),
      }))) });
    }
    if (action === 'admin_approve_booking') {
      return json({ data: await userRpc('portal_approve_booking', {
        p_request_id: Number(body.request_id || 0),
        p_decision_note: cleanText(body.note, 500),
      }, token) });
    }
    if (action === 'admin_reject_booking') {
      return json({ data: await userRpc('portal_reject_booking', {
        p_request_id: Number(body.request_id || 0),
        p_decision_note: cleanText(body.note, 500),
      }, token) });
    }
    if (action === 'admin_approve_taxi_change') {
      return json({ data: await userRpc('portal_approve_taxi_change', {
        p_request_id: Number(body.request_id || 0),
        p_decision_note: cleanText(body.note, 500),
      }, token) });
    }
    if (action === 'admin_reject_taxi_change') {
      return json({ data: await userRpc('portal_reject_taxi_change', {
        p_request_id: Number(body.request_id || 0),
        p_decision_note: cleanText(body.note, 500),
      }, token) });
    }
    if (action === 'admin_approve_submission') {
      return json({ data: await userRpc('portal_approve_dog_submission', {
        p_submission_id: Number(body.submission_id || 0),
      }, token) });
    }
    if (action === 'admin_reject_submission') {
      const id = Number(body.submission_id || 0);
      await rest('customer_dog_submissions?id=eq.' + id + '&status=eq.pending', {
        method: 'PATCH',
        body: { status: 'rejected', staff_note: cleanText(body.note, 500) },
      });
      return json({ data: true });
    }
    if (action === 'admin_link_existing_dog') {
      return json({ data: await userRpc('portal_link_existing_dog', {
        p_user_id: String(body.user_id || ''),
        p_dog_id: Number(body.dog_id || 0),
      }, token) });
    }
    return fail('Neznáma akcia.', 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(message, /Príliš veľa požiadaviek/.test(message)?429:/prihlás|vypršalo/i.test(message)?401:400);
  }
});

