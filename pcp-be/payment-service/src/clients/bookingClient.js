// REST client for booking-service. A successful payment confirms its booking,
// which in turn confirms the offer and starts the charging session. This is
// best-effort: a booking that cannot be reached is logged, not fatal — the
// payment itself already succeeded.

const REQUEST_TIMEOUT_MS = 3000;

const baseUrl = () =>
  process.env.BOOKING_SERVICE_URL || "http://booking-service:3005/api";

export const confirmBooking = async (bookingId) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl()}/bookings/${bookingId}/confirm`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error(
        `booking confirm returned ${res.status} for booking ${bookingId}`,
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Could not confirm booking ${bookingId}:`, error.message);
    return false;
  } finally {
    clearTimeout(timeout);
  }
};

export const getBookingStatus = async (bookingId) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl()}/bookings/${bookingId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();

    console.log(data);

    return data;
  } catch (error) {
    console.error(`Could not confirm booking ${bookingId}:`, error.message);
    return false;
  } finally {
    clearTimeout(timeout);
  }
};

export default { confirmBooking, getBookingStatus };
