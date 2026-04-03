import type { JiraClient } from "../jiraClient.js";
import type { AutomationTestCase, JiraIssue, JiraTestPublisher, ManualTestCase } from "../types.js";

export class XrayPublisher implements JiraTestPublisher {
  constructor(private readonly jiraClient: JiraClient) {}

  async publishManualTest(issue: JiraIssue, testCase: ManualTestCase): Promise<string> {
    // Placeholder strategy: create Jira Test issue format compatible with Xray workflows.
    const key = await this.jiraClient.createIssue(
      `[XRAY][Manual] ${testCase.title}`,
      `Source: ${issue.key}\n\n${testCase.steps.map((s, i) => `${i + 1}. ${s.action} -> ${s.expected}`).join("\n")}`,
      "Test"
    );
    return key;
  }

  async publishAutomationTest(issue: JiraIssue, testCase: AutomationTestCase): Promise<string> {
    const key = await this.jiraClient.createIssue(
      `[XRAY][Automation] ${testCase.testName}`,
      `Source: ${issue.key}\nFile: ${testCase.filePath}\n\n${testCase.content}`,
      "Test"
    );
    return key;
  }
}
