#!/bin/bash
# Lance la base (PostgreSQL + Redis via Docker), puis le backend et le frontend ensemble.
set -e
cd "$(dirname "$0")/.."

if command -v docker &> /dev/null; then
    docker compose --env-file ./backend/.env -f ./.dev/docker-compose.dev.yml up -d
else
    echo "Docker introuvable : lance PostgreSQL et Redis toi-meme."
fi

npx concurrently -n backend,frontend -c blue,green "npm run dev:backend" "npm run dev:frontend"
