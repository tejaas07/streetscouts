// REST client for booking-service. A successful payment confirms its booking,
// which in turn confirms the offer and starts the charging session. This is
// best-effort: a booking that cannot be reached is logged, not fatal — the
// payment itself already succeeded.
//
// The location is resolved through Consul (service discovery) and calls are
// guarded by an Opossum circuit breaker. Both public methods degrade to a
// falsy value on failure, so an unhealthy booking service never fails a payment.

import { discover } from "../config/consul.js";
import { createBreaker } from "../lib/breaker.js";

// booking-service exposes its API under /api; discovery returns host:port, so we
// strip any /api the fallback carries and re-append it uniformly.
const resolveBookingApi = async () => {
  const fallback = (
    process.env.BOOKING_SERVICE_URL || "http://booking-service:3005"
  ).replace(/\/api\/?$/, "");
  const base = await discover("booking-service", fallback);
  return `${base}/api`;
};

const confirmBookingHttp = async (bookingId) => {
  const res = await fetch(
    `${await resolveBookingApi()}/bookings/${bookingId}/confirm`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
    },
  );
  if (!res.ok) {
    throw new Error(
      `booking confirm returned ${res.status} for booking ${bookingId}`,
    );
  }
  return true;
};

const getBookingStatusHttp = async (bookingId) => {
  const res = await fetch(`${await resolveBookingApi()}/bookings/${bookingId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
};

const confirmBreaker = createBreaker(confirmBookingHttp, {
  name: "booking-service:confirm",
  fallback: () => false,
});

const statusBreaker = createBreaker(getBookingStatusHttp, {
  name: "booking-service:status",
  fallback: () => false,
});

export const confirmBooking = (bookingId) => confirmBreaker.fire(bookingId);

export const getBookingStatus = (bookingId) => statusBreaker.fire(bookingId);

export default { confirmBooking, getBookingStatus };
