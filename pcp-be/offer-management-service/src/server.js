import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";
import logger from "./config/logger.js";
import { loadRemoteConfig } from "./config/loadConfig.js";
import consul from "./config/consul.js";

dotenv.config();

const SERVICE_NAME = process.env.SERVICE_NAME || "offer-management-service";

const start = async () => {
  // Pull centralized config before anything reads process.env for real.
  await loadRemoteConfig(SERVICE_NAME);

  await connectDB();

  const PORT = process.env.PORT || 5003;

  const server = app.listen(PORT, async () => {
    logger.info(`Offer Management service listening on port ${PORT}`);
    await consul.registerService({ name: SERVICE_NAME, port: PORT });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    await consul.deregisterService();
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
