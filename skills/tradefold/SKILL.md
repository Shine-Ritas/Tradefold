---
name: tradefold
description: Install, launch, troubleshoot or customize the Tradefold local trading journal from Shine-Ritas/Tradefold. Use for Tradefold demo setup, P&L dashboard or journal changes, and optional Mac MT5 setup.
---

# Tradefold

## Start a demo

1. Locate the requested checkout. If none exists, clone https://github.com/Shine-Ritas/Tradefold.git into a new user-owned directory. Work in the root containing package.json and server.js. Check Git status. Keep existing work intact.
2. Follow [installation](references/installation.md). Start the demo directly without a broker interview. The command prints a local link. Keep its process alive in a managed terminal, record the process and URL, and verify the dashboard before reporting success.
3. Give the user the link, a short description of the sample data, and how to reopen or stop this copy. Offer customization without blocking setup. If the runtime is remote, explain where the link works. Keep it private.

## Change an existing copy

Read [architecture](references/architecture.md) and [customization](references/customization.md). Edit the requested source directly. Preserve user work and existing data. Test and reopen the rebuilt copy. Publish changes only on request.

## Boundaries

- A demo uses synthetic data. Never open the live journal, compile the connector, ask for credentials or start MetaTrader as part of demo setup.
- For an explicit live request, use the checkout's docs/mt5-setup.md. Explain the external files that the Mac installer writes before proceeding. Leave account login to the user in MT5.
- Keep notes, account details, databases and private screenshots out of commits and shared outputs. Reset only when requested. For failures see [troubleshooting](references/troubleshooting.md).
