import Papa from "papaparse";
export const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const day = (s) => new Date(s + "T12:00:00");
export function shift(s, n) {
  let d = day(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export function demo(today) {
  let trades = [],
    symbols = ["XAUUSD", "EURUSD", "GBPUSD", "NAS100", "USDJPY"];
  let pattern = [
    320, -125, 480, 215, -370, 105, -115, 620, 175, -255, 390, 380, -195, 220,
    -380, 545, 295, 130, -245, 0, 315, -220, 435, 550, -135, 215, -190, 280,
    365, -265,
  ];
  let i = 0;
  for (let n = -91; n <= 0; n++) {
    let date = shift(today, n);
    if ([6, 0].includes(day(date).getDay())) continue;
    for (let j = 0; j < 2 + Number(n % 4 === 0); j++, i++) {
      let v = pattern[i % 30];
      trades.push({
        id: "sample" + i,
        date,
        symbol: symbols[(i * 7 + Math.floor(i / 3)) % 5],
        side: i % 3 ? "Buy" : "Sell",
        pnl: v ? v + ((i * 37) % 75) - 33 : 0,
        note: i % 7 ? "" : "Waited for a retest of the morning range.",
      });
    }
  }
  return {
    name: "Demo account",
    currency: "USD",
    trades,
    notes: {
      [trades.at(-1).date]:
        "Strong opening session. Keep tracking entries after the first pullback.",
    },
  };
}
export function stats(t) {
  let wins = 0,
    loss = 0,
    flat = 0,
    gains = 0,
    losses = 0,
    total = 0;
  for (const e of t) {
    total += e.pnl;
    if (e.final === false) continue;
    let v = e.result ?? e.pnl;
    if (v > 0) {
      wins++;
      gains += v;
    } else if (v < 0) {
      loss++;
      losses -= v;
    } else flat++;
  }
  let n = wins + loss + flat;
  return {
    total: +total.toFixed(8),
    wins,
    loss,
    flat,
    rate: n ? (wins / n) * 100 : 0,
    factor: loss ? gains / losses : wins ? Infinity : null,
    avg: n ? (gains - losses) / n : 0,
  };
}
export function parseCSV(input) {
  let { data, errors } = Papa.parse(input, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
    delimitersToGuess: [",", ";", "\t"],
  });
  if (errors.length || !data.length)
    throw Error("Check the CSV columns and delimiter.");
  return data.map((r, i) => {
    let date = (r.date || r.time || r["close time"] || "")
        .trim()
        .slice(0, 10)
        .replaceAll(".", "-"),
      symbol = r.symbol?.trim().toUpperCase(),
      side = (r.side || r.type || "").trim().toLowerCase();
    let num = (x) => (x?.trim() ? Number(x.replace(/\s/g, "")) : NaN);
    let pnl =
      r.pnl != null
        ? num(r.pnl)
        : num(r.profit) +
          ["swap", "commission", "fee"].reduce(
            (s, k) => s + (r[k]?.trim() ? num(r[k]) : 0),
            0,
          );
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      iso(day(date)) !== date ||
      !symbol ||
      !["buy", "sell"].includes(side) ||
      !Number.isFinite(pnl)
    )
      throw Error(
        "Check date, symbol, side and amount on row " + (i + 2) + ".",
      );
    return {
      date,
      symbol,
      side: side === "buy" ? "Buy" : "Sell",
      pnl: +pnl.toFixed(2),
      note: r.note || r.comment || "",
      ticket: r.ticket || r.deal || "",
    };
  });
}
