import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import type { PlanningConfig } from "../planner/types.js";

const planningConfigSchema = z.object({
  baseUrl: z.string().url(),
  scenarioPath: z.string().min(1),
  provider: z.enum(["anthropic", "openai", "local"]),
  model: z.string().min(1),
  temperature: z.number(),
  maxTokens: z.number().int().positive(),
  maxSteps: z.number().int().positive(),
  maxCycles: z.number().int().positive(),
  htmlMaxChars: z.number().int().positive(),
  headless: z.boolean(),
  debug: z.boolean()
});

export async function loadPlanningConfig(configPath: string): Promise<PlanningConfig> {
  const absolutePath = resolve(configPath);
  const content = await readFile(absolutePath, "utf8");
  const json = JSON.parse(content);
  return planningConfigSchema.parse(json);
}
