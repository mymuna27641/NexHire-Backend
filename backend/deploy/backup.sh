#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# সার্ভার delete করার আগে চালান: database + upload করা ফাইল (media) এক ফাইলে
#   bash backup.sh
# তারপর নিজের PC-তে নামিয়ে রাখুন (কমান্ড শেষে দেখাবে)।
# ─────────────────────────────────────────────────────────────
set -euo pipefail

BACKEND=/srv/talentiq/TalentIQ_Hub/backend
OUT=/root/talentiq-backup-$(date +%Y%m%d-%H%M).tar.gz
TMP=$(mktemp -d)

sudo -u postgres pg_dump -Fc --no-owner --no-acl talentiq_db > "$TMP/db.dump"
[[ -d "$BACKEND/media" ]] && cp -a "$BACKEND/media" "$TMP/"
tar -czf "$OUT" -C "$TMP" .
rm -rf "$TMP"

echo "✅ Backup: $OUT ($(du -h "$OUT" | cut -f1))"
echo
echo "নিজের PC-র PowerShell থেকে নামাতে:"
echo "   scp root@$(hostname -I | awk '{print $1}'):$OUT ."
