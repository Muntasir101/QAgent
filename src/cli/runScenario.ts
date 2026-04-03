import "dotenv/config";

import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { PlaywrightAdapter } from "../browser/playwrightAdapter.js";
import { loadPlanningConfig } from "../config/loadConfig.js";
import { buildHistorySummary, type CycleExecutionReport } from "../execution/historySummary.js";
import {
  countStepResults,
  RUN_REPORT_SCHEMA_VERSION,
  writeRunReport,
  type PersistedRunReport,
  type RunStatus
} from "../execution/runReport.js";
import { AnthropicPlannerClient } from "../planner/plannerClient.js";
import { slimHtml } from "../planner/htmlSlimmer.js";
import { PlannerService } from "../planner/plannerService.js";
import type { PlanningConfig, PlanningContext } from "../planner/types.js";
import { normalizeScenarioText, readUtf8 } from "../utils/file.js";

function logDebug(config: PlanningConfig, message: string): void {
  if (config.debug) {
    console.error(`[qagent] ${message}`);
  }
}

async function run(): Promise<void> {
  const configArg = process.argv[2] ?? "config/planner.config.json";
  const systemPromptArg = process.argv[3] ?? "prompts/planner-system.txt";
  const startedAt = new Date().toISOString();
  const configPathAbs = resolve(configArg);
  const systemPromptPathAbs = resolve(systemPromptArg);

  let outputDir = "";
  let runId = "";
  let cycleReports: CycleExecutionReport[] = [];
  let scenarioPathAbs = "";
  let config: PlanningConfig | undefined;

  try {
    config = await loadPlanningConfig(configPathAbs);
    if (config.provider !== "anthropic") {
      throw new Error(`Unsupported provider: ${config.provider}. Add an LLM client for this provider.`);
    }

    const [rawScenario, systemPrompt] = await Promise.all([
      readUtf8(resolve(config.scenarioPath)),
      readUtf8(systemPromptPathAbs)
    ]);
    scenarioPathAbs = resolve(config.scenarioPath);
    const scenarioText = normalizeScenarioText(rawScenario);
    if (!scenarioText) {
      throw new Error(`Scenario file is empty: ${config.scenarioPath}`);
    }

    runId = new Date().toISOString().replace(/[:.]/g, "-");
    outputDir = resolve("output", runId);
    await mkdir(outputDir, { recursive: true });

    const browser = new PlaywrightAdapter();
    try {
      await browser.init(config.baseUrl, config.headless);
      logDebug(config, `Run ${runId} → output ${outputDir}`);

      const planner = new PlannerService(new AnthropicPlannerClient(config), systemPrompt);

      for (let cycle = 1; cycle <= config.maxCycles; cycle += 1) {
        logDebug(config, `Cycle ${cycle}/${config.maxCycles}`);
        const currentPageState = await browser.capturePageState();
        const slimmedHtml = slimHtml(currentPageState.fullHtml, config.htmlMaxChars);
        const context: PlanningContext = {
          scenario: { scenarioText },
          pageState: {
            ...currentPageState,
            fullHtml: slimmedHtml
          },
          historySummary: buildHistorySummary(cycleReports),
          config
        };

        const batch = await planner.generateBatch(context);
        const cycleReport: CycleExecutionReport = {
          cycle,
          plannerDone: batch.done,
          plannerNotes: batch.notes,
          plannedSteps: batch.steps,
          results: []
        };

        for (const step of batch.steps) {
          const result = await browser.executeStep(step, resolve(outputDir, "screenshots", `cycle-${cycle}`));
          cycleReport.results.push(result);
        }

        cycleReports.push(cycleReport);

        if (batch.done) {
          await persistRun({
            status: "completed",
            runId,
            startedAt,
            outputDir,
            scenarioPathAbs,
            configPathAbs,
            systemPromptPathAbs,
            baseUrl: config.baseUrl,
            cyclesExecuted: cycle,
            cycles: cycleReports
          });
          return;
        }
      }

      await persistRun({
        status: "max_cycles_reached",
        runId,
        startedAt,
        outputDir,
        scenarioPathAbs,
        configPathAbs,
        systemPromptPathAbs,
        baseUrl: config.baseUrl,
        cyclesExecuted: config.maxCycles,
        cycles: cycleReports
      });
    } finally {
      await browser.dispose();
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (outputDir && runId && config) {
      const finishedAt = new Date().toISOString();
      const failed: PersistedRunReport = {
        schemaVersion: RUN_REPORT_SCHEMA_VERSION,
        runId,
        startedAt,
        finishedAt,
        status: "failed",
        scenarioPath: scenarioPathAbs || resolve(config.scenarioPath),
        configPath: configPathAbs,
        systemPromptPath: systemPromptPathAbs,
        baseUrl: config.baseUrl,
        cyclesExecuted: cycleReports.at(-1)?.cycle ?? 0,
        outputDir,
        cycles: cycleReports,
        error: message
      };
      await writeRunReport(outputDir, failed);
      const { stepsSucceeded, stepsFailed } = countStepResults(cycleReports);
      console.log(
        JSON.stringify(
          {
            status: "failed" as const,
            runId,
            outputDir,
            reportFile: resolve(outputDir, "report.json"),
            cyclesExecuted: failed.cyclesExecuted,
            stepsSucceeded,
            stepsFailed,
            startedAt,
            finishedAt,
            error: message
          },
          null,
          2
        )
      );
    }
    throw error;
  }
}

async function persistRun(params: {
  status: RunStatus;
  runId: string;
  startedAt: string;
  outputDir: string;
  scenarioPathAbs: string;
  configPathAbs: string;
  systemPromptPathAbs: string;
  baseUrl: string;
  cyclesExecuted: number;
  cycles: CycleExecutionReport[];
}): Promise<void> {
  const finishedAt = new Date().toISOString();
  const reportPath = await writeRunReport(params.outputDir, {
    schemaVersion: RUN_REPORT_SCHEMA_VERSION,
    runId: params.runId,
    startedAt: params.startedAt,
    finishedAt,
    status: params.status,
    scenarioPath: params.scenarioPathAbs,
    configPath: params.configPathAbs,
    systemPromptPath: params.systemPromptPathAbs,
    baseUrl: params.baseUrl,
    cyclesExecuted: params.cyclesExecuted,
    outputDir: params.outputDir,
    cycles: params.cycles
  });
  const { stepsSucceeded, stepsFailed } = countStepResults(params.cycles);
  console.log(
    JSON.stringify(
      {
        status: params.status,
        runId: params.runId,
        outputDir: params.outputDir,
        reportFile: reportPath,
        cyclesExecuted: params.cyclesExecuted,
        stepsSucceeded,
        stepsFailed,
        startedAt: params.startedAt,
        finishedAt
      },
      null,
      2
    )
  );
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`runScenario failed: ${message}`);
  process.exitCode = 1;
});
