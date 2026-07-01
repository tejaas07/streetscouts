import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import app from "./app.js";

app.listen(Number(env.PORT), () => {
  logger.info(`statistics-service running on port ${env.PORT}`);
  logger.info(`BookingService: ${env.BOOKING_SERVICE_URL}`);
});
