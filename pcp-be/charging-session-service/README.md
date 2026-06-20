# Charging Session Service

Manages the lifecycle of EV charging sessions for the **Park & Charge Platform**.

- **Port:** `3005`
- **Stack:** Node.js · TypeScript (strict) · Express · Mongoose · MongoDB Atlas (`session_db`)
- **Communication:** REST only (no message queues)

## Domain

`Session` with status `ACTIVE | COMPLETED | CANCELLED`.

| Action | Trigger |
| --- | --- |
| Start a session | `BookingService` calls `POST /sessions/start` after a booking is confirmed |
| End a session | `PUT /sessions/:id/end` |
| Cancel (force-stop) | Owner dashboard calls `PUT /sessions/:id/cancel` |
| Lookup | by `sessionId` or `bookingId` |

## REST API

| Method | Path | Description |
| --- | --- | --- |
| `GET`  | `/health` | Liveness probe |
| `POST` | `/sessions/start` | Start a session `{ bookingId, stationId, userId }` |
| `PUT`  | `/sessions/:id/end` | End an active session |
| `PUT`  | `/sessions/:id/cancel` | Cancel an active session |
| `GET`  | `/sessions/:id` | Get session by id |
| `GET`  | `/sessions/booking/:bookingId` | Get session by bookingId |

Responses follow `{ success: true, data }` / `{ success: false, error, statusCode }`.

## Layers

`Route → Controller → Service → Repository → Mongoose model` (strict, never skipped).
Env is validated with zod in `src/config/env.ts`; logging via pino.

## Local development

```bash
npm install
cp .env.example .env          # set MONGODB_URI (Atlas, db = session_db)
npm run dev                    # tsx watch on src/server.ts
```

## Build & run

```bash
npm run build                  # tsc -> dist/
npm start                      # node dist/server.js
```

## Docker

```bash
docker build -t charging-session-service .
# Usually started via ../docker-compose.yml.
```
