import express from "express";
import cors from "cors";
import morgan from "morgan";

import chargingStationRoutes from "./routes/chargingStationRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import ApiError from "./utils/ApiError.js";
import logger from "./config/logger.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(
  morgan("tiny", {
    stream: { write: (message) => logger.info(message.trim()) },
  })
);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    service: "charging-station-service",
  });
});

app.use("/api/stations", chargingStationRoutes);

app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

app.use(errorHandler);

export default app;
