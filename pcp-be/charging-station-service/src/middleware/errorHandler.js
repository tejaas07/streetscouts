import logger from "../config/logger.js";
import ApiError from "../utils/ApiError.js";

const normalizeError = (error) => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error.name === "CastError") {
    return new ApiError(400, `Invalid value for field '${error.path}'`);
  }

  // Mongoose schema validation failures
  if (error.name === "ValidationError") {
    const details = Object.values(error.errors).map((e) => e.message);
    return new ApiError(400, "Validation failed", details);
  }

  // Duplicate key
  if (error.code === 11000) {
    return new ApiError(409, "A resource with this value already exists", error.keyValue);
  }

  return new ApiError(500, "Internal server error");
};

const errorHandler = (error, req, res, next) => {
  const normalized = normalizeError(error);

  if (normalized.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} failed`, {
      message: error.message,
      stack: error.stack,
    });
  } else {
    logger.warn(`${req.method} ${req.originalUrl} rejected`, { message: normalized.message });
  }

  res.status(normalized.statusCode).json({
    message: normalized.message,
    ...(normalized.details ? { details: normalized.details } : {}),
  });
};

export default errorHandler;
