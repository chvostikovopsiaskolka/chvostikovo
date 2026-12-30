// QA-SCOPE-01 source adapter. This is evidence about dependencies, not coverage.
// TypeScript's parser is supplied by the project's pinned test runtime.
import {createHash} from 'node:crypto';
import path from 'node:path';
import {cssUnits} from './qa-css-units.mjs';
import assertionTools from './qa-assertions.cjs';
const posix=path.posix;
export const digest=s=>createHash('sha256').update(s).digest('hex');
const unique=x=>[...new Set(x)].sort();
export const loadParser=assertionTools.loadParser;
const code=/\.(?:[cm]?js|jsx|ts|tsx|html|css|json|sql)$/i;
const asset=/\.(?:svg|png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf)$/i;
const critical=/(?:^|[\/._-])(?:auth|access|permission|permissions|session|security|rls|migration|payment|billing|pricing|prices|storage|middleware|sw)(?:[\/._-]|$)|\.sql$/i;
const testPath=/(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[^.]+$/;
function resolveReference(from,value,paths){
 if(typeof value!=='string'||/[\r\n\0]/.test(value)||/^(?:https?:|data:|node:)/.test(value))return [];
 const clean=value.split(/[?#]/)[0];
 if(!clean||['/','.','..'].includes(clean))return [];
 const candidates=clean.startsWith('@/')?['src/'+clean.slice(2)]:clean.startsWith('/')?[clean.slice(1),'public/'+clean.slice(1)]:clean.startsWith('./')||clean.startsWith('../')?[posix.normalize(posix.join(posix.dirname(from),clean))]:[clean,posix.normalize(posix.join(posix.dirname(from),clean))];
 return unique(candidates.flatMap(c=>[c,...['.js','.mjs','.cjs','.ts','.tsx','.jsx','/index.js','/index.ts','/index.tsx'].map(e=>c+e)]).filter(c=>paths.has(c)));
}
export function createSourceAdapter({groups,sourceFilter=p=>code.test(p),risk=(p,text)=>critical.test(p)||/\b(?:supabase|indexedDB|serviceWorker)\b|\.(?:rpc|signIn|signOut|setSession)\s*\(/.test(text)?'critical':'local',parser=loadParser,runner=['node','--test'],fallback,accepted=false}={}){
 if(!groups||typeof groups!=='object')throw Error('explicit runner inventory required');
 const inventory=(ctx,group='unit')=>{
  const rule=groups[group];if(!rule)throw Error('unknown runner group '+group);
  const list=typeof rule==='function'?rule(ctx):ctx.listPaths().filter(p=>rule.test(p));
  if(!list.length)throw Error('empty runner inventory '+group);
  return list.sort();
 };
 return {
  approvedScopeVersion:1,scopeAccepted:accepted,reviewGroups:Object.keys(groups),inventory,
  async snapshot(ctx,group='unit'){
   const ts=parser(),paths=new Set(ctx.listPaths()),tests=inventory(ctx,group),testSet=new Set(tests);
   const pkg=paths.has('package.json')?JSON.parse(ctx.read('package.json')):{},launch=[...(Array.isArray(runner)?runner:runner[group]||[]),pkg.scripts?.test||''].join(' '),globalInputs=new Set();let unknownRunner=false;
   // Runner bootstrap is an actual dependency of every test. In particular,
   // Vitest setup imports must not look like ordinary unused project files.
   if(/\bvitest\b/.test(launch)){
    for(const p of paths)if(/^(?:vite|vitest)\.config\.[cm]?[jt]s$/.test(p))globalInputs.add(p);
    if([...paths].some(p=>/^vitest\.workspace\.[cm]?[jt]s$/.test(p)))unknownRunner=true;
    for(const match of launch.matchAll(/--config(?:=|\s+)([^\s"']+)/g)){const refs=resolveReference('package.json',match[1],paths);if(!refs.length)unknownRunner=true;for(const p of refs)globalInputs.add(p);}
   }
   for(const match of launch.matchAll(/--(?:require|import)(?:=|\s+)([^\s"']+)/g)){const refs=resolveReference('package.json',match[1],paths);if(!refs.length)unknownRunner=true;for(const p of refs)globalInputs.add(p);}
   if(unknownRunner)return {complete:false,nodes:[],tests};
   const sources=unique([...paths].filter(p=>sourceFilter(p)&&!testPath.test(p)&&!/^scripts\/qa-/.test(p)&&!p.startsWith('.qa/')||testSet.has(p)).concat([...globalInputs]));
   // A static asset import is resolved even though the asset is not JavaScript.
   // Keep it as an unknown-risk leaf: changing it stays broad, but merely
   // importing an existing SVG must not look like an unresolved runtime loader.
   const assets=new Set([...paths].filter(p=>asset.test(p))),neededAssets=new Set();
   const known=new Set([...sources,...assets]),nodes=[],metadata=new Map();
   const runtimeModule=(p,value)=>testPath.test(p)&&/(?:^|\/)node_modules\//.test(value);
   const discover=(p,value)=>{
    const resolved=resolveReference(p,value,paths);
    // Follow actual local inputs across the initial source-discovery boundary.
    // A server module read/imported by a test is still a dependency even when
    // the UI adapter starts discovery under src/public. Helpers stay source
    // nodes, not additional independent runner entries.
    for(const target of resolved)if(code.test(target)&&!/^scripts\/qa-/.test(target)&&!known.has(target)){known.add(target);sources.push(target);}
    return resolved.filter(v=>known.has(v));
   };
   // First index declarations and imports in both snapshots. Named imports
   // can then point to the actual function, while file readers retain every
   // declaration. Module initialization is a separate mandatory dependency.
   for(const p of sources){
    const isTest=testSet.has(p),assertions=isTest&&ctx.approvedTestUpdates?.includes(p)?assertionTools.splitAssertions(ctx.read(p),p,ts):null;
    const text=assertions?assertions.shape:ctx.read(p),refs=[],imports=[],executionTargets=[],functions=new Map(),shell=[];let opaque=false,ast;
    if(/\.(?:[cm]?js|jsx|ts|tsx)$/.test(p)){
     const kind=p.endsWith('.tsx')?ts.ScriptKind.TSX:p.endsWith('.jsx')?ts.ScriptKind.JSX:p.endsWith('.ts')?ts.ScriptKind.TS:ts.ScriptKind.JS;
     ast=ts.createSourceFile(p,text,ts.ScriptTarget.Latest,true,kind);
     if(ast.parseDiagnostics.length)throw Error('unparsed source '+p);
     if(!isTest)for(const st of ast.statements){
      let declarations=[];
      if(ts.isFunctionDeclaration(st)&&st.body&&st.name)declarations=[{name:st.name.text,node:st}];
      if(ts.isVariableStatement(st)&&st.declarationList.declarations.every(d=>ts.isIdentifier(d.name)&&d.initializer&&(ts.isArrowFunction(d.initializer)||ts.isFunctionExpression(d.initializer))))declarations=[...st.declarationList.declarations].map(d=>({name:d.name.text,node:d}));
      if(declarations.length){for(const d of declarations){if(functions.has(d.name))throw Error('ambiguous function '+p+'#'+d.name);functions.set(d.name,d.node);}shell.push('function-declarations:'+declarations.map(d=>d.name).join(','));}
      else shell.push(st.getFullText(ast));
     }
     function visit(n){
      if(ts.isImportDeclaration(n)&&ts.isStringLiteralLike(n.moduleSpecifier)){
       const targets=discover(p,n.moduleSpecifier.text);
       executionTargets.push(...targets);
       for(const target of targets)if(assets.has(target))neededAssets.add(target);
       if(/^(?:\.{1,2}\/|@\/)/.test(n.moduleSpecifier.text)&&!targets.length&&!runtimeModule(p,n.moduleSpecifier.text))opaque=true;
       const bindings=n.importClause?.namedBindings;
       const names=bindings&&ts.isNamedImports(bindings)?bindings.elements.map(e=>({local:e.name.text,exported:e.propertyName?.text||e.name.text})):[];
       imports.push({targets,names,sideEffect:!n.importClause,whole:!n.importClause||!!n.importClause.name||!names.length});
      }
      if(ts.isStringLiteralLike(n)&&!ts.isImportDeclaration(n.parent))refs.push(n.text);
      if(ts.isCallExpression(n)&&((n.expression.kind===ts.SyntaxKind.ImportKeyword)||n.expression.getText(ast)==='require')&&(!n.arguments.length||!ts.isStringLiteralLike(n.arguments[0])))opaque=true;
      if(ts.isCallExpression(n)&&((n.expression.kind===ts.SyntaxKind.ImportKeyword)||n.expression.getText(ast)==='require')&&n.arguments.length&&ts.isStringLiteralLike(n.arguments[0])){
       const value=n.arguments[0].text,targets=discover(p,value);
       executionTargets.push(...targets);
       if(/^(?:\.{1,2}\/|@\/)/.test(value)&&!targets.length&&!runtimeModule(p,value))opaque=true;
      }
      if(ts.isCallExpression(n)&&['eval','Function'].includes(n.expression.getText(ast)))opaque=true;
      if(ts.isPropertyAccessExpression(n)&&['glob','globEager'].includes(n.name.text)&&n.expression.getText(ast)==='import.meta')opaque=true;
      ts.forEachChild(n,visit);
     }
     visit(ast);
    }else if(/\.(?:html|css)$/.test(p)){
     for(const m of text.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']|(?:url\(\s*["']?|@import\s+["'])([^\s"')]+)|["']([^"'\r\n]+\.(?:js|mjs|css|html))["']/g))refs.push(m[1]||m[2]||m[3]);
    }
    const deps=unique(refs.flatMap(v=>discover(p,v)).filter(v=>v!==p));
    for(const target of deps)if(assets.has(target))neededAssets.add(target);
    // A browser/VM fixture without static production references cannot be
    // used to exclude other tests. Retain it as an opaque integration test.
    if(isTest&&(!deps.length&&!imports.some(i=>i.targets.length)||/\b(?:playwright|puppeteer|newContext|vm\.run|runInContext)\b/.test(text)))opaque=true;
    const css=p.endsWith('.css')?cssUnits(text):null;
    metadata.set(p,{p,text,deps,isTest,opaque,ast,imports,executionTargets,functions,shell,css,assertions});
   }
   // Reading source bytes for a contract assertion does not execute its imports.
   // Only real import/require chains from runner entries establish execution.
   // Browser/VM entries remain opaque tests and are retained by the core. An
   // unresolved runtime import on an executed chain still forces full fallback.
   const globalPending=[...globalInputs];
   for(let i=0;i<globalPending.length;i++)for(const target of metadata.get(globalPending[i])?.deps||[])if(!globalInputs.has(target)){globalInputs.add(target);globalPending.push(target);}
   const executed=new Set([...tests,...globalInputs]),pending=[...tests,...globalInputs];
   for(let i=0;i<pending.length;i++)for(const target of metadata.get(pending[i])?.executionTargets||[])if(!executed.has(target)){executed.add(target);pending.push(target);}
   for(const m of metadata.values())if(!m.isTest&&!executed.has(m.p))m.opaque=false;
   for(const p of neededAssets)nodes.push({id:p,path:p,kind:'source',risk:'unknown',opaque:false,digest:digest(ctx.read(p)),deps:[]});
   const styleUnits=[...metadata.values()].filter(m=>m.css).flatMap(m=>m.css.units.map(u=>({...u,id:m.p+'#'+u.id})));
   // The candidate receipt is separately verified review evidence, not a
   // render program. A literal file-reader still gets its dependency and
   // digest; avoid matching selector names mentioned in its evidence prose.
   // If code actually imports/requires the receipt, retain conservative CSS
   // inference rather than assuming it cannot be runtime data.
   const styleDeps=(p,text)=>p==='.qa/test-sync.json'&&!executed.has(p)?[]:styleUnits.filter(u=>u.names.some(n=>text.includes(n))).map(u=>u.id);
   for(const m of metadata.values()){
    const {p,text,isTest,opaque,ast,imports,functions,shell}=m;
    const split=!isTest&&functions.size>0;
    const idFor=(target,name)=>metadata.get(target)?.functions.has(name)?target+'#'+name:target;
    const imported=new Map();
    for(const i of imports)for(const n of i.names)imported.set(n.local,unique([...(imported.get(n.local)||[]),...i.targets.map(t=>idFor(t,n.exported))]));
    const shellId=t=>metadata.get(t)?.css||metadata.get(t)?.functions.size&&!metadata.get(t)?.isTest?t+'#shell':t;
    const importDeps=unique(imports.flatMap(i=>i.targets.flatMap(t=>[
     shellId(t),
     ...(metadata.get(t)?.css&&i.sideEffect?[]:i.whole?[t]:i.names.map(n=>idFor(t,n.exported)))
    ])));
    const references=node=>{const out=new Set();const walk=n=>{if(ts.isIdentifier(n)){if(functions.has(n.text))out.add(p+'#'+n.text);for(const id of imported.get(n.text)||[])out.add(id);}ts.forEachChild(n,walk);};walk(node);return [...out];};
    const deps=unique([...m.deps,...importDeps,...styleDeps(p,text),...(m.assertions?[p+'#expectations']:[]),...(isTest?[...globalInputs]:[])]);
    if(m.assertions)nodes.push({id:p+'#expectations',path:p,kind:'source',risk:'local',opaque:false,digest:digest(JSON.stringify(m.assertions.sites.map(s=>[s.id,s.digest]))),deps:[]});
    if(m.css){
     nodes.push({id:p,path:p,kind:'source',risk:'local',opaque:false,digest:digest('stylesheet '+p),deps:[p+'#shell',...m.css.units.map(u=>p+'#'+u.id)]});
     nodes.push({id:p+'#shell',path:p,kind:'source',risk:'unknown',opaque:false,digest:digest(m.css.shell),deps:m.deps});
     for(const u of m.css.units)nodes.push({id:p+'#'+u.id,path:p,kind:'source',risk:u.risk,opaque:false,digest:u.digest,deps:[]});
     continue;
    }
    if(!split){nodes.push({id:p,path:p,kind:isTest?'test':'source',risk:isTest?'local':risk(p,text),opaque,digest:digest(text),deps});continue;}
    const shellRefs=[];
    for(const st of ast.statements){
     if(ts.isImportDeclaration(st)||[...functions.values()].some(n=>n===st||n.parent===st.declarationList))continue;
     shellRefs.push(...references(st));
    }
    const shells=imports.flatMap(i=>i.targets.map(shellId));
    nodes.push({id:p,path:p,kind:'source',risk:'local',opaque:false,digest:digest('module '+p),deps:[p+'#shell',...[...functions.keys()].map(n=>p+'#'+n)]});
    nodes.push({id:p+'#shell',path:p,kind:'source',risk:risk(p,shell.join('\n')),opaque,digest:digest(shell.join('\n')),deps:unique([...m.deps,...shells,...shellRefs,...styleDeps(p,shell.join('\n'))])});
    for(const [name,node] of functions){
     const body=node.getFullText(ast);
     nodes.push({id:p+'#'+name,path:p,kind:'source',risk:risk(p,body),opaque:false,digest:digest(body),deps:unique([p+'#shell',...references(node),...styleDeps(p,body)]).filter(id=>id!==p+'#'+name)});
    }
   }
   // A file reader consumes every executable slice. The synthetic aggregate
   // itself is not executable and must not become a coverage gap on addition.
   const splitPaths=new Set([...metadata.values()].filter(m=>!m.isTest&&(m.functions.size||m.css)).map(m=>m.p));
   const slices=new Map([...splitPaths].map(p=>[p,nodes.filter(n=>n.path===p&&n.id!==p).map(n=>n.id)]));
   const executable=nodes.filter(n=>!splitPaths.has(n.id)).map(n=>({...n,deps:unique(n.deps.flatMap(id=>slices.get(id)||[id]))}));
   return {complete:true,nodes:executable,tests};
  },
  selectedCommand:(tests,group='unit')=>[...(Array.isArray(runner)?runner:runner[group]),...tests],
  fullCommand:async group=>{if(fallback?.[group])return fallback[group];if(group==='unit')return ['npm','test'];throw Error('full runner not mapped for group '+group);}
 };
}

// QA-SCOPE-01: semantic presentation evidence for shadow comparisons only.
// It describes changed semantics, never grants permission to skip a test.
// Actual routes, ownership, required guards and observed runner coverage still
// come from the existing project adapter. Unknown syntax preserves full scope.
const sensitivePresentation=/(?:^|[\/._-])(?:legal|terms|consent|privacy|contract|payment|pricing|price|booking|auth|access|security|permission|session|storage|migration|vaccin(?:e|ation)|health)(?:[\/._-]|$)/i;
const plainElements=new Set(['article','section','main','aside','header','footer','div','p','span','ul','ol','li','strong','em','b','i','small','blockquote','h1','h2','h3','h4','h5','h6']);
const heading=/^h[1-6]$/;
// A literal inside a runtime branch is not proven presentation-only. Even a
// plain <p> can describe consent, validation or a different render state.
// This is deliberately syntax-based and conservative; no per-project names.
function hasAbruptExit(node,ts){
 if(ts.isFunctionLike(node))return false;
 if(ts.isReturnStatement(node)||ts.isThrowStatement(node)||ts.isBreakStatement(node)||ts.isContinueStatement(node))return true;
 return !!ts.forEachChild(node,child=>hasAbruptExit(child,ts)?true:undefined);
}
function conditionalPresentationAncestor(node,child,ts){
 if(ts.isJsxExpression(node)||ts.isConditionalExpression(node)||ts.isBinaryExpression(node)||
    ts.isIfStatement(node)||ts.isSwitchStatement(node)||ts.isCaseClause(node)||ts.isDefaultClause(node)||
    ts.isForStatement(node)||ts.isForInStatement(node)||ts.isForOfStatement(node)||ts.isWhileStatement(node)||ts.isDoStatement(node)||
    ts.isTryStatement(node)||ts.isCatchClause(node)||ts.isWithStatement(node)||
    ts.isCallExpression(node)||ts.isNewExpression(node)||ts.isTaggedTemplateExpression(node))return true;
 // A return after an early-return/throw guard has no conditional ancestor of
 // its own. Inspect preceding statements in each enclosing block, excluding
 // nested function bodies (whose control flow does not exit this block).
 if(ts.isBlock(node)){
  for(const statement of node.statements){
   if(statement===child)break;
   if(hasAbruptExit(statement,ts))return true;
  }
 }
 return false;
}
function jsxPresentationSlots(file,text,ts){
 const kind=file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.JSX;
 const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,kind);
 if(ast.parseDiagnostics.length)throw Error('unparsed JSX');
 const slots=[];
 function visit(n){
  if(ts.isJsxText(n)){
   const raw=text.slice(n.pos,n.end),m=/^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
   const body=m?.[2];
   if(body&& !/[<>{}&]/.test(body)){
    const tags=[];let safe=true;
    for(let p=n.parent,child=n;p;child=p,p=p.parent){
     if(conditionalPresentationAncestor(p,child,ts)){safe=false;break;}
     if(ts.isJsxElement(p)){
      const open=p.openingElement,tag=open.tagName.getText(ast);
      if(!plainElements.has(tag)){safe=false;break;}
      // Allow only explicit presentation attributes. An unknown attribute may
      // give an apparently plain element a behavioral or accessibility role.
      if(open.attributes.properties.some(a=>!ts.isJsxAttribute(a)||!['className','class','id','style'].includes(a.name.getText(ast)))){safe=false;break;}
      tags.push(tag);
     }else if(ts.isJsxAttribute(p)){safe=false;break;}
    }
    if(safe&&tags.length)slots.push({start:n.pos+m[1].length,end:n.end-m[3].length,value:body,heading:tags.some(t=>heading.test(t))});
   }
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);
 let shell='',cursor=0;
 for(const s of slots){shell+=text.slice(cursor,s.start)+'\0QA_VISIBLE_TEXT\0';cursor=s.end;}
 shell+=text.slice(cursor);
 return {shell,slots};
}
export function classifyPresentationDiff({changes,readBefore,readAfter,parser=loadParser}={}){
 const full=reason=>({classification:'full',families:[],files:[],reason});
 try{
  if(!Array.isArray(changes)||!changes.length||typeof readBefore!=='function'||typeof readAfter!=='function')return full('exact source pair unavailable');
  const files=[],families=new Set();
  for(const c of changes.filter(x=>x.path!=='.qa/test-sync.json')){
   const p=c.path;
   if(c.status!=='M'||typeof p!=='string'||testPath.test(p)||critical.test(p)||sensitivePresentation.test(p)||p.startsWith('.github/')||p.startsWith('scripts/qa-'))return full('structural, sensitive or test change');
   // HTML and runtime diagnostics never turn a FULL veto into a scoped run.
   if(/\.(?:mjs|cjs|js)$/.test(p))return full('runtime JS or interaction dependency; prove consumers before narrowing');
   if(/\.sql$/.test(p))return full('database change; preserve data and security checks');
   if(!/\.(?:jsx|tsx|css|html)$/.test(p))return full('unsupported presentation syntax');
   const a=readBefore(p),b=readAfter(p);
   if(typeof a!=='string'||typeof b!=='string'||a.length>2_000_000||b.length>2_000_000||a===b)return full('unverified or oversized source change');
   if(p.endsWith('.html')){
    // Label only exact text-node edits under a literal tag. This is diagnostic,
    // not proof about template expansion, scripts, heading hierarchy or SEO.
    const literal=source=>{
     const tags=[];
     const shell=source.replace(/<(p|span|h[1-6])>([^<>&{}]+)<\/\1>/gi,(match,tag,text)=>{
      const index=tags.length;
      tags.push({heading:/^h/i.test(tag),text});
      return '<'+tag+'>\0'+index+'</'+tag+'>';
     });
     return {shell,slots:tags};
    };
    if(/[{}\0]|<(?:script|style|template|form|button|a|textarea|svg|title)\b|<!--/i.test(a+b))return full('HTML template, interactive or embedded content');
    const before=literal(a),after=literal(b);
    if(before.shell!==after.shell||before.slots.length!==after.slots.length)return full('HTML structure or attributes changed');
    const edits=before.slots.filter((slot,i)=>slot.text!==after.slots[i].text);
    if(!edits.length)return full('unclassified HTML change');
    return {...full('HTML copy; requires exact consumer proof'),observedFamilies:edits.some(x=>x.heading)?['content','seo-heading']:['content']};
   }
   if(p.endsWith('.css')){
    const x=cssUnits(a),y=cssUnits(b);
    if(x.shell!==y.shell||x.units.length!==y.units.length)return full('CSS structure or selector changed');
    const changed=[];
    for(let i=0;i<x.units.length;i++){
     const old=x.units[i],next=y.units[i];
     if(old.id!==next.id||old.risk!==next.risk)return full('CSS ownership changed');
     if(old.digest!==next.digest){if(next.risk!=='local')return full('global or ambiguous CSS literal');changed.push(next.id);}
    }
    if(!changed.length)return full('unexplained CSS change');
    families.add('visual');files.push({path:p,kind:'local-css-literal',changedSlots:changed.length});
   }else{
    const ts=parser(),x=jsxPresentationSlots(p,a,ts),y=jsxPresentationSlots(p,b,ts);
    if(x.shell!==y.shell||x.slots.length!==y.slots.length)return full('JSX structure, non-display data or interactive text changed');
    const slots=x.slots.map((v,i)=>[v,y.slots[i]]).filter(([v,w])=>v.value!==w.value);
    if(!slots.length||slots.some(([v,w])=>v.heading!==w.heading))return full('unexplained JSX change');
    const seo=slots.some(([v])=>v.heading);
    families.add('visual');families.add('content');if(seo)families.add('seo-heading');
    files.push({path:p,kind:seo?'heading-copy':'display-copy',changedSlots:slots.length});
   }
  }
  if(!files.length)return full('no product change');
  return {classification:'presentation-candidate',families:[...families].sort(),files,reason:'exact presentation literals only; shadow evidence, not execution acceptance'};
 }catch(e){return full('presentation proof unavailable: '+e.message);}
}
