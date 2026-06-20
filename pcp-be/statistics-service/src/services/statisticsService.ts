import * as statisticsRepository from "../repositories/statisticsRepository.js";
import {
  IStationStatistics,
  IRevenueReport,
  IUsageHistory,
  IBookingRecord,
} from "../types/statistics.types.js";

const round2 = (value: number): number => Math.round(value * 100) / 100;

const sumPrice = (bookings: IBookingRecord[]): number =>
  bookings.reduce((sum, b) => sum + (b.price ?? 0), 0);

const withinPeriod = (
  bookedAt: string,
  from?: string,
  to?: string
): boolean => {
  const t = new Date(bookedAt).getTime();
  if (from && t < new Date(from).getTime()) return false;
  if (to && t > new Date(to).getTime()) return false;
  return true;
};

export const getStationStats = async (
  stationId: string
): Promise<IStationStatistics> => {
  const bookings = await statisticsRepository.fetchBookingsByStation({
    stationId,
  });

  return {
    stationId,
    totalBookings: bookings.length,
    totalRevenue: round2(sumPrice(bookings)),
  };
};

export const getRevenueReport = async (
  stationId: string,
  from?: string,
  to?: string
): Promise<IRevenueReport> => {
  const bookings = await statisticsRepository.fetchBookingsByStation({
    stationId,
    from,
    to,
  });

  const inPeriod = bookings.filter((b) => withinPeriod(b.bookedAt, from, to));

  return {
    stationId,
    period: { from: from ?? null, to: to ?? null },
    revenue: round2(sumPrice(inPeriod)),
    bookingCount: inPeriod.length,
  };
};

export const getUsageHistory = async (
  stationId: string
): Promise<IUsageHistory> => {
  const bookings = await statisticsRepository.fetchBookingsByStation({
    stationId,
  });

  return { stationId, bookings };
};
