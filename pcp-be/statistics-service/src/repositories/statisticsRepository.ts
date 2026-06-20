import axios from "axios";
import { bookingClient } from "../config/clients.js";
import { IBookingRecord } from "../types/statistics.types.js";
import { AppError } from "../middleware/errorHandler.js";

interface BookingQuery {
  stationId: string;
  from?: string;
  to?: string;
}

export const fetchBookingsByStation = async (
  query: BookingQuery
): Promise<IBookingRecord[]> => {
  try {
    const { data } = await bookingClient.get<IBookingRecord[]>("/bookings", {
      params: query,
    });
    return data ?? [];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? 502;
      throw new AppError(
        `Failed to fetch bookings for station ${query.stationId}`,
        status >= 500 ? 502 : status
      );
    }
    throw new AppError(
      `Unexpected error fetching bookings for station ${query.stationId}`,
      500
    );
  }
};
