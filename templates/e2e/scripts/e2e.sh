#!/usr/bin/env bash
#
# The local end-to-end stack: the Firebase Auth and Firestore emulators, the Nitro dev server, the
# simulated models of `bun run local` (scripts/local/ai.ts), then scripts/e2e-seed.ts, and the command
# that plays the journeys against them. Nothing in it reaches production nor a paid service, and
# everything is thrown away at the end.
#
#   E2E_COMMAND='<command>' scripts/e2e.sh
#
#   E2E_PROJECT_ID   the Firebase project the emulators run under (see below)
#   E2E_SERVER_LOG   where the server writes; a temporary file otherwise
#   E2E_SKIP_SEED=1  start on empty emulators
#
# Requires bun and a JDK (the Firestore emulator runs on the JVM). The emulators' tools unpack in
# TMPDIR: on a machine whose /tmp is a memory disk, point it at the disk.
set -euo pipefail

# Absolute: the second phase is this same script, entered again by `emulators:exec`.
SELF="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SELF")/.."

NITRO_PORT="${E2E_NITRO_PORT:-3000}"
# Outside the spaces of `bun run local` (3201 to 3209).
AI_PORT="${E2E_AI_PORT:-3001}"
# The ports of firebase.json.
AUTH_PORT=9099
FIRESTORE_PORT=8080

port_taken() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

# macOS ships a /usr/bin/java that only prints an error: a JDK is one that answers.
if ! java -version >/dev/null 2>&1; then
  for candidate in ${JAVA_HOME:+"$JAVA_HOME/bin"} /opt/homebrew/opt/openjdk@25/bin /opt/homebrew/opt/openjdk/bin /usr/local/opt/openjdk/bin; do
    if "$candidate/java" -version >/dev/null 2>&1; then
      export PATH="$candidate:$PATH"
      break
    fi
  done
fi
java -version >/dev/null 2>&1 || {
  echo "error: the Firestore emulator needs a JDK." >&2
  exit 1
}

# A Firebase token names its project, and the server refuses one minted under another name:
# - an iOS build signs in under the project of its GoogleService-Info.plist, name alone shared;
# - an Android e2e build and everything else use a `demo-` project, which the emulators refuse to
#   take for a real one.
plist=$(ls ios/*/GoogleService-Info.plist 2>/dev/null | head -1 || true)
if [ -n "${E2E_PROJECT_ID:-}" ]; then
  PROJECT_ID="$E2E_PROJECT_ID"
elif [ -n "$plist" ] && [ -x /usr/libexec/PlistBuddy ]; then
  PROJECT_ID=$(/usr/libexec/PlistBuddy -c 'Print :PROJECT_ID' "$plist")
else
  PROJECT_ID="demo-{{APP_SLUG}}"
fi

# Second phase, inside `emulators:exec`, both emulators up.
if [ "${1:-}" = "--inner" ]; then
  # Without both hosts, firebase-admin would open the real project.
  : "${FIRESTORE_EMULATOR_HOST:?refusing to start: FIRESTORE_EMULATOR_HOST is unset}"
  : "${FIREBASE_AUTH_EMULATOR_HOST:?refusing to start: FIREBASE_AUTH_EMULATOR_HOST is unset}"

  SERVER_LOG="${E2E_SERVER_LOG:-$(mktemp "${TMPDIR:-/tmp}/{{APP_SLUG}}-e2e-server.XXXXXX")}"
  echo "==> Nitro dev server on :$NITRO_PORT (project $PROJECT_ID, log $SERVER_LOG)"
  # Its own process group: the dev server has children, and all of them stop with it.
  set -m
  NODE_OPTIONS="--require $PWD/scripts/e2e-keep-alive.cjs" PORT="$NITRO_PORT" \
    bun run dev >"$SERVER_LOG" 2>&1 &
  SERVER_PID=$!
  bun scripts/local/ai.ts "$AI_PORT" >>"$SERVER_LOG" 2>&1 &
  AI_PID=$!
  set +m
  # shellcheck disable=SC2329 # called by the trap
  cleanup() {
    kill -TERM -"$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null || true
    kill -TERM -"$AI_PID" 2>/dev/null || kill "$AI_PID" 2>/dev/null || true
    wait "$SERVER_PID" "$AI_PID" 2>/dev/null || true
  }
  trap cleanup EXIT

  # Three minutes: a small ARM server takes two to build the dev bundle, a laptop a few seconds.
  up=0
  for _ in $(seq 180); do
    if curl -fsS "http://127.0.0.1:$NITRO_PORT/app-config" >/dev/null 2>&1; then
      up=1
      break
    fi
    kill -0 "$SERVER_PID" 2>/dev/null || break
    sleep 1
  done
  if [ "$up" = 0 ]; then
    echo "error: the server never answered on :$NITRO_PORT" >&2
    tail -100 "$SERVER_LOG" >&2
    exit 1
  fi

  if ! port_taken "$AI_PORT" || ! kill -0 "$AI_PID" 2>/dev/null; then
    echo "error: the simulated models do not listen on :$AI_PORT" >&2
    exit 1
  fi

  # The seed, then every query of the apps asked as its reader: a document no screen can read stops the
  # run here, by its name.
  if [ "${E2E_SKIP_SEED:-0}" != 1 ]; then
    bun scripts/e2e-seed.ts
    E2E_NITRO_PORT="$NITRO_PORT" bun scripts/e2e-check.ts e2e-b@{{APP_SLUG}}.test
  fi

  echo "==> $E2E_COMMAND"
  status=0
  bash -c "$E2E_COMMAND" || status=$?
  if [ "$status" -ne 0 ]; then
    echo "==> failed (exit $status), the end of the server's log:" >&2
    tail -100 "$SERVER_LOG" >&2
  fi
  exit "$status"
fi

# First phase: the ports, then the emulators.
[ -n "${E2E_COMMAND:-}" ] || {
  echo "error: set E2E_COMMAND to the command that plays the journeys" >&2
  exit 1
}
for port in "$NITRO_PORT" "$AI_PORT" "$AUTH_PORT" "$FIRESTORE_PORT"; do
  if port_taken "$port"; then
    echo "error: port :$port is taken, stop what holds it and run again" >&2
    exit 1
  fi
done

export GCLOUD_PROJECT="$PROJECT_ID" GOOGLE_CLOUD_PROJECT="$PROJECT_ID"
export FIRESTORE_EMULATOR_HOST="127.0.0.1:$FIRESTORE_PORT"
export FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:$AUTH_PORT"
export NITRO_PUBLIC_BASE_URL="http://127.0.0.1:$NITRO_PORT"
export NITRO_AI_SIMULATOR_URL="http://127.0.0.1:$AI_PORT"
# Whatever .env says. A project adds here a made-up key for every service it pays for
# (`NITRO_…_KEY=simulated`), never the real one.
export NITRO_SENTRY_DSN= NITRO_DEV_USER_ID=

# --ignore-scripts skips the build of an optional native module.
exec bunx --ignore-scripts firebase-tools@15.40.0 emulators:exec \
  --only auth,firestore --project "$PROJECT_ID" "$SELF --inner"
