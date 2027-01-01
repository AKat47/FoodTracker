#!/bin/bash

PROJECT="$HOME/Desktop/family-food-tracker"
TOKEN_FILE="$HOME/Desktop/github-token.txt"

clear
echo "================================================"
echo "  Push Family Food Tracker to GitHub"
echo "================================================"
echo ""

# ── Check for token file ─────────────────────────────
if [ ! -f "$TOKEN_FILE" ]; then
  echo "❌ Token file not found at ~/Desktop/github-token.txt"
  echo ""
  echo "Please:"
  echo "  1. Go to: https://github.com/settings/tokens/new"
  echo "  2. Note: family-food-tracker"
  echo "  3. Expiration: 90 days"
  echo "  4. Tick the 'repo' checkbox"
  echo "  5. Click Generate token, copy it"
  echo "  6. Open TextEdit → New Document"
  echo "     Format menu → Make Plain Text"
  echo "     Paste the token (just the token, nothing else)"
  echo "     Save as: github-token.txt on your Desktop"
  echo "  7. Run this script again"
  echo ""
  read -p "Press Enter to exit..."
  exit 1
fi

TOKEN=$(cat "$TOKEN_FILE" | tr -d '[:space:]')

if [ -z "$TOKEN" ]; then
  echo "❌ Token file is empty. Check ~/Desktop/github-token.txt"
  read -p "Press Enter to exit..."
  exit 1
fi

echo "✓ Token loaded"

# ── Get GitHub username ──────────────────────────────
echo "Verifying token with GitHub..."
RESPONSE=$(curl -s -H "Authorization: token $TOKEN" https://api.github.com/user)
USERNAME=$(echo "$RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('login',''))" 2>/dev/null)

if [ -z "$USERNAME" ]; then
  echo "❌ Token invalid or GitHub unreachable."
  echo "   Check your token and internet connection."
  read -p "Press Enter to exit..."
  exit 1
fi

echo "✓ Authenticated as: $USERNAME"
echo ""

# ── Go to project ────────────────────────────────────
cd "$PROJECT"

REPO_NAME="family-food-tracker"
REMOTE_URL="https://$USERNAME:$TOKEN@github.com/$USERNAME/$REPO_NAME.git"

# ── Make sure we have a clean commit ─────────────────
git add -A 2>/dev/null || true
git diff --cached --quiet 2>/dev/null || \
  git commit -m "feat: initial commit — Playful Cards redesign" 2>/dev/null || true

# ── Create GitHub repo via API ───────────────────────
echo "Creating GitHub repo..."
CREATE=$(curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: token $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$REPO_NAME\",\"private\":true,\"description\":\"Family food spending tracker — Playful Cards redesign\"}" \
  https://api.github.com/user/repos)

if [ "$CREATE" = "201" ]; then
  echo "✓ Repo created: github.com/$USERNAME/$REPO_NAME"
elif [ "$CREATE" = "422" ]; then
  echo "  Repo already exists — pushing to it"
else
  echo "  API returned $CREATE — will try push anyway"
fi

# ── Set remote and push ──────────────────────────────
git remote remove origin 2>/dev/null || true
git remote add origin "$REMOTE_URL"

echo ""
echo "Pushing to GitHub..."
git push -u origin main --force

# Don't leave the token saved in .git/config: swap the remote back to a
# token-free URL now that the push is done.
git remote set-url origin "https://github.com/$USERNAME/$REPO_NAME.git"

echo ""
echo "================================================"
echo "  ✅ Done!"
echo "  Your repo: https://github.com/$USERNAME/$REPO_NAME"
echo "================================================"
echo ""

# Clean up token file for security
echo "Deleting token file for security..."
rm -f "$TOKEN_FILE"
echo "✓ Token file deleted"
echo ""
read -p "Press Enter to open your repo in the browser..."
open "https://github.com/$USERNAME/$REPO_NAME"
