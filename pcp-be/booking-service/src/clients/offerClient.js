// REST client for offer-management-service. Slot creation reads the linked
// offer as the source of truth for time and price; booking lifecycle actions
// reserve, confirm, or release that offer as the booking state changes.
//
// Resilience for lifecycle writes: an explicit 409 means the offer is genuinely
// unavailable and the caller must roll back, so we surface
// OfferUnavailableError. Other write failures are logged and treated as
// best-effort so a flaky dependency does not block the core booking flow.

const REQUEST_TIMEOUT_MS = 3000;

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

const baseUrl = () =>
  process.env.OFFER_SERVICE_URL || "http://offer-management-service:5003";

const withTimeout = async (request) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await request(controller.signal);
  } finally {
    clearTimeout(timeout);
  }
};

export const getOffer = async (offerId) => {
  try {
    const res = await withTimeout((signal) =>
      fetch(`${baseUrl()}/api/offers/${offerId}`, { signal }),
    );
    if (res.status === 404) {
      throw new OfferValidationError(`Offer ${offerId} was not found`, 404);
    }
    if (!res.ok) {
      throw new OfferValidationError(
        `Could not validate offer ${offerId}: offer service returned ${res.status}`,
        502,
      );
    }
    return await res.json();
  } catch (error) {
    if (error instanceof OfferValidationError) throw error;
    throw new OfferValidationError(
      `Could not validate offer ${offerId}: ${error.message}`,
      502,
    );
  }
};

const post = async (offerId, action, bookingId) => {
  return withTimeout((signal) =>
    fetch(`${baseUrl()}/api/offers/${offerId}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId }),
      signal,
    }),
  );
};

export const reserveOffer = async (offerId, bookingId) => {
  const res = await post(offerId, "reserve", bookingId);
  if (res.status === 409) {
    throw new OfferUnavailableError(`Offer ${offerId} is not available`);
  }
  if (!res.ok) {
    console.error(
      `offer reserve returned ${res.status} — continuing best-effort`,
    );
  }
};

export const confirmOffer = async (offerId, bookingId) => {
  const res = await post(offerId, "confirm", bookingId);
  if (!res.ok) {
    console.error(`offer confirm returned ${res.status} for offer ${offerId}`);
  }
};

export const releaseOffer = async (offerId, bookingId) => {
  const res = await post(offerId, "release", bookingId);
  if (!res.ok) {
    console.error(`offer release returned ${res.status} for offer ${offerId}`);
  }
};

export default {
  getOffer,
  reserveOffer,
  confirmOffer,
  releaseOffer,
  OfferUnavailableError,
  OfferValidationError,
};
