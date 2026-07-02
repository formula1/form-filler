import { VisionInput } from "../types/vision-input";
import type { PDF } from "./pdf";

const TEXT_SIZE = 10;
const LINE_HEIGHT_SCALE = 1.2; // Standard typographic rule of thumb

export function writeText(input: VisionInput, text: string, pdf: PDF){
  const targetBoxWidth = (input.pdf_location.size.x_pct / 100) * pdf.width;
  const targetBoxHeight = (input.pdf_location.size.y_pct / 100) * pdf.height;
  const ctx = getCtx(TEXT_SIZE);
  const lines = text.split("\n");

  const textDimensions = calculateDimensions(
    lines, ctx, { textSize: TEXT_SIZE, lineHeight: LINE_HEIGHT_SCALE }
  );
  const xRatio = targetBoxWidth/textDimensions.x;
  const yRatio = targetBoxHeight/textDimensions.y;
  const minRatio = Math.min(1.0, xRatio, yRatio);
  pdf.writeTextLines(
    input.pdf_location.location,
    minRatio * TEXT_SIZE,
    minRatio * TEXT_SIZE * LINE_HEIGHT_SCALE,
    lines
  );
}

function getCtx(fontSize: number){
  const offscreen = new OffscreenCanvas(1024, 1024);
  const ctx = offscreen.getContext("2d");
  if(!ctx) throw new Error("Unable to get 2d context");
  ctx.font = `${fontSize}px sans-serif`;
  return ctx;
}


function calculateDimensions(
  wrappedLines: Array<string>,
  ctx: OffscreenCanvasRenderingContext2D,
  { textSize, lineHeight }: {
    textSize: number,
    lineHeight: number,
  }
): { x: number, y: number } {
  let maximumLineWidth = 0;
  for (const line of wrappedLines) {
    const metrics = ctx.measureText(line);
    if (metrics.width > maximumLineWidth) maximumLineWidth = metrics.width;
  }
  
  return {
    x: maximumLineWidth,
    // Factor in line height for a realistic vertical stack size
    y: wrappedLines.length * (textSize * lineHeight)
  };
}
