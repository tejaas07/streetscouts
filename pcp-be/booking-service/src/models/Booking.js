import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: "Slot", required: true },
    // Denormalised from the slot so statistics can filter/aggregate by station
    // without a second hop back to the slot collection.
    stationId: { type: mongoose.Schema.Types.ObjectId, ref: "Station", index: true },
    // Optional link to the offer-management offer backing this booking. When set,
    // the booking drives that offer's reserve -> confirm/release lifecycle.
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
