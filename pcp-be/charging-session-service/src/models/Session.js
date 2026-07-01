import mongoose from "mongoose";

export const SessionStatus = Object.freeze({
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
});

const sessionSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    stationId: { type: String, required: true },
    userId: { type: String, required: true },
    startTime: { type: Date, required: true, default: () => new Date() },
    endTime: { type: Date },
    status: {
      type: String,
      enum: Object.values(SessionStatus),
      required: true,
      default: SessionStatus.ACTIVE,
    },
    durationMinutes: { type: Number },
  },
  { timestamps: true }
);

sessionSchema.index({ stationId: 1 });

sessionSchema.set("toJSON", {
  versionKey: false,
  transform: (_doc, ret) => {
    const { _id, __v, ...rest } = ret;
    return { id: String(_id), ...rest };
  },
});

const Session = mongoose.model("Session", sessionSchema);

export default Session;
