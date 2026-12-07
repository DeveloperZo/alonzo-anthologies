#!/bin/bash
# Starts OpenCode's web and server UI (opencode serve) for the home model. launchd runs this; you can also run it by hand.
# The password never sits in the launchd plist: it is read from ~/.arbitrage/opencode_password here.
#   OPENCODE_WEB_BIND   lan (default, 0.0.0.0) or localhost (127.0.0.1, use with Tailscale serve)
#   OPENCODE_WEB_PORT   default 4096
#   OPENCODE_WORKSPACE  folder OpenCode starts in (default ~/Code)
set -euo pipefail

ARB="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
HD="$ARB/harness"
BIND="${OPENCODE_WEB_BIND:-lan}"
PORT_WEB="${OPENCODE_WEB_PORT:-4096}"
WS="${OPENCODE_WORKSPACE:-$HOME/Code}"

OC="opencode"; [ -s "$HD/opencode_bin" ] && OC="$(cat "$HD/opencode_bin")"
[ -s "$ARB/opencode_password" ] || { echo "no $ARB/opencode_password: run harness/web/install-web.sh" >&2; exit 1; }
[ -s "$ARB/api_key" ] || { echo "no $ARB/api_key: install the model server first" >&2; exit 1; }
case "$BIND" in
  lan)       HOST=0.0.0.0 ;;
  localhost) HOST=127.0.0.1 ;;
  *) echo "OPENCODE_WEB_BIND must be lan or localhost" >&2; exit 1 ;;
esac

# The model server settings, same logic as bin/hm.
HOME_LLM_API_KEY="$(tr -d '\r\n' < "$ARB/api_key")"
if [ -z "${HOME_LLM_BASE_URL:-}" ]; then
  P="$(sed -n 's/^PORT=\([0-9]*\).*/\1/p' "$ARB/arbitrage.conf" 2>/dev/null | head -1)"
  HOME_LLM_BASE_URL="http://127.0.0.1:${P:-8080}/v1"
fi
export HOME_LLM_API_KEY HOME_LLM_BASE_URL
# OpenCode 2 reads OPENCODE_PASSWORD. Without it, opencode serve makes a new random password on every start.
OPENCODE_PASSWORD="$(tr -d '\r\n' < "$ARB/opencode_password")"
# OpenCode 1 named it OPENCODE_SERVER_PASSWORD. Set both so either version is protected.
OPENCODE_SERVER_PASSWORD="$OPENCODE_PASSWORD"
export OPENCODE_PASSWORD OPENCODE_SERVER_PASSWORD

mkdir -p "$WS"
cd "$WS"
echo "$(date '+%F %T') opencode serve on $HOST:$PORT_WEB, workspace $WS"
exec "$OC" serve --hostname "$HOST" --port "$PORT_WEB"
