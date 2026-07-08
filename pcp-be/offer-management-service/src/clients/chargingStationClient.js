import logger from "../config/logger.js";
import ApiError from "../utils/ApiError.js";
import { discover } from "../config/consul.js";
import { createBreaker } from "../lib/breaker.js";

// Validates that a station exists before an offer is created. The location is
// resolved through Consul and the call is guarded by an Opossum circuit breaker.
//
// A 404 is a business signal (station does not exist -> reject the offer). Any
// infrastructure problem (5xx, timeout, breaker open, network) is treated as
// best-effort: we log and allow offer creation to proceed rather than blocking
// it on a flaky dependency.

const REQUEST_TIMEOUT_MS = 3000;

const resolveStationUrl = () =>
  discover(
    "charging-station-service",
    process.env.CHARGING_STATION_SERVICE_URL ||
      "http://charging-station-service:5002",
  );

// Protected action: returns the Response for <500, throws on 5xx/network so the
// breaker can trip. The fallback (breaker open / failure) resolves to null.
const stationHttp = async (stationId) => {
  const base = await resolveStationUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${base}/api/stations/${stationId}`, {
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (res.status >= 500) {
    throw new Error(`station service returned ${res.status}`);
  }
  return res;
};

const stationBreaker = createBreaker(stationHttp, {
  name: "charging-station-service",
  fallback: () => null,
});

const stationExists = async (stationId) => {
  const res = await stationBreaker.fire(stationId);

  // Breaker open or infrastructure failure -> allow (best-effort).
  if (!res) {
    logger.warn(
      "Could not reach charging-station-service, allowing offer creation to proceed",
      { stationId },
    );
    return true;
  }

  if (res.status === 404) {
    throw new ApiError(400, `stationId '${stationId}' does not exist`);
  }
  if (!res.ok) {
    logger.warn(
      "Unexpected response validating station, allowing offer creation to proceed",
      { stationId, status: res.status },
    );
  }
  return true;
};

export default { stationExists };
