import Session, { SessionStatus } from "../models/Session.js";

export const create = ({ bookingId, stationId, userId }) =>
  Session.create({ bookingId, stationId, userId, status: SessionStatus.ACTIVE });

export const findById = (id) => Session.findById(id).exec();

export const findByBookingId = (bookingId) =>
  Session.findOne({ bookingId }).exec();

export const updateStatus = (id, status, endTime, durationMinutes) =>
  Session.findByIdAndUpdate(
    id,
    { status, endTime, durationMinutes },
    { new: true }
  ).exec();

export const findByStationId = (stationId) =>
  Session.find({ stationId }).sort({ startTime: -1 }).exec();

export const findAll = (filters = {}) => {
  const allowed = ["status", "stationId", "bookingId", "userId"];
  const query = Object.fromEntries(
    Object.entries(filters).filter(
      ([key, value]) => allowed.includes(key) && value !== undefined && value !== ""
    )
  );
  return Session.find(query).sort({ createdAt: -1 }).exec();
};
