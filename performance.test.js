import test from "node:test";
import assert from "node:assert/strict";
import { summarize, headline } from "./performance.js";

const trades = [
  { date: "2024-01-31", pnl: 200, final: true },
  {
    date: "2024-02-01",
    pnl: 25,
    final: false,
    account: "private",
    note: "private",
  },
  { date: "2024-02-02", pnl: -10, result: 15, final: true },
  { date: "2024-02-29", pnl: -5, result: -5, final: true },
  { date: "2024-03-01", pnl: 300, final: true },
];
test("monthly card respects boundaries, partial closes and leap day", () => {
  const s = summarize(trades, "2024-02-01", "2024-02-29", true);
  assert.equal(s.calendar.offset, 3);
  assert.equal(s.calendar.days.length, 29);
  assert.equal(s.calendar.days[28], -1);
  assert.equal(s.total, 10);
  assert.equal(s.count, 2);
  assert.equal(s.green, 1);
  assert.equal(s.red, 2);
  assert.equal(s.rate, "50.0%");
  assert.equal(s.factor, "3.00");
  assert.equal(s.sample, true);
  assert.ok(!JSON.stringify(s).includes("private"));
});
test("a partial-only period has P&L but no win rate", () => {
  const s = summarize(trades, "2024-02-01", "2024-02-01", false);
  assert.equal(s.calendar, null);
  assert.equal(s.rate, "—");
  assert.equal(s.count, 0);
  assert.equal(s.total, 25);
});
test("amounts respect precision, percentage requires positive capital, private mode hides amounts", () => {
  const s = summarize(trades, "2024-02-02", "2024-02-29", false);
  assert.deepEqual(headline(s, "money", "", "JPY", 0), [
    "Net P&L · JPY",
    "-15",
  ]);
  assert.equal(headline(s, "percent", "500", "USD", 2)[1], "-3.00%");
  for (const v of ["", 0, -1, NaN, Infinity])
    assert.equal(headline(s, "percent", v, "USD", 2), null);
  assert.deepEqual(headline(s, "private", 500, "USD", 2), [
    "Win rate",
    "50.0%",
  ]);
});
