import { GoogleGenAI } from "@google/genai";
import type { VisionInput } from "../../types/vision-input";
import type { ChatMessage, PageImage, VisionAssistant } from "./types";
import {
  EXTRACTION_SCHEMA,
  EXTRACTION_SYSTEM_PROMPT,
  explainSystemPrompt,
  pageUserPrompt,
  parseExtractionResponse,
} from "./prompt";

const DEFAULT_MODEL = "gemini-2.5-pro";

export class GoogleVisionAssistant implements VisionAssistant {
  private client: GoogleGenAI;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model || DEFAULT_MODEL;
  }

  async extractInputs(image: PageImage): Promise<VisionInput[]> {
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: [{
        role: "user",
        parts: [
          { inlineData: { mimeType: image.mediaType, data: image.base64 } },
          {
            text: `${pageUserPrompt(image.pageNumber)}\n\nThe JSON must match this schema:\n${JSON.stringify(EXTRACTION_SCHEMA)}`,
          },
        ],
      }],
      config: {
        systemInstruction: EXTRACTION_SYSTEM_PROMPT,
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) throw new Error("The model returned an empty response.");
    return parseExtractionResponse(text, image.pageNumber);
  }

  async explainInput(args: {
    input: VisionInput,
    image: PageImage | null,
    history: ChatMessage[],
    question: string,
  }): Promise<string> {
    const turns: ChatMessage[] = [...args.history, { role: "user", content: args.question }];
    const contents = turns.map((turn, index) => {
      const parts: Array<{ text: string } | { inlineData: { mimeType: string, data: string } }> = [];
      if (index === 0 && turn.role === "user" && args.image) {
        parts.push({
          inlineData: { mimeType: args.image.mediaType, data: args.image.base64 },
        });
      }
      parts.push({ text: turn.content });
      return { role: turn.role === "assistant" ? "model" : "user", parts };
    });

    const response = await this.client.models.generateContent({
      model: this.model,
      contents,
      config: { systemInstruction: explainSystemPrompt(args.input) },
    });

    const text = response.text;
    if (!text) throw new Error("The model returned an empty response.");
    return text;
  }
}
