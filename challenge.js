import { shift } from "./data.js";

export function validateRules(values) {
  const r = {
    name: values.name.trim(),
    start: values.start,
    zone: values.zone,
    model: values.model,
  };
  if (
    !r.name ||
    r.name.length > 60 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(r.start) ||
    shift(r.start, 0) !== r.start
  )
    throw Error("Enter a challenge name and valid start date.");
  if (!["Static", "Trailing"].includes(r.model))
    throw Error("Choose a loss model.");
  new Intl.DateTimeFormat("en", { timeZone: r.zone });
  for (const [key, min, max] of [
    ["initial", 0.00000001, 1e12],
    ["target", 0.001, 1000],
    ["daily", 0.001, 100],
    ["loss", 0.001, 100],
    ["days", 0, 10000],
    ["consistency", 0, 100],
    ["hour", 0, 23],
  ]) {
    const n = Number(values[key]);
    if (
      values[key] === "" ||
      !Number.isFinite(n) ||
      n < min ||
      n > max ||
      (["days", "hour"].includes(key) && !Number.isInteger(n))
    )
      throw Error("Check the " + key + " setting.");
    r[key] = n;
  }
  return r;
}

export function challenge(events, r, now, precision = 2) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: r.zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });
  function dateKey(ms) {
    const stamp = fmt.format(ms),
      date = stamp.slice(0, 10);
    return Number(stamp.slice(11, 13)) < r.hour ? shift(date, -1) : date;
  }
  const round = (n) => +n.toFixed(precision);
  const today = dateKey(now),
    target = round((r.initial * r.target) / 100),
    daily = round((r.initial * r.daily) / 100),
    limit = round((r.initial * r.loss) / 100);
  if (!target || !daily || !limit)
    throw Error(
      "The target or loss limit rounds to zero. Increase the amount or percentage.",
    );
  const days = [];
  let peak = 0,
    net = 0,
    worst = 0,
    worstDaily = 0,
    firstHit = null;
  for (const t of events) {
    if (t.time > now) continue;
    const date = dateKey(t.time);
    if (date < r.start) continue;
    if (days.at(-1)?.date !== date)
      days.push({ date, net: 0, low: 0, events: [] });
    const d = days.at(-1);
    d.events.push(t);
    d.net = round(d.net + t.pnl);
    d.low = Math.min(d.low, d.net);
    net = round(net + t.pnl);
    if (r.model === "Trailing") peak = Math.max(peak, net);
    const draw = round(peak - net);
    worst = Math.max(worst, draw);
    worstDaily = Math.max(worstDaily, -d.low);
    if (d.net <= -daily || draw >= limit) {
      d.hit = true;
      firstHit ??= {
        date,
        rule: d.net <= -daily ? "Daily loss" : "Overall loss",
      };
    }
  }
  const current = days.at(-1)?.date === today ? days.at(-1).net : 0;
  const best = days.reduce((m, d) => Math.max(m, d.net), 0);
  const share = net > 0 ? (best / net) * 100 : null;
  const ready =
    net >= target &&
    days.length >= r.days &&
    (!r.consistency || share <= r.consistency);
  return {
    days,
    net,
    current,
    today,
    best,
    share,
    firstHit,
    ready: ready && !firstHit,
    target,
    daily,
    limit,
    remaining: round(limit + net - peak),
    dailyRemaining: round(daily + current),
    floor: round(r.initial + peak - limit),
    worst,
    worstDaily,
  };
}
