# Statistics Service

Computes station-level usage and revenue statistics for the **Park & Charge Platform**.

- **Port:** `3006`
- **Stack:** Node.js · TypeScript (strict) · Express · axios
- **Communication:** REST only — fetches raw bookings from the BookingService and aggregates on the fly. **Stateless** (no database).

## How it works

```
Owner dashboard / API Gateway
        │  GET /statistics/station/:id/...
        ▼
  StatisticsService  ──REST──▶  BookingService  (GET /bookings?stationId=X&from=&to=)
        │
        ▼  aggregates totals in memory
   { totalBookings, totalRevenue, ... }
```

## REST API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Liveness probe |
| `GET` | `/statistics/station/:stationId` | Booking count + total revenue |
| `GET` | `/statistics/station/:stationId/revenue?from=&to=` | Revenue over a period |
| `GET` | `/statistics/station/:stationId/history` | Raw booking list |

Responses follow `{ success: true, data }` / `{ success: false, error, statusCode }`.

## Local development

```bash
npm install
cp .env.example .env          # set BOOKING_SERVICE_URL (booking-service:3004)
npm run dev                    # tsx watch on src/server.ts
```

## Build & run

```bash
npm run build                  # tsc -> dist/
npm start                      # node dist/server.js
```
