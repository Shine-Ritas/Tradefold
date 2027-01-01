import { day, stats } from "./data.js";

export const sizes = {
  Square: [1080, 1080],
  Story: [1080, 1920],
  Landscape: [1600, 900],
};

export function summarize(events, start, end, sample) {
  const period = events.filter((t) => t.date >= start && t.date <= end);
  const s = stats(period);
  const days = new Map();
  for (const t of period) days.set(t.date, (days.get(t.date) || 0) + t.pnl);
  const values = [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => +v.toFixed(8));
  const first = day(start),
    last = day(end);
  const monthly =
    start.endsWith("-01") &&
    start.slice(0, 7) === end.slice(0, 7) &&
    last.getDate() ===
      new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
  const count = s.wins + s.loss + s.flat;
  return {
    sample,
    total: s.total,
    count,
    rate: count ? s.rate.toFixed(1) + "%" : "—",
    factor:
      s.factor === null
        ? "—"
        : s.factor === Infinity
          ? "∞"
          : s.factor.toFixed(2),
    wins: s.wins,
    loss: s.loss,
    flat: s.flat,
    green: values.filter((v) => v > 0).length,
    red: values.filter((v) => v < 0).length,
    title: monthly
      ? first.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : date.formatRange(first, last),
    calendar: monthly
      ? {
          offset: (first.getDay() + 6) % 7,
          days: Array.from({ length: last.getDate() }, (_, i) => {
            const v = days.get(
              start.slice(0, 8) + String(i + 1).padStart(2, "0"),
            );
            return v === undefined ? null : Math.sign(+v.toFixed(8));
          }),
        }
      : null,
    values,
  };
}

export function headline(s, mode, base, currency, precision) {
  if (mode === "private") return ["Win rate", s.rate];
  if (mode === "percent") {
    const value = (s.total / Number(base)) * 100;
    if (
      !(Number(base) > 0) ||
      !Number.isFinite(Number(base)) ||
      !Number.isFinite(value)
    )
      return null;
    return [
      "Net P&L / starting balance",
      value.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        signDisplay: "exceptZero",
      }) + "%",
    ];
  }
  return [
    "Net P&L · " + currency,
    s.total.toLocaleString("en-US", {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
      signDisplay: "exceptZero",
    }),
  ];
}
