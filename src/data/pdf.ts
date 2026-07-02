import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { PageImage } from "../tools/vision-ai/types";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type LoadedPdf = pdfjs.PDFDocumentProxy;

/** Wide enough for accurate vision extraction, under model image limits. */
const TARGET_RENDER_WIDTH = 1500;

export async function loadPdf(bytes: ArrayBuffer): Promise<LoadedPdf> {
  // pdf.js transfers the buffer to its worker, so hand it a copy —
  // callers keep the original for saving/publishing.
  return pdfjs.getDocument({ data: bytes.slice(0) }).promise;
}

export type RenderedPage = {
  image: PageImage,
  dataUrl: string,
}

export async function renderPage(doc: LoadedPdf, pageNumber: number): Promise<RenderedPage> {
  const page = await doc.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = TARGET_RENDER_WIDTH / baseViewport.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to get 2d context for PDF rendering");

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;

  const dataUrl = canvas.toDataURL("image/png");
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return {
    dataUrl,
    image: {
      pageNumber,
      mediaType: "image/png",
      base64,
      width: canvas.width,
      height: canvas.height,
    },
  };
}
