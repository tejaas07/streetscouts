import mongoose from "mongoose";

const CONNECTOR_TYPES = ["Type_1", "Type_2", "CCS", "CHAdeMO"];
const OPERATIONAL_STATUSES = ["AVAILABLE", "OUT_OF_ORDER", "MAINTENANCE"];

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, required: [true, "Address is required"], trim: true },
    lat: {
      type: Number,
      required: [true, "Latitude is required"],
      min: [-90, "Latitude must be between -90 and 90"],
      max: [90, "Latitude must be between -90 and 90"],
    },
    lng: {
      type: Number,
      required: [true, "Longitude is required"],
      min: [-180, "Longitude must be between -180 and 180"],
      max: [180, "Longitude must be between -180 and 180"],
    },
  },
  { _id: false }
);

const chargingStationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: [true, "ownerId is required"],
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Station name is required"],
      trim: true,
      minlength: [2, "Station name must be at least 2 characters"],
    },
    location: {
      type: locationSchema,
      required: [true, "Location is required"],
    },
    connectorType: {
      type: String,
      enum: {
        values: CONNECTOR_TYPES,
        message: `connectorType must be one of: ${CONNECTOR_TYPES.join(", ")}`,
      },
      required: [true, "connectorType is required"],
    },
    operationalStatus: {
      type: String,
      enum: {
        values: OPERATIONAL_STATUSES,
        message: `operationalStatus must be one of: ${OPERATIONAL_STATUSES.join(", ")}`,
      },
      default: "AVAILABLE",
    },
    inUse: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

chargingStationSchema.index({ ownerId: 1, operationalStatus: 1 });

const ChargingStation = mongoose.model("ChargingStation", chargingStationSchema);

export { CONNECTOR_TYPES, OPERATIONAL_STATUSES };
export default ChargingStation;