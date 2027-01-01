import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { demoStore } from "./demo-store.js";

test("a later session keeps the original sample dates until reset", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(
    "create table settings(id text primary key, value text);create table notes(id text primary key, details text);create table photos(id text primary key)",
  );
  const open = () =>
    demoStore(
      db,
      (sql, ...params) => db.prepare(sql).run(...params),
      (fn) => fn(),
    );
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2025, 6, 14) });
  const original = open().load();
  t.mock.timers.tick(8 * 86400000);
  const reopened = open();
  assert.deepEqual(reopened.load(), original);
  reopened.reset(original.generation);
  assert.notEqual(reopened.load().trades[0].date, original.trades[0].date);
});
