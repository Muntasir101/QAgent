import type { AutomationTestCase, JiraIssue } from "../integrations/jira/types.js";
import { linesFromIssue } from "./issueText.js";

export function generateAutomationTestDraft(issue: JiraIssue): AutomationTestCase {
  const safeName = issue.key.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const filePath = `tests/e2e/${safeName}.spec.ts`;
  const testName = `${issue.key} ${issue.summary}`;
  const traceLines = linesFromIssue(issue)
    .slice(0, 15)
    .map((line) => `  // ${escapeLineComment(line)}`)
    .join("\n");

  const content = [
    "import { test, expect } from '@playwright/test';",
    "",
    `test('${escapeSingleQuotes(testName)}', async ({ page }) => {`,
    "  const baseURL = process.env.E2E_BASE_URL ?? 'https://example.com';",
    "  await page.goto(baseURL);",
    "  // Traceability — scenario lines from Jira summary/description:",
    traceLines || "  // (add concrete Playwright steps below)",
    "  // TODO: implement selectors and assertions for each line above",
    "  await expect(page.locator('body')).toBeVisible();",
    "});",
    ""
  ].join("\n");
  return { testName, filePath, content, traceabilityKey: issue.key };
}

function escapeLineComment(value: string): string {
  return value.replace(/\s+/g, " ").replace(/\/\*/g, "/ *").trim();
}

function escapeSingleQuotes(value: string): string {
  return value.replace(/'/g, "\\'");
}
