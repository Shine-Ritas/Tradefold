# Tradefold

Read [the Tradefold skill](skills/tradefold/SKILL.md) for installation, demos, changes and debugging. Any agent with a terminal can read this file directly. No plugin installation is required.

For a setup request, work from the repository root with Node 22.22+ on the 22 line or Node 24 LTS. Run `npm ci` in a fresh checkout and `npm run demo` in a persistent terminal. Verify the printed URL belongs to the demo. Keep the process running for the user.

Use `npm run verify` after code changes. Open the requested view in the rebuilt demo. Keep the user's journal, connector, local changes and running live server intact. Live MT5 setup is a separate, explicit request.
