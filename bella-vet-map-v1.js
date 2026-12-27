// The CSP distribution uses an explicit same-origin worker (no blob: or eval).
const path='/vendor/vet-map-v1/';
const archive=location.origin+path+'kosice-okolie-20261220.pmtiles';
let ready;
const assets=new Map();
function asset(file){
  if(assets.has(file))return assets.get(file);
  const pending=new Promise((resolve,reject)=>{
    const css=file.endsWith('.css'),node=document.createElement(css?'link':'script');
    if(css){node.rel='stylesheet';node.href=path+file;}
    else node.src=path+file;
    const fail=()=>{clearTimeout(timer);node.remove();reject(Error('Map asset unavailable'));};
    const timer=setTimeout(fail,12000);
    node.onload=()=>{clearTimeout(timer);resolve();};
    node.onerror=fail;
    document.head.append(node);
  }).catch(error=>{assets.delete(file);throw error;});
  assets.set(file,pending);return pending;
}
function load(){
  return ready??=Promise.all(['maplibre-gl.css','maplibre-gl-csp.js','pmtiles.js'].map(asset)).then(()=>{
    const gl=window.maplibregl;
    gl.setWorkerUrl(path+'maplibre-gl-csp-worker.js');
    gl.setWorkerCount(1);
    const protocol=new window.pmtiles.Protocol();
    gl.addProtocol('pmtiles',protocol.tile);
    return {gl,protocol};
  }).catch(error=>{ready=null;throw error;});
}
// Only the public, versioned PMTiles header/root directory is warmed. No clinic
// coordinates, user identity or private data are stored; never create a hidden map.
let headerBytes,headerWarm;
async function readRange(offset,length,signal){
  const end=offset+length-1;
  const response=await fetch(archive,{signal,mode:'same-origin',credentials:'omit',headers:{Range:'bytes='+offset+'-'+end}});
  if(response.status!==206||response.headers.get('content-range')!=='bytes '+offset+'-'+end+'/10889230'){
    await response.body?.cancel();throw Error('Map range unavailable');
  }
  const data=await response.arrayBuffer();
  if(data.byteLength!==length)throw Error('Incomplete map range');
  return data;
}
function abortError(){return new DOMException('Map cancelled','AbortError');}
async function header(signal){
  if(signal?.aborted)throw abortError();
  if(headerBytes)return headerBytes.slice(0);
  if(headerWarm){
    try{await headerWarm;}catch{/* aborted warm-up: the active map may retry */}
    if(signal?.aborted)throw abortError();
    if(headerBytes)return headerBytes.slice(0);
  }
  const gate=new AbortController();
  const cancel=()=>gate.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,12000);
  const pending=readRange(0,16384,gate.signal).then(data=>{headerBytes=data;return data;}).finally(()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);});
  headerWarm=pending;
  try{return (await pending).slice(0);}finally{if(headerWarm===pending)headerWarm=null;}
}
export async function warmVetMap(signal){
  if(signal.aborted||document.hidden)return;
  // Public, versioned header is independent of the runtime scripts. Start both
  // under the same authorized warm-up gate; no hidden map or private request.
  await Promise.all([load(),header(signal)]);
}
function style(){
  const L=(source,type,paint,extra={})=>({id:source,type,source:'local','source-layer':source,paint,...extra});
  const z=(...stops)=>['interpolate',['linear'],['zoom'],...stops];
  const k=['get','kind'], d=['coalesce',['get','kind_detail'],''], svc=['coalesce',['get','service'],''];
  const one=(p,a)=>['in',p,['literal',a]], and=(...xs)=>['all',...xs], or=(...xs)=>['any',...xs], not=x=>['!',x];
  const name=['coalesce',['get','name:sk'],['get','name'],''];
  const named=['!=',name,''];
  const major=and(one(k,['highway','major_road']),not(one(d,['motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'])));
  const arterial=one(k,['highway','major_road']);
  const local=or(['==',k,'minor_road'],['==',d,'living_street'],['==',d,'pedestrian']);
  const street=or(arterial,local);
  const mainRail=and(['==',k,'rail'],['==',d,'rail'],not(one(svc,['yard','spur','siding','crossover'])));
  const auxRail=and(['==',k,'rail'],not(mainRail));
  const w=(h,m,l)=>['case',['==',k,'highway'],h,one(d,['trunk','trunk_link','primary','primary_link']),m,one(k,['major_road']),m*.78,l];
  const roadWidth=edge=>z(9,w(.95+edge,.55+edge,.08),12,w(1.7+edge,1.05+edge,.38+edge*.4),14,w(2.8+edge,1.95+edge,.85+edge*.6),17,w(5.1+edge,3.55+edge,2+edge));
  const roadInk=['case',['==',k,'highway'],'#f5c27e',one(d,['trunk','primary','trunk_link','primary_link']),'#fce0a9',['==',k,'major_road'],'#fff5dc','#fff'];
  const town=and(['==',k,'locality'],one(d,['city','town','village']),named);
  const district=and(['==',k,'neighbourhood'],one(d,['suburb','neighbourhood']),named);
  const placeLayout={'symbol-placement':'point','text-field':name,'text-font':['Arial'],'text-padding':2,'text-max-width':10};
  const roadLayout={'symbol-placement':'line','symbol-spacing':160,'text-field':name,'text-font':['Arial'],'text-padding':1.5,'text-max-angle':40};
  const textInk={'text-color':'#534d47','text-halo-color':'#fffdf9','text-halo-width':1.05};
  return {version:8,sources:{local:{type:'vector',url:'pmtiles://'+archive}},layers:[
    {id:'base',type:'background',paint:{'background-color':'#f6f1e9'}},
    L('earth','fill',{'fill-color':'#f5f1e8'}),L('landcover','fill',{'fill-color':'#d7e9ca'}),
    L('landuse','fill',{'fill-color':['match',k,['park','grass','forest','wood','nature_reserve','garden'],'#cce2c0','industrial','#e7e1df','#eceae2']}),
    // Polygon water must never fill an open line; retain only actual surface channels.
    L('water','fill',{'fill-color':'#a7d7e8'},{filter:['==',['geometry-type'],'Polygon']}),
    L('water','line',{'line-color':'#89c8e1','line-width':z(9,.5,15,['case',['==',k,'river'],2.4,1],17,3)},
      {id:'waterways',filter:and(['==',['geometry-type'],'LineString'],['>=',['to-number',['get','layer'],0],0],['!=',['get','is_tunnel'],true],not(one(['to-string',['coalesce',['get','tunnel'],'']],['yes','true','culvert'])))}),
    L('buildings','fill',{'fill-color':'#dcd3ce'},{minzoom:13}),
    L('roads','line',{'line-color':'#b1a69a','line-width':z(13,.3,17,.8),'line-dasharray':[2,2],'line-opacity':z(13,.25,15,.55,17,.7)},{id:'paths',minzoom:13,filter:and(one(k,['path','other']),not(local))}),
    // The local archive contains rail from z11 and yard detail from z13; fade rather than inventing low-zoom lines.
    L('roads','line',{'line-color':'#000','line-opacity':z(10.75,0,12,.2,17,.2),'line-width':z(11,.42,14,.62,17,.83)},{id:'rail',filter:mainRail,layout:{'line-cap':'round','line-join':'round'}}),
    L('roads','line',{'line-color':'#000','line-opacity':z(13.5,0,15,.11,17,.14),'line-width':z(14,.3,17,.58)},{id:'rail-aux',minzoom:13.5,filter:auxRail,layout:{'line-cap':'round','line-join':'round'}}),
    L('roads','line',{'line-color':'#d8cfc5','line-width':roadWidth(.4),'line-opacity':z(9,['case',arterial,1,0],12,['case',arterial,1,.6],14,1)},{id:'road-edge',filter:street,layout:{'line-cap':'round','line-join':'round'}}),
    L('roads','line',{'line-color':roadInk,'line-width':roadWidth(0),'line-opacity':z(9,['case',arterial,1,0],12,['case',arterial,1,.65],14,1)},{filter:street,layout:{'line-cap':'round','line-join':'round'}}),
    // Native local labels; no remote glyph source, no external map queries.
    L('places','symbol',{...textInk,'text-opacity':z(9,1,12.5,1,13.6,0)},{id:'place-names',maxzoom:13.7,filter:town,layout:{...placeLayout,'text-size':z(9,['case',['==',d,'city'],14,10],12,['case',['==',d,'city'],16,11]),'symbol-sort-key':['case',['==',d,'city'],0,['==',d,'town'],1,2]}}),
    L('places','symbol',{...textInk,'text-opacity':z(12,0,12.8,.85,14,.8,15.8,0)},{id:'district-names',minzoom:12,maxzoom:16,filter:district,layout:{...placeLayout,'text-size':z(12,11,14,13,16,12),'symbol-sort-key':['case',['==',d,'suburb'],0,1]}}),
    L('roads','symbol',{...textInk,'text-opacity':z(14,.65,15,1,17,1)},{id:'local-street-names',minzoom:14,filter:and(local,named),layout:{...roadLayout,'text-size':z(14,10,17,11.5)}}),
    L('roads','symbol',{...textInk,'text-opacity':z(12,.6,13,1,17,1)},{id:'street-names',minzoom:12,filter:and(major,named),layout:{...roadLayout,'text-size':z(12,10,14,11,17,12)}})
  ]};
}
// Public, verified catalogue coordinates only. These choices never request
// user location or send any data until the user activates an external link.
export function makeVetMapLinks(clinic,tr,current=()=>true){
  if(!clinic||clinic.unverified||!Array.isArray(clinic.point)||clinic.point.length!==2)return null;
  const [lon,lat]=clinic.point;if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
  const spot=lat+','+lon,apple=new URL('https://maps.apple.com/'),google=new URL('https://www.google.com/maps/search/');
  apple.searchParams.set('ll',spot);apple.searchParams.set('q',clinic.name);
  google.searchParams.set('api','1');google.searchParams.set('query',spot);
  const host=document.createElement('div'),button=document.createElement('button'),dialog=document.createElement('dialog'),heading=document.createElement('h2'),menu=document.createElement('div'),close=document.createElement('button');
  host.className='vet-map-links-v595';button.type='button';button.className='vet-map-open-v595';button.textContent=tr('Otvoriť v mapách','Open in maps');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
  dialog.className='vet-map-choice-v595';dialog.setAttribute('aria-label',tr('Otvoriť v mapách','Open in maps'));dialog.setAttribute('data-swipe-ignore','');
  heading.textContent=tr('Otvoriť v mapách','Open in maps');menu.className='vet-map-link-options-v595';
  close.type='button';close.className='vet-map-choice-close-v595';close.textContent='×';close.setAttribute('aria-label',tr('Zavrieť','Close'));
  let watch=null,keyboard=false,ownerModal=null;
  const setPointer=e=>{e.currentTarget.dataset.pointerFocus='';};
  const setKeyboard=e=>{if(e.key==='Tab'||e.key==='Enter'||e.key===' '){delete e.currentTarget.dataset.pointerFocus;keyboard=true;}};
  for(const node of [button,dialog]){
    node.addEventListener('pointerdown',setPointer);node.addEventListener('keydown',setKeyboard);
  }
  button.addEventListener('blur',()=>delete button.dataset.pointerFocus);
  const clean=()=>{watch?.disconnect();watch=null;dialog.remove();button.setAttribute('aria-expanded','false');};
  const closeChooser=()=>{if(dialog.open)dialog.close();else clean();};
  close.onclick=closeChooser;host.closeChooser=closeChooser;
  button.onclick=e=>{
    if(!current()||!host.isConnected||dialog.open||watch)return;
    keyboard=e.detail===0;ownerModal=host.closest('dialog');
    if(!keyboard)dialog.dataset.pointerFocus='';else delete dialog.dataset.pointerFocus;
    // A fixed modal inside a transformed/paint-contained map can be clipped on
    // foreground restoration in WebKit. Portal only while open, with owner-bound cleanup.
    document.body.append(dialog);
    try{dialog.showModal();}catch{clean();return;}
    button.setAttribute('aria-expanded','true');
    watch=new MutationObserver(()=>{if(!host.isConnected||!current()||(ownerModal&&!ownerModal.open))closeChooser();});
    watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    if(keyboard)menu.querySelector('a')?.focus({preventScroll:true});
  };
  for(const [name,url] of [['Apple Maps',apple],['Google Maps',google]]){
    const link=document.createElement('a');link.textContent=name;link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
    link.addEventListener('click',e=>{if(!current()){e.preventDefault();return;}dialog.close();});
    menu.append(link);
  }
  dialog.addEventListener('close',()=>{clean();if(current()&&button.isConnected){if(!keyboard)button.dataset.pointerFocus='';button.focus({preventScroll:true});}});
  // The chooser is detached while closed; owner change closes its open portal.
  dialog.append(heading,menu,close);host.append(button);return host;
}

export async function mountMap(box,tr,select,signal,{preview=false,retainStaticFrame=false,onFailure=()=>{},canMount=()=>true}={}){
  const {gl,protocol}=await load();
  if(signal.aborted||!canMount())return;
  // PMTiles caches rejected header promises too. A new opening must retry after an outage.
  const lifetime=new AbortController();
  protocol.add(new window.pmtiles.PMTiles({
    getKey:()=>archive,
    async getBytes(offset,length,signal){
      const active=signal||lifetime.signal;
      if(active.aborted)throw abortError();
      return {data:offset===0&&length===16384?await header(active):await readRange(offset,length,active)};
    }
  }));
  const canvas=box.querySelector('.vet-canvas');
  delete box.dataset.loaded;delete box.dataset.settled;
  box.hidden=false;
  const center=[21.258,48.719],zoom=11;
  const map=new gl.Map({container:canvas,style:style(),center,zoom,minZoom:9,maxZoom:17,
    maxBounds:[[20.96,48.55],[21.59,48.89]],renderWorldCopies:false,attributionControl:false,
    ...(preview&&retainStaticFrame?{canvasContextAttributes:{preserveDrawingBuffer:true}}:{}),
    interactive:!preview,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:matchMedia("(prefers-reduced-motion: reduce)").matches?0:180});
  map.touchZoomRotate?.disableRotation();
  map.getCanvas().setAttribute('aria-label',tr('Košice a okolie','Košice area'));
  const zoomer=document.createElement('div');
  zoomer.className='vet-zoom';
  let zoomTarget=zoom;
  map.on('zoomend',()=>{zoomTarget=map.getZoom();});
  for(const [text,delta,title] of [['+',1,tr('Priblížiť','Zoom in')],['−',-1,tr('Oddialiť','Zoom out')]]){
    const button=document.createElement('button');
    button.type='button';button.textContent=text;button.setAttribute('aria-label',title);
    button.onclick=()=>{const next=Math.max(9,Math.min(17,zoomTarget+delta));map.easeTo({zoom:next,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:220});zoomTarget=next;};
    zoomer.append(button);
  }
  if(!preview)box.append(zoomer);
  let dead=false,markers=[],interactive=!preview;
  const setInteractive=enabled=>{
    if(dead||preview)return;interactive=!!enabled;box.toggleAttribute('data-vet-static',!interactive);zoomer.hidden=!interactive;
    for(const handler of ['scrollZoom','boxZoom','dragPan','keyboard','doubleClickZoom','touchZoomRotate']){const h=map[handler];if(interactive)h?.enable();else h?.disable();}
    map.touchZoomRotate?.disableRotation();for(const marker of markers)marker.getElement().disabled=!interactive;
  };
  // Lay out labels in screen space without fetching glyphs or address data.
  function labels(){
    const frame=box.getBoundingClientRect();
    if(preview)return;
    const pins=markers.map(m=>m.getElement()).sort((a,b)=>Number(b.getAttribute('aria-pressed')==='true')-Number(a.getAttribute('aria-pressed')==='true'));
    const occupied=[zoomer,box.querySelector('.vet-credit'),...pins].map(el=>el.getBoundingClientRect());
    for(const pin of pins){
      const label=pin.lastElementChild;
      label.hidden=true;
      if(map.getZoom()<(pin.getAttribute('aria-pressed')==='true'?14:15))continue;
      for(const side of ['right','left']){
        label.dataset.side=side;label.hidden=false;
        const b=label.getBoundingClientRect();
        if(b.left>=frame.left&&b.right<=frame.right&&b.top>=frame.top&&b.bottom<=frame.bottom&&
          !occupied.some(a=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)){
          occupied.push(b);break;
        }
        label.hidden=true;
      }
    }
  }
  map.on('movestart',()=>{delete box.dataset.settled;});
  map.on('resize',()=>{delete box.dataset.settled;});
  map.on('idle',()=>{
    if(dead||!box.clientWidth)return;
    labels();
    box.dataset.settled='';
  });
  const resize=new ResizeObserver(()=>{if(!dead&&box.clientWidth)map.resize();});
  resize.observe(box);
  const destroy=()=>{
    if(dead)return;
    dead=true;delete box.dataset.vetStatic;signal.removeEventListener('abort',destroy);lifetime.abort();clearTimeout(timer);resize.disconnect();delete box.dataset.loaded;delete box.dataset.settled;if(!preview)box.hidden=true;zoomer.remove();
    markers.forEach(marker=>marker.remove());map.remove();
  };
  const fail=()=>{if(dead)return;destroy();if(!signal.aborted)onFailure();};
  const timer=setTimeout(fail,12000);
  signal.addEventListener('abort',destroy,{once:true});
  map.once('load',()=>{clearTimeout(timer);box.dataset.loaded='';});
  map.on('error',()=>queueMicrotask(fail));
  map.once('webglcontextlost',fail);
  return {destroy,setInteractive,captureStaticFrame(){
    if(dead||!preview||!retainStaticFrame||!box.hasAttribute('data-loaded')||!box.hasAttribute('data-settled'))return null;
    try{
      const source=map.getCanvas(),rect=box.getBoundingClientRect();if(!source.width||!source.height||!rect.width||!rect.height)return null;
      const snapshot=document.createElement('div');snapshot.className='vet-map-snapshot-v606';snapshot.setAttribute('aria-hidden','true');snapshot.inert=true;
      const image=document.createElement('canvas');image.width=source.width;image.height=source.height;
      const context=image.getContext('2d');context.drawImage(source,0,0);
      // A settled context must have at least one painted pixel, not a blank/cleared framebuffer.
      if(!context.getImageData(Math.floor(image.width/2),Math.floor(image.height/2),1,1).data[3])return null;
      snapshot.append(image);
      for(const marker of markers){const pin=marker.getElement().cloneNode(true);pin.removeAttribute('tabindex');pin.setAttribute('aria-hidden','true');snapshot.append(pin);}
      return {node:snapshot,width:rect.width,height:rect.height};
    }catch{return null;}
  },resume(){
    if(dead)return;
    delete box.dataset.settled;
    map.resize();map.triggerRepaint();
  },update(items,selected){
    if(dead)return;
    markers.forEach(marker=>marker.remove());
    markers=items.filter(c=>c.point).map(c=>{
      const pin=document.createElement('button');
      pin.type='button';pin.className='vet-pin';pin.setAttribute('aria-label',c.name);
      pin.setAttribute('aria-pressed',String(c===selected));
      pin.innerHTML='<svg viewBox="0 0 24 30" aria-hidden="true" focusable="false">'+
        '<path fill="currentColor" stroke="white" stroke-width="1.6" stroke-linejoin="round" d="M12 29C10 26 1 19 1 12a11 11 0 1 1 22 0c0 7-9 14-11 17Z"/>'+
        '<path fill="white" d="M10 6h4v4h4v4h-4v4h-4v-4H6v-4h4Z"/></svg>';
      // The adjacent list presents every result, including coincident and offscreen pins.
      const label=document.createElement('span');label.className='vet-pin-name';
      label.textContent=c.name;label.hidden=true;label.setAttribute('aria-hidden','true');pin.append(label);
      pin.tabIndex=-1;pin.disabled=!interactive;pin.onclick=()=>{if(interactive)select(c);};
      return new gl.Marker({element:pin,anchor:'bottom',offset:[0,8]}).setLngLat(c.point).addTo(map);
    });
    delete box.dataset.settled;
    if(selected?.point)map.jumpTo({center:selected.point,zoom:15});
    map.triggerRepaint();
  }};
}
