#!/bin/bash
# Installs the Viewport history recorder on the Mac next to the meter, as a LaunchAgent (starts at login, restarts if it dies).
# Run ON THE MAC:  bash install-mac.sh      (untested: Studio has no login to the Mac)
set -euo pipefail
D="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
H="$D/history"; mkdir -p "$H"
HERE="$(cd "$(dirname "$0")" && pwd)"
cp "$HERE/recorder.py" "$H/recorder.py"
[ -f "$H/serve.key" ] || (umask 077; python3 -c 'import secrets;print(secrets.token_hex(24),end="")' > "$H/serve.key")
LLAMA_KEY_FILE="${LLAMA_KEY_FILE:-$D/api.key}"   # shortcut: path assumed; point it at the file holding llama-server's --api-key
METER_VIEWER_KEY_FILE="${METER_VIEWER_KEY_FILE:-$H/meter-viewer.key}"
[ -f "$METER_VIEWER_KEY_FILE" ] || python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["viewer"],end="")' "$D/meter_keys.json" > "$METER_VIEWER_KEY_FILE"
BIND="${BIND:-$(tailscale ip -4 2>/dev/null | head -1)}"; BIND="${BIND:-127.0.0.1}"
P="$HOME/Library/LaunchAgents/com.local.arbitrage.history.plist"
cat > "$P" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>com.local.arbitrage.history</string>
<key>ProgramArguments</key><array><string>/usr/bin/python3</string><string>$H/recorder.py</string>
<string>--llama</string><string>http://127.0.0.1:8080</string><string>--llama-key-file</string><string>$LLAMA_KEY_FILE</string>
<string>--meter</string><string>http://127.0.0.1:8081</string><string>--meter-key-file</string><string>$METER_VIEWER_KEY_FILE</string>
<string>--dir</string><string>$H/data</string><string>--bind</string><string>$BIND</string><string>--port</string><string>4390</string><string>--serve-key-file</string><string>$H/serve.key</string></array>
<key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
<key>StandardOutPath</key><string>$H/recorder.out</string><key>StandardErrorPath</key><string>$H/recorder.err</string>
</dict></plist>
EOF
launchctl bootout "gui/$(id -u)/com.local.arbitrage.history" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$P"
echo "recorder on $BIND:4390, data in $H/data. Copy $H/serve.key to the PC as %USERPROFILE%\\.studio\\secrets\\viewport-history-key and set historyUrl to http://$BIND:4390 in Studio settings."
