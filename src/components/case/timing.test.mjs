import assert from "node:assert/strict";
import { test } from "node:test";
import { createCues, createGovernor } from "./timing.ts";

const run = (governor, dt, seconds) => {
  let steps = 0;
  for (let t = 0; t < seconds; t += dt) steps += governor.slow(dt);
  return steps;
};

test("resolution only drops after frames stay slow for about a second", () => {
  assert.equal(run(createGovernor(), 1 / 60, 10), 0);
  assert.equal(run(createGovernor(), 1 / 30, 10), 0, "a 30 Hz screen is not slow");
  assert.equal(run(createGovernor(), 1 / 10, 1.8), 0, "not before a second of measuring");
  assert.equal(run(createGovernor(), 1 / 10, 2.3), 1);
  const hitchy = createGovernor();
  run(hitchy, 1 / 60, 1.5);
  assert.equal(hitchy.slow(.2) || run(hitchy, 1 / 60, 3), 0, "one hitch is not slow");
  assert.equal(hitchy.slow(20) || run(hitchy, 1 / 60, 3), 0, "nor is one long stall");
  assert.equal(run(createGovernor(), 2, 20) > 0, true, "frames of two seconds each are slow");
});

test("a reset forgets the frames before it", () => {
  const governor = createGovernor();
  run(governor, 1 / 10, 1.8);
  governor.reset();
  assert.equal(run(governor, 1 / 10, 1.8), 0);
});

test("each sound fires once as the camera passes its place", () => {
  const cues = createCues(7);
  const heard = [];
  for (let x = 7; x <= 12; x += .05) heard.push(...cues(x, x));
  assert.deepEqual(heard, ["rustle", "strings", "hush"]);
});

test("passing a receipt on a fast scroll is not arriving, and starting past a cue is silent", () => {
  const passing = createCues(12);
  const heard = [];
  for (let x = 12; x >= 7; x -= .3) heard.push(...passing(x, 7));
  assert.deepEqual(heard, []);
  assert.deepEqual(createCues(12)(12, 12), []);
});
