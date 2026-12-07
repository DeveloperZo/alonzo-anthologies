#!/bin/bash
# Run OpenCode's web UI on the Mac (habanero) at boot, behind a password, so a browser on another machine (lemonpepper) can use it.
# macOS. Run AFTER harness/install.sh. Safe to run again. UNTESTED on a Mac: written on Windows.
#
#   ./install-web.sh [--bind lan|localhost] [--port N] [--workspace DIR]
#     --bind lan        listen on every interface (default). The password is required; the connection is cleartext HTTP.
#     --bind localhost  listen on 127.0.0.1 only. Use this with Tailscale serve (HTTPS), see README.md.
#   LAUNCH_MODE=agent ./install-web.sh     login LaunchAgent instead of a boot daemon (no sudo; starts at login)
#
# Changes (nothing else):
#   ~/.arbitrage/opencode_password        random password, mode 600, made once and never overwritten
#   ~/.arbitrage/harness/opencode-web.sh  the launcher
#   /Library/LaunchDaemons/com.local.arbitrage.opencode.plist (daemon) or ~/Library/LaunchAgents/... (agent)
set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"
ARB="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
HD="$ARB/harness"
LABEL="com.local.arbitrage.opencode"
BIND=lan; PORT_WEB=4096; WS="${OPENCODE_WORKSPACE:-$HOME/Code}"
say() { printf '\n== %s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --bind)      [ $# -ge 2 ] || die "--bind needs lan or localhost"; BIND="$2"; shift ;;
    --port)      [ $# -ge 2 ] || die "--port needs a number"; PORT_WEB="$2"; shift ;;
    --workspace) [ $# -ge 2 ] || die "--workspace needs a folder"; WS="$2"; shift ;;
    -h|--help)   sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)           die "unknown argument: $1" ;;
  esac
  shift
done
case "$BIND" in lan|localhost) ;; *) die "--bind must be lan or localhost" ;; esac
case "$PORT_WEB" in ''|*[!0-9]*) die "--port must be a number" ;; esac

[ "$(uname -s)" = "Darwin" ] || die "this installer is for macOS (found $(uname -s))"
[ "$(id -u)" -ne 0 ] || die "Run as your normal user, not root. It asks for sudo when needed."
[ -s "$HD/opencode_bin" ] || die "OpenCode is not installed by the harness yet. Run ../install.sh first."
[ -x "$(cat "$HD/opencode_bin")" ] || die "OpenCode program $(cat "$HD/opencode_bin") not found. Run ../install.sh again."

say "1/3 Password and launcher"
if [ ! -s "$ARB/opencode_password" ]; then
  (umask 077; printf '%s' "$(openssl rand -hex 16)" > "$ARB/opencode_password")
  echo "   made $ARB/opencode_password (only you can read it)"
fi
chmod 600 "$ARB/opencode_password"
install -m 755 "$SRC/opencode-web.sh" "$HD/opencode-web.sh"
mkdir -p "$ARB/logs" "$WS"

say "2/3 Boot job ($LABEL)"
cat > "$ARB/$LABEL.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
$( [ "${LAUNCH_MODE:-daemon}" = "agent" ] || printf '  <key>UserName</key><string>%s</string>\n' "$(id -un)" )
  <key>ProgramArguments</key><array><string>$HD/opencode-web.sh</string></array>
  <key>EnvironmentVariables</key><dict>
    <key>HOME</key><string>$HOME</string>
    <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
    <key>ARBITRAGE_HOME</key><string>$ARB</string>
    <key>OPENCODE_WEB_BIND</key><string>$BIND</string>
    <key>OPENCODE_WEB_PORT</key><string>$PORT_WEB</string>
    <key>OPENCODE_WORKSPACE</key><string>$WS</string>
  </dict>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$ARB/logs/opencode.log</string>
  <key>StandardErrorPath</key><string>$ARB/logs/opencode.err.log</string>
</dict>
</plist>
EOF
if [ "${LAUNCH_MODE:-daemon}" = "agent" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  mkdir -p "$HOME/Library/LaunchAgents"
  install -m 644 "$ARB/$LABEL.plist" "$HOME/Library/LaunchAgents/$LABEL.plist"
  for try in 1 2 3; do launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/$LABEL.plist" && break; sleep 3; done
else
  sudo launchctl bootout "system/$LABEL" 2>/dev/null || true
  sleep 2
  sudo install -m 644 -o root -g wheel "$ARB/$LABEL.plist" "/Library/LaunchDaemons/$LABEL.plist"
  for try in 1 2 3; do sudo launchctl bootstrap system "/Library/LaunchDaemons/$LABEL.plist" && break; sleep 3; done
fi

say "3/3 Check"
sleep 4
if curl -fsS -o /dev/null -u "opencode:$(cat "$ARB/opencode_password")" "http://127.0.0.1:$PORT_WEB/api/info"; then
  echo "   OpenCode answers on port $PORT_WEB with the password."
else
  echo "   No answer yet. Read $ARB/logs/opencode.err.log. The password route may differ in your OpenCode version." >&2
fi
if curl -fsS -o /dev/null "http://127.0.0.1:$PORT_WEB/api/info" 2>/dev/null; then
  echo "   WARNING: the server answered with NO password. Do not leave it on a network. Check your OpenCode version." >&2
fi
NAME="$(scutil --get LocalHostName 2>/dev/null || hostname -s)"
cat <<EOF

Done ($BIND). Open from lemonpepper:  http://$NAME.local:$PORT_WEB   (or http://<the Mac's IP>:$PORT_WEB)
  Sign in with user "opencode" and the password from:  cat $ARB/opencode_password
  This is cleartext HTTP on your home network. For HTTPS use --bind localhost with Tailscale serve (README.md).
  macOS may ask to allow incoming connections for the opencode program: allow it.
EOF
