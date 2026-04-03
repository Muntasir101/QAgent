import type { PlanningContext } from "./types.js";

export interface PlannerMessages {
  system: string;
  user: string;
}

export function buildPlannerMessages(
  systemPrompt: string,
  context: PlanningContext
): PlannerMessages {
  const userPayload = {
    scenario: context.scenario.scenarioText,
    currentUrl: context.pageState.url,
    currentHtml: context.pageState.fullHtml,
    historySummary: context.historySummary ?? "",
    constraints: {
      maxSteps: context.config.maxSteps
    }
  };

  return {
    system: systemPrompt,
    user: JSON.stringify(userPayload, null, 2)
  };
}
