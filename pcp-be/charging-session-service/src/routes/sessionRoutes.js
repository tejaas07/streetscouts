import { Router } from "express";
import { z } from "zod";
import * as sessionController from "../controllers/sessionController.js";
import { validate } from "../middleware/validate.js";

const idParam = z.object({ id: z.string().min(1) });
const bookingParam = z.object({ bookingId: z.string().min(1) });
const startBody = z.object({
  bookingId: z.string().min(1),
  stationId: z.string().min(1),
  userId: z.string().min(1),
});
const listQuery = z.object({
  status: z.enum(["ACTIVE", "COMPLETED", "CANCELLED"]).optional(),
  stationId: z.string().min(1).optional(),
  bookingId: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
});

const router = Router();

router.get("/", validate({ query: listQuery }), sessionController.listSessions);
router.post("/start", validate({ body: startBody }), sessionController.startSession);
router.put("/:id/end", validate({ params: idParam }), sessionController.endSession);
router.put("/:id/cancel", validate({ params: idParam }), sessionController.cancelSession);
router.get("/:id", validate({ params: idParam }), sessionController.getSession);
router.get(
  "/booking/:bookingId",
  validate({ params: bookingParam }),
  sessionController.getByBooking
);

export default router;
