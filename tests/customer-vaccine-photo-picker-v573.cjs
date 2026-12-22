const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const app=fs.readFileSync('app.js','utf8');
const design=fs.readFileSync('customer-design.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const locale=fs.readFileSync('customer-locale-v409.js','utf8');
const selection=app.slice(app.indexOf('function v105VaccinationPhotoCandidate('),app.indexOf('// Keep unchanged image nodes'));
test('missing camera MIME and supported images reach the existing decoder',async()=>{
  let seen=[];
  const context={window:{},document:{documentElement:{lang:'sk'}},v105DecodeImage:async f=>{seen.push(f);throw Error('fixture decode');}};
  vm.runInNewContext(selection,context);
  for(const file of [{name:'IMG_1234.HEIC',type:''},{name:'camera',type:''},{name:'camera.jpg',type:'application/octet-stream'},{name:'image',type:'image/heic-sequence'},{name:'a.png',type:'image/png'},{name:'a.webp',type:'image/webp'},{name:'a.jpg',type:'image/jpeg'}]){
    await assert.rejects(context.v105PrepareProof(file),/fixture decode/);
  }
  assert.equal(seen.length,7);
});
test('documents and unsupported image formats are refused before any decode',async()=>{
  const context={window:{},document:{documentElement:{lang:'en'}},v105DecodeImage:async()=>assert.fail('called decoder')};
  vm.runInNewContext(selection,context);
  for(const file of [{name:'record.pdf',type:'application/pdf'},{name:'record.PDF',type:''},{name:'record.pdf',type:'image/png'},{name:'record.docx',type:''},{name:'record.jpg',type:'application/pdf'},{name:'anim.gif',type:'image/gif'},{name:'raw.bmp',type:'image/bmp'},{name:'vector.svg',type:'image/svg+xml'}]){
    await assert.rejects(context.v105PrepareProof(file),/PDFs and documents are not supported/);
  }
  assert.equal(context.window.__customerPhotoDecodeV88,undefined);
});
test('all vaccination picker entries announce photo-only formats and Bella preview has the same preflight',()=>{
  assert.match(html,/id="vaccProofFormatsV104">Len fotografie:[^<]*Nie PDF ani dokumenty\./);
  assert.match(html,/id="vaccProofLibraryV104" aria-describedby="vaccProofFormatsV104"[^>]+accept="image\/\*"/);
  assert.match(app,/id="vaccProofEditFormatsV244">Len fotografie:[^<]*Nie PDF ani dokumenty\./);
  assert.match(app,/id="vaccProofEditFileV244" aria-describedby="vaccProofEditFormatsV244"/);
  assert.match(locale,/Photos only:[^"]*No PDFs or documents\./);
  assert.match(design,/id="passportVaccineFile" accept="image\/\*" aria-describedby="passportVaccineFormats"/);
  const change=design.slice(design.indexOf('file.onchange=async()=>'),design.indexOf('photo.onerror=',design.indexOf('file.onchange=async()=>')));
  assert.ok(change.indexOf('v105VaccinationPhotoCandidate(selected)')>=0);
  assert.ok(change.indexOf('v105VaccinationPhotoCandidate(selected)')<change.indexOf('v105BlobToDataUrl(selected)'));
});
