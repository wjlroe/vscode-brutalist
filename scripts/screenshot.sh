#!/usr/bin/env bash
# Takes example.jpg (or example-dark.jpg with "dark") by starting VS Code
# with this extension and a clean profile, then capturing the window with
# playwright-cli.
set -euo pipefail

theme="Brutalist"
image="example.jpg"
if [[ "${1:-}" == "dark" ]]; then
  theme="Brutalist Dark"
  image="example-dark.jpg"
fi

repo="$(cd "$(dirname "$0")/.." && pwd)"
# Run the app binary that the `code` command uses, not `code` itself.
# `code` starts VS Code in the background and exits, so the script would not
# have VS Code's process ID to stop it at the end.
code_bin="$(realpath "$(command -v code)")"
code_bin="${code_bin%/Resources/app/bin/code}/MacOS/Code"
port=9333
session=brutalist-screenshot

# VS Code needs a short --user-data-dir path for its socket file.
profile="$(mktemp -d -t brutalist)"
mkdir -p "$profile/user-data/User" "$profile/extensions/brutalist"
sed "s/\"workbench.colorTheme\": \"Brutalist\"/\"workbench.colorTheme\": \"$theme\"/" \
  "$repo/scripts/screenshot-settings.json" >"$profile/user-data/User/settings.json"

# Install the theme by copying it into the profile. With
# --extensionDevelopmentPath, VS Code starts with Brutalist Dark and offers
# to install the published extension.
cp -R "$repo/package.json" "$repo/themes" "$profile/extensions/brutalist/"

"$code_bin" \
  --user-data-dir="$profile/user-data" \
  --extensions-dir="$profile/extensions" \
  --remote-debugging-port="$port" \
  --new-window \
  "$repo/samples/plan9" \
  "$repo/samples/plan9/acme.c" \
  >"$profile/code.log" 2>&1 &
code_pid=$!

cleanup() {
  playwright-cli -s="$session" detach >/dev/null 2>&1 || true
  kill "$code_pid" 2>/dev/null || true
  wait "$code_pid" 2>/dev/null || true
  rm -rf "$profile"
}
trap cleanup EXIT

curl -s -o /dev/null --retry 30 --retry-connrefused --retry-delay 1 \
  "http://127.0.0.1:$port/json/version"

pw() {
  local out
  out="$(playwright-cli -s="$session" "$@" 2>&1)" || { echo "$out" >&2; return 1; }
}

pw attach --cdp="http://127.0.0.1:$port"
pw resize 1000 640
pw run-code --filename="$repo/scripts/screenshot-layout.js"
pw screenshot --filename="$repo/$image"
