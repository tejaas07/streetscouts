import {
  create,
  findAll,
  findById,
  update,
  remove,
  findByUserId,
} from "../services/paymentService.js";

export const createPayment = async (req, res) => {
  try {
    const payment = await create(req.body);

    res.status(201).json(payment);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const getPayments = async (_req, res) => {
  try {
    const payments = await findAll();

    res.status(200).json(payments);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const getPaymentById = async (req, res) => {
  try {
    const payment = await findById(req.params.id);

    res.status(200).json(payment);
  } catch (error) {
    res.status(404).json({
      message: error.message,
    });
  }
};

export const getPaymentByUserId = async (req, res) => {
  try {
    const payment = await findByUserId(req.params.id);

    res.status(200).json(payment);
  } catch (error) {
    res.status(404).json({
      message: error.message,
    });
  }
};

export const updatePayment = async (req, res) => {
  try {
    const payment = await update(req.params.id, req.body);

    res.status(200).json(payment);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const deletePayment = async (req, res) => {
  try {
    const result = await remove(req.params.id);

    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({
      message: error.message,
    });
  }
};
