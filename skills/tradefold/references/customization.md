# Customize source

1. Confirm the checkout and review git status and the affected diff. Keep unrelated edits. Make a separate branch for experiments if desired.
2. Trace the requested behavior through the source map. For example, a monthly goal needs the same currency and period as the calendar. Define how zero or negative P&L appears. For colors, check chart colors and both themes. For a journal field, update the form, save path and report or filter that uses it. Handle old notes with no value.
3. Add a regression test for changed calculations or data handling. Run npm run verify. Stop only your previous demo instance if needed, run npm run demo again, and check the new URL. Confirm the requested behavior and that saved notes still appear.
4. Summarize changed files, checks and remaining limits. Before an upstream update, save local work and back up data with the app stopped. Fetch and inspect upstream changes, then merge deliberately. Review conflicts with the owner. Never reset user changes to force an update.
