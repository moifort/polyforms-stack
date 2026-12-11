#!/bin/sh
# Hands work to Gemini (Antigravity CLI) in the holygemini container, from a Claude session in holyclaude.
# Usage: /opt/taches/gemini.sh run [--model gemini-4-neon] [--mode plan|accept-edits|auto] [--json] < prompt.md
#        /opt/taches/gemini.sh usage | models | sync
# Key and known host in the persistent volume; the far end only ever runs agy-gate.
D=/home/claude/.claude/holygemini
exec ssh -T -i "$D/id_ed25519" -o UserKnownHostsFile="$D/known_hosts" -o StrictHostKeyChecking=accept-new \
  -o BatchMode=yes -o ServerAliveInterval=60 -p 2222 gemini@172.17.0.1 "$@"
