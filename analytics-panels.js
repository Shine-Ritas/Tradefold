import { sessionResults, streaks } from "./insights.js";
import { challenge, validateRules } from "./challenge.js";
const tone = (v) => (v > 0 ? "green" : v < 0 ? "red" : "");
const percent = (v) => v.toFixed(1) + "%";
const metric = (label, value, detail = "", color = "") =>
  `<div class="measure"><small>${label}</small><strong class="${color}">${value}</strong><small>${detail}</small></div>`;
function bar(value, goal, color = "") {
  return `<div class="track"><i class="${color}" style="width:${Math.min(100, Math.max(0, (value / goal) * 100))}%"></i></div>`;
}
function hourChart(t, zone, money, drill) {
  const hours = Array.from({ length: 24 }, () => ({ net: 0, items: [] }));
  for (const e of t)
    if (e.final) {
      const bucket = hours[Number(e.hour)];
      bucket.items.push(e);
      bucket.net += e.result;
    }
  const scale = Math.max(1, ...hours.map((h) => Math.abs(h.net)));
  return `<h3>Net P&L by entry hour · ${zone}</h3><div class="hour-grid">${hours
    .map((h, i) => {
      const hour = String(i).padStart(2, "0");
      if (!h.items.length) return "<span><small>" + hour + "</small></span>";
      const title =
        hour +
        ":00 · " +
        money(h.net) +
        " · " +
        h.items.length +
        (h.items.length === 1 ? " trade" : " trades");
      return `<span style="--magnitude:${Math.max(2, (Math.abs(h.net) / scale) * 42)}%">${drill(hour, h.items, true, "hour " + tone(h.net), title)}</span>`;
    })
    .join(
      "",
    )}</div><p>Each position appears once here. Select a bar for its trades.</p>`;
}
export function sessionPanel({ t, split, segment, money, drill, zone }) {
  const results = sessionResults(t, split);
  const max = results.reduce((m, x) => Math.max(m, Math.abs(x.total)), 1);
  return `<article class="insight"><div class="row"><h2>Entry sessions</h2>${segment(["Split overlaps", "By market"], split ? "Split overlaps" : "By market", "sessions")}</div>
 <p>08:00–17:00 in each city's local time, including daylight saving changes. ${split ? "Overlapping entries appear in their own row." : "An entry during two sessions counts in both rows. Do not sum these rows."}</p>
 <div class="session-grid">${results
   .map((r) => {
     const n = r.items.length;
     const label = n ? drill(r.name, r.items, true) : r.name;
     return `<section><div class="row">${label}<small>${n} ${n === 1 ? "trade" : "trades"}</small></div><strong class="${tone(r.total)}">${n ? money(r.total) : "—"}</strong>${bar(Math.abs(r.total), max, tone(r.total))}
 <div class="session-stats"><small>Win rate<b>${n ? percent(r.rate) : "—"}</b></small><small>Avg. result<b>${n ? money(r.avg) : "—"}</b></small><small>Profit factor<b>${r.factor === null ? "—" : r.factor === Infinity ? "∞" : r.factor.toFixed(2)}</b></small></div></section>`;
   })
   .join("")}</div>
 <p>Bars compare absolute net results. Select a session to inspect completed trades. Each trade uses its first entry time and full result on the final close date.</p>${hourChart(t, zone, money, drill)}</article>`;
}
export function streakPanel({ t, byDay, segment, money, drill }) {
  const { items, runs, current, winning, losing } = streaks(t, byDay);
  const kind = (sign) => (sign > 0 ? "Winning" : sign < 0 ? "Losing" : "Flat");
  const span = (r) =>
    r.items[0].date +
    (r.items.at(-1).date !== r.items[0].date
      ? " – " + r.items.at(-1).date
      : "");
  const block = (label, r) =>
    metric(
      label,
      r
        ? r.sign === 0
          ? "Flat"
          : r.items.length +
            " " +
            (byDay
              ? r.items.length === 1
                ? "day"
                : "days"
              : r.items.length === 1
                ? "trade"
                : "trades")
        : "—",
      r ? span(r) : "",
      tone(r?.sign),
    );
  return `<article class="insight"><div class="row"><h2>Trading streaks</h2>${segment(["Days", "Trades"], byDay ? "Days" : "Trades", "streaks")}</div>
 <p>${byDay ? "Each active day uses realized P&L, including partial closes. Inactive days are skipped." : "Positions count once, in final close order, using their full results."} Break-even results end a streak. Counts stay within the selected dates.</p>
 <div class="measures">${block(current ? kind(current.sign) + " · Latest" : "Latest", current)}${block("Longest win streak", winning)}${block("Longest loss streak", losing)}</div>
 ${
   items.length
     ? `<h3>Latest ${Math.min(items.length, 30)} · Oldest first</h3><div class="trail">${items
         .slice(-30)
         .map((it) =>
           drill(
             it.pnl > 0 ? "W" : it.pnl < 0 ? "L" : "–",
             it.events,
             !byDay,
             tone(it.pnl) || "flat",
             it.date + " · " + money(it.pnl),
           ),
         )
         .join("")}</div>
 <div class="scroll"><table><thead><tr><th>Recent streaks</th><th>Dates</th><th>Length</th><th>Net P&L</th></tr></thead><tbody>${runs
   .slice(-10)
   .reverse()
   .map(
     (r) =>
       `<tr><td>${drill(
         kind(r.sign),
         r.items.flatMap((i) => i.events),
         !byDay,
       )}</td><td>${span(r)}</td><td>${r.items.length}</td><td class="${tone(r.net)}">${money(r.net)}</td></tr>`,
   )
   .join("")}</tbody></table></div>`
     : '<p class="empty">No results for this period.</p>'
 }</article>`;
}

export function defaults(zone, today, example) {
  return {
    name: example ? "Sample evaluation" : "My evaluation",
    initial: example ? 100000 : "",
    start: example ? today.slice(0, 7) + "-01" : today,
    target: 8,
    daily: 5,
    loss: 10,
    model: "Static",
    days: 5,
    consistency: 0,
    zone,
    hour: 0,
  };
}

export function editRules({ rules, modal, esc, precision, save }) {
  const input = (key, label, type = "number") =>
    `<label>${label}<input required type="${type}" name="${key}" value="${esc(rules[key])}" ${type === "number" ? 'step="any" min="0"' : ""}></label>`;
  const select = (key, label, options) =>
    `<label>${label}<select name="${key}">${[...new Set([rules[key], ...options])].map((x) => `<option>${esc(x)}</option>`).join("")}</select></label>`;
  modal(
    "Evaluation rules",
    input("name", "Challenge name", "text") +
      '<div class="pair">' +
      input("start", "First trading day", "date") +
      input("initial", "Starting balance") +
      input("target", "Profit target %") +
      input("days", "Minimum active days") +
      input("daily", "Daily loss %") +
      input("loss", "Overall loss %") +
      select("model", "Overall floor", ["Static", "Trailing"]) +
      input("consistency", "Best day cap % (0 off)") +
      "</div>" +
      select("zone", "Reset time zone", [
        "UTC",
        ...Intl.supportedValuesOf("timeZone"),
      ]) +
      input("hour", "Reset hour (0–23, local time)") +
      "<p>Check the example values against your firm's rules. Percent limits use the starting balance. A trailing floor follows the highest realized balance after each close. The best day cap compares the best day's profit with net profit.</p>",
    "Save rules",
    async (values) => {
      const r = validateRules(values);
      challenge([], r, Date.now(), precision);
      await save(r);
    },
  );
}

export function propPanel({
  account,
  rules: r,
  example,
  money,
  esc,
  btn,
  drill,
  precision,
}) {
  if (!account)
    return (
      '<article class="insight"><h2>Track one account at a time</h2><p>Select the account used for your evaluation. Each account keeps its own rules.</p>' +
      btn("accounts", "Choose account", "primary") +
      "</article>"
    );
  if (!r)
    return (
      '<article class="insight"><h2>Set up an evaluation</h2><p>' +
      esc(account.name) +
      " · " +
      esc(account.currency) +
      "</p><p>Enter the starting balance, target, loss limits and reset time for this account. The tracker uses realized closes from the start date, independent of the calendar range.</p>" +
      btn("rules", "Set evaluation rules", "primary") +
      "</article>"
    );
  const c = challenge(
    account.events,
    r,
    account.id === "demo"
      ? Math.max(Date.now(), account.events.at(-1)?.time || 0)
      : Date.now(),
    precision,
  );
  const status = c.firstHit
    ? c.firstHit.rule + " limit reached · " + c.firstHit.date
    : account.missing
      ? "Incomplete history"
      : c.today < r.start
        ? "Starts " + r.start
        : c.ready
          ? "Tracked goals met"
          : "In progress";
  const gauge = (name, value, max, caption, limit = false) =>
    metric(
      name,
      money(value),
      bar(
        limit ? max - value : value,
        max,
        limit ? (value <= 0 ? "red" : "") : tone(value),
      ) + caption,
      limit ? (value <= 0 ? "red" : "") : tone(value),
    );
  return `<article class="insight"><div class="row"><h2>${esc(r.name)}</h2>${btn("rules", "Edit rules")}</div>
 <p>${esc(account.name)} · ${esc(account.currency)} · Since ${r.start} · Resets ${String(r.hour).padStart(2, "0")}:00 ${esc(r.zone)}</p>
 <div class="rule-status ${c.firstHit ? "red" : ""}">${status}</div>
 <p>${example ? "Illustrative rules. " : ""}Closed trades only. Floating P&L, deposits and withdrawals are excluded. Check your firm's dashboard for official limits and status.</p>
 <div class="measures">
 ${gauge("Net profit", c.net, c.target, "Target " + money(c.target) + " · " + r.target + "%")}
 ${gauge("Daily loss room", c.dailyRemaining, c.daily, "Daily limit " + money(c.daily) + " · " + r.daily + "%", true)}
 ${gauge("Overall loss room", c.remaining, c.limit, r.model + " floor " + money(c.floor) + " · " + r.loss + "%", true)}
 ${metric("Estimated balance", money(r.initial + c.net), "Started at " + money(r.initial))}
 ${metric("Active days", c.days.length + (r.days ? " / " + r.days : ""), "Days with a realized close")}
 ${metric("Best day share", c.share === null ? "—" : percent(c.share), r.consistency ? "Cap " + r.consistency + "%" : "No cap", r.consistency && c.share > r.consistency ? "red" : "")}
 </div><p>Today (${c.today}) · ${money(c.current)} &nbsp; / &nbsp; Worst daily loss · ${money(c.worstDaily)} &nbsp; / &nbsp; Largest loss from ${r.model === "Static" ? "start" : "peak"} · ${money(c.worst)}</p>
 <p>Loss bars show the portion used. Room can rise after profits. A limit hit remains flagged after recovery.</p>
 ${
   c.days.length
     ? `<div class="scroll"><table><thead><tr><th>Latest trading days</th><th>Closes</th><th>Day low</th><th>Net P&L</th></tr></thead><tbody>${c.days
         .slice(-15)
         .reverse()
         .map(
           (d) =>
             `<tr><td>${drill(d.date, d.events, false)}${d.hit ? ' <span class="red">Limit hit</span>' : ""}</td><td>${d.events.length}</td><td>${money(d.low)}</td><td class="${tone(d.net)}">${money(d.net)}</td></tr>`,
         )
         .join("")}</tbody></table></div>`
     : "<p>No recorded closes since the evaluation started.</p>"
 }</article>`;
}
