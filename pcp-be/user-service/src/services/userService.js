import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";

export const create = async (userData) => {
  const { name, email, password, roles } = userData;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("User already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    roles,
  });

  const token = generateToken({ id: user.id, email: user.email });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      roles: user.roles,
    },
  };
};

export const findAll = async () => {
  return await User.find().select("-password");
};

export const findById = async (id) => {
  const user = await User.findById(id).select("-password");

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};

export const update = async (id, userData) => {
  const updateData = { ...userData };

  if (updateData.password) {
    updateData.password = await bcrypt.hash(updateData.password, 10);
  }

  const user = await User.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).select("-password");

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};

export const updateRole = async (id, userRole) => {
  const { role } = userRole;

  const user = await User.findById(id).select("-password");

  if (!user) {
    throw new Error("User not found");
  }

  // Validate role
  if (!["DRIVER", "STATION_OWNER"].includes(role)) {
    throw new Error("Invalid role");
  }

  // Prevent duplicates
  if (user.roles.includes(role)) {
    throw new Error(`User already has this role: ${role}`);
  }

  // Add the new role
  user.roles.push(role);

  // Save changes
  await user.save();

  // Return updated user without password
  const updatedUser = await User.findById(id).select("-password");

  return {
    id: updatedUser.id,
    name: updatedUser.name,
    email: updatedUser.email,
    roles: updatedUser.roles,
  };
};

export const remove = async (id) => {
  const user = await User.findByIdAndDelete(id);

  if (!user) {
    throw new Error("User not found");
  }

  return {
    message: "User deleted successfully",
  };
};
