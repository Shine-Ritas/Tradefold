import { stats } from "./data.js";

const markets = [
  ["Tokyo", "Asia/Tokyo"],
  ["London", "Europe/London"],
  ["New York", "America/New_York"],
].map(([name, timeZone]) => [
  name,
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }),
]);

export function sessions(time) {
  return markets
    .filter(([, f]) => {
      const h = Number(f.format(time));
      return h >= 8 && h < 17;
    })
    .map(([name]) => name);
}

export function sessionResults(events, split) {
  const groups = new Map(markets.map(([name]) => [name, []]));
  for (const t of events) {
    if (!t.final) continue;
    const names = sessions(t.opened);
    for (const key of !names.length
      ? ["Outside sessions"]
      : split
        ? [names.join(" + ")]
        : names) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(t);
    }
  }
  return Array.from(groups, ([name, items]) => {
    const s = stats(items);
    return {
      name,
      items,
      ...s,
      total: +items.reduce((net, e) => net + e.result, 0).toFixed(8),
    };
  });
}

export function streaks(events, byDay) {
  const groups = new Map();
  for (const t of events) {
    if (!byDay && !t.final) continue;
    const key = byDay ? t.date : t.group;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  const items = [...groups.values()].map((list) => ({
    date: list[0].date,
    events: list,
    pnl: byDay ? stats(list).total : list[0].result,
  }));
  const runs = [];
  for (const item of items) {
    const sign = Math.sign(item.pnl);
    if (sign === 0 || runs.at(-1)?.sign !== sign)
      runs.push({ sign, items: [], net: 0 });
    const current = runs.at(-1);
    current.items.push(item);
    current.net += item.pnl;
  }
  const best = (sign) =>
    runs
      .filter((r) => r.sign === sign)
      .reduce((a, b) => (a && a.items.length > b.items.length ? a : b), null);
  return {
    items,
    runs,
    current: runs.at(-1),
    winning: best(1),
    losing: best(-1),
  };
}
