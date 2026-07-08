import axios from "axios";
import { discover } from "./consul.js";
import { createBreaker } from "../lib/breaker.js";
import { env } from "./env.js";

// HTTP client for booking-service. The location is resolved through Consul
// (service discovery) and every call is guarded by an Opossum circuit breaker,
// so a struggling booking service trips the breaker and statistics requests
// fail fast instead of hanging.

const http = axios.create({
  timeout: 5000,
  headers: { "Content-Type": "application/json" },
});

// booking-service exposes its API under /api; discovery returns host:port, so we
// strip any /api the fallback carries and re-append it uniformly.
const resolveBookingBase = () => {
  const fallback = (
    env.BOOKING_SERVICE_URL || "http://booking-service:3005/api"
  ).replace(/\/api\/?$/, "");
  return discover("booking-service", fallback);
};

const getHttp = async (path, config = {}) => {
  const base = await resolveBookingBase();
  return http.get(`${base}/api${path}`, config);
};

// No fallback: a failure (including an open breaker) rejects so the repository's
// existing error mapping can surface it, matching prior behavior.
const getBreaker = createBreaker(getHttp, { name: "booking-service:get" });

export const bookingClient = {
  get: (path, config) => getBreaker.fire(path, config),
};
