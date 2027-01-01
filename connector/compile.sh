#!/bin/bash
set -eu
cd "$(dirname "$0")"
export WINEPREFIX="$HOME/Library/Application Support/net.metaquotes.wine.metatrader5"
export WINEDEBUG=-all
mt="$WINEPREFIX/drive_c/Program Files/MetaTrader 5"
dir="$mt/MQL5/Services"
mkdir -p "$dir" "$mt/MQL5/Files/Tradefold"
chmod 700 "$mt/MQL5/Files/Tradefold"
cp Tradefold.mq5 "$dir/Tradefold.mq5"
cd "$mt"
"/Applications/MetaTrader 5.app/Contents/SharedSupport/wine/bin/wine" MetaEditor64.exe '/compile:MQL5\Services\Tradefold.mq5' /log || true
iconv -f UTF-16LE -t UTF-8 "$dir/Tradefold.log" | tail -5
test -s "$dir/Tradefold.ex5" && test "$dir/Tradefold.ex5" -nt "$dir/Tradefold.mq5"
