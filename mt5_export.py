"""Read fully closed MT5 positions and write a Tradefold CSV on Windows."""
import csv
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path


def closed_positions(deals):
    groups = defaultdict(list)
    for d in deals:
        if d.type in (0, 1) and d.position_id:  # BUY, SELL
            groups[d.position_id].append(d)
    for position, fills in groups.items():
        fills.sort(key=lambda d: (d.time_msc, d.ticket))
        first, last = fills[0], fills[-1]
        if any(d.entry == 2 for d in fills):
            print("Skipped reversal", position)
            continue
        if first.entry != 0 or last.entry not in (1, 3):
            continue
        if abs(sum(d.volume if d.type == 0 else -d.volume for d in fills)) > 1e-8:
            continue
        net = sum(d.profit + d.commission + d.swap + d.fee for d in fills)
        yield (datetime.fromtimestamp(last.time, timezone.utc).date().isoformat(),
               first.symbol, "Buy" if first.type == 0 else "Sell",
               f"{net:.2f}", "", str(position))


def main():
    import MetaTrader5 as mt5
    if not mt5.initialize():
        raise RuntimeError(mt5.last_error())
    try:
        account = mt5.account_info()
        if not account or not mt5.terminal_info().connected:
            raise RuntimeError("Connect the desktop terminal to your account first")
        deals = mt5.history_deals_get(datetime(1970, 1, 1, tzinfo=timezone.utc),
                                      datetime.now(timezone.utc))
        if deals is None:
            raise RuntimeError(mt5.last_error())
        rows = list(closed_positions(deals))
        if not rows:
            raise RuntimeError("No fully closed positions in available history")
        path = Path(f"tradefold-{account.currency}-{datetime.now():%Y%m%d-%H%M%S}.csv")
        with path.open("x", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["date", "symbol", "side", "pnl", "note", "ticket"])
            writer.writerows(rows)
        print(len(rows), "positions exported to", path.resolve())
    finally:
        mt5.shutdown()


if __name__ == "__main__":
    main()
