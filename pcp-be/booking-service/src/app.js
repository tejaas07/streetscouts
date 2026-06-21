import express from "express";
import cors from "cors";

import stationRoutes from "./routes/stationRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Booking service is running" });
});

app.use("/api/stations", stationRoutes);
app.use("/api/bookings", bookingRoutes);

export default app;
