import { chipCandidates } from "./number.mjs";
const maxPhoto = 12 * 1024 * 1024;
function readDataUrl(file) {
  return new Promise((resolve,reject) => {
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.onabort=()=>reject(new Error("Photo read aborted"));
    reader.readAsDataURL(file);
  });
}
export async function scanChipPhoto(photo) {
  if(!(photo instanceof Blob)||photo.size===0||photo.size>maxPhoto)throw Error("Unsupported photo size");
  const image=new Image(), canvas=document.createElement("canvas");
  try {
    image.src=await readDataUrl(photo);
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw Error("Empty photo");
    const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const surface=canvas.getContext("2d",{alpha:false});
    if(!surface)throw Error("Photo canvas unavailable");
    surface.fillStyle="#fff";surface.fillRect(0,0,canvas.width,canvas.height);
    surface.drawImage(image,0,0,canvas.width,canvas.height);
    const {decodeBarcode}=await import("./barcode.mjs");
    const code=decodeBarcode(canvas);
    if(/^[0-9]{15}$/.test(code))return code;
    const {readPrintedChip}=await import("./ocr.mjs");
    const candidates=chipCandidates((await readPrintedChip(canvas)).split(/\r?\n/));
    return candidates.length===1 ? candidates[0] : null;
  } finally {image.removeAttribute("src");canvas.width=canvas.height=0;}
}
