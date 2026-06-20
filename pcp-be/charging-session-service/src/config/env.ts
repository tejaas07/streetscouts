import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("3005"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  LOG_LEVEL: z.string().default("info"),
});

export const env = envSchema.parse(process.env);
