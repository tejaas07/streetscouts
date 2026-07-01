import Offer from "../models/Offer.js";

const findById = (id) => Offer.findById(id);

const findAll = (filters = {}) => {
  const allowedFilters = ["stationId", "ownerId", "status"];
  const query = Object.fromEntries(
    Object.entries(filters).filter(([key]) => allowedFilters.includes(key))
  );
  return Offer.find(query).sort({ "timeInterval.startTime": 1 });
};

const create = (payload) => Offer.create(payload);

const updateFields = (id, updateData) =>
  Offer.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

const deleteById = (id) => Offer.findByIdAndDelete(id);

const atomicTransition = async ({ id, fromStatuses, extraMatch = {}, set, unset }) => {
  const filter = { _id: id, status: { $in: fromStatuses }, ...extraMatch };
  const updateOps = { $set: set };
  if (unset) updateOps.$unset = unset;

  return Offer.findOneAndUpdate(filter, updateOps, { new: true, runValidators: true });
};

export default {
  findById,
  findAll,
  create,
  updateFields,
  deleteById,
  atomicTransition,
};
