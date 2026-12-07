#!/bin/bash
# Stop and remove the OpenCode web boot job. Keeps ~/.arbitrage/opencode_password and the logs.
set -euo pipefail
ARB="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
LABEL="com.local.arbitrage.opencode"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/$LABEL.plist"
if [ -f "/Library/LaunchDaemons/$LABEL.plist" ]; then
  sudo launchctl bootout "system/$LABEL" 2>/dev/null || true
  sudo rm -f "/Library/LaunchDaemons/$LABEL.plist"
fi
rm -f "$ARB/$LABEL.plist" "$ARB/harness/opencode-web.sh"
echo "Removed the OpenCode web boot job. Kept $ARB/opencode_password and $ARB/logs."
