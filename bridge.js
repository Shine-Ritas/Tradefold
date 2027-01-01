import { mkdir, writeFile, rename, readFile, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { parseResponse } from "./engine.js";
export const folder =
  homedir() +
  "/Library/Application Support/net.metaquotes.wine.metatrader5/drive_c/Program Files/MetaTrader 5/MQL5/Files/Tradefold";
export async function poll(dir = folder) {
  const nonce = randomUUID();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const req = dir + "/request.txt",
    res = dir + "/response.tsv";
  await writeFile(
    req + ".tmp",
    nonce + "\r\n" + (Math.floor(Date.now() / 1000) + 20) + "\r\n",
    { mode: 0o600 },
  );
  await rename(req + ".tmp", req);
  try {
    for (let i = 0; i < 80; i++) {
      await wait(200);
      let raw;
      try {
        raw = await readFile(res, "utf8");
      } catch (e) {
        if (e.code === "ENOENT") continue;
        throw e;
      }
      if (raw.startsWith(nonce)) return parseResponse(raw, nonce);
    }
    throw Error(
      "No response. Open MT5 Desktop and start Tradefold under Navigator → Services.",
    );
  } finally {
    await Promise.allSettled([unlink(req), unlink(res)]);
  }
}
