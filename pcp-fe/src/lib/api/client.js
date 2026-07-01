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
