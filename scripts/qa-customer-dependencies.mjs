// Runtime dependency evidence extends the common graph; it is not a planner.
// Missing/stale/foreign-platform evidence preserves the original full workflow.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {cssUnits} from './qa-css-units.mjs';
import {inlineStyleInput,inlineStyleUnits} from './qa-customer-inline-style.mjs';
import releaseTools from '../tools/customer-ci-impact.cjs';
export const hash=s=>createHash('sha256').update(s).digest('hex');
export const normalize=s=>s.replace(/\r\n/g,'\n');
export const workflow='.github/workflows/admin-stability.yml';
export function dependencyRuntime(group){
 const roots=[process.env.QA_RUNTIME_NODE_MODULES,...(process.env.NODE_PATH||'').split(path.delimiter),process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,path.join(projectRoot,'node_modules')].filter(Boolean);
 const version=name=>{for(const root of roots)try{return JSON.parse(readFileSync(path.join(root,name,'package.json'),'utf8')).version;}catch{}return null;};
 const versions={jsdom:version('jsdom'),typescript:version('typescript'),pglite:version('@electric-sql/pglite'),playwright:version('playwright'),pngjs:version('pngjs')};
 for(const name of group==='unit'?['jsdom','typescript','pglite']:group==='browser'?['typescript','playwright','pngjs']:[])if(!versions[name])throw Error('Required observation runtime unavailable: '+name);
 return {platform:process.platform,arch:process.arch,node:process.version,utcDay:new Date().toISOString().slice(0,10),...versions};
}
const unique=a=>[...new Set(a)].sort();
const projectRoot=fileURLToPath(new URL('../',import.meta.url)),trees=new Map();
function tree(ref){if(!/^[a-f0-9]{40}$/.test(ref))throw Error('Exact dependency base required');if(!trees.has(ref)){const raw=execFileSync('git',['ls-tree','-r','-z',ref],{cwd:projectRoot,encoding:'utf8',maxBuffer:16*1024*1024,stdio:['pipe','pipe','pipe']});trees.set(ref,new Map(raw.split('\0').filter(Boolean).map(line=>{const m=/^\d+ blob ([a-f0-9]{40})\t(.+)$/.exec(line);if(!m)throw Error('Unclassified Git input');return [m[2],m[1]];})));}return trees.get(ref);}
export function blobDigest(ctx,p){
 if(ctx.ref)return tree(ctx.ref).get(p)||(()=>{throw Error('Missing Git blob '+p)})();
 let bytes=ctx.bytes?ctx.bytes(p):Buffer.from(ctx.read(p),'utf8');
 if(/\.(?:[cm]?js|jsx|tsx?|html?|json|sql|svg|xml|toml|ya?ml|lock|webmanifest|csv|sh|ps1|txt|css)$/i.test(p)||/^(?:\.git[^/]*|LICENSE[^/]*|CNAME|Dockerfile|Makefile)$/.test(path.posix.basename(p))){try{new TextDecoder('utf-8',{fatal:true}).decode(bytes);bytes=Buffer.from(normalize(bytes.toString('utf8')),'utf8');}catch{}}
 return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
// Shadow context stays in the customer adapter. Do not fork the common
// QA-SCOPE-01 planner distributed and pinned by Bellaris Workspace.
export function inlineShadowContext(ctx){
 const baseline=tree(ctx.base);
 return {...ctx,shadow:true,baselineContext:()=>({ref:ctx.base,listPaths:()=>[...baseline.keys()],read:p=>{
  if(!baseline.has(p))throw Error('Missing tracked baseline input');
  return execFileSync('git',['show',ctx.base+':'+p],{cwd:projectRoot,encoding:'utf8',maxBuffer:32*1024*1024,stdio:['pipe','pipe','pipe']});
 }})};
}
export const cssInputs=ctx=>ctx.listPaths().filter(p=>p.endsWith('.css')).sort().map(p=>[p,blobDigest(ctx,p)]);
// The required aggregate does not run fixtures itself. Parse the actual
// worker and normalize only its explicit, shell-executed lane calls.
function executionJob(source,group){
 return group==='unit'?'verify':group==='browser'?(/^  customer-browser-lanes:\s*$/m.test(source)?'customer-browser-lanes':'liquid-v3-browser'):null;
}
function executionLine(line,job){
 if(job!=='customer-browser-lanes')return line;
 if(line.trim()==='source scripts/qa-customer-browser-lane.sh')return '          |';
 const m=/^(\s*)qa_lane (other|webkit) [1-9]\d* (?:(env) )?((?:[A-Z][A-Z0-9_]*=[^\s]+\s+)*node .+)$/.exec(line);
 if(!m)return line;
 if(Boolean(m[3])!==!m[4].startsWith('node ')||(m[2]==='webkit')!==m[4].includes('V3_ENGINE=webkit '))throw Error('Invalid browser lane command');
 return m[1]+m[4];
}
export function commands(ctx,group){
 const source=ctx.read(workflow),job=executionJob(source,group);if(!job)throw Error('Unknown group');
 const found=new Map(),lines=[];let current;
 for(const original of source.split(/\r?\n/)){
  const line=executionLine(original,job);
  const heading=/^  ([A-Za-z][\w-]*):\s*$/.exec(line);if(heading)current=heading[1];if(current!==job)continue;
  lines.push(line);
 }
 // Required selector guards precede the impact step and already ran once.
 // Keep them mandatory without scheduling a duplicate in product regression.
 let selected=!lines.some(line=>/^\s+id:\s*impact\s*$/.test(line));
 let mandatory=false;
 for(let index=0;index<lines.length;index++){
  const line=lines[index];
  if(/^\s{6}- (?:name|uses):/.test(line)){
   let end=index+1;while(end<lines.length&&!/^\s{6}- (?:name|uses):/.test(lines[end]))end++;
   const block=lines.slice(index,end).join('\n');mandatory=/^\s+id:\s*qa_mandatory_/m.test(block)&&!/^\s+if:/m.test(block);
  }
  if(/^\s+id:\s*impact\s*$/.test(line))selected=true;if(!selected)continue;
  const m=/^\s*(?:(?:-\s+)?run:\s*)?((?:[A-Z][A-Z0-9_]*=[^\s]+\s+)*)node\s+((?:--test\s+)?tests\/[\w/.-]+\.(?:cjs|mjs|js))\s*$/.exec(line);if(!m)continue;
  if(mandatory)continue;
  const args=m[2].split(/\s+/),file=args.at(-1),env=Object.fromEntries(m[1].trim().split(/\s+/).filter(Boolean).map(v=>v.split('=')));
  if(!ctx.listPaths().includes(file))throw Error('Missing actual workflow fixture '+file);
  const command={args,env,file};found.set(key(command),command);
 }
 if(!found.size)throw Error('Empty actual command inventory');return [...found.values()];
}
export const key=c=>JSON.stringify([c.args,Object.entries(c.env).sort()]);
export function prerequisites(ctx,rows,group){
 const source=ctx.read(workflow),job=executionJob(source,group);if(!job)throw Error('Unknown prerequisite group');
 const wanted=new Set(rows.map(key)),found=new Set(),pending=[],result=[],dedup=new Set();let current,active=false,fullStep=false,inRun=false,impactStep=false;
 for(const original of source.split(/\r?\n/)){
  const line=executionLine(original,job);
  const heading=/^  ([A-Za-z][\w-]*):\s*$/.exec(line);if(heading)current=heading[1];if(current!==job)continue;
  if(/^\s+id:\s*impact\s*$/.test(line)){active=true;impactStep=true;continue;}if(!active)continue;
  if(/^\s{6}- (?:name|uses):/.test(line)){fullStep=false;inRun=false;impactStep=false;}
  if(impactStep)continue;
  if(/^\s+if:\s*steps\.impact\.outputs\.scope == 'full'\s*$/.test(line))fullStep=true;
  if(/^\s{8}run:\s*/.test(line))inRun=true;else if(inRun&&line.trim()&&!/^\s{10}/.test(line))inRun=false;
  if(!inRun)continue;
  const raw=line.trim().replace(/^(?:-\s+)?run:\s*/,''),fixture=/^((?:[A-Z][A-Z0-9_]*=[^\s]+\s+)*)node\s+((?:--test\s+)?tests\/[\w/.-]+\.(?:cjs|mjs|js))$/.exec(raw);
  if(fixture){const c={args:fixture[2].split(/\s+/),env:Object.fromEntries(fixture[1].trim().split(/\s+/).filter(Boolean).map(v=>v.split('=')))};if(wanted.has(key(c))){found.add(key(c));for(const command of pending){const id=JSON.stringify(command);if(!dedup.has(id)){dedup.add(id);result.push(command);}}}continue;}
  if(/^node (?:--check (?:app\.js|customer-locale-v409\.js)|tools\/[\w/.-]+\.(?:cjs|mjs|js))$/.test(raw))pending.push(raw.split(/\s+/));
  else if(/^npm ci --prefix tools\/[\w/.-]+ --ignore-scripts$/.test(raw))pending.push(raw.split(/\s+/));
  else if(/^git diff --exit-code -- [\w/.-]+$/.test(raw))pending.push(raw.split(/\s+/));
  else if(fullStep&&raw&&!/^[|>]-?$/.test(raw))throw Error('Unclassified original prerequisite; preserve full workflow');
 }
 if(found.size!==wanted.size)throw Error('Selected command absent from prerequisite workflow');return result;
}
export const idFor=(c,name=null)=>c.file+'#qa='+Buffer.from(JSON.stringify([c.args,c.env,name])).toString('base64url');
export function decodeId(id){
 const m=/^(tests\/[\w/.-]+\.(?:cjs|mjs|js))#qa=([A-Za-z0-9_-]+)$/.exec(id);if(!m)throw Error('Invalid fixture id');
 const [args,env,name]=JSON.parse(Buffer.from(m[2],'base64url'));
 if(!Array.isArray(args)||args.at(-1)!==m[1]||!env||typeof env!=='object'||name!==null&&(typeof name!=='string'||!name||name.length>500||/[\r\n\0]/.test(name)))throw Error('Invalid fixture tuple');
 const result={file:m[1],args,env,name};if(idFor(result,name)!==id)throw Error('Non-canonical fixture id');return result;
}
export function basis(ctx){
 // Policy edits already force full in preparePlan. Receipts change on every
 // reviewed edit and are validated independently by the mandatory guard.
 const paths=ctx.listPaths(),version=paths.includes('version.json')?releaseTools.releaseVersion(ctx.read('version.json')):null;
 return paths.filter(p=>!p.endsWith('.css')&&!p.endsWith('.md')&&!p.startsWith('.qa/')&&!p.startsWith('.github/')&&!p.startsWith('.githooks/')&&!p.startsWith('scripts/qa-')).sort().map(p=>[p,version&&['app.js','index.html','sw.js','version.json'].includes(p)?hash(releaseTools.normalizeRelease(p,normalize(ctx.read(p)),version)):blobDigest(ctx,p)]);
}
// Shadow proof: whole normalized input inventory with only proven inline paint
// literals masked. The original exact baseline is checked independently.
export function inlineStyleBasis(ctx,exact=basis(ctx)){
 const version=ctx.listPaths().includes('version.json')?releaseTools.releaseVersion(ctx.read('version.json')):null;
 return exact.map(([p,digest])=>{
  if(!inlineStyleInput(p))return [p,digest];
  const text=normalize(ctx.read(p));
  const source=version&&p==='app.js'?releaseTools.normalizeRelease(p,text,version):text;
  const {shell,units}=inlineStyleUnits(p,source);
  return [p,units.length?hash(shell):digest];
 });
}
export function producer(ctx){return hash(JSON.stringify([workflow,...ctx.listPaths().filter(p=>p==='scripts/qa-customer-browser-lane.sh'||/^scripts\/qa-(?:profile-|customer-|github-evidence|css-transport|css-units|source-graph|assertions)/.test(p)).sort()].map(p=>[p,hash(normalize(ctx.read(p)))])));}
export function styleBasis(ctx){return ctx.listPaths().filter(p=>p.endsWith('.css')).sort().map(p=>{const css=cssUnits(normalize(ctx.read(p)));return [p,hash(JSON.stringify([css.shell,css.units.filter(u=>u.risk!=='local').map(u=>[u.id,u.digest])]))];});}
export function dependencyInventory(ctx,group,evidence,runtime){
 const baseline=ctx.base?cssInputs({ref:ctx.base,listPaths:()=>[...tree(ctx.base).keys()]}):ctx.baselineCSS||cssInputs(ctx);
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const phase=ctx.ref===ctx.base?'base':'candidate';
 const reject=reason=>{throw Error('Dependency evidence ['+phase+']: '+reason);};
 if(!evidence)reject('missing');
 if(evidence.version!==2)reject('stale schema');
 if(evidence.producer!==producer(ctx))reject('stale producer');
 if(!equal(evidence.runtime,runtime)){
  const fields=Object.keys(runtime).filter(k=>!equal(evidence.runtime?.[k],runtime[k]));
  reject('runtime differs'+(fields.length?': '+fields.join(', '):''));
 }
 if(!equal(evidence.cssInputs,baseline))reject('stale base stylesheets');
 const candidateBasis=basis(ctx),candidateStyles=styleBasis(ctx);
 const drift=[];
 const shadowInline=(()=>{
  if(ctx.shadow!==true||ctx.ref===ctx.base||typeof ctx.baselineContext!=='function'||
   !Array.isArray(evidence.inlineStyleBasis)||equal(evidence.basis,candidateBasis))return false;
  const exactBase=ctx.baselineContext(), baseBasis=basis(exactBase);
  return equal(evidence.basis,baseBasis)&&
   equal(evidence.inlineStyleBasis,inlineStyleBasis(exactBase,baseBasis))&&
   equal(evidence.inlineStyleBasis,inlineStyleBasis(ctx,candidateBasis));
 })();
 const describe=(previous,current)=>{
  // Never emit arbitrary evidence paths. Only show validated tracked inputs.
  if(!Array.isArray(previous)||previous.some(e=>!Array.isArray(e)||e.length!==2||typeof e[0]!=='string'||typeof e[1]!=='string')||new Set(previous.map(e=>e[0])).size!==previous.length)return 'invalid inventory';
  const wanted=new Map(current),old=new Map(previous),tracked=ctx.listPaths();
  const changed=tracked.filter(p=>wanted.get(p)!==old.get(p)).sort();
  const removed=[...old.keys()].filter(p=>!wanted.has(p)).length;
  return [...changed.slice(0,8),...(changed.length>8?[String(changed.length-8)+' more']:[]),...(removed?[String(removed)+' removed inputs']:[])].join(', ')||'inventory ordering differs';
 };
 if(!equal(evidence.basis,candidateBasis)&&!shadowInline)drift.push('stale source/test inputs: '+describe(evidence.basis,candidateBasis));
 if(!equal(evidence.styleBasis,candidateStyles))drift.push('stale shared/structural CSS inputs: '+describe(evidence.styleBasis,candidateStyles));
 if(drift.length)reject(drift.join('; '));
 const actual=commands(ctx,group),rows=[];
 for(const c of actual){
  const entry=evidence.groups?.[group]?.find(e=>key(e)===key(c));
  if(entry?.verified!==true){rows.push({...c,id:idFor(c),opaque:true,cssReads:[],tokens:[]});continue;}
  if(!Array.isArray(entry.cssReads)||!Array.isArray(entry.cases))throw Error('Incomplete dependency observation');
  const cases=entry.cases.length?entry.cases:[{name:null,tokens:[],opaque:false}];
  for(const sample of cases){
   if(!Array.isArray(sample.tokens)||sample.tokens.some(t=>typeof t!=='string')||typeof sample.opaque!=='boolean'||sample.name!==null&&typeof sample.name!=='string')throw Error('Invalid DOM dependency sample');
   rows.push({...c,id:idFor(c,sample.name),name:sample.name,tokens:unique(sample.tokens),cssReads:unique(entry.cssReads),sourceReads:entry.sourceReads,inlineSourceReads:entry.inlineSourceReads,opaque:sample.opaque===true});
  }
 }
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Ambiguous fixture observations');return rows;
}
export function dependencySnapshot(ctx,rows){
 const nodes=[],styles=[],inlineStyles=[];
 const releaseFiles=ctx.listPaths().filter(p=>['app.js','index.html','sw.js','version.json'].includes(p));
 const inline=new Map(),inlinePaths=ctx.shadow===true?new Set(ctx.listPaths()):null;
 if(ctx.shadow===true)for(const p of [...inlinePaths].filter(inlineStyleInput)){
  const split=inlineStyleUnits(p,normalize(ctx.read(p)));
  if(!split.units.length)continue;
  inline.set(p,split.shell);
  for(const u of split.units){
   const item={...u,id:p+'#'+u.id,path:p};inlineStyles.push(item);
   nodes.push({id:item.id,path:p,kind:'source',risk:u.risk,opaque:false,digest:u.digest,deps:[]});
  }
 }
 for(const p of releaseFiles)nodes.push({id:p+'#release',path:p,kind:'source',risk:'shared',opaque:false,digest:hash(inline.get(p)??normalize(ctx.read(p))),deps:[]});
 for(const p of ctx.listPaths().filter(p=>p.endsWith('.css'))){
  const css=cssUnits(normalize(ctx.read(p)));nodes.push({id:p+'#shell',path:p,kind:'source',risk:'unknown',opaque:false,digest:hash(css.shell),deps:[]});
  for(const u of css.units){const item={...u,id:p+'#'+u.id,path:p};styles.push(item);nodes.push({id:item.id,path:p,kind:'source',risk:u.risk,opaque:false,digest:u.digest,deps:[]});}
 }
 for(const row of rows){
  // A necessary selector key absent from every observed DOM state cannot
  // match that fixture. Raw CSS readers consume the entire stylesheet.
  const tokens=new Set(row.tokens),deps=styles.filter(u=>row.cssReads.includes(u.path)||u.requirements.some(keys=>keys.every(k=>tokens.has(k)))).map(u=>u.id);
  const knownReads=Array.isArray(row.inlineSourceReads)&&row.inlineSourceReads.every(p=>typeof p==='string'&&inlinePaths?.has(p));
  const inlineDeps=inlineStyles.filter(u=>!knownReads||row.inlineSourceReads.includes(u.path)||row.sourceReads?.includes(u.path)||u.requirements.some(keys=>keys.every(k=>tokens.has(k)))).map(u=>u.id);
  for(const p of row.cssReads)if(!ctx.listPaths().includes(p))throw Error('Missing observed CSS input');
  const releaseConsumer=!Array.isArray(row.sourceReads)||row.sourceReads.some(p=>releaseFiles.includes(p))||/APP_(?:BUILD|VERSION)|version\.json|serviceWorker|sw\.js|location\.reload/.test(ctx.read(row.file));
  nodes.push({id:row.id,path:row.file,kind:'test',risk:'local',opaque:row.opaque,digest:hash(normalize(ctx.read(row.file))+'\0'+row.id),deps:unique([...deps,...inlineDeps,...(releaseConsumer?releaseFiles.map(p=>p+'#release'):[])])});
 }
 return {complete:true,nodes,tests:rows.map(r=>r.id).sort()};
}
