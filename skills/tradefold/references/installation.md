# Local setup

Check `node -v` and `npm -v`. Use Node 24 LTS or 22.22+ on Node 22. Select a compatible runtime with an existing version manager if needed. If unavailable, explain the required install and follow the host's permissions. Use Git or extract the repository archive.

In the checkout root, run these commands in order.

```sh
npm ci
npm run demo
```

Run npm ci for a fresh install or changed dependencies. It replaces node_modules. Avoid reinstalling over a working copy when simply reopening it. Keep the second command running. The OS chooses a free loopback port each launch. Use the URL printed by this run. If the same checkout already has a verified demo running and no rebuild is needed, reuse it.

Check that the browser shows **Demo account**, populated dates and working tabs. Without a browser, fetch the printed URL and its /api/state locally. Check that sample.trades is nonempty and accounts is empty without logging the response. Report the limits of this check. Never probe unrelated ports.

Stop only the demo you started with Ctrl+C. Reopen with npm run demo. For a second independent journal use a fresh clone. Separate folders each have a private .tradefold-demo directory. Copying an entire folder including hidden files also copies its data.
