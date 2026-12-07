const {execFileSync}=require('node:child_process');
// Strict release-stamp normalization is shared with dependency evidence.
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

// One selector: exact Git evidence goes through the shared QA planner.
async function scopeFromGit(base,head,group='unit',options={}){
 const {planFromGit}=await import('../scripts/qa-impact-ci.mjs');
 const shadowAdapter=options.shadow?{loadAdapter:async()=>(await import('../scripts/qa-project-adapter.mjs')).inlineShadowAdapter}:{};
 const plan=await planFromGit(base,head,{...shadowAdapter,...options,group});
 if(plan.mode==='scoped')try{
  const {decodeId,prerequisites,dependencyRuntime}=await import('../scripts/qa-customer-dependencies.mjs');
  const run=args=>(options.git||execFileSync)('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
  const ctx={listPaths:()=>run(['ls-tree','-r','--name-only','-z',head]).split('\0').filter(Boolean),read:p=>run(['show',head+':'+p])};
  prerequisites(ctx,plan.tests.map(decodeId),group);return {...plan,runtime:dependencyRuntime(group)};
 }catch(e){return {mode:'full',tests:[],reasons:['Original prerequisites not proven: '+e.message]};}
 return plan;
}
module.exports={normalizeRelease,releaseVersion,scopeFromGit};
if(require.main===module)(async()=>{
 const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),[action,b,c]=process.argv.slice(2),groups=new Set(['unit','browser']);
 const git=args=>execFileSync('git',args,{encoding:'utf8',stdio:['pipe','pipe','pipe'],maxBuffer:32*1024*1024});
 if(action==='--key'){
  if(!groups.has(b)||!/^[a-f0-9]{40}$/.test(c||''))throw Error('Exact group and commit required');
  const {profileKey}=await import('../scripts/qa-profile-dependencies.mjs'),ctx={ref:c,listPaths:()=>git(['ls-tree','-r','--name-only','-z',c]).split('\0').filter(Boolean),read:p=>git(['show',c+':'+p])};
  console.log(profileKey(ctx,b));return;
 }
 if(action==='--run'){
  if(!groups.has(b)||!c)throw Error('Exact group and plan required');const plan=JSON.parse(fs.readFileSync(c,'utf8'));
  if(plan.group!==b||plan.mode!=='scoped'||git(['rev-parse','HEAD']).trim()!==plan.head||git(['diff','--name-only',plan.head,'--']).trim())throw Error('Stale or changed execution candidate');
  const {dependencyRuntime}=await import('../scripts/qa-customer-dependencies.mjs');if(JSON.stringify(plan.runtime)!==JSON.stringify(dependencyRuntime(b)))throw Error('Execution runtime changed after selection');
  const run=spawnSync(process.execPath,['scripts/qa-customer-run.mjs',...plan.tests],{stdio:'inherit',shell:false,env:{...process.env,QA_RUN_GROUP:b}});if(run.error)throw run.error;process.exitCode=run.status===0?0:run.status||1;return;
 }
 const base=action,head=b,group=c||'unit';if(!groups.has(group))throw Error('Unknown group');
 const plan={base,head,group,...await scopeFromGit(base,head,group)};
 // Shadow the stricter inline-paint classifier beside the original full
 // suite. Never persist its plan or pass it to --run. Future activation
 // requires matching real Chromium/WebKit coverage and timing evidence.
 if(plan.mode==='full'&&plan.reasons?.some(reason=>reason.includes('Dependency evidence [candidate]: stale source/test inputs')))try{
  const shadow=await scopeFromGit(base,head,group,{shadow:true});
  console.error('QA-SCOPE-01-SHADOW '+JSON.stringify({base,head,group,mode:shadow.mode,selected:shadow.mode==='scoped'?shadow.tests.length:null,reasons:shadow.reasons.filter(reason=>!reason.startsWith('tests/')).slice(0,5).map(reason=>reason.split('; tests/')[0].slice(0,240))}));
 }catch{
  console.error('QA-SCOPE-01-SHADOW optional classification unavailable; continuing full original suite');
 }
 if(process.env.QA_PLAN_FILE){fs.mkdirSync(path.dirname(process.env.QA_PLAN_FILE),{recursive:true});fs.writeFileSync(process.env.QA_PLAN_FILE,JSON.stringify(plan)+'\n');}
 console.log('scope='+plan.mode);console.error('QA-SCOPE-01 '+JSON.stringify({base,head,group,mode:plan.mode,tests:plan.tests,reasons:plan.reasons}));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
