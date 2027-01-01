// A position's final exit carries its full net result. Individual exits keep
// their own realized amount for cash-flow reports and the calendar.
export function selectTrades(
  events,
  notes,
  { mode, outcome, review, query, side },
) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const positions = mode === "Positions";
  return events.filter((t) => {
    if (positions && !t.final) return false;
    if (side !== "Both" && t.side !== side) return false;
    const net = positions ? t.result : t.pnl;
    if (
      (outcome === "Wins" && net <= 0) ||
      (outcome === "Losses" && net >= 0) ||
      (outcome === "Flat" && net !== 0)
    )
      return false;
    const j = notes[t.group] || {};
    if (
      (review === "Reviewed" && !j.reviewed) ||
      (review === "Unreviewed" && j.reviewed)
    )
      return false;
    if (!terms.length) return true;
    const text = [
      t.symbol,
      t.side,
      t.date,
      t.note,
      j.text,
      j.strategy,
      j.emotion,
      j.mistake,
      j.discipline,
      j.lesson,
      j.rating,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((word) => text.includes(word));
  });
}
export function reviewTotals(items, positions) {
  let net = 0,
    wins = 0;
  for (const item of items) {
    const value = positions ? item.result : item.pnl;
    net += value;
    if (value > 0) wins++;
  }
  return {
    net: +net.toFixed(8),
    winRate: items.length ? (wins * 100) / items.length : null,
  };
}
