#!/usr/bin/env bash
# Seed all Park & Charge services in dependency order.
# Run from the pcp-be/ directory:
#   chmod +x seed-all.sh
#   ./seed-all.sh
#
# Demo accounts created:
#   STATION_OWNER  owner@parkandcharge.test  /  Password123!
#   DRIVER         driver@parkandcharge.test /  Password123!

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

run_seed() {
  local svc="$1"
  local dir="$ROOT/$svc"
  echo ""
  echo "──────────────────────────────────────────"
  echo "  Seeding: $svc"
  echo "──────────────────────────────────────────"
  (cd "$dir" && npm run seed)
}

# 1. Users — must come first so ownerId / userId exist before stations/bookings
run_seed "user-service"

# 2. Charging stations — must exist before offers reference them
run_seed "charging-station-service"

# 3. Offers — must exist before bookings reference them
run_seed "offer-management-service"

# 4. Bookings (historical data for statistics)
run_seed "booking-service"

echo ""
echo "══════════════════════════════════════════"
echo "  All services seeded successfully!"
echo ""
echo "  Login credentials:"
echo "    STATION_OWNER  owner@parkandcharge.test  / Password123!"
echo "    DRIVER         driver@parkandcharge.test / Password123!"
echo ""
echo "  3 stations seeded near Berlin (lat 52.52, lng 13.405):"
echo "    651000000000000000000001 — Berlin Mitte FastCharge (CCS)"
echo "    651000000000000000000002 — Alexanderplatz Charger  (Type_2)"
echo "    651000000000000000000003 — Tempelhof EV Point      (CHAdeMO, MAINTENANCE)"
echo ""
echo "  6 AVAILABLE offers seeded (2 per station, 2-7 days in the future)"
echo "  5 historical CONFIRMED bookings seeded for statistics"
echo "══════════════════════════════════════════"
