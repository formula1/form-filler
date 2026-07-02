import type { VisionInput, VisionInputSpec } from "../../types/vision-input";

export const EXTRACTION_SYSTEM_PROMPT = `You analyze images of PDF form pages and extract every fillable input so a human can be asked simple questions one at a time.

For each fillable input on the page, report:
- "type": one of
  - "map_address": a full mailing-address block. If the address is split across several boxes (street, unit, city, state, zip), report the WHOLE group as ONE map_address whose bounding box covers all of the boxes.
  - "date": a date field, including MM/DD/YYYY style split boxes (report the group as one date).
  - "choose-option": a group of mutually exclusive choices (radio buttons, "check one" checkbox groups). Report the group as ONE input with every option listed.
  - "choose-toggle": a single standalone checkbox (yes/no, "check if applicable").
  - "text": a single-line text field (name, email, phone, ID numbers...).
  - "text-area": a multi-line free-text region.
  - "number": a plain numeric field that is not money.
  - "dollar": a money amount; include "precision" (usually 2, or 0 if cents boxes are absent).
- "description": a plain-language explanation of what the form is asking for, written so someone who has never seen the form understands it. Include any instructions printed near the field.
- "required": whether the form marks it required (asterisk, "required", legal necessity). When unsure, false.
- "location": {"x_pct", "y_pct"} — top-left corner of the WRITABLE area, as percentages (0-100) of the full page width/height.
- "size": {"x_pct", "y_pct"} — width and height of the writable area, as percentages of page width/height.
- For "choose-option": "options" — array of {"title", "description"} for each choice.
- For "choose-toggle": "title" — short label of the checkbox.

Rules:
- Only report areas a person is meant to write in. Ignore instructions, headers, page numbers, and "office use only" areas.
- List inputs in natural reading order (top to bottom, left to right).
- Be precise with locations: the bounding box is where the answer text will be drawn on the final PDF.
- Respond with JSON only, matching the schema you were given.`;

export function pageUserPrompt(pageNumber: number): string {
  return `This is page ${pageNumber} of the form. Extract every fillable input on this page as JSON: {"inputs": [...]}.`;
}

/**
 * JSON schema for the extraction result. Used directly for Anthropic
 * structured outputs, and embedded in the prompt for providers without
 * schema enforcement.
 */
const boxSchema = (desc: string) => ({
  type: "object",
  description: desc,
  properties: {
    x_pct: { type: "number", description: "0-100, percent of page width" },
    y_pct: { type: "number", description: "0-100, percent of page height" },
  },
  required: ["x_pct", "y_pct"],
  additionalProperties: false,
});

export const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    inputs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: [
              "map_address", "date", "choose-option", "choose-toggle",
              "text", "text-area", "number", "dollar",
            ],
          },
          description: { type: "string" },
          required: { type: "boolean" },
          location: boxSchema("Top-left corner of the writable area"),
          size: boxSchema("Width/height of the writable area"),
          options: {
            type: "array",
            description: "choose-option only: the available choices",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
              },
              required: ["title", "description"],
              additionalProperties: false,
            },
          },
          title: { type: "string", description: "choose-toggle only: checkbox label" },
          precision: { type: "number", description: "dollar only: decimal places" },
        },
        required: ["type", "description", "required", "location", "size"],
        additionalProperties: false,
      },
    },
  },
  required: ["inputs"],
  additionalProperties: false,
} as const;

// ---- Response parsing / normalization ----

type RawInput = {
  type?: unknown,
  description?: unknown,
  required?: unknown,
  location?: { x_pct?: unknown, y_pct?: unknown },
  size?: { x_pct?: unknown, y_pct?: unknown },
  options?: Array<{ title?: unknown, description?: unknown }>,
  title?: unknown,
  precision?: unknown,
}

function pct(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, n));
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toSpec(raw: RawInput): VisionInputSpec | null {
  const description = str(raw.description);
  const required = raw.required === true;
  switch (raw.type) {
    case "map_address":
    case "date":
    case "text":
    case "text-area":
    case "number":
      return { type: raw.type, description, required };
    case "choose-option": {
      const options = (Array.isArray(raw.options) ? raw.options : [])
        .map((o) => ({ title: str(o?.title), description: str(o?.description) }))
        .filter((o) => o.title);
      if (options.length === 0) return null;
      return { type: "choose-option", description, required, config: { options } };
    }
    case "choose-toggle":
      return {
        type: "choose-toggle", description, required,
        config: { title: str(raw.title) || description, description },
      };
    case "dollar": {
      const precision = typeof raw.precision === "number" && raw.precision >= 0
        ? Math.floor(raw.precision) : 2;
      return { type: "dollar", description, required, config: { precision } };
    }
    default:
      return null;
  }
}

/**
 * Turn a model's JSON reply into validated VisionInputs. Tolerates a
 * bare array as well as {"inputs": [...]}, and drops anything that
 * doesn't normalize to a known input type.
 */
export function parseExtractionResponse(jsonText: string, pageNumber: number): VisionInput[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    // Some providers wrap JSON in markdown fences despite instructions.
    const match = jsonText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) throw new Error("Vision model did not return JSON");
    parsed = JSON.parse(match[0]);
  }

  const list: unknown = Array.isArray(parsed)
    ? parsed
    : (parsed as { inputs?: unknown })?.inputs;
  if (!Array.isArray(list)) throw new Error("Vision response is missing the inputs array");

  const results: VisionInput[] = [];
  for (const raw of list as RawInput[]) {
    const spec = toSpec(raw);
    if (!spec) continue;
    results.push({
      id: `p${pageNumber}-i${results.length}`,
      pdf_location: {
        page: pageNumber,
        location: {
          x_pct: pct(raw.location?.x_pct, 0),
          y_pct: pct(raw.location?.y_pct, 0),
        },
        size: {
          x_pct: pct(raw.size?.x_pct, 20),
          y_pct: pct(raw.size?.y_pct, 3),
        },
      },
      input: spec,
    });
  }
  return results;
}

export function explainSystemPrompt(input: VisionInput): string {
  return `You are helping someone fill out a PDF form. They are currently on one specific input and have a question about it.

The input is a "${input.input.type}" field described as: ${input.input.description}
${input.input.required ? "The form marks it as required." : ""}

If a page image is provided, it shows the form page containing this field. Answer plainly and briefly for a non-expert. If the question needs legal or professional judgment, say so rather than guessing.`;
}
