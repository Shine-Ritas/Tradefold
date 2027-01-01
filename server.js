import { reminder } from "./reminder.js";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";
import { settle } from "./engine.js";
import { poll } from "./bridge.js";
import { DateTime } from "luxon";
import { resolve } from "node:path";
import { demoStore } from "./demo-store.js";
import { openDemo } from "./scripts/open.js";
const demoMode = process.argv.includes("--demo");
process.umask(0o077);
const home = demoMode
  ? resolve(".tradefold-demo")
  : process.env.TRADEFOLD_HOME ||
    homedir() + "/Library/Application Support/Tradefold";
mkdirSync(home, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(
  home + (demoMode ? "/sample.sqlite" : "/journal.sqlite"),
);
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, raw TEXT, clock TEXT, summary TEXT, synced INTEGER);
 CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, details TEXT);
 CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, owner TEXT, mime TEXT, bytes BLOB);
 CREATE TABLE IF NOT EXISTS settings(id TEXT PRIMARY KEY, value TEXT);`);
const run = (sql, ...a) => db.prepare(sql).run(...a);
function transaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    let v = fn();
    db.exec("COMMIT");
    return v;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const samples = demoMode ? demoStore(db, run, transaction) : null;
let active = null,
  working = null,
  version = randomUUID();
function store(a) {
  let row = db.prepare("select * from accounts where id=?").get(a.id);
  let clock = row?.clock || "NY+7";
  // Retain older fills if the broker supplies a shorter history on reconnect.
  if (row) {
    const previous = JSON.parse(row.raw);
    if (previous.currency !== a.currency)
      throw Error("Check account currency before syncing");
    const map = new Map(previous.deals.map((x) => [x.ticket, x]));
    for (let d of a.deals) map.set(d.ticket, d);
    a.deals = [...map.values()];
  }
  const raw = JSON.stringify(a),
    synced = Date.now();
  if (raw !== row?.raw) {
    let { events, missing } = settle(a, clock);
    const { id, name, currency, precision, balance } = a;
    run(
      "INSERT OR REPLACE INTO accounts VALUES(?,?,?,?,?)",
      id,
      raw,
      clock,
      JSON.stringify({
        id,
        name,
        currency,
        precision,
        balance,
        events,
        missing,
      }),
      synced,
    );
    version = randomUUID();
  } else run("update accounts set synced=? where id=?", synced, a.id);
  active = a.id;
  return { active, synced, version };
}
function state() {
  return {
    supportSchedule: true,
    sample: samples?.load(),
    accounts: db
      .prepare("select summary,clock,synced from accounts order by rowid")
      .all()
      .map((r) => ({
        ...JSON.parse(r.summary),
        clock: r.clock,
        synced: r.synced,
      })),
    notes: Object.fromEntries(
      db
        .prepare("select * from notes")
        .all()
        .map((r) => [r.id, JSON.parse(r.details)]),
    ),
    zone: db.prepare("select value from settings where id='zone'").get()?.value,
    version,
  };
}
const port = demoMode ? 0 : Number(process.env.PORT || 4187);
let host;
const validZone = (z) =>
  typeof z === "string" && DateTime.now().setZone(z).isValid;
const types = {
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  html: "text/html",
};
const server = createServer(async (req, res) => {
  const url = req.url;
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const json = (body, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (
    req.headers.host !== host ||
    (req.headers.origin && req.headers.origin !== "http://" + host) ||
    req.headers["sec-fetch-site"] === "cross-site"
  )
    return json({}, 403);
  try {
    if (req.method === "GET") {
      if (url === "/api/state") return json(state());
      if (/^\/photo\/[a-f0-9-]{36}$/.test(url)) {
        let p = db.prepare("select * from photos where id=?").get(url.slice(7));
        if (p) {
          res.writeHead(200, { "Content-Type": p.mime });
          return res.end(p.bytes);
        }
      }
      if (
        url === "/" ||
        url === "/icon.svg" ||
        /^\/assets\/[\w.-]+\.(js|css|woff2|svg)$/.test(url)
      ) {
        let path = url === "/" ? "/index.html" : url,
          bytes = await readFile(
            new URL(
              (demoMode ? "./dist-demo" : "./dist") + path,
              import.meta.url,
            ),
          );
        res.writeHead(200, { "Content-Type": types[path.split(".").at(-1)] });
        return res.end(bytes);
      }
      return json({}, 404);
    }
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json" ||
      req.headers.origin !== "http://" + host
    )
      return json({}, 403);
    let chunks = [],
      size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 24000000)
        return json({ error: "Use smaller screenshots." }, 413);
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (samples) {
      if (url === "/api/sync") return json({ error: "Demo only" }, 403);
      if (url === "/api/reset") {
        samples.reset(body.generation);
        return json(state());
      }
    }
    if (url === "/api/support") {
      // Claim an interval atomically across tabs and demo launches on different ports.
      return json(
        transaction(() => {
          samples?.check(body.generation);
          const next = Number(
            db
              .prepare("select value from settings where id='supportNext'")
              .get()?.value,
          );
          const result = reminder(next);
          if (result.next !== next)
            run(
              "insert or replace into settings values ('supportNext',?)",
              String(result.next),
            );
          return result;
        }),
      );
    }
    if (url === "/api/sync") {
      if (process.env.TRADEFOLD_TEST)
        return json({ error: "Offline test" }, 503);
      working ??= poll(process.env.TRADEFOLD_CONNECTOR)
        .then(store)
        .finally(() => (working = null));
      return json(await working);
    }
    if (url === "/api/settings") {
      if (!validZone(body.zone)) throw Error("Check reporting time zone");
      transaction(() => {
        samples?.check(body.generation);
        for (let [id, z] of Object.entries(body.clocks)) {
          if (z !== "NY+7" && !validZone(z)) throw Error("Check broker time");
          let r = db.prepare("select * from accounts where id=?").get(id);
          if (r && r.clock !== z)
            run(
              "update accounts set clock=?,summary=? where id=?",
              z,
              JSON.stringify({
                ...JSON.parse(r.summary),
                ...settle(JSON.parse(r.raw), z),
              }),
              id,
            );
        }
        run("insert or replace into settings values ('zone',?)", body.zone);
      });
      version = randomUUID();
      return json(state());
    }
    if (url === "/api/note") {
      const { id, details, images } = body;
      if (!/^[\w:-]{1,180}$/.test(id)) throw Error("Invalid entry");
      const saved = transaction(() => {
        samples?.check(body.generation);
        let photos = db
          .prepare("select id from photos where owner=?")
          .all(id)
          .map((p) => p.id);
        for (let key of photos)
          if (!details.photos.includes(key))
            run("delete from photos where owner=? and id=?", id, key);
        photos = photos.filter((k) => details.photos.includes(k));
        for (let image of images) {
          const [head, data] = image.split(",");
          if (!/^data:image\/(png|jpeg|webp);base64$/.test(head) || !data)
            throw Error("Use PNG, JPEG or WebP screenshots");
          const key = randomUUID();
          run(
            "insert into photos values(?,?,?,?)",
            key,
            id,
            head.slice(5, -7),
            Buffer.from(data, "base64"),
          );
          photos.push(key);
        }
        details.photos = photos;
        run(
          "insert or replace into notes values (?,?)",
          id,
          JSON.stringify(details),
        );
        return details;
      });
      version = randomUUID();
      return json(saved);
    }
    json({}, 404);
  } catch (e) {
    if (samples && e.message.startsWith("Demo reset"))
      return json({ error: e.message }, 409);
    json(
      {
        error: e.message.startsWith("No response")
          ? e.message
          : "Could not complete this request. Check MT5 and your local storage.",
      },
      400,
    );
    console.warn(e.code || e.name);
  }
});
server.listen(port, "127.0.0.1", () => {
  host = "127.0.0.1:" + server.address().port;
  console.log("Tradefold http://" + host);
  if (demoMode) openDemo("http://" + host);
});
