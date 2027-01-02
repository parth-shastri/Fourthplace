#!/bin/sh
# Save a private copy of the production database.
# Usage: BACKUP_DATABASE_URL=... scripts/backup-database.sh DIRECTORY
set -eu
umask 077

keep_days=30
: "${BACKUP_DATABASE_URL:?Set BACKUP_DATABASE_URL to the Supabase session pooler address}"
[ $# -eq 1 ] || { echo "Usage: $0 DIRECTORY" >&2; exit 2; }

case "$BACKUP_DATABASE_URL" in
  *:6543/*) echo "Use the session pooler address, with port 5432." >&2; exit 2 ;;
esac

mkdir -p "$1"
directory=$(cd "$1" && pwd -P)
# The repository is public, and a backup contains customer data.
if git -C "$directory" rev-parse --git-dir >/dev/null 2>&1; then
  rmdir "$directory" 2>/dev/null || true
  echo "Choose a directory outside a Git repository." >&2
  exit 2
fi

file="$directory/fourthplace-$(date -u +%Y%m%dT%H%M%SZ).dump"
trap 'rm -f "$file.partial"' EXIT
# Supabase manages the other schemas. They do not belong in this backup.
pg_dump --format=custom --no-owner --no-privileges \
  --schema=public --schema=loyalty \
  --file="$file.partial" --dbname="$BACKUP_DATABASE_URL"

# Keep the file only if it contains the member ledger.
pg_restore --list "$file.partial" | grep -q "TABLE DATA loyalty transactions" || {
  echo "The backup has no loyalty data. No file was kept." >&2
  exit 1
}
mv "$file.partial" "$file"
find "$directory" -maxdepth 1 -name 'fourthplace-*.dump' -mtime +"$keep_days" -delete
echo "Saved $file"
