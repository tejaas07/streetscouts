import mongoose from "mongoose";
import { expect } from "chai";
import request from "supertest";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";

let mongoServer;
let offerServer;
const offerCalls = [];
let offerFixtures = [];

const createStationPayload = () => ({
  name: "Test Station",
  connectorType: "TYPE2",
  operationalStatus: "ACTIVE",
  ownerId: "owner-123",
  location: {
    address: "123 Test Street",
    latitude: 52.52,
    longitude: 13.405,
  },
});

const listen = (application) =>
  new Promise((resolve) => {
    const server = application.listen(0, () => resolve(server));
  });

describe("Booking Service API (in-memory MongoDB)", () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    const offerApp = express();
    offerApp.use(express.json());
    offerApp.get("/api/offers", (req, res) => {
      let offers = offerFixtures;
      if (req.query.status) {
        offers = offers.filter((offer) => offer.status === req.query.status);
      }
      if (req.query.stationId) {
        offers = offers.filter((offer) => offer.stationId === req.query.stationId);
      }
      res.status(200).json(offers);
    });
    offerApp.get("/api/offers/:id", (req, res) => {
      const offer = offerFixtures.find((item) => item._id === req.params.id);
      if (!offer) return res.status(404).json({ message: "Offer not found" });
      res.status(200).json(offer);
    });
    offerApp.post("/api/offers/:id/:action", (req, res) => {
      offerCalls.push({ id: req.params.id, action: req.params.action, body: req.body });
      const offer = offerFixtures.find((item) => item._id === req.params.id);
      if (!offer) return res.status(404).json({ message: "Offer not found" });

      if (req.params.action === "reserve") {
        if (offer.status !== "AVAILABLE") {
          return res.status(409).json({ message: "Offer unavailable" });
        }
        offer.status = "HELD";
        offer.heldByBookingId = req.body.bookingId;
      }
      if (req.params.action === "confirm") {
        offer.status = "BOOKED";
        offer.confirmedBookingId = req.body.bookingId;
        offer.heldByBookingId = null;
      }
      if (req.params.action === "release") {
        offer.status = "AVAILABLE";
        offer.heldByBookingId = null;
      }

      res.status(200).json(offer);
    });
    offerServer = await listen(offerApp);
    process.env.OFFER_SERVICE_URL = `http://localhost:${offerServer.address().port}`;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    if (offerServer) offerServer.close();
  });

  beforeEach(async () => {
    offerFixtures = [];
    offerCalls.length = 0;
    const collections = await mongoose.connection.db.collections();
    for (const collection of collections) {
      await collection.deleteMany({});
    }
  });

  it("responds to the root health check", async () => {
    const res = await request(app).get("/");
    expect(res.status).to.equal(200);
    expect(res.body).to.have.property("success", true);
  });

  it("syncs a station search copy from charging-station shaped data", async () => {
    const stationId = new mongoose.Types.ObjectId().toString();

    const syncRes = await request(app)
      .put(`/api/internal/station-search-copies/${stationId}`)
      .send({
        name: "Synced Station",
        connectorType: "Type_2",
        operationalStatus: "AVAILABLE",
        inUse: true,
        ownerId: "owner-123",
        location: {
          address: "Synced Street 1",
          lat: 51.5175,
          lng: 7.459,
        },
      });

    expect(syncRes.status).to.equal(200);
    expect(syncRes.body).to.include({
      _id: stationId,
      name: "Synced Station",
      connectorType: "TYPE2",
      operationalStatus: "ACTIVE",
      isCurrentlyInUse: true,
    });
    expect(syncRes.body.location).to.include({
      address: "Synced Street 1",
      latitude: 51.5175,
      longitude: 7.459,
    });
  });

  it("creates a station search copy, finds offer-backed availability, and books it", async () => {
    const stationRes = await request(app).post("/api/stations").send(createStationPayload());
    expect(stationRes.status).to.equal(201);
    expect(stationRes.body).to.have.property("_id");

    const stationId = stationRes.body._id;
    const offerId = "652000000000000000000001";
    const from = new Date(Date.now() + 60 * 60 * 1000);
    const to = new Date(Date.now() + 2 * 60 * 60 * 1000);
    offerFixtures = [
      {
        _id: offerId,
        stationId,
        status: "AVAILABLE",
        timeInterval: {
          startTime: from.toISOString(),
          endTime: to.toISOString(),
        },
        price: { amount: 20, currency: "EUR" },
      },
    ];

    const slotRes = await request(app)
      .post(`/api/stations/${stationId}/slots`)
      .send({ offerId });
    expect(slotRes.status).to.equal(201);
    expect(slotRes.body).to.include({
      _id: offerId,
      offerId,
      slotStatus: "OPEN",
      offeredPrice: 20,
    });

    const searchRes = await request(app)
      .get("/api/stations/search")
      .query({
        from: from.toISOString(),
        to: to.toISOString(),
        connectorType: "TYPE2",
        latitude: 52.52,
        longitude: 13.405,
        radiusKm: 10,
      });

    expect(searchRes.status).to.equal(200);
    expect(searchRes.body).to.be.an("array");
    expect(searchRes.body).to.have.lengthOf(1);
    expect(searchRes.body[0]).to.have.property("slot");
    expect(searchRes.body[0]).to.have.property("station");

    const bookingRes = await request(app).post("/api/bookings").send({
      slotId: searchRes.body[0].slot._id,
      userId: "user-abc",
    });
    expect(bookingRes.status).to.equal(201);
    expect(bookingRes.body).to.have.property("bookingStatus", "PENDING_PAYMENT");
    expect(bookingRes.body).to.have.property("offerId", offerId);
    expect(offerCalls.some((call) => call.action === "reserve")).to.equal(true);

    const csApp = express();
    csApp.use(express.json());
    let received = null;
    csApp.post("/sessions/start", (req, res) => {
      received = req.body;
      res.status(201).json({ success: true, data: { sessionId: "sess-1" } });
    });

    const srv = await listen(csApp);
    process.env.CHARGING_SESSION_URL = `http://localhost:${srv.address().port}`;

    const confirmRes = await request(app).put(`/api/bookings/${bookingRes.body._id}/confirm`).send();
    expect(confirmRes.status).to.equal(200);
    expect(confirmRes.body).to.have.property("bookingStatus", "CONFIRMED");
    expect(confirmRes.body).to.have.property("chargingSessionId", "sess-1");
    expect(offerCalls.some((call) => call.action === "confirm")).to.equal(true);

    await new Promise((r) => setTimeout(r, 50));
    expect(received).to.be.an("object");
    expect(received).to.have.property("bookingId", bookingRes.body._id);

    srv.close();
  });
});
