import { loadRemoteConfig } from "./config/loadConfig.js";
import consul from "./config/consul.js";

const SERVICE_NAME = process.env.SERVICE_NAME || "charging-session-service";

const start = async () => {
  try {
    // Pull centralized config first, THEN import env-dependent modules so the
    // typed env (parsed at import time) picks up the central values.
    await loadRemoteConfig(SERVICE_NAME);

    const { env } = await import("./config/env.js");
    const { connectDB, disconnectDB } = await import("./config/db.js");
    const { logger } = await import("./config/logger.js");
    const { default: app } = await import("./app.js");

    await connectDB();

    app.listen(Number(env.PORT), async () => {
      logger.info(`charging-session-service running on port ${env.PORT}`);
      await consul.registerService({ name: SERVICE_NAME, port: env.PORT });
    });

    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down`);
      await consul.deregisterService();
      await disconnectDB();
      process.exit(0);
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start charging-session-service", error);
    process.exit(1);
  }
};

start();
