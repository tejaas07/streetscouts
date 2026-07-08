// Service discovery via Consul's HTTP agent API (Eureka equivalent). Uses the
// native fetch in Node 18+, so no extra dependency is required.
//
// On boot a service registers itself (with a /health check); on shutdown it
// deregisters. Peers are resolved by name via discover() instead of hardcoded
// URLs. If Consul is unreachable, discover() falls back to a provided URL so the
// system degrades gracefully instead of failing hard.

const consulUrl = () =>
  `http://${process.env.CONSUL_HOST || "consul"}:${
    process.env.CONSUL_PORT || 8500
  }`;

let registeredId = null;

export const registerService = async ({ name, port, address }) => {
  const host = address || process.env.SERVICE_HOST || name;
  const id = `${name}-${host}-${port}`;
  const body = {
    ID: id,
    Name: name,
    Address: host,
    Port: Number(port),
    Check: {
      HTTP: `http://${host}:${port}/health`,
      Interval: "10s",
      Timeout: "3s",
      DeregisterCriticalServiceAfter: "1m",
    },
  };

  try {
    const res = await fetch(`${consulUrl()}/v1/agent/service/register`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Consul register returned ${res.status}`);
    registeredId = id;
    console.log(`✅ Registered '${name}' with Consul as ${id}`);
  } catch (error) {
    console.error(
      `Could not register with Consul (continuing): ${error.message}`,
    );
  }
};

export const deregisterService = async () => {
  if (!registeredId) return;
  try {
    await fetch(`${consulUrl()}/v1/agent/service/deregister/${registeredId}`, {
      method: "PUT",
    });
    console.log(`Deregistered ${registeredId} from Consul`);
  } catch (error) {
    console.error(`Could not deregister from Consul: ${error.message}`);
  }
};

// Short-lived cache so we do not hit Consul on every single outbound call.
const cache = new Map(); // name -> { url, at }
const CACHE_TTL_MS = 10000;

export const discover = async (name, fallbackUrl) => {
  const cached = cache.get(name);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.url;

  try {
    const res = await fetch(
      `${consulUrl()}/v1/health/service/${name}?passing=true`,
    );
    if (!res.ok) throw new Error(`Consul health query returned ${res.status}`);

    const instances = await res.json();
    if (Array.isArray(instances) && instances.length > 0) {
      // Pick a random healthy instance (simple client-side load balancing).
      const pick = instances[Math.floor(Math.random() * instances.length)];
      const url = `http://${pick.Service.Address}:${pick.Service.Port}`;
      cache.set(name, { url, at: Date.now() });
      return url;
    }
    throw new Error(`No healthy instances of '${name}'`);
  } catch (error) {
    if (fallbackUrl) {
      console.warn(
        `Discovery for '${name}' failed (${error.message}); using fallback ${fallbackUrl}`,
      );
      // Cache the fallback for the TTL so we do not re-probe Consul (and fail)
      // on every single outbound call while it is unreachable.
      cache.set(name, { url: fallbackUrl, at: Date.now() });
      return fallbackUrl;
    }
    throw error;
  }
};

export const installShutdownHooks = () => {
  const shutdown = async (signal) => {
    console.log(`Received ${signal}, deregistering from Consul...`);
    await deregisterService();
    process.exit(0);
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

export default {
  registerService,
  deregisterService,
  discover,
  installShutdownHooks,
};
