import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { CycleExecutionReport } from "./historySummary.js";

export const RUN_REPORT_SCHEMA_VERSION = 1 as const;

export type RunStatus = "completed" | "max_cycles_reached" | "failed";

export interface PersistedRunReport {
  schemaVersion: typeof RUN_REPORT_SCHEMA_VERSION;
  runId: string;
  startedAt: string;
  finishedAt: string;
  status: RunStatus;
  scenarioPath: string;
  configPath: string;
  systemPromptPath: string;
  baseUrl: string;
  cyclesExecuted: number;
  outputDir: string;
  cycles: CycleExecutionReport[];
  error?: string;
}

export async function writeRunReport(outputDir: string, report: PersistedRunReport): Promise<string> {
  const reportPath = join(outputDir, "report.json");
  await mkdir(outputDir, { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2), "utf8");
  return reportPath;
}

export function countStepResults(reports: CycleExecutionReport[]): {
  stepsSucceeded: number;
  stepsFailed: number;
} {
  let stepsSucceeded = 0;
  let stepsFailed = 0;
  for (const cycle of reports) {
    for (const r of cycle.results) {
      if (r.success) stepsSucceeded += 1;
      else stepsFailed += 1;
    }
  }
  return { stepsSucceeded, stepsFailed };
}
