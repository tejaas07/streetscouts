import { ZodError } from "zod";
import mongoose from "mongoose";
import { logger } from "../config/logger.js";

export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

const isDuplicateKeyError = (err) => err && err.code === 11000;

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.originalUrl} not found`,
    statusCode: 404,
  });
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let error = "Internal Server Error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    error = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    error = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    error = `Invalid ${err.path}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    error = Object.values(err.errors)
      .map((e) => e.message)
      .join("; ");
  } else if (isDuplicateKeyError(err)) {
    statusCode = 409;
    error = "Resource already exists";
  }

  logger.error(
    { method: req.method, url: req.originalUrl, err: err.message },
    "request failed"
  );
  res.status(statusCode).json({ success: false, error, statusCode });
};
