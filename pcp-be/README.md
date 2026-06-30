# Park & Charge Platform – User Service

The **User Service** is a core microservice of the **Park & Charge Platform**. It is responsible for user registration, authentication, profile management, and user-related operations. The service exposes REST APIs consumed by the frontend and other backend microservices.

---

# Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Docker
- Docker Compose

---

# Prerequisites

Before running the project, ensure the following software is installed:

- Node.js (v20 or later recommended)
- npm
- Docker Desktop
- Git

---

# Installation

Clone the repository:

```bash
git clone <repository-url>
cd user-service
```

Install dependencies:

```bash
npm install
```

---

# Environment Variables

Create a file named:

```text
.env.local
```

inside the project root.

Example:

```env
PORT=3001

MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/user-service

JWT_SECRET=your_super_secret_jwt_secret
```

> **Note:** Never commit `.env.local` to version control.

---

# Running the Service

## Development

```bash
npm run dev
```

## Production

```bash
npm start
```

The service will be available at:

```
http://localhost:3001
```

---

# Running with Docker

Build the Docker image:

```bash
docker compose build
```

Start the container:

```bash
docker compose up
```

Run in detached mode:

```bash
docker compose up -d
```

Stop the container:

```bash
docker compose down
```

---

# Available Scripts

| Command       | Description                                    |
| ------------- | ---------------------------------------------- |
| `npm run dev` | Starts the development server with auto reload |
| `npm start`   | Starts the production server                   |

---

# Microservice Architecture

The Park & Charge Platform consists of the following microservices:

| Service                             | Responsibility                  | Port     |
| ----------------------------------- | ------------------------------- | -------- |
| User Service                        | Authentication, user management | **3001** |
| Charging Station Management Service | Charging station management     | **3002** |
| Availability & Offer Service        | Availability and pricing        | **3003** |
| Search & Map Service                | Search nearby charging stations | **3004** |
| Booking Service                     | Booking creation and management | **3005** |
| Payment Service                     | Payment processing              | **3006** |
| Charging Session Service            | Charging session lifecycle      | **3007** |
| Statistics Service                  | Analytics and reporting         | **3008** |

---

# Local Service URLs

| Service                             | URL                   |
| ----------------------------------- | --------------------- |
| User Service                        | http://localhost:3001 |
| Charging Station Management Service | http://localhost:3002 |
| Availability & Offer Service        | http://localhost:3003 |
| Search & Map Service                | http://localhost:3004 |
| Booking Service                     | http://localhost:3005 |
| Payment Service                     | http://localhost:3006 |
| Charging Session Service            | http://localhost:3007 |
| Statistics Service                  | http://localhost:3008 |

---

# Project Structure

```text
.
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── Dockerfile
├── docker-compose.yml
├── package.json
├── package-lock.json
├── .env.local
└── README.md
```

---

# API Base URL

```
http://localhost:3001/api
```

Example:

```
POST /api/auth/login
POST /api/auth/register
GET  /api/users/profile
```

---

# Frontend Configuration

The frontend communicates with backend services using environment variables.

Create a file named:

```text
.env.local
```

inside the frontend project.

Add the following variables:

```env
NEXT_PUBLIC_USER_SERVICE_URL=http://localhost:3001/api
NEXT_PUBLIC_CHARGING_STATION_SERVICE_URL=http://localhost:3002/api
NEXT_PUBLIC_AVAILABILITY_SERVICE_URL=http://localhost:3003/api
NEXT_PUBLIC_SEARCH_SERVICE_URL=http://localhost:3004/api
NEXT_PUBLIC_BOOKING_SERVICE_URL=http://localhost:3005/api
NEXT_PUBLIC_PAYMENT_SERVICE_URL=http://localhost:3006/api
NEXT_PUBLIC_CHARGING_SESSION_SERVICE_URL=http://localhost:3007/api
NEXT_PUBLIC_STATISTICS_SERVICE_URL=http://localhost:3008/api
```

---

# Docker Commands

Build image:

```bash
docker compose build
```

Start services:

```bash
docker compose up
```

Run in background:

```bash
docker compose up -d
```

View logs:

```bash
docker compose logs -f
```

Stop containers:

```bash
docker compose down
```

Rebuild after changes:

```bash
docker compose up --build
```

---

# License

Developed as part of the **Park & Charge Platform** microservices project.
