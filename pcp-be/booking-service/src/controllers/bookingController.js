import Booking from "../models/Booking.js";
import Slot from "../models/Slot.js";

export const createBooking = async (req, res) => {
  try {
    const { slotId, userId } = req.body;

    const slot = await Slot.findById(slotId);
    if (!slot) return res.status(404).json({ message: "Slot not found" });
    if (slot.slotStatus !== "OPEN") {
      return res.status(400).json({ message: "Slot is not available" });
    }

    const existingBooking = await Booking.findOne({
      slotId,
      bookingStatus: { $in: ["PENDING_PAYMENT", "CONFIRMED"] },
    });
    if (existingBooking) {
      return res.status(400).json({ message: "Slot is already booked" });
    }

    slot.slotStatus = "RESERVED";
    await slot.save();

    const booking = await Booking.create({
      slotId,
      userId,
      startTime: slot.startTime,
      endTime: slot.endTime,
      agreedPrice: slot.offeredPrice,
    });

    res.status(201).json(booking);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getBookings = async (_req, res) => {
  try {
    const bookings = await Booking.find();
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.bookingStatus === "CANCELLED") {
      return res.status(400).json({ message: "Booking is already cancelled" });
    }

    booking.bookingStatus = "CANCELLED";
    booking.cancelledAt = new Date();
    await booking.save();

    const slot = await Slot.findById(booking.slotId);
    if (slot && slot.slotStatus === "RESERVED") {
      slot.slotStatus = "OPEN";
      await slot.save();
    }

    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const confirmBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.bookingStatus === "CANCELLED") {
      return res.status(400).json({ message: "Booking is cancelled" });
    }

    // idempotent: if already confirmed, return it
    if (booking.bookingStatus === "CONFIRMED") {
      return res.status(200).json(booking);
    }

    booking.bookingStatus = "CONFIRMED";
    booking.confirmedAt = new Date();
    await booking.save();

    // attempt to start a charging session in the charging-session-service
    const CHARGING_SESSION_URL = process.env.CHARGING_SESSION_URL || "http://charging-session-service:3007";

    try {
      const slot = await Slot.findById(booking.slotId);
      const payload = {
        bookingId: booking._id.toString(),
        stationId: slot ? slot.stationId.toString() : undefined,
        userId: booking.userId,
      };

      const resFetch = await fetch(`${CHARGING_SESSION_URL}/sessions/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!resFetch.ok) {
        // log but do not fail the confirm operation
        console.error("Failed to start charging session", await resFetch.text());
      }
    } catch (err) {
      console.error("Error calling charging-session-service:", err.message || err);
    }

    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
