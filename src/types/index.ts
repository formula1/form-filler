import type { VisionInput } from "./vision-input";

export type { VisionInput, VisionInputSpec, VisionInputType } from "./vision-input";

// ---- User-entered values, one shape per input type ----

export type AddressValue = {
  type: "map_address",
  street: string,
  unit: string,
  city: string,
  state: string,
  postal_code: string,
  country: string,
  /** Geocoded position for the map preview; never written to the PDF. */
  lat?: number,
  lon?: number,
}

export type DateValue = {
  type: "date",
  // YYYY-MM-DD as produced by <input type="date">
  iso: string,
}

export type OptionValue = {
  type: "choose-option",
  option: string,
}

export type ToggleValue = {
  type: "choose-toggle",
  checked: boolean,
}

export type TextValue = {
  type: "text",
  text: string,
}

export type TextAreaValue = {
  type: "text-area",
  text: string,
}

export type NumberValue = {
  type: "number",
  value: string,
}

export type DollarValue = {
  type: "dollar",
  amount: string,
}

export type UserValue = (
  | AddressValue
  | DateValue
  | OptionValue
  | ToggleValue
  | TextValue
  | TextAreaValue
  | NumberValue
  | DollarValue
)

/** The text that gets written onto the PDF for a given answer. */
export function formatValue(value: UserValue): string {
  switch (value.type) {
    case "map_address": {
      const line1 = [value.street, value.unit].filter(Boolean).join(", ");
      const line2 = [value.city, value.state, value.postal_code].filter(Boolean).join(", ");
      return [line1, line2, value.country].filter(Boolean).join("\n");
    }
    case "date": {
      if (!value.iso) return "";
      const [year, month, day] = value.iso.split("-");
      return `${month}/${day}/${year}`;
    }
    case "choose-option":
      return value.option;
    case "choose-toggle":
      return value.checked ? "X" : "";
    case "text":
    case "text-area":
      return value.text;
    case "number":
      return value.value;
    case "dollar":
      return value.amount ? `$${value.amount}` : "";
  }
}

/** Whether an answer counts as "filled in" for progress/completion purposes. */
export function hasValue(value: UserValue | undefined): boolean {
  if (!value) return false;
  switch (value.type) {
    case "map_address":
      return Boolean(value.street || value.city || value.state || value.postal_code || value.country);
    case "date":
      return Boolean(value.iso);
    case "choose-option":
      return Boolean(value.option);
    case "choose-toggle":
      // an explicit answer either way counts
      return true;
    case "text":
    case "text-area":
      return Boolean(value.text);
    case "number":
      return Boolean(value.value);
    case "dollar":
      return Boolean(value.amount);
  }
}

// ---- Session / persistence ----

export type PageStatus = "pending" | "extracting" | "done" | "error";

export type SavedSession = {
  id: string,
  name: string,
  createdAt: number,
  updatedAt: number,
  pageCount: number,
  /** Raw PDF bytes. */
  pdf: ArrayBuffer,
  inputs: VisionInput[],
  values: Record<string, UserValue>,
  /** Pages (1-based) whose inputs have already been extracted. */
  extractedPages: number[],
}

export type SessionMeta = {
  id: string,
  name: string,
  updatedAt: number,
  pageCount: number,
  extractedPages: number,
  inputCount: number,
  answeredCount: number,
}
