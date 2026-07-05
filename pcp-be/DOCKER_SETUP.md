# Docker Compose Setup: Local Development vs Production

## Quick Start

### Local Development (with local MongoDB)
```bash
# First time: build and start with local mongo
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build

# Subsequent runs
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d

# Stop services
docker compose -f docker-compose.yml -f docker-compose.local.yml down
```

### Production (MongoDB Atlas)
```bash
# Update .env with MongoDB Atlas credentials first
# Then start services
docker compose up -d --build
```

## How it Works

**Files:**
- `docker-compose.yml` — Base production configuration (no mongo service)
- `docker-compose.local.yml` — Local development override (adds mongo service)
- `.env` — One connection string per database. `SESSION_MONGODB_URI` (shared by
  user-, payment- and charging-session-service), `BOOKING_MONGODB_URI`,
  `STATION_MONGODB_URI`, `OFFER_MONGODB_URI`. See `.env.example`.

**Local Development Flow:**
```
docker compose -f docker-compose.yml -f docker-compose.local.yml up
        ↓
Docker merges both compose files
        ↓
Services + mongo container start
        ↓
.env values: *_MONGODB_URI=mongodb://mongo:27017/<db>
        ↓
Services connect to local mongo
```

**Production Flow:**
```
docker compose up
        ↓
Only docker-compose.yml loaded (no mongo service)
        ↓
Services start
        ↓
.env values: *_MONGODB_URI=mongodb+srv://user:password@.../<db>
        ↓
Services connect to MongoDB Atlas
```

## Configuration

### For Local Testing
1. No changes needed — `.env` already points to local mongo
2. Run: `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d`

### For Production (MongoDB Atlas)
1. Update `.env` (one line per database):
   ```env
   SESSION_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/session_db?retryWrites=true&w=majority
   BOOKING_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/booking_db?retryWrites=true&w=majority
   STATION_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/charging_station_db?retryWrites=true&w=majority
   OFFER_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/offer_db?retryWrites=true&w=majority
   ```
2. Run: `docker compose up -d`

## Health Check

```bash
# Check if booking-service is running
curl http://localhost:3005/

# Check all services
docker compose ps
```

## Troubleshooting

**Services can't connect to mongo:**
- Verify mongo is running: `docker compose ps mongo`
- Check services are on same network: `docker network ls`
- Verify .env MongoDB URI is correct

**Want to reset local database:**
```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml down -v
# -v removes volumes, deleting all data
```

**View logs:**
```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml logs -f booking-service
```
