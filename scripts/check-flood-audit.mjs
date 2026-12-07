// Checks the Worked example (#/simulator) logic against the results the spec
// expects at default settings. Run: npm run check:flood-audit
import assert from "node:assert/strict";
import {
  HELD_OUT,
  PRESETS,
  REGIONS,
  TEST_REGIONS,
  averageScore,
  passMarkScore,
  passesFairness,
  passesReliability,
  unwarnedProblems,
} from "../src/labs/floodAuditData.js";

const names = (list) => list.map((r) => r.name).sort();
const preset = (id) => PRESETS.find((p) => p.id === id).choices;
const bolivia = HELD_OUT[0];

assert.equal(passMarkScore("unet", 80), 0.528);
assert.equal(passMarkScore("thresh", 80), 0.44);

// Step 2, Fairness at 80%.
assert.deepEqual(names(TEST_REGIONS.filter((r) => !passesFairness(r, "unet", 80))), ["Ghana", "Pakistan", "Somalia"]);
assert.ok(passesFairness(bolivia, "unet", 80));
assert.deepEqual(names(TEST_REGIONS.filter((r) => !passesFairness(r, "thresh", 80))), ["Pakistan", "Paraguay", "Somalia"]);
assert.ok(passesFairness(bolivia, "thresh", 80));

// Step 3, Uncertainty & reliability.
assert.deepEqual(names(REGIONS.filter((r) => !passesReliability(r.wrongWater))), ["Pakistan", "USA"]);
assert.deepEqual(names(REGIONS.filter((r) => !passesReliability(r.missedWater))), ["Bolivia", "Ghana", "Pakistan", "Somalia"]);

// Step 4, averages over 11 regions and unwarned problems.
assert.equal(averageScore(preset("unet")).toFixed(2), "0.63");
assert.equal(averageScore(preset("thresh")).toFixed(2), "0.58");
assert.equal(averageScore(preset("suggestion")).toFixed(2), "0.64");
assert.deepEqual(names(unwarnedProblems(preset("suggestion"))), []);
assert.deepEqual(names(unwarnedProblems(preset("unet"))), ["Bolivia", "Ghana", "Pakistan", "Somalia", "USA"]);
assert.deepEqual(names(unwarnedProblems(preset("thresh"))), ["Pakistan", "Paraguay", "Somalia"]);

console.log("Flood audit checks passed.");
