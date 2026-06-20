import { Session, SessionDocument } from "../models/Session.model.js";
import { SessionStatus } from "../types/session.types.js";

export const create = (data: {
  bookingId: string;
  stationId: string;
  userId: string;
}): Promise<SessionDocument> =>
  Session.create({ ...data, status: SessionStatus.ACTIVE });

export const findById = (id: string): Promise<SessionDocument | null> =>
  Session.findById(id).exec();

export const findByBookingId = (
  bookingId: string
): Promise<SessionDocument | null> => Session.findOne({ bookingId }).exec();

export const updateStatus = (
  id: string,
  status: SessionStatus,
  endTime?: Date,
  durationMinutes?: number
): Promise<SessionDocument | null> =>
  Session.findByIdAndUpdate(
    id,
    { status, endTime, durationMinutes },
    { new: true }
  ).exec();

export const findByStationId = (
  stationId: string
): Promise<SessionDocument[]> =>
  Session.find({ stationId }).sort({ startTime: -1 }).exec();
