import mongoose from "mongoose";

export const seedOffer = async (payload) => {
  const doc = new mongoose.Types.ObjectId();
  const offerData = {
    _id: doc,
    ...payload,
  };

  const collection = mongoose.connection.collection("offers");
  await collection.insertOne(offerData);

  return { ...offerData, _id: doc };
};
