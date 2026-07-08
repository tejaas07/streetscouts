import CircuitBreaker from "opossum";

// Convention used across this codebase: the protected action throws only on
// infrastructure failure (network error, timeout, HTTP 5xx). Expected business
// responses (4xx) are returned, not thrown, so they never trip the breaker.

const defaults = () => ({
  timeout: Number(process.env.BREAKER_TIMEOUT_MS) || 4000,
  errorThresholdPercentage:
    Number(process.env.BREAKER_ERROR_THRESHOLD_PERCENTAGE) || 50,
  resetTimeout: Number(process.env.BREAKER_RESET_TIMEOUT_MS) || 10000,
});

export const createBreaker = (action, options = {}) => {
  const { name = action.name || "call", fallback, errorFilter } = options;

  const breaker = new CircuitBreaker(action, {
    ...defaults(),
    name,
    errorFilter,
  });

  if (fallback) breaker.fallback(fallback);

  breaker.on("open", () =>
    console.warn(`[breaker:${name}] OPEN — failing fast`),
  );
  breaker.on("halfOpen", () =>
    console.warn(`[breaker:${name}] HALF-OPEN — trial request`),
  );
  breaker.on("close", () =>
    console.log(`[breaker:${name}] CLOSED — dependency recovered`),
  );

  return breaker;
};

export default { createBreaker };
