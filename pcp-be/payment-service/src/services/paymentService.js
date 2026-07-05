import Payment from "../models/Payment.js";
import bookingClient from "../clients/bookingClient.js";

const BOOKING_SERVICE_URL =
  process.env.BOOKING_SERVICE_URL || "http://localhost:3005/api/bookings";

const putWithRetry = async (url, attempts = 3, delay = 300) => {
  let lastError;

  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
      });

      // Handle idempotent case
      if (response.status === 409) {
        const body = await response.json();

        if (
          body.error?.includes("already exists") ||
          body.message?.includes("already exists")
        ) {
          return {
            success: true,
            alreadyExists: true,
          };
        }
      }

      if (!response.ok) {
        const body = await response.text();

        const error = new Error(body || `HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }

      return await response.json();
    } catch (err) {
      lastError = err;

      // Don't retry client errors
      if (err.status && err.status < 500) {
        break;
      }

      if (i < attempts - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, delay * Math.pow(2, i)),
        );
      }
    }
  }

  throw lastError;
};

export const create = async (paymentData) => {
  const bookingStatus = await bookingClient.getBookingStatus(
    paymentData.bookingId.toString(),
  );

  console.log(bookingStatus, paymentData);

  if (!bookingStatus) {
    console.log(`No booking for id ${bookingStatus._id}`);
    throw new Error(`No booking for id ${bookingStatus._id}`);
  }

  if (bookingStatus.bookingStatus == "CONFIRMED") {
    console.log(
      `Payment already completed for booking ${bookingStatus._id ? bookingStatus._id : ""}`,
    );

    throw new Error(
      `Payment already completed for booking ${bookingStatus._id}`,
    );
  }

  const payment = await Payment.create({
    ...paymentData,
    paymentStatus: "SUCCESS",
    transactionId: `TXN-${Date.now()}`,
  });

  // A successful payment confirms its booking (best-effort — a failure here does
  // not undo the payment, it is surfaced in the logs for reconciliation).
  if (payment.paymentStatus === "SUCCESS" && payment.bookingId) {
    await bookingClient.confirmBooking(payment.bookingId.toString());
  }

  return payment;
};

export const findAll = async () => {
  return await Payment.find();
};

export const findById = async (id) => {
  const payment = await Payment.findById(id);

  if (!payment) {
    throw new Error("Payment not found");
  }

  return payment;
};

export const update = async (id, paymentData) => {
  const payment = await Payment.findByIdAndUpdate(id, paymentData, {
    new: true,
    runValidators: true,
  });

  if (!payment) {
    throw new Error("Payment not found");
  }

  return payment;
};

export const remove = async (id) => {
  const payment = await Payment.findByIdAndDelete(id);

  if (!payment) {
    throw new Error("Payment not found");
  }

  return {
    message: "Payment deleted successfully",
  };
};
