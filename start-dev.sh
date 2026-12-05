#!/usr/bin/env bash
# Chay thu tren macOS / Linux. Yeu cau: Java 17+, Maven, Node.js 20+, PostgreSQL dang chay.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
export JWT_SECRET="${JWT_SECRET:-local-dev-secret-key-for-vnpt-inventory-2026}"

(cd "$ROOT/backend" && mvn spring-boot:run) &
BACK=$!
(cd "$ROOT/frontend" && { [ -d node_modules ] || npm install; } && npm run dev) &
FRONT=$!
(cd "$ROOT/factory" && { [ -d node_modules ] || npm install; } && VITE_INVENTORY_URL=http://localhost:8080 npm run dev) &
FACT=$!
trap 'kill $BACK $FRONT $FACT 2>/dev/null' EXIT
echo "Kho: http://localhost:5173  |  Nha may mo phong: http://localhost:5174  |  API: http://localhost:8080/swagger-ui.html"
wait
