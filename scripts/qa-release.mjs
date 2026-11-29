// Provider evidence in, completion decision out. This never deploys or polls.
import {readFileSync} from 'node:fs';
import {assessReleaseCompletion} from './qa-impact-core.mjs';
const result=assessReleaseCompletion(JSON.parse(readFileSync(process.argv[2]||0,'utf8')));
console.log(JSON.stringify(result));
process.exitCode=result.complete?0:result.status==='pending'?2:1;
