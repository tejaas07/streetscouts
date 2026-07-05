import asyncHandler from "../middleware/asyncHandler.js";
import * as offerService from "../services/offerService.js";

export const createOffer = asyncHandler(async (req, res) => {
  const offer = await offerService.createOffer(req.body);
  res.status(201).json(offer);
});

export const getOffers = asyncHandler(async (req, res) => {
  const offers = await offerService.listOffers(req.query);
  res.status(200).json(offers);
});

export const getOfferById = asyncHandler(async (req, res) => {
  const offer = await offerService.getOfferById(req.params.id);
  res.status(200).json(offer);
});

export const updateOffer = asyncHandler(async (req, res) => {
  const offer = await offerService.updateOffer(req.params.id, req.body);
  res.status(200).json(offer);
});

export const deleteOffer = asyncHandler(async (req, res) => {
  const result = await offerService.deleteOffer(req.params.id);
  res.status(200).json(result);
});

export const reserveOffer = asyncHandler(async (req, res) => {
  const offer = await offerService.reserveOffer(req.params.id, req.body);
  res.status(200).json(offer);
});

export const confirmOffer = asyncHandler(async (req, res) => {
  const offer = await offerService.confirmOffer(req.params.id, req.body);
  res.status(200).json(offer);
});

export const releaseOffer = asyncHandler(async (req, res) => {
  const offer = await offerService.releaseOffer(req.params.id, req.body);
  res.status(200).json(offer);
});
