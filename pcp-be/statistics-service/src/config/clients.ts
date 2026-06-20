import axios, { AxiosInstance } from "axios";
import { env } from "./env.js";

export const bookingClient: AxiosInstance = axios.create({
  baseURL: env.BOOKING_SERVICE_URL,
  timeout: 5000,
  headers: { "Content-Type": "application/json" },
});
