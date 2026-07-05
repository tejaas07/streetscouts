const AUTH_STORAGE_KEY = "pcp_auth";
const LEGACY_TOKEN_KEY = "token";

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length < 2) return null;

  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
<<<<<<< HEAD

    const normalized = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");

    return JSON.parse(atob(normalized));
=======
    const normalized = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const decoded = atob(normalized);
    return JSON.parse(decoded);
>>>>>>> 88d7dcb (End to End test booking Flows)
  } catch {
    return null;
  }
};

const normalizeUser = (response, fallbackRole) => {
<<<<<<< HEAD
  // New API format
  if (response?.user?.user) {
    return response.user.user;
  }

  // Old API format
=======
>>>>>>> 88d7dcb (End to End test booking Flows)
  if (response?.user && typeof response.user === "object") {
    return response.user;
  }

<<<<<<< HEAD
  const token =
    response?.token ||
    response?.user?.token ||
    (typeof response?.user === "string" ? response.user : null);

  const payload = decodeJwtPayload(token);

=======
  const token = response?.token || response?.user;
  const payload = decodeJwtPayload(token);
>>>>>>> 88d7dcb (End to End test booking Flows)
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
<<<<<<< HEAD
    response?.user?.token ||
    (typeof response?.user === "string" ? response.user : null);

  return {
    token,
    user: normalizeUser(response, fallbackRole),
=======
    (typeof response?.user === "string" ? response.user : null) ||
    null;

  const user = normalizeUser(response, fallbackRole);

  return {
    token,
    user,
>>>>>>> 88d7dcb (End to End test booking Flows)
  };
};

export const persistAuthSession = (response, fallbackRole) => {
  const session = buildAuthSession(response, fallbackRole);

  if (typeof window === "undefined") {
    return session;
  }

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
<<<<<<< HEAD

=======
>>>>>>> 88d7dcb (End to End test booking Flows)
  if (session.token) {
    localStorage.setItem(LEGACY_TOKEN_KEY, session.token);
  }

  return session;
};

export const getStoredAuthSession = () => {
<<<<<<< HEAD
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);

    if (raw) {
      const parsed = JSON.parse(raw);

=======
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
>>>>>>> 88d7dcb (End to End test booking Flows)
      if (parsed?.token || parsed?.user) {
        return parsed;
      }
    }
<<<<<<< HEAD
  } catch {}

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);

  if (!legacyToken) return null;

  return buildAuthSession({ token: legacyToken });
=======
  } catch {
  }

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (!legacyToken) return null;

  return buildAuthSession({ user: legacyToken });
>>>>>>> 88d7dcb (End to End test booking Flows)
};

export const getStoredUserId = () => {
  const session = getStoredAuthSession();
  return session?.user?.id ?? "";
};
