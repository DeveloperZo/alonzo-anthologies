#!/bin/bash
# Installs the Viewport history recorder on the Mac next to the meter, as a LaunchAgent (starts at login, restarts if it dies).
# Run ON THE MAC:  bash install-mac.sh   (or from the PC: ssh zo@<mac> 'bash -s' < install-mac.sh with recorder.py already copied to ~/.arbitrage/history/)
# llama-server and the meter listen on the Mac's Tailscale address only (BIND_HOST in arbitrage.conf), so the recorder talks to that address.
set -euo pipefail
D="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
H="$D/history"; mkdir -p "$H/data"
[ -f "$H/recorder.py" ] || cp "$(cd "$(dirname "$0")" && pwd)/recorder.py" "$H/recorder.py"
BIND="${BIND:-$(grep -E '^BIND_HOST=' "$D/arbitrage.conf" | cut -d= -f2)}"
[ -f "$H/serve.key" ] || (umask 077; "$D/venv/bin/python" -c 'import secrets;print(secrets.token_hex(24),end="")' > "$H/serve.key")
[ -f "$H/meter-viewer.key" ] || (umask 077; "$D/venv/bin/python" -c 'import json,sys;print(json.load(open(sys.argv[1]))["viewer"],end="")' "$D/meter_keys.json" > "$H/meter-viewer.key")
P="$HOME/Library/LaunchAgents/com.local.arbitrage.history.plist"
cat > "$P" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>com.local.arbitrage.history</string>
<key>ProgramArguments</key><array><string>$D/venv/bin/python</string><string>$H/recorder.py</string>
<string>--llama</string><string>http://$BIND:8080</string><string>--llama-key-file</string><string>$D/api_key</string>
<string>--meter</string><string>http://$BIND:8081</string><string>--meter-key-file</string><string>$H/meter-viewer.key</string>
<string>--dir</string><string>$H/data</string><string>--bind</string><string>$BIND</string><string>--port</string><string>4390</string><string>--serve-key-file</string><string>$H/serve.key</string></array>
<key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer>
<key>StandardOutPath</key><string>$H/recorder.out</string><key>StandardErrorPath</key><string>$H/recorder.err</string>
</dict></plist>
EOF
launchctl bootout "gui/$(id -u)/com.local.arbitrage.history" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$P"
sleep 3; launchctl list | grep arbitrage.history || true
echo "recorder on $BIND:4390, data in $H/data. serve.key must equal %USERPROFILE%\\.studio\\secrets\\viewport-history-key on the PC."
