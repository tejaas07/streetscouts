import mongoose from "mongoose";
import { expect } from "chai";
import request from "supertest";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";

// Exercises the inter-service wiring:
// - Booking creates a booking directly from an offer (no separate slot needed).
// - Booking reserves/confirms/releases the authoritative offer.
// - Booking starts a charging session after confirmation.
// - Statistics can query bookings by denormalised stationId.

let mongoServer;
let offerServer;
let sessionServer;
const offerCalls = [];
let sessionBody = null;
let offers = [];

const listen = (application) =>
  new Promise((resolve) => {
    const server = application.listen(0, () => resolve(server));
  });

const createOfferFixture = ({ offerId, stationId, amount = 12.5 }) => {
  const offerStart = new Date(Date.now() + 3600000).toISOString();
  const offerEnd = new Date(Date.now() + 7200000).toISOString();
  return {
    _id: offerId,
    stationId,
    status: "AVAILABLE",
    timeInterval: { startTime: offerStart, endTime: offerEnd },
    price: { amount, currency: "EUR" },
    heldByBookingId: null,
    confirmedBookingId: null,
  };
};

const createStation = async (name = "Flow Station") => {
  const stationRes = await request(app).post("/api/stations").send({
    name,
    powerCapacityKw: 50,
    connectorType: "CCS",
    operationalStatus: "ACTIVE",
    ownerId: "650000000000000000000001",
    location: { address: "1 Test St", latitude: 51.5, longitude: 7.46 },
  });
  expect(stationRes.status).to.equal(201);
  return stationRes.body._id;
};

const findOffer = (id) => offers.find((offer) => offer._id === id);

describe("Booking inter-service flow", () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    const offerApp = express();
    offerApp.use(express.json());
    offerApp.get("/api/offers", (req, res) => {
      let result = offers;
      if (req.query.status) {
        result = result.filter((offer) => offer.status === req.query.status);
      }
      if (req.query.stationId) {
        result = result.filter((offer) => offer.stationId === req.query.stationId);
      }
      res.status(200).json(result);
    });
    offerApp.get("/api/offers/:id", (req, res) => {
      const offer = findOffer(req.params.id);
      if (!offer) {
        return res.status(404).json({ message: "Offer not found" });
      }
      res.status(200).json(offer);
    });
    offerApp.post("/api/offers/:id/:action", (req, res) => {
      const offer = findOffer(req.params.id);
      if (!offer) {
        return res.status(404).json({ message: "Offer not found" });
      }

      offerCalls.push({ id: req.params.id, action: req.params.action, body: req.body });

      if (req.params.action === "reserve") {
        if (offer.status !== "AVAILABLE") {
          return res.status(409).json({ message: "Offer unavailable" });
        }
        offer.status = "HELD";
        offer.heldByBookingId = req.body.bookingId;
      }
      if (req.params.action === "confirm") {
        if (offer.status !== "HELD" || offer.heldByBookingId !== req.body.bookingId) {
          return res.status(409).json({ message: "Offer hold mismatch" });
        }
        offer.status = "BOOKED";
        offer.confirmedBookingId = req.body.bookingId;
        offer.heldByBookingId = null;
      }
      if (req.params.action === "release") {
        if (offer.status !== "HELD" || offer.heldByBookingId !== req.body.bookingId) {
          return res.status(409).json({ message: "Offer hold mismatch" });
        }
        offer.status = "AVAILABLE";
        offer.heldByBookingId = null;
      }

      res.status(200).json(offer);
    });
    offerServer = await listen(offerApp);
    process.env.OFFER_SERVICE_URL = `http://localhost:${offerServer.address().port}`;

    const sessionApp = express();
    sessionApp.use(express.json());
    sessionApp.post("/sessions/start", (req, res) => {
      sessionBody = req.body;
      res.status(201).json({ success: true, data: { id: "sess-9" } });
    });
    sessionServer = await listen(sessionApp);
    process.env.CHARGING_SESSION_URL = `http://localhost:${sessionServer.address().port}`;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    if (offerServer) offerServer.close();
    if (sessionServer) sessionServer.close();
  });

  beforeEach(async () => {
    offers = [];
    offerCalls.length = 0;
    sessionBody = null;
    const collections = await mongoose.connection.db.collections();
    for (const collection of collections) {
      await collection.deleteMany({});
    }
  });

  it("reserves and confirms the linked offer across the booking lifecycle", async () => {
    const stationId = await createStation();
    const offerId = "652000000000000000000001";
    const offer = createOfferFixture({ offerId, stationId });
    offers = [offer];

    const mismatchedSlotRes = await request(app)
      .post(`/api/stations/${stationId}/slots`)
      .send({
        offerId,
        offeredPrice: 99,
        startTime: offer.timeInterval.startTime,
        endTime: offer.timeInterval.endTime,
      });
    expect(mismatchedSlotRes.status).to.equal(400);

    const slotRes = await request(app)
      .post(`/api/stations/${stationId}/slots`)
      .send({ offerId });
    expect(slotRes.status).to.equal(201);
    expect(slotRes.body._id).to.equal(offerId);
    expect(slotRes.body.offeredPrice).to.equal(12.5);

    const bookingRes = await request(app)
      .post("/api/bookings")
      .send({ slotId: slotRes.body._id, userId: "650000000000000000000002" });
    expect(bookingRes.status).to.equal(201);
    expect(bookingRes.body).to.have.property("stationId", stationId);
    expect(bookingRes.body).to.have.property("offerId", offerId);

    const bookingId = bookingRes.body._id;
    expect(offerCalls).to.deep.include({
      id: offerId,
      action: "reserve",
      body: { bookingId },
    });

    const listRes = await request(app).get("/api/bookings").query({ stationId });
    expect(listRes.status).to.equal(200);
    expect(listRes.body).to.have.lengthOf(1);
    expect(listRes.body[0]._id).to.equal(bookingId);

    const confirmRes = await request(app).put(`/api/bookings/${bookingId}/confirm`).send();
    expect(confirmRes.status).to.equal(200);
    expect(confirmRes.body).to.have.property("bookingStatus", "CONFIRMED");
    expect(confirmRes.body).to.have.property("chargingSessionId", "sess-9");
    expect(sessionBody).to.have.property("bookingId", bookingId);
    expect(sessionBody).to.have.property("stationId", stationId);
    expect(offerCalls.some((c) => c.action === "confirm" && c.id === offerId)).to.equal(true);
    expect(findOffer(offerId).status).to.equal("BOOKED");
  });

  it("releases the held offer when a pending booking is cancelled", async () => {
    const stationId = await createStation("Cancel Flow Station");
    const offerId = "652000000000000000000002";
    offers = [createOfferFixture({ offerId, stationId, amount: 15 })];

    const bookingRes = await request(app)
      .post("/api/bookings")
      .send({ slotId: offerId, userId: "650000000000000000000003" });
    expect(bookingRes.status).to.equal(201);
    expect(findOffer(offerId).status).to.equal("HELD");

    const cancelRes = await request(app)
      .put(`/api/bookings/${bookingRes.body._id}/cancel`)
      .send();
    expect(cancelRes.status).to.equal(200);
    expect(cancelRes.body).to.have.property("bookingStatus", "CANCELLED");
    expect(findOffer(offerId).status).to.equal("AVAILABLE");
    expect(offerCalls.some((c) => c.action === "release" && c.id === offerId)).to.equal(true);
  });
});
