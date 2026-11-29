import test from 'node:test';import assert from 'node:assert/strict';
import {createSourceAdapter} from './qa-source-graph.mjs';
import {preparePlan} from './qa-impact-ci.mjs';
const base='a'.repeat(40),head='b'.repeat(40);
const files={'src/Hero.tsx':'export const Hero = () => "Hero";','src/CRM.ts':'export const submit = () => "submit";','src/Nav.ts':'export const Nav = () => "nav";','src/Page.tsx':'import {Hero} from "./Hero"; import {Nav} from "./Nav"; export const Page = () => Hero()+Nav();','tests/hero.test.ts':'import {Page} from "../src/Page"; console.assert(Page());','tests/crm.test.ts':'import {submit} from "../src/CRM"; console.assert(submit());'};
const ctx=f=>({listPaths:()=>Object.keys(f),read:p=>f[p]});
const adapter=createSourceAdapter({groups:{unit:/^tests\/.*\.test\.ts$/}});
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
