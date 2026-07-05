import mongoose from "mongoose";
import logger from "./logger.js";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info(`Connected to MongoDB at ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (error) {
    logger.error("Failed to connect to MongoDB", { message: error.message });
    process.exit(1);
  }
};

export default connectDB;
