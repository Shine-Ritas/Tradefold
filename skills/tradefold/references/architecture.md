# Source map

| Concern | Files and behavior |
| --- | --- |
| App shell | index.html loads public/assets/appearance.js before main.js. Theme selection uses browser storage per origin. |
| Views | main.js selects accounts and currency, computes date ranges and renders tabs. Buttons dispatch data-act values. style.css includes dark and responsive rules. |
| Results | engine.js settles MT5 deals. data.js supplies statistics and sample trades. reports.js loads on demand. review.js handles review filters. |
| Storage | server.js chooses mode before opening SQLite. Notes reference position IDs or account and date. Photos are stored as blobs. |
| Demo | demo-store.js seeds the local sample once. Every write checks the generation to reject stale tabs. scripts/open.js opens the loopback link. |
| Live | bridge.js and connector/ exchange read-only history with MT5. switch-check.js checks account changes. |

The browser and API share one local origin. Keep host and origin checks intact. Port 4187 normally serves live mode. The demo uses its own dist-demo build and ignores live storage and port overrides.
