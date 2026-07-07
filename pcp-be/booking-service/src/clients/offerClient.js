// REST client for offer-management-service. Offer Management is the source of
// truth for availability time windows, price, and reservation state. Booking
// Search projects AVAILABLE offers into slot-shaped search results.
//
// Lifecycle writes must succeed: Booking should not create or confirm a booking
// when the authoritative offer cannot be reserved or confirmed.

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

export const listOffers = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, value);
    }
  });

  const suffix = params.toString() ? `?${params.toString()}` : "";
  try {
    const res = await withTimeout((signal) =>
      fetch(`${baseUrl()}/api/offers${suffix}`, { signal })
    );
    if (!res.ok) {
      throw new OfferValidationError(
        `Could not list offers: offer service returned ${res.status}`,
        502
      );
    }
    return await res.json();
  } catch (error) {
    if (error instanceof OfferValidationError) throw error;
    throw new OfferValidationError(
      `Could not list offers: ${error.message}`,
      502
    );
  }
};

const post = async (offerId, action, bookingId) =>
  withTimeout((signal) =>
    fetch(`${baseUrl()}/api/offers/${offerId}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId }),
      signal,
    }),
  );

export const reserveOffer = async (offerId, bookingId) => {
  const res = await post(offerId, "reserve", bookingId);
  if (res.status === 409) {
    throw new OfferUnavailableError(`Offer ${offerId} is not available`);
  }
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not reserve offer ${offerId}: offer service returned ${res.status}`,
      502
    );
  }
};

export const confirmOffer = async (offerId, bookingId) => {
  const res = await post(offerId, "confirm", bookingId);
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not confirm offer ${offerId}: offer service returned ${res.status}`,
      res.status === 409 ? 409 : 502
    );
  }
};

export const releaseOffer = async (offerId, bookingId) => {
  const res = await post(offerId, "release", bookingId);
  if (!res.ok) {
    throw new OfferValidationError(
      `Could not release offer ${offerId}: offer service returned ${res.status}`,
      res.status === 409 ? 409 : 502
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
