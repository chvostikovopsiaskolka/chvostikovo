const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{stripTypeScriptTypes}=require('node:module');
const dir='supabase/functions/admin-push/',sent=[],queries=[],native=[];let handler,vetEnabled=false,vetCurrent=false,gbEnabled=false,gbCurrent=false,countEnabled=false,reviewEnabled=false,reviewCurrent=false,summary=null;
const source=fs.readFileSync(process.env.ADMIN_PUSH_SOURCE||dir+'index.ts','utf8').replace(/^import[^\n]+\n/gm,'');
const helper=fs.readFileSync(dir+'security-v336.ts','utf8').replace(/^export /gm,'');
const ctx={Request,Response,URL,console,crypto,async dispatchNative(message){native.push(message);return {sent:0}},fetch:async(url)=>{const u=new URL(url);queries.push(u.pathname+u.search);
 if(u.pathname.endsWith('/rpc/portal_vet_appointment_push_current_v1'))return Response.json(vetCurrent);
 if(u.pathname.endsWith('/rpc/portal_gradebook_push_current_v1'))return Response.json(gbCurrent);
 if(u.pathname.endsWith('/rpc/portal_gradebook_push_summary_v3'))return Response.json(summary);
 if(u.pathname.endsWith('/rpc/admin_gradebook_review_push_current_v3'))return Response.json(reviewCurrent);
 if(u.pathname.endsWith('/rpc/admin_push_runtime_config'))return Response.json({vapid_public_key:'fixture',vapid_private_key:'fixture',webhook_secret:'fixture-secret'});
 if(u.pathname.endsWith('/portal_push_subscriptions')||u.pathname.endsWith('/admin_push_subscriptions'))return Response.json([{endpoint:'https://synthetic.invalid/device',p256dh:'fake',auth:'fake'}]);
 if(u.pathname.endsWith('/portal_conversations'))return Response.json([{id:7}]);
 if(u.pathname.endsWith('/portal_messages')||u.pathname.endsWith('/portal_notifications'))return Response.json([]);
 throw Error('Unexpected query '+u.pathname);
 },webpush:{setVapidDetails(){},async sendNotification(device,payload){sent.push(JSON.parse(payload));}},Deno:{env:{get:k=>({SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-service',PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED:String(vetEnabled),GRADEBOOK_PILOT_NOTIFICATIONS_ENABLED:String(gbEnabled),GRADEBOOK_DEFAULT_BEES_PUSH_ENABLED:String(countEnabled),GRADEBOOK_REVIEW_REMINDER_PILOT_ENABLED:String(reviewEnabled)}[k])},serve:h=>handler=h}};
vm.createContext(ctx);vm.runInContext(stripTypeScriptTypes(helper+'\n'+source,{mode:'transform'}),ctx);
(async()=>{
 for(const [type,entity,id,expected] of [['staff_message_customer','conversation',7,'/?open=messages&conversation=7&recipient=synthetic-user'],['announcement_push','announcement',9,'/?open=announcement&announcement=9&recipient=synthetic-user'],['staff_message_customer','conversation',-1,'/'],['staff_message_customer','announcement',9,'/'],['dog_approved','dog',1,'/'],['customer_message_admin','conversation',7,'/']]){
  sent.length=0;const r=await handler(new Request('https://synthetic.invalid/push',{method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify({table:'portal_notifications',type:'INSERT',record:{id:99,recipient_user_id:'synthetic-user',notification_type:type,entity_type:entity,entity_id:id,title:'Synthetic title',body:'https://untrusted.invalid'}})}));
  assert.equal(r.status,200);assert.equal(sent.length,1,'one push per device');assert.equal(sent[0].data.url,expected);assert.equal(sent[0].tag,'portal-99');assert.equal(native.at(-1).audience,type==='customer_message_admin'?'admin':'customer');
 }
 for(const [body,expected] of [['Dobrý deň, zajtrajšiu návštevu Belly máme potvrdenú. Tešíme sa na ňu! 🐾','Dobrý deň, zajtrajšiu návštevu Belly máme potvrdenú. Tešíme sa na ňu! 🐾'],['  ahoj'+String.fromCharCode(10)+' svet  ','ahoj svet'],['','Máte novú správu od Chvostíkova.'],[null,'Máte novú správu od Chvostíkova.'],[{},'Máte novú správu od Chvostíkova.'],['🐾'.repeat(250),'🐾'.repeat(240)+'…']]){
  sent.length=0;const r=await handler(new Request('https://synthetic.invalid/push',{method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify({table:'portal_notifications',type:'INSERT',record:{id:100,recipient_user_id:'synthetic-user',notification_type:'staff_message_customer',entity_type:'conversation',entity_id:7,title:'old title',push_body:'unrelated override',body}})}));
  assert.equal(r.status,200);assert.equal(sent.length,1);assert.equal(sent[0].title,'Chvostíkovo');assert.equal(sent[0].body,expected);assert.equal(sent[0].data.url,'/?open=messages&conversation=7&recipient=synthetic-user');
 }
 for(const [enabled,current,type,expected] of [[false,true,'vet_appointment_before',null],[true,false,'vet_appointment_before',null],[true,true,'vet_appointment_before','/?open=vet-appointment&dog=1&section=vet&notice=110&recipient=synthetic-user'],[true,true,'vet_appointment_vaccination','/?open=vet-appointment&dog=1&section=vaccines&notice=110&recipient=synthetic-user']]){
  vetEnabled=enabled;vetCurrent=current;sent.length=0;const r=await handler(new Request('https://synthetic.invalid/push',{method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify({table:'portal_notifications',type:'INSERT',record:{id:110,recipient_user_id:'synthetic-user',notification_type:type,entity_type:'dog',entity_id:1,event_key:'vet-appointment:fixture',title:'Private in-app title',body:'Private in-app body',push_title:'Chvostíkovo',push_body:'Máte pripomienku k preukazu psíka.'}})}));assert.equal(r.status,200);assert.equal(sent.length,expected?1:0);if(expected){assert.equal(sent[0].data.url,expected);assert.equal(sent[0].title,'Chvostíkovo');assert.equal(sent[0].body,'Máte pripomienku k preukazu psíka.');}
 }
 const dispatchGradebook=async (enabled,current,type='INSERT',entity='gradebook_visit',id=42)=>{
  gbEnabled=enabled;gbCurrent=current;sent.length=0;
  const r=await handler(new Request('https://synthetic.invalid/push',{method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify({table:'portal_notifications',type,record:{id:110,recipient_user_id:'synthetic-user',notification_type:'gradebook_entry',entity_type:entity,entity_id:id,event_key:'gradebook:'+id,title:'Private title',body:'Private note',push_title:'Private title',push_body:'Private note'}})}));
  assert.equal(r.status,200);return sent.length;
 };
 assert.equal(await dispatchGradebook(false,true),0);assert.equal(await dispatchGradebook(true,false),0);assert.equal(await dispatchGradebook(true,true,'UPDATE'),0);assert.equal(await dispatchGradebook(true,true,'INSERT','dog'),0);assert.equal(await dispatchGradebook(true,true,'INSERT','gradebook_visit',-1),0);
 assert.equal(await dispatchGradebook(true,true),1);assert.equal(sent[0].title,'Zápis do žiackej knižky');const generic=sent[0].body;assert.equal(generic,'V žiackej knižke pribudol zápis z dnešnej návštevy. Pozrite si, ako sa vášmu psíkovi darilo.');assert.doesNotMatch(generic,/private|včiel|prasiat|[0-9]/i);assert.equal(sent[0].data.url,'/?open=gradebook&visit=42&recipient=synthetic-user');

 countEnabled=true;summary={bees:7,pigs:1};assert.equal(await dispatchGradebook(true,true),1);assert.equal(sent[0].body,generic);assert(!sent[0].body.includes('Private note'));assert.equal(await dispatchGradebook(true,false),0);
 summary={bees:8,pigs:0};assert.equal(await dispatchGradebook(true,true),1);assert.equal(sent[0].body,generic);
 summary={bees:-1,pigs:1};assert.equal(await dispatchGradebook(true,true),1);assert.equal(sent[0].body,generic);
 const variants=new Map();for(let i=40;i<55;i++){assert.equal(await dispatchGradebook(true,true,'INSERT','gradebook_visit',i),1);assert.equal(sent[0].title,'Zápis do žiackej knižky');assert.doesNotMatch(sent[0].body,/private|včiel|prasiat|[0-9]/i);assert.equal(sent[0].data.url,'/?open=gradebook&visit='+i+'&recipient=synthetic-user');assert.equal(native.at(-1).body,sent[0].body);variants.set(i,sent[0].body);}
 assert.deepEqual([...new Set(variants.values())],[generic],'one approved universal copy across eligible events');
 for(const [i,body] of variants){assert.equal(await dispatchGradebook(true,true,'INSERT','gradebook_visit',i),1);assert.equal(sent[0].body,body,'stable copy for the same event');}
 assert(!queries.some(q=>q.includes('/rpc/portal_gradebook_push_summary_v3')),'never fetch or expose grade counts for customer push');
 const review=async(enabled,current,schema='private',type='INSERT')=>{reviewEnabled=enabled;reviewCurrent=current;sent.length=0;const r=await handler(new Request('https://synthetic.invalid/push',{method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify({table:'gradebook_review_notice_v3',schema,type,record:{id:123,recipient_user_id:'synthetic-staff',body:'private text'}})}));assert.equal(r.status,200);return sent.length;};
 assert.equal(await review(false,true),0);assert.equal(await review(true,false),0);assert.equal(await review(true,true,'public'),0);assert.equal(await review(true,true,'private','UPDATE'),0);assert.equal(await review(true,true),1);assert.equal(native.at(-1).audience,'admin');assert.equal(native.at(-1).recipientUserId,'synthetic-staff');assert.equal(native.at(-1).ttl,900);assert.equal(sent[0].data.url,'/?workspace=chvostikovo&open=gradebook');assert.equal(native.at(-1).adminUrl,'/?workspace=chvostikovo&open=gradebook');assert(!sent[0].body.includes('private text'));
 const handlers={},navigations=[],opens=[];
 const self={location:{origin:'https://app.fixture'},navigator:{},addEventListener:(k,f)=>handlers[k]=f,clients:{matchAll:async()=>[],openWindow:async url=>opens.push(url)},registration:{showNotification:async()=>{}}};
 vm.runInNewContext(fs.readFileSync(process.env.SW_SOURCE||'sw.js','utf8'),{self,URL,Response,Headers,console});
 async function click(url){let pending;handlers.notificationclick({notification:{data:{url},close(){}},waitUntil:p=>pending=p});await pending;}
 await click('/?open=messages&conversation=7');assert.equal(opens.at(-1),'https://app.fixture/?open=messages&conversation=7');
 self.clients.matchAll=async()=>[{url:'https://app.fixture/',focus:async()=>{},navigate:async url=>navigations.push(url)}];
 await click('/?open=announcement&announcement=9');assert.equal(navigations.at(-1),'https://app.fixture/?open=announcement&announcement=9');assert.equal(opens.length,1);
 await click('https://untrusted.invalid/');assert.equal(navigations.at(-1),'https://app.fixture/');
 console.log('PASS assembled webhook dispatch: one push, correct customer/account target, preserved admin routing; SW cold/warm and same-origin guard');
})().catch(e=>{console.error(e);process.exitCode=1});
