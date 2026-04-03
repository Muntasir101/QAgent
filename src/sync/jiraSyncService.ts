import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { generateAutomationTestDraft } from "../generation/automationTestWriter.js";
import { generateManualTestCase } from "../generation/manualTestWriter.js";
import { JiraClient } from "../integrations/jira/jiraClient.js";
import { createJiraPublisher } from "../integrations/jira/publisherFactory.js";
import type { JiraConfig, JiraIssue } from "../integrations/jira/types.js";

export async function syncJiraIssueToTests(config: JiraConfig, issueKey: string): Promise<void> {
  const client = new JiraClient(config);
  const publisher = createJiraPublisher(config);
  const issues = await client.searchIssues(`key = ${issueKey}`, 1);
  const issue = issues[0];
  if (!issue) {
    throw new Error(`Issue not found: ${issueKey}`);
  }

  await processIssue(config, issue, publisher.publishManualTest.bind(publisher), publisher.publishAutomationTest.bind(publisher));
}

async function processIssue(
  config: JiraConfig,
  issue: JiraIssue,
  publishManual: (issue: JiraIssue, manual: ReturnType<typeof generateManualTestCase>) => Promise<string>,
  publishAutomation: (issue: JiraIssue, auto: ReturnType<typeof generateAutomationTestDraft>) => Promise<string>
): Promise<void> {
  const manual = generateManualTestCase(issue);
  const automation = generateAutomationTestDraft(issue);

  const manualPath = resolve("tests/manual", `${issue.key}.md`);
  await mkdir(dirname(manualPath), { recursive: true });
  await writeFile(manualPath, manualToMarkdown(manual), "utf8");

  const automationPath = resolve(automation.filePath);
  await mkdir(dirname(automationPath), { recursive: true });
  await writeFile(automationPath, automation.content, "utf8");

  const manualIssueKey = await publishManual(issue, manual);
  const automationIssueKey = await publishAutomation(issue, automation);

  const comment = [
    `Generated manual test file: ${manualPath}`,
    `Generated automation test file: ${automation.filePath}`,
    `Linked manual item: ${manualIssueKey}`,
    `Linked automation item: ${automationIssueKey}`,
    `Mode: ${config.mode}`
  ].join("\n");
  const client = new JiraClient(config);
  await client.addComment(issue.key, comment);
}

function manualToMarkdown(testCase: ReturnType<typeof generateManualTestCase>): string {
  const steps = testCase.steps
    .map((step, index) => `${index + 1}. **Action:** ${step.action}\n   **Expected:** ${step.expected}`)
    .join("\n");

  return [
    `# ${testCase.title}`,
    "",
    `Traceability: ${testCase.traceabilityKey}`,
    `Priority: ${testCase.priority}`,
    "",
    "## Preconditions",
    ...testCase.preconditions.map((value) => `- ${value}`),
    "",
    "## Steps",
    steps,
    ""
  ].join("\n");
}
