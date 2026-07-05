import mongoose from "mongoose";
import { expect } from "chai";
import request from "supertest";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";

// Exercises the inter-service wiring: booking -> offer (reserve/confirm/release)
// and booking -> charging-session (start), plus stationId denormalisation and
// the GET /api/bookings station filter that statistics-service relies on.

let mongoServer;
let offerServer;
let sessionServer;
const offerCalls = [];
let sessionBody = null;
let offerFixture = null;

const OFFER_ID = "652000000000000000000001";

const listen = (application) =>
  new Promise((resolve) => {
    const server = application.listen(0, () => resolve(server));
  });

describe("Booking inter-service flow", () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    const offerApp = express();
    offerApp.use(express.json());
    offerApp.get("/api/offers/:id", (req, res) => {
      if (req.params.id !== OFFER_ID || !offerFixture) {
        return res.status(404).json({ message: "Offer not found" });
      }
      res.status(200).json(offerFixture);
    });
    offerApp.post("/api/offers/:id/:action", (req, res) => {
      offerCalls.push({
        id: req.params.id,
        action: req.params.action,
        body: req.body,
      });
      res.status(200).json({ status: req.params.action.toUpperCase() });
    });
    offerServer = await listen(offerApp);
    process.env.OFFER_SERVICE_URL = `http://localhost:${offerServer.address().port}`;

    const sessionApp = express();
    sessionApp.use(express.json());
    sessionApp.post("/sessions/start", (req, res) => {
      sessionBody = req.body;
      // Real charging-session-service shape: { success, data: { id, ... } }.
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

  it("reserves, confirms and releases the linked offer across the booking lifecycle", async () => {
    const stationRes = await request(app)
      .post("/api/stations")
      .send({
        name: "Flow Station",
        powerCapacityKw: 50,
        connectorType: "CCS",
        operationalStatus: "ACTIVE",
        ownerId: "650000000000000000000001",
        location: { address: "1 Test St", latitude: 51.5, longitude: 7.46 },
      });
    expect(stationRes.status).to.equal(201);
    const stationId = stationRes.body._id;
    const offerStart = new Date(Date.now() + 3600000).toISOString();
    const offerEnd = new Date(Date.now() + 7200000).toISOString();
    offerFixture = {
      _id: OFFER_ID,
      stationId,
      status: "AVAILABLE",
      timeInterval: { startTime: offerStart, endTime: offerEnd },
      price: { amount: 12.5, currency: "EUR" },
    };

    const mismatchedSlotRes = await request(app)
      .post(`/api/stations/${stationId}/slots`)
      .send({
        offerId: OFFER_ID,
        offeredPrice: 99,
        startTime: offerStart,
        endTime: offerEnd,
      });
    expect(mismatchedSlotRes.status).to.equal(400);

    const slotRes = await request(app)
      .post(`/api/stations/${stationId}/slots`)
      .send({
        offerId: OFFER_ID,
      });
    expect(slotRes.status).to.equal(201);
    expect(new Date(slotRes.body.startTime).toISOString()).to.equal(offerStart);
    expect(new Date(slotRes.body.endTime).toISOString()).to.equal(offerEnd);
    expect(slotRes.body.offeredPrice).to.equal(12.5);

    // Create booking -> should inherit offerId + stationId and reserve the offer.
    const bookingRes = await request(app)
      .post("/api/bookings")
      .send({ slotId: slotRes.body._id, userId: "650000000000000000000002" });
    expect(bookingRes.status).to.equal(201);
    expect(bookingRes.body).to.have.property("stationId", stationId);
    expect(bookingRes.body).to.have.property("offerId", OFFER_ID);

    const bookingId = bookingRes.body._id;
    expect(offerCalls).to.deep.include({
      id: OFFER_ID,
      action: "reserve",
      body: { bookingId },
    });

    // Statistics-style query: filter bookings by station.
    const listRes = await request(app)
      .get("/api/bookings")
      .query({ stationId });
    expect(listRes.status).to.equal(200);
    expect(listRes.body).to.have.lengthOf(1);
    expect(listRes.body[0]._id).to.equal(bookingId);

    // Confirm -> confirms the offer and starts a charging session (real id shape).
    const confirmRes = await request(app)
      .put(`/api/bookings/${bookingId}/confirm`)
      .send();
    expect(confirmRes.status).to.equal(200);
    expect(confirmRes.body).to.have.property("bookingStatus", "CONFIRMED");
    expect(confirmRes.body).to.have.property("chargingSessionId", "sess-9");
    expect(sessionBody).to.have.property("bookingId", bookingId);
    expect(sessionBody).to.have.property("stationId", stationId);
    expect(
      offerCalls.some((c) => c.action === "confirm" && c.id === OFFER_ID),
    ).to.equal(true);

    // Cancel -> releases the offer.
    const cancelRes = await request(app)
      .put(`/api/bookings/${bookingId}/cancel`)
      .send();
    expect(cancelRes.status).to.equal(200);
    expect(cancelRes.body).to.have.property("bookingStatus", "CANCELLED");
    expect(
      offerCalls.some((c) => c.action === "release" && c.id === OFFER_ID),
    ).to.equal(true);
  });
});
