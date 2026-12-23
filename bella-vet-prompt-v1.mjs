// Pure local-device prompt policy; no call logging, analytics or notification sends.
export function selectVetPrompt(entries,today,seen){
  const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
  if(!validDate(today))return null;
  return entries.filter(e=>!e.submitted&&e.until&&validDate(e.until)&&e.meter&&Number.isInteger(e.meter.days)&&e.meter.days>=0&&e.meter.days<=30).sort((a,b)=>a.meter.days-b.meter.days).map(e=>({...e,stage:e.meter.days<=7?7:30})).find(e=>!seen(e.key,e.until,e.stage))||null;
}
