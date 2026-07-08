import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();
dotenv.config();

app.use(cors());

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
  });
});

// Health endpoint used by Consul's service check.
app.get("/health", (req, res) => {
  res.json({ status: "OK", service: "user-service" });
});

app.use("/api/users", userRoutes);

app.use("/api/auth", authRoutes);

export default app;
