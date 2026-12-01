// Execute only an exact command already present in the current workflow.
import fs from 'node:fs';import path from 'node:path';import {execFileSync,spawnSync} from 'node:child_process';
import {commands,key,decodeId,prerequisites} from './qa-customer-dependencies.mjs';
const args=process.argv.slice(2),group=args[0]?.startsWith('--group=')?args.shift().slice(8):process.env.QA_RUN_GROUP;
const paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean),ctx={listPaths:()=>paths,read:p=>fs.readFileSync(p,'utf8')},actual=new Set(['unit','browser'].flatMap(g=>commands(ctx,g)).map(key)),rows=args.map(decodeId);
if(!rows.length)throw Error('Empty fixture selection');
if(!['unit','browser'].includes(group))throw Error('Exact execution group required');
for(let command of prerequisites(ctx,rows,group)){
 if(command[0]==='node')command=[process.execPath,...command.slice(1)];
 if(command[0]==='npm'&&process.platform==='win32')command=[process.execPath,path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),...command.slice(1)];
 const run=spawnSync(command[0],command.slice(1),{stdio:'inherit',shell:false});if(run.error)throw run.error;if(run.status!==0)process.exit(run.status||1);
}
const groups=new Map();for(const row of rows){if(!actual.has(key(row)))throw Error('Command not in the actual workflow');const k=key(row);if(!groups.has(k))groups.set(k,{...row,names:new Set()});groups.get(k).names.add(row.name);}
for(const row of groups.values()){
 const names=row.names.has(null)?null:[...row.names].sort(),literals=names?.map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')),args=names===null?row.args:['--test','--test-reporter=tap','--test-name-pattern=^(?:'+literals.join('|')+')$',row.file],r=spawnSync(process.execPath,args,{env:{...process.env,...row.env},encoding:'utf8',maxBuffer:16*1024*1024,shell:false});
 process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');if(r.error)throw r.error;if(r.status!==0)process.exit(r.status||1);
 if(names!==null&&(!/^# pass [1-9][0-9]*$/m.test(r.stdout||'')||literals.some(literal=>!new RegExp('^ok [0-9]+ - '+literal+'$','m').test(r.stdout||''))))throw Error('Native case pattern executed no matching passing test');
}
