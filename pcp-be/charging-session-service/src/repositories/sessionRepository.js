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
