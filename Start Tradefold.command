#!/bin/bash
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null; then
 export NVM_DIR="$HOME/.nvm"
 source "$NVM_DIR/nvm.sh"
fi
if ! curl -sf http://127.0.0.1:4187/api/state >/dev/null; then
 if [ ! -f dist/index.html ]; then npm run build; fi
 (sleep 1; open http://127.0.0.1:4187/) &
 exec node server.js
else
 open http://127.0.0.1:4187/
fi
