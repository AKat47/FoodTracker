#!/bin/bash
set -e

PROJECT="$HOME/Desktop/family-food-tracker"
REPO_NAME="family-food-tracker"

echo "================================================"
echo "  Git Setup for Family Food Tracker"
echo "================================================"
echo ""

cd "$PROJECT"

# ── .gitignore ──────────────────────────────────────
if [ ! -f .gitignore ]; then
  cat > .gitignore << 'GITIGNORE'
node_modules/
.env
.env.local
.DS_Store
dist/
.vite/
*.log
GITIGNORE
  echo "✓ Created .gitignore"
else
  # Make sure node_modules and .env are ignored
  grep -q "node_modules" .gitignore || echo "node_modules/" >> .gitignore
  grep -q "^\.env$" .gitignore || echo ".env" >> .gitignore
  echo "✓ .gitignore already exists (updated)"
fi

# ── Git init ─────────────────────────────────────────
if [ ! -d .git ]; then
  git init -b main
  echo "✓ Git repo initialised (branch: main)"
else
  echo "✓ Git repo already initialised"
fi

# ── Initial commit ───────────────────────────────────
git add -A
git diff --cached --quiet && echo "Nothing new to commit." || {
  git commit -m "feat: initial commit — Playful Cards redesign"
  echo "✓ Committed"
}

# ── GitHub CLI ───────────────────────────────────────
echo ""
echo "Checking for GitHub CLI (gh)..."
if ! command -v gh &>/dev/null; then
  echo "Installing gh via Homebrew..."
  brew install gh
fi
echo "✓ gh is available"

# ── Auth ─────────────────────────────────────────────
echo ""
if ! gh auth status &>/dev/null; then
  echo "You need to log in to GitHub."
  echo "A browser window will open — follow the prompts."
  echo ""
  gh auth login --web --git-protocol https
else
  echo "✓ Already authenticated with GitHub"
fi

# ── Create remote repo & push ─────────────────────────
echo ""
echo "Creating GitHub repo '$REPO_NAME'..."
if gh repo view "$REPO_NAME" &>/dev/null 2>&1; then
  echo "  Repo already exists on GitHub — skipping create"
  git remote remove origin 2>/dev/null || true
  REMOTE=$(gh repo view "$REPO_NAME" --json sshUrl -q .sshUrl 2>/dev/null || gh repo view "$REPO_NAME" --json url -q .url)
  git remote add origin "$REMOTE"
else
  gh repo create "$REPO_NAME" \
    --private \
    --description "Family food spending tracker — Playful Cards redesign" \
    --source=. \
    --remote=origin \
    --push
  echo ""
  echo "================================================"
  echo "  ✅ Done!  Your repo is live on GitHub."
  gh repo view "$REPO_NAME" --web
  exit 0
fi

git push -u origin main
echo ""
echo "================================================"
echo "  ✅ Done!  Pushed to GitHub."
gh repo view "$REPO_NAME" --web
