import axios from "axios";
import { env } from "./env.js";

export const bookingClient = axios.create({
  baseURL: env.BOOKING_SERVICE_URL,
  timeout: 5000,
  headers: { "Content-Type": "application/json" },
});
