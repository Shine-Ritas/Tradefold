import test from "node:test";
import assert from "node:assert/strict";
import { journalDays } from "./journal.js";

const owners = new Map([
  ["all", "Portfolio"],
  ["a", "Account A"],
]);
const load = (events, notes) =>
  journalDays(events, notes, owners, "2026-12-01", "2026-12-31");

test("review counts use final closes while daily P&L includes partial exits", () => {
  const events = [
    { date: "2026-12-01", pnl: 40, final: false, group: "p" },
    { date: "2026-12-02", pnl: -15, result: 25, final: true, group: "p" },
    { date: "2026-12-02", pnl: 0, result: 0, final: true, group: "q" },
  ];
  const [last, first] = load(events, {
    p: { reviewed: true },
    q: { text: "Draft" },
  });
  assert.equal(first.total, 40);
  assert.equal(first.completed, 0);
  assert.equal(first.reviewed, 0);
  assert.equal(last.total, -15);
  assert.equal(last.completed, 2);
  assert.equal(last.reviewed, 1);
  assert.equal(last.rate, 50);
});
test("include photo-only and portfolio days, exclude other accounts, empty notes and settings", () => {
  const days = load([], {
    "all:2026-12-05": { text: "Reflection" },
    "a:2026-12-05": { photos: ["photo"] },
    "b:2026-12-04": { text: "other" },
    "all:2026-12-07": { text: "  " },
    "all:2027-01-01": { text: "Late" },
    "evaluation-a": { rules: {} },
  });
  assert.equal(days.length, 1);
  assert.deepEqual(
    days[0].reflections.map((n) => n.owner),
    ["all", "a"],
  );
});
