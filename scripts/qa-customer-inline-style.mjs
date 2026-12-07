// Proof for a very small subset of classic-script changes: a paint literal
// written into a freshly created <style> and immediately appended to <head>.
// Arbitrary JS, layout, selector changes and style consumers stay conservative.
import {createHash} from 'node:crypto';
import {cssUnits} from './qa-css-units.mjs';
import {loadParser} from './qa-source-graph.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const cache=new Map();
export const inlineStyleInput=p=>/^[\w-]+\.js$/.test(p)&&!/^(?:sw|telemetry-[\w-]+)\.js$/.test(p);
export function inlineStyleUnits(path,text,ts=loadParser()){
 const cacheKey=path+'\0'+hash(text);if(cache.has(cacheKey))return cache.get(cacheKey);
 const ast=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 if(ast.parseDiagnostics.length)throw Error('Unparsed inline style source');
 const units=[],replacements=[];
 const hex=/#(?:[\da-fA-F]{8}|[\da-fA-F]{6}|[\da-fA-F]{4}|[\da-fA-F]{3})(?![\da-fA-F])/g;
 const mask=(value,offset)=>{
  const parsed=cssUnits(value);
  let index=0,painted=false;
  const literal=parsed.shell.replaceAll('<QA-LITERAL>',()=>{
   const unit=parsed.units[index++];
   if(!unit)throw Error('Ambiguous inline CSS token');
   // Normalize no other declarations (including URL, custom properties,
   // gradients, shorthand or layout). Verify the raw CSS literal is hex.
   if(unit.risk!=='local'||!/^(?:color|background-color|border-color)$/.test(unit.property)||!/^(?:[.#][A-Za-z_][\w-]*)(?:\s+[a-zA-Z][\w-]*)?$/.test(unit.selector))return unit.digest;
   const candidate=[...value.matchAll(hex)].find(m=>hash(m[0])===unit.digest);
   if(!candidate)return unit.digest;
   const id='inline/'+offset+'/'+unit.id;
   units.push({...unit,id});painted=true;return '<PAINT>';
  });
  return painted?literal:null;
 };
 const expression=st=>st&&ts.isExpressionStatement(st)?st.expression:null;
 const assignment=(st,name,member,operator)=>{const n=expression(st);return n&&ts.isBinaryExpression(n)&&n.operatorToken.kind===operator&&ts.isPropertyAccessExpression(n.left)&&n.left.expression.getText(ast)===name&&n.left.name.text===member?n.right:null;};
 function visit(n){
  if(ts.isBlock(n))for(let i=0;i<n.statements.length;i++){
   const st=n.statements[i];
   if(!ts.isVariableStatement(st)|| !(st.declarationList.flags&ts.NodeFlags.Const)||st.declarationList.declarations.length!==1)continue;
   const d=st.declarationList.declarations[0];
   if(!ts.isIdentifier(d.name)||!d.initializer||!ts.isCallExpression(d.initializer)||d.initializer.expression.getText(ast)!=='document.createElement'||d.initializer.arguments.length!==1||!ts.isStringLiteral(d.initializer.arguments[0])||d.initializer.arguments[0].text!=='style')continue;
   const name=d.name.text;
   const id=assignment(n.statements[i+1],name,'id',ts.SyntaxKind.EqualsToken);
   const css=assignment(n.statements[i+2],name,'textContent',ts.SyntaxKind.EqualsToken);
   const append=expression(n.statements[i+3]);
   if(!id||!ts.isStringLiteral(id)||!css||!ts.isStringLiteral(css)||!append||!ts.isCallExpression(append)||append.expression.getText(ast)!=='document.head.appendChild'||append.arguments.length!==1||append.arguments[0].getText(ast)!==name)continue;
   let uses=0;function count(x){if(ts.isIdentifier(x)&&x.text===name)uses++;ts.forEachChild(x,count);}
   count(n);if(uses!==4)continue; // declaration, id, textContent, append
   if(css.text.includes('<QA-LITERAL>')||css.text.includes('<PAINT>'))continue;
   const index=replacements.length;
   let shell;try{shell=mask(css.text,index);}catch{continue;}
   if(shell!==null)replacements.push([css.getStart(ast),css.end,JSON.stringify(shell)]);
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);
 let shell=text;for(const [start,end,replace] of replacements.sort((a,b)=>b[0]-a[0]))shell=shell.slice(0,start)+replace+shell.slice(end);
 const result={shell,units};if(cache.size>=64)cache.clear();cache.set(cacheKey,result);return result;
}
