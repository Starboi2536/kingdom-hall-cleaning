#!/usr/bin/env bash
# Packs a backup folder and encrypts it with AES-256 using BACKUP_PASSPHRASE.
# Without that passphrase the file can't be read, which matters because
# this repository is public.
#
# Usage: BACKUP_PASSPHRASE=... encrypt.sh <backup-folder> <output-file.tar.gz.gpg>
set -euo pipefail

dir="$1"
out="$2"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is not set}"

tmp="$(mktemp)"
tar -czf "$tmp" -C "$dir" .
# The passphrase goes in through stdin, never on the command line, so it
# can't show up in a process list or a log.
printf '%s' "$BACKUP_PASSPHRASE" | gpg --batch --yes --quiet --pinentry-mode loopback \
  --passphrase-fd 0 --symmetric --cipher-algo AES256 -o "$out" "$tmp"
rm -f "$tmp"
rm -rf "$dir"   # don't leave the unencrypted dump lying around
ls -l "$out"
