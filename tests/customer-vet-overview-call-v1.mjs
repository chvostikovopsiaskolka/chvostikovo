import assert from 'node:assert/strict';import fs from 'node:fs';import {vetOverviewCall,vetOverviewHours,vetCurrentContact,vetDaytimeEmergency,vetHoursSummaryText} from '../bella-vet-overview-call-v1.mjs';
const src=fs.readFileSync(new URL('../bella-vet-catalogue-v1.js',import.meta.url));const {default:catalog}=await import('data:text/javascript;base64,'+src.toString('base64'));const cass=catalog[0],uvlf=catalog[1],t=x=>new Date(x);
const cases=[
[cass,'2026-12-28T16:59:00Z','reception'],[cass,'2026-12-28T17:00:00Z','emergency'],[cass,'2026-12-27T14:59:00Z','reception'],[cass,'2026-12-27T15:00:00Z','emergency'],[cass,'2026-12-25T18:00:00Z','reception'],
[uvlf,'2026-12-25T06:59:00Z','night'],[uvlf,'2026-12-25T07:00:00Z','emergency_contact'],[uvlf,'2026-12-25T14:30:00Z','emergency'],[uvlf,'2026-12-25T18:22:00Z','emergency'],[uvlf,'2026-12-25T19:00:00Z','night'],[uvlf,'2026-12-26T14:30:00Z','emergency'],
[uvlf,'2026-12-28T07:00:00Z','reception'],[uvlf,'2026-12-28T14:14:00Z','reception'],[uvlf,'2026-12-28T14:15:00Z','emergency_contact'],[uvlf,'2026-12-28T14:30:00Z','emergency'],[uvlf,'2027-07-02T18:00:00Z','night']
];for(const [c,time,kind] of cases)assert.equal(vetOverviewCall(c,c,t(time)).kind,kind,time);
assert.equal(vetOverviewCall({...uvlf,phone:'+421123456789'},uvlf,t('2026-12-25T22:00:00Z')).kind,'reception');assert.equal(vetOverviewCall(uvlf,null,t('2026-12-25T22:00:00Z')).phone,uvlf.phone);assert.equal(vetOverviewCall({phone:'123'},null),null);assert.equal(vetOverviewCall(uvlf,uvlf,t('2026-12-25T22:00:00Z')).phone,uvlf.hours.emergency.phone);
const checks=[
[uvlf,'2026-12-25T18:22:00Z',{status:'emergency'}],[uvlf,'2026-12-28T10:00:00Z',{status:'open',until:'12:00'}],[uvlf,'2026-12-28T11:00:00Z',{status:'opens',from:'13:00'}],[uvlf,'2026-12-28T12:30:00Z',{status:'open',until:'15:15'}],[uvlf,'2026-12-28T14:15:00Z',{status:'emergency'}],
[cass,'2026-12-25T15:00:00Z',{status:'unknown'}],[cass,'2026-12-28T15:00:00Z',{status:'open',until:'18:00'}],[cass,'2026-12-28T17:00:00Z',{status:'closed',until:'18:00'}]
];for(const [c,time,expect] of checks)assert.deepEqual(vetOverviewHours(c,c,t(time)),expect,time);
assert.deepEqual(vetOverviewHours(uvlf,null,t('2026-12-25T22:00:00Z')),{status:'missing'});assert.deepEqual(vetOverviewHours({...uvlf,phone:'+421123456789'},uvlf),{status:'missing'});const selectedCases=[
[uvlf,'2026-12-26T09:16:00Z',{phone:'+421915991474',certainty:'verify'}],
[uvlf,'2026-12-26T11:30:00Z',{phone:'+421915991474',certainty:'verify'}],
[uvlf,'2026-12-25T18:59:00Z',{phone:'+421915991474',certainty:'scheduled'}],
[uvlf,'2026-12-25T19:00:00Z',{phone:'+421905579559',certainty:'scheduled'}],
[uvlf,'2026-12-28T09:00:00Z',{phone:'+421915991474',certainty:'scheduled'}],
[uvlf,'2026-12-28T11:30:00Z',null],
[uvlf,'2026-12-28T14:15:00Z',{phone:'+421915991474',certainty:'verify'}],
[cass,'2026-12-25T18:00:00Z',null],
[cass,'2026-12-28T17:00:00Z',{phone:cass.hours.emergency.phone,certainty:'scheduled'}]
];for(const [c,time,expect] of selectedCases)assert.deepEqual(vetCurrentContact(c,c,t(time)),expect,time);
assert.equal(vetCurrentContact({...uvlf,phone:'+421123456789'},uvlf,t('2026-12-25T19:00:00Z')),null);
assert.equal(vetCurrentContact(uvlf,null,t('2026-12-25T19:00:00Z')),null);
console.log('PASS '+(cases.length+4+checks.length+2+selectedCases.length+2)+' verified call/timetable cases');

const sk=(a,b)=>a;const en=(a,b)=>b;
for(const [date,expected] of [['2026-12-26T09:16:00Z','Pohotovostný režim'],['2026-12-27T09:16:00Z','Pohotovostný režim'],['2026-12-25T09:16:00Z','Pohotovostný režim'],['2026-12-28T19:16:00Z','Pohotovostný režim']]){const now=t(date);assert.equal(vetHoursSummaryText(vetOverviewHours(uvlf,uvlf,now),sk,now),expected);}
assert.equal(vetHoursSummaryText(vetOverviewHours(uvlf,uvlf,t('2026-12-26T09:16:00Z')),en,t('2026-12-26T09:16:00Z')),'Emergency service');
console.log('PASS 5 emergency labels remain plain across holiday/weekend contexts');

// Compact overview states preserve actual timetable intervals and the emergency route.
assert.equal(vetHoursSummaryText(vetOverviewHours(uvlf,uvlf,t('2026-12-28T10:00:00Z')),sk),'Otvoren\u00e9 do 12:00');
assert.equal(vetHoursSummaryText(vetOverviewHours(uvlf,uvlf,t('2026-12-28T11:00:00Z')),sk),'Otvor\u00ed o 13:00');
assert.equal(vetHoursSummaryText(vetOverviewHours(cass,cass,t('2026-12-28T17:00:00Z')),sk),'Dnes zatvoren\u00e9');
assert.equal(vetHoursSummaryText(vetOverviewHours(cass,cass,t('2026-12-25T15:00:00Z')),sk),'Overte telefonicky');

assert.equal(vetDaytimeEmergency(uvlf,uvlf,t('2026-12-26T19:00:00Z')),true,'weekend daytime label stays emergency at night');
assert.equal(vetDaytimeEmergency(uvlf,uvlf,t('2026-12-28T10:00:00Z')),false);
assert.equal(vetDaytimeEmergency(uvlf,uvlf,t('2026-12-28T18:00:00Z')),true);
assert.equal(vetDaytimeEmergency({...uvlf,phone:'+421123456789'},uvlf,t('2026-12-26T19:00:00Z')),false);
