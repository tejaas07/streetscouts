import { Router } from "express";
import { z } from "zod";
import * as statisticsController from "../controllers/statisticsController.js";
import { validate } from "../middleware/validate.js";

const stationParam = z.object({ stationId: z.string().min(1) });
const revenueQuery = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});

const router = Router();

router.get(
  "/station/:stationId",
  validate({ params: stationParam }),
  statisticsController.getStationStats
);
router.get(
  "/station/:stationId/revenue",
  validate({ params: stationParam, query: revenueQuery }),
  statisticsController.getRevenueReport
);
router.get(
  "/station/:stationId/history",
  validate({ params: stationParam }),
  statisticsController.getUsageHistory
);

export default router;
