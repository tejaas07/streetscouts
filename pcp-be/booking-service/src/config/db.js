import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("✅ Booking service connected to MongoDB");
  } catch (error) {
    console.error("Booking service MongoDB connection failed:", error.message);

    process.exit(1);
  }
};

export default connectDB;
