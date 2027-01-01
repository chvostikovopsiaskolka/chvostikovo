const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('customer-design.js','utf8');
const dateSource=fs.readFileSync('app.js','utf8').match(/^const skDate=.*;$/m)?.[0];assert(dateSource,'actual shared date formatter');
const start=source.indexOf('  function bellaVisitYearSourceV595('),end=source.indexOf('  function updatePassportPortrait(',start);
assert(start>=0&&end>start,'test calls actual Passport visit renderer');
const markup=(months=[],dates=[],en=false,today='2026-10-12',year=today.slice(0,4))=>vm.runInNewContext(dateSource+';'+source.slice(start,end)+';bellaVisitYearContentV595(bellaVisitYearSourceV595({id:42},today),today,year)',{
  today,year,state:{data:{monthly_totals:months.map(([month,visits,dog_id=42])=>({dog_id,month,visits})),visits:dates.map(([visit_date,dog_id=42],id)=>({id,dog_id,visit_date}))}},passportCopyV500:(sk,english)=>en?english:sk,esc:String
});
const count=(html,name)=>(html.match(new RegExp('class="'+name+'"','g'))||[]).length;
const states=html=>[...html.matchAll(/data-visit-month-v595="\d+" data-state="(\w+)" data-count="([\d]*)"/g)].map(m=>[m[1],m[2]]);
for(const en of [false,true]){
 const empty=markup([],[],en);assert.equal(count(empty,'passport-visit-bar-v595'),0);assert.equal(count(empty,'passport-visit-zero-v595'),0);assert.equal(count(empty,'passport-visit-month-v595'),12);assert.equal(states(empty).filter(m=>m[0]==='future').length,2);assert.equal(states(empty).filter(m=>m[0]==='unknown').length,10);
 const incomplete=markup([['2026-01-01',3],['2026-02-01',0],['2026-04-01',4],['2026-05-01',6],['2026-06-01',7],['2026-11-01',8],['2026-03-01',100,43]],[],en);
 assert.equal(count(incomplete,'passport-visit-bar-v595'),4);assert.equal(count(incomplete,'passport-visit-zero-v595'),1);assert.equal(states(incomplete)[2][0],'unknown');assert.equal(states(incomplete)[10][0],'future');assert(!incomplete.includes('>100<'));assert(!incomplete.includes('>8<'));assert(incomplete.includes(en?'aria-label="Not known">—':'aria-label="Nezisten\u00e9">—'));
 const complete=markup([['2026-09-01',1],['2026-10-01',2],['2026-08-01',0]],[['2026-09-10'],['2026-10-01'],['2026-10-08'],['2026-10-08'],['2026-10-13'],['2026-10-05',43],['2026-02-30']],en);
 assert.match(complete,/data-visit-total-v595>3</);assert(complete.includes(en?'Thursday':'\u0160tvrtok'));assert.equal(states(complete)[9][1],'2','completed date deduplicated and future date excluded');assert.match(complete,/data-visit-first>10\.\s*9\.\s*2026</);assert.match(complete,/data-visit-lifetime>3</);assert.match(complete,/data-visit-recent>2</);assert.match(incomplete,/data-visit-first>—</);
 const tie=markup([], [['2026-10-01'],['2026-10-05']],en);assert.match(tie,/data-tie="true"/);assert(tie.includes(en?'Mon / Thu':'Po / \u0160t'));
 const tri=markup([], [['2026-10-01'],['2026-10-05'],['2026-10-07']],en);assert(tri.includes(en?'Mon / Wed / Thu':'Po / St / \u0160t'));assert(!tri.includes('passport-visit-legend-v595'));const high=markup(Array.from({length:12},(_,i)=>['2025-'+String(i+1).padStart(2,'0')+'-01',20]),[],en,'2026-10-12','2025');assert.equal(count(high,'passport-visit-bar-v595'),12);assert.match(high,/data-visit-total-v595>240</);assert.equal([...high.matchAll(/class="passport-visit-bar-v595"[^>]+height="(\d+)"/g)].filter(m=>m[1]==='76').length,12);assert(high.includes('passportVisitBarGradientV599'));
 const archive=markup([['2025-11-01',99],['2026-01-01',5]],[['2025-11-06']],en,'2026-10-12','2025');assert.equal(states(archive)[10][1],'99');assert.match(archive,/data-visit-total-v595>99</);assert(archive.includes(en?'aria-label="Not known">—':'aria-label="Nezisten\u00e9">—'));
}
console.log('PASS Bellin chart exact month counts, zeros, unknown and future, imported history, completed dates, ties, SK/EN and dog isolation');
