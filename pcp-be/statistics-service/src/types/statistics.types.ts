/**
 * Raw booking record as returned by the BookingService.
 * `bookedAt` is an ISO-8601 string over the wire.
 */
export interface IBookingRecord {
  id: string;
  bookingId: string;
  stationId: string;
  userId: string;
  price: number;
  bookedAt: string;
}

/**
 * Aggregate statistics for a single station.
 */
export interface IStationStatistics {
  stationId: string;
  totalBookings: number;
  totalRevenue: number;
}

/**
 * Revenue over a (possibly open-ended) time period.
 */
export interface IRevenueReport {
  stationId: string;
  period: {
    from: string | null;
    to: string | null;
  };
  revenue: number;
  bookingCount: number;
}

/**
 * Full usage history for a station — the raw booking list.
 */
export interface IUsageHistory {
  stationId: string;
  bookings: IBookingRecord[];
}
