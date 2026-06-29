import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import paymentRoutes from "./routes/paymentRoutes.js";

const app = express();
dotenv.config();

app.use(cors());

app.use(express.json());

console.log(`Hello ${process.env.MONGO_URI}`);

app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
  });
});

app.use("/api/payments", paymentRoutes);

export default app;
