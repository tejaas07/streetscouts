import StationSearchCopy from "../models/StationSearchCopy.js";
import offerClient, { OfferValidationError } from "../clients/offerClient.js";

const sameInstant = (left, right) => {
  if (!left || !right) return false;
  return new Date(left).getTime() === new Date(right).getTime();
};

const hasDifferentProvidedInstant = (provided, expected) =>
  provided !== undefined && !sameInstant(provided, expected);

const hasDifferentProvidedPrice = (provided, expected) =>
  provided !== undefined && Number(provided) !== Number(expected);

const offerStatusToSlotStatus = (status) => {
  if (status === "AVAILABLE") return "OPEN";
  if (status === "HELD" || status === "BOOKED") return "RESERVED";
  if (status === "CANCELLED") return "CANCELLED";
  return "EXPIRED";
};

const CONNECTOR_TYPE_MAP = {
  Type_1: "OTHER",
  Type_2: "TYPE2",
  CCS: "CCS",
  CHAdeMO: "CHADEMO",
  TYPE2: "TYPE2",
  CHADEMO: "CHADEMO",
  OTHER: "OTHER",
};

const OPERATIONAL_STATUS_MAP = {
  AVAILABLE: "ACTIVE",
  ACTIVE: "ACTIVE",
  OUT_OF_ORDER: "INACTIVE",
  INACTIVE: "INACTIVE",
  MAINTENANCE: "MAINTENANCE",
};

const toStationSearchCopyPayload = (input) => ({
  name: input.name,
  connectorType: CONNECTOR_TYPE_MAP[input.connectorType] ?? "OTHER",
  operationalStatus: OPERATIONAL_STATUS_MAP[input.operationalStatus] ?? "ACTIVE",
  isCurrentlyInUse: Boolean(input.isCurrentlyInUse ?? input.inUse ?? false),
  ownerId: input.ownerId,
  location: {
    address: input.location?.address,
    latitude: input.location?.latitude ?? input.location?.lat,
    longitude: input.location?.longitude ?? input.location?.lng,
  },
});

const slotProjectionFromOffer = (offer) => ({
  _id: offer._id,
  stationId: offer.stationId,
  offerId: offer._id,
  startTime: offer.timeInterval?.startTime,
  endTime: offer.timeInterval?.endTime,
  offeredPrice: offer.price?.amount,
  slotStatus: offerStatusToSlotStatus(offer.status),
  createdAt: offer.createdAt,
  updatedAt: offer.updatedAt,
  source: "OFFER",
});

const toRad = (value) => (value * Math.PI) / 180;

const distanceKm = (station, latitude, longitude) => {
  const earthRadiusKm = 6371;
  const dLat = toRad(station.location.latitude - latitude);
  const dLon = toRad(station.location.longitude - longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(latitude)) *
      Math.cos(toRad(station.location.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

const filterByDistance = (stations, latitude, longitude, radiusKm) => {
  if (!latitude || !longitude || !radiusKm) return stations;

  const lat = Number(latitude);
  const lng = Number(longitude);
  const radius = Number(radiusKm);

  return stations.filter((station) => distanceKm(station, lat, lng) <= radius);
};

const offerCoversWindow = (offer, fromDate, toDate) => {
  const startTime = new Date(offer.timeInterval?.startTime);
  const endTime = new Date(offer.timeInterval?.endTime);
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    return false;
  }

  if (fromDate && toDate) {
    return startTime <= fromDate && endTime >= toDate;
  }
  if (fromDate) {
    return endTime >= fromDate;
  }
  return true;
};

const getOfferBackedResults = async (stations, options = {}) => {
  const stationById = new Map(
    stations.map((station) => [station._id.toString(), station])
  );

  const offers = await offerClient.listOffers({ status: "AVAILABLE" });
  const results = offers
    .filter((offer) => stationById.has(String(offer.stationId)))
    .filter((offer) =>
      offerCoversWindow(offer, options.fromDate, options.toDate)
    )
    .sort(
      (left, right) =>
        new Date(left.timeInterval?.startTime).getTime() -
        new Date(right.timeInterval?.startTime).getTime()
    )
    .map((offer) => ({
      slot: slotProjectionFromOffer(offer),
      station: stationById.get(String(offer.stationId)),
    }));

  return options.limit ? results.slice(0, options.limit) : results;
};

const buildSlotProjection = async (station, input) => {
  if (!input.offerId) {
    throw new OfferValidationError(
      "offerId is required because availability is managed by Offer Management Service"
    );
  }

  const offer = await offerClient.getOffer(input.offerId);
  if (offer.status !== "AVAILABLE") {
    throw new OfferValidationError(
      `Offer ${input.offerId} is not available for slot publication`
    );
  }
  if (String(offer.stationId) !== station._id.toString()) {
    throw new OfferValidationError(
      "Linked offer belongs to a different station"
    );
  }

  const offerStart = offer.timeInterval?.startTime;
  const offerEnd = offer.timeInterval?.endTime;
  const offerPrice = offer.price?.amount;

  if (!offerStart || !offerEnd || offerPrice === undefined) {
    throw new OfferValidationError(
      "Linked offer is missing time interval or price"
    );
  }
  if (hasDifferentProvidedInstant(input.startTime, offerStart)) {
    throw new OfferValidationError(
      "Slot startTime must match linked offer startTime"
    );
  }
  if (hasDifferentProvidedInstant(input.endTime, offerEnd)) {
    throw new OfferValidationError(
      "Slot endTime must match linked offer endTime"
    );
  }
  if (hasDifferentProvidedPrice(input.offeredPrice, offerPrice)) {
    throw new OfferValidationError(
      "Slot offeredPrice must match linked offer price"
    );
  }

  return slotProjectionFromOffer(offer);
};

// The Booking service stores a station search copy for map and availability
// queries only. Charging Station Management remains the source of truth for the
// physical station profile, ownership, and station lifecycle.
export const createStationSearchCopy = async (req, res) => {
  try {
    const station = await StationSearchCopy.create(req.body);
    res.status(201).json(station);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getStationSearchCopies = async (req, res) => {
  try {
    const stations = await StationSearchCopy.find();
    res.status(200).json(stations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStationSearchCopyById = async (req, res) => {
  try {
    const station = await StationSearchCopy.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ message: "Station search copy not found" });
    }
    res.status(200).json(station);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateStationSearchCopy = async (req, res) => {
  try {
    const station = await StationSearchCopy.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );
    if (!station) {
      return res.status(404).json({ message: "Station search copy not found" });
    }
    res.status(200).json(station);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteStationSearchCopy = async (req, res) => {
  try {
    const station = await StationSearchCopy.findByIdAndDelete(req.params.id);
    if (!station) {
      return res.status(404).json({ message: "Station search copy not found" });
    }
    res.status(200).json({ message: "Station search copy deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const syncStationSearchCopy = async (req, res) => {
  try {
    const station = await StationSearchCopy.findByIdAndUpdate(
      req.params.id,
      toStationSearchCopyPayload(req.body),
      {
        new: true,
        runValidators: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json(station);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const removeSyncedStationSearchCopy = async (req, res) => {
  try {
    await StationSearchCopy.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Station search copy deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createSlot = async (req, res) => {
  try {
    const station = await StationSearchCopy.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ message: "Station search copy not found" });
    }

    const slot = await buildSlotProjection(station, req.body);
    res.status(201).json(slot);
  } catch (error) {
    const status = error instanceof OfferValidationError ? error.status : 400;
    res.status(status).json({ message: error.message });
  }
};

export const getSlotsForStation = async (req, res) => {
  try {
    const station = await StationSearchCopy.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ message: "Station search copy not found" });
    }

    const offers = await offerClient.listOffers({ stationId: req.params.id });
    res.status(200).json(offers.map(slotProjectionFromOffer));
  } catch (error) {
    const status = error instanceof OfferValidationError ? error.status : 500;
    res.status(status).json({ message: error.message });
  }
};

export const getFeaturedSlots = async (req, res) => {
  try {
    const { latitude, longitude, radiusKm } = req.query;
    const now = new Date();
    const activeStations = await StationSearchCopy.find({
      operationalStatus: "ACTIVE",
    });
    const filteredStations = filterByDistance(
      activeStations,
      latitude,
      longitude,
      radiusKm
    );

    const results = await getOfferBackedResults(filteredStations, {
      fromDate: now,
      limit: 6,
    });

    res.status(200).json(results);
  } catch (error) {
    const status = error instanceof OfferValidationError ? error.status : 500;
    res.status(status).json({ message: error.message });
  }
};

export const searchAvailability = async (req, res) => {
  try {
    const { from, to, connectorType, latitude, longitude, radiusKm } = req.query;

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
      return res.status(400).json({ message: "from and to must be valid dates" });
    }

    const stationFilter = { operationalStatus: "ACTIVE" };
    if (connectorType) stationFilter.connectorType = connectorType;

    const stations = await StationSearchCopy.find(stationFilter);
    const filteredStations = filterByDistance(
      stations,
      latitude,
      longitude,
      radiusKm
    );

    const results = await getOfferBackedResults(filteredStations, {
      fromDate,
      toDate,
    });

    res.status(200).json(results);
  } catch (error) {
    const status = error instanceof OfferValidationError ? error.status : 400;
    res.status(status).json({ message: error.message });
  }
};
