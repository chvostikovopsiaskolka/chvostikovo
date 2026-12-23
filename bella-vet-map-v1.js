// The CSP distribution uses an explicit same-origin worker (no blob: or eval).
const path='/vendor/vet-map-v1/';
const archive=location.origin+path+'kosice-okolie-20261220.pmtiles';
let ready;
function asset(file){
  return new Promise((resolve,reject)=>{
    const css=file.endsWith('.css'),node=document.createElement(css?'link':'script');
    if(css){node.rel='stylesheet';node.href=path+file;}
    else node.src=path+file;
    node.onload=resolve;
    node.onerror=()=>{node.remove();reject(Error('Map asset unavailable'));};
    document.head.append(node);
  });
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

function style(){
  const layer=(source,type,paint,extra={})=>({id:source,type,source:'local','source-layer':source,paint,...extra});
  const kind=['get','kind'];
  const zoom=(...stops)=>['interpolate',['linear'],['zoom'],...stops];
  const street=['in',kind,['literal',['highway','major_road','minor_road']]];
  const widths=(main,artery,local)=>['match',kind,'highway',main,'major_road',artery,local];
  const roadWidth=edge=>zoom(9,widths(1.1+edge,.6+edge,.15),13,widths(2.4+edge,1.8+edge,.9+edge),
    15,widths(4.4+edge,3.3+edge,2+edge),17,widths(8+edge,6+edge,4+edge));
  return {version:8,sources:{local:{type:'vector',url:'pmtiles://'+archive}},layers:[
    {id:'base',type:'background',paint:{'background-color':'#f6f1e9'}},
    layer('earth','fill',{'fill-color':'#f5f1e8'}),
    layer('landcover','fill',{'fill-color':'#d7e9ca'}),
    layer('landuse','fill',{'fill-color':['match',['get','kind'],['park','grass','forest','wood','nature_reserve','garden'],'#cce2c0','industrial','#e7e1df','#eceae2']}),
    // Protomaps stores open waterways alongside polygons. Filling an open
    // river would connect its endpoints across the entire tile.
    layer('water','fill',{'fill-color':'#a7d7e8'},{filter:['==',['geometry-type'],'Polygon']}),
    // Below-grade canal segments (e.g. Mlynský náhon) are not surface water.
    layer('water','line',{'line-color':'#89c8e1','line-width':zoom(9,.5,15,['case',['==',kind,'river'],2.4,1],17,3)},
      {id:'waterways',filter:['all',['==',['geometry-type'],'LineString'],
        ['>=',['to-number',['get','layer'],0],0],['!=',['get','is_tunnel'],true]]}),
    layer('buildings','fill',{'fill-color':'#dcd3ce'},{minzoom:13}),
    layer('roads','line',{'line-color':'#b1a69a','line-width':zoom(13,.45,17,1.4),'line-dasharray':[2,2]},
      {id:'paths',minzoom:13,filter:['in',kind,['literal',['path','other']]]}),
    layer('roads','line',{'line-color':'#000','line-opacity':.2,'line-width':zoom(10,.5,17,1.2)},
      {id:'rail',filter:['==',kind,'rail']}),
    layer('roads','line',{'line-color':'#d8cfc5','line-width':roadWidth(.85)},{id:'road-edge',filter:street}),
    layer('roads','line',{'line-color':widths('#fbb761','#ffdb95','#fff'),'line-width':roadWidth(0)},{filter:street}),
    // With no glyphs URL MapLibre rasterizes the local system font on-device.
    layer('roads','symbol',{'text-color':'#4c4542','text-halo-color':'#fffdf9','text-halo-width':1.4},
      {id:'street-names',minzoom:13,filter:['all',street,['has','name']],layout:{
        'symbol-placement':'line','symbol-spacing':270,'text-field':['get','name'],'text-font':['Arial'],
        'text-size':zoom(13,10,17,13),'text-padding':4,'text-max-angle':26}})
  ]};
}

export async function mountMap(box,tr,select,signal){
  const {gl,protocol}=await load();
  if(signal.aborted)return;
  // PMTiles caches rejected header promises too. A new opening must retry after an outage.
  const lifetime=new AbortController();
  protocol.add(new window.pmtiles.PMTiles({
    getKey:()=>archive,
    async getBytes(offset,length,signal){
      const end=offset+length-1;
      const response=await fetch(archive,{signal:signal||lifetime.signal,mode:'same-origin',credentials:'omit',
        headers:{Range:'bytes='+offset+'-'+end}});
      // A proxy that ignores Range must not turn every tile into a full download.
      if(response.status!==206||response.headers.get('content-range')!=='bytes '+offset+'-'+end+'/10889230'){
        await response.body?.cancel();
        throw Error('Map range unavailable');
      }
      const data=await response.arrayBuffer();
      if(data.byteLength!==length)throw Error('Incomplete map range');
      return {data};
    }
  }));
  const canvas=box.querySelector('.vet-canvas');
  box.hidden=false;
  const center=[21.258,48.719],zoom=11;
  const map=new gl.Map({container:canvas,style:style(),center,zoom,minZoom:9,maxZoom:17,
    maxBounds:[[20.96,48.55],[21.59,48.89]],renderWorldCopies:false,attributionControl:false,
    dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:0});
  map.touchZoomRotate.disableRotation();
  map.getCanvas().setAttribute('aria-label',tr('Košice a okolie','Košice area'));
  const zoomer=document.createElement('div');
  zoomer.className='vet-zoom';
  for(const [text,delta,title] of [['+',1,tr('Priblížiť','Zoom in')],['−',-1,tr('Oddialiť','Zoom out')]]){
    const button=document.createElement('button');
    button.type='button';button.textContent=text;button.setAttribute('aria-label',title);
    button.onclick=()=>map.jumpTo({zoom:map.getZoom()+delta});
    zoomer.append(button);
  }
  box.append(zoomer);
  let dead=false,markers=[];
  // Lay out labels in screen space without fetching glyphs or address data.
  function labels(){
    const frame=box.getBoundingClientRect();
    const pins=markers.map(m=>m.getElement());
    const occupied=[zoomer,box.querySelector('.vet-credit'),...pins].map(el=>el.getBoundingClientRect());
    for(const pin of pins){
      const label=pin.lastElementChild;
      label.hidden=true;
      if(map.getZoom()<14)continue;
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
    dead=true;lifetime.abort();clearTimeout(timer);resize.disconnect();box.hidden=true;
    markers.forEach(marker=>marker.remove());map.remove();
  };
  const timer=setTimeout(destroy,12000);
  map.once('load',()=>{clearTimeout(timer);box.dataset.loaded='';});
  map.on('error',()=>queueMicrotask(destroy));
  map.once('webglcontextlost',destroy);
  return {destroy,resume(){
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
      pin.tabIndex=-1;pin.onclick=()=>select(c);
      return new gl.Marker({element:pin,anchor:'bottom',offset:[0,8]}).setLngLat(c.point).addTo(map);
    });
    delete box.dataset.settled;
    if(selected?.point)map.jumpTo({center:selected.point,zoom:15});
    map.triggerRepaint();
  }};
}
