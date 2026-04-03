import type { JiraClient } from "../jiraClient.js";
import type { AutomationTestCase, JiraIssue, JiraTestPublisher, ManualTestCase } from "../types.js";

export class ZephyrPublisher implements JiraTestPublisher {
  constructor(private readonly jiraClient: JiraClient) {}

  async publishManualTest(issue: JiraIssue, testCase: ManualTestCase): Promise<string> {
    // Placeholder strategy: create Zephyr-friendly issue payload via Jira issue type.
    const key = await this.jiraClient.createIssue(
      `[ZEPHYR][Manual] ${testCase.title}`,
      `Source: ${issue.key}\n\n${testCase.steps.map((s, i) => `${i + 1}. ${s.action} => ${s.expected}`).join("\n")}`,
      "Test"
    );
    return key;
  }

  async publishAutomationTest(issue: JiraIssue, testCase: AutomationTestCase): Promise<string> {
    const key = await this.jiraClient.createIssue(
      `[ZEPHYR][Automation] ${testCase.testName}`,
      `Source: ${issue.key}\nFile: ${testCase.filePath}\n\n${testCase.content}`,
      "Test"
    );
    return key;
  }
}
