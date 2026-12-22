// Server-only file validation. The browser's declared MIME type is not proof.
import decode, { init } from './jpeg-codec-v1/decode.mjs';
import { DECODER_WASM_BASE64 } from './jpeg-decoder-wasm.ts';
let decoderReady:Promise<void>|undefined;
function prepareDecoder(){return decoderReady ??= WebAssembly.compile(Uint8Array.from(atob(DECODER_WASM_BASE64),c=>c.charCodeAt(0))).then(module=>init(module));}

export const PROFILE_JPEG_BYTES = 1_048_576;
export const VACCINE_JPEG_BYTES = 1_258_291;
const MAX_PIXELS = 3_000_000;
const MAX_SIDE = 2048;
const INVALID = 'Vyberte čitateľnú fotografiu (JPG, PNG alebo fotografiu z fotoaparátu). PDF a iné dokumenty neprijímame.';

export async function verifiedJpeg(value: unknown, limit: number): Promise<Uint8Array> {
  const prefix = 'data:image/jpeg;base64,';
  if (typeof value !== 'string') throw new Error(INVALID);
  if (value.length > prefix.length + Math.ceil(limit / 3) * 4) {
    throw new Error('Fotografia je príliš veľká. Zmenšite ju alebo ju odfoťte znova.');
  }
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[1].length % 4 !== 0) throw new Error(INVALID);
  let bytes: Uint8Array;
  try { bytes = Uint8Array.from(atob(match[1]), c => c.charCodeAt(0)); }
  catch { throw new Error(INVALID); }
  if (bytes.length > limit) throw new Error('Fotografia je príliš veľká. Zmenšite ju alebo ju odfoťte znova.');
  const n = bytes.length;
  if (n < 5 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[n-2] !== 255 || bytes[n-1] !== 217) throw new Error(INVALID);
  try {
    // Canonicalize the JPEG container before decoding; keep only image-coding
    // segments and scan data. Drop ALL application metadata and comments.
    // Normal browser uploads have already been decoded and re-encoded to JPEG.
    // This avoids another lossy encode and excessive CPU for a five-photo batch.
    const clean = scrubJpeg(bytes);
    await prepareDecoder();
    const decoded=await decode(clean.buffer as ArrayBuffer);
    if(!decoded || decoded.width<1 || decoded.height<1 || decoded.width>MAX_SIDE || decoded.height>MAX_SIDE || decoded.width*decoded.height>MAX_PIXELS || decoded.data.length!==decoded.width*decoded.height*4) throw new Error(INVALID);
    return clean;
  } catch { throw new Error(INVALID); }

}

// Parse marker lengths and entropy framing, not merely SOI/EOI magic bytes.
// This accepts baseline and progressive 8-bit raster JPEGs (grayscale/RGB).
function scrubJpeg(input:Uint8Array):Uint8Array {
  const n=input.length, chunks:Uint8Array[]=[input.subarray(0,2)];
  let pos=2, scanned=0, frame=false, segments=0;
  const u16=(i:number)=>input[i]*256+input[i+1];
  while(pos<n && ++segments<=160){
    if(input[pos]!==255)throw new Error(INVALID);
    const start=pos;
    while(pos<n && input[pos]===255)pos++;
    if(pos>=n)throw new Error(INVALID);
    const marker=input[pos++];
    if(marker===217){
      if(!frame||!scanned||pos!==n)throw new Error(INVALID);
      chunks.push(input.subarray(start,pos));
      const output=new Uint8Array(chunks.reduce((sum,c)=>sum+c.length,0));
      let offset=0;for(const c of chunks){output.set(c,offset);offset+=c.length;}
      return output;
    }
    if(pos+2>n)throw new Error(INVALID);
    const length=u16(pos), end=pos+length;
    if(length<2||end>n)throw new Error(INVALID);
    if(marker>=224&&marker<=239||marker===254){pos=end;continue;}
    if(marker===192||marker===193||marker===194){
      if(frame||length<11||input[pos+2]!==8)throw new Error(INVALID);
      const height=u16(pos+3), width=u16(pos+5), components=input[pos+7];
      if(!width||!height||width>MAX_SIDE||height>MAX_SIDE||width*height>MAX_PIXELS||![1,3].includes(components)||length!==8+3*components)throw new Error(INVALID);
      frame=true;
    } else if(marker===218){
      if(!frame||++scanned>20)throw new Error(INVALID);
    } else if(![196,219,221].includes(marker))throw new Error(INVALID);
    chunks.push(input.subarray(start,end));pos=end;
    if(marker===218){
      const scanStart=pos;
      while(pos<n){
        if(input[pos]!==255){pos++;continue;}
        const ff=pos;while(pos<n&&input[pos]===255)pos++;
        if(pos>=n)throw new Error(INVALID);
        const code=input[pos];
        if(code===0||code>=208&&code<=215){pos++;continue;}
        pos=ff;break;
      }
      if(pos===scanStart||pos>=n)throw new Error(INVALID);
      chunks.push(input.subarray(scanStart,pos));
    }
  }
  throw new Error(INVALID);
}

export class BodyLimitError extends Error {}
export async function boundedBody(req: Request, maxBytes: number): Promise<string> {
  const declared = req.headers.get('content-length');
  if (declared !== null && /^\d+$/.test(declared) && Number(declared)>maxBytes) throw new BodyLimitError('Požiadavka je príliš veľká.');
  if (!req.body) return '';
  const reader=req.body.getReader(), decoder=new TextDecoder();
  let total=0;
  const parts:string[]=[];
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>maxBytes){await reader.cancel().catch(()=>{});throw new BodyLimitError('Požiadavka je príliš veľká.');}
      parts.push(decoder.decode(value,{stream:true}));
    }
    parts.push(decoder.decode());
    return parts.join('');
  } finally {reader.releaseLock();}
}
