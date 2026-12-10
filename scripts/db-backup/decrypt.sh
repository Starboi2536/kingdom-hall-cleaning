#!/usr/bin/env bash
# Decrypts a backup made by encrypt.sh into a folder.
#
# Usage: BACKUP_PASSPHRASE=... decrypt.sh <file.tar.gz.gpg> <output-folder>
set -euo pipefail

file="$1"
out="$2"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is not set}"

mkdir -p "$out"
tmp="$(mktemp)"
printf '%s' "$BACKUP_PASSPHRASE" | gpg --batch --yes --quiet --pinentry-mode loopback \
  --passphrase-fd 0 -o "$tmp" -d "$file"
tar -xzf "$tmp" -C "$out"
rm -f "$tmp"
ls -l "$out"
