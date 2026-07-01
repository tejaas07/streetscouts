import axios from "axios";
import { bookingClient } from "../config/clients.js";
import { AppError } from "../middleware/errorHandler.js";

export const fetchBookingsByStation = async ({ stationId, from, to }) => {
  try {
    const { data } = await bookingClient.get("/bookings", {
      params: { stationId, from, to },
    });
    return data ?? [];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? 502;
      throw new AppError(
        `Failed to fetch bookings for station ${stationId}`,
        status >= 500 ? 502 : status
      );
    }
    throw new AppError(
      `Unexpected error fetching bookings for station ${stationId}`,
      500
    );
  }
};
