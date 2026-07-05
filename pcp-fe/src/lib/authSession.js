const AUTH_STORAGE_KEY = "pcp_auth";
const LEGACY_TOKEN_KEY = "token";

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length < 2) return null;

  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const normalized = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const decoded = atob(normalized);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
};

const normalizeUser = (response, fallbackRole) => {
  if (response?.user && typeof response.user === "object") {
    return response.user;
  }

  const token = response?.token || response?.user;
  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  return {
    id: payload.id ?? null,
    email: payload.email ?? null,
    roles: fallbackRole ? [fallbackRole] : [],
  };
};

export const buildAuthSession = (response, fallbackRole) => {
  const token =
    response?.token ||
    (typeof response?.user === "string" ? response.user : null) ||
    null;

  const user = normalizeUser(response, fallbackRole);

  return {
    token,
    user,
  };
};

export const persistAuthSession = (response, fallbackRole) => {
  const session = buildAuthSession(response, fallbackRole);

  if (typeof window === "undefined") {
    return session;
  }

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  if (session.token) {
    localStorage.setItem(LEGACY_TOKEN_KEY, session.token);
  }

  return session;
};

export const getStoredAuthSession = () => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token || parsed?.user) {
        return parsed;
      }
    }
  } catch {
  }

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (!legacyToken) return null;

  return buildAuthSession({ user: legacyToken });
};

export const getStoredUserId = () => {
  const session = getStoredAuthSession();
  return session?.user?.id ?? "";
};
