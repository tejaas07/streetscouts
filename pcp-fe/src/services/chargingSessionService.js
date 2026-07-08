import { chargingSessionApi } from "@/lib/api/client";

// charging-session-service wraps every response as { success, data }.
const unwrap = (response) => response.data?.data ?? response.data;

export const listSessions = async (params = {}) => {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== "" && value != null)
  );
  const response = await chargingSessionApi.get("/sessions", { params: query });
  return unwrap(response) ?? [];
};

export const getSession = async (sessionId) => {
  const response = await chargingSessionApi.get(`/sessions/${sessionId}`);
  return unwrap(response);
};

export const getSessionByBooking = async (bookingId) => {
  const response = await chargingSessionApi.get(`/sessions/booking/${bookingId}`);
  return unwrap(response);
};

export const endSession = async (sessionId) => {
  const response = await chargingSessionApi.put(`/sessions/${sessionId}/end`);
  return unwrap(response);
};

export const cancelSession = async (sessionId) => {
  const response = await chargingSessionApi.put(`/sessions/${sessionId}/cancel`);
  return unwrap(response);
};
