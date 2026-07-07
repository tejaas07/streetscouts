import logger from "../config/logger.js";

const DEFAULT_BOOKING_SERVICE_URL = "http://booking-service:3005/api";
const REQUEST_TIMEOUT_MS = Number(process.env.BOOKING_SYNC_TIMEOUT_MS ?? 3000);

const baseUrl = () =>
  (process.env.BOOKING_SERVICE_URL ?? DEFAULT_BOOKING_SERVICE_URL).replace(
    /\/$/,
    "",
  );

const stationSearchCopyUrl = (stationId) =>
  `${baseUrl()}/internal/station-search-copies/${stationId}`;

const requestWithTimeout = async (url, options) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};

export const syncStationSearchCopy = async (station) => {
  const stationId = station._id?.toString?.() ?? station.id;

  try {
    const response = await requestWithTimeout(stationSearchCopyUrl(stationId), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(station.toObject ? station.toObject() : station),
    });

    if (!response.ok) {
      const body = await response.text();
      logger.warn("Station search copy sync failed", {
        stationId,
        status: response.status,
        body,
      });
    }
  } catch (error) {
    logger.warn("Station search copy sync unavailable", {
      stationId,
      message: error.message,
    });
  }
};

export const deleteStationSearchCopy = async (stationId) => {
  try {
    const response = await requestWithTimeout(stationSearchCopyUrl(stationId), {
      method: "DELETE",
    });

    if (!response.ok) {
      const body = await response.text();
      logger.warn("Station search copy delete sync failed", {
        stationId,
        status: response.status,
        body,
      });
    }
  } catch (error) {
    logger.warn("Station search copy delete sync unavailable", {
      stationId,
      message: error.message,
    });
  }
};
