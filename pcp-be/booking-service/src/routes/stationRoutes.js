import express from "express";
import {
  createStationSearchCopy,
  getStationSearchCopies,
  getStationSearchCopyById,
  updateStationSearchCopy,
  deleteStationSearchCopy,
  createSlot,
  getSlotsForStation,
  getFeaturedSlots,
  searchAvailability,
} from "../controllers/stationSearchController.js";

const router = express.Router();

// These /stations routes expose Booking/Search's local station search copy.
// Charging Station Service remains the authoritative owner of station profiles.
router.post("/", createStationSearchCopy);
router.get("/", getStationSearchCopies);
router.get("/featured", getFeaturedSlots);
router.get("/search", searchAvailability);
router.get("/:id", getStationSearchCopyById);
router.put("/:id", updateStationSearchCopy);
router.delete("/:id", deleteStationSearchCopy);
// Slots returned here are offer-backed search projections, not Booking-owned
// availability records.
router.post("/:id/slots", createSlot);
router.get("/:id/slots", getSlotsForStation);

export default router;
