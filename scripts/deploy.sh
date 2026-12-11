#!/bin/bash
# בונה את האפליקציה ודוחף את התוצר לענף gh-pages, שממנו GitHub Pages מגיש את האתר.
# הרצה: npm run deploy
set -euo pipefail

cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PATH"

if [ -n "$(git status --porcelain)" ]; then
  echo "יש שינויים שלא נשמרו ב-commit. עשה commit לפני פריסה." >&2
  exit 1
fi

remote="$(git remote get-url origin)"
commit="$(git rev-parse --short HEAD)"

npm test
npm run build

# ריפו זמני בתוך dist, כדי שהענף gh-pages יכיל רק את התוצר
cd dist
rm -rf .git
git init -q -b gh-pages
git config user.name "$(git -C .. config user.name)"
git config user.email "$(git -C .. config user.email)"
git add -A
git commit -q -m "פריסה של $commit"
git push -q --force "$remote" gh-pages
rm -rf .git

echo "נפרס: $commit"
