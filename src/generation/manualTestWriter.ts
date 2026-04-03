import type { JiraIssue, ManualTestCase } from "../integrations/jira/types.js";
import { linesFromIssue } from "./issueText.js";

export function generateManualTestCase(issue: JiraIssue): ManualTestCase {
  const lines = linesFromIssue(issue);
  const steps =
    lines.length > 0
      ? lines.slice(0, 25).map((line) => ({
          action: `Verify: ${line}`,
          expected: `System behavior matches this requirement: ${line}`
        }))
      : defaultSteps(issue);

  return {
    title: `${issue.key} - ${issue.summary}`,
    preconditions: buildPreconditions(issue),
    steps,
    priority: mapPriority(issue.priority),
    traceabilityKey: issue.key
  };
}

function defaultSteps(issue: JiraIssue): ManualTestCase["steps"] {
  return [
    { action: "Open the application entry point", expected: "Landing page is displayed" },
    { action: `Execute scenario from issue: ${issue.summary}`, expected: "Expected behavior is observed" },
    { action: "Validate acceptance criteria", expected: "All acceptance criteria pass" }
  ];
}

function buildPreconditions(issue: JiraIssue): string[] {
  const base = ["User can access the target environment", "Required test data is available"];
  if (issue.labels.length) {
    return [`Issue labels: ${issue.labels.join(", ")}`, ...base];
  }
  return base;
}

function mapPriority(priority: string | undefined): "low" | "medium" | "high" {
  const normalized = (priority ?? "").toLowerCase();
  if (normalized.includes("highest") || normalized.includes("high")) return "high";
  if (normalized.includes("low") || normalized.includes("lowest")) return "low";
  return "medium";
}
