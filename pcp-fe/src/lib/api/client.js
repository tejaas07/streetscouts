import axios from "axios";
import { env } from "../env";

export const userApi = axios.create({
  baseURL: env.USER_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const paymentApi = axios.create({
  baseURL: env.PAYMENT_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Charging-station registry (station list for owner-scoped views)
export const chargingStationApi = axios.create({
  baseURL: env.CHARGING_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Offer-management service (routes under /api/offers, raw JSON responses)
export const offerApi = axios.create({
  baseURL: env.OFFER_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Charging-session service (routes under /sessions, responses are { success, data })
export const chargingSessionApi = axios.create({
  baseURL: env.CHARGING_SESSION_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Statistics service (routes under /statistics, responses are { success, data })
export const statisticsApi = axios.create({
  baseURL: env.STATISTICS_URL,
  headers: {
    "Content-Type": "application/json",
  },
});
