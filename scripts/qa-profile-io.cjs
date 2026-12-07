// Observational I/O journal. No source or fixture paths are rewritten.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{syncBuiltinESMExports}=require('node:module'),{threadId}=require('node:worker_threads');
if(!process.env.QA_PROFILE_DIR)return;
const read=fs.readFileSync,write=fs.writeFileSync,mkdir=fs.mkdirSync,reads=new Set(),sourceReads=new Set(),inlineSourceReads=new Set(),limitations=new Set();
function record(p){if(p instanceof URL){try{p=require('node:url').fileURLToPath(p);}catch{return;}}if(typeof p!=='string')return;const full=path.resolve(p);if(full.startsWith(process.cwd()+path.sep)){const relative=path.relative(process.cwd(),full).replaceAll(path.sep,'/');if(/\.css$/i.test(full))reads.add(relative);if(/^[\w-]+\.js$/.test(relative))inlineSourceReads.add(relative);if(['app.js','index.html','sw.js','version.json'].includes(relative))sourceReads.add(relative);}}
fs.readFileSync=function(...args){record(args[0]);return read.apply(this,args);};
const asyncRead=fs.readFile;fs.readFile=function(...args){record(args[0]);return asyncRead.apply(this,args);};
const promiseRead=fs.promises.readFile;fs.promises.readFile=function(...args){record(args[0]);return promiseRead.apply(this,args);};
// Streaming input is uncommon in these fixtures and cannot establish absence.
const stream=fs.createReadStream;fs.createReadStream=function(...args){record(args[0]);limitations.add('stream input');return stream.apply(this,args);};syncBuiltinESMExports();
process.on('exit',status=>{
 const file=path.relative(process.cwd(),process.argv[1]||'').replaceAll(path.sep,'/');if(!file.startsWith('tests/'))return;let digest;try{digest=createHash('sha256').update(read(process.argv[1],'utf8').replace(/\r\n/g,'\n')).digest('hex');}catch{limitations.add('fixture digest missing');}
 const directory=path.join(process.env.QA_PROFILE_DIR,'io');mkdir(directory,{recursive:true});write(path.join(directory,`${process.pid}-${threadId}.json`),JSON.stringify({file,digest,status,threadId,env:Object.fromEntries(['V3_ENGINE','V3_LOW_CONTEXT','ADMIN_SOURCE'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]])),cssReads:[...reads].sort(),sourceReads:[...sourceReads].sort(),inlineSourceReads:[...inlineSourceReads].sort(),limitations:[...limitations].sort()}));
});
