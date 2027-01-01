#!/bin/bash
set -eu
export WINEPREFIX="$HOME/Library/Application Support/net.metaquotes.wine.metatrader5"
export WINEDEBUG=-all
cd "$WINEPREFIX/drive_c/Program Files/MetaTrader 5"
if pgrep -f 'terminal64[.]exe' >/dev/null; then
  echo "MT5 Desktop is already open. Use Navigator > Services > Tradefold or quit Desktop before using this shortcut."
  exit 1
fi
exec "/Applications/MetaTrader 5.app/Contents/SharedSupport/wine/bin/wine" terminal64.exe '/config:TradefoldStart.ini'
