import { loadRemoteConfig } from "./config/loadConfig.js";
import consul from "./config/consul.js";

const SERVICE_NAME = process.env.SERVICE_NAME || "statistics-service";

const start = async () => {
  try {
    // Pull centralized config first, THEN import env-dependent modules so the
    // typed env (parsed at import time) picks up the central values.
    await loadRemoteConfig(SERVICE_NAME);

    const { env } = await import("./config/env.js");
    const { logger } = await import("./config/logger.js");
    const { default: app } = await import("./app.js");

    app.listen(Number(env.PORT), async () => {
      logger.info(`statistics-service running on port ${env.PORT}`);
      logger.info(`BookingService: ${env.BOOKING_SERVICE_URL}`);
      await consul.registerService({ name: SERVICE_NAME, port: env.PORT });
    });

    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down`);
      await consul.deregisterService();
      process.exit(0);
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start statistics-service", error);
    process.exit(1);
  }
};

start();
