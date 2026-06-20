import { SessionStatus } from "../types/session.types.js";
import { SessionDocument } from "../models/Session.model.js";
import * as sessionRepository from "../repositories/sessionRepository.js";
import { AppError } from "../middleware/errorHandler.js";

const computeDurationMinutes = (start: Date, end: Date): number =>
  Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));

const stopSession = async (
  sessionId: string,
  nextStatus: SessionStatus.COMPLETED | SessionStatus.CANCELLED
): Promise<SessionDocument> => {
  const session = await sessionRepository.findById(sessionId);
  if (!session) {
    throw new AppError(`Session ${sessionId} not found`, 404);
  }
  if (session.status !== SessionStatus.ACTIVE) {
    const verb = nextStatus === SessionStatus.COMPLETED ? "end" : "cancel";
    throw new AppError(
      `Cannot ${verb} a session that is already ${session.status}`,
      409
    );
  }

  const endTime = new Date();
  const durationMinutes = computeDurationMinutes(session.startTime, endTime);

  const updated = await sessionRepository.updateStatus(
    sessionId,
    nextStatus,
    endTime,
    durationMinutes
  );
  if (!updated) {
    throw new AppError(`Session ${sessionId} not found`, 404);
  }
  return updated;
};

export const startSession = async (
  bookingId: string,
  stationId: string,
  userId: string
): Promise<SessionDocument> => {
  const existing = await sessionRepository.findByBookingId(bookingId);
  if (existing) {
    throw new AppError(
      `A session already exists for booking ${bookingId}`,
      409
    );
  }
  return sessionRepository.create({ bookingId, stationId, userId });
};

export const endSession = (sessionId: string): Promise<SessionDocument> =>
  stopSession(sessionId, SessionStatus.COMPLETED);

export const cancelSession = (sessionId: string): Promise<SessionDocument> =>
  stopSession(sessionId, SessionStatus.CANCELLED);

export const getSession = async (
  sessionId: string
): Promise<SessionDocument> => {
  const session = await sessionRepository.findById(sessionId);
  if (!session) {
    throw new AppError(`Session ${sessionId} not found`, 404);
  }
  return session;
};

export const getSessionByBooking = async (
  bookingId: string
): Promise<SessionDocument> => {
  const session = await sessionRepository.findByBookingId(bookingId);
  if (!session) {
    throw new AppError(`No session found for booking ${bookingId}`, 404);
  }
  return session;
};
