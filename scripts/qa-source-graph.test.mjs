import test from 'node:test';import assert from 'node:assert/strict';
import {createSourceAdapter} from './qa-source-graph.mjs';
import {preparePlan} from './qa-impact-ci.mjs';
import {cssUnits,selectorRequirements} from './qa-css-units.mjs';
import assertionTools from './qa-assertions.cjs';
const base='a'.repeat(40),head='b'.repeat(40);
const files={'src/Hero.tsx':'export const Hero = () => "Hero";','src/CRM.ts':'export const submit = () => "submit";','src/Nav.ts':'export const Nav = () => "nav";','src/Page.tsx':'import {Hero} from "./Hero"; import {Nav} from "./Nav"; export const Page = () => Hero()+Nav();','tests/hero.test.ts':'import {Page} from "../src/Page"; console.assert(Page());','tests/crm.test.ts':'import {submit} from "../src/CRM"; console.assert(submit());'};
const ctx=f=>({listPaths:()=>Object.keys(f),read:p=>f[p]});
const adapter=createSourceAdapter({groups:{unit:/^tests\/.*\.test\.ts$/}});

test('expectation partition preserves assertion kinds, actual values, thresholds, fixtures and object keys',()=>{
 const code='const assert=require("node:assert/strict");assert.deepEqual(render(),{title:"old",size:12});assert(width>=44);';
 const before=assertionTools.splitAssertions(code,'tests/view.test.js');
 const next=assertionTools.splitAssertions(code.replace('"old"','"approved"').replace('size:12','size:14'),'tests/view.test.js');
 assert.equal(before.shapeDigest,next.shapeDigest);assert.equal(before.sites.length,1);assert.notEqual(before.sites[0].digest,next.sites[0].digest);
 for(const edited of [code.replace('deepEqual','equal'),code.replace('render()','other()'),code.replace('>=44','>=0'),code.replace('title:','label:'),code+'\nsetup({width:12});'])assert.notEqual(assertionTools.splitAssertions(edited,'tests/view.test.js').shapeDigest,before.shapeDigest);
 assert.notEqual(assertionTools.splitAssertions('/** @jsxImportSource other-runtime */\n'+code,'tests/view.test.js').shapeDigest,before.shapeDigest);
 const vitest='import {expect as check} from "vitest";check(render()).toHaveAttribute("title","old");check(width).toBeGreaterThan(44);';
 assert.equal(assertionTools.splitAssertions(vitest,'test.ts').shapeDigest,assertionTools.splitAssertions(vitest.replace('"old"','"new"'),'test.ts').shapeDigest);
 for(const next of [vitest.replace('"title"','"other"'),vitest.replace('Than(44)','Than(0)')])assert.notEqual(assertionTools.splitAssertions(next,'test.ts').shapeDigest,assertionTools.splitAssertions(vitest,'test.ts').shapeDigest);
});

test('shadowed, reassigned and unknown assertion bindings are never treated as literal expectation sites',()=>{
 for(const code of ['const assert=require("node:assert/strict");function f(assert){assert.equal(x,"old");}', 'const assert=require("node:assert/strict");assert.equal=custom;assert.equal(x,"old");','const assert=require("node:assert/strict");function f([assert]){assert.equal(x,"old");}', 'function f(require){const assert=require("node:assert/strict");assert.equal(x,"old");}', 'const assert=custom;assert.equal(x,"old");'])assert.equal(assertionTools.splitAssertions(code,'test.js').sites.length,0,code);
});

test('reviewed expectation changes select their existing consumer; unreviewed or structural test edits stay full',async()=>{
 const before={'src/hero.mjs':'export function hero(){return "old"}', 'src/crm.mjs':'export function crm(){return "crm"}', 'tests/hero.test.ts':'import {strictEqual} from "node:assert";import {hero} from "../src/hero.mjs";strictEqual(hero(),"old");','tests/crm.test.ts':'import {crm} from "../src/crm.mjs";console.assert(crm());'};
 const next={...before,'src/hero.mjs':before['src/hero.mjs'].replace('"old"','"approved"'),'tests/hero.test.ts':before['tests/hero.test.ts'].replace('"old"','"approved"')};
 const context=(files,approved)=>({...ctx(files),approvedTestUpdates:approved});
 const plan=async(a,b,approved)=>preparePlan({base,head,changes:[{path:'src/hero.mjs',status:'M'},{path:'tests/hero.test.ts',status:'M'}],before:await adapter.snapshot(context(a,approved)),after:await adapter.snapshot(context(b,approved)),inventory:adapter.inventory(ctx(b))});
 assert.deepEqual((await plan(before,next,['tests/hero.test.ts'])).tests,['tests/hero.test.ts']);
 assert.equal((await plan(before,next,[])).mode,'full');
 assert.equal((await plan(before,{...next,'tests/hero.test.ts':next['tests/hero.test.ts'].replace('strictEqual(hero(),','strictEqual(true,')},['tests/hero.test.ts'])).mode,'full');
});

test('runner setup dependencies reach every consumer while unrelated component changes stay scoped',async()=>{
 const before={'package.json':'{"scripts":{"test":"vitest run"}}','vitest.config.ts':'export default {test:{setupFiles:["tests/setup.mjs"]}}','tests/setup.mjs':'import {format} from "../src/format.mjs";globalThis.format=format;', 'src/format.mjs':'export function format(){return "old"}', 'src/hero.mjs':'export function hero(){return 1}', 'src/crm.mjs':'export function crm(){return 2}', 'tests/hero.test.ts':'import {hero} from "../src/hero.mjs";console.assert(hero());','tests/crm.test.ts':'import {crm} from "../src/crm.mjs";console.assert(crm());'};
 const select=async(path,value)=>{const after={...before,[path]:value};return preparePlan({base,head,changes:[{path,status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});};
 assert.equal((await select('src/format.mjs',before['src/format.mjs'].replace('"old"','"new"'))).mode,'full');
 assert.deepEqual((await select('src/hero.mjs',before['src/hero.mjs'].replace('return 1','return 3'))).tests,['tests/hero.test.ts']);
 const unknown={...before,'vitest.workspace.ts':'export default ["packages/*"]'};assert.equal((await adapter.snapshot(ctx(unknown))).complete,false);
});
test('absolute page URLs are not relative source imports; actual public asset paths remain dependencies',async()=>{
 const before={'src/routes/index.tsx':'export function Index(){return <h1>Hero</h1>}', 'src/routes/contact.tsx':'export function Contact(){return <><a href="/">Home</a><a href="#details">Details</a></>}', 'public/logo.svg':'<svg/>', 'src/Logo.tsx':'export function Logo(){return <img src="/logo.svg"/>}', 'tests/hero.test.ts':'import {Index} from "../src/routes/index";console.assert(Index());', 'tests/contact.test.ts':'import {Contact} from "../src/routes/contact";console.assert(Contact());','tests/logo.test.ts':'import {Logo} from "../src/Logo";console.assert(Logo());'};
 before['src/routes/contact.tsx']+='\nexport const domain = "example.invalid".includes(".");';
 const after={...before,'src/routes/index.tsx':before['src/routes/index.tsx'].replace('Hero','Approved')};
 const result=preparePlan({base,head,changes:[{path:'src/routes/index.tsx',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});
 assert.deepEqual(result.tests,['tests/hero.test.ts']);
 assert((await adapter.snapshot(ctx(before))).nodes.find(n=>n.id==='src/Logo.tsx#shell').deps.includes('public/logo.svg'));
});
test('source-text contract readers do not execute missing generated imports; real imports remain opaque',async()=>{
 const before={'src/hero.mjs':'export function hero(){return 1}', 'questionnaires/form.mjs':'import config from "./generated-config.mjs";export function form(){return config}', 'tests/hero.test.ts':'import {hero} from "../src/hero.mjs";console.assert(hero());', 'tests/form.test.ts':'import {readFileSync} from "node:fs";console.assert(readFileSync("questionnaires/form.mjs","utf8").includes("config"));'};
 const next={...before,'src/hero.mjs':before['src/hero.mjs'].replace('1','2')};
 const select=async(a,b)=>preparePlan({base,head,changes:[{path:'src/hero.mjs',status:'M'}],before:await adapter.snapshot(ctx(a)),after:await adapter.snapshot(ctx(b)),inventory:adapter.inventory(ctx(b))});
 assert.deepEqual((await select(before,next)).tests,['tests/hero.test.ts']);
 const runtime={...before,'tests/form.test.ts':'import {form} from "../questionnaires/form.mjs";console.assert(form());'};
 assert.equal((await select(runtime,{...runtime,'src/hero.mjs':next['src/hero.mjs']})).mode,'full');
 const formNext={...before,'questionnaires/form.mjs':before['questionnaires/form.mjs'].replace('return config','return {config}')};
 const formPlan=preparePlan({base,head,changes:[{path:'questionnaires/form.mjs',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(formNext)),inventory:adapter.inventory(ctx(formNext))});
 assert.deepEqual(formPlan.tests,['tests/form.test.ts']);
});
async function plan(next,paths){return preparePlan({base,head,changes:paths.map(path=>({path,status:files[path]?'M':'A'})),before:await adapter.snapshot(ctx(files)),after:await adapter.snapshot(ctx(next)),inventory:adapter.inventory(ctx(next))});}
test('real TS parser follows TSX import consumers without executing source',async()=>{
 const r=await plan({...files,'src/Hero.tsx':files['src/Hero.tsx'].replace('"Hero"','"Approved"')},['src/Hero.tsx']);assert.equal(r.mode,'scoped');assert.deepEqual(r.tests,['tests/hero.test.ts']);
});
test('new component follows actual import without a component-name exception',async()=>{
 const r=await plan({...files,'src/New.ts':'export const New = () => "new";','src/Page.tsx':files['src/Page.tsx']+'\nimport {New} from "./New"; console.log(New());'},['src/New.ts','src/Page.tsx']);assert.deepEqual(r.tests,['tests/hero.test.ts'],JSON.stringify(r));
});
test('dynamic runtime, parse failure, critical source and unknown path retain full',async()=>{
 const critical=await plan({...files,'src/CRM.ts':'export const submit = () => supabase.rpc("save");'},['src/CRM.ts']);assert.equal(critical.mode,'full');
 const dynamic=await plan({...files,'src/Hero.tsx':'export const Hero = () => require(variable);'},['src/Hero.tsx']);assert.equal(dynamic.mode,'full');
 assert.equal((await plan({...files,'unclassified.bin':'unknown'},['unclassified.bin'])).mode,'full');
 await assert.rejects(()=>adapter.snapshot(ctx({...files,'src/Hero.tsx':'function {'})));
});
test('named functions in one source file stay isolated; initialization and shared callers expand',async()=>{
 const before={'app.js':'export function pass(){return 1;}\nexport function news(){return 2;}','tests/pass.test.ts':'import {pass} from "../app.js"; console.assert(pass());','tests/news.test.ts':'import {news} from "../app.js"; console.assert(news());'};
 const after={...before,'app.js':before['app.js'].replace('return 1','return 3')};
 const result=preparePlan({base,head,changes:[{path:'app.js',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});
 assert.deepEqual(result.tests,['tests/pass.test.ts']);
});
test('numeric CSS literals follow actual selector consumers; global and structural CSS remain broad',async()=>{
 const before={'styles.css':'.hero {padding:10px;color:#123456}.crm {padding:20px}', 'src/Hero.tsx':'import "../styles.css"; export function Hero(){return <div className="hero">Hero</div>}', 'src/CRM.tsx':'import "../styles.css"; export function CRM(){return <form className="crm"/>}', 'tests/hero.test.ts':'import {Hero} from "../src/Hero"; console.assert(Hero());','tests/crm.test.ts':'import {CRM} from "../src/CRM"; console.assert(CRM());'};
 const select=async css=>{const after={...before,'styles.css':css};return preparePlan({base,head,changes:[{path:'styles.css',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});};
 assert.deepEqual((await select(before['styles.css'].replace('10px','12px'))).tests,['tests/hero.test.ts']);
 assert.equal((await select(before['styles.css'].replace('.hero','body'))).mode,'full');
 assert.equal((await select(before['styles.css'].replace('padding:10px','display:none'))).mode,'full');
});
test('price calculation changes retain full regression even when import coverage is precise',async()=>{
 const before={'src/pricing.mjs':'export function calculate(){return 40;}','src/hero.mjs':'export function hero(){return 1;}','tests/pricing.test.ts':'import {calculate} from "../src/pricing.mjs"; console.assert(calculate());','tests/hero.test.ts':'import {hero} from "../src/hero.mjs"; console.assert(hero());'};
 const after={...before,'src/pricing.mjs':before['src/pricing.mjs'].replace('40','41')};
 const result=preparePlan({base,head,changes:[{path:'src/pricing.mjs',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});
 assert.equal(result.mode,'full');assert.match(result.reasons.join(' '),/critical/);
});

test('existing static image imports resolve as leaves; image changes and missing imports stay broad',async()=>{
 const before={'src/logo.svg':'<svg/>','src/Hero.tsx':'import logo from "./logo.svg"; export function Hero(){return <img src={logo} width="10"/>}', 'src/CRM.ts':'export function submit(){return true}', 'tests/hero.test.ts':'import {Hero} from "../src/Hero"; console.assert(Hero());','tests/crm.test.ts':'import {submit} from "../src/CRM"; console.assert(submit());'};
 const select=async(next,paths)=>preparePlan({base,head,changes:paths.map(path=>({path,status:'M'})),before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(next)),inventory:adapter.inventory(ctx(next))});
 assert.deepEqual((await select({...before,'src/Hero.tsx':before['src/Hero.tsx'].replace('width="10"','width="12"')},['src/Hero.tsx'])).tests,['tests/hero.test.ts']);
 assert.equal((await select({...before,'src/logo.svg':'<svg><path/></svg>'},['src/logo.svg'])).mode,'full');
 assert.equal((await select({...before,'src/Hero.tsx':before['src/Hero.tsx'].replace('./logo.svg','./missing.svg')},['src/Hero.tsx'])).mode,'full');
});

test('access and permission modules retain the critical fallback',async()=>{
 const before={'src/engine-access.mjs':'export function permitted(){return false}','tests/access.test.ts':'import {permitted} from "../src/engine-access.mjs"; console.assert(!permitted());','tests/other.test.ts':'console.assert(true);'};
 const after={...before,'src/engine-access.mjs':before['src/engine-access.mjs'].replace('false','true')};
 assert.equal(preparePlan({base,head,changes:[{path:'src/engine-access.mjs',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))}).mode,'full');
});

test('actual test helper imports carry source dependencies without becoming extra runner entries',async()=>{
 const before={'src/hero.mjs':'export function hero(){return 1}','src/crm.mjs':'export function crm(){return 2}','tests/helpers/render.mjs':'import {hero} from "../../src/hero.mjs";export function render(){return hero()}','tests/hero.test.ts':'import {render} from "./helpers/render.mjs";console.assert(render());','tests/crm.test.ts':'import {crm} from "../src/crm.mjs";console.assert(crm());'};
 const after={...before,'src/hero.mjs':before['src/hero.mjs'].replace('return 1','return 3')};
 const result=preparePlan({base,head,changes:[{path:'src/hero.mjs',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});
 assert.deepEqual(result.tests,['tests/hero.test.ts']);assert.equal(adapter.inventory(ctx(after)).length,2);
});

test('unresolved literal require cannot silently exclude a possible source consumer',async()=>{
 const before={'src/hero.mjs':'export function hero(){return 1}','tests/hero.test.ts':'const missing=require("../src/not-present.cjs");console.assert(missing);','tests/other.test.ts':'console.assert(true);'};
 const after={...before,'src/hero.mjs':before['src/hero.mjs'].replace('1','2')};
 assert.equal(preparePlan({base,head,changes:[{path:'src/hero.mjs',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))}).mode,'full');
});

test('selector lists distinguish top-level commas from :is(), :not() and quoted attributes',()=>{
 const local=cssUnits('#dialog :is(input[type="text"],input:not([type]),textarea), #dialog [data-label="a,b"]{min-height:44px}');
 assert.equal(local.units.length,1);assert.equal(local.units[0].risk,'local');
 assert.equal(cssUnits('#dialog :is(input,textarea), body{min-height:44px}').units[0].risk,'critical');
 assert.throws(()=>cssUnits('#dialog :is(input,textarea{min-height:44px}'),/unclosed CSS selector/);
});

test('local test inputs outside the initial UI discovery roots are still followed',async()=>{
 const scoped=createSourceAdapter({sourceFilter:p=>p.startsWith('src/'),groups:{unit:/^tests\/.*\.test\.ts$/}});
 const before={'src/hero.mjs':'export function hero(){return 1}','server/format.mjs':'export function format(){return "a"}','tests/hero.test.ts':'import {hero} from "../src/hero.mjs";console.assert(hero());','tests/format.test.ts':'import {format} from "../server/format.mjs";console.assert(format());'};
 const after={...before,'src/hero.mjs':before['src/hero.mjs'].replace('1','2')};
 const result=preparePlan({base,head,changes:[{path:'src/hero.mjs',status:'M'}],before:await scoped.snapshot(ctx(before)),after:await scoped.snapshot(ctx(after)),inventory:scoped.inventory(ctx(after))});
 assert.deepEqual(result.tests,['tests/hero.test.ts']);
 const server={...before,'server/format.mjs':before['server/format.mjs'].replace('"a"','"b"')};
 assert.deepEqual(preparePlan({base,head,changes:[{path:'server/format.mjs',status:'M'}],before:await scoped.snapshot(ctx(before)),after:await scoped.snapshot(ctx(server)),inventory:scoped.inventory(ctx(server))}).tests,['tests/format.test.ts']);
});

test('unexpanded Vite glob loaders preserve the unknown-runtime fallback',async()=>{
 const before={'src/loader.ts':'export function load(){return import.meta.glob("./*.mjs")}','src/hero.mjs':'export function hero(){return 1}','tests/hero.test.ts':'import {hero} from "../src/hero.mjs";console.assert(hero());','tests/loader.test.ts':'import {load} from "../src/loader";console.assert(load());'};
 const after={...before,'src/hero.mjs':before['src/hero.mjs'].replace('1','2')};
 assert.equal(preparePlan({base,head,changes:[{path:'src/hero.mjs',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))}).mode,'full');
});

test('selector requirements are conservative positive keys, never negative or quoted names',()=>{
 assert.deepEqual(selectorRequirements('html.app #ticket:not(.disabled) .validity, #news [data-target="#fake"]'),[['app','ticket','validity'],['news']]);
 assert.deepEqual(selectorRequirements('#picker :is(.previous,.next)'),[['picker']]);
 assert.deepEqual(selectorRequirements('body:has(.child)'),[[]]);
 assert.equal(cssUnits('html.app #ticket .validity{color:#123456}').units[0].risk,'local');
 assert.equal(cssUnits('body:not(.app){color:#123456}').units[0].risk,'critical');
 assert.equal(cssUnits('#picker + .global{color:#123456}').units[0].risk,'critical');
});

test('CSS variable fallback literals stay local while variable identities and definitions stay broad',async()=>{
 const before={'styles.css':'.hero{color:var(--ink,#123456)}.crm{padding:20px}', 'src/Hero.tsx':'import "../styles.css";export function Hero(){return <div className="hero"/>}', 'src/CRM.tsx':'import "../styles.css";export function CRM(){return <form className="crm"/>}', 'tests/hero.test.ts':'import {Hero} from "../src/Hero";console.assert(Hero());','tests/crm.test.ts':'import {CRM} from "../src/CRM";console.assert(CRM());'};
 const select=async css=>{const after={...before,'styles.css':css};return preparePlan({base,head,changes:[{path:'styles.css',status:'M'}],before:await adapter.snapshot(ctx(before)),after:await adapter.snapshot(ctx(after)),inventory:adapter.inventory(ctx(after))});};
 assert.deepEqual((await select(before['styles.css'].replace('#123456','#654321'))).tests,['tests/hero.test.ts']);
 assert.equal((await select(before['styles.css'].replace('--ink','--other'))).mode,'full');
 assert.equal((await select(before['styles.css']+'\n:root{--ink:#123456}')).mode,'full');
 const a=cssUnits(before['styles.css']),b=cssUnits(before['styles.css'].replace('#123456','#654321'));
 assert.equal(a.shell,b.shell);assert.equal(a.units[0].property,'color');assert.equal(a.units[0].id,b.units[0].id);
});

test('portable presentation proof separates body copy, headings and local CSS without approving execution',async()=>{
 const {classifyPresentationDiff}=await import('./qa-source-graph.mjs');
 const proof=(a,b)=>classifyPresentationDiff({changes:Object.keys(a).map(path=>({path,status:'M'})),readBefore:p=>a[p],readAfter:p=>b[p]});
 const plain='export const Card=()=> <section><p>Old review text</p></section>';
 assert.deepEqual(proof({'src/Card.tsx':plain},{'src/Card.tsx':plain.replace('Old','New')}).families,['content','visual']);
 const headline='export const Page=()=> <main><h1>Old title</h1></main>';
 assert.deepEqual(proof({'src/Page.tsx':headline},{'src/Page.tsx':headline.replace('Old','New')}).families,['content','seo-heading','visual']);
 const a={'src/Card.tsx':plain,'src/style.css':'.card{padding:10px;color:#112233}'},b={...a,'src/Card.tsx':plain.replace('Old','New'),'src/style.css':a['src/style.css'].replace('10px','12px')};
 assert.equal(proof(a,b).classification,'presentation-candidate');
 assert.equal(proof(a,b).files.length,2);
 for(const [path,before,after] of [
  ['src/Form.tsx','export const F=()=> <form><p>Old</p></form>','export const F=()=> <form><p>New</p></form>'],
  ['src/Card.tsx','export const F=()=> <div role="button">Old</div>','export const F=()=> <div role="button">New</div>'],
  ['src/Card.tsx','export const F=()=> <Widget><p>Old</p></Widget>','export const F=()=> <Widget><p>New</p></Widget>'],
  ['src/Card.tsx',plain,plain.replace('<p>','<p onClick={submit}>')],
  ['src/Terms.tsx',plain,plain.replace('Old','New')],
  ['src/Card.tsx','export const F=()=> <p>{content}</p>','export const F=()=> <p>{changed}</p>'],
  ['src/style.css','body{padding:10px}','body{padding:20px}'],
  ['src/style.css','.old{padding:10px}','.new{padding:10px}'],
  ['src/main.js','const msg="Old"','const msg="New"'],
 ]) assert.equal(proof({[path]:before},{[path]:after}).classification,'full',path);
});

test('conditional display literals fail closed without positive render-state coverage',async()=>{
 const {classifyPresentationDiff}=await import('./qa-source-graph.mjs');
 const path='src/ContactSection.tsx';
 const old='Interaktívnu Google mapu zobrazíme po povolení funkčných cookies.';
 const next=old.replace('cookies.','cookies v nastaveniach.');
 const proof=(source,literal='Old',replacement='New')=>classifyPresentationDiff({changes:[{path,status:'M'}],readBefore:()=>source,readAfter:()=>source.replace(literal,replacement)});
 // Exact consent JSX shape observed in WetPet public ContactSection; only
 // irrelevant surrounding markup removed. No project-specific path rule.
 const map='export function ContactSection(){return <section><p>Unconditional copy</p><div>{mapAllowed ? (<iframe src={contact.mapEmbed}/>) : (<div><MapPin/><p className="max-w-xs text-sm text-foreground">'+old+'</p><button onClick={()=>openSettings()}>Nastavenia cookies a mapa</button></div>)}</div></section>}';
 assert.equal(proof(map,old,next).classification,'full');
 assert.deepEqual(proof(map,'Unconditional copy','Updated copy').families,['content','visual']);
 const negative=[
  'export function Card(){return enabled?<p>Old</p>:<p>Other</p>}',
  'export function Card(){return <section>{enabled&&<p>Old</p>}</section>}',
  'export function Card(){return <section>{enabled||<p>Old</p>}</section>}',
  'export function Card(){return <section>{node??<p>Old</p>}</section>}',
  'export function Card(){if(enabled)return <p>Old</p>;return <p>Other</p>}',
  'export function Card(){if(!enabled)return null;return <p>Old</p>}',
  'export function Card(){if(!enabled){throw Error("guard")}return <p>Old</p>}',
  'export function Card(){switch(status){case 1:return <p>Old</p>;default:return null}}',
  'export function Card(){for(const item of items){return <p>Old</p>}return null}',
  'export const Card=()=>items.map(item=><p>Old</p>)',
  'export const Card=()=>render(()=> <p>Old</p>)',
  'export const Card=()=> <section>{render(<p>Old</p>)}</section>',
  'export function Card(){try{return <p>Old</p>}catch{return null}}',
 ];
 for(const source of negative)assert.equal(proof(source).classification,'full',source);
 for(const source of [
  'export const Card=()=> <section><p>Old</p></section>',
  'export function Card(){const value=read();return <section><p>Old</p></section>}',
  'export function Card(){const callback=()=>{if(flag)return true;return false};return <section><h2>Old</h2></section>}',
  'export function Card(){return <section><p>Old</p>{enabled&&<p>Other</p>}</section>}',
 ])assert.equal(proof(source).classification,'presentation-candidate',source);
});

test('receipt review prose does not create CSS edges; actual receipt and runtime JSON dependencies remain',async()=>{
 const receipt='.qa/test-sync.json', style='src/styles.css', theme='src/theme.json';
 const data={
  [receipt]:JSON.stringify({scopeEvidence:'Verified .proof-paint and .runtime-consumer; no runtime stylesheet'}),
  [style]:'.proof-paint{padding:10px}.runtime-consumer{padding:20px}',
  [theme]:JSON.stringify({className:'runtime-consumer'}),
  'src/Hero.tsx':'import "./styles.css";export function Hero(){return <div className="proof-paint"/>}',
  'tests/hero.test.ts':'import {Hero} from "../src/Hero";console.assert(Hero());',
  'tests/receipt.test.ts':'import {readFileSync} from "node:fs";const record=readFileSync(".qa/test-sync.json","utf8");console.assert(record.length);',
  'tests/theme.test.ts':'import settings from "../src/theme.json";console.assert(settings.className);',
 };
 const before=await adapter.snapshot(ctx(data)),after=await adapter.snapshot(ctx({...data,[receipt]:JSON.stringify({scopeEvidence:'Updated proof mentions .runtime-consumer only'})}));
 const get=(graph,id)=>graph.nodes.find(n=>n.id===id);
 const receiptNode=get(before,receipt), receiptAfter=get(after,receipt);
 assert(receiptNode&&receiptAfter,'receipt remains a graph node when read');
 assert.notEqual(receiptNode.digest,receiptAfter.digest,'receipt evidence bytes remain bound');
 assert.deepEqual(receiptNode.deps,[]);assert.deepEqual(receiptAfter.deps,[]);
 assert(get(before,'tests/receipt.test.ts').deps.includes(receipt),'actual reader retains receipt dependency');
 assert(get(before,'tests/theme.test.ts').deps.includes(theme),'actual JSON import retains dependency');
 const css=cssUnits(data[style]).units;
 const painted=style+'#'+css[0].id, configured=style+'#'+css[1].id;
 assert(get(before,'src/Hero.tsx#Hero').deps.includes(painted),'real JSX selector retains CSS edge');
 assert(get(before,theme).deps.includes(configured),'ordinary JSON selector inference remains conservative');
 const imported={...data,'tests/receipt.test.ts':'const record=require("../.qa/test-sync.json");console.assert(record.scopeEvidence);'};
 const importGraph=await adapter.snapshot(ctx(imported));
 assert(get(importGraph,'tests/receipt.test.ts').deps.includes(receipt));
 assert(get(importGraph,receipt).deps.includes(painted),'actual executed receipt import retains conservative inference');
 assert.equal(preparePlan({base,head,changes:[{path:receipt,status:'M'}],before,after,inventory:adapter.inventory(ctx(data))}).mode,'full');
});

test('standalone HTML display and heading evidence preserves the FULL veto',async()=>{
 const {classifyPresentationDiff}=await import('./qa-source-graph.mjs');
 const proof=(text,path='public/index.html')=>classifyPresentationDiff({changes:[{path,status:'M'}],readBefore:()=>text,readAfter:()=>text.replace('Old','New')});
 for(const [text,expected] of [['<p>Old</p><h1>Same</h1>',['content']],['<h2>Old</h2>',['content','seo-heading']],['<button><span>Old</span></button>',undefined],['<h1 id="Old">Same</h1>',undefined]]){
  const r=proof(text);assert.equal(r.classification,'full');assert.deepEqual(r.observedFamilies,expected);
 }
 for(const p of ['src/handler.js','src/auth.ts','db/changes.sql'])assert.equal(proof('Old',p).classification,'full');
});
