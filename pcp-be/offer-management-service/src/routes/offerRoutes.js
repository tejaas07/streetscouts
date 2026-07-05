import express from "express";
import {
  createOffer,
  getOffers,
  getOfferById,
  updateOffer,
  deleteOffer,
  reserveOffer,
  confirmOffer,
  releaseOffer,
} from "../controllers/offerController.js";

const router = express.Router();

router.post("/", createOffer);
router.get("/", getOffers);
router.get("/:id", getOfferById);
router.put("/:id", updateOffer);
router.delete("/:id", deleteOffer);
router.post("/:id/reserve", reserveOffer);
router.post("/:id/confirm", confirmOffer);
router.post("/:id/release", releaseOffer);

export default router;
