import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";
import logger from "./config/logger.js";

dotenv.config();

const PORT = process.env.PORT || 5002;

const start = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    logger.info(`Charging Station service listening on port ${PORT}`);
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      logger.info("HTTP server closed");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

start().catch((error) => {
  logger.error("Fatal error during startup", { message: error.message });
  process.exit(1);
});
