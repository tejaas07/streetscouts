import logger from "../config/logger.js";
import ApiError from "../utils/ApiError.js";

const BASE_URL = process.env.CHARGING_STATION_SERVICE_URL;
const REQUEST_TIMEOUT_MS = 3000;

/**
 * Confirms a station exists (and is queryable) before an offer is created
 */
const stationExists = async (stationId) => {
  if (!BASE_URL) {
    throw new ApiError(500, "CHARGING_STATION_SERVICE_URL is not configured");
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
      throw new ApiError(502, `Charging station service returned ${response.status}`);
    }
    return true;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    throw new ApiError(502, `Could not reach charging-station-service: ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }
};

export default { stationExists };
