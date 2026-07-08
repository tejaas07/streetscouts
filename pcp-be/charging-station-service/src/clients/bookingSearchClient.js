import logger from "../config/logger.js";
import { discover } from "../config/consul.js";
import { createBreaker } from "../lib/breaker.js";

// Pushes station changes to booking-service's search projection. Best-effort:
// booking-service being unreachable must not fail a station write. The location
// is resolved through Consul and calls are guarded by an Opossum circuit
// breaker whose fallback is a no-op (failures are already logged).

// booking-service exposes its API under /api; discovery returns host:port, so we
// strip any /api the fallback carries and re-append it uniformly.
const resolveBookingApi = async () => {
  const fallback = (
    process.env.BOOKING_SERVICE_URL || "http://booking-service:3005"
  ).replace(/\/api\/?$/, "");
  const base = await discover("booking-service", fallback);
  return `${base}/api`;
};

const stationSearchCopyUrl = async (stationId) =>
  `${await resolveBookingApi()}/internal/station-search-copies/${stationId}`;

const syncHttp = async (station) => {
  const stationId = station._id?.toString?.() ?? station.id;
  const response = await fetch(await stationSearchCopyUrl(stationId), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(station.toObject ? station.toObject() : station),
  });
  if (!response.ok) {
    throw new Error(
      `sync returned ${response.status}: ${await response.text()}`,
    );
  }
};

const deleteHttp = async (stationId) => {
  const response = await fetch(await stationSearchCopyUrl(stationId), {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error(
      `delete sync returned ${response.status}: ${await response.text()}`,
    );
  }
};

const syncBreaker = createBreaker(syncHttp, {
  name: "booking-service:sync",
  fallback: (station) =>
    logger.warn("Station search copy sync unavailable", {
      stationId: station._id?.toString?.() ?? station.id,
    }),
});

const deleteBreaker = createBreaker(deleteHttp, {
  name: "booking-service:delete-sync",
  fallback: (stationId) =>
    logger.warn("Station search copy delete sync unavailable", { stationId }),
});

export const syncStationSearchCopy = (station) => syncBreaker.fire(station);

export const deleteStationSearchCopy = (stationId) =>
  deleteBreaker.fire(stationId);
