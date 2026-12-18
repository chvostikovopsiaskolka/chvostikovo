const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('customer-design.js','utf8');
const start=source.indexOf('  function bellaYearVisits('),end=source.indexOf('  function updatePassportPortrait(',start);
assert(start>=0&&end>start,'test calls the actual passport chart renderer');
const toMarkup=(months=[],en=false)=>vm.runInNewContext(source.slice(start,end)+';bellaYearVisits({id:42},"2026-10-12")',{
  state:{data:{monthly_totals:months.map(([month,visits,dog_id=42])=>({dog_id,month:'2026-'+month+'-01',visits})),visits:[]}},
  passportCopyV500:(sk,english)=>en?english:sk,esc:String
});
for(const [months, count, dots] of [[[],0,0],[[['01',3]],0,1],[[['01',3],['02',0],['04',4],['05',6],['06',7],['11',8],['03',100,43]],3,0]]){
 for(const en of [false,true]){
  const h=toMarkup(months,en), fill=h.match(/<g class="passport-year-area" aria-hidden="true">(.*?)<\/g>/)[1],line=h.match(/<g class="passport-year-points">(.*?)<\/g>/)[1];
  assert.equal((fill.match(/ C/g)||[]).length,count);
  assert.equal((line.match(/ C/g)||[]).length,count);
  assert.equal((line.match(/<circle /g)||[]).length,dots);
  const oldLines=[...line.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]);
  const newAreas=[...fill.matchAll(/<path d="([^"]+) L\S+ 101 H\S+ Z"/g)].map(m=>m[1]);
  assert.deepEqual(newAreas,oldLines,'area uses the existing curve, closes to y(0) and leaves gaps');
  assert(!h.includes('>100<'),'another dog is not part of this chart');
  assert(!h.includes('<dd>8</dd>'),'future month remains unavailable');
 }
}
console.log('PASS Bellin chart area follows exact existing points, no missing-month bridge or other-dog data');
