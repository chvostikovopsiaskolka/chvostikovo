/* Adapted from the admin's versioned thumbnail approach. Only own dogs from a fresh authorized response. */
(function(){
'use strict';
const ORIGIN='https://tlhcqwsluyqpywymjoxn.supabase.co',PREFIX='chvo-customer-own-thumbs-v1-',MAX=4,MAX_BYTES=80*1024,TTL=7*86400000;
function descriptor(d){
 try{
  if(!Number.isSafeInteger(Number(d?.id))||Number(d.id)<=0||!d.photo_path||!d.photo_updated_at||!d.photo_url)return null;
  const u=new URL(d.photo_url);
  if(u.origin!==ORIGIN||u.username||u.password||!u.pathname.startsWith('/storage/v1/object/sign/'))return null;
  const key=encodeURIComponent(JSON.stringify([String(d.id),String(d.photo_path),String(d.photo_updated_at),u.pathname]));
  return key.length<=1800?{id:String(d.id),key,url:String(d.photo_url)}:null;
 }catch(_){return null}
}
function makeMedia(env){
 let actor=null,epoch=0,remember=false,verify=()=>false;
 const allowed=new Map(),memory=new Map(),pending=new Map(),controllers=new Map();
 const namespace=id=>PREFIX+id,address=key=>env.origin+'/__chvo_own_thumb_v474__/'+key;
 const valid=t=>!!actor&&t.actor===actor&&t.epoch===epoch&&allowed.get(t.item.id)?.key===t.item.key&&verify(t.item.id,t.item.key)===true;
 function release(){
  const old=actor;actor=null;epoch++;remember=false;allowed.clear();memory.clear();pending.clear();
  for(const c of controllers.values())c.abort();controllers.clear();env.clearImages?.();
  if(old&&env.caches)void env.caches.delete(namespace(old)).catch(()=>{});
 }
 function activate(id,dogs,persist,check){
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||typeof check!=='function'){release();return}
  if(actor&&(actor!==id||remember!==!!persist))release();
  actor=id;remember=!!persist;verify=check;
  const next=new Map((dogs||[]).map(descriptor).filter(Boolean).map(d=>[d.id,d]));
  for(const [dog,item] of allowed)if(next.get(dog)?.key!==item.key){memory.delete(item.key);controllers.get(item.key)?.abort();}
  allowed.clear();for(const [dog,item] of next)allowed.set(dog,item);
  const e=epoch;
  if(env.caches)void (async()=>{
   const names=await env.caches.keys();
   if(actor!==id||epoch!==e)return;
   await Promise.all(names.filter(k=>k.startsWith(PREFIX)&&(k!==namespace(id)||!remember)).map(k=>env.caches.delete(k)));
   if(actor!==id||epoch!==e||!remember)return;
   const cache=await env.caches.open(namespace(id));
   for(const req of await cache.keys())if(actor===id&&epoch===e&&![...allowed.values()].some(d=>req.url===address(d.key)))await cache.delete(req);
  })().catch(()=>{});
 }
 function task(d){const item=descriptor(d);if(!item)return null;const t={item,actor,epoch};return valid(t)?t:null;}
 function source(d){const t=task(d);return t?memory.get(t.item.key)||null:null;}
 async function read(d){
  const t=task(d);if(!t||!remember||!env.caches)return null;
  if(memory.has(t.item.key))return memory.get(t.item.key);
  try{
   const c=await env.caches.open(namespace(t.actor)),r=await c.match(address(t.item.key)),stamp=Number(r?.headers.get('x-chvo-stored-at')||0);
   if(!r)return null;
   if(!stamp||env.now()-stamp>=TTL){await c.delete(address(t.item.key));return null;}
   const b=await r.blob();if(b.type!=='image/jpeg'||b.size<=0||b.size>MAX_BYTES)return null;
   const src=await env.toDataURL(b);if(!valid(t))return null;
   memory.set(t.item.key,src);return src;
  }catch(_){return null}
 }
 async function warmOne(d){
  const t=task(d);if(!t||!remember||!env.caches||memory.has(t.item.key)||pending.has(t.item.key))return;
  pending.set(t.item.key,t);const controller=new AbortController();controllers.set(t.item.key,controller);
  try{
   if(await read(d)||!valid(t))return;
   const b=await env.thumbnail(t.item.url,controller.signal);
   if(!b||b.type!=='image/jpeg'||b.size<=0||b.size>MAX_BYTES||!valid(t))return;
   const src=await env.toDataURL(b);if(!valid(t))return;
   memory.set(t.item.key,src);const cache=await env.caches.open(namespace(t.actor));
   if(!valid(t))return;
   await cache.put(address(t.item.key),new Response(b,{headers:{'Content-Type':'image/jpeg','x-chvo-stored-at':String(env.now())}}));
   if(!valid(t)){await cache.delete(address(t.item.key));return}
   const keys=await cache.keys();for(const k of keys.slice(0,Math.max(0,keys.length-MAX)))await cache.delete(k);
  }catch(_){/* Original image is the fallback; no startup wait. */}
  finally{if(pending.get(t.item.key)===t){pending.delete(t.item.key);controllers.delete(t.item.key);}}
 }
 async function warm(dogs){for(const d of (dogs||[]).slice(0,MAX))await warmOne(d);}
 return {activate,release,source,read,warm,actor:()=>actor};
}
if(typeof module!=='undefined'&&module.exports){module.exports={descriptor,makeMedia,MAX,MAX_BYTES,TTL,PREFIX};return}
const toDataURL=b=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(b)});
async function thumbnail(url,signal){
 const r=await fetch(url,{signal,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'force-cache'});
 if(!r.ok||!/^image\/(?:jpeg|png|webp|avif)$/i.test((r.headers.get('content-type')||'').split(';')[0])||Number(r.headers.get('content-length')||0)>5*1024*1024)return null;
 const b=await r.blob();if(b.size>5*1024*1024||signal.aborted)return null;
 let bitmap=null;
 try{
  if(typeof createImageBitmap==='function')try{bitmap=await createImageBitmap(b)}catch(_){}
  if(!bitmap){bitmap=new Image();bitmap.src=await toDataURL(b);await bitmap.decode();}
  const width=bitmap.width||bitmap.naturalWidth,height=bitmap.height||bitmap.naturalHeight;if(!width||!height||signal.aborted)return null;
  const canvas=document.createElement('canvas'),scale=Math.min(1,320/Math.max(width,height));canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));const ctx=canvas.getContext('2d');if(!ctx)return null;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.78));
 }finally{bitmap?.close?.();}
}
let storage=null;try{storage=window.caches}catch(_){}
window.ChvoCustomerOwnMediaV474=makeMedia({caches:storage,origin:location.origin,now:Date.now,toDataURL,thumbnail,clearImages:()=>{for(const root of document.querySelectorAll('[data-dog-photo-v260]')){const img=root.querySelector('img');if(img?.getAttribute('src')?.startsWith('data:')){root.replaceChildren();delete root.dataset.dogPhotoV260;}}}});
window.addEventListener('storage',e=>{const m=window.ChvoCustomerOwnMediaV474;if(e.key!=='chvostikovo_customer_session'||!m.actor())return;try{if(JSON.parse(e.newValue||'null')?.user?.id===m.actor())return}catch(_){}m.release();});
})();
