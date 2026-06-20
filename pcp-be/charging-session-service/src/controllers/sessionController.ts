import { Request, Response, NextFunction } from "express";
import * as sessionService from "../services/sessionService.js";
import { IStartSessionRequest } from "../types/session.types.js";

export const startSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { bookingId, stationId, userId } = req.body as IStartSessionRequest;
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

export const endSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const session = await sessionService.endSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const cancelSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const session = await sessionService.cancelSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const getSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const session = await sessionService.getSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

export const getByBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const session = await sessionService.getSessionByBooking(
      req.params.bookingId
    );
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};
