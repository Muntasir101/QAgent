import test from "node:test";
import assert from "node:assert/strict";
import { countStepResults } from "../src/execution/runReport.js";

test("countStepResults aggregates across cycles", () => {
  const counts = countStepResults([
    {
      cycle: 1,
      plannerDone: false,
      plannedSteps: [],
      results: [
        { stepId: "a", actionType: "click", success: true, detail: "ok" },
        { stepId: "b", actionType: "fill", success: false, detail: "bad" }
      ]
    },
    {
      cycle: 2,
      plannerDone: true,
      plannedSteps: [],
      results: [{ stepId: "c", actionType: "navigate", success: true, detail: "ok" }]
    }
  ]);

  assert.equal(counts.stepsSucceeded, 2);
  assert.equal(counts.stepsFailed, 1);
});
