# Park & Charge Platform - Frontend

A modern **Next.js** frontend for the **Park & Charge Platform**, providing users with an intuitive interface to register, manage charging stations, make bookings, and process payments.

---

## Tech Stack

- **Next.js**
- **React**
- **JavaScript (ES6+)**
- **SCSS**
- **Axios**
- **React Hook Form**
- **React Query / TanStack Query**

---

## Prerequisites

Before running the application, make sure you have installed:

- Node.js (v18 or later recommended)
- npm

---

## Installation

Clone the repository:

```bash
git clone <repository-url>
cd <project-folder>
```

Install dependencies:

```bash
npm install
```

---

## Environment Variables

Create a file named:

```text
.env.local
```

in the project root and add the following variables:

```env
NEXT_PUBLIC_USER_SERVICE_URL=http://localhost:3001/api
NEXT_PUBLIC_PAYMENT_SERVICE_URL=http://localhost:3002/api
```

These environment variables define the API endpoints used by the frontend to communicate with the backend microservices.

---

## Running the Project

Start the development server:

```bash
npm run dev
```

The application will be available at:

```
http://localhost:3000
```

---

## Available Scripts

| Command         | Description                           |
| --------------- | ------------------------------------- |
| `npm run dev`   | Starts the development server         |
| `npm run build` | Creates an optimized production build |
| `npm run start` | Starts the production server          |
| `npm run lint`  | Runs ESLint                           |

---

## Project Structure

```text
.
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── styles/
│   └── utils/
├── .env.local
├── package.json
└── README.md
```

---

## Backend Services

The frontend communicates with the following microservices:

| Service         | Default URL               |
| --------------- | ------------------------- |
| User Service    | http://localhost:3001/api |
| Payment Service | http://localhost:3002/api |

Ensure both services are running before starting the frontend.

---

## Building for Production

Generate a production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

---

## License

This project was developed as part of the **Park & Charge Platform** coursework.
