// Never estimate a balance from realized P&L or silently total incomplete accounts.
export function balanceSummary(accounts, currency, active) {
  const group = accounts.filter((a) => a.currency === currency);
  const digits = Math.max(0, ...group.map((a) => a.precision));
  const scale = 10 ** digits;
  const complete =
    group.length > 0 && group.every((a) => Number.isFinite(a.balance));
  const amount = complete
    ? group.reduce((sum, a) => sum + Math.round(a.balance * scale), 0) / scale
    : null;
  const label =
    group.length > 1
      ? "Combined balance"
      : group[0]?.id === active && complete
        ? "Current balance"
        : "Last balance";
  return { amount, label, digits, count: group.length };
}

export function formatBalance(amount, currency, digits) {
  if (amount === null || !Number.isFinite(amount)) return "Unavailable";
  return (
    amount.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }) +
    " " +
    currency
  );
}
