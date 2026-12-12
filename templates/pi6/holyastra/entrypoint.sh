#!/bin/sh
# Starts the unprivileged sshd that serves astra-gate to holyclaude, then idles.
# Codex keeps its sign-in in ~/.codex/auth.json (cli_auth_credentials_store = "file"), in the
# persistent home volume, so it survives a restart and needs no keyring.
set -eu
RUN=/home/astra/.run
mkdir -p "$RUN" && chmod 700 "$RUN"
# Host key made once, kept in the home volume.
[ -f /home/astra/.ssh/host_ed25519 ] || { mkdir -p -m 700 /home/astra/.ssh; ssh-keygen -q -t ed25519 -N '' -f /home/astra/.ssh/host_ed25519; }
/usr/sbin/sshd -f /etc/holyastra/sshd_config -E "$RUN/sshd.log"
exec sleep infinity
