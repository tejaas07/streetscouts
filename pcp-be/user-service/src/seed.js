import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "./models/User.js";

dotenv.config();

// -----------------------------------------------------------------------------
// Shared platform seed ids (see charging-station-service/src/seed.js). The owner
// owns every seeded station/offer; the driver makes the seeded bookings.
//   owner (STATION_OWNER)  650000000000000000000001
//   driver (DRIVER)        650000000000000000000002
// Default password for both demo accounts: Password123!
// -----------------------------------------------------------------------------
const users = [
  {
    _id: "650000000000000000000001",
    name: "Olivia Owner",
    email: "owner@parkandcharge.test",
    roles: ["STATION_OWNER"],
  },
  {
    _id: "650000000000000000000002",
    name: "Dave Driver",
    email: "driver@parkandcharge.test",
    roles: ["DRIVER"],
  },
];

const seed = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI is not set — cannot seed users");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Seeding users into", mongoose.connection.name);

  const password = await bcrypt.hash("Password123!", 10);
  const docs = users.map((user) => ({ ...user, password }));

  const ids = users.map((user) => user._id);
  await User.deleteMany({ _id: { $in: ids } });
  await User.insertMany(docs);

  console.log(`Seeded ${docs.length} users (owner + driver, password "Password123!")`);
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch(async (error) => {
  console.error("User seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
