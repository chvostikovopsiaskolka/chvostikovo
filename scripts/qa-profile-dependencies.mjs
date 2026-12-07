// Build a bounded CI cache artifact from successful original fixture runs.
// This stores hashes/dependencies, never secrets, application data or a wiki.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
import {basis,inlineStyleBasis,styleBasis,cssInputs,producer,commands,hash,normalize,dependencyRuntime,dependencyInventory,idFor,key,decodeId} from './qa-customer-dependencies.mjs';
import {cssReadsAreTransport} from './qa-css-transport.mjs';
const unique=a=>[...new Set(a)].sort(),envKey=e=>JSON.stringify(Object.entries(e||{}).sort());
export function profileKey(ctx,group){return hash(JSON.stringify([group,dependencyRuntime(group),producer(ctx),basis(ctx),cssInputs(ctx)]));}
export function mergeSelectedEntry(command,previous,current,selected){
 if(!current.verified||selected.includes(idFor(command,null))||!previous?.cases?.length)return current;
 return {...current,cssReads:unique([...(previous.cssReads||[]),...current.cssReads]),sourceReads:previous.sourceReads===undefined?undefined:unique([...previous.sourceReads,...(current.sourceReads||[])]),inlineSourceReads:previous.inlineSourceReads===undefined?undefined:unique([...previous.inlineSourceReads,...(current.inlineSourceReads||[])]),cases:previous.cases.map(sample=>selected.includes(idFor(command,sample.name))?current.cases.find(next=>next.name===sample.name)||{...sample,opaque:true}:sample)};
}
export function assemble(ctx,group,{io,dom,native=[],previous,plan}){
 const selected=plan?.mode==='scoped'?new Set(plan.tests):null;
 if(selected){
  if(!previous||plan.base!==ctx.base||plan.head!==ctx.ref||plan.group!==group)throw Error('Exact partial refresh candidate required');
  const before=dependencyInventory(ctx,group,previous,dependencyRuntime(group));
  if(!selected.size||[...selected].some(id=>!before.some(r=>r.id===id)))throw Error('Partial refresh inventory differs');
 }
 const entries=[];
 for(const c of commands(ctx,group)){
  const old=previous?.groups?.[group]?.find(e=>key(e)===key(c));
  const chosen=selected?[...selected].filter(id=>key(decodeId(id))===key(c)):null;
  if(selected&&!chosen.length){if(!old)throw Error('Missing unaffected observation');entries.push(old);continue;}
  const matches=r=>r.file===c.file&&envKey(r.env)===envKey(c.env),reads=io.filter(r=>matches(r)&&r.digest===hash(normalize(ctx.read(c.file))));
  if(!reads.length||reads.some(r=>r.status!==0)){entries.push({...c,verified:false});continue;}
  const cssReads=unique(reads.flatMap(r=>r.cssReads||[])),observed=dom.filter(matches),registered=native.filter(matches),source=ctx.read(c.file),browser=group==='browser'||/playwright|puppeteer/.test(source);
  const transport=browser&&cssReads.length&&cssReadsAreTransport(ctx,c.file);
  const unknown=reads.some(r=>r.limitations?.length)||/resources\s*:\s*['"]usable['"]|\b(?:spawnSync|execFileSync|new Worker)\b/.test(source);
  let cases;
  if(browser){
   const names=registered.length?unique(registered.flatMap(r=>r.names)):observed.some(r=>r.name!==path.posix.basename(c.file))?unique(observed.map(r=>r.name)):[null];
   cases=names.map(name=>{const samples=name===null?observed:observed.filter(r=>r.name===name);return {name,tokens:unique(samples.flatMap(r=>r.tokens||[])),opaque:unknown||!samples.length||samples.some(r=>r.version!==2||r.limitations?.length||r.rawRules?.length||r.rawTexts?.length)};});
  }else cases=[{name:null,tokens:[],opaque:unknown}];
  const current={...c,verified:true,cssReads:transport?[]:cssReads,sourceReads:transport?[]:unique(reads.flatMap(r=>r.sourceReads||[])),inlineSourceReads:reads.every(r=>Array.isArray(r.inlineSourceReads))?unique(reads.flatMap(r=>r.inlineSourceReads)):undefined,cases};
  entries.push(selected?mergeSelectedEntry(c,old,current,chosen):current);
 }
 return {version:2,runtime:dependencyRuntime(group),producer:producer(ctx),basis:basis(ctx),inlineStyleBasis:inlineStyleBasis(ctx),cssInputs:cssInputs(ctx),styleBasis:styleBasis(ctx),groups:{[group]:entries}};
}
function records(directory){return fs.existsSync(directory)?fs.readdirSync(directory).filter(p=>p.endsWith('.json')).map(p=>JSON.parse(fs.readFileSync(path.join(directory,p)))):[];}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 const [action,group,output]=process.argv.slice(2),paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean),ctx={ref:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),base:process.env.BASE_SHA,listPaths:()=>paths,read:p=>fs.readFileSync(p,'utf8'),bytes:p=>fs.readFileSync(p)};
 if(action==='--key')console.log(profileKey(ctx,group));
 else if(action==='--assemble'){
  if(!process.env.QA_PROFILE_DIR||!output)throw Error('Explicit profile directory/output required');
  if(execFileSync('git',['diff','--name-only','HEAD','--'],{encoding:'utf8'}).trim())throw Error('Tracked inputs changed during profiling');
  if(process.env.QA_PROFILE_EXPECTED_KEY&&profileKey(ctx,group)!==process.env.QA_PROFILE_EXPECTED_KEY)throw Error('Inputs changed during dependency profiling');
  const dom=records(path.join(process.env.QA_PROFILE_DIR,'dom')),plan=process.env.QA_PLAN_FILE&&fs.existsSync(process.env.QA_PLAN_FILE)?JSON.parse(fs.readFileSync(process.env.QA_PLAN_FILE)):null,previous=plan?.mode==='scoped'?JSON.parse(fs.readFileSync(process.env.QA_DEPENDENCY_EVIDENCE)):null;
  const evidence=assemble(ctx,group,{io:records(path.join(process.env.QA_PROFILE_DIR,'io')),dom:dom.filter(r=>r.type!=='native-inventory'),native:dom.filter(r=>r.type==='native-inventory'),plan,previous});
  const artifactKey=process.env.QA_PROFILE_EXPECTED_KEY;
  if(/^[a-f0-9]{64}$/.test(artifactKey||'')&&/^[1-9][0-9]*$/.test(process.env.QA_OBSERVATION_PR||'')){
   evidence.artifactKey=artifactKey;
   evidence.pullRequest=Number(process.env.QA_OBSERVATION_PR);
   evidence.testedTree=execFileSync('git',['rev-parse',ctx.ref+'^{tree}'],{encoding:'utf8'}).trim();
  }
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(evidence)+'\n');if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'ready=true\n');console.log(JSON.stringify({group,commands:evidence.groups[group].length,verified:evidence.groups[group].filter(e=>e.verified).length}));
 }else throw Error('Use --key GROUP or --assemble GROUP OUTPUT');
}
