import "dotenv/config";
import mongoose from "mongoose";

import Offer from "./models/Offer.js";
import logger from "./config/logger.js";

// -----------------------------------------------------------------------------
// Shared platform seed ids (see charging-station-service/src/seed.js).
//   owner    650000000000000000000001
//   stations 651000000000000000000001..3
//   offers   652000000000000000000001..3   (one AVAILABLE offer per station)
// Each offer's stationId matches a real ChargingStation so the create-time
// station validation (offer -> charging-station-service) succeeds.
// -----------------------------------------------------------------------------
const OWNER_ID = "650000000000000000000001";

// Future date helper: `daysAhead` days from today at the given UTC hour. Offers
// use wide, multi-hour windows a day or two ahead so they stay AVAILABLE (and
// visible in featured/search) across repeated testing instead of expiring.
const futureDate = (daysAhead, hh, mm = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  d.setUTCHours(hh, mm, 0, 0);
  return d;
};

const OFFERS = [
  {
    _id: "652000000000000000000001",
    stationId: "651000000000000000000001",
    ownerId: OWNER_ID,
    timeInterval: { startTime: futureDate(1, 8), endTime: futureDate(1, 20) },
    price: { amount: 12.5, currency: "EUR" },
    status: "AVAILABLE",
  },
  {
    _id: "652000000000000000000002",
    stationId: "651000000000000000000002",
    ownerId: OWNER_ID,
    timeInterval: { startTime: futureDate(1, 8), endTime: futureDate(1, 20) },
    price: { amount: 9.0, currency: "EUR" },
    status: "AVAILABLE",
  },
  {
    _id: "652000000000000000000003",
    stationId: "651000000000000000000003",
    ownerId: OWNER_ID,
    timeInterval: { startTime: futureDate(2, 8), endTime: futureDate(2, 20) },
    price: { amount: 15.0, currency: "EUR" },
    status: "AVAILABLE",
  },
];

const seed = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    logger.error("MONGODB_URI is not set — cannot seed offers");
    process.exit(1);
  }

  await mongoose.connect(uri);
  logger.info(`Seeding offers into ${mongoose.connection.name}`);

  const ids = OFFERS.map((offer) => offer._id);
  await Offer.deleteMany({ _id: { $in: ids } });
  await Offer.insertMany(OFFERS);

  logger.info(`Seeded ${OFFERS.length} offers`);
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch(async (error) => {
  logger.error("Offer seed failed", { message: error.message });
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
