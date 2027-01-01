import { test } from "node:test";
import assert from "node:assert/strict";
import { advance } from "./switch-check.js";
const account = (id) => ({
  id,
  name: id,
  events: [{ account: id, id: id + "-22", group: id + "-11" }],
});
const state = {
  accounts: [account("a"), account("b")],
  notes: { "a-11": { text: "First" } },
};
test("verification requires two distinct terminal logins and return to original", () => {
  const start = advance({}, state, "a");
  assert.equal(advance(start, state, "a"), start);
  assert.equal(advance(start, state, null), start);
  const switched = advance(start, state, "b");
  assert.equal(switched.phase, "return");
  assert.equal(advance(switched, state, "b"), switched);
  assert.equal(advance(switched, state, "a").phase, "complete");
  assert.equal(advance(switched, { ...state, notes: {} }, "a").phase, "error");
});
test("verification detects duplicate and misassigned exits and missing history", () => {
  for (const bad of [
    (a) => a.events.push(a.events[0]),
    (a) => (a.events[0].account = "b"),
    (a) => (a.missing = 1),
  ]) {
    const a = account("a");
    bad(a);
    assert.equal(advance({}, { accounts: [a], notes: {} }, "a").phase, "error");
  }
});
