// Sequential existing fixtures in isolated processes. Engines stay mandatory.
import {spawnSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const args=process.argv.slice(2),env={...process.env};
const engine=args.find(a=>a.startsWith('--engine='))?.slice(9);
if(engine&&!/^[A-Z][A-Z0-9_]*$/.test(engine))throw Error('invalid engine variable');
for(const a of args.filter(a=>a.startsWith('--env='))){const m=/^--env=([A-Z][A-Z0-9_]*)=([^\r\n\0]+)$/.exec(a);if(!m)throw Error('invalid fixture environment');env[m[1]]=m[2];}
let files=args.filter(a=>!a.startsWith('--'));
for(const a of args.filter(a=>a.startsWith('--glob='))){
 const glob=a.slice(7),dir=path.dirname(glob),name=path.basename(glob);
 if(!name.includes('*')||name.split('*').length!==2)throw Error('only one-level runner globs supported');
 const [prefix,suffix]=name.split('*');files.push(...fs.readdirSync(dir).filter(n=>n.startsWith(prefix)&&n.endsWith(suffix)).map(n=>path.join(dir,n)));
}
files=[...new Set(files)].sort();if(!files.length)throw Error('empty fixture inventory');
for(const file of files)for(const selected of engine?['chromium','webkit']:[null]){
 if(selected)env[engine]=selected;
 const result=spawnSync(process.execPath,[file],{stdio:'inherit',env,shell:false});
 if(result.error)throw result.error;if(result.status!==0)process.exit(result.status||1);
}
