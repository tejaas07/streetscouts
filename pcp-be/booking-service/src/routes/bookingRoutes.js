import express from "express";
import {
  createBooking,
  getBookings,
  getBookingById,
  cancelBooking,
  confirmBooking,
} from "../controllers/bookingController.js";

const router = express.Router();

router.post("/", createBooking);
router.get("/", getBookings);
router.get("/:id", getBookingById);
router.put("/:id/cancel", cancelBooking);
router.put("/:id/confirm", confirmBooking);

export default router;
