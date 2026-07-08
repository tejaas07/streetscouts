import express from "express";
import cors from "cors";

import stationRoutes from "./routes/stationRoutes.js";
import stationSearchSyncRoutes from "./routes/stationSearchSyncRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Booking service is running" });
});

// Health endpoint used by Consul's service check.
app.get("/health", (_req, res) => {
  res.json({ status: "OK", service: "booking-service" });
});

app.use("/api/stations", stationRoutes);
app.use("/api/internal/station-search-copies", stationSearchSyncRoutes);
app.use("/api/bookings", bookingRoutes);

export default app;
