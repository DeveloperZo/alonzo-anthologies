#!/bin/bash
# Remove what harness/install.sh added. Keeps ~/.arbitrage/harness/delegate.json, the delegate log, and OpenCode itself.
set -euo pipefail
ARB="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
OC_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"
SRC="$(cd "$(dirname "$0")" && pwd)"
rm -f "$HOME/.local/bin/hm" "$OC_DIR/AGENTS.md"
for f in "$SRC"/agents/*.md; do rm -f "$OC_DIR/agents/$(basename "$f")"; done
for f in "$SRC"/commands/*.md; do rm -f "$OC_DIR/commands/$(basename "$f")"; done
rm -rf "$ARB/harness/lib" "$ARB/harness/templates" "$ARB/harness/python" "$ARB/harness/opencode_bin"
echo "Removed. Left in place: $OC_DIR/opencode.json (edit or delete it yourself; older copies are *.bak.*),"
echo "$ARB/harness/delegate.json and delegate_log.jsonl (your policy and audit trail), and OpenCode."
