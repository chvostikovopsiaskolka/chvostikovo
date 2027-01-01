const assert=require('node:assert/strict'),fs=require('node:fs');const {JSDOM}=require('jsdom');
const source=fs.readFileSync('app.js','utf8'),line=source.split('\n').find(l=>l.startsWith('function toast('));
const dom=new JSDOM('<div id="toast" class="toast hidden"></div>');const d=dom.window.document;let timer,delay,clears=0;
const toast=new Function('$','document','setTimeout','clearTimeout',line+';return toast;')(id=>d.getElementById(id),d,(f,ms)=>{timer=f;delay=ms;return 1},()=>clears++);
const el=d.getElementById('toast');toast('Rezervácia úspešne odoslaná na schválenie.',3300,'booking-success');assert(!el.classList.contains('hidden'));assert.equal(el.textContent,'Rezervácia úspešne odoslaná na schválenie.');assert.equal(el.querySelector('svg').getAttribute('aria-hidden'),'true');assert(el.hasAttribute('data-booking-success'));assert.equal(delay,3300);timer();assert(el.classList.contains('hidden'));
toast('Network error');assert(!el.hasAttribute('data-booking-success'));assert(!el.querySelector('svg'));assert.equal(el.textContent,'Network error');assert(!el.classList.contains('hidden'));assert.equal(delay,3300);assert.equal(clears,2);
assert.equal((source.match(/toast\(message,3300,'booking-success'\)/g)||[]).length,1);console.log('PASS actual booking receipt toast, decorative SVG, timer and default error reset');
