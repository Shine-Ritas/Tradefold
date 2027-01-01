import { test } from "node:test";
import assert from "node:assert/strict";
import { parseResponse } from "./engine.js";
import { balanceSummary, formatBalance } from "./balance.js";
const response = (value) =>
  parseResponse("abc\tBroker\t1234\tUSD\t2" + value + "\r\nEND\t0\r\n", "abc");
test("balance arrives independently of deals and legacy exports stay unknown", () => {
  assert.equal(response("\t0.00").balance, 0);
  assert.equal(response("\t-23.71").balance, -23.71);
  assert.equal(response("").balance, null);
  assert.throws(() => response("\t"));
  assert.throws(() => response("\tNaN"));
});
test("display balances by currency, distinguish active and missing data", () => {
  const a = { id: "a", currency: "USD", precision: 2, balance: 1.1 };
  const b = { ...a, id: "b", balance: 2.2 };
  const c = { ...a, id: "c", currency: "EUR", balance: 100 };
  assert.equal(balanceSummary([a, b, c], "USD", "a").amount, 3.3);
  assert.equal(balanceSummary([a, b, c], "EUR", "a").label, "Last balance");
  assert.equal(balanceSummary([a], "USD", "a").label, "Current balance");
  assert.equal(
    balanceSummary([a, { ...b, balance: null }], "USD", "a").amount,
    null,
  );
  assert.equal(formatBalance(0, "USD", 2), "0.00 USD");
  assert.equal(formatBalance(null, "USD", 2), "Unavailable");
});
