import express from "express";
import { loginUser } from "../controllers/authController.js";

const authRoutes = express();

authRoutes.post("/login", loginUser);

export default authRoutes;
