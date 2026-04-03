export type LlmProvider = "anthropic" | "openai" | "local";

export interface Scenario {
  scenarioText: string;
}

export interface PageState {
  url: string;
  fullHtml: string;
  title?: string;
}

export interface PlanningConfig {
  baseUrl: string;
  scenarioPath: string;
  provider: LlmProvider;
  model: string;
  temperature: number;
  maxTokens: number;
  maxSteps: number;
  maxCycles: number;
  htmlMaxChars: number;
  headless: boolean;
  debug: boolean;
}

export interface PlanningContext {
  scenario: Scenario;
  pageState: PageState;
  historySummary?: string;
  config: PlanningConfig;
}

export type ActionType =
  | "navigate"
  | "click"
  | "fill"
  | "select"
  | "check"
  | "uncheck"
  | "waitFor"
  | "assert"
  | "extract";

export interface PlannedStep {
  id: string;
  actionType: ActionType;
  description: string;
  selectorHint?: string;
  inputValue?: string;
  waitFor?: string;
}

export interface PlannerBatch {
  done: boolean;
  notes?: string;
  steps: PlannedStep[];
  rawText: string;
}

export interface StepExecutionResult {
  stepId: string;
  actionType: ActionType;
  success: boolean;
  detail: string;
  screenshotPath?: string;
}
