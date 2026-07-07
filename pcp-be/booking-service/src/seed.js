import dotenv from "dotenv";
import mongoose from "mongoose";
import StationSearchCopy from "./models/StationSearchCopy.js";

dotenv.config();

const oid = (hex) => new mongoose.Types.ObjectId(hex);

// -----------------------------------------------------------------------------
// Shared platform seed ids (see charging-station-service/src/seed.js and
// offer-management-service/src/seed.js). Booking stores a station/search copy
// and booking records. Live availability comes from Offer Management.
//   owner    650000000000000000000001
//   driver   650000000000000000000002
//   stations 651000000000000000000001..3
//   offers   652000000000000000000001..3
// -----------------------------------------------------------------------------
const OWNER_ID = "650000000000000000000001";
const DRIVER_ID = "650000000000000000000002";

const STATION_1 = oid("651000000000000000000001");
const STATION_2 = oid("651000000000000000000002");
const STATION_3 = oid("651000000000000000000003");

const stations = [
  {
    _id: STATION_1,
    name: "Dortmund Hbf FastCharge",
    powerCapacityKw: 150,
    connectorType: "CCS",
    operationalStatus: "ACTIVE",
    ownerId: OWNER_ID,
    location: {
      address: "Konigswall 15, 44137 Dortmund",
      latitude: 51.5175,
      longitude: 7.459,
    },
  },
  {
    _id: STATION_2,
    name: "Phoenix See Charger",
    powerCapacityKw: 22,
    connectorType: "TYPE2",
    operationalStatus: "ACTIVE",
    ownerId: OWNER_ID,
    location: {
      address: "Horder Bahnhofstrasse 20, 44263 Dortmund",
      latitude: 51.4894,
      longitude: 7.506,
    },
  },
  {
    _id: STATION_3,
    name: "FH Dortmund Campus Point",
    powerCapacityKw: 50,
    connectorType: "CHADEMO",
    operationalStatus: "MAINTENANCE",
    ownerId: OWNER_ID,
    location: {
      address: "Sonnenstrasse 96, 44139 Dortmund",
      latitude: 51.4966,
      longitude: 7.4599,
    },
  },
];

// Historical CONFIRMED bookings so statistics has data on first run.
//   station 1: 10 + 12.5 + 15  = 37.5 revenue (3 bookings)
//   station 2: 20 + 8          = 28   revenue (2 bookings)
const history = [
  {
    slotId: oid("6a4b842d1accd44e0a6f2c6f"),
    station: STATION_1,
    price: 10,
    date: "2026-03-01T09:00:00Z",
    user: DRIVER_ID,
  },
  {
    slotId: oid("6a4b842d1accd44e0a6f2c70"),
    station: STATION_1,
    price: 12.5,
    date: "2026-06-15T14:00:00Z",
    user: DRIVER_ID,
  },
  {
    slotId: oid("6a4b842d1accd44e0a6f2c71"),
    station: STATION_1,
    price: 15,
    date: "2026-09-20T18:00:00Z",
    user: DRIVER_ID,
  },
  {
    slotId: oid("6a4b842d1accd44e0a6f2c72"),
    station: STATION_2,
    price: 20,
    date: "2026-02-10T08:00:00Z",
    user: DRIVER_ID,
  },
  {
    slotId: oid("6a4b842d1accd44e0a6f2c73"),
    station: STATION_2,
    price: 8,
    date: "2026-11-05T12:00:00Z",
    user: DRIVER_ID,
  },
];

const run = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI is not set - cannot seed booking service");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("connected ->", mongoose.connection.name);

  await mongoose.connection.collection("bookings").deleteMany({});
  await mongoose.connection.collection("slots").deleteMany({});
  await StationSearchCopy.deleteMany({});

  await StationSearchCopy.create(stations);

  const bookingDocs = history.map((item) => {
    const bookedAt = new Date(item.date);
    return {
      slotId: item.slotId,
      stationId: item.station,
      offerId: null,
      userId: item.user,
      startTime: bookedAt,
      endTime: new Date(bookedAt.getTime() + 60 * 60 * 1000),
      agreedPrice: item.price,
      bookingStatus: "CONFIRMED",
      createdAt: bookedAt,
      updatedAt: bookedAt,
    };
  });
  await mongoose.connection.collection("bookings").insertMany(bookingDocs);

  console.log("Seeded booking data:");
  console.log(`  Station 1 ${STATION_1}  -> 3 confirmed bookings, revenue 37.5`);
  console.log(`  Station 2 ${STATION_2}  -> 2 confirmed bookings, revenue 28`);
  console.log("  Live availability is provided by offer-management-service");

  await mongoose.disconnect();
  console.log("done");
  process.exit(0);
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
