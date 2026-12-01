// Content integrity, not an attestation that project shadow acceptance passed.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const manifest=JSON.parse(fs.readFileSync('.qa/baseline.json','utf8'));
if(manifest.version!==2||manifest.source!=='chvostikovopsiaskolka/Bellaris-workspace'||!Object.keys(manifest.files||{}).length)throw Error('unknown QA distribution');
for(const [name,expected] of Object.entries(manifest.files)){
 if(!/^qa-[\w.-]+\.[cm]js$/.test(name))throw Error('invalid QA baseline path');
 const actual=createHash('sha256').update(fs.readFileSync('scripts/'+name,'utf8').replace(/\r\n/g,'\n')).digest('hex');
 if(actual!==expected)throw Error('QA distribution drift: '+name+'; update from canonical version and revalidate');
}
console.log('QA distribution hashes verified; project acceptance remains separate');
