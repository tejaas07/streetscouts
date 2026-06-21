import express from "express";
import {
  createStation,
  getStations,
  getStationById,
  updateStation,
  deleteStation,
  createSlot,
  getSlotsForStation,
  getFeaturedSlots,
  searchAvailability,
} from "../controllers/stationController.js";

const router = express.Router();

router.post("/", createStation);
router.get("/", getStations);
router.get("/featured", getFeaturedSlots);
router.get("/search", searchAvailability);
router.get("/:id", getStationById);
router.put("/:id", updateStation);
router.delete("/:id", deleteStation);
router.post("/:id/slots", createSlot);
router.get("/:id/slots", getSlotsForStation);

export default router;
