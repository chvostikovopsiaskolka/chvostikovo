const assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
(async()=>{
 const {mountVetAppointment}=await import('../bella-vet-appointment-v1.mjs');
 const dom=new JSDOM('<html lang="sk"><body><section id="passportVet"></section></body></html>');const d=dom.window.document;
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true};dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
 const root=d.getElementById('passportVet'),contact={name:'Fixture clinic',phone:'+421905000000',address:'Fixture street'};let state={writes_enabled:true,reminders_enabled:true,appointment:null},writes=[],fail=false,allowed=true;
 const editor=mountVetAppointment({root,dogId:1,details:true,request:async payload=>{if(payload.action.startsWith('get_'))return {data:state};writes.push(payload);if(fail)throw Error('synthetic');state={...state,appointment:{...payload,revision:1,clinic_name:contact.name,status:payload.action.startsWith('cancel_')?'cancelled':'planned'}};return {data:state}},current:()=>allowed,tr:x=>x,today:()=> '2027-01-01',onVaccines:()=>{}});
 editor.setContact(contact);await editor.load();assert(editor.openAdd());const q=s=>d.querySelector(s),dialog=q('#vetAppointmentDialog'),date=q('#vetAppointmentDate'),time=q('#vetAppointmentTime'),next=q('.vet-appointment-next'),back=q('.vet-appointment-back'),save=q('button[type=submit]');
 assert.equal(dialog.dataset.appointmentStep,'1');assert(save.hidden);next.click();assert.equal(dialog.dataset.appointmentStep,'1');date.value='2027-01-02';time.value='10:00';next.click();assert.equal(dialog.dataset.appointmentStep,'2');assert.equal(q('progress').value,2);assert.match(q('.vet-appointment-notify').textContent,/16:00.*Po očkovaní/);
 q('#vetAppointmentKind-infectious').checked=true;assert.equal(dialog.dispatchEvent(new dom.window.Event('cancel',{cancelable:true})),false);assert.equal(d.activeElement,q('#vetAppointmentDialogTitle'));assert.equal(dialog.dataset.appointmentStep,'1');assert.equal(date.value,'2027-01-02');assert.equal(time.value,'10:00');next.click();assert(q('#vetAppointmentKind-infectious').checked);
 q('#vetAppointmentPurpose-other').checked=true;q('#vetAppointmentPurpose-other').dispatchEvent(new dom.window.Event('change',{bubbles:true}));assert(!q('.vet-appointment-notify').textContent.includes('Po očkovaní'));q('#vetAppointmentReason').value='fixture reason';
 back.click();next.click();assert.equal(q('#vetAppointmentReason').value,'fixture reason');
 fail=true;save.click();await new Promise(r=>setImmediate(r));assert.equal(writes.length,1);assert(dialog.open);assert.match(dialog.textContent,/nepodarilo uložiť/);
 fail=false;save.click();await new Promise(r=>setTimeout(r,950));assert.equal(writes.length,2);assert.deepEqual(writes[0],writes[1]);assert.equal(writes[1].other_reason,'fixture reason');assert(!('vaccination_type' in writes[1]));assert(!dialog.open);
 assert.match(q('.vet-appointment-details').textContent,/2\. 1\. 2027 10:00/);assert.match(q('.vet-appointment-heading h4').textContent,/Najbližší termín/);
 q('.vet-appointment-edit').click();q('#vetAppointmentOptions button').click();assert.equal(dialog.dataset.appointmentStep,'1');assert.equal(date.value,'2027-01-02');next.click();assert.equal(q('#vetAppointmentReason').value,'fixture reason');
 allowed=false;save.click();await new Promise(r=>setImmediate(r));assert.equal(writes.length,2);editor.dispose();assert.equal(q('#vetAppointmentDialog'),null);
 console.log('PASS actual appointment editor two steps, native validation, draft, copy, failed retry/idempotency and stale scope');
})().catch(e=>{console.error(e);process.exitCode=1;});
