import Station from "../models/Station.js";
import Slot from "../models/Slot.js";

export const createStation = async (req, res) => {
  try {
    const station = await Station.create(req.body);
    res.status(201).json(station);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getStations = async (req, res) => {
  try {
    const stations = await Station.find();
    res.status(200).json(stations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStationById = async (req, res) => {
  try {
    const station = await Station.findById(req.params.id);
    if (!station) return res.status(404).json({ message: "Station not found" });
    res.status(200).json(station);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateStation = async (req, res) => {
  try {
    const station = await Station.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!station) return res.status(404).json({ message: "Station not found" });
    res.status(200).json(station);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteStation = async (req, res) => {
  try {
    const station = await Station.findByIdAndDelete(req.params.id);
    if (!station) return res.status(404).json({ message: "Station not found" });
    await Slot.deleteMany({ stationId: station._id });
    res.status(200).json({ message: "Station deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createSlot = async (req, res) => {
  try {
    const station = await Station.findById(req.params.id);
    if (!station) return res.status(404).json({ message: "Station not found" });

    const slot = await Slot.create({ ...req.body, stationId: station._id });
    res.status(201).json(slot);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getSlotsForStation = async (req, res) => {
  try {
    const slots = await Slot.find({ stationId: req.params.id });
    res.status(200).json(slots);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFeaturedSlots = async (req, res) => {
  try {
    const { latitude, longitude, radiusKm } = req.query;
    const now = new Date();
    const activeStations = await Station.find({ operationalStatus: "ACTIVE" });

    let filteredStations = activeStations;
    if (latitude && longitude && radiusKm) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      const radius = Number(radiusKm);
      const toRad = (value) => (value * Math.PI) / 180;
      const earthRadiusKm = 6371;

      filteredStations = activeStations.filter((station) => {
        const dLat = toRad(station.location.latitude - lat);
        const dLon = toRad(station.location.longitude - lng);
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat)) *
          Math.cos(toRad(station.location.latitude)) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = earthRadiusKm * c;
        return distance <= radius;
      });
    }

    const stationIds = filteredStations.map((station) => station._id);
    const slots = await Slot.find({
      stationId: { $in: stationIds },
      slotStatus: "OPEN",
      endTime: { $gte: now },
    })
      .sort({ startTime: 1 })
      .limit(6)
      .populate("stationId");

    const results = slots.map((slot) => ({
      slot,
      station: slot.stationId,
    }));

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const searchAvailability = async (req, res) => {
  try {
    const { from, to, connectorType, latitude, longitude, radiusKm } = req.query;

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const stationFilter = { operationalStatus: "ACTIVE" };
    if (connectorType) stationFilter.connectorType = connectorType;

    const stations = await Station.find(stationFilter);

    const filteredStations = stations.filter((station) => {
      if (!latitude || !longitude || !radiusKm) return true;
      const lat = Number(latitude);
      const lng = Number(longitude);
      const radius = Number(radiusKm);
      const toRad = (value) => (value * Math.PI) / 180;
      const earthRadiusKm = 6371;
      const dLat = toRad(station.location.latitude - lat);
      const dLon = toRad(station.location.longitude - lng);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat)) *
        Math.cos(toRad(station.location.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = earthRadiusKm * c;
      return distance <= radius;
    });

    const stationIds = filteredStations.map((station) => station._id);

    const slots = await Slot.find({
      stationId: { $in: stationIds },
      slotStatus: "OPEN",
      startTime: { $lte: fromDate },
      endTime: { $gte: toDate },
    });

    const results = slots.map((slot) => {
      const station = filteredStations.find((s) => s._id.equals(slot.stationId));
      return {
        slot,
        station,
      };
    });

    res.status(200).json(results);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
