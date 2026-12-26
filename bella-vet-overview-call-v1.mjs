// The published timetable is not live availability. Unknown or holiday-specific hours
// must not inherit a normal weekday schedule without an explicit source.
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const validPhone=value=>typeof value==='string'&&/^\+[1-9]\d{7,14}$/.test(value);
function bratislavaParts(now){
  try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(v=>[v.type,v.value]));return {...p,minute:Number(p.hour)*60+Number(p.minute)};}catch{return null;}
}
// Conservative exception-date guard, not a declaration of legal days off. Easter dates
// are calculated for the local calendar. Unpublished clinic-specific exceptions stay unknown.
function possibleHoliday(p){
  const fixed=['01-01','01-06','05-01','05-08','07-05','08-29','09-01','09-15','11-01','11-17','12-24','12-25','12-26'];
  if(fixed.includes(p.month+'-'+p.day))return true;
  const y=Number(p.year),a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;
  const easter=Date.UTC(y,month-1,day),today=Date.UTC(y,Number(p.month)-1,Number(p.day));
  return today===easter-2*86400000||today===easter+86400000;
}
function ranges(value){
  const result=[];
  for(const part of String(value||'').split(',')){
    const match=part.trim().match(/^(\d{1,2}):(\d{2})\s*[-\u2013\u2014]\s*(\d{1,2}):(\d{2})$/);
    if(!match)return null;
    const a=Number(match[1])*60+Number(match[2]),b=Number(match[3])*60+Number(match[4]);
    if(a<0||a>=1440||b<=a||b>1440||Number(match[2])>=60||Number(match[4])>=60||(result.length&&a<result.at(-1)[1]))return null;
    result.push([a,b]);
  }
  return result.length?result:null;
}
function matchingRow(rows,p,holiday){
  if(holiday)return rows.find(row=>/\bholidays?\b/i.test(row[1]||''))||null;
  const ix=days.indexOf(p.weekday);
  return rows.find(row=>String(row[1]||'').split(',').some(t=>{
    const v=t.trim(),m=v.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*[-\u2013\u2014]\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/);
    if(m){const lo=days.indexOf(m[1]),hi=days.indexOf(m[2]);return lo<=ix&&ix<=hi;}
    return v===p.weekday;
  }))||null;
}
function sameVerifiedClinic(contact,clinic){
  return !!(clinic&&clinic.name===contact?.name&&clinic.address===contact?.address&&clinic.phone===contact?.phone&&clinic.hours?.source&&clinic.hours?.checked);
}
function exactUvlf(clinic){return clinic.clinic_id==='registry:13460733'&&clinic.phone==='+421915991474'&&clinic.hours.emergency?.phone==='+421905579559'&&clinic.hours.emergency?.source&&clinic.hours.emergency?.checked;}
const fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export function vetOverviewHours(contact,clinic,now=new Date()){
  if(!sameVerifiedClinic(contact,clinic))return {status:'missing'};
  const p=bratislavaParts(now);if(!p||!Number.isFinite(p.minute))return {status:'unknown'};
  const holiday=possibleHoliday(p),weekend=['Sat','Sun'].includes(p.weekday);
  if(exactUvlf(clinic)&&(holiday||weekend||p.minute<480||p.minute>=915))return {status:'emergency'};
  const row=matchingRow(clinic.hours.rows||[],p,holiday);
  if(!row)return {status:'unknown'};
  if(row[3]==='Closed')return {status:'closed'};
  if(row[3]==='By appointment')return {status:'appointment'};
  const intervals=ranges(row[2]);if(!intervals)return {status:'unknown'};
  const active=intervals.find(([a,b])=>p.minute>=a&&p.minute<b);
  if(active)return {status:'open',until:fmt(active[1])};
  const next=intervals.find(([a])=>p.minute<a);
  return next?{status:'opens',from:fmt(next[0])}:{status:'closed',until:fmt(intervals.at(-1)[1])};
}
export function vetOverviewCall(contact,clinic,now=new Date()){
  if(!validPhone(contact?.phone))return null;
  const normal={phone:contact.phone,kind:'reception'};
  if(!sameVerifiedClinic(contact,clinic))return normal;
  const p=bratislavaParts(now);if(!p||!Number.isFinite(p.minute))return normal;
  const holiday=possibleHoliday(p),weekend=['Sat','Sun'].includes(p.weekday),e=clinic.hours.emergency;
  if(exactUvlf(clinic)){
    // Official clinical scope: weekdays after 15:15, weekends/holidays emergency.
    // The phone routing is separately documented: 15:30-20:00 and 20:00-08:00.
    if(p.minute>=1200||p.minute<480)return {phone:e.phone,kind:'night'};
    if(p.minute>=930&&p.minute<1200&&validPhone(e.daytimePhone))return {phone:e.daytimePhone,kind:'emergency'};
    if(holiday||weekend||p.minute>=915)return {phone:contact.phone,kind:'emergency_contact'};
    return normal;
  }
  if(!e?.source||!e.checked||!validPhone(e.phone)||e.phone===contact.phone)return normal;
  if(clinic.clinic_id==='clinic:cassovet'&&!holiday){
    const row=matchingRow(clinic.hours.rows||[],p,false),intervals=ranges(row?.[2]);
    if(intervals&&p.minute>=intervals.at(-1)[1])return {phone:e.phone,kind:'emergency'};
  }
  return normal;
}

// A recommended contact is based only on the already-published timetable
// and verified clinic identity, never on a claim that someone will answer.
export function vetCurrentContact(contact,clinic,now=new Date()){
  if(!sameVerifiedClinic(contact,clinic))return null;
  const route=vetOverviewCall(contact,clinic,now),hours=vetOverviewHours(contact,clinic,now);
  if(!route)return null;
  if(route.kind==='emergency_contact')return {phone:route.phone,certainty:'verify'};
  if(route.kind==='night'||route.kind==='emergency'||route.kind==='reception'&&hours.status==='open')return {phone:route.phone,certainty:'scheduled'};
  return null;
}
export function vetHoursSummaryText(h,tr,now=new Date()){
  if(h.status==='open')return tr('Dnes otvoren\u00e9 do ','Open today until ')+h.until;
  if(h.status==='opens')return tr('Dnes otvor\u00ed o ','Opens today at ')+h.from;
  if(h.status==='closed')return h.until?tr('Dnes u\u017e zatvoren\u00e9. Ordinovali do ','Closed for today. Hours ended at ')+h.until:tr('Dnes zatvoren\u00e9','Closed today');
  if(h.status==='appointment')return tr('Len na objedn\u00e1vku','By appointment only');
  if(h.status==='emergency'){const p=bratislavaParts(now),reasons=p?[possibleHoliday(p)?tr('sviatok','holiday'):null,['Sat','Sun'].includes(p.weekday)?tr('víkend','weekend'):null].filter(Boolean):[];return tr('Pohotovostný režim','Emergency service')+(reasons.length?' ('+reasons.join(', ')+')':'');}
  if(h.status==='missing')return tr('Ordina\u010dn\u00e9 hodiny neoveren\u00e9','Opening hours unverified');
  return tr('Dne\u0161n\u00e9 hodiny overte telefonicky','Confirm today\u2019s hours by phone');
}
