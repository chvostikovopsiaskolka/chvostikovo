import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './security-edge-source-v336.mjs';

// Capture the catalogued trigger conditions and full NEW row. Outbound HTTP and
// devices are fixtures. The dispatched body goes to the real Edge push handler.
export async function passportReviewDispatch(db){
  await db.exec(`
    create table private.fixture_review_dispatch(id bigint generated always as identity primary key,body jsonb not null);
    create function private.fixture_dispatch_vaccine_review() returns trigger language plpgsql as $$
    begin
      insert into private.fixture_review_dispatch(body)
        values(jsonb_build_object('table',TG_TABLE_NAME,'type',TG_OP,'record',to_jsonb(new)));
      return new;
    end $$;
    create trigger fixture_review_dispatch_insert
      after insert on public.portal_vaccination_review_events_v234 for each row
      when (new.review_status='pending') execute function private.fixture_dispatch_vaccine_review();
    create trigger fixture_review_dispatch_update
      after update of created_at on public.portal_vaccination_review_events_v234 for each row
      when (new.review_status='pending' and old.created_at is distinct from new.created_at)
      execute function private.fixture_dispatch_vaccine_review();
  `);
  const base='https://synthetic-push.invalid';
  const sent=[],queries=[];
  let handler;
  vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('admin-push'),{mode:'transform'}),{
    Request,Response,URL,console,crypto,async dispatchNative(){return {sent:0,removed:0};},
    Deno:{env:{get:key=>({SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:'synthetic-service'}[key])},serve:fn=>{handler=fn;}},
    webpush:{setVapidDetails(){},async sendNotification(device,body){sent.push(JSON.parse(body));}},
    fetch:async url=>{
      const parsed=new URL(url);
      assert.equal(parsed.origin,base);
      const resource=parsed.pathname.split('/').at(-1);
      queries.push(resource);
      if(resource==='admin_push_runtime_config')return Response.json({vapid_public_key:'fixture',vapid_private_key:'fixture',webhook_secret:'fixture-secret'});
      if(resource==='dogs')return Response.json([{name:'Synthetic Dog'}]);
      if(resource==='admin_push_subscriptions')return Response.json([{id:1,endpoint:base+'/device',p256dh:'fixture',auth:'fixture'}]);
      assert.equal(resource,'portal_vaccination_review_events_v234');
      assert.equal(parsed.searchParams.get('passport_upload_id'),'is.null','legacy push grouping must exclude pilot rows');
      const {rows}=await db.query(`select id,review_status from public.portal_vaccination_review_events_v234
        where dog_id=$1 and created_at=$2 and passport_upload_id is null order by id`,
       ['dog_id','created_at'].map(key=>parsed.searchParams.get(key).slice(3)));
      return Response.json(rows);
    },
  });
  const history=async()=>(await db.query('select body from private.fixture_review_dispatch order by id')).rows.map(row=>row.body);
  const deliver=async body=>{
    const res=await handler(new Request(base+'/webhook',{
      method:'POST',headers:{'x-push-secret':'fixture-secret'},body:JSON.stringify(body),
    }));
    assert.equal(res.status,200);
  };
  return {history,deliver,sent,queries};
}
