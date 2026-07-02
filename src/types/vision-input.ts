
export type MapAddress = {
  type: "map_address"
  description: string,
  required: boolean
}

export type DateInput = {
  type: "date"
  description: string,
  required: boolean
}

export type Options = {
  type: "choose-option",
  description: string,
  required: boolean
  config: {
    options: Array<{ title: string, description: string }>
  }
}

export type Toggle = {
  type: "choose-toggle",
  description: string,
  required: boolean
  config: {
    title: string,
    description: string
  }
}

export type Text = {
  type: "text",
  description: string,
  required: boolean
}

export type TextArea = {
  type: "text-area",
  description: string,
  required: boolean
}

export type NumberInput = {
  type: "number",
  description: string,
  required: boolean
}

export type DollarInput = {
  type: "dollar",
  description: string,
  required: boolean
  config: {
    precision: number
  }
}

export type VisionInputSpec = (
  | MapAddress
  | DateInput
  | Options
  | Toggle
  | Text
  | TextArea
  | NumberInput
  | DollarInput
)

export type VisionInputType = VisionInputSpec["type"]

export type VisionInput = {
  id: string,
  pdf_location: {
    page: number,
    location: { x_pct: number, y_pct: number },
    size: { x_pct: number, y_pct: number }
  },
  input: VisionInputSpec
}
