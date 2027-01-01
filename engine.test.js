import { test } from "node:test";
import assert from "node:assert/strict";
import { parseResponse, settle, instant } from "./engine.js";
import { stats } from "./data.js";
import { poll } from "./bridge.js";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { setTimeout as wait } from "node:timers/promises";
function fixture(token = "abc", login = "111") {
  return (
    [
      [token, "Example", login, "USD", 2],
      [
        "12345678901234567890",
        7,
        1704067200000,
        0,
        0,
        "EURUSD",
        1,
        0,
        -2,
        0,
        0,
        1.01,
      ],
      [2, 7, 1704074400000, 1, 1, "EURUSD", 0.5, 102, -1, 0, 0, 1.02],
      [3, 7, 1704160800000, 1, 1, "EURUSD", 0.5, -27, -1, -1, 0, 1],
      ["END", 3],
    ]
      .map((r) => r.join("\t"))
      .join("\r\n") + "\r\n"
  );
}
test("trade history: partial exits, signed costs, one position", () => {
  const a = parseResponse(fixture(), "abc"),
    b = parseResponse(fixture("abc", "222"), "abc");
  const { events } = settle(a);
  assert.notEqual(a.id, b.id);
  assert.equal(events[0].pnl, 100);
  assert.equal(events[1].pnl, -30);
  assert.equal(events[0].group, events[1].group);
  assert.equal(stats(events).wins, 1);
  assert.equal(stats(events.slice(0, 1)).wins, 0);
  assert.equal(stats(events.slice(1)).wins, 1);
  assert.equal(stats(events).total, 70);
  assert.equal(stats(events).avg, 70);
  assert.equal(events[1].size, 1);
  assert.equal(events[1].result, 70);
  assert.deepEqual(settle(a), settle(a));
  assert.throws(() => parseResponse(fixture(), "bad"));
  assert.throws(() =>
    parseResponse(fixture().replace("END\t3", "END\t5"), "abc"),
  );
});
test("server clock winter, summer and midnight", () => {
  assert.equal(
    instant(Date.UTC(2026, 0, 1, 1), "NY+7"),
    Date.UTC(2025, 11, 31, 23),
  );
  assert.equal(
    instant(Date.UTC(2026, 6, 1, 1), "NY+7"),
    Date.UTC(2026, 5, 30, 22),
  );
});
test("request handshake and clean up", async () => {
  const dir = await mkdtemp(tmpdir() + "/tradefold-");
  try {
    let promise = poll(dir);
    await wait(100);
    const token = (await readFile(dir + "/request.txt", "utf8")).split("\r")[0];
    await writeFile(dir + "/response.tsv", fixture(token));
    const result = await promise;
    assert.equal(result.deals.length, 3);
    await assert.rejects(readFile(dir + "/request.txt"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
