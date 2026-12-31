#!/usr/bin/env bash
# The app on the simulator, signed in on the local server: what a screen is checked and captured on.
#
#   scripts/local-app.sh                         # the first account of scripts/local/project.ts
#   scripts/local-app.sh --account a             # another one, by its letter
#   scripts/local-app.sh --appearance dark       # light or dark, for the whole simulator
#   scripts/local-app.sh --language fr           # en by default
#   scripts/local-app.sh --no-build              # the app this checkout built last
#   scripts/local-app.sh --no-launch             # all but the launch, whose arguments are printed
#   scripts/local-app.sh --shot <out.png>        # what the simulator shows now, nothing else
#
# Starts the local server of this checkout when none runs (two hours, log in build/local-server.log),
# builds and installs the app, and opens it. The page is then reached as a person reaches it, by taps.
# Another account starts from a fresh install, for the last one's screens are kept on disk.
#
# Uses the simulator already booted, else boots the iPhone 17. IOS_SIMULATOR names another. Needs the
# `e2e` stack, which holds the local server.
set -euo pipefail

usage() {
  sed -n '2,18p' "$0" >&2
  exit 2
}

account="" appearance="" language=en build=1 launch=1 shot=""
while [ $# -gt 0 ]; do
  case "$1" in
    --account) account="${2:-}"; shift ;;
    --appearance) appearance="${2:-}"; shift ;;
    --language) language="${2:-}"; shift ;;
    --shot) shot="${2:-}"; [ -n "$shot" ] || usage; shift ;;
    --no-build) build=0 ;;
    --no-launch) launch=0 ;;
    *) usage ;;
  esac
  shift || usage
done
case "$appearance" in "" | light | dark) ;; *) usage ;; esac
case "$language" in [a-z][a-z]) ;; *) usage ;; esac
case "$shot" in "" | /*) ;; *) shot="$PWD/$shot" ;; esac

cd "$(dirname "$0")/.."
export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
BUNDLE_ID={{BUNDLE_ID}}
APP="build/derived/Build/Products/Debug-iphonesimulator/{{APP_NAME}}.app"

step() { printf '==> %s\n' "$1" >&2; }
fail() {
  echo "error: $1" >&2
  exit 1
}

# --- The simulator: the one already up, whichever it is ---------------------------

# The iPhones and iPads of a state, newest runtime first: "<udid> <name>".
devices() {
  xcrun simctl list devices available -j | STATE="$1" python3 -c '
import json, os, sys
runtimes = [(k, v) for k, v in json.load(sys.stdin)["devices"].items() if ".iOS-" in k]
version = lambda k: [int(n) for n in k.rsplit(".iOS-", 1)[1].split("-")]
for _, devices in sorted(runtimes, key=lambda r: version(r[0]), reverse=True):
    for d in devices:
        if d["state"] == os.environ["STATE"]: print(d["udid"], d["name"])'
}
booted=$(devices Booted)
if [ -n "$booted" ]; then
  [ -z "${IOS_SIMULATOR:-}" ] || grep -q " $IOS_SIMULATOR\$" <<<"$booted" ||
    fail "another simulator is up, and one at a time is the rule ($booted)"
  udid=$(grep " ${IOS_SIMULATOR:-.*}\$" <<<"$booted" | head -1 | cut -d' ' -f1)
else
  udid=$(devices Shutdown | grep " ${IOS_SIMULATOR:-iPhone 17}\$" | head -1 | cut -d' ' -f1 || true)
  [ -n "$udid" ] || fail "no simulator named ${IOS_SIMULATOR:-iPhone 17}"
fi

if [ -n "$shot" ]; then
  [ -n "$booted" ] || fail "no simulator is up"
  mkdir -p "$(dirname "$shot")"
  xcrun simctl io "$udid" screenshot "$shot" >/dev/null
  echo "$shot"
  exit 0
fi

# --- The server and the app, side by side -------------------------------------------

[ -f scripts/local/space.ts ] || fail "no local server here: it comes with the e2e stack (scripts/local.ts)"
[ "$build" = 1 ] || [ -d "$APP" ] || fail "no build at $APP (run without --no-build)"

# "<server port> <auth port> <email>" once its data is in, "starting" before, nothing when none runs.
server() { bun --no-env-file scripts/local/space.ts ${account:+"$account"}; }

mkdir -p build
server_log=build/local-server.log
server_pid=""
state=$(server)
if [ -z "$state" ]; then
  step "Starting the local server (log: $server_log)"
  nohup bun --no-env-file scripts/local.ts >"$server_log" 2>&1 </dev/null &
  server_pid=$!
  disown
  # A run that fails before the app opens leaves no server behind.
  trap '[ $? -eq 0 ] || kill "$server_pid" 2>/dev/null || true' EXIT
else
  step "The local server of this checkout runs already (its code: bun run local --rebuild)"
fi

if [ "$build" = 1 ]; then
  step "Building (Debug, simulator; log: build/local-app.log)"
  bun run ios:build >build/local-app.log 2>&1 || {
    { grep -iE "error:" build/local-app.log || tail -20 build/local-app.log; } | awk 'NR <= 20' >&2
    fail "the app does not build: see build/local-app.log"
  }
fi

for _ in $(seq 180); do
  state=$(server)
  case "$state" in "" | starting) ;; *) break ;; esac
  if [ -n "$server_pid" ] && ! kill -0 "$server_pid" 2>/dev/null; then
    tail -20 "$server_log" >&2
    exit 1
  fi
  sleep 1
done
case "$state" in "" | starting) fail "the local server never answered: see $server_log" ;; esac
read -r server_port auth_port email <<<"$state"

# --- Boot, install, open ------------------------------------------------------------

if [ -z "$booted" ]; then
  step "Booting the simulator"
  # DeviceHub first: a device booted without it has no display, and SpringBoard crashes in a loop.
  if ! pgrep -xq DeviceHub; then
    open -g -a "${DEVELOPER_DIR%/Developer}/Applications/DeviceHub.app"
    sleep 3
  fi
  xcrun simctl boot "$udid"
fi
xcrun simctl bootstatus "$udid" -b >/dev/null
# Kept beside the simulator, which every checkout shares.
last="$HOME/.cache/{{APP_SLUG}}-local/account.$udid"
if [ "$(cat "$last" 2>/dev/null || true)" != "$email" ]; then
  xcrun simctl uninstall "$udid" "$BUNDLE_ID" 2>/dev/null || true
fi
xcrun simctl install "$udid" "$APP"
mkdir -p "$(dirname "$last")"
echo "$email" >"$last"
[ -z "$appearance" ] || xcrun simctl ui "$udid" appearance "$appearance"

arguments=(
  -serverURL "http://127.0.0.1:$server_port"
  -uiTestAuthEmulator "127.0.0.1:$auth_port"
  -uiTestAccount "$email"
  -AppleLanguages "($language)" -AppleLocale "$language"
)
if [ "$launch" = 1 ]; then
  xcrun simctl launch --terminate-running-process "$udid" "$BUNDLE_ID" "${arguments[@]}" >/dev/null
  step "{{APP_NAME}} is open as $email on http://127.0.0.1:$server_port"
else
  step "Ready on $udid. Open $BUNDLE_ID with:"
  printf '%s\n' "${arguments[@]}"
fi
