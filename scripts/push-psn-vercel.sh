#!/usr/bin/env bash
# Replace PSN_NPSSO on Vercel (Production + Preview) and optionally redeploy.
#
# Usage:
#   scripts/push-psn-vercel.sh <npsso>        # token as argument
#   pbpaste | scripts/push-psn-vercel.sh      # token (or the ssocookie JSON) from stdin
#   scripts/push-psn-vercel.sh                # no input: reads PSN_NPSSO from .env
# Add --deploy to run a production deploy afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."

DEPLOY=0
INPUT=""
for arg in "$@"; do
  if [ "$arg" = "--deploy" ]; then DEPLOY=1; else INPUT="$arg"; fi
done
if [ -z "$INPUT" ] && [ ! -t 0 ]; then INPUT="$(cat)"; fi
if [ -z "$INPUT" ] && [ -f .env ]; then INPUT="$(grep '^PSN_NPSSO=' .env | cut -d= -f2-)"; fi

# Accept the full JSON or a bare 64-char token.
NPSSO="$(INPUT="$INPUT" node -e '
  const raw = (process.env.INPUT || "").trim();
  let t = raw;
  try { t = JSON.parse(raw).npsso; } catch {}
  if (!/^[A-Za-z0-9]{64}$/.test(t || "")) { console.error("No valid 64-char npsso found"); process.exit(1); }
  console.log(t);
')"

if command -v vercel >/dev/null 2>&1; then VC=(vercel); else VC=(npx vercel); fi

for env in production preview; do
  # --yes skips the preview "Git branch?" prompt (applies to all branches); --force overwrites.
  printf '%s' "$NPSSO" | "${VC[@]}" env add PSN_NPSSO --environment "$env" --force --yes >/dev/null
  echo "Vercel $env updated"
done

if [ "$DEPLOY" = 1 ]; then
  "${VC[@]}" --prod
else
  echo "Redeploy to apply: ${VC[*]} --prod (or rerun with --deploy)"
fi
