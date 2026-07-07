import offerRepository from "../repositories/offerRepository.js";
import buildOfferPayload from "../factories/offerFactory.js";
import chargingStationClient from "../clients/chargingStationClient.js";
import ApiError from "../utils/ApiError.js";
import logger from "../config/logger.js";

const DEFAULT_HOLD_MINUTES = Number(process.env.HOLD_DURATION_MINUTES) || 10;

const assertNoConflictingActiveOffers = async ({ stationId, startTime, endTime, excludeId = null }) => {
  const conflicts = await offerRepository.findConflictingActiveOffers({
    stationId,
    startTime,
    endTime,
    excludeId,
  });

  if (conflicts.length > 0) {
    throw new ApiError(409, "Offer overlaps with an existing active offer on the same station", {
      stationId,
      conflictingOfferId: conflicts[0]._id.toString(),
    });
  }
};

export const createOffer = async (input) => {
  const payload = buildOfferPayload(input);
  await chargingStationClient.stationExists(payload.stationId);
  await assertNoConflictingActiveOffers({
    stationId: payload.stationId,
    startTime: payload.timeInterval.startTime,
    endTime: payload.timeInterval.endTime,
  });

  const offer = await offerRepository.create(payload);
  logger.info("Created offer", { offerId: offer._id.toString(), stationId: offer.stationId });
  return offer;
};

export const listOffers = (filters) => offerRepository.findAll(filters);

export const getOfferById = async (id) => {
  const offer = await offerRepository.findById(id);
  if (!offer) throw new ApiError(404, "Offer not found");
  return offer;
};

export const updateOffer = async (id, updateData) => {
  // Deliberately not allowing status to be set through the generic update -
  // that must go through reserve/confirm/release so invariants hold.
  const { status: _status, heldByBookingId: _heldByBookingId, heldUntil: _heldUntil, confirmedBookingId: _confirmedBookingId, ...safeFields } = updateData;
  const offer = await offerRepository.updateFields(id, safeFields);
  if (!offer) throw new ApiError(404, "Offer not found");
  return offer;
};

export const deleteOffer = async (id) => {
  const offer = await offerRepository.deleteById(id);
  if (!offer) throw new ApiError(404, "Offer not found");
  return { message: "Offer deleted successfully" };
};

const reclaimIfExpired = async (id) => {
  const reclaimed = await offerRepository.atomicTransition({
    id,
    fromStatuses: ["HELD"],
    extraMatch: { heldUntil: { $lt: new Date() } },
    set: { status: "AVAILABLE" },
    unset: { heldByBookingId: "", heldUntil: "" },
  });
  return Boolean(reclaimed);
};

export const reserveOffer = async (id, { bookingId, holdMinutes }) => {
  if (!bookingId) throw new ApiError(400, "bookingId is required to reserve an offer");

  const current = await offerRepository.findById(id);
  if (!current) throw new ApiError(404, "Offer not found");

  await assertNoConflictingActiveOffers({
    stationId: current.stationId,
    startTime: current.timeInterval.startTime,
    endTime: current.timeInterval.endTime,
    excludeId: current._id,
  });

  const heldUntil = new Date(Date.now() + (holdMinutes || DEFAULT_HOLD_MINUTES) * 60000);

  let updated = await offerRepository.atomicTransition({
    id,
    fromStatuses: ["AVAILABLE"],
    set: { status: "HELD", heldByBookingId: bookingId, heldUntil },
  });

  if (updated) {
    logger.info("Offer reserved", { offerId: id, bookingId, heldUntil });
    return updated;
  }

  if (current.status === "HELD" && current.heldByBookingId === bookingId) {
    updated = await offerRepository.atomicTransition({
      id,
      fromStatuses: ["HELD"],
      extraMatch: { heldByBookingId: bookingId },
      set: { heldUntil },
    });
    return updated || current;
  }

  if (current.status === "HELD" && (await reclaimIfExpired(id))) {
    return reserveOffer(id, { bookingId, holdMinutes });
  }

  throw new ApiError(409, "Offer is not available for reservation", { currentStatus: current.status });
};

export const confirmOffer = async (id, { bookingId }) => {
  if (!bookingId) throw new ApiError(400, "bookingId is required to confirm an offer");

  const current = await offerRepository.findById(id);
  if (!current) throw new ApiError(404, "Offer not found");

  if (current.status === "BOOKED" && current.confirmedBookingId === bookingId) {
    return current;
  }

  // No heldUntil check: the hold window only governs whether *another* booking
  // may reclaim the offer. As long as it is still HELD by this booking (nobody
  // reclaimed it), the owning booking may confirm even past the window.
  const updated = await offerRepository.atomicTransition({
    id,
    fromStatuses: ["HELD"],
    extraMatch: { heldByBookingId: bookingId },
    set: { status: "BOOKED", confirmedBookingId: bookingId },
    unset: { heldByBookingId: "", heldUntil: "" },
  });

  if (!updated) {
    throw new ApiError(
      409,
      "Offer cannot be confirmed - hold missing or owned by another booking",
      { currentStatus: current.status }
    );
  }

  logger.info("Offer confirmed", { offerId: id, bookingId });
  return updated;
};

export const releaseOffer = async (id, { bookingId }) => {
  if (!bookingId) throw new ApiError(400, "bookingId is required to release an offer");

  const updated = await offerRepository.atomicTransition({
    id,
    fromStatuses: ["HELD"],
    extraMatch: { heldByBookingId: bookingId },
    set: { status: "AVAILABLE" },
    unset: { heldByBookingId: "", heldUntil: "" },
  });

  if (!updated) {
    const current = await offerRepository.findById(id);
    if (!current) throw new ApiError(404, "Offer not found");
    if (current.status === "AVAILABLE") return current;
    throw new ApiError(409, "Offer cannot be released - not currently held by this booking", {
      currentStatus: current.status,
    });
  }

  logger.info("Offer released", { offerId: id, bookingId });
  return updated;
};
