import dotenv from "dotenv";
import mongoose from "mongoose";
import Station from "./models/Station.js";
import Slot from "./models/Slot.js";

dotenv.config();

const oid = (hex) => new mongoose.Types.ObjectId(hex);

// -----------------------------------------------------------------------------
// Shared platform seed ids (see charging-station-service/src/seed.js). Booking
// keeps its own Station/Slot store, but reuses the SAME station + owner ids so a
// stationId is consistent across charging-station, offers, bookings and stats.
//   owner    650000000000000000000001
//   driver   650000000000000000000002
//   stations 651000000000000000000001..3
//   offers   652000000000000000000001..2  (linked to the live OPEN slots below)
// -----------------------------------------------------------------------------
const OWNER_ID = "650000000000000000000001";
const DRIVER_ID = "650000000000000000000002";

const STATION_1 = oid("651000000000000000000001");
const STATION_2 = oid("651000000000000000000002");
const STATION_3 = oid("651000000000000000000003");

const OFFER_1 = "652000000000000000000001";
const OFFER_2 = "652000000000000000000002";

const stations = [
  {
    _id: STATION_1,
    name: "Dortmund Hbf FastCharge",
    powerCapacityKw: 150,
    connectorType: "CCS",
    operationalStatus: "ACTIVE",
    ownerId: OWNER_ID,
    location: { address: "Königswall 15, 44137 Dortmund", latitude: 51.5175, longitude: 7.459 },
  },
  {
    _id: STATION_2,
    name: "Phoenix See Charger",
    powerCapacityKw: 22,
    connectorType: "TYPE2",
    operationalStatus: "ACTIVE",
    ownerId: OWNER_ID,
    location: { address: "Hörder Bahnhofstraße 20, 44263 Dortmund", latitude: 51.4894, longitude: 7.506 },
  },
  {
    _id: STATION_3,
    name: "FH Dortmund Campus Point",
    powerCapacityKw: 50,
    connectorType: "CHADEMO",
    operationalStatus: "MAINTENANCE",
    ownerId: OWNER_ID,
    location: { address: "Sonnenstraße 96, 44139 Dortmund", latitude: 51.4966, longitude: 7.4599 },
  },
];

const hoursFromNow = (h) => new Date(Date.now() + h * 60 * 60 * 1000);

// Live, bookable slots linked to real offers — use these to exercise the
// booking -> offer reserve/confirm/release + charging-session flow end to end.
const liveSlots = [
  {
    stationId: STATION_1,
    offerId: OFFER_1,
    startTime: hoursFromNow(1),
    endTime: hoursFromNow(2),
    offeredPrice: 12.5,
    slotStatus: "OPEN",
  },
  {
    stationId: STATION_2,
    offerId: OFFER_2,
    startTime: hoursFromNow(3),
    endTime: hoursFromNow(4),
    offeredPrice: 9.0,
    slotStatus: "OPEN",
  },
];

// Historical CONFIRMED bookings so statistics has data on first run.
//   station 1: 10 + 12.5 + 15  = 37.5 revenue (3 bookings)
//   station 2: 20 + 8          = 28   revenue (2 bookings)
const history = [
  { station: STATION_1, price: 10, date: "2026-03-01T09:00:00Z", user: DRIVER_ID },
  { station: STATION_1, price: 12.5, date: "2026-06-15T14:00:00Z", user: DRIVER_ID },
  { station: STATION_1, price: 15, date: "2026-09-20T18:00:00Z", user: DRIVER_ID },
  { station: STATION_2, price: 20, date: "2026-02-10T08:00:00Z", user: DRIVER_ID },
  { station: STATION_2, price: 8, date: "2026-11-05T12:00:00Z", user: DRIVER_ID },
];

const run = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI is not set — cannot seed booking service");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("connected ->", mongoose.connection.name);

  await mongoose.connection.collection("bookings").deleteMany({});
  await Slot.deleteMany({});
  await Station.deleteMany({});

  await Station.create(stations);
  await Slot.create(liveSlots);

  // Each historical booking gets its own RESERVED slot.
  const historySlots = await Slot.create(
    history.map(({ station, price, date }) => {
      const startTime = new Date(date);
      return {
        stationId: station,
        startTime,
        endTime: new Date(startTime.getTime() + 60 * 60 * 1000),
        offeredPrice: price,
        slotStatus: "RESERVED",
      };
    })
  );

  // Insert bookings via the native driver so the seeded createdAt (bookedAt) is
  // preserved instead of being overwritten by Mongoose timestamps.
  const bookingDocs = historySlots.map((slot, i) => {
    const bookedAt = new Date(history[i].date);
    return {
      slotId: slot._id,
      stationId: history[i].station,
      offerId: null,
      userId: history[i].user,
      startTime: slot.startTime,
      endTime: slot.endTime,
      agreedPrice: history[i].price,
      bookingStatus: "CONFIRMED",
      createdAt: bookedAt,
      updatedAt: bookedAt,
    };
  });
  await mongoose.connection.collection("bookings").insertMany(bookingDocs);

  console.log("Seeded booking data:");
  console.log(`  Station 1 ${STATION_1}  -> 3 confirmed bookings, revenue 37.5`);
  console.log(`  Station 2 ${STATION_2}  -> 2 confirmed bookings, revenue 28`);
  console.log(`  2 live OPEN slots linked to offers ${OFFER_1}, ${OFFER_2}`);

  await mongoose.disconnect();
  console.log("done");
  process.exit(0);
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
