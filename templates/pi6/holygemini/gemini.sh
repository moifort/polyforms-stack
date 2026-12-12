#!/bin/sh
# Hands work to Gemini (Antigravity CLI) in the holygemini container, from a Claude session in holyclaude.
# Usage: /opt/taches/gemini.sh run [--model gemini-4-neon] [--mode plan|accept-edits|auto] [--json] < prompt.md
#        /opt/taches/gemini.sh usage | models | sync
# Key and known host in the persistent volume; the far end only ever runs agy-gate.
# run and sync take the runners' lock, the one astra.sh takes (holyastra): Neon and Astra never
# work at the same time (the host has 8 GB of memory); the second waits, up to 3 h.
D=/home/claude/.claude/holygemini
LOCK=""
case "${1:-}" in run|sync) LOCK="flock -w 10800 /home/claude/.claude/runners.lock" ;; esac
exec $LOCK ssh -T -i "$D/id_ed25519" -o UserKnownHostsFile="$D/known_hosts" -o StrictHostKeyChecking=accept-new \
  -o BatchMode=yes -o ServerAliveInterval=60 -p 2222 gemini@172.17.0.1 "$@"
