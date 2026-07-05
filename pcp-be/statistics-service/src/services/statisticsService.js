import * as statisticsRepository from "../repositories/statisticsRepository.js";

// Only bookings that actually generated revenue count towards station stats.
const REVENUE_STATUSES = new Set(["CONFIRMED", "COMPLETED"]);

const round2 = (value) => Math.round(value * 100) / 100;

const isRevenue = (booking) => REVENUE_STATUSES.has(booking.bookingStatus);

// booking-service exposes the agreed price as `agreedPrice` and the booked-at
// timestamp as `createdAt` (fall back to `bookedAt` for older/seeded shapes).
const priceOf = (booking) => booking.agreedPrice ?? 0;
const bookedAtOf = (booking) => booking.createdAt ?? booking.bookedAt;

const sumPrice = (bookings) =>
  bookings.reduce((sum, booking) => sum + priceOf(booking), 0);

const withinPeriod = (booking, from, to) => {
  const t = new Date(bookedAtOf(booking)).getTime();
  if (from && t < new Date(from).getTime()) return false;
  if (to && t > new Date(to).getTime()) return false;
  return true;
};

export const getStationStats = async (stationId) => {
  const bookings = await statisticsRepository.fetchBookingsByStation({
    stationId,
  });
  const revenueBookings = bookings.filter(isRevenue);
  return {
    stationId,
    totalBookings: revenueBookings.length,
    totalRevenue: round2(sumPrice(revenueBookings)),
  };
};

export const getRevenueReport = async (stationId, from, to) => {
  const bookings = await statisticsRepository.fetchBookingsByStation({
    stationId,
    from,
    to,
  });
  const inPeriod = bookings.filter(
    (booking) => isRevenue(booking) && withinPeriod(booking, from, to)
  );
  return {
    stationId,
    period: { from: from ?? null, to: to ?? null },
    revenue: round2(sumPrice(inPeriod)),
    bookingCount: inPeriod.length,
  };
};

export const getUsageHistory = async (stationId) => {
  const bookings = await statisticsRepository.fetchBookingsByStation({
    stationId,
  });
  return {
    stationId,
    bookings: bookings.map((booking) => ({
      bookingId: booking._id,
      userId: booking.userId,
      status: booking.bookingStatus,
      agreedPrice: priceOf(booking),
      bookedAt: bookedAtOf(booking),
      startTime: booking.startTime,
      endTime: booking.endTime,
    })),
  };
};
