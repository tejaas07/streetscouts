import { offerApi } from "@/lib/api/client";

// offer-management-service returns raw arrays/objects (no { success, data } wrap).
export const listOffers = async ({ ownerId, stationId, status } = {}) => {
  const params = {};
  if (ownerId) params.ownerId = ownerId;
  if (stationId) params.stationId = stationId;
  if (status) params.status = status;
  const response = await offerApi.get("/offers", { params });
  return Array.isArray(response.data) ? response.data : [];
};

export const createOffer = async ({
  stationId,
  ownerId,
  startTime,
  endTime,
  amount,
  currency,
}) => {
  const response = await offerApi.post("/offers", {
    stationId,
    ownerId,
    startTime,
    endTime,
    price: { amount: Number(amount), currency },
  });
  return response.data;
};

export const deleteOffer = async (offerId) => {
  const response = await offerApi.delete(`/offers/${offerId}`);
  return response.data;
};

export const OFFER_STATUSES = ["AVAILABLE", "HELD", "BOOKED", "CANCELLED"];
export const SUPPORTED_CURRENCIES = ["EUR", "USD", "GBP"];
