# Park & Charge Platform (StreetScout)

For detailed setup and startup instructions, see the [Running Guide](https://github.com/tejaas07/streetscouts/wiki/05-Running-Guide) in the project wiki.

Detailed documentation for this project is available in the [Wiki](https://github.com/tejaas07/streetscouts/wiki).

A microservice-based platform for discovering, booking, and paying for electric-vehicle
charging sessions. Station owners publish availability offers; drivers search nearby
stations, book a slot, pay, and start a charging session — while owners track usage
statistics.

Built for the **Design and Modeling of Complex Software Architectures (DMSA)** lab at
FH Dortmund. Each [bounded context](docs/scenario.md) is implemented as an independent
microservice, and the services are integrated using **service discovery**, **centralized
configuration**, and **circuit breakers**.

---

## Table of Contents

- [Team & Ownership](#team--ownership)
- [Architecture](#architecture)
- [Services & Ports](#services--ports)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Setup & Run](#setup--run)
- [Access URLs & Demo Accounts](#access-urls--demo-accounts)
- [Integration Patterns & How to Verify Them](#integration-patterns--how-to-verify-them)
- [Inter-Service Communication](#inter-service-communication)
- [Local Development (per service)](#local-development-per-service)
- [Dev Docs](#dev-docs)

---

## Team & Ownership

Following the assignment's "1 bounded context ⇆ 1 microservice" principle, each team
member owns specific service(s):

| Developer | Microservice(s) | GitHub |
| --- | --- | --- |
| **Harsh Agarwal** | charging-session-service, statistics-service | [@harsh-100](https://github.com/harsh-100) |
| **Akanksha Vijayvergiya** | booking-service (+ frontend search & map) | [@akanksv](https://github.com/akanksv) |
| **Tejas Kadam** | user-service, payment-service | [@tejaas07](https://github.com/tejaas07) |
| **Priya Das** | charging-station-service, offer-management-service | [@priyadas06](https://github.com/priyadas06) |

> Work attribution is traceable through Git commit authorship. Shared integration
> infrastructure (`config-service`, Consul, `docker-compose.yml`) was coordinated by the team.

---

## Architecture

The system is split into a **Next.js frontend** (`pcp-fe`) and **seven business
microservices** (`pcp-be`), plus **two integration infrastructure services**.

```
                       ┌──────────────────────────┐
                       │   Frontend (Next.js)      │  :3000
                       └────────────┬─────────────┘
                                    │ REST
        ┌───────────────────────────┼─────────────────────────────┐
        ▼            ▼               ▼              ▼               ▼
  user-service  payment-service  booking-service  charging-     statistics-
    :3001          :3002            :3005         station:5002    service:3006
                      │               │  ▲            ▲               │
                      │ confirm       │  │ sync       │ validate      │ read
                      └──────────────►│  │            │               │
                                      ▼  │            │               ▼
                              charging-session   offer-management  booking-service
                                  :3007              :5003

  ── Integration infrastructure ────────────────────────────────────────────
     Consul (service discovery)      :8500      ← every service registers here
     config-service (central config) :8888      ← every service loads config here
```

### Integration patterns (Assignment Task 2)

| Pattern | Technology | What it does |
| --- | --- | --- |
| **Service Discovery** | [Consul](https://www.consul.io/) | Services register on boot with a `/health` check and resolve each other **by name** instead of hardcoded URLs. |
| **Centralized Configuration** | `config-service` (custom, Spring-Cloud-Config equivalent) | Serves per-service non-secret config over REST; each service loads it at boot and falls back to local env. |
| **Circuit Breaker** | [Opossum](https://nodeshift.dev/opossum/) | Every outbound inter-service call is wrapped so a failing dependency trips the breaker and fails fast (or falls back) instead of hanging. |

> These map to the Eureka / Spring Cloud Config / Resilience4j patterns from the lecture,
> implemented with the Node.js ecosystem equivalents.

**Graceful degradation:** if Consul or the config-service is unavailable, every service
still boots using local `.env` values and hardcoded URL fallbacks — nothing hard-fails.

---

## Services & Ports

| Service | Port | Database | Owner | Responsibility |
| --- | --- | --- | --- | --- |
| **user-service** | 3001 | `session_db` | Tejas | Registration, login (JWT), profiles, roles |
| **payment-service** | 3002 | `session_db` | Tejas | Payments; confirms bookings on success |
| **booking-service** | 3005 | `booking_db` | Akanksha | Station search, slot booking, lifecycle |
| **statistics-service** | 3006 | — (calls booking) | Harsh | Station usage & revenue statistics |
| **charging-session-service** | 3007 | `session_db` | Harsh | Charging sessions (start/stop/duration) |
| **charging-station-service** | 5002 | `charging_station_db` | Priya | Station CRUD, connector/operational status |
| **offer-management-service** | 5003 | `offer_db` | Priya | Availability offers (reserve/confirm/release) |
| `config-service` | 8888 | — | shared | Centralized configuration server |
| `consul` | 8500 | — | shared | Service discovery registry + UI |
| **frontend (pcp-fe)** | 3000 | — | Akanksha | Next.js UI |

> Databases live on **MongoDB Atlas** (one cluster, a database per service group).
> `user`, `payment` and `charging-session` intentionally share `session_db`.

---

## Tech Stack

**Backend** — Node.js 20+, Express 5, Mongoose / MongoDB Atlas, Opossum (circuit breaker),
Consul (discovery), Zod (env validation), Pino/Winston (logging), Docker & Docker Compose.

**Frontend** — Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, SWR, React Hook Form, Zod, Axios.

**Communication** — synchronous REST over HTTP (JSON).

---

## Repository Structure

```
streetscouts/
├── pcp-be/                          # Backend (microservices)
│   ├── config-service/              # Centralized configuration server (:8888)
│   │   └── config-repo/             # Per-service config (application.json + <service>.json)
│   ├── user-service/                # :3001
│   ├── payment-service/             # :3002
│   ├── booking-service/             # :3005
│   ├── statistics-service/          # :3006
│   ├── charging-session-service/    # :3007
│   ├── charging-station-service/    # :5002
│   ├── offer-management-service/    # :5003
│   ├── docker-compose.yml           # Production stack (Atlas) + Consul + config-service
│   ├── docker-compose.local.yml     # Override: adds a throwaway local MongoDB
│   ├── seed-all.sh                  # Seeds demo data across all services
│   ├── .env.example                 # Environment template
│   └── DOCKER_SETUP.md              # Docker details (local vs production)
├── pcp-fe/                          # Frontend (Next.js) — :3000
├── docs/                            # Scenario & design docs
└── README.md                        # You are here
```

Each backend service follows the same layout:
`src/server.js` (bootstrap) · `src/app.js` (Express app + `/health`) · `src/routes` ·
`src/controllers` · `src/config/{consul,loadConfig}.js` (discovery + central config) ·
`src/lib/breaker.js` (circuit breaker) · `src/clients/*` (typed REST clients to other services).

---

## Prerequisites

- **Docker Desktop** (with Docker Compose) — the recommended way to run everything
- **Node.js v20+** and **npm** — for the frontend and for running/seeding services locally
- **Git**
- A **MongoDB Atlas** connection (or use the local-Mongo override, see below)

---

## Setup & Run

### 1. Clone

```bash
git clone <repository-url>
cd streetscouts
```

### 2. Configure backend environment

```bash
cd pcp-be
cp .env.example .env
# Edit .env and set the four MongoDB Atlas connection strings:
#   SESSION_MONGODB_URI, BOOKING_MONGODB_URI, STATION_MONGODB_URI, OFFER_MONGODB_URI
```

> **Fully offline?** Skip Atlas and use the local Mongo override in step 3 with the
> `mongodb://mongo:27017/...` values shown in `.env.example`.

### 3. Start the backend (Docker — recommended)

```bash
# Production (MongoDB Atlas):
docker compose up --build -d

# OR fully local, with a throwaway MongoDB container:
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build -d

# Watch a service boot (you should see: config loaded ✅, Mongo connected ✅, registered with Consul ✅)
docker compose logs -f booking-service

# Check everything is running
docker compose ps
```

### 4. Seed demo data (one time)

```bash
cd pcp-be
chmod +x seed-all.sh
./seed-all.sh
```

Seeds demo users, ~3 Berlin stations, availability offers, and historical bookings for statistics.

### 5. Start the frontend

```bash
cd pcp-fe
cp .env.example .env.local     # service URLs (defaults point at localhost:<port>)
npm install
npm run dev                     # http://localhost:3000
```

---

## Access URLs & Demo Accounts

| What | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Consul UI (service registry) | http://localhost:8500 |
| Config server | http://localhost:8888/config/booking-service |

**Demo logins** (created by `seed-all.sh`):

| Role | Email | Password |
| --- | --- | --- |
| Station Owner | `owner@parkandcharge.test` | `Password123!` |
| Driver | `driver@parkandcharge.test` | `Password123!` |

**End-to-end flow to try:** log in as the **driver** → search stations (`/dashboard/booking`)
→ book a slot → pay → view the started session (`/dashboard/sessions`). Log in as the
**owner** to see station statistics (`/dashboard/statistics`).

---

## Integration Patterns & How to Verify Them

**1. Service Discovery (Consul)** — open **http://localhost:8500** (all services green), or:

```bash
curl -s http://localhost:8500/v1/catalog/services
curl -s http://localhost:8500/v1/health/state/critical   # unhealthy services (should be empty)
```

**2. Centralized Configuration** — query the config server directly:

```bash
curl -s http://localhost:8888/config/booking-service
# → {"service":"booking-service","config":{"LOG_LEVEL":"info","BREAKER_TIMEOUT_MS":4000,...}}
```

**3. Circuit Breaker (Opossum)** — stop a dependency and watch it fail fast, then recover:

```bash
docker compose stop offer-management-service
# trigger booking → offer calls (e.g. use the search page); observe the logs:
docker compose logs -f booking-service
#   [breaker:offer-service] OPEN — failing fast          (requests now return in ~0.02s instead of hanging)
docker compose start offer-management-service
#   [breaker:offer-service] HALF-OPEN → CLOSED — recovered
```

---

## Inter-Service Communication

All calls are synchronous REST, resolved through Consul discovery and guarded by circuit breakers:

| Caller | → Callee | Purpose |
| --- | --- | --- |
| booking-service | offer-management-service | reserve / confirm / release an availability offer |
| booking-service | charging-session-service | start a charging session on confirmation |
| payment-service | booking-service | confirm a booking after successful payment |
| charging-station-service | booking-service | sync station data into the search projection |
| offer-management-service | charging-station-service | validate a station exists before creating an offer |
| statistics-service | booking-service | read bookings to compute station statistics |

---

## Local Development (per service)

To run a single service outside Docker:

```bash
cd pcp-be/<service-name>
npm install
npm run dev        # nodemon; reads local .env
npm run seed       # (where available) seed just this service
```

Discovery and central config **degrade gracefully** when Consul / config-service aren't
running, so an individual service still starts against its local `.env`. For the full
discovery + breaker experience, run the whole stack via Docker.

See [`pcp-be/DOCKER_SETUP.md`](pcp-be/DOCKER_SETUP.md) for local-vs-production Docker details.

---

## Dev Docs

- **Miro board:** https://miro.com/app/board/uXjVHYS8MSo=/
- **Google Sheet:** https://docs.google.com/spreadsheets/d/1tk1dyynbBJXhY4uZZOrudw03rILcjWNg8caNv26qvLo/edit?gid=1479717062#gid=1479717062
- **Scenario & design:** [`docs/`](docs/)
