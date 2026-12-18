// Isolated protocol proposal only. No app import or production transport.
// Replace the in-memory service with an authenticated conversation membership
// check, per-message recipient timestamps and ephemeral typing leases on both clients.
const assert=require('node:assert/strict');

module.exports=async function verifyPrivateChat(browser,page){
  const staff=await browser.newPage({viewport:{width:390,height:700}});
  await staff.setContent('<main style="height:120px;overflow:auto"></main><textarea></textarea><button>Send</button><output></output>');
  const rows=[],receipts=new Map(),lease=new Map(),signals=[];
  const pair={owner:'staff',staff:'owner'};
  const receive=(actor,kind,ids)=>{
    assert(pair[actor]);
    const messages=ids.map(id=>rows.find(m=>m.id===id&&m.sender_role===(actor==='owner'?'staff':'customer')&&m.conversation_id===7));
    assert(messages.every(Boolean),'reject unknown ID, self or wrong conversation');
    for(const {id} of messages){
      const state=receipts.get(id)||{};
      if(kind==='seen')assert(state.delivered,'must reach the recipient first');
      state[kind]??=Date.now();receipts.set(id,state);
    }
  };
  const last=actor=>{
    const row=rows.slice().reverse().find(m=>m.sender_role===(actor==='owner'?'customer':'staff'));
    const r=receipts.get(row?.id);
    return r?.seen?'Videné':r?.delivered?'Doručené':row?'Odoslané':'';
  };
  const write=(role,body)=>{
    const row={id:rows.length+1,conversation_id:7,body,sender_role:role,created_at:new Date().toISOString()};
    rows.push(row);return row;
  };
  let release;
  const held=new Promise(resolve=>release=resolve);
  await page.exposeFunction('saveSynthetic',async body=>{await held;return write('customer',body)});
  await page.evaluate(()=>{
    state.data.messages=[];state.data.conversation_id=7;renderMessages();
    window.__bulkReads=0;
    const original=api;
    api=async p=>{
      if(p.action==='mark_messages_read'){window.__bulkReads++;return {}}
      if(p.action!=='send_message')return original(p);
      if(!navigator.onLine)throw Error('offline');
      return {data:{conversation_id:7,message:await window.saveSynthetic(p.message)}};
    };
  });
  await page.locator('#customerMessagesV363').click();
  const thread=page.locator('#supportMessageThreadV52'),field=page.locator('#supportMessageBodyV52'),send=page.locator('#supportMessageSend');
  const sent=thread.locator('.mine small').filter({hasText:'Odoslané'});
  await page.context().setOffline(true);
  await field.fill('Test 1');await send.click();
  assert.equal(await sent.count(),0);assert.equal(rows.length,0);
  await page.context().setOffline(false);await send.click();
  assert.equal(await sent.count(),0);release();
  await sent.waitFor();
  await field.fill('Test 2');await send.click();
  await thread.locator('.mine').nth(1).waitFor();
  assert.equal(await sent.count(),1);
  assert.match(await thread.locator('.mine').last().innerText(),/Odoslané/);
  assert.equal(last('owner'),'Odoslané');
  const visibleIds=container=>{
    if(document.hidden||!navigator.onLine)return [];
    const box=container.getBoundingClientRect();
    return [...container.querySelectorAll('[data-message-id]')].filter(el=>{
      const r=el.getBoundingClientRect();
      return r.height>0&&r.top>=Math.max(0,box.top)&&r.bottom<=Math.min(innerHeight,box.bottom)&&
        el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }).map(el=>Number(el.dataset.messageId));
  };
  const received=await staff.evaluate(messages=>messages.map(m=>{
    const el=document.createElement('p');el.dataset.messageId=m.id;el.textContent=m.body;
    document.querySelector('main').append(el);return m.id;
  }),rows);
  receive('staff','delivered',received);
  assert.equal(last('owner'),'Doručené');
  receive('staff','seen',await staff.locator('main').evaluate(visibleIds));
  assert.equal(last('owner'),'Videné');
  assert.throws(()=>receive('owner','seen',[2]));
  assert.throws(()=>receive('other','delivered',[2]));
  assert.throws(()=>receive('staff','seen',[200]));

  // The sender is bound by the session, never accepted in the event.
  const typingFor=(actor,conversation,now=Date.now())=>conversation===7&&pair[actor]&&lease.get(pair[actor])>now?'Chvostíkovo píše…':'';
  await staff.exposeFunction('signal',active=>{
    assert.equal(typeof active,'boolean');signals.push(active);
    if(active)lease.set('staff',Date.now()+5000);else lease.delete('staff');
  });
  await staff.exposeFunction('postReply',body=>write('staff',body));
  await staff.evaluate(()=>{
    const input=document.querySelector('textarea');let timer;
    const stop=()=>{clearTimeout(timer);return window.latestSignal=window.signal(false).then(()=>{window.inactive=true})};
    input.oninput=()=>{
      if(!input.value.trim()||document.hidden||!navigator.onLine)return stop();
      clearTimeout(timer);window.inactive=false;window.latestSignal=window.signal(true);timer=setTimeout(stop,400);
    };
    document.onvisibilitychange=()=>{if(document.hidden)stop()};
    window.onoffline=stop;window.onpagehide=stop;
    document.querySelector('button').onclick=async()=>{
      await window.postReply(input.value);await stop();input.value='';
    };
  });
  const reply=staff.locator('textarea');
  await reply.fill('Draft');await staff.evaluate(()=>window.latestSignal);
  assert.equal(typingFor('owner',7),'Chvostíkovo píše…');
  assert.equal(typingFor('other',7),'');assert.equal(typingFor('owner',8),'');
  assert.equal(typingFor('owner',7,Date.now()+6000),'');
  assert.equal(rows.length,2);
  await staff.waitForFunction(()=>window.inactive);assert.equal(typingFor('owner',7),'');
  await reply.fill('Pause');await staff.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return window.latestSignal});
  assert.equal(typingFor('owner',7),'');
  await reply.fill('Reply');await staff.locator('button').click();
  await staff.waitForFunction(()=>!document.querySelector('textarea').value);
  assert.equal(typingFor('owner',7),'');assert.equal(signals.every(x=>typeof x==='boolean'),true);
  assert.equal(last('staff'),'Odoslané');
  const show=()=>page.evaluate(messages=>{state.data.messages=messages;renderMessages()},rows);
  await show();
  await thread.locator('[data-message-id="3"]').waitFor();
  receive('owner','delivered',[3]);assert.equal(last('staff'),'Doručené');
  await thread.locator('[data-message-id="3"]').scrollIntoViewIfNeeded();
  const seen=(await thread.evaluate(visibleIds)).filter(id=>id===3);
  assert.deepEqual(seen,[3]);
  // Capture before the arrival. Never expand a read to the conversation.
  await page.locator('#supportChatCloseV52').click();
  write('staff','New unseen');await show();
  receive('owner','delivered',[4]);receive('owner','seen',seen);
  assert(receipts.get(3).seen);assert(!receipts.get(4).seen);
  assert.equal(last('staff'),'Doručené');
  assert.deepEqual(await thread.evaluate(visibleIds),[]);
  assert.equal(await page.evaluate(()=>window.__bulkReads),0);
  assert.doesNotMatch(await thread.textContent(),/Doručené|Videné|píše…/);
  await staff.close();
  console.log('PASS saved-only outgoing + isolated two-party receipt/typing proposal');
};
