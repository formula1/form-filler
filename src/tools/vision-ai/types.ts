import type { VisionInput } from "../../types/vision-input";

/** A rendered PDF page, ready to send to a vision model. */
export type PageImage = {
  /** 1-based page number. */
  pageNumber: number,
  mediaType: "image/png",
  /** Raw base64 (no data: prefix). */
  base64: string,
  /** Pixel dimensions of the rendered image. */
  width: number,
  height: number,
}

export type ChatMessage = {
  role: "user" | "assistant",
  content: string,
}

/**
 * Provider-agnostic vision assistant. Implementations exist for
 * Anthropic (Claude) and Google (Gemini); the rest of the app only
 * ever talks to this interface.
 */
export interface VisionAssistant {
  /** Extract the fillable inputs from one rendered form page. */
  extractInputs(image: PageImage): Promise<VisionInput[]>;

  /**
   * Answer a user's question about a specific input ("what does this
   * field mean?"), given the page image for context and any prior
   * back-and-forth.
   */
  explainInput(args: {
    input: VisionInput,
    image: PageImage | null,
    history: ChatMessage[],
    question: string,
  }): Promise<string>;
}

export type VisionProvider = "anthropic" | "google";

export type VisionAssistantConfig = {
  provider: VisionProvider,
  apiKey: string,
  /** Optional override; each provider has a sensible default. */
  model?: string,
}
