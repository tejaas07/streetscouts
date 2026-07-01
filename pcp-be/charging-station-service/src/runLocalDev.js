import dotenv from "dotenv";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "./app.js";
import logger from "./config/logger.js";

dotenv.config();

const mongoServer = await MongoMemoryServer.create();
const mongoUri = mongoServer.getUri();
process.env.MONGODB_URI = mongoUri;
process.env.PORT = process.env.PORT || "5002";

await mongoose.connect(mongoUri);

const server = app.listen(process.env.PORT, () => {
  logger.info(`Charging Station service running on port ${process.env.PORT} (in-memory MongoDB)`);
});

const shutdown = async (signal) => {
  logger.info(`Shutting down (${signal})...`);
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
