const fs=require('fs'),assert=require('assert/strict');
const {fixture,tick,row}=require('./shared-v244/customer-dom-fixture.cjs');
(async()=>{
 for(const dogs of [1,2]){
  const f=await fixture('',dogs);try{
   f.login();await f.run('loadAnnouncements(true)');f.click('menuBulletinV229');await tick();
   assert.match(f.w.document.getElementById('customerBulletinHistoryV229').textContent,/Zatiaľ nemáte žiadne oznamy/);
   f.setNotices(Array.from({length:10},(_,i)=>row(i+1)).concat(row(11,{active:false}),row(12,{valid_from:'2099-01-01'})));
   await f.run('loadAnnouncements(true)');assert.equal(f.w.document.getElementById('customerAnnouncementsCountV363').textContent,'10');
   assert.equal(f.w.document.querySelectorAll('.customer-bulletin-history-row-v229').length,10,'all ten, including expired, no draft/future');
   assert.equal(f.reads.size,0,'opening list does not mark anything read');
   const before=f.calls.length;await Promise.all([f.run('loadAnnouncements()'),f.run('loadAnnouncements()')]);assert.equal(f.calls.length,before,'cached list entry adds no requests');
   assert.equal(f.w.document.querySelectorAll('.customer-notice-thumb-v363 svg').length,10);
   f.w.document.querySelector('[data-announcement-id="1"]').click();await tick();assert(f.visible('customerBulletinArticleV229'));assert.equal(f.reads.size,1);
   assert.equal(f.w.document.getElementById('customerAnnouncementsCountV363').textContent,'9');
   assert.match(f.w.document.getElementById('customerBulletinArticleV229').textContent,/Entire notice text 1/);
   f.w.history.back();await tick(80);assert(f.visible('customerBulletinHistoryV229'));assert(!f.visible('customerBulletinArticleV229'));
   assert.equal(f.w.document.querySelectorAll('.customer-bulletin-new-v229').length,9);
   f.failReads(true);f.w.document.querySelector('[data-announcement-id="2"]').click();await tick();assert.equal(f.w.document.getElementById('customerAnnouncementsCountV363').textContent,'9','failed receipt stays unread');
   f.w.document.querySelector('#customerBulletinArticleV229 button').click();await tick(80);
   f.w.document.querySelector('#customerBulletinHistoryV229 button').click();await tick(80);assert(!f.visible('customerBulletinHistoryV229'));assert(!f.w.document.getElementById('appView').inert);
   // Resume re-reads the same per-user receipts without a new connection or poller.
   f.failReads(false);f.reads.add(2);f.run('document.dispatchEvent(new Event("visibilitychange"))');await tick();assert.equal(f.w.document.getElementById('customerAnnouncementsCountV363').textContent,'8');
   f.run('updateUnread()');assert.equal(f.w.document.getElementById('customerMessagesCountV363').textContent,'1');assert(!f.visible('supportChatModalV52'),'normal icon entry never opens chat');
   f.run(`globalThis.messageWrites=[];api=async body=>{messageWrites.push(body);return true;}`);f.click('customerMessagesV363');await tick(80);
   assert(f.visible('supportChatModalV52'));assert(f.w.document.getElementById('supportMessageThreadV52').textContent.includes('Private synthetic message'));
   assert.equal(f.run('messageWrites.filter(x=>x.action==="mark_messages_read").length'),1);assert(f.w.document.getElementById('customerMessagesCountV363').classList.contains('hidden'));
   f.run(`state.data.messages.push({id:2,sender_role:'staff',read_at:null,body:'Incoming',created_at:'2026-01-01'});renderMessages();`);await tick();assert.equal(f.run('messageWrites.length'),2);
   f.click('supportChatCloseV52');f.run(`state.data.messages.push({id:3,sender_role:'staff',read_at:null,body:'Unread',created_at:'2026-01-01'});renderMessages();updateUnread();`);await tick();assert.equal(f.run('messageWrites.length'),2);assert.equal(f.w.document.getElementById('customerMessagesCountV363').textContent,'1');
   f.run('clearSession()');assert(f.w.document.getElementById('customerAnnouncementsCountV363').classList.contains('hidden'));
   assert.deepEqual(f.errors,[]);console.log('PASS inbox',dogs,'dogs: ten/expired/future/inactive/empty/read-only-detail/failure/resume/chat/realtime/logout');
  }finally{f.w.close();}
 }
 for(const mode of ['messages','announcement','other-account','wrong-conversation','icon']){
  const q=mode==='icon'?'':'?open='+(mode==='announcement'?'announcement&announcement=1':'messages&conversation='+(mode==='wrong-conversation'?99:7))+'&recipient='+(mode==='other-account'?'other-user':'synthetic-user');
  const f=await fixture(q);try{
   assert(!f.visible('supportChatModalV52'));assert(f.w.location.search===q,'target survives unauthenticated startup');
   f.setNotices([row(1)]);f.login();await f.run('loadAnnouncements(true)');f.run('document.dispatchEvent(new Event("customer-onboarding-ready-v358"))');await tick(90);
   assert.equal(f.visible('supportChatModalV52'),mode==='messages',mode);assert.equal(f.visible('customerBulletinArticleV229'),mode==='announcement',mode);
   if(mode!=='icon')assert(!f.w.location.search.includes('open='),'consumed once');
   if(mode==='announcement'){f.w.document.querySelector('#customerBulletinArticleV229 button').click();await tick(80);assert(!f.w.location.search.includes('open='),'back entry cannot restore consumed push');f.run('document.dispatchEvent(new Event("visibilitychange"))');await tick();assert(!f.visible('customerBulletinArticleV229'),'resume never replays consumed push');}
   assert.deepEqual(f.errors,[]);console.log('PASS notification target through login',mode);
  }finally{f.w.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
