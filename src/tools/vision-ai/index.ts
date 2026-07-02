import type { VisionAssistant, VisionAssistantConfig } from "./types";
import { ClaudeVisionAssistant } from "./claude";
import { GoogleVisionAssistant } from "./google";

export type {
  VisionAssistant,
  VisionAssistantConfig,
  VisionProvider,
  PageImage,
  ChatMessage,
} from "./types";

export function createVisionAssistant(config: VisionAssistantConfig): VisionAssistant {
  switch (config.provider) {
    case "anthropic":
      return new ClaudeVisionAssistant(config.apiKey, config.model);
    case "google":
      return new GoogleVisionAssistant(config.apiKey, config.model);
    default:
      throw new Error(`Unknown vision provider: ${config.provider}`);
  }
}
