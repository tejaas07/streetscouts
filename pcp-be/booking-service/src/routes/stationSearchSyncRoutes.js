import express from "express";
import {
  removeSyncedStationSearchCopy,
  syncStationSearchCopy,
} from "../controllers/stationSearchController.js";

const router = express.Router();

// Internal REST sync endpoint used by Charging Station Service to keep
// Booking/Search's local station projection up to date.
router.put("/:id", syncStationSearchCopy);
router.delete("/:id", removeSyncedStationSearchCopy);

export default router;
