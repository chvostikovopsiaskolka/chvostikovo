// Run the same review-only SQL contract on CI's pinned isolated PostgreSQL/PGlite runtime.
// Native PostgreSQL 17 independent-session CAS is separately validated; never connect to Supabase here.
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url),{PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const source=fs.readFileSync('tests/prevention-v2-contract.sql','utf8');
const parts=[];let sql='';
for(const line of source.split(/\r?\n/)){
 if(line.startsWith('\\set '))continue;
 if(line.startsWith('\\i ')){
   if(sql.trim())parts.push(sql);sql='';
   const file=line.slice(3).trim();
   if(!['tests/prevention-v2-fixture.sql','supabase/changes/passport-prevention-v2-CANDIDATE.sql','supabase/changes/passport-prevention-v2-disable-CANDIDATE.sql'].includes(file))throw Error('Unexpected SQL fixture');
   parts.push(fs.readFileSync(file,'utf8'));continue;
 }
 sql+=line+'\n';
}
if(sql.trim())parts.push(sql);
try{for(const sql of parts)await db.exec(sql);console.log('PASS isolated prevention v2 SQL contract: gates, ownership, private photo, legacy, exact-day schedule, idempotency, CAS, expiry, revocation and rollback');}
finally{await db.close();}
await import('./customer-passport-scope-v623-db.mjs');
