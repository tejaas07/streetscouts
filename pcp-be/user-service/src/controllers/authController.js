import { login } from "../services/authService.js";

export const loginUser = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const user = await login(email, password, role);

    res.status(200).json({
      message: "Login successful",
      user,
    });
  } catch (error) {
    res.status(401).json({
      message: error.message,
    });
  }
};
