import { DateTime } from "luxon";
import { createHash } from "node:crypto";

export function parseResponse(text, nonce) {
  const rows = text
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => line.split("\t"));
  const [token, server, login, currency, precision, amount] = rows.shift();
  // The original connector omitted balance. Missing and zero are distinct.
  const balance = amount === undefined ? null : Number(amount);
  if (
    amount !== undefined &&
    (!/^-?\d+(?:\.\d+)?$/.test(amount) || !Number.isFinite(balance))
  )
    throw Error("Invalid MT5 balance");
  const [end, count] = rows.pop() || [];
  if (
    !server ||
    token !== nonce ||
    !/^\d+$/.test(login) ||
    !/^\w{2,12}$/.test(currency) ||
    end !== "END" ||
    +count !== rows.length ||
    !/^\d$/.test(precision)
  )
    throw Error("Incomplete MT5 response");
  const id = createHash("sha256")
    .update(JSON.stringify([server, login]))
    .digest("hex")
    .slice(0, 24);
  const seen = new Set();
  const deals = rows.map((r) => {
    let [
      ticket,
      position,
      ms,
      type,
      entry,
      symbol,
      volume,
      profit,
      commission,
      swap,
      fee,
      price,
    ] = r;
    if (
      r.length !== 12 ||
      !/^\d+$/.test(ticket) ||
      !/^\d+$/.test(position) ||
      seen.has(ticket) ||
      !symbol ||
      !r.every((v, i) => i === 5 || (v !== "" && Number.isFinite(+v))) ||
      +volume <= 0 ||
      !["0", "1"].includes(type) ||
      !["0", "1", "2", "3"].includes(entry)
    )
      throw Error("Invalid or duplicate MT5 deal");
    seen.add(ticket);
    return {
      ticket,
      position,
      ms: +ms,
      type: +type,
      entry: +entry,
      symbol,
      volume: +volume,
      profit: +profit,
      commission: +commission,
      swap: +swap,
      fee: +fee,
      price: +price,
    };
  });
  return {
    id,
    name: server + " · •" + login.slice(-4),
    currency,
    precision: +precision,
    balance,
    deals,
  };
}

// MT5 records broker wall time. Ultima's default is seven hours ahead of New York.
export function instant(ms, clock) {
  if (clock === "NY+7")
    return DateTime.fromMillis(ms - 7 * 3600000, { zone: "utc" })
      .setZone("America/New_York", { keepLocalTime: true })
      .toMillis();
  return DateTime.fromMillis(ms, { zone: "utc" })
    .setZone(clock, { keepLocalTime: true })
    .toMillis();
}
export function settle(account, clock = "NY+7") {
  let positions = new Map(),
    events = [],
    missing = 0;
  const round = (n) => +n.toFixed(account.precision);
  const deals = account.deals
    .slice()
    .sort(
      (a, b) =>
        a.ms - b.ms ||
        a.ticket.length - b.ticket.length ||
        a.ticket.localeCompare(b.ticket),
    );
  for (const d of deals) {
    let {
      position,
      volume,
      profit,
      commission,
      swap,
      fee,
      entry,
      type,
      symbol,
      price,
      ticket,
    } = d;
    let pos = positions.get(position);
    const time = instant(d.ms, clock);
    if (entry !== 0) {
      if (
        !pos ||
        pos.type === type ||
        (entry !== 2 && volume > pos.left + 1e-7)
      ) {
        missing++;
        continue;
      }
      const closed = Math.min(pos.left, volume),
        fraction = closed / pos.left,
        weight = closed / volume;
      let c = round(pos.cost * fraction),
        f = round(pos.fee * fraction),
        s = round(pos.swap * fraction);
      pos.cost -= c;
      pos.fee -= f;
      pos.swap -= s;
      pos.left = +(pos.left - closed).toFixed(8);
      let exit = {
        id: account.id + "-" + ticket,
        group: pos.group,
        account: account.id,
        symbol,
        side: pos.type ? "Sell" : "Buy",
        opened: pos.opened,
        time,
        price,
        volume: closed,
        gross: profit,
        commission: round(c + commission * weight),
        swap: round(s + swap),
        fee: round(f + fee * weight),
        final: pos.left === 0,
      };
      exit.pnl = round(profit + exit.commission + exit.swap + exit.fee);
      pos.total = round(pos.total + exit.pnl);
      if (exit.final) {
        exit.result = pos.total;
        exit.size = pos.size;
        positions.delete(position);
      }
      events.push(exit);
      if (entry !== 2 || volume <= closed) continue;
      volume -= closed;
      commission -= round(commission * weight);
      fee -= round(fee * weight);
      swap = 0;
      pos = null;
    }
    if (!pos) {
      pos = {
        group: account.id + "-" + ticket,
        opened: time,
        type,
        left: 0,
        size: 0,
        total: 0,
        cost: 0,
        fee: 0,
        swap: 0,
      };
      positions.set(position, pos);
    }
    pos.size = +(pos.size + volume).toFixed(8);
    pos.left = +(pos.left + volume).toFixed(8);
    pos.cost += commission;
    pos.fee += fee;
    pos.swap += swap;
  }
  return { events, missing };
}
