import express from "express";

import {
  createPayment,
  getPayments,
  getPaymentById,
  updatePayment,
  deletePayment,
  getPaymentByUserId,
} from "../controllers/paymentController.js";

const router = express.Router();

router.post("/", createPayment);

router.get("/", getPayments);

router.get("/:id", getPaymentById);

router.get("/user/:id", getPaymentByUserId);

router.put("/:id", updatePayment);

router.delete("/:id", deletePayment);

export default router;
