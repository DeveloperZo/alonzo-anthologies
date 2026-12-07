#!/bin/bash
# Install the home-model agent harness (OpenCode 2 + helpers). macOS, no sudo. Safe to run again.
#
#   ./install.sh [--keep-config] [--workspace DIR] [--lint]
#     --keep-config     do not touch ~/.config/opencode/opencode.json
#     --workspace DIR   folder the optional filesystem MCP server may use (default ~/Code)
#     --lint            also run shellcheck on the harness scripts, if shellcheck is installed
#   HARNESS_PYTHON=/path/to/python3  use this Python (3.10 or newer) instead of Homebrew's python@3.12
#
# What it changes (nothing else):
#   ~/.arbitrage/harness/          helper code, templates, delegate.json (policy: created once, never overwritten),
#                                  python and opencode_bin (the two programs it checked)
#   ~/.config/opencode/            opencode.json, AGENTS.md, agents/*.md, commands/*.md
#                                  (an existing different file is saved as <name>.bak.<time> first)
#   ~/.local/bin/hm                launcher
#   Homebrew packages, only if missing: python@3.12, uv, anomalyco/tap/opencode-v2
set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"
ARB="${ARBITRAGE_HOME:-$HOME/.arbitrage}"
HD="$ARB/harness"
OC_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"
WORKSPACE="${WORKSPACE:-$HOME/Code}"
KEEP_CONFIG=0
LINT=0
STAMP="$(date +%Y%m%d%H%M%S)"

say() { printf '\n== %s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
usage() { sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; }

while [ $# -gt 0 ]; do
  case "$1" in
    --keep-config) KEEP_CONFIG=1 ;;
    --lint)        LINT=1 ;;
    --workspace)   [ $# -ge 2 ] || die "--workspace needs a folder"; WORKSPACE="$2"; shift ;;
    --workspace=*) WORKSPACE="${1#--workspace=}" ;;
    -h|--help)     usage; exit 0 ;;
    *)             usage >&2; die "unknown argument: $1" ;;
  esac
  shift
done

# version_ok "<text containing a version>" <min_major> [<min_minor>] -> 0 if the first x.y found is at least that
version_ok() {
  local v maj min
  v="$(printf '%s' "$1" | grep -Eo '[0-9]+\.[0-9]+(\.[0-9]+)?' | head -1)" || true
  [ -n "$v" ] || return 2
  maj="${v%%.*}"; min="${v#*.}"; min="${min%%.*}"
  [ "$maj" -gt "$2" ] || { [ "$maj" -eq "$2" ] && [ "$min" -ge "${3:-0}" ]; }
}

[ "$(uname -s)" = "Darwin" ] || die "this installer is for macOS (found $(uname -s))"
command -v brew >/dev/null || die "Homebrew not found. Install it from https://brew.sh, then run this again."
[ -s "$ARB/api_key" ] || die "no $ARB/api_key. Install the model server first (williams-home-library/mac-studio/install.sh), or set HOME_LLM_BASE_URL and HOME_LLM_API_KEY for another server."

# put a file in place; keep a dated copy of a different existing file
put() { # src dst
  mkdir -p "$(dirname "$2")"
  if [ -f "$2" ] && ! cmp -s "$1" "$2"; then cp "$2" "$2.bak.$STAMP"; echo "   saved old $(basename "$2") as $(basename "$2").bak.$STAMP"; fi
  cp "$1" "$2"
}

say "1/7 Python 3.10 or newer (Homebrew)"
# macOS ships Python 3.9 at /usr/bin/python3. The harness helpers need 3.10+.
PY="${HARNESS_PYTHON:-}"
if [ -z "$PY" ]; then
  brew list --formula python@3.12 >/dev/null 2>&1 || brew install python@3.12
  PY="$(brew --prefix python@3.12)/bin/python3.12"
fi
[ -x "$PY" ] || die "Python not found at $PY"
PYV="$("$PY" -c 'import sys; print("%d.%d.%d" % sys.version_info[:3])')"
version_ok "$PYV" 3 10 || die "Python $PYV at $PY is too old. Need 3.10 or newer. Run: brew install python@3.12  (or set HARNESS_PYTHON)."
echo "   using $PY ($PYV)"

say "2/7 OpenCode 2"
OC_BIN=""
if command -v opencode >/dev/null; then OC_BIN="$(command -v opencode)"; fi
if [ -z "$OC_BIN" ]; then
  # OpenCode 1 from the plain Homebrew formula conflicts with version 2. Do not remove it for the user.
  if brew list --formula opencode >/dev/null 2>&1; then
    die "OpenCode 1 is installed by Homebrew (formula 'opencode'). This harness needs version 2. Run: brew uninstall opencode   then run this again."
  fi
  brew info anomalyco/tap/opencode-v2 >/dev/null 2>&1 || \
    die "Homebrew cannot find anomalyco/tap/opencode-v2. Check https://opencode.ai/docs/ for the current install command, install OpenCode 2 yourself, and run this again."
  brew install anomalyco/tap/opencode-v2
  OC_BIN="$(brew --prefix opencode-v2)/bin/opencode"
  [ -x "$OC_BIN" ] || OC_BIN="$(command -v opencode || true)"
fi
[ -x "$OC_BIN" ] || die "OpenCode installed but its program was not found. Look in $(brew --prefix)/opt/opencode-v2/bin/"
OCV="$("$OC_BIN" --version 2>&1 | head -1 || true)"
version_ok "$OCV" 2 0 || die "OpenCode at $OC_BIN says '$OCV'. Need version 2 or newer (version 1 uses other config keys). Remove version 1, then run this again."
echo "   using $OC_BIN ($OCV)"

say "3/7 uv (runs the git MCP server)"
command -v uvx >/dev/null || brew install uv

say "4/7 Helper code -> $HD"
mkdir -p "$HD/lib" "$HD/templates" "$HD/delegate_calls"
for f in "$SRC"/lib/*.py; do put "$f" "$HD/lib/$(basename "$f")"; done
for f in "$SRC"/templates/*.json; do put "$f" "$HD/templates/$(basename "$f")"; done
chmod 700 "$HD" "$HD/delegate_calls"
printf '%s\n' "$PY" > "$HD/python"
printf '%s\n' "$OC_BIN" > "$HD/opencode_bin"
if [ ! -f "$HD/delegate.json" ]; then
  cp "$SRC/delegate.example.json" "$HD/delegate.json"; chmod 600 "$HD/delegate.json"
  echo "   created delegate.json (frontier delegation is OFF)"
else
  echo "   kept your delegate.json"
fi
mkdir -p "$HOME/.local/bin"
put "$SRC/bin/hm" "$HOME/.local/bin/hm"; chmod 755 "$HOME/.local/bin/hm"

say "5/7 OpenCode config -> $OC_DIR"
mkdir -p "$OC_DIR/agents" "$OC_DIR/commands"
for f in "$SRC"/agents/*.md; do put "$f" "$OC_DIR/agents/$(basename "$f")"; done
for f in "$SRC"/commands/*.md; do put "$f" "$OC_DIR/commands/$(basename "$f")"; done
put "$SRC/AGENTS.md" "$OC_DIR/AGENTS.md"
if [ "$KEEP_CONFIG" = 1 ]; then
  echo "   --keep-config: opencode.json untouched. Merge $SRC/opencode.json.tmpl by hand (replace __PY__, __LIB__, __WORKSPACE__)."
else
  TMP="$(mktemp)"
  "$PY" - "$SRC/opencode.json.tmpl" "$PY" "$HD/lib" "$WORKSPACE" > "$TMP" <<'PYEOF'
import json, sys
text = open(sys.argv[1], encoding="utf-8").read()
for key, val in (("__PY__", sys.argv[2]), ("__LIB__", sys.argv[3]), ("__WORKSPACE__", sys.argv[4])):
    text = text.replace(key, json.dumps(val)[1:-1])      # JSON-escape the value, drop the quotes
json.loads(text)          # refuse to write a broken file
sys.stdout.write(text)
PYEOF
  put "$TMP" "$OC_DIR/opencode.json"; rm -f "$TMP"
fi

say "6/7 PATH and optional lint"
case ":$PATH:" in *":$HOME/.local/bin:"*) echo "   ~/.local/bin is on PATH" ;;
  *) echo "   add this line to ~/.zshrc, then open a new Terminal:"; echo '   export PATH="$HOME/.local/bin:$PATH"' ;; esac
if [ "$LINT" = 1 ]; then
  if command -v shellcheck >/dev/null; then shellcheck "$SRC/install.sh" "$SRC/uninstall.sh" "$SRC/bin/hm" && echo "   shellcheck: clean" || echo "   shellcheck found problems (above)"
  else echo "   shellcheck not installed: brew install shellcheck"; fi
fi

say "7/7 Check the server"
if "$HOME/.local/bin/hm" doctor; then echo "   doctor: all good"; else echo "   doctor reported a problem. Fix it before using the harness."; fi

cat <<EOF

Done. Start it in a project folder:   cd ~/Code/my-project && hm
First time in a project:              hm  then type  /plan <your goal>   then  /split
Checks for C#, Unity or React:        hm init-checks dotnet | unity | react
Frontier models are OFF. Status:      hm delegate status
Frontier tokens per day:              hm usage
Task-size tuning:                     hm sizes
EOF
