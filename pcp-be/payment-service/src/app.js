import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import paymentRoutes from "./routes/paymentRoutes.js";

const app = express();
dotenv.config();

app.use(cors());

app.use(express.json());

<<<<<<< HEAD
console.log(`Hello ${process.env.MONGO_URI}`);

=======
>>>>>>> dad96135a0ad510cea80869132b11287da9ac326
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
  });
});

<<<<<<< HEAD
app.use("/api/payments", paymentRoutes);
=======
app.use("/api/users", userRoutes);

app.use("/api/auth", authRoutes);
>>>>>>> dad96135a0ad510cea80869132b11287da9ac326

export default app;
