// Distinguish an unchanged stylesheet sent to the browser from a Node-side
// source assertion. Unrecognized reads remain whole-stylesheet dependencies.
import path from 'node:path';import {loadParser} from './qa-source-graph.mjs';
export function cssReadsAreTransport(ctx,file,ts=loadParser()){
 const paths=new Set(ctx.listPaths()),seen=new Set();let found=false,safe=true;
 function inspect(p){
  if(seen.has(p))return;seen.add(p);const ast=ts.createSourceFile(p,ctx.read(p),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);if(ast.parseDiagnostics.length){safe=false;return;}
  function visit(n){
   if(ts.isCallExpression(n)){
    const called=n.expression.getText(ast);
    if(called==='require'&&n.arguments.length&&ts.isStringLiteralLike(n.arguments[0])&&n.arguments[0].text.startsWith('.')){
     const target=path.posix.normalize(path.posix.join(path.posix.dirname(p),n.arguments[0].text)),resolved=[target,target+'.cjs',target+'.js',target+'.mjs'].find(v=>paths.has(v));if(!resolved)safe=false;else if(/\.[cm]?js$/.test(resolved))inspect(resolved);
    }
    if(/(?:^|\.)readFile(?:Sync)?$|(?:^|\.)createReadStream$/.test(called)){
     const arg=n.arguments[0];if(arg&&ts.isStringLiteralLike(arg)&&!arg.text.endsWith('.css')){ts.forEachChild(n,visit);return;}
     found=true;let value=n,parent=n.parent;
     // Only direct bytes, parentheses or a selected ternary branch may feed
     // response.body. Transformations, assignments and source assertions fail.
     while(ts.isParenthesizedExpression(parent)||ts.isConditionalExpression(parent)&&(parent.whenTrue===value||parent.whenFalse===value)){value=parent;parent=parent.parent;}
     const body=ts.isPropertyAssignment(parent)&&parent.name.getText(ast).replace(/['"]/g,'')==='body'&&parent.initializer===value;
     const object=body&&parent.parent,call=object&&object.parent;
     if(!body||!ts.isObjectLiteralExpression(object)||!ts.isCallExpression(call)||!ts.isPropertyAccessExpression(call.expression)||call.expression.name.text!=='fulfill'||!call.arguments.includes(object))safe=false;
    }
   }
   ts.forEachChild(n,visit);
  }
  visit(ast);
 }
 inspect(file);return found&&safe;
}
