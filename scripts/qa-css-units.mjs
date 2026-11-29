// Conservative literal-only CSS slices. Selectors, media conditions and all
// other bytes remain in the shell; structural edits therefore stay broad.
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const literal=String.raw`(?:#[0-9a-fA-F]{3,8}|-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|%|vh|vw)?)(?:[ \t]+-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|%|vh|vw)?){0,3}`;
const property=String.raw`(?:padding(?:-(?:top|right|bottom|left|inline|block))?|margin(?:-(?:top|right|bottom|left|inline|block))?|gap|column-gap|row-gap|font-size|line-height|border-radius|border-width|color|background-color|border-color|background|width|max-width|min-width|height|min-height|max-height)`;
const token=new RegExp(String.raw`\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|([;{]\s*${property}\s*:\s*)(${literal})(?=\s*(?:!important\s*)?[;}])`,'g');
export function cssUnits(text){
 const stack=[],ranges=[];let boundary=0;
 for(let i=0;i<text.length;i++){
  if(text.slice(i,i+2)==='/*'){const end=text.indexOf('*/',i+2);if(end<0)throw Error('unclosed CSS comment');i=end+1;continue;}
  if(text[i]==='"'||text[i]==="'"){const quote=text[i];let closed=false;for(i++;i<text.length;i++){if(text[i]==='\\'){i++;continue;}if(text[i]===quote){closed=true;break;}}if(!closed)throw Error('unclosed CSS string');continue;}
  if(text[i]==='{'){stack.push({start:i,header:text.slice(boundary,i).replace(/\/\*[\s\S]*?\*\//g,'').trim()});boundary=i+1;}
  if(text[i]==='}'){const block=stack.pop();if(!block)throw Error('unbalanced CSS');ranges.push({...block,end:i});boundary=i+1;}
  if(text[i]===';')boundary=i+1;
 }
 if(stack.length)throw Error('unbalanced CSS');
 const units=[],counts=new Map();
 const shell=text.replace(token,(match,prefix,value,offset)=>{
  if(prefix===undefined)return match;
  const block=ranges.filter(r=>r.start<=offset&&r.end>=offset).sort((a,b)=>b.start-a.start)[0];
  if(!block)return match;
  const selector=block.header,prop=prefix.replace(/^[;{]\s*/,'').replace(/\s*:\s*$/,'');
  const key=selector+'\0'+prop,ordinal=counts.get(key)||0;counts.set(key,ordinal+1);
  const safe=selector.split(',').every(s=>/^[.#][a-zA-Z_][\w-]*(?:$|[\s.#:\[>])/.test(s.trim()))&&!/[+~\\]/.test(selector);
  const names=[...selector.matchAll(/[.#]([a-zA-Z_][\w-]*)/g)].map(m=>m[1]);
  units.push({id:'css/'+hash(key+'\0'+ordinal),digest:hash(value),risk:safe?'local':'critical',names,selector,property:prop});
  return prefix+'<QA-LITERAL>';
 });
 return {shell,units};
}
