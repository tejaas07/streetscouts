import dotenv from "dotenv";
import mongoose from "mongoose";
import StationSearchCopy from "./models/StationSearchCopy.js";

dotenv.config();

const oid = (hex) => new mongoose.Types.ObjectId(hex);

// -----------------------------------------------------------------------------
// Shared platform seed ids (see charging-station-service/src/seed.js). Booking
// keeps a StationSearchCopy (map/search read model) that mirrors the SAME
// station ids, so search results line up with offers, bookings and statistics.
//   owner    650000000000000000000001
//   driver   650000000000000000000002
//   stations 651000000000000000000001..3
// -----------------------------------------------------------------------------
const OWNER_ID = "650000000000000000000001";
const DRIVER_ID = "650000000000000000000002";

const STATION_1 = oid("651000000000000000000001");
const STATION_2 = oid("651000000000000000000002");
const STATION_3 = oid("651000000000000000000003");

// StationSearchCopy is the read model that GET /stations/featured and
// GET /stations/search query. Coordinates are in Berlin to match the frontend's
// default search location (52.52, 13.405) so nearby slots show up by default.
// Connector/operational values use the booking-layer enums
// (TYPE2 / CCS / CHADEMO / OTHER, ACTIVE / INACTIVE / MAINTENANCE).
const stationCopies = [
  {
    _id: STATION_1,
    name: "Berlin Mitte FastCharge",
    connectorType: "CCS",
    operationalStatus: "ACTIVE",
    ownerId: OWNER_ID,
    location: {
      address: "Friedrichstraße 100, 10117 Berlin",
      latitude: 52.5096,
      longitude: 13.3761,
    },
  },
  {
    _id: STATION_2,
    name: "Alexanderplatz Charger",
    connectorType: "TYPE2",
    operationalStatus: "ACTIVE",
    ownerId: OWNER_ID,
    location: {
      address: "Alexanderplatz 1, 10178 Berlin",
      latitude: 52.5219,
      longitude: 13.4132,
    },
  },
  {
    _id: STATION_3,
    name: "Tempelhof EV Point",
    connectorType: "CHADEMO",
    operationalStatus: "MAINTENANCE",
    ownerId: OWNER_ID,
    location: {
      address: "Tempelhofer Damm 200, 12099 Berlin",
      latitude: 52.4729,
      longitude: 13.4009,
    },
  },
];

// Historical CONFIRMED bookings so statistics has data on first run.
//   station 1: 10 + 12.5 + 15 = 37.5 revenue (3 bookings)
//   station 2: 20 + 8         = 28   revenue (2 bookings)
const history = [
  { station: STATION_1, price: 10, date: "2026-03-01T09:00:00Z" },
  { station: STATION_1, price: 12.5, date: "2026-06-15T14:00:00Z" },
  { station: STATION_1, price: 15, date: "2026-09-20T18:00:00Z" },
  { station: STATION_2, price: 20, date: "2026-02-10T08:00:00Z" },
  { station: STATION_2, price: 8, date: "2026-11-05T12:00:00Z" },
];

const run = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI is not set — cannot seed booking service");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("connected ->", mongoose.connection.name);

  // Clean slate: remove all bookings and station search copies.
  await mongoose.connection.collection("bookings").deleteMany({});
  await StationSearchCopy.deleteMany({});

  await StationSearchCopy.create(stationCopies);

  // Insert historical bookings via the native driver so the seeded createdAt
  // (bookedAt) is preserved instead of being overwritten by Mongoose timestamps.
  const bookingDocs = history.map(({ station, price, date }) => {
    const startTime = new Date(date);
    const bookedAt = new Date(date);
    return {
      slotId: new mongoose.Types.ObjectId(),
      stationId: station,
      offerId: null,
      userId: DRIVER_ID,
      startTime,
      endTime: new Date(startTime.getTime() + 60 * 60 * 1000),
      agreedPrice: price,
      bookingStatus: "CONFIRMED",
      createdAt: bookedAt,
      updatedAt: bookedAt,
    };
  });
  await mongoose.connection.collection("bookings").insertMany(bookingDocs);

  console.log("Seeded booking data:");
  console.log(`  ${stationCopies.length} station search copies (Berlin)`);
  console.log(`  Station 1 ${STATION_1} -> 3 confirmed bookings, revenue 37.5`);
  console.log(`  Station 2 ${STATION_2} -> 2 confirmed bookings, revenue 28`);

  await mongoose.disconnect();
  console.log("done");
  process.exit(0);
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
