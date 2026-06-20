import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { logger } from "../config/logger.js";

export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.originalUrl} not found`,
    statusCode: 404,
  });
};

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let error = "Internal Server Error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    error = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    error = err.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
  }

  logger.error(
    { method: req.method, url: req.originalUrl, err: err.message },
    "request failed"
  );
  res.status(statusCode).json({ success: false, error, statusCode });
};
