const {execFileSync}=require('node:child_process');
// QA-SCOPE-01. Narrow only two known CSS modules, and only existing presentation
// declaration values. Everything else (including app.js behavior, SQL, shared
// CSS, added rules, test/CI changes and absent diff) deliberately runs full CI.
const modules=Object.freeze({
 'customer-guide-v358.css':'guide',
 'customer-polls-pilot-v432.css':'poll'
});
const metadata=new Set(['app.js','index.html','sw.js','version.json']);
const literal=String.raw`(?:#[0-9a-fA-F]{3,8}|-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|%|vh|vw)?)(?:[ \t]+-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|%|vh|vw)?){0,3}`;
const property=String.raw`(?:padding(?:-(?:top|right|bottom|left|inline|block))?|margin(?:-(?:top|right|bottom|left|inline|block))?|gap|column-gap|row-gap|font-size|line-height|border-radius|border-width|color|background-color|border-color|background)`;
// Preserve comments, strings, selectors, property names, !important and all
// other declarations byte for byte. No new selector, URL, var(), opacity,
// display, positioning, custom property, or event-related changes are allowed.
const token=new RegExp(String.raw`\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|([;{]\s*${property}\s*:\s*)(${literal})(?=\s*(?:!important\s*)?[;}])`,'g');
function normalizeCss(source){
 if(typeof source!=='string')return null;
 return source.replace(token,(match,prefix,value)=>prefix===undefined?match:prefix+'<PRESENTATION-LITERAL>');
}
function cssOnly(before,after){
 return typeof before==='string'&&typeof after==='string'&&before!==after&&normalizeCss(before)===normalizeCss(after);
}
function releaseVersion(source){
 const data=JSON.parse(source);
 if(!/^v[1-9][0-9]*$/.test(data.build)||!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(data.version))throw Error('invalid release metadata');
 return data;
}
function exactOnce(source,needle,replacement){
 if(typeof source!=='string'||source.split(needle).length!==2)throw Error('missing or ambiguous release stamp');
 return source.replace(needle,replacement);
}
function normalizeRelease(file,source,v){
 if(typeof source!=='string')throw Error('missing source');
 if(file==='app.js'){
  source=exactOnce(source,"const APP_BUILD='"+v.build+"';","const APP_BUILD='<BUILD>';");
  return exactOnce(source,"const APP_VERSION='"+v.version+"';","const APP_VERSION='<VERSION>';");
 }
 if(file==='version.json'){
  if(JSON.parse(source).build!==v.build||JSON.parse(source).version!==v.version)throw Error('metadata mismatch');
  source=exactOnce(source,JSON.stringify(v.build),'"<BUILD>"');
  return exactOnce(source,JSON.stringify(v.version),'"<VERSION>"');
 }
 if(file==='sw.js')source=exactOnce(source,"const CACHE='chvostikovo-portal-shell-"+v.build+"';","const CACHE='chvostikovo-portal-shell-<BUILD>';");
 let count=0;
 source=source.replace(/[?&]v=(v[0-9]+)(?=['"&\s<>])/g,(m,build)=>{
  if(build!==v.build)throw Error('inconsistent release asset stamp');
  count++;return m.replace(build,'<BUILD>');
 });
 if(count<5)throw Error('missing release asset stamps');
 return source;
}
function selectScope(changes,read){
 try{
  if(!Array.isArray(changes)||!changes.length||changes.some(c=>c.status!=='M'))return 'full';
  const files=changes.map(c=>c.file);
  if(new Set(files).size!==files.length)return 'full';
  const changedModules=files.filter(f=>Object.hasOwn(modules,f));
  if(changedModules.length!==1||files.some(f=>!metadata.has(f)&&!Object.hasOwn(modules,f)))return 'full';
  const module=changedModules[0];
  if(!cssOnly(read(module,'base'),read(module,'head')))return 'full';
  if(files.some(f=>metadata.has(f))){
   const old=releaseVersion(read('version.json','base')),next=releaseVersion(read('version.json','head'));
   for(const file of files.filter(f=>metadata.has(f))){
    if(normalizeRelease(file,read(file,'base'),old)!==normalizeRelease(file,read(file,'head'),next))return 'full';
   }
  }
  return modules[module];
 }catch{return 'full';}
}
function scopeFromGit(base,head,git=execFileSync){
 if(![base,head].every(s=>/^[a-f0-9]{40}$/.test(s||''))||base===head)return 'full';
 try{
  for(const sha of [base,head])git('git',['cat-file','-e',sha+'^{commit}'],{stdio:'ignore'});
  const raw=git('git',['diff','--name-status','-z','--no-renames',base,head],{encoding:'utf8',maxBuffer:4*1024*1024});
  const fields=raw.split('\0');if(fields.pop()!==''||fields.length%2)return 'full';
  const changes=[];for(let i=0;i<fields.length;i+=2)changes.push({status:fields[i],file:fields[i+1]});
  return selectScope(changes,(file,side)=>git('git',['show',(side==='base'?base:head)+':'+file],{encoding:'utf8',maxBuffer:8*1024*1024}));
 }catch{return 'full';}
}
module.exports={cssOnly,selectScope,scopeFromGit,normalizeRelease};
if(require.main===module){
 const [base,head]=process.argv.slice(2);
 const scope=scopeFromGit(base,head);
 // GITHUB_OUTPUT receives one stable, validated enum. Unknown input is full.
 console.log('scope='+scope);
 console.error('QA-SCOPE-01 base='+String(base||'missing')+' head='+String(head||'missing')+' scope='+scope);
}
