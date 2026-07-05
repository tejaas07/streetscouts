import mongoose from "mongoose";

const slotSchema = new mongoose.Schema(
  {
    stationId: { type: mongoose.Schema.Types.ObjectId, ref: "Station", required: true },
    // Optional link to an offer-management offer. When a slot is booked, the
    // booking reserves/confirms/releases this offer over REST.
    offerId: { type: String, default: null },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    offeredPrice: { type: Number, required: true, min: 0 },
    slotStatus: {
      type: String,
      enum: ["OPEN", "RESERVED", "CANCELLED", "EXPIRED"],
      default: "OPEN",
      required: true,
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

slotSchema.pre("save", function () {
  if (this.startTime >= this.endTime) {
    throw new Error("startTime must be earlier than endTime");
  }
});

const Slot = mongoose.model("Slot", slotSchema);

export default Slot;
