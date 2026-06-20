import { Request, Response, NextFunction } from "express";
import * as statisticsService from "../services/statisticsService.js";

export const getStationStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const stats = await statisticsService.getStationStats(req.params.stationId);
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

export const getRevenueReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { from, to } = req.query as { from?: string; to?: string };
    const report = await statisticsService.getRevenueReport(
      req.params.stationId,
      from,
      to
    );
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

export const getUsageHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const history = await statisticsService.getUsageHistory(
      req.params.stationId
    );
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
};
