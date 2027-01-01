import test from "node:test";
import assert from "node:assert/strict";
import { selectTrades, reviewTotals } from "./review.js";
const exits = [
  { group: "A", symbol: "EURUSD", side: "Buy", pnl: 100, final: false },
  {
    group: "A",
    symbol: "EURUSD",
    side: "Buy",
    pnl: -30,
    final: true,
    result: 70,
  },
  {
    group: "B",
    symbol: "EURUSD",
    side: "Sell",
    pnl: -5,
    final: true,
    result: -5,
  },
  { group: "C", symbol: "GBPUSD", side: "Buy", pnl: 0, final: true, result: 0 },
];
const notes = {
  A: { reviewed: true, strategy: "Breakout", emotion: "Calm" },
  B: { lesson: "Wait for breakout" },
};
const pick = (overrides) =>
  selectTrades(exits, notes, {
    mode: "Positions",
    outcome: "All",
    side: "Both",
    query: "",
    review: "All",
    ...overrides,
  });
test("completed position win survives losing final exit", () => {
  assert.deepEqual(pick({ outcome: "Wins" }), [exits[1]]);
  assert.deepEqual(pick({ outcome: "Losses", mode: "Exits" }), [
    exits[1],
    exits[2],
  ]);
  assert.deepEqual(pick({ outcome: "Flat" }), [exits[3]]);
  assert.equal(reviewTotals(pick({}), true).net, 65);
  assert.equal(reviewTotals(exits, false).net, 65);
  assert.equal(reviewTotals([], true).winRate, null);
});
test("combine keyword, direction and manual review filters", () => {
  assert.deepEqual(pick({ query: "EUR calm  breakout", review: "Reviewed" }), [
    exits[1],
  ]);
  assert.deepEqual(
    pick({ query: "breakout", side: "Sell", review: "Unreviewed" }),
    [exits[2]],
  );
  assert.deepEqual(
    pick({ mode: "Exits", review: "Reviewed" }),
    exits.slice(0, 2),
  );
});
