// REST client for charging-session-service. When a booking is confirmed we ask
// the session service to start a charging session. This is best-effort: a
// failure is logged but must not fail the confirmation itself.

const baseUrl = () =>
  process.env.CHARGING_SESSION_URL || "http://charging-session-service:3007";

const postWithRetry = async (url, body, attempts = 3, delay = 200) => {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, delay * 2 ** i));
      }
    }
  }
  throw lastErr;
};

// Starts a session and returns the new session id, or null on failure.
// The session service returns { success, data: { id, ... } }; older/test stubs
// return { data: { sessionId } } or { sessionId }, so we accept all three.
export const startSession = async ({ bookingId, stationId, userId }) => {
  const result = await postWithRetry(`${baseUrl()}/sessions/start`, {
    bookingId,
    stationId,
    userId,
  });
  return (
    result?.data?.id ?? result?.data?.sessionId ?? result?.sessionId ?? null
  );
};

export default { startSession };
