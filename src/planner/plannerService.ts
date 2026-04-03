import { z } from "zod";
import type { PlanningContext, PlannerBatch } from "./types.js";
import { buildPlannerMessages } from "./promptBuilder.js";
import type { LlmClient } from "./plannerClient.js";

const plannedStepSchema = z.object({
  id: z.string().min(1),
  actionType: z.enum([
    "navigate",
    "click",
    "fill",
    "select",
    "check",
    "uncheck",
    "waitFor",
    "assert",
    "extract"
  ]),
  description: z.string().min(1),
  selectorHint: z.string().optional(),
  inputValue: z.string().optional(),
  waitFor: z.string().optional()
});

const plannerBatchSchema = z.object({
  done: z.boolean(),
  notes: z.string().optional(),
  steps: z.array(plannedStepSchema)
});

function parseJsonFromModelText(text: string): unknown {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed);
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Model response did not contain a JSON object.");
  }

  return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
}

export class PlannerService {
  constructor(
    private readonly llmClient: LlmClient,
    private readonly systemPrompt: string
  ) {}

  async generateBatch(context: PlanningContext): Promise<PlannerBatch> {
    const messages = buildPlannerMessages(this.systemPrompt, context);
    const rawText = await this.llmClient.createPlan(messages);
    const parsed = parseJsonFromModelText(rawText);
    const normalized = plannerBatchSchema.parse(parsed);

    return {
      ...normalized,
      rawText
    };
  }
}
