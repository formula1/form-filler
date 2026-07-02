import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import type { UserValue, VisionInput } from "../types";
import { formatValue, hasValue } from "../types";
import { writeText } from "./text";
import { writeTextLines } from "./text-lines";

const INK = rgb(0.05, 0.05, 0.4);

/**
 * The drawing surface handed to the text-fitting helpers in
 * write/text.ts and write/text-lines.ts. Coordinates coming from
 * VisionInput are percentages from the page's top-left; pdf-lib's
 * origin is the bottom-left, so this class converts.
 */
export class PDF {
  readonly width: number;
  readonly height: number;

  constructor(private page: PDFPage, private font: PDFFont) {
    const size = page.getSize();
    this.width = size.width;
    this.height = size.height;
  }

  writeTextLines(
    location: { x_pct: number, y_pct: number },
    fontSize: number,
    lineHeight: number,
    lines: string[],
  ): void {
    const x = (location.x_pct / 100) * this.width;
    const yTop = this.height - (location.y_pct / 100) * this.height;
    lines.forEach((line, index) => {
      if (!line) return;
      this.page.drawText(line, {
        x,
        y: yTop - fontSize - index * lineHeight,
        size: fontSize,
        font: this.font,
        color: INK,
      });
    });
  }
}

/** Multi-line answers get wrapped to fit; everything else is scaled. */
function isMultiline(input: VisionInput): boolean {
  return input.input.type === "text-area" || input.input.type === "map_address";
}

/**
 * Draw every answered input onto the original PDF and return the new
 * document's bytes.
 */
export async function publishPdf(
  pdfBytes: ArrayBuffer,
  inputs: VisionInput[],
  values: Record<string, UserValue>,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const writers = new Map<number, PDF>();

  for (const input of inputs) {
    const value = values[input.id];
    if (!hasValue(value)) continue;
    const text = formatValue(value!);
    if (!text) continue;

    const pageIndex = input.pdf_location.page - 1;
    const page = pages[pageIndex];
    if (!page) continue;

    let writer = writers.get(pageIndex);
    if (!writer) {
      writer = new PDF(page, font);
      writers.set(pageIndex, writer);
    }

    if (isMultiline(input)) {
      writeTextLines(input, text, writer);
    } else {
      writeText(input, text, writer);
    }
  }

  return doc.save();
}
