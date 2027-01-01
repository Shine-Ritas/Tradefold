import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { createServer } from "node:net";

const root = await mkdtemp(join(tmpdir(), "tradefold checks "));
const live = join(root, "live");
const processes = new Set();
const occupied = createServer();
occupied.on("error", (e) => {
  if (e.code !== "EADDRINUSE") throw e;
});
occupied.listen(4187, "127.0.0.1");
async function start(name) {
  const cwd = join(root, name);
  await mkdir(cwd, { recursive: true });
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL("../server.js", import.meta.url)), "--demo"],
    {
      cwd,
      env: {
        ...process.env,
        TRADEFOLD_HOME: live,
        TRADEFOLD_CONNECTOR: live,
        TRADEFOLD_NO_OPEN: "1",
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  processes.add(child);
  const lines = createInterface({ input: child.stdout });
  const [line] = await Promise.race([
    once(lines, "line"),
    once(child, "exit").then(() => {
      throw Error("Demo failed to start");
    }),
  ]);
  const url = line.split(" ")[1];
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.notEqual(url, "http://127.0.0.1:4187");
  assert.match(await (await fetch(url)).text(), /Tradefold/);
  const state = async () => (await fetch(url + "/api/state")).json();
  const { sample, accounts } = await state();
  assert.ok(sample.trades.length > 80);
  assert.deepEqual(accounts, []);
  const post = (path, data = {}) =>
    fetch(url + "/api/" + path, {
      method: "POST",
      headers: { Origin: url, "Content-Type": "application/json" },
      body: JSON.stringify({ generation: sample.generation, ...data }),
    });
  return { url, state, post, sample, child };
}
async function stop(child) {
  if (child.exitCode == null && child.signalCode == null) {
    const exit = once(child, "exit");
    child.kill();
    await exit;
  }
  processes.delete(child);
}
try {
  const a = await start("copy A"),
    b = await start("copy B");
  assert.notEqual(a.sample.generation, b.sample.generation);
  assert.equal((await a.post("sync")).status, 403);
  const id = a.sample.trades[1].id;
  const note = {
    id,
    details: { text: "Reviewed", photos: [], reviewed: true },
    images: ["data:image/png;base64,iVBORw0KGgo="],
  };
  const photo = (await (await a.post("note", note)).json()).photos[0];
  const daily = "demo:" + a.sample.trades[0].date;
  assert.ok((await a.post("note", { ...note, id: daily, images: [] })).ok);
  assert.equal((await b.state()).notes[id], undefined);
  const first = await (await a.post("support")).json();
  assert.equal(first.show, false);
  assert.ok(first.next > Date.now());
  await stop(a.child);
  const db = new DatabaseSync(
    join(root, "copy A", ".tradefold-demo", "sample.sqlite"),
  );
  db.exec("update settings set value='1' where id='supportNext'");
  db.close();
  const c = await start("copy A");
  assert.deepEqual(c.sample, a.sample);
  const claims = await Promise.all(
    [1, 2].map(async () => (await c.post("support")).json()),
  );
  assert.equal(claims.filter((x) => x.show).length, 1);
  assert.equal(claims[0].next, claims[1].next);
  assert.equal((await (await c.post("support")).json()).show, false);
  const saved = await c.state();
  assert.equal(saved.notes[daily].text, "Reviewed");
  assert.equal(saved.notes[id].photos[0], photo);
  assert.equal((await fetch(c.url + "/photo/" + photo)).status, 200);
  assert.ok((await c.post("reset")).ok);
  assert.equal((await c.post("note", note)).status, 409);
  assert.equal((await c.state()).notes[id], undefined);
  assert.equal((await fetch(c.url + "/photo/" + photo)).status, 404);
  assert.deepEqual((await b.state()).sample, b.sample);
  assert.deepEqual((await readdir(root)).sort(), ["copy A", "copy B"]);
  console.log("Demo isolation, persistence, reset and stale saves passed.");
} finally {
  occupied.close();
  await Promise.all([...processes].map(stop));
  await rm(root, { recursive: true, force: true, maxRetries: 4 });
}
