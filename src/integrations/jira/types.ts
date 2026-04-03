export type JiraMode = "plain" | "xray" | "zephyr";

export interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
  mode: JiraMode;
}

export interface JiraIssue {
  key: string;
  summary: string;
  description: string;
  acceptanceCriteria?: string;
  issueType?: string;
  priority?: string;
  labels: string[];
}

export interface ManualTestCase {
  title: string;
  preconditions: string[];
  steps: Array<{ action: string; expected: string }>;
  priority: "low" | "medium" | "high";
  traceabilityKey: string;
}

export interface AutomationTestCase {
  testName: string;
  filePath: string;
  content: string;
  traceabilityKey: string;
}

export interface JiraTestPublisher {
  publishManualTest(issue: JiraIssue, testCase: ManualTestCase): Promise<string>;
  publishAutomationTest(issue: JiraIssue, testCase: AutomationTestCase): Promise<string>;
}
