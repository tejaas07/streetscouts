import { Schema, model, HydratedDocument } from "mongoose";
import { SessionStatus } from "../types/session.types.js";

export interface ISession {
  bookingId: string;
  stationId: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  status: SessionStatus;
  durationMinutes?: number;
  createdAt: Date;
  updatedAt: Date;
}

export type SessionDocument = HydratedDocument<ISession>;

const sessionSchema = new Schema<ISession>(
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

export const Session = model<ISession>("Session", sessionSchema);
