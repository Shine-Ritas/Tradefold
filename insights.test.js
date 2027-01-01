import test from "node:test";
import assert from "node:assert/strict";
import { sessions, sessionResults, streaks } from "./insights.js";
import { challenge, validateRules } from "./challenge.js";

test("session boundaries use market clocks including DST", () => {
  assert.deepEqual(sessions(Date.parse("2026-01-12T08:00Z")), ["London"]);
  assert.deepEqual(sessions(Date.parse("2026-07-13T07:00Z")), [
    "Tokyo",
    "London",
  ]);
  assert.deepEqual(sessions(Date.parse("2026-07-13T12:00Z")), [
    "London",
    "New York",
  ]);
  assert.deepEqual(sessions(Date.parse("2026-07-13T21:00Z")), []);
  assert.deepEqual(sessions(Date.parse("2026-01-12T21:00Z")), ["New York"]);
});
test("overlaps split once or count in both markets, using the final position result", () => {
  const opened = Date.parse("2026-07-13T12:00Z");
  const events = [
    { opened, pnl: 100, final: false },
    { opened, pnl: -25, result: 75, final: true },
  ];
  const split = sessionResults(events, true);
  assert.equal(
    split.reduce((n, g) => n + g.items.length, 0),
    1,
  );
  assert.equal(split.find((g) => g.name === "London + New York").total, 75);
  assert.deepEqual(
    sessionResults(events, false).map((g) => g.total),
    [0, 75, 75],
  );
});
test("streaks skip gaps and use realized days versus completed positions", () => {
  const events = [
    { date: "2026-01-02", pnl: 10, final: false },
    { date: "2026-01-05", pnl: 2, result: 12, final: true, group: "a" },
    { date: "2026-01-06", pnl: 0, result: 0, final: true, group: "b" },
    { date: "2026-01-08", pnl: -5, result: -5, final: true, group: "c" },
    { date: "2026-01-08", pnl: -3, result: -3, final: true, group: "d" },
  ];
  const d = streaks(events, true),
    p = streaks(events, false);
  assert.equal(d.winning.items.length, 2);
  assert.equal(d.current.net, -8);
  assert.equal(d.losing.items.length, 1);
  assert.equal(p.winning.items.length, 1);
  assert.equal(p.current.items.length, 2);
  assert.equal(p.runs[1].sign, 0);
  assert.equal(streaks([], true).current, undefined);
});
const rules = {
  name: "Trial",
  initial: 10000,
  target: 8,
  daily: 5,
  loss: 10,
  start: "2026-01-01",
  days: 2,
  model: "Static",
  zone: "UTC",
  hour: 0,
  consistency: 0,
};
const now = Date.parse("2026-01-02T20:00Z");
const close = (time, pnl) => ({ time: Date.parse(time + "Z"), pnl });
test("intraday loss hit is retained even after a recovery and reset", () => {
  const c = challenge(
    [
      close("2025-12-31T10:00", -999),
      close("2026-01-01T11:00", -500),
      close("2026-01-01T12:00", 1200),
      close("2026-01-02T12:00", 200),
      close("2026-01-03T01:00", -500),
    ],
    rules,
    now,
  );
  assert.equal(c.net, 900);
  assert.equal(c.worstDaily, 500);
  assert.equal(c.dailyRemaining, 700);
  assert.equal(c.remaining, 1900);
  assert.equal(c.firstHit.rule, "Daily loss");
  assert.equal(c.ready, false);
});
test("trailing loss follows highest realized close while static floor stays fixed", () => {
  const e = [close("2026-01-01T10:00", 2000), close("2026-01-01T12:00", -1000)];
  const c = challenge(e, { ...rules, model: "Trailing" }, now);
  assert.equal(c.firstHit.rule, "Overall loss");
  assert.equal(c.floor, 11000);
  assert.equal(c.remaining, 0);
  assert.equal(c.dailyRemaining, 500);
  assert.equal(challenge(e, rules, now).firstHit, null);
});
test("reset hour follows the firm's zone including summer time", () => {
  const c = challenge(
    [close("2026-07-13T20:59", 30), close("2026-07-13T21:00", 15)],
    { ...rules, zone: "America/New_York", hour: 17 },
    Date.parse("2026-07-13T22:00Z"),
  );
  assert.equal(c.current, 15);
  assert.equal(c.days.length, 2);
});
test("eligibility includes consistency, minimum days and target", () => {
  const e = [close("2026-01-01T12:00", 600), close("2026-01-02T12:00", 200)];
  assert.equal(challenge(e, rules, now).ready, true);
  assert.equal(challenge(e, { ...rules, consistency: 60 }, now).ready, false);
  assert.equal(challenge(e, { ...rules, days: 3 }, now).ready, false);
  assert.equal(challenge(e, { ...rules, target: 9 }, now).ready, false);
});
test("reject invalid rules", () => {
  assert.deepEqual(validateRules(rules), rules);
  for (const changes of [
    { daily: 0 },
    { start: "2026-02-30" },
    { hour: 24 },
    { initial: Infinity },
    { days: 1.5 },
    { zone: "invalid" },
  ])
    assert.throws(() => validateRules({ ...rules, ...changes }));
});
