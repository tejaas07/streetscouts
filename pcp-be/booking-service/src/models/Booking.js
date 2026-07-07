import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    // API-compatible name for the selected availability. In the current
    // architecture this is the offer-backed availability id from Offer
    // Management, not a Booking-owned slot aggregate.
    slotId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // Denormalised from the offer so statistics can filter/aggregate by station
    // without a second hop back to Offer Management.
    stationId: { type: mongoose.Schema.Types.ObjectId, ref: "StationSearchCopy", index: true },
    // Link to the authoritative offer backing this booking. Booking drives that
    // offer's reserve -> confirm/release lifecycle over REST.
    offerId: { type: String, default: null },
    userId: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    agreedPrice: { type: Number, required: true, min: 0 },
    bookingStatus: {
      type: String,
      enum: ["PENDING_PAYMENT", "CONFIRMED", "CANCELLED", "COMPLETED", "EXPIRED"],
      default: "PENDING_PAYMENT",
      required: true,
    },
    createdAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date },
    cancelledAt: { type: Date },
    chargingSessionId: { type: String },
  },
  { timestamps: true },
);

bookingSchema.pre("save", function () {
  if (this.startTime >= this.endTime) {
    throw new Error("startTime must be earlier than endTime");
  }
});

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
