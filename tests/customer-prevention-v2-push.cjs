const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{stripTypeScriptTypes}=require('node:module');
const dir='supabase/functions/admin-push/',sent=[],queries=[],native=[];let handler,preventionEnabled=false,preventionCurrent=false,vetEnabled=false,vetCurrent=false,gbEnabled=false,gbCurrent=false;
const source=fs.readFileSync(process.env.ADMIN_PUSH_SOURCE||dir+'index.ts','utf8').replace(/^import[^\n]+\n/gm,'');
const helper=fs.readFileSync(dir+'security-v336.ts','utf8').replace(/^export /gm,'');
const ctx={Request,Response,URL,console,crypto,async dispatchNative(message){native.push(message);return {sent:0}},fetch:async(url)=>{const u=new URL(url);queries.push(u.pathname+u.search);
 if(u.pathname.endsWith('/rpc/portal_prevention_push_current_v2'))return Response.json(preventionCurrent);
 if(u.pathname.endsWith('/rpc/portal_vet_appointment_push_current_v1'))return Response.json(vetCurrent);
 if(u.pathname.endsWith('/rpc/portal_gradebook_push_current_v1'))return Response.json(gbCurrent);
 if(u.pathname.endsWith('/rpc/admin_push_runtime_config'))return Response.json({vapid_public_key:'fixture',vapid_private_key:'fixture',webhook_secret:'fixture-secret'});
 if(u.pathname.endsWith('/portal_push_subscriptions')||u.pathname.endsWith('/admin_push_subscriptions'))return Response.json([{endpoint:'https://synthetic.invalid/device',p256dh:'fake',auth:'fake'}]);
 if(u.pathname.endsWith('/portal_conversations'))return Response.json([{id:7}]);
 if(u.pathname.endsWith('/portal_messages')||u.pathname.endsWith('/portal_notifications'))return Response.json([]);
 throw Error('Unexpected query '+u.pathname);
 },webpush:{setVapidDetails(){},async sendNotification(device,payload){sent.push(JSON.parse(payload));}},Deno:{env:{get:k=>({PASSPORT_PREVENTION_V2_REMINDERS_ENABLED:String(preventionEnabled),SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-service',PASSPORT_VET_APPOINTMENT_REMINDERS_ENABLED:String(vetEnabled),GRADEBOOK_PILOT_NOTIFICATIONS_ENABLED:String(gbEnabled)}[k])},serve:h=>handler=h}};
vm.createContext(ctx);vm.runInContext(stripTypeScriptTypes(helper+'\n'+source,{mode:'transform'}),ctx);
(async()=>{
 for(const [enabled,current,type,entity,expected] of [[false,true,'INSERT','dog',0],[true,false,'INSERT','dog',0],[true,true,'UPDATE','dog',0],[true,true,'INSERT','announcement',0],[true,true,'INSERT','dog',1]]){
  preventionEnabled=enabled;preventionCurrent=current;sent.length=0;
  const r=await handler(new Request('https://synthetic.invalid/push',{method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify({table:'portal_notifications',type,record:{id:110,recipient_user_id:'synthetic-user',notification_type:'prevention_repeat',entity_type:entity,entity_id:1,event_key:'prevention:fixture',title:'Private image_data',body:'Private image_data',push_title:'Private image_data',push_body:'Private image_data'}})}));
  assert.equal(r.status,200);assert.equal(sent.length,expected);
  if(expected){assert.equal(sent[0].data.url,'/');assert.ok(!JSON.stringify(sent[0]).includes('image_data'));assert.equal(native.at(-1).audience,'customer');}
 }
 console.log('PASS actual prevention webhook: hard-off, stale/revoked/UPDATE/wrong entity denied, generic customer-only push');
})().catch(e=>{console.error(e);process.exitCode=1});