import Anthropic from "@anthropic-ai/sdk";
import type { PlannerMessages } from "./promptBuilder.js";
import type { PlanningConfig } from "./types.js";

export interface LlmClient {
  createPlan(messages: PlannerMessages): Promise<string>;
}

export class AnthropicPlannerClient implements LlmClient {
  private readonly client: Anthropic;
  private readonly config: PlanningConfig;
  private readonly candidateModels: string[];

  constructor(config: PlanningConfig) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("Missing ANTHROPIC_API_KEY in environment.");
    }

    this.client = new Anthropic({ apiKey });
    this.config = config;
    const envModels = (process.env.ANTHROPIC_MODELS ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const envModel = process.env.ANTHROPIC_MODEL?.trim();
    const defaults = [
      "claude-3-5-haiku-20241022",
      "claude-3-5-sonnet-20241022",
      "claude-3-7-sonnet-20250219"
    ];
    this.candidateModels = [
      ...new Set(
        [envModel, config.model, ...envModels, ...defaults].filter(
          (value): value is string => Boolean(value)
        )
      )
    ];
  }

  async createPlan(messages: PlannerMessages): Promise<string> {
    let lastErrorMessage = "Unknown Anthropic API failure.";

    for (const model of this.candidateModels) {
      try {
        const response = await this.client.messages.create({
          model,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
          system: messages.system,
          messages: [{ role: "user", content: messages.user }]
        });
        const textBlocks = response.content.filter((c) => c.type === "text");
        const combined = textBlocks.map((block) => block.text).join("\n").trim();
        if (!combined) {
          throw new Error("Anthropic response did not include text content.");
        }

        return combined;
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        lastErrorMessage = `model "${model}": ${message}`;
        if (!isModelNotFoundError(message)) {
          throw new Error(
            `Anthropic request failed for model "${model}". Original error: ${message}`
          );
        }
      }
    }

    throw new Error(
      `Anthropic could not find any configured model. Tried: ${this.candidateModels.join(", ")}. ` +
        `Set ANTHROPIC_MODEL or ANTHROPIC_MODELS with models available to your account. ` +
        `Last error: ${lastErrorMessage}`
    );
  }
}

function isModelNotFoundError(message: string): boolean {
  return message.includes("not_found_error") || message.includes("model:");
}
