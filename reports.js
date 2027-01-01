import { stats, day } from "./data";
export function reportView({
  t,
  report,
  segment,
  esc,
  money,
  note,
  zone,
  register,
}) {
  const closed = t.filter((x) => x.final),
    s = stats(t),
    sum = (list, key) => list.reduce((n, x) => n + x[key], 0);
  const options = [
    "Performance",
    "Growth",
    "Risk",
    "Trades",
    "Time",
    "Consistency",
    "Costs",
    "Journal",
  ];
  let out =
    '<div class="row"><h2>Detailed reports</h2>' +
    segment(options, report, "report") +
    "</div>";
  if (!t.length) return out + '<p class="empty">No closes in this period</p>';
  function metrics(o) {
    return (
      '<div class="metrics">' +
      Object.entries(o)
        .map(
          ([k, v]) =>
            "<div><small>" + k + "</small><strong>" + v + "</strong></div>",
        )
        .join("") +
      "</div>"
    );
  }
  function group(list, fn) {
    const g = new Map();
    for (const e of list) {
      const k = fn(e) || "Untagged";
      if (!g.has(k)) g.set(k, []);
      g.get(k).push(e);
    }
    return [...g.entries()].sort(([a], [b]) =>
      String(a).localeCompare(String(b)),
    );
  }
  function table(title, fn, list = closed, realized = false) {
    return (
      '<div class="scroll"><table><thead><tr><th>' +
      title +
      "</th><th>Trades</th><th>Win rate</th><th>Net P&L</th></tr></thead><tbody>" +
      group(list, fn)
        .map(([k, g]) => {
          const v = stats(g),
            n = v.wins + v.loss + v.flat,
            total = realized ? v.total : sum(g, "result");
          return (
            "<tr><td>" +
            '<button type="button" class="drill" data-act="drill:' +
            register({
              label: title + " · " + k,
              events: g,
              positions: !realized,
            }) +
            '">' +
            esc(k) +
            ' <span aria-hidden="true">›</span></button>' +
            "</td><td>" +
            n +
            "</td><td>" +
            (n ? v.rate.toFixed(1) + "%" : "—") +
            '</td><td class="' +
            (total < 0 ? "red" : "green") +
            '">' +
            money(total) +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>"
    );
  }
  const days = group(t, (x) => x.date).map(([date, items]) => ({
    date,
    pnl: stats(items).total,
  }));
  function streak(list, fn) {
    let n = 0,
      best = 0;
    for (const x of list) {
      n = fn(x) ? n + 1 : 0;
      best = Math.max(n, best);
    }
    return best;
  }
  switch (report) {
    case "Performance":
      out += metrics({
        "Realized net": money(s.total),
        "Average win": s.wins
          ? money(
              sum(
                closed.filter((t) => t.result > 0),
                "result",
              ) / s.wins,
            )
          : "—",
        "Average loss": s.loss
          ? money(
              sum(
                closed.filter((t) => t.result < 0),
                "result",
              ) / s.loss,
            )
          : "—",
        "Completed trades": closed.length,
      });
      break;
    case "Growth":
      out +=
        table("Month", (x) => x.date.slice(0, 7), t, true) +
        table("Daily results", (x) => x.date, t, true);
      break;
    case "Risk": {
      let total = 0,
        peak = 0,
        max = 0;
      for (let x of t) {
        total += x.pnl;
        peak = Math.max(peak, total);
        max = Math.max(max, peak - total);
      }
      out +=
        metrics({
          "Current drawdown": money(peak - total),
          "Max drawdown": money(max),
          "Longest losing streak": streak(closed, (x) => x.result < 0),
        }) +
        "<p>Measured after each realized close in this period. The chart above uses daily closes.</p>";
      break;
    }
    case "Trades":
      out +=
        table("Direction", (x) => x.side) +
        table("Symbol", (x) => x.symbol) +
        table("Lots", (x) => String(x.size)) +
        table("Time held", (x) => {
          let m = (x.time - x.opened) / 60000;
          return m < 5
            ? "Under 5 min"
            : m < 60
              ? "5–59 min"
              : m < 1440
                ? "1–24 hours"
                : "1 day or more";
        });
      break;
    case "Time": {
      const hour = (z) =>
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          hourCycle: "h23",
          timeZone: z,
        });
      const sessions = [
        ["Asia", "Asia/Tokyo"],
        ["London", "Europe/London"],
        ["New York", "America/New_York"],
      ].map(([name, z]) => [name, hour(z)]);
      const weekday = new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        timeZone: zone,
      });
      out +=
        table("Entry hour", (x) => x.hour + ":00") +
        table("Entry weekday", (x) => weekday.format(x.opened)) +
        table(
          "Session",
          (x) =>
            sessions
              .filter(([, f]) => {
                let h = +f.format(x.opened);
                return h >= 8 && h < 17;
              })
              .map(([l]) => l)
              .join(" + ") || "Other",
        ) +
        "<p>Sessions use 08:00–17:00 local time in Tokyo, London and New York. Overlaps appear together.</p>";
      break;
    }
    case "Consistency": {
      const max = days.reduce((m, d) => Math.max(m, Math.abs(d.pnl)), 1);
      out +=
        metrics({
          "Winning days": days.filter((x) => x.pnl > 0).length,
          "Losing days": days.filter((x) => x.pnl < 0).length,
          "Best streak (days)": streak(days, (x) => x.pnl > 0),
          "Loss streak (days)": streak(days, (x) => x.pnl < 0),
        }) +
        '<div class="heat">' +
        days
          .map(
            (d) =>
              '<button data-act="day:' +
              d.date +
              '" title="' +
              d.date +
              " · " +
              money(d.pnl) +
              '" style="background:rgba(' +
              (d.pnl < 0
                ? "227,61,80"
                : d.pnl > 0
                  ? "6,168,121"
                  : "130,130,130") +
              "," +
              (0.15 + (0.85 * Math.abs(d.pnl)) / max) +
              ')"></button>',
          )
          .join("") +
        "</div><p>Trading days from oldest to newest. Select a square to review that day.</p>";
      break;
    }
    case "Costs":
      out += metrics({
        Gross: money(sum(t, "gross")),
        Commission: money(sum(t, "commission")),
        Swap: money(sum(t, "swap")),
        Fees: money(sum(t, "fee")),
        Net: money(s.total),
      });
      break;
    case "Journal":
      out +=
        "<p>" +
        closed.filter((x) => note(x.group).reviewed).length +
        " of " +
        closed.length +
        " trades reviewed</p>" +
        ["Strategy", "Emotion", "Mistake", "Discipline", "Rating"]
          .map((l) => table(l, (x) => note(x.group)[l.toLowerCase()]))
          .join("");
      break;
  }
  return (
    out +
    '<p class="hint">Realized P&L follows each close. Trade statistics use the full position result on its final closing date.</p>'
  );
}
