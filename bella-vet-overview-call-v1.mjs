// Bella overview call target: verified public catalogue only; never claim live availability.
export function vetOverviewCall(contact,clinic,now=new Date()){
  const valid=value=>typeof value==='string'&&/^\+[1-9]\d{7,14}$/.test(value);
  if(!valid(contact?.phone))return null;
  const normal={phone:contact.phone,kind:'reception'};
  if(!clinic||clinic.name!==contact.name||clinic.address!==contact.address||clinic.phone!==contact.phone)return normal;
  const e=clinic.hours?.emergency;
  if(!clinic.hours?.source||!clinic.hours.checked||!e?.source||!e.checked||!valid(e.phone)||e.phone===contact.phone)return normal;
  let parts;try{parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bratislava',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));}catch{return normal;}
  const minute=Number(parts.hour)*60+Number(parts.minute),weekend=['Sat','Sun'].includes(parts.weekday);
  if(!Number.isFinite(minute))return normal;
  // Only explicitly verified fixed schedules. Conditional/holiday hours and gaps remain neutral.
  const range=(value)=>{const m=String(value||'').replace(/[–—]/g,'-').match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/);if(!m)return null;const a=Number(m[1])*60+Number(m[2]),b=Number(m[3])*60+Number(m[4]);return a>=0&&a<1440&&b>=0&&b<=1440&&a!==b?[a,b]:null;};
  const contains=([a,b])=>a<b?minute>=a&&minute<b:minute>=a||minute<b;
  if(e.overnight===true){const night=range(e.hours);if(night&&contains(night))return {phone:e.phone,kind:'night'};
    const day=range(e.daytimeHours);if(!weekend&&day&&contains(day)&&valid(e.daytimePhone))return {phone:e.daytimePhone,kind:'emergency'};return normal;
  }
  // "Outside hours until midnight" means after the verified day's final closing, not every gap.
  if(e.hours==='mimo ordinačných hodín do 24:00'){
    const rows=clinic.hours.rows||[],row=rows.find(r=>weekend?r[1].replace(/[–—]/g,'-')==='Sat-Sun':r[1].replace(/[–—]/g,'-')==='Mon-Fri');
    const opening=range(row?.[2]);if(opening&&opening[0]<opening[1]&&minute>=opening[1])return {phone:e.phone,kind:'emergency'};
  }
  return normal;
}
