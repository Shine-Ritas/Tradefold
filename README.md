![Tradefold — Your trades. Your rules.](docs/images/banner.png)

# Tradefold

[![Verify](https://github.com/Shine-Ritas/Tradefold/actions/workflows/test.yml/badge.svg)](https://github.com/Shine-Ritas/Tradefold/actions/workflows/test.yml) ![Demo on macOS, Windows and Linux](https://img.shields.io/badge/demo-macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-3266fa) ![Storage is local SQLite](https://img.shields.io/badge/storage-local%20SQLite-087e65)

Review trading days, explore patterns and keep a private journal on your computer. Start with sample trades, then ask your coding agent to change any part of your copy.

<p align="center"><strong>Enjoying Tradefold? Help fund the next feature.</strong></p>

<p align="center">
  <a href="https://buymeacoffee.com/shine_is_slime"><img src="docs/images/buy-me-a-coffee.svg" width="264" alt="Buy me a coffee to support Tradefold"></a>
</p>

[![Dark calendar showing sample daily and weekly results](docs/images/calendar-dark.png)](docs/images/calendar-dark.png)

## Install with your AI agent

Copy this into an agent that can work in a local terminal.

```text
Install https://github.com/Shine-Ritas/Tradefold in a new folder.
Follow AGENTS.md and skills/tradefold/SKILL.md. Launch the demo,
verify the sample dashboard and give me the local link.
```

No trading account, API key or skill installer is required. An agent running in a hosted workspace will start the app there. Use a local agent to open it directly on your computer.

[Agent instructions](AGENTS.md) · [Reusable skill](skills/tradefold/SKILL.md) · [Troubleshooting](skills/tradefold/references/troubleshooting.md)

## Run it yourself

Install Git and [Node.js](https://nodejs.org/) 24 LTS or Node 22.22+ on the 22 release line.

```sh
git clone https://github.com/Shine-Ritas/Tradefold.git
cd Tradefold
npm ci
npm run demo
```

The demo opens in your browser. If it doesn’t, use the link printed in the terminal. Keep that terminal open. Press Ctrl+C to stop, then run `npm run demo` in the same folder to reopen your journal. The port can change on each launch.

## Share a performance card

In **Calendar** or **Analytics**, select an account, currency and period with trading activity. Choose **Share card** to preview a square, Story or landscape image. Download the PNG and share it wherever you like.

<p align="center">
  <a href="docs/images/performance-card.png"><img src="docs/images/performance-card.png" width="500" alt="Tradefold sample performance card showing December's daily results, net P&amp;L and win rate"></a>
</p>

Cards hide money by default. Choose a net amount or enter the starting balance to show net P&L as a percentage of that balance. This simple ratio does not adjust for deposits or withdrawals. Account identifiers, balances and notes stay off the image. You can turn off the logo. Demo exports always carry a sample label.

## Explore the journal

All figures and entries in these screenshots are synthetic. Click an image to see the full view.

| Calendar · Light mode | Analytics |
| --- | --- |
| [![Sample calendar in light mode](docs/images/calendar-light.png)](docs/images/calendar-light.png) | [![Cumulative P&L and outcomes](docs/images/analytics.png)](docs/images/analytics.png) |
| Jump to a date and compare daily and weekly totals. | Inspect win rate, expectancy, drawdown and costs. |
| **Trades** | **Journal** |
| [![Trade history and review filters](docs/images/trades.png)](docs/images/trades.png) | [![Trade journal with strategy and lessons](docs/images/journal.png)](docs/images/journal.png) |
| Filter by outcome, direction or review status. | Record your strategy, mood, screenshots and lessons. |

<details>
<summary>See the narrow screen layout</summary>

<img src="docs/images/mobile.png" alt="Compact calendar with weekly totals" width="320">

</details>

## Review a trading day

Open **Journal** to compare daily P&L, filter for trades that need review or find days with reflections. Choose a day to see its results, notes, screenshots and individual exits. **Review next** opens an unfinished trade. Check **Mark as reviewed** and save to update progress.

[![Journal with daily results, reflection and trade review progress](docs/images/journal-page.png)](docs/images/journal-page.png)

## Compare sessions and streaks

Open **Analytics → Sessions** to compare trades by their first entry time. Tokyo, London and New York use 08:00–17:00 local time. Split overlaps to count each completed trade once, or choose **By market** to include overlaps in both markets. Select a session or entry hour to inspect the trades.

Open **Analytics → Streaks** to switch between active trading days and completed positions. Daily results include partial closes. Trade streaks use the full result on final close. Flat results end a streak and inactive days are skipped. All streaks are limited to the selected dates.

| Sessions and entry hours | Trading streaks |
| --- | --- |
| [![Session P&L and entry hours](docs/images/sessions.png)](docs/images/sessions.png) | [![Winning and losing streaks](docs/images/streaks.png)](docs/images/streaks.png) |

## Track a prop firm evaluation

Select one account, open **Prop firm** and enter your rules. The demo includes an example. Each account keeps one editable evaluation. The start date and daily reset clock are independent of the calendar filters.

[![Sample prop firm evaluation with progress and loss limits](docs/images/prop-firm.png)](docs/images/prop-firm.png)

- Profit targets and both loss allowances are percentages of the starting balance. The daily floor uses the balance at reset minus the daily allowance.
- The overall floor uses either the starting balance or the highest balance after a realized close, minus the overall allowance. Touching a floor counts as a hit even if results recover later.
- Active days have at least one close. The optional consistency check divides the best day's profit by positive net profit.

**This dashboard estimates results from recorded closes.** It cannot verify floating losses, cash flows, missing history or a firm's specific equity rules. Check your provider's official dashboard for evaluation status.

## Make it yours

Give the same agent a follow-up request.

> Add a monthly profit goal next to Net P&L. Keep separate goals for each currency.

> Change the accent color to violet and check both themes on a narrow screen.

> Add a setup quality field to each review and compare results by rating.

Edit the source directly. Save local changes before pulling updates and review merge conflicts. See the [source map](skills/tradefold/references/architecture.md) and [customization guide](skills/tradefold/references/customization.md). Run `npm run verify` for tests, builds and the two-copy demo check. Rebuild with `npm run demo` after editing. The Vite dev server alone lacks the journal API.

## Storage and reset

Each clone stores sample trades, notes, settings and screenshots in `.tradefold-demo/sample.sqlite`. This directory is ignored by Git. **Settings → Reset demo** clears this copy’s demo journal and generates new trades after confirmation. Theme preferences use browser storage. Deleting the checkout also deletes its demo journal.

Tradefold binds to the local machine. Anyone with access to your local session may see the journal. Keep databases and screenshots private. Stop the server before backing up its data folder.

## Optional live MetaTrader 5 sync

| Mode | Platforms | Data |
| --- | --- | --- |
| Automatic demo | macOS, Windows, Linux | Persistent samples per checkout |
| Live MT5 connector | macOS with MT5 Desktop | Separate journal and read-only history sync |

The standalone demo never starts MT5. For live use, follow the [Mac setup and calculation guide](docs/mt5-setup.md). The website checks the active Desktop account while open. Verify your broker clock and compare results with account history before relying on totals.

## Support Tradefold

Your support helps me spend more time building Tradefold and improving the journal. Thank you!

<p align="center">
  <a href="https://buymeacoffee.com/shine_is_slime"><img src="docs/images/buy-me-a-coffee.svg" width="264" alt="Buy me a coffee to support Tradefold"></a>
</p>
