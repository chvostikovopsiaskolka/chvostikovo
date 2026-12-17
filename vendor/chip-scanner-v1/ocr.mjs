import { createWorker, OEM, PSM } from "tesseract.js";
export async function readPrintedChip(canvas) {
  const local = name => new URL("./ocr/" + name, import.meta.url).href;
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: local("worker.min.js"),
    corePath: local("tesseract-core-lstm.wasm.js"),
    langPath: local("lang"),
    workerBlobURL: false, cacheMethod: "none",
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const { data } = await worker.recognize(canvas);
    return data.text || "";
  } finally { await worker.terminate(); }
}
