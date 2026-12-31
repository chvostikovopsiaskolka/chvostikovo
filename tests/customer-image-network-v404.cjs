'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {crc32,inflateSync}=require('node:zlib');
function validatePng(bytes){
 assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'PNG signature');
 let offset=8,ended=false;const compressed=[];
 while(offset<bytes.length){assert(offset+12<=bytes.length,'complete PNG chunk');const length=bytes.readUInt32BE(offset),end=offset+12+length;assert(end<=bytes.length,'bounded PNG chunk');const type=bytes.toString('ascii',offset+4,offset+8);assert.equal(crc32(bytes.subarray(offset+4,end-4)),bytes.readUInt32BE(end-4),'PNG '+type+' CRC');if(type==='IDAT')compressed.push(bytes.subarray(offset+8,end-4));if(type==='IEND'){assert.equal(end,bytes.length,'no trailing bytes after PNG IEND');ended=true;}offset=end;}
 assert(ended&&compressed.length,'complete PNG image stream');inflateSync(Buffer.concat(compressed));
}
let embeddedPngs=0;
for(const file of fs.readdirSync('tests').filter(p=>p.endsWith('.cjs'))){
 const source=fs.readFileSync('tests/'+file,'utf8');
 for(const m of source.matchAll(/Buffer\.from\(['"]([A-Za-z0-9+/=]+)['"],\s*['"]base64['"]\)/g)){
  const bytes=Buffer.from(m[1],'base64');if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))continue;
  validatePng(bytes);const corrupt=Buffer.from(bytes);corrupt[16]^=1;assert.throws(()=>validatePng(corrupt),/CRC/);embeddedPngs++;
 }
}
assert(embeddedPngs>0,'actual routed browser PNG fixtures must be checked');
const {JSDOM}=require('./shared-v244/node_modules/jsdom');
const app=fs.readFileSync('app.js','utf8');
const design=fs.readFileSync('customer-design.js','utf8');
const version=JSON.parse(fs.readFileSync('version.json','utf8'));
new vm.Script(app,{filename:'app.js'});
new vm.Script(design,{filename:'customer-design.js'});
assert.match(version.build,/^v[1-9][0-9]*$/,'use the current release build from version.json');
assert.match(version.version,/^[0-9]+\.[0-9]+\.[0-9]+$/,'use the current semantic version from version.json');
assert.match(app,/preloadFirstScreenFriendsV404\(d\)/);
assert.match(app,/Promise\.allSettled\(\[ownPhotos,notices\]\)/,
  'first-screen gate only waits for own-dog images and notices');
assert.doesNotMatch(app,/Promise\.allSettled\(\[preloadDogVisualV56\(d\),preloadFirstScreenFriendsV404\(d\)/,
  'future-day friend photos must not delay the signed-in first screen');
assert.match(app,/state\.data===d&&document\.visibilityState!==['"]hidden['"]/,
  'deferred warmup is bounded to the current visible session');
assert.match(app,/__chvoBootTimingV421=\{totalMs:/,'boot timing remains available without PII');
assert.match(app,/setTimeout\(resolve,2900\)/);assert.match(app,/ownPhotos=preloadDogVisualV56\(d\),notices=Promise\.resolve\(loadAnnouncements\(\)\)/);
assert.match(app,/setTimeout\(resolve,700\)/);
assert.match(app,/photoCacheV358/);
assert.match(app,/customerPreloadOverviewNoticesV404/);
assert.match(app,/const generation=\+\+articleEpochV358/);
assert(!app.includes('photoReady=await prepared.promise'),'slow photo cannot block notice body');

assert.match(design,/openFriendsPreparedV404\(date,event.currentTarget\)/);
assert.match(design,/Načítavam fotografie…/);
assert.match(design,/setTimeout\(resolve,3400\)/);


assert.match(app,/saved\.forEach\(\(row,i\)=>host\.append\(noticeCard\(row,true,i<3\)\)\)/);
const fn=design.slice(design.indexOf('  function photoNode('),design.indexOf('  function reconcilePhotos('));
assert(fn.includes('function photoNode('));
const dom=new JSDOM('<!doctype html><html><body></body></html>');
const cardStart=app.indexOf('  function overviewHeadlineV453(');assert(cardStart>=0);
const cardSource=app.slice(cardStart,app.indexOf('  function drawOverview(',cardStart));
const previewSource=app.slice(app.indexOf('  const failedNoticePreviewsV423='),app.indexOf('  function safeLink(',app.indexOf('  const failedNoticePreviewsV423=')));
const photoUrl=path=>path?'https://example.invalid/'+path:'';
const preview=Function('safePhoto',previewSource+'\nreturn {noticePreviewPhotoV423,failedNoticePreviewsV423};')(photoUrl);
const card=Function('el','safePhoto','noticePreviewPhotoV423','failedNoticePreviewsV423','rowsState','openArticle',cardSource+'\nreturn noticeCard;')(
  (tag,cls,text)=>{const node=dom.window.document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;},
  photoUrl,preview.noticePreviewPhotoV423,preview.failedNoticePreviewsV423,{read:new Set()},()=>{}
);
const bulletin={id:1,title:'Synthetic notice',body:'Text',image_path:'img.png'};
const teaser={...bulletin,overview_text:'One teaser sentence.'};
const title30='A'.repeat(28)+'🟢🔴';
assert.equal(card({...bulletin,title:title30},false,false,true).querySelector('.customer-notice-head-v363 strong').textContent,title30,'30 graphemes including emoji preserved');
const oldLongTitle='A'.repeat(29)+'👨‍👩‍👧‍👦'+'🔴';
const oldCard=card({...bulletin,title:oldLongTitle},false,false,true).querySelector('.customer-notice-head-v363 strong');
assert.equal(oldCard.textContent,'A'.repeat(27)+'…'+'👨‍👩‍👧‍👦'+'🔴','legacy long title capped while preserving terminal emoji graphemes');
assert.equal(oldCard.title,oldLongTitle,'original title remains available');
assert.equal(card({...bulletin,title:oldLongTitle},false).querySelector('.customer-notice-head-v363 strong').textContent,oldLongTitle,'ordinary overview stays unchanged');
assert.equal(card({...bulletin,title:oldLongTitle},true).querySelector('.customer-notice-head-v363 strong').textContent,oldLongTitle,'archive title unchanged');
assert.equal(card(teaser,false).querySelector('.customer-notice-excerpt-v363').textContent,teaser.overview_text);
assert.equal(card(teaser,true,true).querySelector('.customer-notice-excerpt-v363').textContent,bulletin.body,'archive unchanged');
assert.equal(card(bulletin,false).querySelector('.customer-notice-excerpt-v363'),null,'legacy notice must not leak its full body in Overview');
assert.equal(card({...teaser,overview_text:'   '},false).querySelector('.customer-notice-excerpt-v363'),null,'empty teaser hides only excerpt');
assert.equal(card({...teaser,overview_text:'<b>Plain text</b>'},false).querySelector('.customer-notice-excerpt-v363').textContent,'<b>Plain text</b>');
const first=card(bulletin,true,true);
assert.equal(first.querySelector('img').loading,'eager','first visible archive image must start promptly');
assert.equal(first.querySelector('img').src,'https://example.invalid/img.png');
assert.equal(first.querySelector('svg'),null,'real photo has no fake paw');
assert.equal(card(bulletin,true,false).querySelector('img').loading,'lazy','later offscreen archive rows remain lazy');
assert.equal(card(bulletin,false).querySelector('img').loading,'eager','overview thumbnail starts promptly');
assert.equal(card({...bulletin,image_path:null},true,true).querySelectorAll('svg').length,1,'no-image record keeps its original icon');
const optimized={...bulletin,image_path:'1/example.with-preview-v423.jpg'};
const fallback=card(optimized,false),image=fallback.querySelector('img');
assert.equal(image.src,'https://example.invalid/1/example.preview-v423.webp');
image.dispatchEvent(new dom.window.Event('error'));
assert.equal(image.src,'https://example.invalid/1/example.with-preview-v423.jpg','unsupported or missing preview falls back to original');
assert.equal(card(optimized,false).querySelector('img').src,image.src,'failed preview is not requested again');
image.dispatchEvent(new dom.window.Event('error'));assert.equal(fallback.querySelector('img'),null,'failed original keeps existing unavailable state');

const legacyPhotoV425='7d062ba9-eb65-4586-9623-9a67f33a2706/81b2588c-1f51-4e16-9d65-16c288c0b054.png';
const legacyCardV425=card({...bulletin,image_path:legacyPhotoV425},true,true);
const legacyImgV425=legacyCardV425.querySelector('img');
assert.equal(legacyImgV425.getAttribute('src'),'/notice-previews/zbierka-v425.webp',
  'legacy public bulletin must use small same-origin image in archive');
assert.equal(card({...bulletin,image_path:legacyPhotoV425},false).querySelector('img').getAttribute('src'),
  '/notice-previews/zbierka-v425.webp','overview uses the same optimized preview');
legacyImgV425.dispatchEvent(new dom.window.Event('error'));
assert.equal(legacyImgV425.src,'https://example.invalid/'+legacyPhotoV425,
  'missing optimized preview must fall back to untouched full-resolution original');
assert.equal(card({...bulletin,image_path:legacyPhotoV425},true,true).querySelector('img').src,
  legacyImgV425.src,'failed preview is not retried on archive re-render');
const cacheRulesV425=JSON.parse(fs.readFileSync('vercel.json','utf8'));
const previewHeadersV425=cacheRulesV425.headers.find(x=>x.source==='/notice-previews/zbierka-v425.webp')?.headers;
assert.equal(previewHeadersV425?.find(x=>x.key==='Cache-Control')?.value,
  'public, max-age=31536000, immutable','versioned thumbnail must be browser-cacheable');
const previewBytesV425=fs.readFileSync('notice-previews/zbierka-v425.webp');
assert.equal(previewBytesV425.subarray(0,4).toString('ascii'),'RIFF','generated preview is RIFF');
assert.equal(previewBytesV425.subarray(8,12).toString('ascii'),'WEBP','generated preview is WebP');
assert.equal(previewBytesV425.length,37098,'generated 512×640 optimized asset has expected byte size');
assert.equal(require('node:crypto').createHash('sha256').update(previewBytesV425).digest('hex'),
  'bf86d94db11400f3c5f37b3958537dfe72837556809321ab7eda0f5e6ff725ef',
  'preview bytes must match verified conversion of the unchanged legacy original');

// The isolated photo renderer needs the same pilot dependency as its production closure.
let pilotDog=null;
const photoNode=new Function('document','icon','passportDogV500',fn+'\nreturn photoNode;')(dom.window.document,()=>'<svg class="paw"></svg>',()=>pilotDog);
const dog={dog_id:2,name:'Synthetic dog',photo_url:'https://example.invalid/synthetic.jpg',sex:'female'};
const tile=photoNode(dog,'design-friend-photo');
assert(tile.querySelector('img'),'real photo has an image');
assert(!tile.querySelector('svg'),'no artificial paw appears over downloading photo');
assert(!tile.classList.contains('design-photo-ready-v404'));
const img=tile.querySelector('img');
assert.equal(img.fetchPriority,'low','ordinary account keeps low-priority friend image loading');
pilotDog={id:1,name:'Synthetic pilot'};
const pilotTile=photoNode(dog,'design-friend-photo');
assert.equal(pilotTile.querySelector('img').fetchPriority,'auto','authorized pilot permits normal photo priority');
pilotDog=null;
Object.defineProperty(img,'naturalWidth',{configurable:true,value:120});
img.dispatchEvent(new dom.window.Event('load'));
(async()=>{
 await Promise.resolve();
 assert(tile.classList.contains('design-photo-ready-v404'),'only loaded bitmap is shown');
 const noPhoto=photoNode({name:'Anonymous',key:'anon'},'design-friend-photo');
 assert(noPhoto.querySelector('.paw'),'intentional missing/hidden photo state stays as before');
 let urls=[];
 class FakeImage{
   set src(url){urls.push(url);this.onload?.();}
   decode(){return Promise.resolve();}
 }
 const helper=app.slice(app.indexOf('async function preloadFirstScreenFriendsV404('),app.indexOf('async function settleCustomerFirstPhotosV291('));
 const preloader=new Function('futureItems','Image',helper+'\nreturn preloadFirstScreenFriendsV404;')(
   ()=>[{status:'approved',reservation_date:'2099-02-03'}],FakeImage);
 await preloader({availability:{days:[{date:'2099-02-03',dogs:Array.from({length:12},(_,i)=>({photo_url:'https://example.invalid/'+i+'.jpg'}))}]}});
 assert.equal(urls.length,6,'preload is bounded, not entire photo library');
 assert.equal(new Set(urls).size,6,'do not download duplicate URLs');
 const settleSource=app.slice(app.indexOf('async function settleCustomerFirstPhotosV291('),app.indexOf('function bootstrapCore(',app.indexOf('async function settleCustomerFirstPhotosV291(')));
 const bitmap={complete:true,naturalWidth:20,getAttribute:()=>'/synthetic.png',closest:()=>null,decode:async()=>{}};
 const settle=(images,viewport=null)=>Function('$','setTimeout',settleSource+'\nreturn settleCustomerFirstPhotosV291;')(()=>({querySelectorAll:()=>images}),setTimeout)(1,viewport);
 assert.equal(await settle([bitmap]),true,'photo stage completes only after bitmap decoding');
 assert.equal(await settle([{...bitmap,decode:async()=>{throw Error('Synthetic decode failure')}}]),false,'failed decode is not photo-ready');
 assert.equal(await settle([{...bitmap,complete:false,naturalWidth:0,addEventListener(){},removeEventListener(){}}]),false,'photo timeout does not become a completed photo measurement');
 assert.equal(await settle([]),true,'no photo assets has a completed empty stage');
 const viewport={width:390,height:844},rect=(top,left=0)=>({top,left,right:left+100,bottom:top+100,width:100,height:100});
 const visible={...bitmap,getBoundingClientRect:()=>rect(15)};
 const delayed={...bitmap,complete:false,naturalWidth:0,addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>rect(1200)};
 assert.equal(await settle([visible,delayed]),false,'unchanged non-pilot gate still waits for all prior candidates');
 assert.equal(await settle([visible,delayed],viewport),true,'pilot excludes below-fold photos from loader, not rendering');
 assert.equal(await settle([visible,{...delayed,getBoundingClientRect:()=>rect(800)}],viewport),false,'partly visible photo still blocks up to the existing bound');
 assert.equal(await settle([visible,{...delayed,getBoundingClientRect:()=>rect(20,500)}],viewport),true,'offscreen horizontal photo remains outside startup gate');
 assert.equal(await settle([visible,{...delayed,getBoundingClientRect:()=>({width:0,height:0})}],viewport),false,'missing layout geometry falls back to original wait');
 assert.equal(await settle([visible,delayed],{width:0,height:0}),false,'unknown viewport keeps original gate');
 dom.window.close();
 console.log('PASS customer v404: no loading paw, decoded photo, bounded warmup, announcement progressive content');
})().catch(err=>{console.error(err);process.exitCode=1});

(async()=>{
 const {descriptor,makeMedia,MAX,MAX_BYTES,TTL,PREFIX}=require('../customer-own-thumbs-v474.js');
 const origin='https://app.chvostikovo.sk',url='https://tlhcqwsluyqpywymjoxn.supabase.co/storage/v1/object/sign/dogs/f.jpg?token=synthetic',dog={id:1,photo_path:'f.jpg',photo_updated_at:'r1',photo_url:url};
 assert(descriptor(dog));assert.equal(descriptor({...dog,photo_url:'https://example.invalid/a'}),null);assert.equal(descriptor({...dog,photo_updated_at:null}),null);assert.equal(descriptor(dog).key,descriptor({...dog,photo_url:url.replace('synthetic','rotated')}).key);assert.notEqual(descriptor(dog).key,descriptor({...dog,photo_updated_at:'r2'}).key);
 const stores=new Map(),caches={keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k),open:async k=>{if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);return {keys:async()=>[...m.keys()].map(url=>({url})),match:async k=>m.get(k),put:async(k,v)=>m.set(k,v),delete:async k=>m.delete(k.url||k)}}};let now=1000,actor='a',allowed=true,requests=0;
 const env={origin,caches,now:()=>now,toDataURL:async()=> 'data:image/jpeg;base64,fixture',thumbnail:async()=>{requests++;return new Blob(['jpeg'],{type:'image/jpeg'})}};
 const m=makeMedia(env),check=id=>allowed&&id==='1'&&actor==='a';
 m.activate('a',[dog],true,check);await m.warm([dog]);assert.equal(requests,1);assert.equal(m.source(dog),'data:image/jpeg;base64,fixture');
 const fresh=makeMedia(env);fresh.activate('a',[dog],true,check);assert.equal(await fresh.read(dog),'data:image/jpeg;base64,fixture');assert.equal(requests,1,'warm reopening uses thumbnail without new original request');
 assert.equal(await fresh.read({...dog,photo_updated_at:'r2'}),null);allowed=false;assert.equal(fresh.source(dog),null);assert.equal(await fresh.read(dog),null);
 allowed=true;now+=TTL;const expired=makeMedia(env);expired.activate('a',[dog],true,check);assert.equal(await expired.read(dog),null);
 expired.release();await Promise.resolve();assert.equal(stores.has(PREFIX+'a'),false);
 actor='b';const other=makeMedia(env);other.activate('b',[dog],false,()=>true);await other.warm([dog]);assert.equal(other.source(dog),null);assert.equal(stores.has(PREFIX+'b'),false);assert(MAX*MAX_BYTES<=320*1024);
 console.log('PASS own thumbnail revision, current authorization, expiry, logout and no persistence for session-only login');
})().catch(err=>{console.error(err);process.exitCode=1});

(async()=>{
  // Exercise the real service-worker install/cache/fetch path with public synthetic assets.
  const origin='https://app.chvostikovo.sk',events={},entries=new Map(),adds=[];let network=0;
  const cache={match:async request=>entries.get(request.url||request),put:async(request,response)=>entries.set(request.url||request,response),add:async path=>{adds.push(path);entries.set(origin+path,new Response('public synthetic asset'));}};
  const sw={URL,Headers,Response,Promise,self:{location:{origin},addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{}},caches:{open:async()=>cache,match:async key=>entries.get(key)},fetch:async()=>{network++;return new Response('fresh');}};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'),sw);
  let install;events.install({waitUntil:value=>install=value});await install;
  const html=fs.readFileSync('index.html','utf8');
  const assets=[...new Set([...html.matchAll(/(?:src|href)="(\/[^"<> ]+\.(?:js|mjs|css)\?[^"<> ]+)"/g)].map(m=>m[1]))];
  const get=async(url,method='GET')=>{let response;events.fetch({request:{url,method},respondWith:value=>response=value});return response&&await response;};
  for(const path of assets){assert(adds.includes(path),'packaged static runtime asset precached '+path);assert(await get(origin+path),'static runtime asset uses its exact shell entry '+path);}
  assert.equal(network,0,'all exact versioned runtime entries reused, not requested twice');
  assert(!adds.some(path=>path.includes('/terms-pdf-font.js')),'font fetched only as needed');
  assert(await get(origin+'/terms-pdf-font.js?v='+version.build));assert(await get(origin+'/terms-pdf-font.js?v='+version.build));assert.equal(network,1,'lazy font is cached only after demand');
  assert.equal(await get(origin+'/private-record?v=1'),undefined);assert.equal(await get('https://fixture.invalid/customer-design.js?v='+version.build),undefined);assert.equal(await get(origin+'/app.js?v='+version.build,'POST'),undefined);assert.equal(network,1,'unknown, cross-origin and mutation requests never enter shell cache');
  await get(origin+'/version.json');await get(origin+'/version.json');assert.equal(network,3,'version manifest remains network-fresh');
  console.log('PASS static shell exact cache hits',assets.length,'no private or foreign request intercept, PDF font on demand');
})().catch(err=>{console.error(err);process.exitCode=1;});