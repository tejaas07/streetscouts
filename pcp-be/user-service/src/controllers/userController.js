import {
  create,
  findAll,
  findById,
  update,
  remove,
  updateRole,
} from "../services/userService.js";

export const createUser = async (req, res) => {
  try {
    const user = await create(req.body);

    res.status(201).json(user);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const getUsers = async (_req, res) => {
  try {
    const users = await findAll();

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await findById(req.params.id);

    res.status(200).json(user);
  } catch (error) {
    res.status(404).json({
      message: error.message,
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const user = await update(req.params.id, req.body);

    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const user = await updateRole(req.params.id, req.body);

    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const result = await remove(req.params.id);

    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({
      message: error.message,
    });
  }
};
