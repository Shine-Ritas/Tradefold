// Run the real HTTP, SQLite and connector code in an isolated home directory.
// Only synthetic terminal responses are ever supplied in this test.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { tmpdir, homedir } from "node:os";
import { mkdtemp, readFile, writeFile, rm, rename } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { folder } from "./bridge.js";

test(
  "sync after account switches retains history and annotations without duplicating closes",
  { timeout: 15000 },
  async (t) => {
    const home = await mkdtemp(tmpdir() + "/tradefold-sync-");
    assert.ok(folder.startsWith(homedir() + "/"));
    const files = home + folder.slice(homedir().length);
    const listener = createServer().listen(0, "127.0.0.1");
    await once(listener, "listening");
    const port = listener.address().port;
    await new Promise((r) => listener.close(r));
    const server = spawn(process.execPath, ["server.js"], {
      env: {
        ...process.env,
        TRADEFOLD_TEST: "",
        TRADEFOLD_CONNECTOR: files,
        USERPROFILE: home,
        HOME: home,
        TRADEFOLD_HOME: home,
        PORT: String(port),
      },
      stdio: ["ignore", "pipe", "inherit"],
    });
    t.after(async () => {
      if (server.exitCode === null && server.signalCode === null) {
        const end = once(server, "exit");
        server.kill();
        await end;
      }
      await rm(home, { recursive: true, force: true });
    });
    await Promise.race([
      once(server.stdout, "data"),
      once(server, "exit").then(() => {
        throw Error("Local server failed to start");
      }),
    ]);
    const origin = "http://127.0.0.1:" + port;
    async function api(route, data) {
      const r = await fetch(
        origin + "/api/" + route,
        data
          ? {
              method: "POST",
              headers: { Origin: origin, "Content-Type": "application/json" },
              body: JSON.stringify(data),
            }
          : {},
      );
      assert.equal(r.status, 200);
      return r.json();
    }
    async function sync(login, rows, balance = login === 1 ? 1200 : 800) {
      const result = api("sync", {});
      let nonce;
      for (let n = 0; n < 150 && !nonce; n++) {
        await sleep(15);
        try {
          nonce = (await readFile(files + "/request.txt", "utf8")).slice(0, 36);
        } catch (e) {
          if (e.code !== "ENOENT") throw e;
        }
      }
      assert.ok(nonce);
      const response = [
        [nonce, "Test Broker", login, login === 1 ? "USD" : "EUR", 2, balance],
        ...rows,
        ["END", rows.length],
      ]
        .map((row) => row.join("\t"))
        .join("\r\n");
      await writeFile(files + "/response.tmp", response);
      await rename(files + "/response.tmp", files + "/response.tsv");
      return result;
    }
    const entry = [11, 41, 1704067200000, 0, 0, "EURUSD", 1, 0, -2, 0, 0, 1.01];
    const partial = [
      12,
      41,
      1704074400000,
      1,
      1,
      "EURUSD",
      0.5,
      102,
      -1,
      0,
      0,
      1.02,
    ];
    const close = [
      13,
      41,
      1704160800000,
      1,
      1,
      "EURUSD",
      0.5,
      -27,
      -1,
      -1,
      0,
      1,
    ];
    const a = await sync(1, [entry, partial]);
    const initial = (await api("state")).accounts[0].events[0];
    assert.equal(initial.final, false);
    assert.equal(initial.pnl, 100);
    await api("note", {
      id: initial.group,
      details: { text: "Retest", reviewed: true, photos: [] },
      images: [],
    });
    const b = await sync(2, [entry, partial, close]);
    assert.notEqual(a.active, b.active);
    const reconnect = await sync(1, [close]);
    assert.equal(a.active, reconnect.active);
    const repeat = await sync(1, [entry, partial, close]);
    assert.equal(repeat.version, reconnect.version);
    const balanceOnly = await sync(1, [entry, partial, close], 1250.25);
    assert.notEqual(balanceOnly.version, repeat.version);
    const state = await api("state");
    assert.equal(state.accounts.length, 2);
    for (const account of state.accounts) {
      assert.equal(account.balance, account.id === a.active ? 1250.25 : 800);
      assert.equal(account.events.length, 2);
      const final = account.events[1];
      assert.equal(final.result, 70);
      assert.equal(final.final, true);
      assert.equal(
        state.notes[final.group]?.text,
        account.id === a.active ? "Retest" : undefined,
      );
    }
  },
);
