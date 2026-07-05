import mongoose from "mongoose";
import TimeInterval from "../domain/valueObjects/TimeInterval.js";
import { SUPPORTED_CURRENCIES } from "../domain/valueObjects/Price.js";

// AVAILABLE  -> open for reservation
// HELD       -> temporary hold while booking completes payment/confirmation
// BOOKED     -> hold was confirmed; slot is no longer offerable
// CANCELLED  -> owner withdrew the offer
const OFFER_STATUSES = ["AVAILABLE", "HELD", "BOOKED", "CANCELLED"];

const timeIntervalSchema = new mongoose.Schema(
  {
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
  },
  { _id: false }
);

// Sync validation hook: TimeInterval.create throws on an invalid interval, which
// Mongoose surfaces as a validation error. (Callback style is not used because
// this Mongoose version invokes validate hooks without a `next` argument.)
timeIntervalSchema.pre("validate", function enforceIntervalInvariant() {
  TimeInterval.create(this.startTime, this.endTime);
});

const priceSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: [0, "price.amount cannot be negative"] },
    currency: { type: String, required: true, enum: SUPPORTED_CURRENCIES, default: "EUR" },
  },
  { _id: false }
);

const offerSchema = new mongoose.Schema(
  {
    stationId: {
      type: String,
      required: [true, "stationId is required"],
      trim: true,
      index: true,
    },
    ownerId: {
      type: String,
      required: [true, "ownerId is required"],
      trim: true,
      index: true,
    },
    timeInterval: {
      type: timeIntervalSchema,
      required: [true, "timeInterval is required"],
    },
    price: {
      type: priceSchema,
      required: [true, "price is required"],
    },
    status: {
      type: String,
      enum: OFFER_STATUSES,
      default: "AVAILABLE",
      index: true,
    },
    heldByBookingId: { type: String, default: null },
    heldUntil: { type: Date, default: null },

    confirmedBookingId: { type: String, default: null },
  },
  { timestamps: true }
);

offerSchema.index({ stationId: 1, status: 1 });

const Offer = mongoose.model("Offer", offerSchema);

export { OFFER_STATUSES };
export default Offer;
