#!/usr/bin/env bash
# Chay thu tren macOS / Linux. Yeu cau: Java 17+, Maven, Node.js 20+, PostgreSQL dang chay.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
export JWT_SECRET="${JWT_SECRET:-local-dev-secret-key-for-vnpt-inventory-2026}"

(cd "$ROOT/backend" && mvn spring-boot:run) &
BACK=$!
(cd "$ROOT/frontend" && { [ -d node_modules ] || npm install; } && npm run dev) &
FRONT=$!
trap 'kill $BACK $FRONT 2>/dev/null' EXIT
echo "Giao dien: http://localhost:5173  |  API: http://localhost:8080/swagger-ui.html"
wait
