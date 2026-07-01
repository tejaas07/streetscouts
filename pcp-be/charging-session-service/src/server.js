import { env } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { logger } from "./config/logger.js";
import app from "./app.js";

const start = async () => {
  try {
    await connectDB();
    app.listen(Number(env.PORT), () => {
      logger.info(`charging-session-service running on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error(error, "Failed to start charging-session-service");
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  logger.info(`${signal} received, shutting down`);
  await disconnectDB();
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();
