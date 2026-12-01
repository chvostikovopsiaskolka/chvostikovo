// Canonical assertion shape: approval may change literal expectations, never
// the assertion kind, actual expression, fixtures, control flow or thresholds.
const {createHash}=require('node:crypto'),path=require('node:path');
const hash=text=>createHash('sha256').update(text).digest('hex');
function loadParser(){
 for(const root of [process.env.QA_RUNTIME_NODE_MODULES,process.env.NODE_PATH,process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean)){
  try{const ts=require(path.join(root,'typescript'));if(ts.version==='5.8.3')return ts;}catch{}
 }
 try{const ts=require('typescript');if(ts.version==='5.8.3')return ts;}catch{}
 throw Error('pinned TypeScript parser unavailable; retain full suite');
}
function splitAssertions(text,file,ts=loadParser()){
 const kind=file.endsWith('.tsx')?ts.ScriptKind.TSX:file.endsWith('.jsx')?ts.ScriptKind.JSX:file.endsWith('.ts')?ts.ScriptKind.TS:ts.ScriptKind.JS,source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,kind);
 if(source.parseDiagnostics.length)throw Error('unparsed assertions '+file);
 const roots=new Set(),direct=new Map(),expects=new Set(),expectSpaces=new Set(),counts=new Map(),writes=new Set();
 const count=name=>{if(name)counts.set(name,(counts.get(name)||0)+1);};
 const binding=n=>{if(ts.isIdentifier(n))count(n.text);else if(ts.isObjectBindingPattern(n)||ts.isArrayBindingPattern(n))for(const e of n.elements)if(ts.isBindingElement(e))binding(e.name);};
 const rootName=n=>ts.isIdentifier(n)?n.text:ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n)?rootName(n.expression):null;
 const nodeModule=value=>/^node:assert(?:\/strict)?$|^assert(?:\/strict)?$/.test(value);
 const required=n=>ts.isCallExpression(n)&&n.expression.getText(source)==='require'&&n.arguments.length&&ts.isStringLiteralLike(n.arguments[0])?n.arguments[0].text:null;
 function bind(n){
  if(ts.isVariableDeclaration(n)||ts.isParameter(n))binding(n.name);
  if((ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isClassDeclaration(n)||ts.isClassExpression(n))&&n.name)count(n.name.text);
  if(ts.isImportDeclaration(n)&&ts.isStringLiteralLike(n.moduleSpecifier)){
   const spec=n.moduleSpecifier.text,clause=n.importClause;if(clause?.name){count(clause.name.text);if(nodeModule(spec))roots.add(clause.name.text);}
   const named=clause?.namedBindings;
   if(named&&ts.isNamespaceImport(named)){count(named.name.text);if(nodeModule(spec))roots.add(named.name.text);if(spec==='vitest')expectSpaces.add(named.name.text);}
   if(named&&ts.isNamedImports(named))for(const e of named.elements){count(e.name.text);const imported=e.propertyName?.text||e.name.text;if(nodeModule(spec)){if(imported==='strict')roots.add(e.name.text);else direct.set(e.name.text,imported);}if(spec==='vitest'&&imported==='expect')expects.add(e.name.text);}
  }
  if(ts.isVariableDeclaration(n)&&n.initializer){let init=n.initializer;if(ts.isPropertyAccessExpression(init)&&init.name.text==='strict'&&nodeModule(required(init.expression)||''))init=init.expression;const spec=required(init);
   if(spec&&nodeModule(spec)){if(ts.isIdentifier(n.name))roots.add(n.name.text);else if(ts.isObjectBindingPattern(n.name))for(const e of n.name.elements)if(ts.isIdentifier(e.name)){const imported=e.propertyName?.getText(source)||e.name.text;if(imported==='strict')roots.add(e.name.text);else direct.set(e.name.text,imported);}}
  }
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&n.operatorToken.kind<=ts.SyntaxKind.LastAssignment){const name=rootName(n.left);if(name)writes.add(name);}
  if((ts.isPrefixUnaryExpression(n)||ts.isPostfixUnaryExpression(n))&&[ts.SyntaxKind.PlusPlusToken,ts.SyntaxKind.MinusMinusToken].includes(n.operator)){const name=rootName(n.operand);if(name)writes.add(name);}
  ts.forEachChild(n,bind);
 }
 bind(source);if(counts.has('require')||writes.has('require')){roots.clear();direct.clear();}
 const known=(set,name)=>set.has(name)&&counts.get(name)===1&&!writes.has(name);
 const assertRoot=n=>ts.isIdentifier(n)&&known(roots,n.text)||ts.isPropertyAccessExpression(n)&&n.name.text==='strict'&&assertRoot(n.expression);
 function expectRoot(n){
  while(ts.isPropertyAccessExpression(n))n=n.expression;
  if(!ts.isCallExpression(n))return false;
  const expr=n.expression;return ts.isIdentifier(expr)&&known(expects,expr.text)||ts.isPropertyAccessExpression(expr)&&expr.name.text==='expect'&&ts.isIdentifier(expr.expression)&&known(expectSpaces,expr.expression.text);
 }
 const masks=new Map(),sites=[],printer=ts.createPrinter({removeComments:false});
 const print=n=>printer.printNode(ts.EmitHint.Unspecified,n,source);
 function literals(n,out){
  if(ts.isStringLiteralLike(n)){out.push(n);return;}
  if(ts.isNumericLiteral(n)||n.kind===ts.SyntaxKind.TrueKeyword||n.kind===ts.SyntaxKind.FalseKeyword){out.push(n);return;}
  if(ts.isParenthesizedExpression(n)){literals(n.expression,out);return;}
  if(ts.isPrefixUnaryExpression(n)&&[ts.SyntaxKind.MinusToken,ts.SyntaxKind.PlusToken].includes(n.operator)&&ts.isNumericLiteral(n.operand)){literals(n.operand,out);return;}
  if(ts.isArrayLiteralExpression(n)){for(const e of n.elements)if(!ts.isSpreadElement(e))literals(e,out);return;}
  if(ts.isObjectLiteralExpression(n))for(const e of n.properties)if(ts.isPropertyAssignment(e))literals(e.initializer,out);
 }
 const equals=new Set(['equal','strictEqual','deepEqual','deepStrictEqual']);
 const matchers=new Set(['toBe','toEqual','toStrictEqual','toContain','toContainEqual','toHaveTextContent','toHaveValue','toHaveStyle','toMatchObject','toBeCloseTo']);
 function scan(n){
  if(ts.isCallExpression(n)){
   const expr=n.expression;let expected=[];
   const nodeMethod=ts.isPropertyAccessExpression(expr)&&assertRoot(expr.expression)?expr.name.text:ts.isIdentifier(expr)&&counts.get(expr.text)===1&&!writes.has(expr.text)?direct.get(expr.text):null;
   if(equals.has(nodeMethod)&&n.arguments.length>=2)expected=[n.arguments[1]];
   if(ts.isPropertyAccessExpression(expr)&&expectRoot(expr.expression)){
    if(matchers.has(expr.name.text)&&n.arguments.length)expected=[n.arguments[0]];
    if(expr.name.text==='toHaveAttribute'&&n.arguments.length>=2)expected=[n.arguments[1]];
    if(expr.name.text==='toHaveClass')expected=[...n.arguments].filter(ts.isStringLiteralLike);
   }
   const values=[];for(const e of expected)literals(e,values);
   if(values.length){
    const site={id:file+'#expectation/'+sites.length,start:n.getStart(source),end:n.end,digest:hash(JSON.stringify(expected.map(print)))};sites.push(site);
    for(const value of values)masks.set(value,ts.isStringLiteralLike(value)?'string':ts.isNumericLiteral(value)?'number':'boolean');
   }
  }
  ts.forEachChild(n,scan);
 }
 scan(source);
 const transformed=ts.transform(source,[context=>root=>{
  const visit=n=>{const type=masks.get(n);if(type==='string')return ts.factory.createStringLiteral('__QA_EXPECTED_STRING__');if(type==='number')return ts.factory.createNumericLiteral('0');if(type==='boolean')return ts.factory.createTrue();return ts.visitEachChild(n,visit,context);};return ts.visitNode(root,visit);
 }]);
 const shape=printer.printFile(transformed.transformed[0]);transformed.dispose();
 return {shape,shapeDigest:hash(shape),sites,source};
}
module.exports={loadParser,splitAssertions};
