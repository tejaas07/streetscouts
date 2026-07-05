import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";

export const login = async (email, password) => {
  const user = await User.findOne({ email });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  const token = generateToken({ id: user.id, email: user.email });

  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }

  return { token, user };
};
