import { chargingStationApi } from "@/lib/api/client";

// charging-station-service returns raw arrays/objects (no { success, data } wrap).
export const listStations = async ({ ownerId } = {}) => {
  const params = {};
  if (ownerId) params.ownerId = ownerId;
  const response = await chargingStationApi.get("/stations", { params });
  return Array.isArray(response.data) ? response.data : [];
};

export const getStation = async (stationId) => {
  const response = await chargingStationApi.get(`/stations/${stationId}`);
  return response.data;
};
