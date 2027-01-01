# Troubleshooting

- Missing node:sqlite or Vite startup failure — Check which Node executable the terminal uses. Switch to Node 24 LTS or 22.22+ on Node 22, then run npm ci.
- Blank page — Check the demo command finished building. Vite development mode alone lacks the journal API. Use the printed link from npm run demo.
- Browser did not open — Open the printed link manually on the machine running Node. For headless checks set TRADEFOLD_NO_OPEN=1 in the child environment.
- Old UI — Check the working folder and port. Rebuild and restart your own demo. Avoid the live launcher.
- Demo reset message — Reload the page and reopen the entry. A stale form cannot overwrite the new dataset.
- Storage failure — Check write access to the checkout. Preserve .tradefold-demo before repair. Do not delete the journal to fix a launch problem.
