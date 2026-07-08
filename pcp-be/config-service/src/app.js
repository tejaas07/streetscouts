import express from "express";
import cors from "cors";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Centralized configuration server — the Node/Express equivalent of Spring
// Cloud Config. Each microservice asks for its own config at boot via
// GET /config/<service-name>. The response merges shared defaults
// (application.json) with the service-specific file, service values winning.
//
// Only NON-SECRET operational config lives here (ports, timeouts, feature
// flags, breaker tuning). Secrets (Mongo URIs, JWT secret) stay in each
// service's environment so they are never served over the wire.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_REPO = path.resolve(__dirname, "..", "config-repo");

const readJsonIfExists = async (name) => {
  try {
    const raw = await readFile(path.join(CONFIG_REPO, name), "utf-8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
};

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "OK", service: "config-service" });
});

// Returns the effective config for a service: application.json overlaid with
// <service>.json. Reads from disk per request so edits apply without a restart.
app.get("/config/:service", async (req, res) => {
  const service = req.params.service.replace(/[^a-zA-Z0-9-_]/g, "");
  try {
    const shared = (await readJsonIfExists("application.json")) ?? {};
    const specific = await readJsonIfExists(`${service}.json`);

    if (specific === null) {
      return res
        .status(404)
        .json({ message: `No config found for service '${service}'` });
    }

    res.json({ service, config: { ...shared, ...specific } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default app;
