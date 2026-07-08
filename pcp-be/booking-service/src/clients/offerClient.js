// REST client for offer-management-service. Offer Management is the source of
// truth for availability time windows, price, and reservation state. Booking
// drives the offer lifecycle: reserve (hold while payment is pending) ->
// confirm (BOOKED) on success, or release (back to AVAILABLE) on cancellation.
//
// The service location is resolved through Consul (service discovery), and every
// outbound call is guarded by an Opossum circuit breaker: the protected action
// throws only on infrastructure failure (network/timeout/5xx) so a struggling
// offer service trips the breaker, while business responses (4xx) pass through
// and are interpreted by each method.

import { discover } from "../config/consul.js";
import { createBreaker } from "../lib/breaker.js";

const REQUEST_TIMEOUT_MS = Number(process.env.OFFER_REQUEST_TIMEOUT_MS) || 3000;

export class OfferUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = "OfferUnavailableError";
  }
}

export class OfferValidationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "OfferValidationError";
    this.status = status;
  }
}

const resolveOfferUrl = () =>
  discover(
    "offer-management-service",
    process.env.OFFER_SERVICE_URL || "http://offer-management-service:5003",
  );

// Protected action: performs the HTTP call and throws ONLY on infrastructure
// failure (network error, timeout, HTTP 5xx). 4xx responses are returned so the
// caller can handle them as business logic without tripping the breaker.
const offerHttp = async ({ path, method = "GET", body }) => {
  const target = `${await resolveOfferUrl()}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(target, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (res.status >= 500) {
    throw new Error(`offer service returned ${res.status}`);
  }
  return res;
};

const offerBreaker = createBreaker(offerHttp, { name: "offer-service" });
const callOffer = (opts) => offerBreaker.fire(opts);

export const getOffer = async (offerId) => {
  let res;
  try {
    res = await callOffer({ path: `/api/offers/${offerId}` });
  } catch (error) {
    throw new OfferValidationError(
      `Could not validate offer ${offerId}: ${error.message}`,
      502,
    );
  }
  if (res.status === 404) {
    throw new OfferValidationError(`Offer ${offerId} was not found`, 404);
  }
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not validate offer ${offerId}: offer service returned ${res.status}`,
      502,
    );
  }
  return res.json();
};

export const listOffers = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, value);
    }
  });
  const suffix = params.toString() ? `?${params.toString()}` : "";

  let res;
  try {
    res = await callOffer({ path: `/api/offers${suffix}` });
  } catch (error) {
    throw new OfferValidationError(
      `Could not list offers: ${error.message}`,
      502,
    );
  }
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not list offers: offer service returned ${res.status}`,
      502,
    );
  }
  return res.json();
};

export const reserveOffer = async (offerId, bookingId) => {
  let res;
  try {
    res = await callOffer({
      path: `/api/offers/${offerId}/reserve`,
      method: "POST",
      body: { bookingId },
    });
  } catch (error) {
    throw new OfferValidationError(
      `Could not reserve offer ${offerId}: ${error.message}`,
      502,
    );
  }
  if (res.status === 409) {
    throw new OfferUnavailableError(`Offer ${offerId} is not available`);
  }
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not reserve offer ${offerId}: offer service returned ${res.status}`,
      502,
    );
  }
};

export const confirmOffer = async (offerId, bookingId) => {
  let res;
  try {
    res = await callOffer({
      path: `/api/offers/${offerId}/confirm`,
      method: "POST",
      body: { bookingId },
    });
  } catch (error) {
    throw new OfferValidationError(
      `Could not confirm offer ${offerId}: ${error.message}`,
      502,
    );
  }
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not confirm offer ${offerId}: offer service returned ${res.status}`,
      res.status === 409 ? 409 : 502,
    );
  }
};

export const releaseOffer = async (offerId, bookingId) => {
  let res;
  try {
    res = await callOffer({
      path: `/api/offers/${offerId}/release`,
      method: "POST",
      body: { bookingId },
    });
  } catch (error) {
    throw new OfferValidationError(
      `Could not release offer ${offerId}: ${error.message}`,
      502,
    );
  }
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not release offer ${offerId}: offer service returned ${res.status}`,
      res.status === 409 ? 409 : 502,
    );
  }
};

export default {
  getOffer,
  listOffers,
  reserveOffer,
  confirmOffer,
  releaseOffer,
  OfferUnavailableError,
  OfferValidationError,
};
