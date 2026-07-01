import logger from "../config/logger.js";
import ApiError from "../utils/ApiError.js";

const BASE_URL = process.env.CHARGING_STATION_SERVICE_URL;
const REQUEST_TIMEOUT_MS = 3000;

/**
 * Confirms a station exists (and is queryable) before an offer is created
 */
const stationExists = async (stationId) => {
  if (!BASE_URL) {
    logger.warn("CHARGING_STATION_SERVICE_URL not configured - skipping station validation", {
      stationId,
    });
    return true;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${BASE_URL}/api/stations/${stationId}`, {
      signal: controller.signal,
    });

    if (response.status === 404) {
      throw new ApiError(400, `stationId '${stationId}' does not exist`);
    }
    if (!response.ok) {
      logger.warn("Unexpected response validating station, allowing offer creation to proceed", {
        stationId,
        status: response.status,
      });
      return true;
    }
    return true;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    logger.warn("Could not reach charging-station-service, allowing offer creation to proceed", {
      stationId,
      message: error.message,
    });
    return true;
  } finally {
    clearTimeout(timeout);
  }
};

export default { stationExists };
