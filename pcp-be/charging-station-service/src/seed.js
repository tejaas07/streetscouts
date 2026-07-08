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

// Coordinates are in Berlin to match the frontend's default search location
// (52.52, 13.405) so the seeded stations appear as nearby slots by default.
const STATIONS = [
  {
    _id: "651000000000000000000001",
    ownerId: OWNER_ID,
    name: "Berlin Mitte FastCharge",
    location: { address: "Friedrichstraße 100, 10117 Berlin", lat: 52.5096, lng: 13.3761 },
    connectorType: "CCS",
    operationalStatus: "AVAILABLE",
  },
  {
    _id: "651000000000000000000002",
    ownerId: OWNER_ID,
    name: "Alexanderplatz Charger",
    location: { address: "Alexanderplatz 1, 10178 Berlin", lat: 52.5219, lng: 13.4132 },
    connectorType: "Type_2",
    operationalStatus: "AVAILABLE",
  },
  {
    _id: "651000000000000000000003",
    ownerId: OWNER_ID,
    name: "Tempelhof EV Point",
    location: { address: "Tempelhofer Damm 200, 12099 Berlin", lat: 52.4729, lng: 13.4009 },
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
