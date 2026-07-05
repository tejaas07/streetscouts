// REST client for offer-management-service. A booking drives the offer
// lifecycle: reserve (hold while payment is pending) -> confirm (BOOKED) on
// success, or release (back to AVAILABLE) on cancellation.
//
// Resilience: an explicit 409 means the offer is genuinely unavailable and the
// caller must roll back, so we surface OfferUnavailableError. Any other failure
// (offer-service down, 5xx, timeout) is logged and treated as best-effort so a
// flaky dependency does not block the core booking flow.

const REQUEST_TIMEOUT_MS = 3000;

export class OfferUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = "OfferUnavailableError";
  }
}

const baseUrl = () =>
  process.env.OFFER_SERVICE_URL || "http://offer-management-service:5003";

const post = async (offerId, action, bookingId) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${baseUrl()}/api/offers/${offerId}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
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
  reserveOffer,
  confirmOffer,
  releaseOffer,
  OfferUnavailableError,
};
