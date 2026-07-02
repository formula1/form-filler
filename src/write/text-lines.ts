import { VisionInput } from "../types/vision-input";
import type { PDF } from "./pdf";

const TEXT_SIZE = 10;
const LINE_HEIGHT_SCALE = 1.2; // Standard typographic rule of thumb

export function writeTextLines(input: VisionInput, text: string, pdf: PDF){
  const targetBoxWidth = (input.pdf_location.size.x_pct / 100) * pdf.width;
  const targetBoxHeight = (input.pdf_location.size.y_pct / 100) * pdf.height;
  const ctx = getCtx(TEXT_SIZE);
  let lowFs = 4; // Absolute minimum readable font size
  let highFs = 10; // Maximum ideal font size (TEXT_SIZE)
  let optimalFontSize = lowFs;
  let optimalLines: string[] = [text];

  // Binary search loop to converge on the absolute maximum font size that fits the box
  while (lowFs <= highFs) {
    const midFs = Math.floor((lowFs + highFs) / 2);
    ctx.font = `${midFs}px sans-serif`;

    // 1. Calculate wrapping layout at this tentative font size
    const currentLines = wrapTextIntoLines(text, targetBoxWidth, ctx);
    
    // 2. Compute visual dimensions
    const dims = calculateDimensions(currentLines, ctx, { 
      textSize: midFs, 
      lineHeight: LINE_HEIGHT_SCALE 
    });

    // 3. Check boundaries
    if (dims.x <= targetBoxWidth && dims.y <= targetBoxHeight) {
      // It fits! Save this layout as our current best option, 
      // then try a larger font size to see if we can fill the box better.
      optimalFontSize = midFs;
      optimalLines = currentLines;
      lowFs = midFs + 1;
    } else {
      // It overflows. Shrink our upper boundary to find a size that fits.
      highFs = midFs - 1;
    }
  }
  pdf.writeTextLines(
    input.pdf_location.location,
    optimalFontSize,
    optimalFontSize * LINE_HEIGHT_SCALE,
    optimalLines
  );
}

function getCtx(fontSize: number){
  const offscreen = new OffscreenCanvas(1024, 1024);
  const ctx = offscreen.getContext("2d");
  if(!ctx) throw new Error("Unable to get 2d context");
  ctx.font = `${fontSize}px sans-serif`;
  return ctx;
}


function wrapTextIntoLines(
  text: string, maxWidth: number, ctx: OffscreenCanvasRenderingContext2D
): string[] {
  const resultLines: string[] = [];
  
  // Respect raw structural paragraphs entered by the user first
  const sourceParagraphs = text.split("\n");

  for (const paragraph of sourceParagraphs) {
    const words = paragraph.split(" ");
    let currentLine = words[0] || "";

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const testLine = currentLine + " " + word;
      const testWidth = ctx.measureText(testLine).width;

      if (testWidth <= maxWidth) {
        currentLine = testLine;
      } else {
        resultLines.push(currentLine);
        currentLine = word; // Drop to next line
      }
    }
    if (currentLine) {
      resultLines.push(currentLine);
    }
  }

  return resultLines;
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
