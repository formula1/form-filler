import type {
  DateValue, DollarValue, NumberValue, OptionValue, TextAreaValue, TextValue, ToggleValue,
} from "../../types";
import type { DollarInput, Options, Toggle } from "../../types/vision-input";

export function DateField({ value, onChange }: {
  value: DateValue | undefined,
  onChange: (value: DateValue) => void,
}) {
  return (
    <label className="field">
      <span>Date</span>
      <input
        type="date"
        value={value?.iso ?? ""}
        onChange={(event) => onChange({ type: "date", iso: event.target.value })}
      />
    </label>
  );
}

export function OptionsField({ spec, value, onChange }: {
  spec: Options,
  value: OptionValue | undefined,
  onChange: (value: OptionValue) => void,
}) {
  return (
    <div className="options-field" role="radiogroup">
      {spec.config.options.map((option) => (
        <label key={option.title} className={`option ${value?.option === option.title ? "selected" : ""}`}>
          <input
            type="radio"
            name="choose-option"
            checked={value?.option === option.title}
            onChange={() => onChange({ type: "choose-option", option: option.title })}
          />
          <span className="option-body">
            <strong>{option.title}</strong>
            {option.description && <small>{option.description}</small>}
          </span>
        </label>
      ))}
    </div>
  );
}

export function ToggleField({ spec, value, onChange }: {
  spec: Toggle,
  value: ToggleValue | undefined,
  onChange: (value: ToggleValue) => void,
}) {
  return (
    <label className="toggle-field">
      <input
        type="checkbox"
        checked={value?.checked ?? false}
        onChange={(event) => onChange({ type: "choose-toggle", checked: event.target.checked })}
      />
      <span className="option-body">
        <strong>{spec.config.title}</strong>
        {spec.config.description && spec.config.description !== spec.config.title && (
          <small>{spec.config.description}</small>
        )}
      </span>
    </label>
  );
}

export function TextField({ value, onChange }: {
  value: TextValue | undefined,
  onChange: (value: TextValue) => void,
}) {
  return (
    <label className="field">
      <span>Answer</span>
      <input
        type="text"
        value={value?.text ?? ""}
        onChange={(event) => onChange({ type: "text", text: event.target.value })}
      />
    </label>
  );
}

export function TextAreaField({ value, onChange }: {
  value: TextAreaValue | undefined,
  onChange: (value: TextAreaValue) => void,
}) {
  return (
    <label className="field">
      <span>Answer</span>
      <textarea
        rows={5}
        value={value?.text ?? ""}
        onChange={(event) => onChange({ type: "text-area", text: event.target.value })}
      />
    </label>
  );
}

export function NumberField({ value, onChange }: {
  value: NumberValue | undefined,
  onChange: (value: NumberValue) => void,
}) {
  return (
    <label className="field">
      <span>Number</span>
      <input
        type="number"
        value={value?.value ?? ""}
        onChange={(event) => onChange({ type: "number", value: event.target.value })}
      />
    </label>
  );
}

export function DollarField({ spec, value, onChange }: {
  spec: DollarInput,
  value: DollarValue | undefined,
  onChange: (value: DollarValue) => void,
}) {
  const step = spec.config.precision > 0
    ? `0.${"0".repeat(spec.config.precision - 1)}1`
    : "1";
  return (
    <label className="field dollar-field">
      <span>Amount ($)</span>
      <input
        type="number"
        min="0"
        step={step}
        value={value?.amount ?? ""}
        onChange={(event) => onChange({ type: "dollar", amount: event.target.value })}
        onBlur={(event) => {
          const n = Number(event.target.value);
          if (event.target.value && Number.isFinite(n)) {
            onChange({ type: "dollar", amount: n.toFixed(spec.config.precision) });
          }
        }}
      />
    </label>
  );
}
