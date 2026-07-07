import { statisticsApi } from "@/lib/api/client";

// statistics-service wraps every response as { success, data }.
const unwrap = (response) => response.data?.data ?? response.data;

export const getStationStats = async (stationId) => {
  const response = await statisticsApi.get(`/statistics/station/${stationId}`);
  return unwrap(response);
};

export const getRevenueReport = async (stationId, { from, to } = {}) => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const response = await statisticsApi.get(
    `/statistics/station/${stationId}/revenue`,
    { params }
  );
  return unwrap(response);
};

export const getUsageHistory = async (stationId) => {
  const response = await statisticsApi.get(
    `/statistics/station/${stationId}/history`
  );
  return unwrap(response);
};
