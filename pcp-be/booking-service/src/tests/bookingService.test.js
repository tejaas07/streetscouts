import mongoose from "mongoose";
import { expect } from "chai";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";

let mongoServer;

const createStationPayload = () => ({
  name: "Test Station",
  powerCapacityKw: 50,
  connectorType: "TYPE2",
  operationalStatus: "ACTIVE",
  ownerId: "owner-123",
  location: {
    address: "123 Test Street",
    latitude: 52.52,
    longitude: 13.405,
  },
});

const createSlotPayload = (stationId, startTime, endTime) => ({
  startTime: startTime.toISOString(),
  endTime: endTime.toISOString(),
  offeredPrice: 20,
  stationId,
});

describe("Booking Service API (in-memory MongoDB)", () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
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

  it("creates a station, creates a slot, searches availability, and books a slot", async () => {
    const stationRes = await request(app).post("/api/stations").send(createStationPayload());
    expect(stationRes.status).to.equal(201);
    expect(stationRes.body).to.have.property("_id");

    const stationId = stationRes.body._id;
    const from = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
    const to = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now

    const slotRes = await request(app)
      .post(`/api/stations/${stationId}/slots`)
      .send(createSlotPayload(stationId, from, to));
    expect(slotRes.status).to.equal(201);
    expect(slotRes.body).to.have.property("_id");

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

    // confirm booking -> should trigger charging-session-service /sessions/start
    // start a mock charging-session-service receiver
    const express = (await import("express")).default;
    const csApp = express();
    csApp.use(express.json());
    let received = null;
    csApp.post("/sessions/start", (req, res) => {
      received = req.body;
      res.status(201).json({ success: true, data: { sessionId: "sess-1" } });
    });

    const srv = await new Promise((resolve) => {
      const s = csApp.listen(0, () => resolve(s));
    });
    const port = srv.address().port;
    process.env.CHARGING_SESSION_URL = `http://localhost:${port}`;


    const confirmRes = await request(app).put(`/api/bookings/${bookingRes.body._id}/confirm`).send();
    expect(confirmRes.status).to.equal(200);
    expect(confirmRes.body).to.have.property("bookingStatus", "CONFIRMED");
    // booking should contain chargingSessionId persisted from charging-session-service
    expect(confirmRes.body).to.have.property("chargingSessionId", "sess-1");

    // give some time for the internal fetch to call the mock server (redundant if synchronous)
    await new Promise((r) => setTimeout(r, 50));
    expect(received).to.be.an("object");
    expect(received).to.have.property("bookingId", bookingRes.body._id);

    srv.close();

    const cancelRes = await request(app).put(`/api/bookings/${bookingRes.body._id}/cancel`).send();
    expect(cancelRes.status).to.equal(200);
    expect(cancelRes.body).to.have.property("bookingStatus", "CANCELLED");
  });
});
