import test from "node:test";
import assert from "node:assert/strict";
import { buildHistorySummary } from "../src/execution/historySummary.js";

test("buildHistorySummary returns recent cycles only", () => {
  const summary = buildHistorySummary(
    [
      {
        cycle: 1,
        plannerDone: false,
        plannedSteps: [],
        results: [{ stepId: "s1", actionType: "click", success: true, detail: "ok" }]
      },
      {
        cycle: 2,
        plannerDone: true,
        plannedSteps: [],
        results: [{ stepId: "s2", actionType: "fill", success: false, detail: "bad selector" }]
      }
    ],
    1
  );

  assert.equal(summary.includes("cycle=2"), true);
  assert.equal(summary.includes("cycle=1"), false);
});
