#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

echo ""
echo "  Family Food Tracker - starting up"
echo "------------------------------------"

if ! command -v node &>/dev/null; then
  echo "  Node.js not found. Install from https://nodejs.org then re-run."
  exit 1
fi
echo "  Node $(node -v) found"

if [ ! -d node_modules ]; then
  echo "  Installing dependencies (first run only)..."
  npm install
else
  echo "  Dependencies already installed"
fi

echo ""
echo "  Checking MongoDB..."
if brew services list 2>/dev/null | grep -q "mongodb-community.*started"; then
  echo "  MongoDB is running (Homebrew)"
elif pgrep -x mongod &>/dev/null; then
  echo "  mongod is running"
else
  echo "  MongoDB not detected - trying to start via Homebrew..."
  brew services start mongodb-community 2>/dev/null && echo "  MongoDB started" || {
    echo ""
    echo "  Could not auto-start MongoDB."
    echo "  Install:  brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community"
    echo "  Or use Atlas (free): https://cloud.mongodb.com - update MONGODB_URI in .env"
    echo "  Continuing anyway..."
  }
fi

echo ""
echo "  Launching -> http://localhost:5173"
echo "  Press Ctrl+C to stop."
echo ""
npm run dev
