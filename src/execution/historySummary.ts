import type { PlannedStep, StepExecutionResult } from "../planner/types.js";

export interface CycleExecutionReport {
  cycle: number;
  plannerDone: boolean;
  plannerNotes?: string;
  plannedSteps: PlannedStep[];
  results: StepExecutionResult[];
}

export function buildHistorySummary(reports: CycleExecutionReport[], maxCyclesToKeep = 3): string {
  const recent = reports.slice(-maxCyclesToKeep);
  if (!recent.length) {
    return "";
  }

  return recent
    .map((report) => {
      const stepSummary = report.results
        .map((result) => `${result.stepId}:${result.success ? "ok" : "fail"}(${result.detail.slice(0, 80)})`)
        .join("; ");
      return `cycle=${report.cycle}, done=${report.plannerDone}, notes=${report.plannerNotes ?? ""}, results=[${stepSummary}]`;
    })
    .join("\n");
}
