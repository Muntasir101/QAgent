import type { JiraIssue } from "../integrations/jira/types.js";

export function linesFromIssue(issue: JiraIssue): string[] {
  const combined = [issue.summary, issue.description].filter(Boolean).join("\n");
  const raw = combined
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^[\s\t]*[-*•]\s*/, "")
        .replace(/^\d+[.)]\s*/, "")
        .replace(/^#{1,6}\s+/, "")
        .trim()
    )
    .filter((line) => line.length > 2);

  return dedupeLines(raw);
}

function dedupeLines(lines: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of lines) {
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
  }
  return out;
}
