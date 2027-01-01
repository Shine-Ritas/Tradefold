# Tradefold for macOS

The journal runs on this Mac at http://127.0.0.1:4187/. It is a single-user local app. Anyone able to use the local session can access these records. No network or cloud deployment is included.

## First installation

Use the official MetaTrader 5 Desktop app on macOS. Sign in directly through Desktop. Never paste account credentials into an agent chat. An iPad trading app alone cannot run this connector.

With Desktop closed, review the install scripts. They write Tradefold source, binaries, compilation logs and TradefoldStart.ini inside the MT5 Wine installation and can replace earlier Tradefold files. Check that EURUSD is available or change the startup symbol in connector/start.ini. From the checkout root with Node 24 LTS installed, run the following once.

```sh
npm ci
npm run build
bash connector/compile.sh
bash connector/script.sh
```

Check that compilation succeeded before launching. The standalone demo has its own data. Starting the live app does not migrate demo notes.

## Open the journal

1. Keep using the iPad app on your Mac for trading. To sync, launch **Start MT5 Sync.command** from the project folder when MT5 Desktop is closed. Leave the extra EURUSD chart open while using this method. The startup file disables live algorithmic trading for this session. The script has no order functions. An investor login in Desktop is recommended for account-level read-only access.
2. Open **Start Tradefold.command**. Keep its Terminal window running. The local web page opens in your browser. To stop automatic sync, close all Tradefold tabs. To stop the web server, press Control-C in its terminal.
3. Check the account name, the last sync timestamp and **Settings → MT5 server clock**. The broker clock defaults to New York plus seven hours (UTC+2 winter / +3 summer). Confirm against the broker’s history for your dates. The separate reporting zone defaults to the Mac’s zone.
4. Switch accounts in Desktop to change sync source. Keep the connector running. If the chart closes, start the connector again. The website account selector changes the display only. The calendar opens on the most recent month with activity. Summary cards follow the displayed period. Monthly weekly totals only include days in the displayed month. Click the period title to jump to a date. On narrow screens tap a day for exact amounts. Analytics, Trades and Journal share a date range that can be adjusted from the page header. Currency buttons select a currency for detailed views. All Accounts shows separate subtotals.

**Alternative to the startup script** — If you launched Desktop normally, expand Navigator → Services, select Tradefold, and start it. Stop the service from Navigator before switching to the startup script. Use one method at a time. Algo Trading and DLL access are unnecessary. This alternative uses the same export code but has not been tested end to end.

## Balance and P&L

Tradefold reads MT5’s account balance at each successful sync. The balance is independent of the date filter and excludes floating P&L. The period P&L includes realized trading results only. Account deposits and withdrawals can change the balance without affecting trading results.

The active account shows its current balance and sync time. Other accounts show the last balance saved on this Mac. All Accounts combines saved balances within each currency. Select a currency to see its balance and use Accounts for individual values. An older connector that sends no balance produces an unavailable value, never a fabricated zero.

## Review trades

- In **Trades**, choose **Positions** to see one result per completed position. The date filter uses the final closing date. Choose **Exits** to see each realized amount on its own date. Wins and losses use the selected view’s amount.
- Filter by direction, outcome or review status. Search multiple words across symbols, dates, ratings and journal fields. Use **Reset** to clear these filters without changing the date range.
- In **Analytics**, select a report row label to inspect the matching trades. Growth tables show realized exits. Trade, time and journal reports show completed positions.
- In **Journal**, choose **View unreviewed** to find positions awaiting review. Each position shares one journal across its exits. The detail panel includes the full exit sequence, even if some exits were outside the filtered period.
- Use the sun or moon button to switch themes, or choose System in Settings to follow macOS.

## Data and calculation rules

The browser requests a sync on opening and every 45 seconds while open. Browser background throttling, connection loss or sleep can delay checks. No web tab means no new sync requests. An outstanding request may finish. The MT5 program waits for a short-lived file request under MQL5/Files/Tradefold. It does not make external requests or ask for your login. Desktop itself connects to the broker. Closing Desktop leaves previously saved data available.

The local SQLite file lives in ~/Library/Application Support/Tradefold/journal.sqlite. It stores available buy/sell fills, closed results, preferences, journals and screenshots. The database is separate from browser storage and from the prototype. There is no automatic backup. Keep local files private. Demo trades are synthetic and separate. Data from the earlier prototype is not imported.

- The connector refreshes available deal history and merges by broker server, account and deal ticket. Earlier saved fills remain if history becomes shorter. Deal cancellations or adjustments recorded as separate balance entries require reconciliation. No open-position monitoring, deposits or balance-only costs are included.
- The calendar uses realized exits. Entry charges are allocated proportionally over closes. The completed trade’s total determines its outcome and expectancy on its last close. Win rate counts flat trades in the denominator. Risk reports use peaks from the start of the selected period. Time reports classify the first entry in the reporting zone. Session windows use 08:00–17:00 local time in Tokyo, London and New York.
- Select a date for daily notes or a close for the shared position journal. Screenshot types are PNG, JPEG and WebP. To finish a review, check Mark as reviewed and save. Detailed reports load on the Analytics tab. Saved daily reflections stay on the date you chose when the reporting zone changes.

## Development

Use Node 22.22 or later. Run `npm ci`, `npm test`, `npm run build`, then `npm start`. Rebuild after source changes. The production server binds to 127.0.0.1 only. No cloud keys or paid dependencies are needed. Vite builds the UI. Node serves local assets and SQLite. Reports are lazy-loaded.

To rebuild both connector variants for the official MetaQuotes Mac installation, quit MT5 Desktop and run `bash connector/compile.sh` then `bash connector/script.sh`. This installs the project’s source and compiled programs under the MT5 Wine prefix. The service and startup script share connector/Tradefold.mq5. The startup launcher uses connector/start.ini. The chart symbol must exist on the connected server. Review the server clock for other brokers.

## Verify an MT5 account switch

Click the account selector under Viewing → Verify account switching. Wait for the current Desktop login to appear, then switch in MT5 Desktop to a second account you own. Leave the sync chart running. When the second account appears, return to the first in Desktop. Tradefold refreshes automatically or you can click Check now. No trades are required. Changing the dashboard filter does not switch MT5.

The check compares saved exit records and journal entries for both accounts during the round trip. New trades, corrections or note edits during the check can cause an inconclusive result. It cannot verify broker history outside the data returned by the terminal.
