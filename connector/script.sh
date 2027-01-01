#!/bin/bash
set -eu
cd "$(dirname "$0")"
export WINEPREFIX="$HOME/Library/Application Support/net.metaquotes.wine.metatrader5"
export WINEDEBUG=-all
mt="$WINEPREFIX/drive_c/Program Files/MetaTrader 5"
wine="/Applications/MetaTrader 5.app/Contents/SharedSupport/wine/bin/wine"
dir="$mt/MQL5/Scripts"
sed '/^#property service/d' Tradefold.mq5 > "$dir/TradefoldSync.mq5"
cp start.ini "$mt/TradefoldStart.ini"
cd "$mt"
"$wine" MetaEditor64.exe '/compile:MQL5\Scripts\TradefoldSync.mq5' /log || true
iconv -f UTF-16LE -t UTF-8 "$dir/TradefoldSync.log" | tail -1
test -s "$dir/TradefoldSync.ex5" && test "$dir/TradefoldSync.ex5" -nt "$dir/TradefoldSync.mq5"
