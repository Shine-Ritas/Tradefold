// Only compare saved data after a successful connector response. The dashboard
// selection and the list order never identify the active terminal account.
export function captureAccount(state, id) {
  const account = state.accounts.find((a) => a.id === id);
  if (!account) throw Error("The synced account is missing from the journal.");
  if (account.missing)
    throw Error(
      "MT5 history includes unmatched closes. Check the available history before retrying.",
    );
  const ids = new Set();
  for (const e of account.events) {
    if (
      e.account !== id ||
      !e.id.startsWith(id + "-") ||
      !e.group.startsWith(id + "-")
    )
      throw Error("A close is linked to the wrong account.");
    if (ids.has(e.id)) throw Error("A duplicate exit was found.");
    ids.add(e.id);
  }
  const notes = Object.entries(state.notes)
    .filter(([key]) => key.startsWith(id + "-") || key.startsWith(id + ":"))
    .sort(([x], [y]) => x.localeCompare(y));
  return {
    id,
    name: account.name,
    count: ids.size,
    history: JSON.stringify(account.events),
    notes: JSON.stringify(notes),
  };
}
function compare(state, before) {
  const after = captureAccount(state, before.id);
  if (after.history !== before.history)
    throw Error(
      "Trade history changed during the check. Look for new closes or corrections and run the check again.",
    );
  if (after.notes !== before.notes)
    throw Error(
      "Journal entries changed during the check. Review your edits and retry.",
    );
}
export function advance(check, state, active) {
  if (!active || check.phase === "complete" || check.phase === "error")
    return check;
  try {
    if (!check.first)
      return { phase: "second", first: captureAccount(state, active) };
    compare(state, check.first);
    if (!check.second) {
      if (active === check.first.id) return check;
      return {
        ...check,
        phase: "return",
        second: captureAccount(state, active),
      };
    }
    compare(state, check.second);
    if (active === check.first.id) return { ...check, phase: "complete" };
    if (active !== check.second.id)
      throw Error("A third login was detected. Start again with two accounts.");
    return check;
  } catch (error) {
    return { ...check, phase: "error", message: error.message };
  }
}
