#!/bin/sh
# Hands work to Astra (OpenAI Codex CLI) in the holyastra container, from a Claude session in holyclaude.
# Usage: /opt/taches/astra.sh run [--model gpt-6.3-astra] [--effort high] [--mode plan|accept-edits] [--timeout 30m] [--json] < prompt.md
#        /opt/taches/astra.sh usage | free | models | sync
# free exits 1 once the plan's quota is spent: Claude then does the work, never Astra on credits.
# Key and known host in the persistent volume; the far end only ever runs astra-gate.
# run and sync take the runners' lock, the one gemini.sh takes: Astra and Neon never work at the
# same time (the host has 8 GB of memory); the second waits, up to 3 h.
D=/home/claude/.claude/holyastra
LOCK=""
case "${1:-}" in run|sync) LOCK="flock -w 10800 /home/claude/.claude/runners.lock" ;; esac
exec $LOCK ssh -T -i "$D/id_ed25519" -o UserKnownHostsFile="$D/known_hosts" -o StrictHostKeyChecking=accept-new \
  -o BatchMode=yes -o ServerAliveInterval=60 -p 2223 astra@172.17.0.1 "$@"
