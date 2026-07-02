// Generates a single-page sample application form for end-to-end testing.
const fs = require("fs");
const path = require("path");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");

async function main() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]); // US Letter
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const gray = rgb(0.35, 0.35, 0.35);
  const lineColor = rgb(0.2, 0.2, 0.2);

  const text = (str, x, y, opts = {}) =>
    page.drawText(str, { x, y, size: opts.size ?? 11, font: opts.bold ? bold : font, color: opts.color ?? rgb(0, 0, 0) });
  const box = (x, y, w, h) =>
    page.drawRectangle({ x, y, width: w, height: h, borderColor: lineColor, borderWidth: 1 });

  text("SAMPLE APPLICATION FORM", 180, 750, { size: 16, bold: true });
  text("Please complete all fields. Fields marked * are required.", 150, 730, { size: 9, color: gray });

  // Full name
  text("1. Full legal name *", 40, 695, { bold: true });
  box(180, 685, 380, 22);

  // Date of birth
  text("2. Date of birth (MM/DD/YYYY) *", 40, 655, { bold: true });
  box(230, 645, 150, 22);

  // Mailing address
  text("3. Mailing address (street, unit, city, state, ZIP) *", 40, 615, { bold: true });
  box(40, 545, 520, 62);

  // Citizenship radio group
  text("4. Filing status (check one) *", 40, 515, { bold: true });
  box(60, 490, 12, 12); text("Single", 80, 492);
  box(160, 490, 12, 12); text("Married filing jointly", 180, 492);
  box(330, 490, 12, 12); text("Head of household", 350, 492);

  // Toggle
  text("5. Employment", 40, 460, { bold: true });
  box(60, 435, 12, 12);
  text("Check this box if you were self-employed at any time this year", 80, 437);

  // Dollar amount
  text("6. Total annual income *", 40, 405, { bold: true });
  text("$", 215, 385);
  box(228, 378, 140, 22);

  // Comments
  text("7. Additional comments (optional)", 40, 348, { bold: true });
  text("Use this space for anything else we should know.", 40, 334, { size: 9, color: gray });
  box(40, 240, 520, 88);

  text("For office use only — do not write below this line", 40, 200, { size: 9, color: gray });
  page.drawLine({ start: { x: 40, y: 212 }, end: { x: 560, y: 212 }, color: gray, thickness: 0.5 });

  const bytes = await doc.save();
  const outDir = path.join(__dirname, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "test-form.pdf");
  fs.writeFileSync(out, bytes);
  console.log("wrote", out, bytes.length, "bytes");
}

main().catch((err) => { console.error(err); process.exit(1); });
