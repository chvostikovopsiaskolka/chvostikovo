import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {securityEdgeSourceV336} from './helpers/security-edge-source-v336.mjs';
import {uploadImageEdgeBindings,syntheticJpeg,jpegDataUrl} from './helpers/upload-image-edge-fixture.cjs';
const env={SUPABASE_URL:'https://synthetic.invalid',SUPABASE_SERVICE_ROLE_KEY:'synthetic-secret',PASSPORT_VACCINE_PILOT_USER_ID:'owner',PASSPORT_VACCINE_PILOT_DOG_ID:'1',PASSPORT_VACCINE_PILOT_WRITES_ENABLED:'true'};
let handler;
let storageWrites=0,dbWrites=0,failUpload=false, proofs=[], uploaded=[];
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s});
const fetch=async (url, opts={})=>{const u=new URL(String(url));assert.equal(u.origin,'https://synthetic.invalid');const p=u.pathname,m=opts.method??'GET',body=typeof opts.body==='string'?JSON.parse(opts.body):opts.body;
 if(p==='/auth/v1/user'){const token=new Headers(opts.headers).get('authorization');return token==='Bearer expired'?json({},401):json({id:token==='Bearer staff'?'staff':'owner',email:'synthetic@example.invalid',email_confirmed_at:'2026-01-01'})}
 if(p.includes('/storage/v1/object/sign/'))return json({signedURL:'/object/sign/synthetic?token=fixture'});
 if(p.includes('/storage/v1/object/')){if(m==='POST'){storageWrites++;if(failUpload)return new Response('synthetic fail',{status:503});uploaded.push(Uint8Array.from(body));assert.match(p,/\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.jpg$/);assert.equal(new Headers(opts.headers).get('content-type'),'image/jpeg');} return json({Key:'fixture'})}
 const t=p.split('/').at(-1);
 if(t==='consume_request_limit_v336'||t==='portal_customer_access_allowed_v336')return json(true);
 if(t==='staff')return json(u.searchParams.get('user_id')==='eq.staff'?[{user_id:'staff'}]:[]);
 if(t==='customer_owner_links')return json([{owner_id:10,allowed_dog_ids:[1]}]);
 if(t==='dogs'){if(m==='PATCH')dbWrites++;return json([{id:1,owner_id:10,name:'Synthetic dog',active:true,photo_path:null}])}
 if(t==='customer_profiles')return json([{user_id:'owner',status:'active'}]);
 if(t==='portal_passport_vaccine_detail')return json({pending_until:null});
 if(t==='vaccination_proofs'){if(m==='POST'){dbWrites++;const rows=body.map((x,i)=>({...x,id:proofs.length+i+1}));proofs.push(...rows);return json(rows)}if(m==='DELETE'){dbWrites++;return json([])}return json(proofs);}
 if(t==='app_settings'||t==='customer_dog_photos'){if(m==='POST')dbWrites++;return json([])}
 return json([]);
};
vm.runInNewContext(stripTypeScriptTypes(securityEdgeSourceV336('customer-portal-api')),{
 ...uploadImageEdgeBindings,Deno:{env:{get:key=>env[key]},serve:fn=>handler=fn},
 fetch,Request,Response,URL,URLSearchParams,crypto,Uint8Array,console,
});
const metadata=Buffer.from('SYNTHETIC TEST COMMENT');
const tag=Buffer.from([255,254,0,metadata.length+2]);
const good=jpegDataUrl(Buffer.concat([syntheticJpeg.subarray(0,2),tag,metadata,syntheticJpeg.subarray(2)]));
const rejected=['','data:application/pdf;base64,AAAA'];
const post=async(token,body)=>{const r=await handler(new Request('https://synthetic.invalid',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,data:await r.json()}};
const routes=[['owner','upload_dog_photo',{dog_id:1,photo_scope:'account'}],['owner','upload_vaccination_proofs',{dog_id:1,append:false}],['staff','admin_upload_chat_photo',{}],['owner','upload_passport_vaccine_proof',{dog_id:1,vaccination_type:'rabies'}]];
for(const [token,action,fields] of routes){
 const input=photo=>({action,...fields,...(action==='upload_vaccination_proofs'?{images:[photo]}:{image_data:photo})});
 const prev=storageWrites,prevDb=dbWrites;
 for(const photo of rejected){
  assert.equal((await post(token,input(photo))).status,400,action);
  assert.equal(storageWrites,prev);assert.equal(dbWrites,prevDb);
 }
 const r=await post(token,input(good));
 assert.equal(r.status,200,action+JSON.stringify(r.data));
 assert.equal(storageWrites,prev+1);
 assert.equal(Buffer.from(uploaded.at(-1)).includes(metadata),false);
}
{
 const prev=storageWrites,prevDb=dbWrites;
 assert.equal((await post('owner',{action:'upload_dog_photo',dog_id:2,image_data:good})).status,400);
 assert.equal((await post('owner',{action:'admin_upload_chat_photo',image_data:good})).status,403);
 assert.equal((await post('expired',{action:'upload_dog_photo',dog_id:1,image_data:good})).status,401);
 assert.equal((await post('owner',{action:'upload_vaccination_proofs',dog_id:1,images:[good,rejected[1]],append:false})).status,400);
 assert.equal(storageWrites,prev);assert.equal(dbWrites,prevDb);
 const result=await post('owner',{action:'upload_vaccination_proofs',dog_id:1,images:Array(5).fill(good),append:false});
 assert.equal(result.status,200,JSON.stringify(result.data));
 assert.equal(storageWrites,prev+5);
 assert(uploaded.slice(-5).every(b=>!Buffer.from(b).includes(metadata)));
 const audit=await handler(new Request('https://synthetic.invalid',{method:'POST',headers:{authorization:'Bearer owner','content-length':'9000001'},body:'{}'}));
 assert.equal(audit.status,413);
 assert.equal(storageWrites,prev+5);
}
console.log('PASS real Edge four photo routes: owned, staff, expired and foreign scope; wrong type, empty, metadata, one and five photos, mixed rejection and read cap.');
