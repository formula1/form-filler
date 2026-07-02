import type { UserValue, VisionInput } from "../../types";
import { AddressField } from "./AddressField";
import {
  DateField, DollarField, NumberField, OptionsField, TextAreaField, TextField, ToggleField,
} from "./SimpleFields";

/**
 * Renders the intuitive control for a given extracted input. A stored
 * value whose type doesn't match the input (e.g. after re-extraction
 * changed the input's type) is treated as unanswered.
 */
export function InputControl({ input, value, onChange }: {
  input: VisionInput,
  value: UserValue | undefined,
  onChange: (value: UserValue) => void,
}) {
  const spec = input.input;

  switch (spec.type) {
    case "map_address":
      return (
        <AddressField
          value={value?.type === "map_address" ? value : undefined}
          onChange={onChange}
        />
      );
    case "date":
      return (
        <DateField
          value={value?.type === "date" ? value : undefined}
          onChange={onChange}
        />
      );
    case "choose-option":
      return (
        <OptionsField
          spec={spec}
          value={value?.type === "choose-option" ? value : undefined}
          onChange={onChange}
        />
      );
    case "choose-toggle":
      return (
        <ToggleField
          spec={spec}
          value={value?.type === "choose-toggle" ? value : undefined}
          onChange={onChange}
        />
      );
    case "text":
      return (
        <TextField
          value={value?.type === "text" ? value : undefined}
          onChange={onChange}
        />
      );
    case "text-area":
      return (
        <TextAreaField
          value={value?.type === "text-area" ? value : undefined}
          onChange={onChange}
        />
      );
    case "number":
      return (
        <NumberField
          value={value?.type === "number" ? value : undefined}
          onChange={onChange}
        />
      );
    case "dollar":
      return (
        <DollarField
          spec={spec}
          value={value?.type === "dollar" ? value : undefined}
          onChange={onChange}
        />
      );
  }
}
