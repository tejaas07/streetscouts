import express, { Application, Request, Response } from "express";
import cors from "cors";
import sessionRoutes from "./routes/sessionRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app: Application = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: { status: "ok", service: "charging-session-service" },
  });
});

app.use("/sessions", sessionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
