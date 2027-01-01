import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCSV, stats, shift } from "./data.js";
test("statistics include flat trades and net costs", () => {
  let t = parseCSV(
    "Time;Symbol;Type;Profit;Commission;Swap;Fee\n2026.12.31 09:35;EURUSD;buy;105;-3;-1;-1\n2026.12.31;XAUUSD;sell;-40;;;\n2027.01.01;EURUSD;sell;0;;;",
  );
  assert.deepEqual(stats(t), {
    total: 60,
    wins: 1,
    loss: 1,
    flat: 1,
    avg: 20,
    rate: (1 / 3) * 100,
    factor: 2.5,
  });
  assert.equal(t[0].date, "2026-12-31");
  assert.equal(shift(t[1].date, 1), t[2].date);
});
test("validate closed trades", () => {
  for (let row of [
    "2026-02-30,A,Buy,12",
    "2026-01-01,A,Sell,",
    "2026-01-01,A,Buy,invalid",
  ])
    assert.throws(() => parseCSV("date,symbol,side,pnl\n" + row));
  assert.equal(stats([]).factor, null);
  assert.equal(stats([{ pnl: 0.1 }, { pnl: 0.2 }]).total, 0.3);
});
