#!/bin/sh
# Starts one D-Bus session and an unlocked Secret Service keyring for the user gemini, then idles.
# agy keeps its OAuth token there (Linux Secret Service); the keyring files sit in the persistent
# home volume, so the sign-in survives a restart. Every `docker exec` sources /etc/profile.d/agy-env.sh
# to reach the same bus.
set -eu
RUN=/home/gemini/.run
mkdir -p "$RUN" && chmod 700 "$RUN"
rm -f "$RUN/bus"
dbus-daemon --session --address="unix:path=$RUN/bus" --fork --nopidfile
export DBUS_SESSION_BUS_ADDRESS="unix:path=$RUN/bus"
# Empty password: the volume is only readable by uid 1001 on pi6, and nobody types a password at night.
printf '\n' | gnome-keyring-daemon --unlock --components=secrets --daemonize >/dev/null
# sshd for holyclaude's agy-gate (host key made once, kept in the home volume).
[ -f /home/gemini/.ssh/host_ed25519 ] || { mkdir -p -m 700 /home/gemini/.ssh; ssh-keygen -q -t ed25519 -N '' -f /home/gemini/.ssh/host_ed25519; }
/usr/sbin/sshd -f /etc/holygemini/sshd_config -E /home/gemini/.run/sshd.log
exec sleep infinity
