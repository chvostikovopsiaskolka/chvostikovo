const fs=require('node:fs');
const guard=require('../../supabase/functions/customer-portal-api/upload-image-guard.ts');
const uploadImageEdgeBindings={...guard, TextDecoder, TextEncoder, AbortSignal, atob};
const syntheticJpeg=fs.readFileSync(require.resolve('../fixtures/upload-jpeg-synthetic-v574.jpg'));
function jpegDataUrl(bytes=syntheticJpeg){return 'data:image/jpeg;base64,'+Buffer.from(bytes).toString('base64');}
module.exports={uploadImageEdgeBindings,syntheticJpeg,jpegDataUrl};
