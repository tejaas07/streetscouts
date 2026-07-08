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

export const createStation = async (payload) => {
  const response = await chargingStationApi.post("/stations", payload);
  return response.data;
};

export const updateStationStatus = async (stationId, patch) => {
  const response = await chargingStationApi.patch(
    `/stations/${stationId}/status`,
    patch
  );
  return response.data;
};

export const deleteStation = async (stationId) => {
  const response = await chargingStationApi.delete(`/stations/${stationId}`);
  return response.data;
};

// Connector types and operational statuses supported by charging-station-service.
export const CONNECTOR_TYPES = ["Type_1", "Type_2", "CCS", "CHAdeMO"];
export const OPERATIONAL_STATUSES = ["AVAILABLE", "OUT_OF_ORDER", "MAINTENANCE"];
