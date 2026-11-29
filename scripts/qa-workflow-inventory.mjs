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
