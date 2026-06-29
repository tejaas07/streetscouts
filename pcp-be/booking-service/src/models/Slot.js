import mongoose from "mongoose";

const slotSchema = new mongoose.Schema(
  {
    stationId: { type: mongoose.Schema.Types.ObjectId, ref: "Station", required: true },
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
