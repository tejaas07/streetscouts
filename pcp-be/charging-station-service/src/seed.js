import "dotenv/config";
import mongoose from "mongoose";

import ChargingStation from "./models/ChargingStation.js";
import logger from "./config/logger.js";

// -----------------------------------------------------------------------------
// Shared platform seed ids — these fixed ObjectIds are reused verbatim by the
// offer, booking, user and payment seeders so a `stationId` / `ownerId` means the
// same thing across every service. Keep them in sync when editing.
//   owner (STATION_OWNER)  650000000000000000000001
//   stations               651000000000000000000001..3
// -----------------------------------------------------------------------------
const OWNER_ID = "650000000000000000000001";

const STATIONS = [
  {
    _id: "651000000000000000000001",
    ownerId: OWNER_ID,
    name: "Dortmund Hbf FastCharge",
    location: { address: "Königswall 15, 44137 Dortmund", lat: 51.5175, lng: 7.459 },
    connectorType: "CCS",
    operationalStatus: "AVAILABLE",
  },
  {
    _id: "651000000000000000000002",
    ownerId: OWNER_ID,
    name: "Phoenix See Charger",
    location: { address: "Hörder Bahnhofstraße 20, 44263 Dortmund", lat: 51.4894, lng: 7.506 },
    connectorType: "Type_2",
    operationalStatus: "AVAILABLE",
  },
  {
    _id: "651000000000000000000003",
    ownerId: OWNER_ID,
    name: "FH Dortmund Campus Point",
    location: { address: "Sonnenstraße 96, 44139 Dortmund", lat: 51.4966, lng: 7.4599 },
    connectorType: "CHAdeMO",
    operationalStatus: "MAINTENANCE",
  },
];

const seed = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    logger.error("MONGODB_URI is not set — cannot seed charging stations");
    process.exit(1);
  }

  await mongoose.connect(uri);
  logger.info(`Seeding charging stations into ${mongoose.connection.name}`);

  const ids = STATIONS.map((station) => station._id);
  await ChargingStation.deleteMany({ _id: { $in: ids } });
  await ChargingStation.insertMany(STATIONS);

  logger.info(`Seeded ${STATIONS.length} charging stations`);
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch(async (error) => {
  logger.error("Charging station seed failed", { message: error.message });
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
