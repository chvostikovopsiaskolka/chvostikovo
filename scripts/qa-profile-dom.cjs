// Technical dependency evidence only. Persist each document into the context's
// Node journal so navigation cannot discard earlier DOM states.
const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');
if(!process.env.DOM_PROBE_OUTPUT&&!process.env.QA_PROFILE_DIR)return;
const {AsyncLocalStorage}=require('node:async_hooks'),scope=new AsyncLocalStorage(),original=Module._load,seen=new WeakSet();let sequence=0;
const registered=new Set(),directory=process.env.DOM_PROBE_OUTPUT||path.join(process.env.QA_PROFILE_DIR,'dom');
const metadata=()=>({file:path.relative(process.cwd(),process.argv[1]||'').replaceAll(path.sep,'/'),env:Object.fromEntries(['V3_ENGINE','V3_LOW_CONTEXT','ADMIN_SOURCE'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]]))});
process.on('exit',status=>{if(!registered.size)return;fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,`native-${process.pid}.json`),JSON.stringify({type:'native-inventory',...metadata(),names:[...registered],status}));});
Module._load=function(id,...rest){
 const value=original.call(this,id,...rest);
 if(id==='node:test'){
  const invoke=(fn,args)=>{const name=args[0],last=args.at(-1);if(typeof name==='string')registered.add(name);if(typeof last!=='function')return fn(...args);return fn(...args.slice(0,-1),(...params)=>scope.run(name,()=>last(...params)));};
  return new Proxy(value,{apply(target,self,args){return invoke(target,args);},get(target,key,receiver){return key==='test'?(...args)=>invoke(target.test,args):Reflect.get(target,key,receiver);}});
 }
 for(const engine of ['chromium','webkit'])if(value?.[engine]?.launch&&!seen.has(value[engine])){
  seen.add(value[engine]);const launch=value[engine].launch.bind(value[engine]);
  value[engine].launch=async(...args)=>{
   const browser=await launch(...args),create=browser.newContext.bind(browser);
   browser.newContext=async(...args)=>{
    const context=await create(...args),name=scope.getStore()||path.basename(process.argv.at(-1)),close=context.close.bind(context),tokens=new Set(),rawRules=new Set(),rawTexts=new Set(),limitations=new Set(),documents=new Set();let captures=0,finished=false;
    const record=(source,data)=>{if(source.frame!==source.page.mainFrame())limitations.add('subframe');documents.add(data.document);for(const k of ['tokens','rawRules','rawTexts','limitations'])for(const item of data[k]||[])({tokens,rawRules,rawTexts,limitations})[k].add(item);captures++;};
    await context.exposeBinding('__qaRecordDom',record);
    await context.addInitScript(()=>{
     const documentId=String(performance.timeOrigin)+'-'+Math.random(),tokens=new Set(),rawRules=new Set(),rawTexts=new Set(),limitations=new Set();let pending=false;
     const flush=()=>{pending=false;const data={document:documentId,tokens:[...tokens],rawRules:[...rawRules],rawTexts:[...rawTexts],limitations:[...limitations]};tokens.clear();rawRules.clear();rawTexts.clear();limitations.clear();return globalThis.__qaRecordDom(data);};
     const send=()=>{if(!pending){pending=true;queueMicrotask(()=>flush().catch(()=>{}));}};
     const attr=v=>{for(const item of String(v||'').split(/\s+/).filter(Boolean))tokens.add(item);};
     const element=el=>{attr(el.id);attr(el.getAttribute('class'));if(el.shadowRoot)limitations.add('shadow DOM');};
     const visit=node=>{if(node.nodeType===1)element(node);if(node.querySelectorAll)for(const el of node.querySelectorAll('[id],[class]'))element(el);};
     const observer=new MutationObserver(records=>{for(const m of records){if(m.type==='attributes'){attr(m.oldValue);visit(m.target);}for(const node of m.addedNodes||[])visit(node);for(const node of m.removedNodes||[])visit(node);}send();});
     observer.observe(document,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['id','class']});visit(document);send();
     const attach=Element.prototype.attachShadow;Element.prototype.attachShadow=function(...args){limitations.add('shadow DOM');send();return attach.apply(this,args);};
     const raw=rule=>{if(rule?.type===CSSRule.FONT_FACE_RULE)return;rawRules.add((rule?.parentStyleSheet?.href||'inline')+' '+(rule?.selectorText||'unknown'));send();};
     for(const proto of [globalThis.CSSStyleRule?.prototype,globalThis.CSSRule?.prototype].filter(Boolean))for(const key of ['cssText','style']){const d=Object.getOwnPropertyDescriptor(proto,key);if(d?.get&&d.configurable)Object.defineProperty(proto,key,{...d,get(){raw(this);return d.get.call(this);}});}
     const text=Response.prototype.text;Response.prototype.text=async function(...args){const result=await text.apply(this,args);if(/\.css(?:[?#]|$)/i.test(this.url)||/text\/css/i.test(this.headers.get('content-type')||'')){rawTexts.add(this.url||'unknown CSS response');send();}return result;};
     globalThis.__qaFlushDom=()=>{visit(document);return flush();};
    });
    const capture=async page=>{try{await page.evaluate(()=>globalThis.__qaFlushDom?.());if(page.frames().length!==1)limitations.add('subframe');}catch(e){limitations.add('capture failed: '+e.message);}};
    context.on('page',page=>{const pageClose=page.close.bind(page);page.close=async(...args)=>{if(!page.isClosed())await capture(page);return pageClose(...args);};});
    context.close=async(...args)=>{if(finished)return close(...args);for(const page of context.pages())if(!page.isClosed())await capture(page);finished=true;if(!captures)limitations.add('no observed document');fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,`${process.pid}-${sequence++}.json`),JSON.stringify({version:2,...metadata(),engine,name,documents:documents.size,captures,tokens:[...tokens].sort(),rawRules:[...rawRules].sort(),rawTexts:[...rawTexts].sort(),limitations:[...limitations].sort()}));return close(...args);};return context;
   };
   const browserClose=browser.close.bind(browser);browser.close=async(...args)=>{for(const context of browser.contexts())await context.close();return browserClose(...args);};return browser;
  };
 }
 return value;
};
