import { expect } from "chai";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import Offer from "../models/Offer.js";
import { reserveOffer } from "../services/offerService.js";
import { seedOffer } from "./seedOffer.js";

describe("Offer service overlap protection", () => {
  let mongoServer;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Offer.deleteMany({});
  });

  it("rejects reservation when another offer on the same station is already held for an overlapping interval", async () => {
    const startTime = new Date(Date.now() + 60 * 60 * 1000);
    const endTime = new Date(Date.now() + 2 * 60 * 60 * 1000);

    await seedOffer({
      stationId: "station-1",
      ownerId: "owner-1",
      timeInterval: { startTime, endTime },
      price: { amount: 20, currency: "EUR" },
      status: "HELD",
      heldByBookingId: "booking-1",
      heldUntil: new Date(Date.now() + 10 * 60 * 1000),
    });

    const conflictingOffer = await seedOffer({
      stationId: "station-1",
      ownerId: "owner-1",
      timeInterval: { startTime, endTime },
      price: { amount: 20, currency: "EUR" },
      status: "AVAILABLE",
    });

    try {
      await reserveOffer(conflictingOffer._id.toString(), { bookingId: "booking-2" });
      expect.fail("expected reservation to be rejected");
    } catch (error) {
      expect(error.message).to.match(/overlap|not available|already/i);
    }
  });
});
