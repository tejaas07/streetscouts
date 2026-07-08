// Central configuration loader (Spring Cloud Config client equivalent). At boot
// a service fetches its config from the config-service and overlays it onto
// process.env — remote values win for the keys they define, while secrets
// (Mongo URI, JWT secret) stay in the local environment and are never served.
//
// If the config-service is unreachable we log a warning and continue with local
// env, so a single point does not block startup.

const CONFIG_LOAD_TIMEOUT_MS = 3000;

export const loadRemoteConfig = async (serviceName) => {
  const base = process.env.CONFIG_SERVICE_URL || "http://config-service:8888";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG_LOAD_TIMEOUT_MS);

  try {
    const res = await fetch(`${base}/config/${serviceName}`, {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`config-service returned ${res.status}`);

    const { config } = await res.json();
    const entries = Object.entries(config || {});
    for (const [key, value] of entries) {
      process.env[key] = String(value);
    }
    console.log(
      `✅ Loaded ${entries.length} config keys from config-service for ${serviceName}`,
    );
  } catch (error) {
    console.warn(
      `Could not load central config (${error.message}); using local env`,
    );
  } finally {
    clearTimeout(timer);
  }
};

export default { loadRemoteConfig };
