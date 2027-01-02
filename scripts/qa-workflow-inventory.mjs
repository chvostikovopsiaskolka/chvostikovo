// Discover explicit existing Node fixtures from a verified workflow snapshot.
// This is a read-only inventory, never a shell/YAML execution engine.
export function workflowInventory(ctx,file,job){
 const paths=new Set(ctx.listPaths()),found=new Set();let current;
 for(const line of ctx.read(file).split(/\r?\n/)){
  const heading=/^  ([A-Za-z][\w-]*):\s*$/.exec(line);if(heading)current=heading[1];
  if(current!==job)continue;
  for(const m of line.matchAll(/\bnode\s+(?:--test\s+)?(?:\.\/)?((?:tests|scripts)\/[A-Za-z0-9_.*/-]+\.(?:cjs|mjs|js|ts|tsx))\b/g)){
   if(m[1].startsWith('scripts/qa-'))continue;
   if(m[1].includes('*')){
    const [a,b]=m[1].split('*');if(b===undefined||m[1].split('*').length!==2)throw Error('unsupported runner glob');
    for(const p of paths)if(p.startsWith(a)&&p.endsWith(b)&&!p.slice(a.length,p.length-b.length).includes('/'))found.add(p);
   }else if(paths.has(m[1]))found.add(m[1]);else throw Error('missing workflow fixture: '+m[1]);
  }
 }
 if(!found.size)throw Error('no verified workflow inventory '+file+'#'+job);
 return [...found].sort();
}

/*
 * Browser setup compatibility preflight (QA-SCOPE-01). No execution, installs
 * or test selection here. Recognizes literal Ubuntu/Playwright job declarations
 * only; unsupported syntax is not evidence that a browser does not run.
 * Supported Ubuntu versions below are the exact reviewed Playwright releases,
 * not a prediction for every newer/older version. Keep native launch probes.
 * Sources: playwright v1.56.1 hostPlatform.ts, v1.62.1 installed coreBundle.js;
 * GitHub runner-images Ubuntu-latest migration to 26.04, Nov 2026.
 */
const reviewedUbuntu=new Map([
 ['1.56.1',new Set(['20.04','22.04','24.04'])],
 ['1.62.1',new Set(['22.04','24.04','26.04'])],
]);
const browserInstall=/^\s*(?:-\s*run:\s*)?(?:npm|pnpm|yarn)\s+(?:install|add|i)\b[^\n]*?(?:\bplaywright\b|@playwright\/test\b)/;
const browserLine=/(?:\bplaywright|@playwright\/test)@|(?:\.bin\/playwright|\bplaywright\s+install\b|\bPLAYWRIGHT_[A-Z_]+\b|\bqa-customer-browser-setup\.cjs\b)/;
const supportedVersion=/^\d+\.\d+\.\d+$/;
function workflowJobBodies(text){
 if(typeof text!=='string')throw Error('missing workflow source');
 const jobs=new Map();let inJobs=false,current=null;
 for(const raw of text.split(/\r?\n/)){
  if(/^jobs:\s*(?:#.*)?$/.test(raw)){if(inJobs||jobs.size)throw Error('duplicate jobs key');inJobs=true;continue;}
  if(!inJobs)continue;
  if(/^\S/.test(raw)&&!raw.startsWith('#')){inJobs=false;current=null;continue;}
  const heading=/^  ([A-Za-z][\w-]*):\s*(?:#.*)?$/.exec(raw);
  if(heading){current=heading[1];if(jobs.has(current))throw Error('duplicate job');jobs.set(current,[]);continue;}
  if(/^  \S/.test(raw)&&!raw.trimStart().startsWith('#'))throw Error('unsupported job declaration');
  if(current&&!raw.trimStart().startsWith('#'))jobs.get(current).push(raw);
 }
 if(!jobs.size)throw Error('missing literal job inventory');
 return jobs;
}
/** Resolve declarations, then prove the actual host independently before setup. */
export function assessWorkflowBrowserRuntime(text,{actualHost,job:onlyJob,platformOverride=false}={}){
 const fail=reason=>({mode:'unverified',jobs:[],reason,requiresCurrentFullCoverage:true});
 try{
  const jobs=workflowJobBodies(text);
  if(onlyJob&&!jobs.has(onlyJob))return fail('missing selected workflow job');
  const results=[];
  for(const [job,body] of jobs){
   if(onlyJob&&job!==onlyJob)continue;
   const content=body.join('\n');
   const installs=body.filter(line=>browserInstall.test(line));
   if(!browserLine.test(content)&&!installs.length)continue;
   const runner=body.filter(l=>/^    runs-on:/.test(l));
   const literal=runner.length===1?/^    runs-on:\s*['"]?(ubuntu-(?:\d+\.\d+|latest)(?:-arm)?)['"]?\s*(?:#.*)?$/.exec(runner[0])?.[1]:null;
   const declarations=installs.flatMap(line=>[...line.matchAll(/(?:\bplaywright|@playwright\/test)@([^\s'"]+)/g)].map(m=>m[1]));
   const unpinnedInstall=installs.some(line=>!/(?:\bplaywright|@playwright\/test)@[^\s]+/.test(line)||/(?:\s|^)(?:playwright|@playwright\/test)(?:\s|$)/.test(line));
   const versions=[...new Set(declarations)],version=!unpinnedInstall&&versions.length===1&&supportedVersion.test(versions[0])?versions[0]:null;
   const add=(status,reason)=>results.push({job,runner:literal,version,status,reason});
   if(!literal||!version||!reviewedUbuntu.has(version)){add('unverified','unknown runner or exact reviewed Playwright pin');continue;}
   if(platformOverride||/\bPLAYWRIGHT_HOST_PLATFORM_OVERRIDE\b/.test(content)){add('unverified','host override cannot establish real compatibility');continue;}
   const allowed=reviewedUbuntu.get(version);
   const floating=literal==='ubuntu-latest';
   const selected=floating?null:/^ubuntu-(\d+\.\d+)(?:-arm)?$/.exec(literal)?.[1];
   const expectedArch=literal.endsWith('-arm')?'arm64':'x64';
   if(selected&&!allowed.has(selected)){add('incompatible','pinned browser release does not support declared Ubuntu');continue;}
   if(actualHost){
    if(actualHost.id!=='ubuntu'||!['x64','arm64'].includes(actualHost.arch)||!/^\d+\.\d+$/.test(actualHost.version)){add('unverified','unknown actual host');continue;}
    if(selected&&(actualHost.version!==selected||actualHost.arch!==expectedArch)){add('incompatible','actual runner differs from declared pinned host');continue;}
    if(!allowed.has(actualHost.version)){add('incompatible','pinned browser release does not support actual Ubuntu');continue;}
   }
   if(floating){add('pin-required','floating Ubuntu alias is not a reproducible browser contract');continue;}
   if(!actualHost){add('host-check-required','check actual distro and architecture before browser install');continue;}
   add('compatible','exact supported declarations and host; browser launch probes still required');
  }
  if(onlyJob&&!results.length)return fail('selected job has no recognized browser runtime declaration');
  return {mode:!results.length?'not-applicable':results.some(x=>['unverified','incompatible','pin-required'].includes(x.status))?'review-required':results.some(x=>x.status==='host-check-required')?'host-check-required':'compatible',jobs:results,requiresCurrentFullCoverage:true};
 }catch(e){return fail(e.message);}
}

export function parseUbuntuOsRelease(text,arch){
 if(typeof text!=='string')return null;
 const fields=new Map();
 for(const line of text.split(/\r?\n/)){
  const m=/^(ID|VERSION_ID)=(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^\s"']+))$/.exec(line);
  if(!m){if(/^(ID|VERSION_ID)=/.test(line))return null;continue;}
  if(fields.has(m[1]))return null;
  fields.set(m[1],m[2]??m[3]??m[4]);
 }
 return fields.size===2?{id:fields.get('ID'),version:fields.get('VERSION_ID'),arch}:null;
}

export function verifyPinnedPlaywrightPackages(modules,version){
 if(typeof modules!=='string'||!modules||!supportedVersion.test(version))throw Error('missing verified runtime path or exact pin');
 const installed=['playwright','playwright-core'].map(p=>JSON.parse(readFileSync(join(modules,p,'package.json'),'utf8')).version);
 if(installed.some(v=>v!==version))throw Error('installed Playwright package/core differs from declared exact pin');
 return true;
}

// Existing workflow helper can run this small guard before the pinned package
// and browser downloads. A refusal stops setup rather than skipping coverage.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [mode,file,job,modules]=process.argv.slice(2);
 if(!['--verify-browser-host','--verify-browser-install'].includes(mode)||!file||!job||process.argv.length!==(mode==='--verify-browser-host'?5:6)||mode==='--verify-browser-install'&&!modules){
  console.error('Usage: node scripts/qa-workflow-inventory.mjs --verify-browser-host WORKFLOW JOB, or --verify-browser-install WORKFLOW JOB NODE_MODULES');
  process.exitCode=2;
 }else{
  let result;
  try{
   const host=process.platform==='linux'?parseUbuntuOsRelease(readFileSync('/etc/os-release','utf8'),process.arch):null;
   if(!host)throw Error('actual Ubuntu host not verified');
   result=assessWorkflowBrowserRuntime(readFileSync(file,'utf8'),{job,actualHost:host,platformOverride:!!process.env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE});
   if(mode==='--verify-browser-install'&&result.mode==='compatible'){
    verifyPinnedPlaywrightPackages(modules,result.jobs[0].version);
   }
  }catch(error){result={mode:'unverified',jobs:[],reason:error.message,requiresCurrentFullCoverage:true};}
  console.log(JSON.stringify(result));
  if(result.mode!=='compatible'||result.jobs.length!==1||result.jobs[0].status!=='compatible')process.exitCode=2;
 }
}
