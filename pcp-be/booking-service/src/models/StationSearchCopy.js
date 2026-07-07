import mongoose from "mongoose";

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, trim: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { _id: false },
);

const stationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    powerCapacityKw: { type: Number, required: true, min: 0 },
    connectorType: {
      type: String,
      enum: ["TYPE2", "CCS", "CHADEMO", "OTHER"],
      required: true,
    },
    operationalStatus: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "MAINTENANCE"],
      required: true,
      default: "ACTIVE",
    },
    isCurrentlyInUse: { type: Boolean, default: false },
    ownerId: { type: String, required: true },
    location: { type: locationSchema, required: true },
  },
  { timestamps: true, collection: "stations" },
);

const StationSearchCopy = mongoose.model("StationSearchCopy", stationSchema);

export default StationSearchCopy;
