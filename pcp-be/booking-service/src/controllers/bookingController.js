import Booking from "../models/Booking.js";
import offerClient, {
  OfferUnavailableError,
  OfferValidationError,
} from "../clients/offerClient.js";
import chargingSessionClient from "../clients/chargingSessionClient.js";

const getOfferIdFromRequest = ({ slotId, offerId }) => offerId ?? slotId;

const validateBookableOffer = (offer, offerId) => {
  if (offer.status !== "AVAILABLE") {
    throw new OfferUnavailableError(`Offer ${offerId} is not available`);
  }

  if (
    !offer.stationId ||
    !offer.timeInterval?.startTime ||
    !offer.timeInterval?.endTime ||
    offer.price?.amount === undefined
  ) {
    throw new OfferValidationError(
      `Offer ${offerId} is missing station, time interval, or price`
    );
  }
};

export const createBooking = async (req, res) => {
  try {
    const { slotId, userId, offerId: offerIdFromBody } = req.body;
    const offerId = getOfferIdFromRequest({ slotId, offerId: offerIdFromBody });

    if (!offerId) {
      return res.status(400).json({
        message:
          "offerId or slotId is required. The selected slot is an offer-backed availability.",
      });
    }

    const offer = await offerClient.getOffer(offerId);
    validateBookableOffer(offer, offerId);

    const existingBooking = await Booking.findOne({
      offerId,
      bookingStatus: { $in: ["PENDING_PAYMENT", "CONFIRMED"] },
    });
    if (existingBooking) {
      return res.status(400).json({ message: "Offer is already booked" });
    }

    const booking = await Booking.create({
      slotId: offer._id,
      stationId: offer.stationId,
      offerId: offer._id,
      userId,
      startTime: offer.timeInterval.startTime,
      endTime: offer.timeInterval.endTime,
      agreedPrice: offer.price.amount,
    });

    try {
      await offerClient.reserveOffer(offer._id, booking._id.toString());
    } catch (error) {
      await Booking.findByIdAndDelete(booking._id);
      if (error instanceof OfferUnavailableError) {
        return res
          .status(409)
          .json({ message: "Selected offer is no longer available" });
      }
      const status = error instanceof OfferValidationError ? error.status : 502;
      return res.status(status).json({ message: error.message });
    }

    res.status(201).json(booking);
  } catch (error) {
    if (error instanceof OfferUnavailableError) {
      return res.status(409).json({ message: error.message });
    }
    const status = error instanceof OfferValidationError ? error.status : 400;
    res.status(status).json({ message: error.message });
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
    if (booking.bookingStatus !== "PENDING_PAYMENT") {
      return res.status(400).json({
        message: "Only pending-payment bookings can be cancelled",
      });
    }

    if (booking.offerId) {
      await offerClient.releaseOffer(booking.offerId, booking._id.toString());
    }

    booking.bookingStatus = "CANCELLED";
    booking.cancelledAt = new Date();
    await booking.save();

    res.status(200).json(booking);
  } catch (error) {
    const status = error instanceof OfferValidationError ? error.status : 500;
    res.status(status).json({ message: error.message });
  }
};

export const confirmBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.bookingStatus === "CANCELLED") {
      return res.status(400).json({ message: "Booking is cancelled" });
    }

    if (booking.bookingStatus === "CONFIRMED") {
      return res.status(200).json(booking);
    }
    if (booking.bookingStatus !== "PENDING_PAYMENT") {
      return res.status(400).json({
        message: "Only pending-payment bookings can be confirmed",
      });
    }

    if (booking.offerId) {
      await offerClient.confirmOffer(booking.offerId, booking._id.toString());
    }

    booking.bookingStatus = "CONFIRMED";
    booking.confirmedAt = new Date();
    await booking.save();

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
    const status = error instanceof OfferValidationError ? error.status : 500;
    res.status(status).json({ message: error.message });
  }
};
