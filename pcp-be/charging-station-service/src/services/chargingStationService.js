import ChargingStation from "../models/ChargingStation.js";
import ApiError from "../utils/ApiError.js";
import logger from "../config/logger.js";
import {
  deleteStationSearchCopy,
  syncStationSearchCopy,
} from "../clients/bookingSearchClient.js";

export const create = async (stationData) => {
  const station = await ChargingStation.create(stationData);
  logger.info("Created charging station", { stationId: station._id.toString() });
  await syncStationSearchCopy(station);
  return station;
};

export const findAll = async (filters = {}) => {
  const allowedFilters = ["ownerId", "operationalStatus", "connectorType"];
  const query = Object.fromEntries(
    Object.entries(filters).filter(([key]) => allowedFilters.includes(key))
  );

  return ChargingStation.find(query).sort({ createdAt: -1 });
};

export const findById = async (id) => {
  const station = await ChargingStation.findById(id);
  if (!station) {
    throw new ApiError(404, "Charging station not found");
  }
  return station;
};

export const update = async (id, updateData) => {
  const station = await ChargingStation.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });
  if (!station) {
    throw new ApiError(404, "Charging station not found");
  }
  logger.info("Updated charging station", { stationId: id });
  await syncStationSearchCopy(station);
  return station;
};

export const remove = async (id) => {
  const station = await ChargingStation.findByIdAndDelete(id);
  if (!station) {
    throw new ApiError(404, "Charging station not found");
  }
  logger.info("Deleted charging station", { stationId: id });
  await deleteStationSearchCopy(station._id.toString());
  return { message: "Charging station deleted successfully" };
};

export const setUsageStatus = async (id, { inUse, operationalStatus }) => {
  const patch = {};
  if (typeof inUse === "boolean") patch.inUse = inUse;
  if (operationalStatus) patch.operationalStatus = operationalStatus;

  if (Object.keys(patch).length === 0) {
    throw new ApiError(400, "Provide at least one of: inUse (boolean), operationalStatus");
  }

  const station = await ChargingStation.findByIdAndUpdate(id, patch, {
    new: true,
    runValidators: true,
  });
  if (!station) {
    throw new ApiError(404, "Charging station not found");
  }
  logger.info("Updated charging station usage status", { stationId: id, patch });
  await syncStationSearchCopy(station);
  return station;
};
