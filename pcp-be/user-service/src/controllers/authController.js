import { login } from "../services/authService.js";

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await login(email, password);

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
