import test from "node:test";
import assert from "node:assert/strict";
import { dayMs, reminder } from "./reminder.js";
const now = Date.UTC(2027, 0, 1);
test("first visit schedules without asking, including both interval endpoints", () => {
  for (let i = 0; i < 6; i++)
    assert.deepEqual(
      reminder(undefined, now, () => i / 6),
      { next: now + (5 + i) * dayMs, show: false },
    );
});
test("reloads never reroll the due date and missed prompts don't accumulate", () => {
  const due = now + 5 * dayMs;
  assert.deepEqual(reminder(due, due - 1), { next: due, show: false });
  assert.equal(reminder(due, due).show, true);
  const later = now + 30 * dayMs;
  const result = reminder(due, later, () => 0.999);
  assert.deepEqual(result, { next: later + 10 * dayMs, show: true });
  assert.equal(reminder(result.next, later).show, false);
});
