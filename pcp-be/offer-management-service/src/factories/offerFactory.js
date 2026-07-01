import TimeInterval from "../domain/valueObjects/TimeInterval.js";
import Price from "../domain/valueObjects/Price.js";
import ApiError from "../utils/ApiError.js";

/**
 * Factory: Validates and assembles the pieces needed to create a new Offer aggregate.
 */
const buildOfferPayload = ({ stationId, ownerId, startTime, endTime, price }) => {
  if (!stationId) throw new ApiError(400, "stationId is required");
  if (!ownerId) throw new ApiError(400, "ownerId is required");
  if (!price || price.amount === undefined) {
    throw new ApiError(400, "price.amount is required");
  }

  const interval = TimeInterval.create(startTime, endTime);
  const validatedPrice = Price.create(price.amount, price.currency);

  return {
    stationId,
    ownerId,
    timeInterval: { startTime: interval.startTime, endTime: interval.endTime },
    price: { amount: validatedPrice.amount, currency: validatedPrice.currency },
    status: "AVAILABLE",
  };
};

export default buildOfferPayload;
