#!/usr/bin/env bash
# Renew PSN_NPSSO: validate it, write .env, set the expiry reminder, optionally push to Vercel.
#
# Usage:
#   1. Signed in at playstation.com, open https://ca.account.sony.com/api/v1/ssocookie
#   2. Copy the whole JSON (or just the npsso value)
#   3. pbpaste | scripts/renew-psn.sh            # macOS clipboard
#      scripts/renew-psn.sh '<json or npsso>'
#   Add --vercel to also update Production + Preview on Vercel.
set -euo pipefail
cd "$(dirname "$0")/.."

PUSH_VERCEL=0
INPUT=""
for arg in "$@"; do
  if [ "$arg" = "--vercel" ]; then PUSH_VERCEL=1; else INPUT="$arg"; fi
done
[ -n "$INPUT" ] || INPUT="$(cat)"

# Accept the full JSON or a bare 64-char token.
read -r NPSSO EXPIRES_IN < <(
  INPUT="$INPUT" node -e '
    const raw = process.env.INPUT.trim();
    let npsso = raw, exp = 5184000; // fall back to 60 days
    try { const j = JSON.parse(raw); npsso = j.npsso; exp = j.expires_in ?? exp; } catch {}
    if (!/^[A-Za-z0-9]{64}$/.test(npsso || "")) { console.error("No valid 64-char npsso found"); process.exit(1); }
    console.log(npsso, exp);
  '
)

echo "Checking token with Sony..."
NPSSO="$NPSSO" node --input-type=module -e '
  import * as p from "psn-api";
  const a = await p.exchangeAccessCodeForAuthTokens(await p.exchangeNpssoForAccessCode(process.env.NPSSO));
  console.log("OK, trophy level", (await p.getUserTrophyProfileSummary(a, "me")).trophyLevel);
'

# Expiry date, one day early to stay safe.
EXPIRES_ON="$(node -e "console.log(new Date(Date.now() + ($EXPIRES_IN - 86400) * 1000).toISOString().slice(0, 10))")"

# Replace or append PSN_NPSSO in .env.
touch .env
if grep -q '^PSN_NPSSO=' .env; then
  NPSSO="$NPSSO" node -e '
    const fs = require("fs");
    const t = fs.readFileSync(".env", "utf8").replace(/^PSN_NPSSO=.*$/m, "PSN_NPSSO=" + process.env.NPSSO);
    fs.writeFileSync(".env", t);
  '
else
  printf '\nPSN_NPSSO=%s\n' "$NPSSO" >> .env
fi
echo "Updated .env"

gh variable set PSN_NPSSO_EXPIRES_ON --body "$EXPIRES_ON" && echo "Reminder set for $EXPIRES_ON"

if [ "$PUSH_VERCEL" = 1 ]; then
  for env in production preview; do
    npx vercel env rm PSN_NPSSO "$env" --yes >/dev/null 2>&1 || true
    printf '%s' "$NPSSO" | npx vercel env add PSN_NPSSO "$env" >/dev/null
    echo "Vercel $env updated"
  done
  echo "Redeploy on Vercel to apply."
fi

echo "Restart npm run dev to pick up the new token."
