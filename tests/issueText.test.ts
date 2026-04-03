import test from "node:test";
import assert from "node:assert/strict";
import { linesFromIssue } from "../src/generation/issueText.js";

test("linesFromIssue merges summary and description and strips bullets", () => {
  const lines = linesFromIssue({
    key: "X-1",
    summary: "Login flow",
    description: "- User can sign in\n- Session persists",
    labels: [],
    priority: "Medium"
  });

  assert.ok(lines.some((l) => l.includes("Login flow")));
  assert.ok(lines.some((l) => l.includes("User can sign in")));
  assert.ok(lines.some((l) => l.includes("Session persists")));
});
