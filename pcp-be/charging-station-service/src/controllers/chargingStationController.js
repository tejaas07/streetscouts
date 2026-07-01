import asyncHandler from "../middleware/asyncHandler.js";
import * as chargingStationService from "../services/chargingStationService.js";

export const createStation = asyncHandler(async (req, res) => {
  const station = await chargingStationService.create(req.body);
  res.status(201).json(station);
});

export const getStations = asyncHandler(async (req, res) => {
  const stations = await chargingStationService.findAll(req.query);
  res.status(200).json(stations);
});

export const getStationById = asyncHandler(async (req, res) => {
  const station = await chargingStationService.findById(req.params.id);
  res.status(200).json(station);
});

export const updateStation = asyncHandler(async (req, res) => {
  const station = await chargingStationService.update(req.params.id, req.body);
  res.status(200).json(station);
});

export const deleteStation = asyncHandler(async (req, res) => {
  const result = await chargingStationService.remove(req.params.id);
  res.status(200).json(result);
});

export const updateStationStatus = asyncHandler(async (req, res) => {
  const station = await chargingStationService.setUsageStatus(req.params.id, req.body);
  res.status(200).json(station);
});
