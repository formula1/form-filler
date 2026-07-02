import Anthropic from "@anthropic-ai/sdk";
import type { VisionInput } from "../../types/vision-input";
import type { ChatMessage, PageImage, VisionAssistant } from "./types";
import {
  EXTRACTION_SCHEMA,
  EXTRACTION_SYSTEM_PROMPT,
  explainSystemPrompt,
  pageUserPrompt,
  parseExtractionResponse,
} from "./prompt";

const DEFAULT_MODEL = "claude-opus-4-8";

export class ClaudeVisionAssistant implements VisionAssistant {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model?: string) {
    // Browser-direct usage is a deliberate choice for this local tool:
    // the key is the user's own, entered in settings.
    this.client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
    this.model = model || DEFAULT_MODEL;
  }

  async extractInputs(image: PageImage): Promise<VisionInput[]> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      system: EXTRACTION_SYSTEM_PROMPT,
      output_config: {
        format: {
          type: "json_schema",
          schema: EXTRACTION_SCHEMA as unknown as Record<string, unknown>,
        },
      },
      messages: [{
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: image.mediaType,
              data: image.base64,
            },
          },
          { type: "text", text: pageUserPrompt(image.pageNumber) },
        ],
      }],
    });

    if (response.stop_reason === "refusal") {
      throw new Error("The model declined to process this page.");
    }
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    return parseExtractionResponse(text, image.pageNumber);
  }

  async explainInput(args: {
    input: VisionInput,
    image: PageImage | null,
    history: ChatMessage[],
    question: string,
  }): Promise<string> {
    const firstContent: Anthropic.ContentBlockParam[] = [];
    if (args.image) {
      firstContent.push({
        type: "image",
        source: {
          type: "base64",
          media_type: args.image.mediaType,
          data: args.image.base64,
        },
      });
    }

    const messages: Anthropic.MessageParam[] = [];
    const turns: ChatMessage[] = [...args.history, { role: "user", content: args.question }];
    turns.forEach((turn, index) => {
      if (index === 0 && turn.role === "user" && firstContent.length > 0) {
        messages.push({
          role: "user",
          content: [...firstContent, { type: "text", text: turn.content }],
        });
      } else {
        messages.push({ role: turn.role, content: turn.content });
      }
    });

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2048,
      thinking: { type: "adaptive" },
      system: explainSystemPrompt(args.input),
      messages,
    });

    if (response.stop_reason === "refusal") {
      throw new Error("The model declined to answer that question.");
    }
    return response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
  }
}
