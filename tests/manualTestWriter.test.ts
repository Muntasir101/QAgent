import test from "node:test";
import assert from "node:assert/strict";
import { generateManualTestCase } from "../src/generation/manualTestWriter.js";

test("generateManualTestCase maps issue fields", () => {
  const testCase = generateManualTestCase({
    key: "PROJ-1",
    summary: "User can log in",
    description: "Must show dashboard after login.",
    labels: ["smoke"],
    priority: "High"
  });

  assert.equal(testCase.traceabilityKey, "PROJ-1");
  assert.equal(testCase.priority, "high");
  assert.ok(testCase.steps.length >= 1);
  assert.ok(testCase.preconditions.some((p) => p.includes("smoke")));
});

test("generateManualTestCase uses description lines when present", () => {
  const testCase = generateManualTestCase({
    key: "PROJ-2",
    summary: "Checkout",
    description: "- Cart total is correct\n- Payment succeeds",
    labels: [],
    priority: "Medium"
  });

  assert.ok(testCase.steps.length >= 2);
  assert.ok(testCase.steps.some((s) => s.action.includes("Cart total")));
});
