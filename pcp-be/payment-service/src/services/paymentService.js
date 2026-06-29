import Payment from "../models/Payment.js";

export const create = async (paymentData) => {
  const payment = await Payment.create({
    ...paymentData,
    paymentStatus: "SUCCESS",
    transactionId: `TXN-${Date.now()}`,
  });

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
