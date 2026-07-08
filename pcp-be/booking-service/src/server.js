import dotenv from "dotenv";

import app from "./app.js";
import connectDB from "./config/db.js";
import { loadRemoteConfig } from "./config/loadConfig.js";
import consul from "./config/consul.js";

dotenv.config();

const SERVICE_NAME = process.env.SERVICE_NAME || "booking-service";

// Pull centralized config before anything reads process.env for real.
await loadRemoteConfig(SERVICE_NAME);

await connectDB();

const PORT = process.env.PORT || 3005;

const server = app.listen(PORT, async () => {
  console.log(`Booking service running on port ${PORT}`);
  await consul.registerService({ name: SERVICE_NAME, port: PORT });
});

consul.installShutdownHooks();

export default server;
