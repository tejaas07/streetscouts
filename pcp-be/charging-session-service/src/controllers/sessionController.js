import * as sessionService from "../services/sessionService.js";

export const listSessions = async (req, res, next) => {
  try {
    const sessions = await sessionService.listSessions(req.query);
    res.status(200).json({ success: true, data: sessions });
  } catch (error) {
    next(error);
  }
};

export const startSession = async (req, res, next) => {
  try {
    const { bookingId, stationId, userId } = req.body;
    const session = await sessionService.startSession(
      bookingId,
      stationId,
      userId
    );
    res.status(201).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const endSession = async (req, res, next) => {
  try {
    const session = await sessionService.endSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const cancelSession = async (req, res, next) => {
  try {
    const session = await sessionService.cancelSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const getSession = async (req, res, next) => {
  try {
    const session = await sessionService.getSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const getByBooking = async (req, res, next) => {
  try {
    const session = await sessionService.getSessionByBooking(
      req.params.bookingId
    );
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};
