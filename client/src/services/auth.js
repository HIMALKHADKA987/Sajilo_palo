const API_URL = import.meta.env.VITE_API_URL;

const TOKEN_KEY = "authToken";
const CURRENT_USER_KEY = "currentUser";

function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || null;
  } catch (e) {
    return null;
  }
}

export function setToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

function setCurrentUser(user) {
  sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

export function getCurrentUser() {
  try {
    const raw = sessionStorage.getItem(CURRENT_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}


async function apiFetch(path, { method = "GET", headers = {}, body, ...rest } = {}) {
  const token = getToken();
  const finalHeaders = { "Content-Type": "application/json", ...headers };
  if (token) {
    finalHeaders["Authorization"] = "Bearer " + token;
  }
  const res = await fetch(API_URL + path, {
    method,
    headers: finalHeaders,
    body: body ? JSON.stringify(body) : undefined,
    ...rest,
  });
  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    data = null;
  }
  if (!res.ok) {
    const message = data?.error || data?.message || "Request failed";
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function signup({ name, email, password, role, orgId, depId }) {
  const data = await apiFetch("/api/auth/register", {
    method: "POST",
    body: { name, email, password, role, orgId, depId }
  });
  if (data?.token) setToken(data.token);
  if (data?.user) setCurrentUser(data.user);
  return { user: data.user };
}

export async function login(email, password) {
  const data = await apiFetch("/api/auth/login", { method: "POST", body: { email, password } });
  if (data?.token) setToken(data.token);
  if (data?.user) setCurrentUser(data.user);
  return { user: data.user };
}

export function logout() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(CURRENT_USER_KEY);
}

export function isAuthenticated() {
  return !!getToken();
}

export async function restoreSession() {
  const token = getToken();
  const user = getCurrentUser();
  if (!token) return null;
  if (user) return user;
  try {
    const data = await apiFetch("/api/auth/me", { method: "GET" });
    if (data?.user) {
      setCurrentUser(data.user);
      return data.user;
    }
    return null;
  } catch (err) {
    if (err.status === 401) {
      logout();
    }
    return null;
  }
}

export { getToken };