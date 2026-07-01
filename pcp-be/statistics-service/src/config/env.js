import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("3006"),
  BOOKING_SERVICE_URL: z.string().url(),
  LOG_LEVEL: z.string().default("info"),
});

export const env = envSchema.parse(process.env);
