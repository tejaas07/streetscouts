// REST client for charging-session-service. When a booking is confirmed we ask
// the session service to start a charging session. This is best-effort: a
// failure must not fail the confirmation itself.
//
// The location is resolved through Consul (service discovery) and the call is
// guarded by an Opossum circuit breaker whose fallback returns null, so an
// unhealthy session service never blocks booking confirmation.

import { discover } from "../config/consul.js";
import { createBreaker } from "../lib/breaker.js";

const resolveSessionUrl = () =>
  discover(
    "charging-session-service",
    process.env.CHARGING_SESSION_URL || "http://charging-session-service:3007",
  );

// The session service returns { success, data: { id, ... } }; older/test stubs
// return { data: { sessionId } } or { sessionId }, so we accept all three.
const startSessionHttp = async ({ bookingId, stationId, userId }) => {
  const url = `${await resolveSessionUrl()}/sessions/start`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingId, stationId, userId }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  const result = await res.json();
  return (
    result?.data?.id ?? result?.data?.sessionId ?? result?.sessionId ?? null
  );
};

const sessionBreaker = createBreaker(startSessionHttp, {
  name: "charging-session-service",
  fallback: () => null, // best-effort: never block booking confirmation
});

// Starts a session and returns the new session id, or null on failure.
export const startSession = (payload) => sessionBreaker.fire(payload);

export default { startSession };
