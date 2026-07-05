import Booking from "../models/Booking.js";
import Slot from "../models/Slot.js";
import offerClient, { OfferUnavailableError } from "../clients/offerClient.js";
import chargingSessionClient from "../clients/chargingSessionClient.js";

export const createBooking = async (req, res) => {
  try {
    const { slotId, userId, offerId: offerIdFromBody } = req.body;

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

    // A booking may explicitly reference an offer, otherwise inherit the one the
    // slot was published from (if any).
    const offerId = offerIdFromBody ?? slot.offerId ?? null;

    slot.slotStatus = "RESERVED";
    await slot.save();

    let booking;
    try {
      booking = await Booking.create({
        slotId,
        stationId: slot.stationId,
        offerId,
        userId,
        startTime: slot.startTime,
        endTime: slot.endTime,
        agreedPrice: slot.offeredPrice,
      });
    } catch (error) {
      // Roll the slot back so a failed create does not strand it as RESERVED.
      slot.slotStatus = "OPEN";
      await slot.save();
      throw error;
    }

    // Hold the linked offer for the duration of the payment window.
    if (offerId) {
      try {
        await offerClient.reserveOffer(offerId, booking._id.toString());
      } catch (error) {
        if (error instanceof OfferUnavailableError) {
          await Booking.findByIdAndDelete(booking._id);
          slot.slotStatus = "OPEN";
          await slot.save();
          return res
            .status(409)
            .json({ message: "Selected offer is no longer available" });
        }
        console.error("Could not reserve offer (continuing):", error.message);
      }
    }

    res.status(201).json(booking);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getBookings = async (req, res) => {
  try {
    const { stationId, userId, status, from, to } = req.query;

    const query = {};
    if (stationId) query.stationId = stationId;
    if (userId) query.userId = userId;
    if (status) query.bookingStatus = status;
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    const bookings = await Booking.find(query).sort({ createdAt: -1 });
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

    // Release the offer hold so the slot can be offered again.
    if (booking.offerId) {
      try {
        await offerClient.releaseOffer(booking.offerId, booking._id.toString());
      } catch (error) {
        console.error("Could not release offer:", error.message);
      }
    }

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

    // Idempotent: confirming an already-confirmed booking is a no-op.
    if (booking.bookingStatus === "CONFIRMED") {
      return res.status(200).json(booking);
    }

    booking.bookingStatus = "CONFIRMED";
    booking.confirmedAt = new Date();
    await booking.save();

    // Turn the offer hold into a firm booking (best-effort).
    if (booking.offerId) {
      try {
        await offerClient.confirmOffer(booking.offerId, booking._id.toString());
      } catch (error) {
        console.error("Could not confirm offer:", error.message);
      }
    }

    // Kick off the charging session (best-effort).
    try {
      const sessionId = await chargingSessionClient.startSession({
        bookingId: booking._id.toString(),
        stationId: booking.stationId ? booking.stationId.toString() : undefined,
        userId: booking.userId,
      });
      if (sessionId) {
        booking.chargingSessionId = sessionId;
        await booking.save();
      }
    } catch (error) {
      console.error("Could not create charging session:", error.message);
    }

    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
