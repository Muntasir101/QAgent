import type { JiraClient } from "../jiraClient.js";
import type { AutomationTestCase, JiraIssue, JiraTestPublisher, ManualTestCase } from "../types.js";

export class PlainJiraPublisher implements JiraTestPublisher {
  constructor(private readonly jiraClient: JiraClient) {}

  async publishManualTest(issue: JiraIssue, testCase: ManualTestCase): Promise<string> {
    const key = await this.jiraClient.createIssue(
      `[Manual Test] ${testCase.title}`,
      formatManualTestBody(issue, testCase),
      "Task"
    );
    await this.jiraClient.addComment(issue.key, `Manual test created: ${key}`);
    return key;
  }

  async publishAutomationTest(issue: JiraIssue, testCase: AutomationTestCase): Promise<string> {
    const key = await this.jiraClient.createIssue(
      `[Automation Test] ${testCase.testName}`,
      formatAutomationBody(issue, testCase),
      "Task"
    );
    await this.jiraClient.addComment(issue.key, `Automation draft created: ${key}`);
    return key;
  }
}

function formatManualTestBody(issue: JiraIssue, testCase: ManualTestCase): string {
  const steps = testCase.steps
    .map((step, idx) => `${idx + 1}. Action: ${step.action}\n   Expected: ${step.expected}`)
    .join("\n");
  return [
    `Traceability: ${issue.key}`,
    `Priority: ${testCase.priority}`,
    "",
    "Preconditions:",
    ...testCase.preconditions.map((p) => `- ${p}`),
    "",
    "Steps:",
    steps
  ].join("\n");
}

function formatAutomationBody(issue: JiraIssue, testCase: AutomationTestCase): string {
  return [
    `Traceability: ${issue.key}`,
    `File: ${testCase.filePath}`,
    "",
    "Generated test draft:",
    testCase.content
  ].join("\n");
}
