import dotenv from "dotenv";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "./app.js";

dotenv.config();

const mongoServer = await MongoMemoryServer.create();
const mongoUri = mongoServer.getUri();
process.env.MONGO_URI = mongoUri;
process.env.PORT = process.env.PORT || "5001";

await mongoose.connect(mongoUri);

const server = app.listen(process.env.PORT, () => {
  console.log(`Booking service running on port ${process.env.PORT}`);
  console.log(`Using in-memory MongoDB for manual testing`);
});

const shutdown = async (signal) => {
  console.log(`\nShutting down backend (${signal})...`);
  await server.close();
  await mongoose.disconnect();
  await mongoServer.stop();
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
